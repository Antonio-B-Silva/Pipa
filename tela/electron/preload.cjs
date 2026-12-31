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
  tip: (text) => ipcRenderer.send("tip", String(text)),
  ...Object.fromEntries(["ready", "news", "board", "leave", "stay", "quit", "hide", "hidden", "grab", "drop"].map((name) => [name, say(name)])),
});
