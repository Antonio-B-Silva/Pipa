// O Pipa no Windows: o cartão na bandeja e o painel. Quem fala com a TV é o Motor.exe.
const { app, BrowserWindow, Menu, Tray, ipcMain, nativeTheme, net, protocol, screen } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { EDGE, clamp, corner } = require("./lugar.cjs");
const { picture } = require("./miniaturas.cjs");
const { Motor } = require("./motor.cjs");
const { Prefs } = require("./prefs.cjs");

const PROJECT = path.join(__dirname, "..", "..");
const DIST = path.join(__dirname, "..", "dist");
// Instalado, o motor e o ícone vão junto do programa; no projeto, estão nas pastas dele.
const PARTS = app.isPackaged
  ? { motor: path.join(process.resourcesPath, "Motor.exe"), remote: path.join(process.resourcesPath, "controle.ps1"), icon: path.join(process.resourcesPath, "pipa.ico") }
  : { motor: path.join(PROJECT, "Motor.exe"), remote: path.join(PROJECT, "linha", "controle.ps1"), icon: path.join(PROJECT, "marca", "pipa.ico") };
const HOME = home();
// A janela do cartão é maior que ele e transparente: sobra lugar para ele
// crescer e se mover sem redimensionar nada. O vazio deixa o clique passar.
const WIN = { width: 480, height: 900 };
// Aberto pelo Windows, o Pipa começa na bandeja, sem abrir o painel.
const QUIET = "--bandeja";

/** A pasta que tem `dados/`: a do projeto, a que está ao lado do programa ou a do usuário. */
function home() {
  if (process.env.PIPA_RAIZ) return process.env.PIPA_RAIZ;
  if (!app.isPackaged) return PROJECT;
  const near = path.dirname(path.dirname(process.execPath));
  return fs.existsSync(path.join(near, "dados")) ? near : path.join(app.getPath("appData"), "Pipa");
}

