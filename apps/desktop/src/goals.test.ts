import assert from "node:assert/strict";
import { test } from "node:test";
import { funnel, type Goal, keptOf, type Kind, measure, notice, standing } from "./goals.ts";
import type { Entry } from "./stats.ts";

const MIN = 6e4;
// December 30th of 2026 is a Wednesday.
const at = (d: number, h: number, m = 0) => +new Date(2026, 11, d, h, m);
const seen = (started_ms: number, min: number, more: Partial<Entry> = {}): Entry =>
  ({ tv: "Quarto", video_id: `v${started_ms}`, title: "t", channel: "Canal", channel_id: "c", started_ms, watched_ms: min * MIN, note: "", profile: "kids", duration_ms: min * MIN, short: false, category: null, ...more });
const goal = (kind: Kind, amount: number, more: Partial<Goal> = {}): Goal => ({ id: kind, kind, amount, tv: "", profile: "", ...more });

test("a daily limit counts only its day, TV and profile, and is near from 80%", () => {
  const all = [seen(at(29, 23, 50), 20), seen(at(30, 10), 30), seen(at(30, 11), 8, { tv: "Sala", profile: "normal" })];
  const now = at(30, 12);
  assert.equal(measure(goal("day", 60), all, now, []).value / MIN, 48);
  assert.equal(measure(goal("day", 60), all, now, []).state, "near");
  assert.equal(measure(goal("day", 60, { profile: "kids" }), all, now, []).state, "ok");
  assert.equal(measure(goal("day", 30, { tv: "Quarto" }), all, now, []).state, "over");
});

test("the week starts on Monday, and Shorts have their own limit", () => {
  const all = [seen(at(27, 10), 60), seen(at(28, 10), 60), seen(at(30, 10), 12, { short: true })];
  const now = at(30, 12);
  assert.equal(measure(goal("week", 120), all, now, []).value / MIN, 72);
  const shorts = measure(goal("shorts", 15), all, now, []);
  assert.deepEqual([shorts.state, standing(goal("shorts", 15), shorts), notice(goal("shorts", 15), shorts).title], ["near", "12 min de 15 min hoje", "Faltam 3 min de Shorts hoje"]);
});

test("the night goes on past midnight, and warns a little before", () => {
  const bed = goal("night", 21 * 60);
  const all = [seen(at(29, 19, 50), 20), seen(at(30, 0, 30), 10)];
  assert.equal(measure(bed, all, at(30, 1), []).value / MIN, 20);
  assert.equal(measure(bed, all, at(30, 7), []).state, "ok");
  assert.equal(measure(bed, [seen(at(30, 19, 40), 10)], at(30, 19, 50), []).state, "near");
  assert.equal(measure(bed, [seen(at(30, 19), 10)], at(30, 19, 50), []).state, "ok");
});

test("a rest starts the count again, and the notice is about what is on now", () => {
  const all = [seen(at(30, 9), 20), seen(at(30, 9, 25), 15), seen(at(30, 10), 5)];
  const now = measure(goal("pause", 30), all, at(30, 10, 6), []);
  assert.deepEqual([now.value / MIN, now.state, now.alarm], [35, "over", null]);
  assert.equal(measure(goal("pause", 30), all, at(30, 9, 41), []).alarm?.key, at(30, 9));
});

test("a share says how much is missing, counting what it adds to the whole", () => {
  const all = [seen(at(29, 10), 70), seen(at(30, 10), 5, { category: 27 }), seen(at(30, 11), 5, { channel_id: "good" })];
  const short = measure(goal("useful", 30), all, at(30, 12), ["good"]);
  assert.deepEqual([short.state, Math.round(short.missing / MIN), short.alarm], ["open", 20, null]);
  const met = measure(goal("useful", 30), [...all, seen(at(30, 11, 30), 20, { category: 28 })], at(30, 12), ["good"]);
  assert.deepEqual([met.state, met.alarm?.state], ["met", "met"]);
});

test("repeating up to the limit is fine", () => {
  const all = [9, 10, 11].map((h) => seen(at(30, h), 10, { video_id: "v" }));
  assert.deepEqual([2, 3, 4].map((n) => measure(goal("again", n), all, at(30, 12), []).state), ["over", "near", "ok"]);
});

test("the last days kept leave out today and the idle ones", () => {
  const all = [seen(at(27, 10), 90), seen(at(28, 10), 30), seen(at(29, 20, 30), 30), seen(at(30, 10), 90)];
  assert.deepEqual(keptOf(goal("day", 60), all, at(30, 12)), { kept: 2, days: 3 });
  assert.deepEqual(keptOf(goal("night", 21 * 60), all, at(30, 12)), { kept: 2, days: 3 });
  assert.equal(keptOf(goal("week", 60), all, at(30, 12)), null);
});

test("each stage of the funnel is a part of the one before", () => {
  const all = [seen(at(30, 10), 40, { video_id: "v", category: 27 }), seen(at(30, 11), 40, { video_id: "v", category: 27 }), seen(at(30, 19, 50), 20)];
  const goals = [goal("night", 21 * 60), goal("day", 60), goal("again", 1), goal("useful", 30)];
  assert.deepEqual(funnel(all, goals, [], null).map((s) => [s.id, s.ms / MIN]), [["all", 100], ["hours", 90], ["limits", 60], ["again", 40], ["useful", 40]]);
  assert.deepEqual(funnel(all, [goal("day", 60)], [], [8, 11]).map((s) => [s.id, s.ms / MIN]), [["all", 100], ["hours", 40], ["limits", 40]]);
});
