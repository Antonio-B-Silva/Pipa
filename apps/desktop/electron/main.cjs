// Pipa on Windows: the tray card and the board. Engine.exe is the one that talks to the
// TVs.
const { app, BrowserWindow, dialog, Menu, Tray, ipcMain, nativeTheme, net, protocol, safeStorage, screen, session, shell: windows } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { Categories } = require("./categories.cjs");
const { clearAll, clearCache } = require("./cleanup.cjs");
const { scan, screenOf } = require("./finder.cjs");
const { Alerts } = require("./alerts.cjs");
const { Goals } = require("./goals.cjs");
const { EDGE, clamp, corner } = require("./place.cjs");
const { picture } = require("./thumbnails.cjs");
const { Engine } = require("./engine.cjs");
const { History, since } = require("./history.cjs");
const { Prefs } = require("./prefs.cjs");
const { Remotes } = require("./remotes.cjs");
const { Reports } = require("./reports.cjs");
const { ask, Shorts } = require("./shorts.cjs");
const { Updates } = require("./updates.cjs");

const PROJECT = path.join(__dirname, "..", "..", "..");
const DIST = path.join(__dirname, "..", "dist");
// Once packaged, the engine and the icon sit beside the program; here, in their own
// folders.
const PARTS = app.isPackaged
  ? { engine: path.join(process.resourcesPath, "Engine.exe"), remote: path.join(process.resourcesPath, "remote.ps1"), icon: path.join(process.resourcesPath, "pipa.ico") }
  : { engine: path.join(PROJECT, "Engine.exe"), remote: path.join(PROJECT, "packages", "link", "remote.ps1"), icon: path.join(PROJECT, "packages", "brand", "pipa.ico") };
const HOME = home();
const DATA = path.join(HOME, "data");
// The card's window is larger than the card and transparent, so the card can grow and
// move without resizing anything. Clicks go through the empty part.
const WIN = { width: 480, height: 900 };
// Started by Windows, Pipa stays in the tray and does not open the board.
const QUIET = "--tray";
// Started right after an update.
const UPDATED = "--updated";
// The installer asks the running Pipa to quit.
const LEAVE = "--quit";
/** A4 at 96 points, without the margins. */
const PAPER = { width: 698, height: 1000 };
const LOOK_MS = 6 * 3600e3;
const TIDY_MS = 3600e3;
// If the screen never says it is drawn, the board appears anyway.
const REVEAL_MS = 4000;

/** The folder that holds `data/`: the project's, the one beside the program, or the
    user's. */
function home() {
  if (process.env.PIPA_HOME) return process.env.PIPA_HOME;
  if (!app.isPackaged) return PROJECT;
  const near = path.dirname(path.dirname(process.execPath));
  return fs.existsSync(path.join(near, "data")) ? near : path.join(app.getPath("appData"), "Pipa");
}

fs.mkdirSync(DATA, { recursive: true });
app.setPath("userData", path.join(DATA, "electron"));
app.setAppUserModelId("br.com.antoniobsilva.pipa");
protocol.registerSchemesAsPrivileged([{ scheme: "pipa", privileges: { standard: true, secure: true } }]);
if (!app.requestSingleInstanceLock() || process.argv.includes(LEAVE)) app.quit();
else app.whenReady().then(start);

let win, board, tray, engine, history, shorts, categories, goals, alerts, reports, remotes, prefs, grabbed, versions;
let size = { width: 344, height: 420 };
let at = null;
let closedAt = 0;
let open = false;
let quitting = false;
let leaving = false;
let watching = null;
let solid = false;
/** What a click on the last notice from Windows opens. */
let clicked = {};

// The engine and the timers still speak while the program quits.
const alive = (w) => !!w && !w.isDestroyed();
const send = (name, value) => { for (const w of [win, board]) if (alive(w)) w.webContents.send(name, value); };