fs.mkdirSync(path.join(HOME, "dados"), { recursive: true });
app.setPath("userData", path.join(HOME, "dados", "electron"));
app.setAppUserModelId("br.com.antoniobsilva.pipa");
protocol.registerSchemesAsPrivileged([{ scheme: "pipa", privileges: { standard: true, secure: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

let win, board, tray, motor, prefs, grabbed;
let size = { width: 344, height: 420 };
let at = null;
let closedAt = 0;
let open = false;
let quitting = false;
let leaving = false;
let watching = null;
let solid = false;

// O motor e os relógios ainda falam enquanto o programa sai.
const alive = (w) => !!w && !w.isDestroyed();
const send = (name, value) => { for (const w of [win, board]) if (alive(w)) w.webContents.send(name, value); };

function start() {
  prefs = new Prefs(path.join(HOME, "dados", "preferencias.json"));
  nativeTheme.themeSource = prefs.now.dark ? "dark" : "light";
  protocol.handle("pipa", serve);
  Menu.setApplicationMenu(null);

  win = page("cartao", {
    ...WIN, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, hasShadow: false,
  });
  win.setIgnoreMouseEvents(true);
  win.on("blur", () => { if (!prefs.now.pinned && !grabbed && !leaving) hide(); });
  win.on("close", (e) => { if (!quitting) { e.preventDefault(); hide(); } });

  tray = new Tray(PARTS.icon);
  tray.setToolTip("Pipa");
  // O clique no ícone já tirou o foco do cartão e o fechou: não reabre.
  tray.on("click", () => { if (open) hide(); else if (Date.now() - closedAt > 400) show(); });
  tray.on("right-click", () => tray.popUpContextMenu(menu()));

  motor = new Motor(PARTS.motor, HOME, PARTS.remote);
  motor.on("line", (line) => send("line", line));
  app.on("second-instance", showBoard);
  screen.on("display-metrics-changed", place);
  screen.on("display-removed", place);
  if (!process.argv.includes(QUIET)) showBoard();
}

function page(name, options) {
  const w = new BrowserWindow({
    show: false, title: "Pipa", icon: PARTS.icon, ...options,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: !app.isPackaged },
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (e) => e.preventDefault());
  w.loadURL(`pipa://tela/index.html#${name}`);
  return w;
}

function menu() {
  const pick = (label, key, value) => ({ label, type: "radio", checked: prefs.now[key] === value, click: () => save({ [key]: value }) });
  return Menu.buildFromTemplate([
    { label: "Abrir o painel", click: showBoard },
    { label: open ? "Esconder o cartão" : "Mostrar o cartão", click: () => (open ? hide() : show()) },
    { type: "separator" },
    { label: "Cores", submenu: [pick("Papaya", "original", false), pick("Magenta", "original", true)] },
    { label: "Tema", submenu: [pick("Claro", "dark", false), pick("Escuro", "dark", true)] },
    { label: "Movimento", submenu: [pick("Normal", "motion", "full"), pick("Reduzido", "motion", "reduced"), pick("Desligado", "motion", "none")] },
    { type: "separator" },
    { label: "Sair do Pipa", click: leave },
  ]);
}

function save(change) {
  const { pinned } = prefs.now;
  if (change.pinned !== undefined && change.at === undefined) change = { ...change, at: change.pinned ? at : null };
  try { prefs.save(change); } catch { send("line", { kind: "trouble", what: "unsaved", tv: "" }); }
  nativeTheme.themeSource = prefs.now.dark ? "dark" : "light";
  if (change.cover !== undefined && alive(board)) board.setFullScreen(prefs.now.cover);
  if (pinned && !prefs.now.pinned) place();
  shell();
}

const shell = () => send("shell", { ...prefs.now, open, leaving, autostart: autostart() });


/** Quem guarda esta escolha é o Windows: a pessoa também pode mudar por lá. */
function autostart(on) {
  if (!app.isPackaged) return null;
  const how = { path: process.execPath, args: [QUIET] };
  if (on !== undefined) app.setLoginItemSettings({ ...how, openAtLogin: on, enabled: on });
  return app.getLoginItemSettings(how).executableWillLaunchAtLogin;
}

function leave() {
  leaving = true;
  show();
}

/** Fechar não é sair, e quem fecha pela primeira vez não tem como saber. */
function tellOnce() {
  if (prefs.now.told) return;
  save({ told: true });
  tray.displayBalloon({ iconType: "info", title: "O Pipa continua ligado", content: "Ele segue acompanhando as TVs em segundo plano. Para abrir de novo ou sair, use a Rabiola ao lado do relógio." });
}

// O painel -------------------------------------------------------------------

function showBoard() {
  if (quitting) return;
  if (alive(board)) {
    if (board.isMinimized()) board.restore();
    board.show();
    return board.focus();
  }
  board = page("painel", { ...bounds(), minWidth: 720, minHeight: 560, backgroundColor: ground() });
  if (prefs.now.full) board.maximize();
  if (prefs.now.cover) board.setFullScreen(true);
  board.webContents.on("before-input-event", (e, key) => {
    if (key.type !== "keyDown" || key.key !== "F11") return;
    e.preventDefault();
    save({ cover: !board.isFullScreen() });
  });
  // Fechado, ele deixa de ocupar memória; o cartão e o motor continuam.
  board.on("close", () => { if (!quitting) save(left()); });
  board.on("closed", () => { board = null; if (!quitting) tellOnce(); });
}

/** Onde o painel ficou. Em tela cheia ele não diz se antes estava maximizado. */
const left = () => ({ board: board.getNormalBounds(), full: board.isFullScreen() ? prefs.now.full : board.isMaximized() });

// A cor de fundo do tema, para a janela não abrir com um clarão.
const ground = () => (prefs.now.dark ? (prefs.now.original ? "#0F0F0F" : "#232427") : prefs.now.original ? "#FFFFFF" : "#FBF8F2");

/** Como foi deixado, se ainda cabe em alguma tela. */
function bounds() {
  const kept = prefs.now.board;
  if (!kept) return { width: 1180, height: 820 };
  const { workArea: a } = screen.getDisplayMatching(kept);
  const seen = kept.x < a.x + a.width - 80 && kept.x + kept.width > a.x + 80 && kept.y >= a.y - 8 && kept.y < a.y + a.height - 60;
  const { width, height } = kept;
  return seen ? kept : { width: Math.min(width, a.width), height: Math.min(height, a.height) };
}

// O cartão -------------------------------------------------------------------

function rest() {
  clearInterval(watching);
  watching = null;
}

// O vazio em volta do cartão deixa o clique passar para o que está atrás.
function feel() {
  if (!alive(win)) return rest();
  const p = screen.getCursorScreenPoint();
  const over = !!at && p.x >= at.right - size.width && p.x < at.right && p.y >= at.bottom - size.height && p.y < at.bottom;
  const now = open && (over || leaving || !!grabbed);
  if (now !== solid) win.setIgnoreMouseEvents(!(solid = now));
}

function show() {
  if (quitting || !alive(win)) return;
  closedAt = 0;
  open = true;
  place();
  win.show();
  win.focus();
  watching ??= setInterval(feel, 30);
  feel();
  shell();
}

function hide() {
  if (!open) return;
  open = false;
  leaving = false;
  closedAt = Date.now();
  // A janela só some depois que o cartão termina de sair.
  shell();
}

function place() {
  if (!alive(win)) return;
  const free = prefs.now.pinned ? prefs.now.at : null;
  const area = free ? screen.getDisplayNearestPoint({ x: Math.round(free.right - 60), y: Math.round(free.bottom - 60) }).workArea : screen.getDisplayMatching(tray.getBounds()).workArea;
  const corners = corner(area);
  at = clamp(area, size, free?.right ?? corners.right, free?.bottom ?? corners.bottom);
  move();
}

const move = () => alive(win) && win.setBounds({ x: at.right - WIN.width + EDGE, y: at.bottom - WIN.height + EDGE, ...WIN });

function grab() {
  if (grabbed) return;
  const from = screen.getCursorScreenPoint();
  const began = { ...at };
  let moved = false;
  const timer = setInterval(() => {
    const now = screen.getCursorScreenPoint();
    const dx = now.x - from.x, dy = now.y - from.y;
    // A mão que treme num clique não move o cartão.
    if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    moved = true;
    at = clamp(screen.getDisplayNearestPoint(now).workArea, size, began.right + dx, began.bottom + dy);
    move();
  }, 8);
  grabbed = { stop() { clearInterval(timer); grabbed = null; if (moved) save({ pinned: true, at }); } };
}

// O que as telas pedem -------------------------------------------------------

async function serve(req) {
  const url = new URL(req.url);
  if (url.host === "miniatura") {
    const jpeg = await picture(path.join(HOME, "dados", "miniaturas"), url.pathname.slice(1));
    return jpeg ? new Response(jpeg, { headers: { "content-type": "image/jpeg", "cache-control": "max-age=86400" } }) : new Response(null, { status: 404 });
  }
  const file = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)));
  if (url.host !== "tela" || !file.startsWith(DIST + path.sep)) return new Response(null, { status: 404 });
  return net.fetch(pathToFileURL(file).href);
}

const on = (name, fn) => ipcMain.on(name, (e, value) => { if ([win, board].some((w) => alive(w) && e.sender === w.webContents)) fn(value, e); });
// Cada janela pede o que já foi dito quando está pronta para ouvir.
on("news", (_v, e) => { for (const line of motor.said()) e.sender.send("line", line); });
on("ready", (_v, e) => {
  shell();
  if (alive(board) && e.sender === board.webContents) board.show();
});
on("ask", (order) => { if (!motor.ask(order)) send("line", { kind: "trouble", what: "unsaved", tv: "" }); });
on("save", save);
on("autostart", (yes) => { autostart(yes === true); shell(); });
on("board", () => { showBoard(); if (!prefs.now.pinned) hide(); });
on("leave", leave);
on("stay", hide);
on("quit", () => app.quit());
on("hide", () => { hide(); tellOnce(); });
on("hidden", () => {
  if (open) return;
  win.hide();
  rest();
});
on("size", ({ width, height }) => {
  if (!(width > 0 && height > 0)) return;
  size = { width: Math.round(width), height: Math.min(Math.round(height), WIN.height - 2 * EDGE) };
  if (!grabbed) place();
});
on("grab", grab);
on("drop", () => grabbed?.stop());
on("tip", (text) => tray.setToolTip(text.slice(0, 120)));

app.on("window-all-closed", () => {});
app.on("before-quit", (e) => {
  if (quitting || !motor) return;
  e.preventDefault();
  if (alive(board)) save(left());
  quitting = true;
  open = false;
  rest();
  grabbed?.stop();
  for (const w of [win, board]) if (alive(w)) w.hide();
  motor.end().finally(() => app.quit());
});
