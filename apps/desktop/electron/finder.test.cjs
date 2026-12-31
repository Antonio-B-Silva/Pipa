const assert = require("node:assert/strict");
const test = require("node:test");
const { isHome, neighbors, scan, screenOf } = require("./finder.cjs");

const card = (address, more = {}) => ({ address, family: "IPv4", internal: false, ...more });
const answers = (map) => async (url) => (url in map ? { headers: {}, ...map[url] } : null);

test("only the neighbors on private networks are asked", () => {
  const ips = neighbors({ a: [card("192.168.0.10"), card("fe80::1", { family: "IPv6" })], b: [card("127.0.0.1", { internal: true })], c: [card("8.8.8.8")] });
  assert.equal(ips.length, 253);
  assert.ok(ips.includes("192.168.0.1") && !ips.includes("192.168.0.10"));
  assert.ok(isHome("172.20.1.1") && !isHome("172.40.1.1") && !isHome("tv.example.com"));
});

test("a scan keeps the Samsung TVs and leaves the rest", async () => {
  const ask = answers({
    "http://192.168.0.5:8001/api/v2/": { text: JSON.stringify({ type: "Samsung SmartTV", device: { name: "[TV] Kid&apos;s room", modelName: "QN55" } }) },
    "http://192.168.0.6:8001/api/v2/": { text: "<html>a printer</html>" },
    "http://192.168.0.7:8001/api/v2/": { text: '{"type":"speaker"}' },
  });
  assert.deepEqual(await scan({ ips: ["192.168.0.4", "192.168.0.5", "192.168.0.6", "192.168.0.7"], ask }), [{ ip: "192.168.0.5", name: "Kid's room", model: "QN55" }]);
});

test("the screen is told only while YouTube is open, and by that same TV", async () => {
  const app = (state) => ({ text: `<service><state>${state}</state><additionalData><screenId>abcdefgh123</screenId></additionalData></service>` });
  const ip = "192.168.0.5";
  assert.equal(await screenOf(ip, answers({ [`http://${ip}:8080/ws/apps/YouTube`]: app("running") })), "abcdefgh123");
  assert.equal(await screenOf(ip, answers({ [`http://${ip}:8080/ws/apps/YouTube`]: app("stopped") })), null);
  const told = (url) => ({ [`http://${ip}:7678/nservice/`]: { text: "", headers: { "application-url": url } } });
  assert.equal(await screenOf(ip, answers({ ...told(`http://${ip}:9090/apps`), [`http://${ip}:9090/apps/YouTube`]: app("running") })), "abcdefgh123");
  assert.equal(await screenOf(ip, answers({ ...told("http://evil.example/apps/"), "http://evil.example/apps/YouTube": app("running") })), null);
  assert.equal(await screenOf("evil.example", answers({})), null);
});