function start() {
  prefs = new Prefs(path.join(DATA, "preferences.json"));
  if (app.isPackaged) {
    versions = new Updates({ program: path.dirname(process.execPath), script: path.join(process.resourcesPath, "swap.ps1"), version: app.getVersion(), fetch: (url, how) => net.fetch(url, how) });
    // A version that is ready goes in now, before any window.
    if (prefs.now.updates && versions.swap(process.argv.includes(QUIET) ? QUIET : "")) return app.exit();
    versions.on("change", fresh);
    setTimeout(() => { versions.tidy(); look(); }, 20000);
    setInterval(look, LOOK_MS);
  }
  nativeTheme.themeSource = prefs.now.dark ? "dark" : "light";
  protocol.handle("pipa", serve);
  Menu.setApplicationMenu(null);

  win = page("card", {
    ...WIN, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, hasShadow: false,
  });
  win.setIgnoreMouseEvents(true);
  win.on("blur", () => { if (!prefs.now.pinned && !grabbed && !leaving) hide(); });
  win.on("close", (e) => { if (!quitting) { e.preventDefault(); hide(); } });

  tray = new Tray(PARTS.icon);
  tray.setToolTip("Pipa");
  // Clicking the icon already took the focus from the card and closed it: do not reopen.
  tray.on("click", () => { if (open) hide(); else if (Date.now() - closedAt > 400) show(); });
  tray.on("balloon-click", () => { save(clicked); showBoard(); });
  tray.on("right-click", () => tray.popUpContextMenu(menu()));

  // Before the engine, which only keeps the latest viewings.
  history = new History(DATA);
  engine = new Engine(PARTS.engine, HOME, PARTS.remote);
  remotes = new Remotes({
    data: DATA, scan: neighbors, screenOf, move: (tv, ip) => engine.move(tv, ip),
    tell: (tv) => say("warning", `O Pipa não conseguiu pausar a TV ${tv}`, "No perfil infantil, os bloqueios não estão valendo. Abra o Pipa para autorizar o controle da TV de novo.", { page: "tvs", sub: tv }),
  });
  let warned = false;
  engine.on("line", (line) => {
    if (line.kind === "recent" || line.kind === "viewing") return keep(line.entries ?? [line.entry]);
    send("line", line);
    if (line.kind === "news") { warned = false; goals.act(line.beats); remotes.watch(line.beats); }
    if (line.kind === "down") goals.fresh();
    if (!line.stuck || warned) return;
    warned = true;
    say("warning", "O Pipa parou de acompanhar as TVs", "O antivírus pode ter retirado uma parte dele. Abra o Pipa para ver como resolver.");
  });
  history.on("change", (entries) => send("line", { kind: "viewings", entries }));
  shorts = new Shorts(history, (id) => ask(net, id));
  categories = new Categories(history, { file: path.join(DATA, "youtube.key"), safe: safeStorage, fetch: (url, how) => net.fetch(url, how), wanted: () => prefs.now.parental });
  categories.on("change", shell);
  // The same sums as the screen, built by vite.
  goals = new Goals({ history, prefs, sums: require("../dist/main/goals.js"), tell: (n) => say("info", n.title, n.content, { page: "parental", sub: "goals" }), stop: (holds) => engine.hold(holds), changed: shell });
  alerts = new Alerts({ history, prefs, sums: require("../dist/main/alerts.js"), tell: (n) => say("info", n.title, n.content, { page: "parental", sub: "alerts" }) });
  reports = new Reports({ where, open: () => page("report", { ...PAPER, skipTaskbar: true }) });
  tidy();
  setInterval(tidy, TIDY_MS);
  if (history.damaged) say("warning", "O histórico não abriu", "O arquivo estava danificado e foi guardado à parte. O Pipa começou um histórico novo.");
  app.on("second-instance", (_e, argv) => (argv.includes(LEAVE) ? app.quit() : showBoard()));
  screen.on("display-metrics-changed", place);
  screen.on("display-removed", place);
  if (!process.argv.includes(QUIET)) showBoard();
  if (process.argv.includes(UPDATED)) say("info", "Pipa atualizado", `Agora é a versão ${app.getVersion()}.`);
}

/** A notice from Windows. A click opens the board, where `change` says. Windows shows only
    the last one, so each waits for the one before. */
let free = 0;
function say(iconType, title, content, change = {}) {
  const at = Math.max(Date.now(), free);
  free = at + 8e3;
  setTimeout(() => {
    if (tray.isDestroyed()) return;
    clicked = change;
    tray.displayBalloon({ iconType, title, content });
  }, at - Date.now());
}

// The history ----------------------------------------------------------------

function keep(entries) {
  try { history.add(entries); } catch { send("line", { kind: "trouble", what: "unsaved", tv: "" }); }
}

const past = () => ({ kind: "history", entries: history.all() });

/** Erases what started before then, here and in the engine. */
function eraseBefore(ms) {
  history.erase(ms);
  engine.erase(ms);
  send("line", past());
}

