// Finds the Samsung TVs of the home network and the YouTube open on them, only by
// reading: the same addresses that phones ask before casting. Nothing shows on the TV.
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");

const AT_ONCE = 64;
const LIMIT = 64 * 1024;

/** The body and headers of an answer, or null. Straight to the TV, past any proxy. */
function get(url, wait = 1500) {
  return new Promise((done) => {
    const req = http.get(url, { agent: false }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (d) => { text += d; if (text.length > LIMIT) req.destroy(); });
      res.on("end", () => done(res.statusCode === 200 ? { text, headers: res.headers } : null));
    });
    const timer = setTimeout(() => req.destroy(), wait);
    req.on("error", () => {});
    req.on("close", () => { clearTimeout(timer); done(null); });
  });
}

const isHome = (ip) => net.isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/.test(ip);

/** Every neighbor of this computer, one network of 254 at most for each card. */
function neighbors(cards = os.networkInterfaces()) {
  const mine = Object.values(cards).flat().filter((c) => c && c.family === "IPv4" && !c.internal && isHome(c.address)).map((c) => c.address);
  const bases = new Set(mine.map((ip) => ip.replace(/\d+$/, "")));
  return [...bases].flatMap((base) => Array.from({ length: 254 }, (_, i) => `${base}${i + 1}`)).filter((ip) => !mine.includes(ip));
}

const plain = (s) => String(s ?? "").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/^\[TV\]\s*/, "").trim().slice(0, 60);

/** What a TV says about itself, or null when it is something else. */
function readTv(ip, text) {
  try {
    const { type, device } = JSON.parse(text);
    if (!/samsung/i.test(`${type} ${device?.type}`)) return null;
    return { ip, name: plain(device.name) || "Samsung", model: plain(device.modelName) };
  } catch { return null; }
}

async function scan({ ips = neighbors(), ask = get } = {}) {
  const found = [];
  const left = [...ips];
  const worker = async () => {
    for (let ip = left.shift(); ip; ip = left.shift()) {
      const got = await ask(`http://${ip}:8001/api/v2/`);
      const tv = got && readTv(ip, got.text);
      if (tv) found.push(tv);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return found.sort((a, b) => a.name.localeCompare(b.name) || a.ip.localeCompare(b.ip));
}

/** The id of the screen of the YouTube open on that TV, or null while it is closed. */
async function screenOf(ip, ask = get) {
  if (!isHome(ip)) return null;
  const told = (await ask(`http://${ip}:7678/nservice/`, 3000))?.headers["application-url"];
  let base = `http://${ip}:8080/ws/apps/`;
  // Only an address of that same TV counts.
  try { if (new URL(told).hostname === ip) base = told.replace(/\/*$/, "/"); } catch {}
  const text = (await ask(`${base}YouTube`, 3000))?.text ?? "";
  if (!/<state>\s*running\s*<\/state>/i.test(text)) return null;
  return /<screenId>\s*([\w-]{8,100})\s*<\/screenId>/i.exec(text)?.[1] ?? null;
}

module.exports = { isHome, neighbors, readTv, scan, screenOf };
