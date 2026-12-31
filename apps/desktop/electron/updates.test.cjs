const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { Updates, newer } = require("./updates.cjs");

const TAR = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
const temp = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pipa-updates-"));
  // The program the swap opened may take a moment to quit.
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }));
  return dir;
};
const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const read = (...p) => fs.readFileSync(path.join(...p), "utf8");

/** A make-believe GitHub with one published version. */
function github(dir, { tag = "v0.2.0", sum } = {}) {
  write(path.join(dir, "package", "Pipa", "Pipa.exe"), "new");
  execFileSync(TAR, ["-a", "-cf", path.join(dir, "p.zip"), "-C", path.join(dir, "package"), "Pipa"]);
  const zip = fs.readFileSync(path.join(dir, "p.zip"));
  const asked = [];
  return { asked, fetch: async (url) => {
    asked.push(url);
    if (url === "api") return tag ? Response.json({ tag_name: tag }) : new Response("", { status: 404 });
    if (url === `files/${tag}/SHA256SUMS.txt`) return new Response(`${sum ?? createHash("sha256").update(zip).digest("hex")}  Pipa-windows-x64.zip\r\n`);
    if (url === `files/${tag}/Pipa-windows-x64.zip`) return new Response(zip, { headers: { "content-length": String(zip.length) } });
    return new Response("", { status: 404 });
  } };
}
const make = (dir, web, version = "0.1.0") => new Updates({ program: path.join(dir, "Pipa"), script: "", version, fetch: web.fetch, source: { latest: "api", files: "files" } });

test("only a stable and higher version is news", () => {
  assert.ok(newer("v0.2.0", "0.1.9") && newer("1.0.0", "0.99.99") && newer("0.10.0", "0.9.0"));
  assert.ok(!newer("0.1.0", "0.1.0") && !newer("0.1.0", "0.2.0") && !newer("v0.3.0-beta", "0.1.0") && !newer("../x", "0.1.0") && !newer(undefined, "0.1.0"));
});

test("downloads, checks and keeps it for the next start", async (t) => {
  const dir = temp(t), web = github(dir), v = make(dir, web);
  await v.look();
  assert.deepEqual(v.now, { step: "ready", version: "0.2.0", part: 100 });
  assert.equal(make(dir, web).now.step, "ready");
  assert.equal(make(dir, web, "0.2.0").now.step, "idle");
});

test("a file that does not match is refused", async (t) => {
  const dir = temp(t), v = make(dir, github(dir, { sum: "0".repeat(64) }));
  await v.look();
  assert.equal(v.now.step, "failed");
  assert.equal(v.kept(), null);
});

test("with no new version nothing is downloaded", async (t) => {
  for (const tag of ["v0.1.0", null]) {
    const dir = temp(t), web = github(dir, { tag }), v = make(dir, web);
    await v.look();
    assert.equal(v.now.step, "none");
    assert.deepEqual(web.asked, ["api"]);
  }
});

/** Runs the real swap, with a Windows program standing in for Pipa. */
function swap(root) {
  execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "swap.ps1"), "-Program", path.join(root, "Pipa"), "-WaitFor", "2147483632"], { stdio: "ignore" });
}
function install(root) {
  fs.mkdirSync(path.join(root, "Pipa"), { recursive: true });
  fs.copyFileSync(path.join(process.env.SystemRoot, "System32", "where.exe"), path.join(root, "Pipa", "Pipa.exe"));
  write(path.join(root, "Pipa", "version.txt"), "old");
  write(path.join(root, "data", "rules.json"), "my rules");
}

test("the swap renews the program without touching the data", (t) => {
  const root = temp(t);
  install(root);
  fs.cpSync(path.join(root, "Pipa"), path.join(root, "Pipa.new", "Pipa"), { recursive: true });
  write(path.join(root, "Pipa.new", "Pipa", "version.txt"), "new");
  write(path.join(root, "Pipa.new", "data", "rules.json"), "empty");
  swap(root);
  assert.equal(read(root, "Pipa", "version.txt"), "new");
  assert.equal(read(root, "Pipa.previous", "version.txt"), "old");
  assert.equal(read(root, "data", "rules.json"), "my rules");
});

test("the swap goes on after the program that asked for it quits", async (t) => {
  // A space and an & in the path, which the command line could trip on.
  const root = path.join(temp(t), "home & kids");
  install(root);
  fs.cpSync(path.join(root, "Pipa"), path.join(root, "Pipa.new", "Pipa"), { recursive: true });
  write(path.join(root, "Pipa.new", "Pipa", "version.txt"), "new");
  write(path.join(root, "Pipa.new", "ready.json"), '{"version":"0.2.0"}');
  const ask = `const { Updates } = require("./updates.cjs"); process.exit(new Updates({ program: ${JSON.stringify(path.join(root, "Pipa"))}, script: require("node:path").resolve("swap.ps1"), version: "0.1.0" }).swap() ? 0 : 1)`;
  execFileSync(process.execPath, ["-e", ask], { cwd: __dirname });
  const seen = () => { try { return read(root, "Pipa", "version.txt"); } catch { return ""; } };
  for (let i = 0; i < 100 && seen() !== "new"; i++) await new Promise((r) => setTimeout(r, 200));
  assert.equal(seen(), "new");
});

test("when the new version cannot go in, the current one comes back", (t) => {
  const root = temp(t);
  install(root);
  swap(root);
  assert.equal(read(root, "Pipa", "version.txt"), "old");
});