/** Erases what is older than the person wants to keep. */
function tidy() {
  const from = since(prefs.now.keep);
  if (from && !quitting) eraseBefore(from);
}

/** `cache`, `history` or `all`, which starts Pipa again as if new. */
async function erase(what) {
  if (what === "cache") await clearCache(DATA, session.defaultSession);
  if (what === "history") { eraseBefore(Date.now()); alerts.forget(); }
  if (what !== "all") return true;
  autostart(false);
  quitting = true;
  await stop();
  await clearAll(DATA, session.defaultSession);
  app.relaunch({ args: app.isPackaged ? [] : [app.getAppPath()] });
  app.exit();
}

// Updates --------------------------------------------------------------------

const look = () => { if (prefs.now.updates) versions.look(); };

function fresh() {
  shell();
  if (versions.now.step === "ready") say("info", `Pipa ${versions.now.version} está pronto`, "Ele entra na próxima vez que o Pipa abrir. Para já, use Configurações.", { page: "settings", sub: "updates" });
}

function page(name, options) {
  const w = new BrowserWindow({
    show: false, title: "Pipa", icon: PARTS.icon, ...options,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: !app.isPackaged },
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (e) => e.preventDefault());
  w.loadURL(`pipa://app/index.html#${name}`);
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
  if (change.updates) look();
  if (change.keep !== undefined) tidy();
  if (change.parental) categories.go();
  // Whoever changes the goals or the alerts is looking at them: no need to tell.
  if (change.goals || change.useful || change.parental) goals.go(true);
  if (change.goals || change.useful || change.freed || change.parental !== undefined) goals.act();
  if (["parental", "topics", "muted", "words", "sudden"].some((k) => change[k])) alerts.go(true);
  if (change.cover !== undefined && alive(board)) board.setFullScreen(prefs.now.cover);
  if (pinned && !prefs.now.pinned) place();
  shell();
}

const shell = () => send("shell", { ...prefs.now, open, leaving, autostart: autostart(), version: app.getVersion(), fresh: versions?.now ?? null, key: categories?.state ?? "none", holding: goals?.holding ?? [] });

/** Windows keeps this choice: it can also be changed over there. */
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

/** Closing is not quitting, and nobody can know that the first time. */
function tellOnce() {
  if (prefs.now.told) return;
  save({ told: true });
  say("info", "O Pipa continua ligado", "Ele segue acompanhando as TVs em segundo plano. Para abrir de novo ou sair, use a Rabiola ao lado do relógio.");
}

// Reports --------------------------------------------------------------------

/** Where a file goes, or null. */
async function where({ name, filters }) {
  const how = { title: "Salvar relatório", defaultPath: path.join(app.getPath("documents"), name), filters };
  const { canceled, filePath } = alive(board) ? await dialog.showSaveDialog(board, how) : await dialog.showSaveDialog(how);
  return canceled ? null : filePath;
}

// The board ------------------------------------------------------------------

function showBoard() {
  if (quitting) return;
  if (alive(board)) {
    if (board.isMinimized()) board.restore();
    board.show();
    return board.focus();
  }
  // It gets its final size while nobody sees it, and appears with the screen already drawn.
  board = page("board", { ...bounds(), minWidth: 720, minHeight: 560, backgroundColor: ground(), opacity: 0 });
  setTimeout(reveal, REVEAL_MS);
  if (prefs.now.full) board.maximize();
  if (prefs.now.cover) board.setFullScreen(true);
  board.show();
  board.webContents.on("before-input-event", (e, key) => {
    if (key.type !== "keyDown" || key.key !== "F11") return;
    e.preventDefault();
    save({ cover: !board.isFullScreen() });
  });
  // Closed, it gives its memory back; the card and the engine go on.
  board.on("close", () => { if (!quitting) save(left()); });
  board.on("closed", () => { board = null; if (!quitting) tellOnce(); });
}

const reveal = () => alive(board) && board.setOpacity(1);

/** Where the board was. In full screen it does not tell whether it was maximized before. */
const left = () => ({ board: board.getNormalBounds(), full: board.isFullScreen() ? prefs.now.full : board.isMaximized() });

// The theme's background, so that the window does not open with a flash.
const ground = () => (prefs.now.dark ? (prefs.now.original ? "#0F0F0F" : "#232427") : prefs.now.original ? "#FFFFFF" : "#FBF8F2");

