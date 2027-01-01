// Erases what Pipa keeps on this computer. Only what it wrote itself, by name: the folder
// may hold something else.
const fs = require("node:fs");
const path = require("node:path");

const CACHE = ["thumbnails"];
const EVERYTHING = [...CACHE, "pipa.db", "pipa.db-wal", "pipa.db-shm", "history.json", "recent.json", "rules.json", "tvs.json", "remotes.json", "live.json", "preferences.json", "youtube.key"];

const drop = (dir, names) => { for (const name of names) fs.rmSync(path.join(dir, name), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); };

/** The thumbnails and what the windows keep. */
async function clearCache(dir, session) {
  drop(dir, CACHE);
  await session.clearCache();
}

/** Everything. The engine and the database must be closed. */
async function clearAll(dir, session) {
  const damaged = fs.readdirSync(dir).filter((name) => name.startsWith("pipa.db.damaged-"));
  drop(dir, [...EVERYTHING, ...damaged]);
  await session.clearCache();
  await session.clearStorageData();
}

module.exports = { clearAll, clearCache };
