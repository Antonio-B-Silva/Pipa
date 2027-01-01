// Everything that played, in SQLite: `data/pipa.db`. Whoever wants to know what changed
// listens to "change".
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const DAY = 864e5;
/** YouTube takes nothing longer than three minutes as a Short. */
const LONGEST_SHORT_MS = 182e3;
/** Each step takes the file from one version to the next. Those out there never change. */
const STEPS = [`
  CREATE TABLE videos (
    video_id TEXT PRIMARY KEY, title TEXT NOT NULL, channel TEXT NOT NULL, channel_id TEXT NOT NULL,
    duration_ms INTEGER NOT NULL DEFAULT 0, short INTEGER
  ) STRICT;
  CREATE TABLE viewings (
    tv TEXT NOT NULL, started_ms INTEGER NOT NULL, video_id TEXT NOT NULL REFERENCES videos, watched_ms INTEGER NOT NULL,
    note TEXT NOT NULL, profile TEXT NOT NULL, PRIMARY KEY (tv, started_ms)
  ) STRICT, WITHOUT ROWID;
  CREATE INDEX viewings_by_time ON viewings (started_ms);
  CREATE INDEX viewings_by_video ON viewings (video_id);
  CREATE TABLE marks (name TEXT PRIMARY KEY, value INTEGER NOT NULL) STRICT, WITHOUT ROWID;
`, "ALTER TABLE videos ADD COLUMN category INTEGER;"];
const ROWS = `SELECT v.tv, v.started_ms, v.watched_ms, v.note, v.profile, o.video_id, o.title, o.channel, o.channel_id, o.duration_ms, o.short, o.category
  FROM viewings v JOIN videos o USING (video_id)`;

const text = (v) => (typeof v === "string" ? v : "");
const whole = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
/** `short` is true, false, or null while nobody knows. */
const row = (r) => ({ ...r, short: r.short === null ? null : r.short === 1 });

class History extends EventEmitter {
  constructor(dir) {
    super();
    this.dir = dir;
    this.db = this.open(path.join(dir, "pipa.db"));
    this.sql = {
      video: this.db.prepare(`INSERT INTO videos (video_id, title, channel, channel_id, duration_ms, short) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET title = iif(excluded.title = '', title, excluded.title), channel = iif(excluded.channel = '', channel, excluded.channel),
        channel_id = iif(excluded.channel_id = '', channel_id, excluded.channel_id), duration_ms = max(duration_ms, excluded.duration_ms), short = coalesce(excluded.short, short)`),
      viewing: this.db.prepare(`INSERT INTO viewings (tv, started_ms, video_id, watched_ms, note, profile) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET watched_ms = max(watched_ms, excluded.watched_ms), note = iif(excluded.note = '', note, excluded.note), profile = iif(excluded.profile = '', profile, excluded.profile)`),
      one: this.db.prepare(`${ROWS} WHERE v.tv = ? AND v.started_ms = ?`),
      all: this.db.prepare(`${ROWS} ORDER BY v.started_ms`),
      from: this.db.prepare(`${ROWS} WHERE v.started_ms >= ? ORDER BY v.started_ms`),
      unknown: this.db.prepare("SELECT video_id FROM videos WHERE short IS NULL ORDER BY rowid DESC"),
      bare: this.db.prepare("SELECT video_id FROM videos WHERE category IS NULL ORDER BY rowid DESC LIMIT ?"),
      about: this.db.prepare(`UPDATE videos SET category = ?1, duration_ms = max(duration_ms, ?2), short = iif(?2 > ${LONGEST_SHORT_MS}, 0, short) WHERE video_id = ?3`),
      of: this.db.prepare(`${ROWS} WHERE o.video_id = ? ORDER BY v.started_ms`),
      kind: this.db.prepare("UPDATE videos SET short = ? WHERE video_id = ?"),
    };
    this.bring();
  }

