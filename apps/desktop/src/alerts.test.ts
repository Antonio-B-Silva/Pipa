import assert from "node:assert/strict";
import { test } from "node:test";
import { changeNotice, changes, detail, finder, found, foundVideos, isWord, TOPICS, wordNotice, wordsOf } from "./alerts.ts";
import { dayOf, type Entry } from "./stats.ts";

const MIN = 6e4;
// December 30th of 2026 is a Wednesday.
const at = (d: number, h: number, m = 0) => +new Date(2026, 11, d, h, m);
const seen = (started_ms: number, min: number, more: Partial<Entry> = {}): Entry =>
  ({ tv: "Quarto", video_id: `v${started_ms}`, title: "t", channel: "Canal", channel_id: "c", started_ms, watched_ms: min * MIN, note: "", profile: "kids", duration_ms: 0, short: false, category: null, ...more });
const today = dayOf(at(30, 12));
const usual = [21, 22, 23, 24, 28, 29].map((d) => seen(at(d, 16), 40));
const kinds = (all: Entry[]) => changes(all, today, today).map((c) => c.kind);

test("only whole words count, whatever the accents, capitals and marks", () => {
  const look = finder(["aposta", "caça níquel", "+18", "bet"]);
  assert.deepEqual(["Dicas de APOSTAS!", "#aposta", "Caça-Níquel grátis", "conteúdo +18", "minha bet.", "apostador", "alfabeto", "Beto e a bola", "nota 18"].map(look), ["aposta", "aposta", "caça níquel", "+18", "bet", "", "", "", ""]);
  assert.equal(finder([])("aposta"), "");
  assert.deepEqual([isWord("+"), isWord("gol"), isWord("a".repeat(41))], [false, true, false]);
});

test("every suggested word finds itself", () => {
  for (const t of Object.values(TOPICS)) for (const w of t.words) assert.equal(finder([w])(`Veja: ${w.toUpperCase()}!`), w);
});

test("a word left out stays out, and the person's own count with the topics off", () => {
  const all = [seen(1, 1, { title: "Aposta alta" }), seen(2, 1, { title: "Cassino" }), seen(3, 1, { channel: "Slime da Bia" })];
  assert.deepEqual(found(all, { topics: ["bets"], muted: ["aposta"], words: ["slime"] }).map((f) => f.word), ["cassino", "slime"]);
  assert.deepEqual(wordsOf({ topics: [], muted: [], words: ["slime"] }), ["slime"]);
});

test("a video seen many times is one line, with its latest viewing", () => {
  const all = [seen(1, 2), seen(9, 3), seen(5, 1)].map((e) => ({ ...e, video_id: "a", title: "Aposta" }));
  const [v, ...rest] = foundVideos(all, { topics: ["bets"], muted: [], words: [] });
  assert.deepEqual([v.e.started_ms, v.times, v.ms, rest.length], [9, 3, 6 * MIN, 0]);
});

test("twice the usual time is a change, and a little more is not", () => {
  assert.deepEqual(kinds([...usual, seen(at(30, 16), 90)]), ["time"]);
  assert.deepEqual(kinds([...usual, seen(at(30, 16), 75)]), []);
  assert.equal(detail(changes([...usual, seen(at(30, 16), 90)], today, today)[0]), "1 h 30 min, e o costume é 40 min");
});

test("without enough days alike nothing is strange, and weekends do not count for a weekday", () => {
  assert.deepEqual(kinds([...usual.slice(3), seen(at(30, 16), 300)]), []);
  assert.deepEqual(kinds([...[5, 6, 12, 13, 19, 20, 26, 27].map((d) => seen(at(d, 16), 40)), seen(at(30, 16), 300)]), []);
});

test("an hour never used is a change, one beside the usual is not, and each profile has its own", () => {
  const night = changes([...usual, seen(at(30, 23), 20)], today, today);
  assert.deepEqual([night.map((c) => [c.kind, c.than]), changeNotice(night).content], [[["hour", 23]], "20 min a partir das 23h, quando a TV não costuma ser usada. TV Quarto, perfil infantil."]);
  assert.deepEqual(kinds([...usual, seen(at(30, 17), 20)]), []);
  assert.deepEqual(kinds([...usual, seen(at(30, 23), 5)]), []);
  assert.deepEqual(kinds([...usual, seen(at(30, 23), 20, { profile: "normal" })]), []);
});

test("several changes of one day make one notice", () => {
  const both = changes([...usual, seen(at(30, 22), 50), seen(at(30, 16), 50)], today, today);
  assert.deepEqual(both.map((c) => c.kind), ["time", "hour"]);
  assert.equal(changeNotice(both).title, "O dia está longe do costume");
});

test("a day of new channels is a change only where they used to be few", () => {
  assert.deepEqual(kinds([...usual, seen(at(30, 16), 50, { channel_id: "n" })]), ["fresh"]);
  assert.deepEqual(kinds([...usual.map((e, i) => ({ ...e, channel_id: `o${i}` })), seen(at(30, 16), 50, { channel_id: "n" })]), []);
});

test("many videos make one notice, and a long title is cut", () => {
  const f = { e: seen(1, 1, { title: "x".repeat(200) }), word: "aposta" };
  assert.ok(wordNotice([f]).content.length < 250);
  assert.equal(wordNotice([f]).title, "Palavra sensível: aposta");
  assert.equal(wordNotice([f, f]).title, "2 vídeos com palavras sensíveis");
});
