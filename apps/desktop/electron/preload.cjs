const { contextBridge, ipcRenderer } = require("electron");

const hear = (name) => (fn) => {
  const on = (_e, value) => fn(value);
  ipcRenderer.on(name, on);
  return () => ipcRenderer.removeListener(name, on);
};
const say = (name) => () => ipcRenderer.send(name);

contextBridge.exposeInMainWorld("pipa", {
  onLine: hear("line"),
  onShell: hear("shell"),
  ask: (order) => ipcRenderer.send("ask", order),
  save: (change) => ipcRenderer.send("save", change),
  autostart: (on) => ipcRenderer.send("autostart", on === true),
  size: (width, height) => ipcRenderer.send("size", { width, height }),
  scan: () => ipcRenderer.invoke("scan"),
  join: (tv, ip) => ipcRenderer.invoke("join", { tv: String(tv), ip: String(ip) }),
  erase: (what) => ipcRenderer.invoke("erase", String(what)),
  key: (key) => ipcRenderer.invoke("key", String(key)),
  export: (file) => ipcRenderer.invoke("export", file),
  sheet: () => ipcRenderer.invoke("sheet"),
  tip: (text) => ipcRenderer.send("tip", String(text)),
  ...Object.fromEntries(["ready", "drawn", "news", "board", "leave", "stay", "quit", "hide", "hidden", "grab", "drop", "look", "update", "reveal", "printed"].map((name) => [name, say(name)])),
});
