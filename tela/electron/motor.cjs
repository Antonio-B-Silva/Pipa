// O motor em Blood: acompanha as TVs e fala uma linha de JSON por vez.
const { spawn } = require("node:child_process");
const { EventEmitter } = require("node:events");

const ACTS = new Set(["play", "pause", "next", "video", "block", "allow", "swap", "forget", "ban", "unban", "mode", "master"]);
const TEXTS = ["tv", "video_id", "title", "channel", "channel_id", "mode"];

class Motor extends EventEmitter {
  /** O programa, a pasta que tem `dados/` e o script que aperta o controle da TV. */
  constructor(exe, home, remote) {
    super();
    Object.assign(this, { exe, home, remote });
    this.ending = false;
    this.wait = 1000;
    // A última notícia e o último histórico, para a janela que abrir depois.
    this.last = null;
    this.past = null;
    this.start();
  }

  start() {
    const child = spawn(this.exe, [], { cwd: this.home, env: { ...process.env, PIPA_CONTROLE: this.remote }, windowsHide: true, stdio: ["pipe", "pipe", "ignore"] });
    this.child = child;
    let gone = false;
    const lost = () => {
      if (gone) return;
      gone = true;
      this.child = null;
      this.last = null;
      if (this.ending) return this.emit("ended");
      // Sem motor nada é bloqueado: a tela avisa enquanto ele volta.
      this.emit("line", { kind: "down" });
      setTimeout(() => this.ending || this.start(), this.wait);
      this.wait = Math.min(this.wait * 2, 30000);
    };
    child.on("error", lost);
    child.on("exit", lost);
    child.stdin.on("error", () => {});
    let rest = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (text) => {
      const lines = (rest + text).split("\n");
      rest = lines.pop();
      for (const line of lines) {
        let said;
        try { said = JSON.parse(line); } catch { continue; }
        if (said.kind === "news") { this.last = said; this.wait = 1000; }
        if (said.kind === "history") this.past = said;
        this.emit("line", said);
      }
    });
  }

  said() { return [this.past, this.last ?? (this.wait > 1000 ? { kind: "down" } : null)].filter(Boolean); }

  ask(order) {
    if (!this.child || !order || !ACTS.has(order.act)) return false;
    const clean = { act: order.act, for_kids: order.for_kids === true };
    for (const k of TEXTS) clean[k] = String(order[k] ?? "").slice(0, 300);
    this.child.stdin.write(JSON.stringify(clean) + "\n");
    return true;
  }

  // Fechar a entrada é o pedido de parada; só insiste se ele não sair.
  end() {
    this.ending = true;
    if (!this.child) return Promise.resolve();
    const child = this.child;
    return new Promise((done) => {
      const timer = setTimeout(() => { child.kill(); done(); }, 6000);
      this.once("ended", () => { clearTimeout(timer); done(); });
      child.stdin.end();
    });
  }
}

module.exports = { Motor };
