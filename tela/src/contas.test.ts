import assert from "node:assert/strict";
import { test } from "node:test";
import { byChannel, byDay, byHour, clock, cut, dayOf, distinct, only, spell, total, type Entry } from "./contas.ts";

const at = (d: number, h: number, m = 0) => +new Date(2026, 11, d, h, m);
const seen = (started_ms: number, min: number, more: Partial<Entry> = {}): Entry =>
  ({ tv: "Quarto", video_id: "v", title: "t", channel: "Canal", channel_id: "c", started_ms, watched_ms: min * 6e4, note: "", profile: "kids", ...more });

test("o dia vira à meia-noite daqui, e dia parado vale zero", () => {
  const first = dayOf(at(29, 12));
  assert.deepEqual(byDay([seen(at(29, 23, 59), 1), seen(at(31, 0, 0), 2)], first, first + 2), [6e4, 0, 12e4]);
});

test("um vídeo que passa da hora cheia conta nas duas", () => {
  // 31/12/2026 é uma quinta.
  const h = byHour([seen(at(31, 17, 50), 25)]);
  assert.equal(h[3][17], 10 * 6e4);
  assert.equal(h[3][18], 15 * 6e4);
  assert.equal(h.flat().reduce((a, b) => a + b), 25 * 6e4);
});

test("os filtros, os canais e os cortes", () => {
  const all = [seen(1, 1), seen(2, 5, { channel_id: "d", channel: "Outro", profile: "normal" }), seen(3, 1, { tv: "Sala", note: "bloqueado" })];
  assert.deepEqual(only(all, "Quarto", "").map((e) => e.started_ms), [2, 1]);
  assert.equal(only(all, "", "normal").length, 1);
  assert.deepEqual(byChannel(all).map((c) => [c.name, c.videos]), [["Outro", 1], ["Canal", 2]]);
  assert.equal(cut(all), 1);
  assert.equal(total(all), 7 * 6e4);
  assert.equal(distinct(all, (e) => e.channel_id).length, 2);
});

test("o tempo por extenso", () => {
  assert.deepEqual([0, 3e4, 38 * 6e4, 65 * 6e4, 12e6].map((m) => spell(m)), ["0 min", "menos de 1 min", "38 min", "1 h 5 min", "3 h 20 min"]);
  assert.deepEqual([65 * 6e4, 72e5].map((m) => spell(m, true)), ["1h05", "2h"]);
  assert.deepEqual([65e3, 3661e3].map(clock), ["1:05", "1:01:01"]);
});
