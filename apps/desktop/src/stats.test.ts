import assert from "node:assert/strict";
import { test } from "node:test";
import { byChannel, byDay, byFormat, byHour, clock, cut, dayOf, distinct, merge, only, spell, total, type Entry } from "./stats.ts";

const at = (d: number, h: number, m = 0) => +new Date(2026, 11, d, h, m);
const seen = (started_ms: number, min: number, more: Partial<Entry> = {}): Entry =>
  ({ tv: "Quarto", video_id: "v", title: "t", channel: "Canal", channel_id: "c", started_ms, watched_ms: min * 6e4, note: "", profile: "kids", duration_ms: 0, short: null, ...more });

test("the day turns at local midnight, and an idle day is zero", () => {
  const first = dayOf(at(29, 12));
  assert.deepEqual(byDay([seen(at(29, 23, 59), 1), seen(at(31, 0, 0), 2)], first, first + 2), [6e4, 0, 12e4]);
});

test("a video that crosses the hour counts in both", () => {
  // 2026-12-31 is a Thursday.
  const h = byHour([seen(at(31, 17, 50), 25)]);
  assert.equal(h[3][17], 10 * 6e4);
  assert.equal(h[3][18], 15 * 6e4);
  assert.equal(h.flat().reduce((a, b) => a + b), 25 * 6e4);
});

test("filters, channels and cuts", () => {
  const all = [seen(1, 1), seen(2, 5, { channel_id: "d", channel: "Outro", profile: "normal" }), seen(3, 1, { tv: "Sala", note: "blocked" })];
  assert.deepEqual(only(all, "Quarto", "").map((e) => e.started_ms), [2, 1]);
  assert.equal(only(all, "", "normal").length, 1);
  assert.deepEqual(byChannel(all).map((c) => [c.name, c.videos]), [["Outro", 1], ["Canal", 2]]);
  assert.equal(cut(all), 1);
  assert.equal(total(all), 7 * 6e4);
  assert.equal(distinct(all, (e) => e.channel_id).length, 2);
});

test("time in words", () => {
  assert.deepEqual([0, 3e4, 38 * 6e4, 65 * 6e4, 12e6].map((m) => spell(m)), ["0 min", "menos de 1 min", "38 min", "1 h 5 min", "3 h 20 min"]);
  assert.deepEqual([65 * 6e4, 72e5].map((m) => spell(m, true)), ["1h05", "2h"]);
  assert.deepEqual([65e3, 3661e3].map(clock), ["1:05", "1:01:01"]);
});

test("Shorts and videos are counted apart, and the unknown in neither", () => {
  const all = [seen(1, 1, { short: true }), seen(2, 5, { short: false }), seen(3, 2)];
  assert.deepEqual(byFormat(all), { short: { ms: 6e4, videos: 1 }, video: { ms: 3e5, videos: 1 }, unknown: { ms: 12e4, videos: 1 } });
  assert.deepEqual(only(all, "", "", "short").map((e) => e.started_ms), [1]);
  assert.deepEqual(only(all, "", "", "video").map((e) => e.started_ms), [2]);
});

test("news of a viewing updates it, or adds it in its place", () => {
  const all = [seen(1, 1), seen(5, 1)];
  assert.deepEqual(merge(all, [seen(5, 3), seen(3, 2)]).map((e) => [e.started_ms, e.watched_ms / 6e4]), [[1, 1], [3, 2], [5, 3]]);
});
