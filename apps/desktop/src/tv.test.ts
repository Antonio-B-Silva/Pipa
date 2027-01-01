import assert from "node:assert/strict";
import { test } from "node:test";
import { ban, choose, modeOf, ownMode, ruleOf, same, setMaster, setMode, type Settings, without } from "./rules.ts";
import { type Beat, type Known, mainTv, stateOf } from "./tv.ts";

const none: Settings = { modes: [], choices: [], videos: [], master: "" };
const beat = (tv: string, state: string, video_id = ""): Beat =>
  ({ tv, state, video_id, for_kids: false, remote: false, title: "", channel: "", channel_id: "c", playing: state === "playing", position_ms: 0, duration_ms: 0, place_ms: 0, note: "", trouble: "" });
const news = (beats: Beat[], settings = none): Known => ({ tvs: ["Quarto", "Sala"], beats, settings });
const fine = { online: true, down: "" as const, warm: false };

test("every situation of the TV has its state", () => {
  assert.equal(stateOf(news([]), "Quarto", { ...fine, online: false }), "offline");
  assert.equal(stateOf(null, "", { ...fine, down: "down" }), "down");
  assert.equal(stateOf(null, "", { ...fine, down: "stuck" }), "stuck");
  assert.equal(stateOf(null, "", fine), "warming");
  assert.equal(stateOf({ ...news([]), tvs: [] }, "", fine), "notv");
  assert.equal(stateOf(news([]), "Quarto", { ...fine, warm: true }), "warming");
  assert.equal(stateOf(news([]), "Quarto", fine), "lost");
  for (const s of ["off", "away", "idle", "loading", "ad", "playing", "paused"]) assert.equal(stateOf(news([beat("Quarto", s, "v")]), "Quarto", fine), s);
});

test("the TV that lost its filter comes before the one playing", () => {
  const on = setMode(none, "Sala", "filter");
  assert.equal(mainTv(news([beat("Quarto", "playing", "v")], on), "", fine), "Sala");
  assert.equal(mainTv(news([beat("Quarto", "off"), beat("Sala", "paused", "v")], on), "", fine), "Sala");
  assert.equal(mainTv(news([beat("Quarto", "off"), beat("Sala", "idle")], on), "", fine), "Quarto");
});

test("the master switch beats the filter of each TV, which stays saved", () => {
  const s = setMaster(setMode(none, "Sala", "record"), "stop");
  assert.deepEqual([modeOf(s, "Sala"), ownMode(s, "Sala"), modeOf(setMaster(s, ""), "Sala")], ["stop", "record", "record"]);
  assert.ok(!same(s, setMaster(s, "")));
});

test("the TV's choice beats the general one, and the general one erases the others", () => {
  const c = { channel_id: "c", channel: "Canal" };
  const s = choose(choose(none, { ...c, tv: "", choice: "block" }), { ...c, tv: "Sala", choice: "allow" });
  const v = { video_id: "v", channel_id: "c" };
  assert.deepEqual([ruleOf(s, { ...v, tv: "Quarto" }), ruleOf(s, { ...v, tv: "Sala" })], ["block", "allow"]);
  assert.equal(choose(s, { ...c, tv: "", choice: "allow" }).choices.length, 1);
  assert.equal(without(s, "Sala", "c").choices.length, 1);
  assert.equal(ruleOf(ban(s, { video_id: "v", title: "", channel: "" }), { ...v, tv: "Sala" }), "video");
  assert.equal(ruleOf(setMode(none, "Sala", "strict"), { ...v, tv: "Sala" }), "wait");
  assert.equal(modeOf(none, "Sala"), "record");
  assert.ok(same(s, { ...s, choices: [...s.choices].reverse() }));
});