/** The way it was left, if some display still shows it, and never larger than it. */
function bounds() {
  const kept = prefs.now.board;
  const { workArea: a } = kept ? screen.getDisplayMatching(kept) : screen.getPrimaryDisplay();
  const { width, height } = kept ?? { width: 1180, height: 820 };
  const fit = { width: Math.min(width, a.width), height: Math.min(height, a.height) };
  const seen = kept && kept.x < a.x + a.width - 80 && kept.x + kept.width > a.x + 80 && kept.y >= a.y - 8 && kept.y < a.y + a.height - 60;
  return seen ? { x: kept.x, y: kept.y, ...fit } : fit;
}

// The card -------------------------------------------------------------------

function rest() {
  clearInterval(watching);
  watching = null;
}

// Clicks on the empty part around the card go to whatever is behind it.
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
  // The window only goes away after the card finishes leaving.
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
    // A shaky hand during a click does not move the card.
    if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    moved = true;
    at = clamp(screen.getDisplayNearestPoint(now).workArea, size, began.right + dx, began.bottom + dy);
    move();
  }, 8);
  grabbed = { stop() { clearInterval(timer); grabbed = null; if (moved) save({ pinned: true, at }); } };
}

// What the windows ask for ---------------------------------------------------

async function serve(req) {
  const url = new URL(req.url);
  if (url.host === "thumbnail") {
    const jpeg = await picture(path.join(DATA, "thumbnails"), url.pathname.slice(1));
    return jpeg ? new Response(jpeg, { headers: { "content-type": "image/jpeg", "cache-control": "max-age=86400" } }) : new Response(null, { status: 404 });
  }
  const file = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)));
  if (url.host !== "app" || !file.startsWith(DIST + path.sep)) return new Response(null, { status: 404 });
  return net.fetch(pathToFileURL(file).href);
}

const ours = (e) => [win, board].some((w) => alive(w) && e.sender === w.webContents);
const on = (name, fn) => ipcMain.on(name, (e, value) => { if (ours(e)) fn(value, e); });
const answer = (name, fn) => ipcMain.handle(name, (e, value) => (ours(e) ? fn(value) : null));
// Each window asks for what was already said once it is ready to listen.
on("news", (_v, e) => { for (const line of [past(), engine.said()]) if (line) e.sender.send("line", line); });
on("ready", shell);
on("drawn", reveal);
on("ask", (order) => { if (!engine.ask(order)) send("line", { kind: "trouble", what: "unsaved", tv: "" }); });
// One scan at a time, whoever asks.
let scanning = null;
const neighbors = () => (scanning ??= scan().finally(() => { scanning = null; }));
answer("scan", neighbors);
// True when YouTube is open there: the engine then says how linking went.
answer("join", async ({ tv, ip }) => {
  const screen_id = await screenOf(ip);
  return !!screen_id && engine.ask({ act: "screen", tv, screen_id });
});
answer("erase", erase);
answer("export", (file) => reports.save(file ?? {}));
on("reveal", () => { if (reports.saved) windows.showItemInFolder(reports.saved); });
// Only the window of the report being made hears about it.
const sheetOf = (e) => (reports?.sheet?.window && alive(reports.sheet.window) && e.sender === reports.sheet.window.webContents ? reports.sheet : null);
ipcMain.handle("sheet", (e) => { const sheet = sheetOf(e); return sheet && { job: sheet.job, past: history.all(), prefs: prefs.now, now: Date.now() }; });
ipcMain.on("printed", (e) => sheetOf(e)?.go());
answer("key", (key) => categories.use(key));
on("save", save);
on("autostart", (yes) => { autostart(yes === true); shell(); });
on("board", () => { showBoard(); if (!prefs.now.pinned) hide(); });
on("leave", leave);
on("stay", hide);
on("quit", () => app.quit());
on("look", () => versions?.look());
on("update", () => { if (versions?.swap()) app.quit(); });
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
  if (quitting || !engine) return;
  e.preventDefault();
  if (alive(board)) save(left());
  quitting = true;
  stop().finally(() => app.quit());
});

/** Hides everything and waits for the last viewings to be kept. */
async function stop() {
  open = false;
  rest();
  grabbed?.stop();
  for (const w of [win, board]) if (alive(w)) w.hide();
  shorts.end();
  categories.end();
  goals.end();
  alerts.end();
  await engine.end();
  history.close();
}
