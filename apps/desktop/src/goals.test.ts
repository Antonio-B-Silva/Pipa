import assert from "node:assert/strict";
import { test } from "node:test";
import { funnel, type Goal, holds, keptOf, type Kind, measure, morningAfter, nextRun, notice, standing } from "./goals.ts";
import type { Entry } from "./stats.ts";
import type { Beat } from "./tv.ts";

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

const on = (video_id: string, more: Partial<Beat> = {}): Beat =>
  ({ tv: "Quarto", for_kids: true, remote: true, video_id, title: "t", channel: "Canal", channel_id: "c", playing: true, state: "playing", position_ms: 0, duration_ms: 0, place_ms: 0, note: "", trouble: "", ...more });
const held = (g: Goal, all: Entry[], now: number, beats: Beat[], useful: string[] = []) => holds([g], all, now, useful, beats, new Map()).map((h) => [h.tv, h.profile, h.video_id].join("|"));

test("a limit holds its whole scope, on or off, and a night until the morning", () => {
  const all = [seen(at(30, 10), 60)];
  assert.deepEqual(held(goal("day", 60, { profile: "kids" }), all, at(30, 12), []), ["|kids|"]);
  assert.deepEqual(held(goal("day", 60, { tv: "Sala" }), all, at(30, 12), []), []);
  assert.deepEqual(held(goal("day", 60), all, at(31, 0, 1), []), []);
  assert.deepEqual([at(30, 19, 59), at(30, 20), at(31, 5, 59), at(31, 6)].map((t) => held(goal("night", 21 * 60), [], t, []).length), [0, 1, 1, 0]);
});

test("over the cap of Shorts, only what is known to be a Short is held", () => {
  const all = [seen(at(30, 9), 20, { video_id: "s", short: true }), seen(at(30, 10), 1, { video_id: "new", short: null }), seen(at(30, 11), 1, { video_id: "long" })];
  const now = at(30, 12);
  assert.deepEqual(held(goal("shorts", 15), all, now, [on("s"), on("long", { tv: "Sala" }), on("new", { tv: "Cozinha" })]), ["Quarto||s"]);
  assert.deepEqual(held(goal("shorts", 30), all, now, [on("s")]), []);
});

test("a repeated video is held after the times agreed, and never another", () => {
  const all = [9, 10, 11].map((h) => seen(at(30, h), 5, { video_id: "x" }));
  const now = at(30, 12);
  assert.deepEqual(held(goal("again", 2), all, now, [on("x")]), ["Quarto||x"]);
  assert.deepEqual(held(goal("again", 3), all, now, [on("x")]), []);
  assert.deepEqual(held(goal("again", 2), all, now, [on("y")]), []);
});

test("until the educational part is met, only the rest is held, and never without a way to tell", () => {
  const g = goal("useful", 50), now = at(30, 12);
  const fun = [seen(at(30, 9), 20, { video_id: "f" })];
  assert.deepEqual(held(g, fun, now, [on("f")], ["good"]), ["Quarto||f"]);
  assert.deepEqual(held(g, fun, now, [on("g", { channel_id: "good" }), on("?", { channel_id: "" })], ["good"]), []);
  assert.deepEqual(held(g, [...fun, seen(at(30, 10), 20, { channel_id: "good" })], now, [on("f")], ["good"]), []);
  assert.deepEqual(held(g, fun, now, [on("f")]), []);
  // With a key, a video whose category did not come yet waits.
  const keyed = [seen(at(30, 8), 1, { category: 24, video_id: "old" }), ...fun];
  assert.deepEqual(held(g, keyed, now, [on("f"), on("old", { tv: "Sala" })]), ["Sala||old"]);
});

test("a rest lasts 10 minutes whatever is tried, and then the time starts again", () => {
  const g = goal("pause", 15);
  let now = at(30, 12), run = { ms: 0, at: now, on: false, played: now, until: 0 };
  const go = (minutes: number, playing: boolean) => { for (let i = 0; i < minutes * 6; i++) { now += 1e4; run = nextRun(g, on("v", { playing }), run, now); } };
  go(10, true); go(5, false); go(4, true);
  assert.equal(run.until, 0);
  go(2, true);
  assert.ok(run.until > now);
  const until = run.until;
  go(8, true);
  assert.equal(run.until, until);
  go(4, false);
  assert.deepEqual([run.until, run.ms], [0, 0]);
  go(14, true); go(11, false); go(14, true);
  assert.equal(run.until, 0);
});

test("a goal let go comes back in the next morning", () => {
  assert.equal(morningAfter(at(30, 20)), at(31, 6));
  assert.equal(morningAfter(at(31, 1)), at(31, 6));
});