  /** A damaged file is put aside, never erased. With nowhere to write, the history lives
      in memory: blocking matters more. */
  open(file) {
    const ready = (where) => {
      const db = new DatabaseSync(where);
      try {
        // Erased rows are overwritten, not only unlinked.
        db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON");
        const { user_version: at } = db.prepare("PRAGMA user_version").get();
        if (at < STEPS.length) db.exec(`BEGIN; ${STEPS.slice(at).join("\n")} PRAGMA user_version = ${STEPS.length}; COMMIT`);
        return db;
      } catch (e) { db.close(); throw e; }
    };
    try { return ready(file); } catch {}
    this.damaged = true;
    try {
      for (const end of ["", "-wal", "-shm"]) if (fs.existsSync(file + end)) fs.renameSync(file + end, `${file}.damaged-${Date.now()}${end}`);
      return ready(file);
    } catch { return ready(":memory:"); }
  }

  /** The history of versions before 0.4.0, once. Its file only goes away after every
      viewing is in the database. */
  bring() {
    const old = path.join(this.dir, "history.json");
    let entries;
    try { entries = JSON.parse(fs.readFileSync(old, "utf8")); } catch { return; }
    if (!Array.isArray(entries) || this.db.location() === null) return;
    try {
      this.add(entries);
      if (entries.some((e) => text(e?.tv) && !this.sql.one.get(e.tv, whole(e.started_ms)))) return;
      const recent = path.join(this.dir, "recent.json");
      if (!fs.existsSync(recent)) fs.writeFileSync(recent, JSON.stringify(entries.slice(-300)));
      fs.rmSync(old);
    } catch {}
  }

  mark(name) { return this.db.prepare("SELECT value FROM marks WHERE name = ?").get(name)?.value ?? 0; }

  /** Adds viewings, or updates those already there. What was erased does not come back. */
  add(entries) {
    const erased = this.mark("erased");
    const mine = entries.filter((e) => text(e?.tv) && text(e.video_id) && whole(e.started_ms) >= Math.max(erased, 1));
    this.db.exec("BEGIN");
    try {
      for (const e of mine) {
        const long = whole(e.duration_ms);
        this.sql.video.run(e.video_id, text(e.title), text(e.channel), text(e.channel_id), long, long > LONGEST_SHORT_MS ? 0 : null);
        this.sql.viewing.run(e.tv, e.started_ms, e.video_id, whole(e.watched_ms), text(e.note), text(e.profile));
      }
      this.db.exec("COMMIT");
    } catch (e) { this.db.exec("ROLLBACK"); throw e; }
    if (mine.length) this.emit("change", mine.map((e) => row(this.sql.one.get(e.tv, e.started_ms))));
  }

  /** Every viewing, oldest first. */
  all() { return this.sql.all.all().map(row); }

  /** What started since then, oldest first. */
  from(ms) { return this.sql.from.all(ms).map(row); }

  /** Videos that may be Shorts, latest first. */
  unknown() { return this.sql.unknown.all().map((v) => v.video_id); }

  /** Says whether a video is a Short. */
  tell(video_id, short) {
    this.sql.kind.run(short ? 1 : 0, video_id);
    this.emit("change", this.sql.of.all(video_id).map(row));
  }

  /** Videos nobody asked the category of, latest first. */
  bare(most) { return this.sql.bare.all(most).map((v) => v.video_id); }

  /** Says the category and the length of some videos. */
  describe(videos) {
    for (const v of videos) this.sql.about.run(v.category, v.duration_ms, v.video_id);
    this.emit("change", videos.flatMap((v) => this.sql.of.all(v.video_id).map(row)));
  }

  /** Erases what started before then, for good; how many viewings went. */
  erase(before) {
    const { changes } = this.db.prepare("DELETE FROM viewings WHERE started_ms < ?").run(before);
    this.db.exec("DELETE FROM videos WHERE video_id NOT IN (SELECT video_id FROM viewings)");
    this.db.prepare("INSERT INTO marks VALUES ('erased', ?) ON CONFLICT DO UPDATE SET value = max(value, excluded.value)").run(before);
    if (changes) this.db.exec("VACUUM; PRAGMA wal_checkpoint(TRUNCATE)");
    return Number(changes);
  }

  close() { if (this.db.isOpen) this.db.close(); }
}

/** The start of what is kept, for that many days; 0 keeps everything. */
const since = (days, now = Date.now()) => (days ? now - days * DAY : 0);

module.exports = { History, since };
