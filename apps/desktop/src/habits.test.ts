import assert from "node:assert/strict";
import { test } from "node:test";
import { glances, inARow, newcomers, outside, reaches, reachOf, repeated, sessions, themes, timeBy, within } from "./habits.ts";
import { byHour, type Entry } from "./stats.ts";

const MIN = 6e4;
const at = (d: number, h: number, m = 0) => +new Date(2026, 11, d, h, m);
const seen = (started_ms: number, min: number, more: Partial<Entry> = {}): Entry =>
  ({ tv: "Quarto", video_id: "v", title: "t", channel: "Canal", channel_id: "c", started_ms, watched_ms: min * MIN, note: "", profile: "kids", duration_ms: 10 * MIN, short: false, category: null, ...more });

test("how far each video got, and what cannot be told", () => {
  assert.deepEqual([seen(1, 9), seen(1, 5), seen(1, 4.9), seen(1, 30), seen(1, 9, { note: "blocked" }), seen(1, 9, { duration_ms: 0 })].map(reachOf), ["most", "half", "less", "most", "cut", "unknown"]);
  assert.deepEqual(reaches([seen(1, 9), seen(2, 9), seen(3, 1, { short: true }), seen(4, 1, { short: null })]), [
    { format: "video", reach: "most", value: 2 }, { format: "short", reach: "less", value: 1 }, { format: "unknown", reach: "less", value: 1 },
  ]);
});

test("a long break, or another TV, is another session", () => {
  const all = [seen(at(30, 10), 10), seen(at(30, 10, 30), 10), seen(at(30, 11, 15), 5), seen(at(30, 10, 5), 60, { tv: "Sala" })];
  assert.deepEqual(sessions(all).map((s) => [s.tv, s.ms / MIN, s.videos]), [["Sala", 60, 1], ["Quarto", 20, 2], ["Quarto", 5, 1]]);
});

test("the agreed hours, also across midnight", () => {
  const hours = byHour([seen(at(30, 7), 10), seen(at(30, 12), 20), seen(at(30, 23), 30)]);
  assert.equal(outside(hours, [8, 20]) / MIN, 40);
  assert.equal(outside(hours, [22, 8]) / MIN, 20);
});

test("a new channel is one never seen before, if there is a before", () => {
  const all = [seen(at(1, 10), 10), seen(at(30, 10), 30), seen(at(30, 12), 10, { channel_id: "d", channel: "Outro" })];
  const found = newcomers(all, at(29, 0))!;
  assert.deepEqual([found.fresh.map((c) => c.name), found.part], [["Outro"], 0.25]);
  assert.equal(newcomers(all, at(1, 0)), null);
});

test("glances leave out what was cut, what ended and what may still go on", () => {
  const now = at(30, 12);
  const old = now - 10 * MIN;
  assert.equal(glances([seen(old, 0.2), seen(old, 0.2, { note: "blocked" }), seen(old, 0.2, { duration_ms: 12e3 }), seen(now - 1e4, 0.1), seen(old, 5)], now).length, 1);
});

test("in a row is right after one that ended", () => {
  const a = at(30, 10);
  assert.deepEqual(inARow([seen(a, 10), seen(a + 10 * MIN + 5e3, 2), seen(a + 12 * MIN + 6e3, 10), seen(a + 30 * MIN, 1)]).map((e) => e.started_ms), [a + 10 * MIN + 5e3]);
});

test("a video repeats in many viewings or in a single long one", () => {
  const again = [seen(at(30, 9), 10), seen(at(30, 10), 10), seen(at(30, 11), 10), seen(at(30, 12), 41, { video_id: "w" }), seen(at(30, 9), 10, { video_id: "x" }), seen(at(29, 9), 10, { video_id: "x" })];
  assert.deepEqual(repeated(again).map((r) => [r.e.video_id, r.times]), [["w", 4], ["v", 3]]);
});

test("themes are words of different videos, without the empty ones", () => {
  const all = [seen(1, 1, { video_id: "a", title: "Vulcão de papel para você" }), seen(2, 1, { video_id: "a", title: "Vulcão de papel para você" }), seen(3, 1, { video_id: "b", title: "VULCAO para todos" })];
  assert.deepEqual(themes(all).map((t) => t.videos), [2]);
  assert.deepEqual(timeBy(all, (e) => e.video_id), [{ id: "a", ms: 2 * MIN }, { id: "b", ms: MIN }]);
});

test("the last hour counts what was still playing in it", () => {
  const now = at(30, 12);
  const all = [seen(at(30, 10, 50), 20), seen(at(30, 10), 20), seen(at(29, 23), 1)];
  assert.deepEqual([within(all, 0, now).length, within(all, 1, now).length, within(all, 7, now).length], [1, 2, 3]);
});
