import assert from "node:assert/strict";
import { test } from "node:test";
import type { Goal } from "./goals.ts";
import { bars, csvOf, datesOf, daysOf, fileName, goalLines, goalRows, inScope, type Scope, videoRows } from "./report.ts";
import { dayOf, type Entry } from "./stats.ts";

const MIN = 6e4;
// December 30th of 2026 is a Wednesday.
const at = (d: number, h: number, m = 0, month = 11) => +new Date(2026, month, d, h, m);
const day = (d: number, month = 11) => dayOf(at(d, 12, 0, month));
const seen = (started_ms: number, min: number, more: Partial<Entry> = {}): Entry =>
  ({ tv: "Quarto", video_id: "abc", title: "Título", channel: "Canal", channel_id: "c", started_ms, watched_ms: min * MIN, note: "", profile: "kids", duration_ms: 0, short: false, category: null, ...more });
const goal = (kind: Goal["kind"], amount: number, more: Partial<Goal> = {}): Goal => ({ id: kind, kind, amount, tv: "", profile: "", ...more });
const now = at(30, 12);
const december: Scope = { tv: "", profile: "", first: day(1), last: day(30) };

test("periods follow the calendar, with weeks from Monday", () => {
  assert.deepEqual(daysOf("week", [], now), [day(28), day(30)]);
  assert.deepEqual(daysOf("lastWeek", [], now), [day(21), day(27)]);
  assert.deepEqual(daysOf("month", [], now), [day(1), day(30)]);
  assert.deepEqual(daysOf("lastMonth", [], now), [day(1, 10), day(30, 10)]);
  assert.deepEqual(daysOf("lastMonth", [], +new Date(2026, 0, 5)), [dayOf(+new Date(2025, 11, 1)), dayOf(+new Date(2025, 11, 31))]);
  assert.deepEqual(daysOf("7", [], now), [day(24), day(30)]);
  assert.deepEqual(daysOf("all", [seen(at(3, 9), 1), seen(at(2, 9), 1)], now), [day(2), day(30)]);
  assert.deepEqual(daysOf("all", [], now), [day(30), day(30)]);
});

test("only the TV, the profile and the days asked for come in", () => {
  const all = [seen(at(30, 9), 1), seen(at(30, 9), 1, { tv: "Sala" }), seen(at(30, 10), 1, { profile: "normal" }), seen(at(30, 9, 0, 10), 1)];
  assert.equal(inScope(all, december).length, 3);
  assert.equal(inScope(all, { ...december, tv: "Quarto", profile: "kids" }).length, 1);
});

test("the bars go by day, week or month, and lose no time", () => {
  const all = [seen(at(30, 9), 10), seen(at(1, 9), 20), seen(at(2, 9, 0, 2), 30)];
  for (const [first, by, count] of [[day(1), "dia", 30], [day(1, 10), "semana", 10], [day(1, 2), "mês", 10]] as const) {
    const b = bars(all, first, day(30));
    assert.deepEqual([b.by, b.list.length], [by, count]);
    assert.equal(b.list.reduce((s, x) => s + x.ms, 0) / MIN, by === "mês" ? 60 : 30);
  }
});

test("a goal counts each day decided; today only when already passed", () => {
  const all = [seen(at(28, 9), 30), seen(at(29, 9), 90), seen(at(30, 9), 30)];
  const [line] = goalLines([goal("day", 60)], all, december, now, []);
  assert.deepEqual([line.kept, line.done, line.rounds.length], [1, 2, 3]);
  const [passed] = goalLines([goal("day", 20)], all, december, now, []);
  assert.deepEqual([passed.kept, passed.done], [0, 3]);
});

test("a week belongs to the period where it ends, and the current one is still going", () => {
  const all = [seen(at(30, 9, 0, 10), 60), seen(at(5, 9), 60), seen(at(22, 9), 30), seen(at(29, 9), 30)];
  const [line] = goalLines([goal("week", 90)], all, december, now, []);
  assert.deepEqual(line.rounds.map((r) => [r.first, r.value / MIN, r.kept, r.going]), [[day(30, 10), 120, false, false], [day(21), 30, true, false], [day(28), 30, true, true]]);
  assert.deepEqual([line.kept, line.done], [1, 2]);
  assert.equal(goalLines([goal("week", 90)], all, { ...december, first: day(1, 10), last: day(30, 10) }, now, [])[0].rounds.length, 0);
});

test("a goal of another TV or profile stays out", () => {
  const goals = [goal("day", 60), goal("shorts", 60, { tv: "Sala" }), goal("again", 2, { profile: "normal" })];
  assert.deepEqual(goalLines(goals, [], { ...december, tv: "Quarto", profile: "kids" }, now, []).map((l) => l.goal.id), ["day"]);
});

test("the spreadsheet opens in Excel in Portuguese and runs no formula", () => {
  const text = csvOf(videoRows([seen(at(30, 9, 5), 1.5, { title: '=HYPERLINK("x";"y")', duration_ms: 3 * MIN, note: "blocked", category: 27 })]));
  assert.ok(text.startsWith("\uFEFFData;Hora;TV"));
  assert.equal(text.split("\r\n")[1], `30/12/2026;09:05;Quarto;Infantil;"'=HYPERLINK(""x"";""y"")";Canal;Vídeo;1,5;3;50;Educação;Bloqueado;https://www.youtube.com/watch?v=abc`);
  const rows = goalRows(goalLines([goal("day", 60)], [seen(at(29, 9), 90), seen(at(30, 9), 30)], december, now, []));
  assert.deepEqual(rows.slice(1).map((r) => [r[1], r[4], r[6], r[7], r[8]]), [["1 h", "29/12/2026", 90, "min", "Não cumprida"], ["1 h", "30/12/2026", 30, "min", "Em andamento"]]);
});

test("the file says what it is about", () => {
  assert.equal(fileName("videos", { ...december, tv: "Sala de estar + Avó", profile: "kids" }), "pipa-videos-sala-de-estar-avo-infantil-2026-12-01-a-2026-12-30");
  assert.equal(fileName("metas", { ...december, first: day(30) }), "pipa-metas-2026-12-30");
  assert.equal(datesOf(december), "01/12/2026 a 30/12/2026");
});
