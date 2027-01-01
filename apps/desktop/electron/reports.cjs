// Writes the reports the person asks for, where the person says.
const fs = require("node:fs");
const path = require("node:path");

const KINDS = { pdf: "PDF", csv: "Planilha CSV" };
/** If the page never says it is complete. */
const LATE_MS = 20e3;
/** In inches, as Chromium asks. The page number goes in the lower one. */
const MARGINS = { top: 0.5, bottom: 0.6, left: 0.5, right: 0.5 };
const FOOTER = `<div style="width:100%;padding:0 0.5in;font:8px 'Segoe UI',sans-serif;color:#555;display:flex;justify-content:space-between"><span>Pipa</span><span><span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;

const clean = (name) => String(name).replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").slice(0, 120) || "pipa";

class Reports {
  /** `where` asks for a file, `open` makes the window of the page to print. */
  constructor({ where, open, late = LATE_MS }) {
    Object.assign(this, { where, open, late, saved: "" });
    /** What the page being printed is about, its window and how to go on. */
    this.sheet = null;
  }

  /** `{ kind, name, text }` for a spreadsheet, `{ kind, name, job }` for a PDF. Answers
      how it went, and never twice at once. */
  async save({ kind, name, text, job }) {
    if (this.busy || !Object.hasOwn(KINDS, kind)) return { how: "failed" };
    this.busy = true;
    try {
      const file = await this.where({ name: `${clean(name)}.${kind}`, filters: [{ name: KINDS[kind], extensions: [kind] }] });
      if (!file) return { how: "canceled" };
      await fs.promises.writeFile(file, kind === "csv" ? String(text) : await this.print(job));
      this.saved = file;
      return { how: "saved", name: path.basename(file) };
    } catch (e) {
      // Excel and some PDF readers lock the file they show.
      return { how: ["EBUSY", "EPERM", "EACCES"].includes(e?.code) ? "locked" : "failed" };
    } finally {
      this.busy = false;
    }
  }

  async print(job) {
    let timer;
    const drawn = new Promise((go, fail) => {
      this.sheet = { job, go };
      timer = setTimeout(() => fail(new Error("late")), this.late);
    });
    const w = (this.sheet.window = this.open());
    try {
      await drawn;
      return await w.webContents.printToPDF({ pageSize: "A4", printBackground: true, margins: MARGINS, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: FOOTER, generateTaggedPDF: true, generateDocumentOutline: true });
    } finally {
      clearTimeout(timer);
      this.sheet = null;
      if (!w.isDestroyed()) w.destroy();
    }
  }
}

module.exports = { Reports };
