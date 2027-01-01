import { useOnlineStatus } from "@antoniobsilva/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Reach, Span } from "./habits";
import type { Watch } from "./alerts";
import type { Goal } from "./goals";
import type { Metric } from "./metrics";
import type { Job } from "./report";
import { type Entry, type Format, merge } from "./stats";
import { ban, type Banned, choiceFor, choose, type Choice, type Mode, ruleOf, same, setMaster, setMode, type Settings, unban, without } from "./rules";
import { type Beat, type Known, mainTv, stateOf } from "./tv";

export interface Video { tv: string; video_id: string; title: string; channel: string; channel_id: string }
interface News extends Known { kind: "news"; before: Video[] }
/** How a request to link a TV or its remote ended, in the engine's words. */
export interface Linked { kind: "linked"; what: "tv" | "remote"; tv: string; how: string }
export interface FoundTv { ip: string; name: string; model: string }
type Line = News | Linked | { kind: "history"; entries: Entry[] } | { kind: "viewings"; entries: Entry[] } | { kind: "down"; stuck: boolean } | { kind: "trouble"; what: string; tv: string };

export type Page = "home" | "videos" | "rules" | "tvs" | "parental" | "settings";
/** What is kept from one start to the next. */
export interface Prefs extends Watch {
  original: boolean; dark: boolean; radius: "sharp" | "subtle" | "soft"; motion: "full" | "reduced" | "none"; pinned: boolean;
  density: "compact" | "default" | "comfortable"; text: "default" | "large" | "larger"; contrast: "default" | "more";
  /** `sub` is the open TV, or the screen inside the settings. */
  page: Page; sub: string; /** The board in full screen, now and when it opens. */ cover: boolean; /** Already went through the first steps. */ welcomed: boolean; /** Look for new versions on its own. */ updates: boolean; period: 7 | 30; profile: "" | "kids" | "normal"; format: Format; /** For how many days the history stays; 0 is forever. */ keep: 0 | 30 | 90 | 365; tv: string; narrow: boolean;
  /** What the list of videos shows: how much of each was watched, and since how many days; 0 is always. */
  seen: Reach | ""; since: Span;
  /** The parental page is on. */ parental: boolean; /** Its period. */ span: Span; metrics: Metric[]; /** From one hour to another, as agreed at home. */ agreed: [number, number] | null;
  goals: Goal[]; /** The channels that count as educational. */ useful: string[]; /** Windows tells when a goal is near or over. */ notices: boolean; /** Until when each goal lets the TVs go. */ freed: Record<string, number>;
  /** Alerts about a day far from the usual; those of words are in `Watch`. */ sudden: boolean;
}
export interface Shell extends Prefs { open: boolean; leaving: boolean; /** null: only the packaged program can start with Windows. */ autostart: boolean | null; version: string; /** null: only the packaged program updates itself. */ fresh: Fresh | null; /** How the key for the categories is doing. */ key: "none" | "looking" | "ok" | "bad" | "refused" | "offline" | "unsaved"; /** The goals that pause something now. */ holding: string[] }
/** The search for a new version, from the request until it is ready. */
export interface Fresh { step: "idle" | "looking" | "loading" | "ready" | "none" | "failed"; version: string; part: number }

/** What the window of a report needs to draw it. */
export interface Sheet { job: Job; past: Entry[]; prefs: Prefs; now: number }
/** `locked`: another program has the file open. */
export interface Saved { how: "saved" | "canceled" | "locked" | "failed"; name?: string }

/** YouTube does not always tell the title. */
export const titleOf = (v: { title: string }) => v.title || "Vídeo sem título";
/** Pages under TVs that are not a TV: linking one, and allowing the remote of one. */
export const ADD = "+";
export const allowSub = (tv: string) => `${ADD}${tv}`;
/** The TV the board is about: the one whose page is open or the one picked in the sidebar. */
export const tvOf = (s: Prefs) => (s.page === "tvs" && s.sub && !s.sub.startsWith(ADD) ? s.sub : s.tv);
export const go = (page: Page, sub = "") => window.pipa.save({ page, sub });

export interface Order { act: string; tv?: string; for_kids?: boolean; video_id?: string; title?: string; channel?: string; channel_id?: string; mode?: string; code?: string; ip?: string }

declare global {
  interface Window {
    pipa: {
      onLine(fn: (l: Line) => void): () => void; onShell(fn: (s: Shell) => void): () => void; ready(): void; /** The first screen is complete: the window can appear. */ drawn(): void; news(): void; ask(o: Order): void;
      save(change: Partial<Prefs>): void; autostart(on: boolean): void; board(): void; leave(): void; stay(): void; quit(): void;
      hide(): void; hidden(): void; size(w: number, h: number): void; grab(): void; drop(): void; look(): void; update(): void; tip(text: string): void; erase(what: "cache" | "history" | "all"): Promise<unknown>; /** Keeps a YouTube key, or forgets it when empty. */ key(key: string): Promise<unknown>;
      /** Saves a file where the person picks. */ export(file: { kind: "pdf"; name: string; job: Job } | { kind: "csv"; name: string; text: string }): Promise<Saved | null>; /** Shows the last file saved in its folder. */ reveal(): void;
      /** Only for the window of a report: what to draw, and that it is drawn. */ sheet(): Promise<Sheet | null>; printed(): void;
      scan(): Promise<FoundTv[] | null>; /** True when YouTube is open there: a `linked` line comes next. */ join(tv: string, ip: string): Promise<boolean | null>;
    };
  }
}

/** How long to trust the button before the TV confirms. */
const TRUST_MS = 14000;
/** How long the engine takes to reach the TVs when it starts. */
const WARM_MS = 25000;
const EMPTY: Settings = { modes: [], choices: [], videos: [], master: "" };

/** The appearance goes to the document's root, where the Design System reads it. */
export function useShell() {
  const [shell, setShell] = useState<Shell | null>(null);
  useEffect(() => {
    const off = window.pipa.onShell((s) => {
      const root = document.documentElement;
      if (s.original) delete root.dataset.brand; else root.dataset.brand = "papaya";
      root.dataset.theme = s.dark ? "dark" : "light";
      root.dataset.motion = s.motion;
      root.dataset.radius = s.radius;
      root.dataset.density = s.density;
      if (s.text === "default") delete root.dataset.textSize; else root.dataset.textSize = s.text;
      // By default, whatever Windows asks for.
      if (s.contrast === "more" || matchMedia("(prefers-contrast: more)").matches) root.dataset.contrast = "more"; else delete root.dataset.contrast;
      setShell(s);
    });
    window.pipa.ready();
    return off;
  }, []);
  return shell;
}

export type Pipa = ReturnType<typeof usePipa>;

export function usePipa(tv = "") {
  const [news, setNews] = useState<News | null>(null);
  const [past, setPast] = useState<Entry[] | null>(null);
  const [down, setDown] = useState<"" | "down" | "stuck">("");
  const [warm, setWarm] = useState(true);
  const [notice, setNotice] = useState("");
  /** The button just pressed, until the TV speaks after it. */
  const [nudge, setNudge] = useState<{ beat: Beat; at: number } | null>(null);
  /** The choice just made, until the file says the same. */
  const [draft, setDraft] = useState<Settings | null>(null);
  const undo = useRef<Choice | null>(null);
  const { state: net, isOnline } = useOnlineStatus();

  useEffect(() => {
    const t = setTimeout(() => setWarm(false), WARM_MS);
    const off = window.pipa.onLine((l) => {
      if (l.kind === "down") { setDown(l.stuck ? "stuck" : "down"); setNews(null); return; }
      if (l.kind === "linked") return;
      if (l.kind === "history") { setPast(l.entries); return; }
      if (l.kind === "viewings") { setPast((all) => all && merge(all, l.entries)); return; }
      if (l.kind === "news") {
        setDown("");
        setNews(l);
        setDraft((d) => (d && same(d, l.settings) ? null : d));
        setNudge((n) => (n && l.beats.some((b) => b.tv === n.beat.tv && b.place_ms >= n.at) ? null : n));
        return;
      }
      if (l.what === "unsaved") { setDraft(null); setNotice("Não consegui salvar. Tente de novo."); }
      else { setNudge(null); setNotice(`A TV ${l.tv} não recebeu o pedido.`); }
    });
    window.pipa.news();
    return () => { clearTimeout(t); off(); };
  }, []);

  useEffect(() => {
    if (!nudge) return;
    const t = setTimeout(() => { setNudge(null); setNotice(`A TV ${nudge.beat.tv} não respondeu.`); }, TRUST_MS);
    return () => clearTimeout(t);
  }, [nudge]);
  useEffect(() => {
    if (!draft) return;
    const t = setTimeout(() => setDraft(null), 5000);
    return () => clearTimeout(t);
  }, [draft]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const settings = draft ?? news?.settings ?? EMPTY;
  const at = { online: isOnline, down, warm };
  const shown = useMemo(() => news && { ...news, settings, beats: news.beats.map((b) => (nudge?.beat.tv === b.tv ? nudge.beat : b)) }, [news, settings, nudge]);
  const main = mainTv(shown, tv, at);
  const state = stateOf(shown, main, at);
  // Out of touch, the last video no longer means anything.
  const beat = (["loading", "ad", "playing", "paused"].includes(state) && shown?.beats.find((b) => b.tv === main)) || null;

  const press = useCallback((b: Beat, act: "play" | "pause" | "next" | "prev", before?: Video) => {
    setNotice("");
    const now = Date.now();
    const still = { ...b, position_ms: position(b, now), place_ms: now };
    if (act === "prev") {
      if (!before) return;
      setNudge({ at: now, beat: { ...still, ...before, playing: false, state: "loading", position_ms: 0, duration_ms: 0 } });
      window.pipa.ask({ act: "video", tv: b.tv, for_kids: b.for_kids, video_id: before.video_id });
      return;
    }
    // Only YouTube knows which one is next.
    if (act !== "next") setNudge({ at: now, beat: { ...still, playing: act === "play", state: act === "play" ? "playing" : "paused" } });
    window.pipa.ask({ act, tv: b.tv, for_kids: b.for_kids });
  }, []);

  /** Changes the screen now and has it saved. */
  const change = (next: Settings, ...orders: Order[]) => { setNotice(""); setDraft(next); orders.forEach((o) => window.pipa.ask(o)); };
  const rules = {
    choose: (c: Choice) => change(choose(settings, c), { act: c.choice, tv: c.tv, channel_id: c.channel_id, channel: c.channel, video_id: c.video_id, title: c.video_title }),
    forget: (where: string, channel_id: string) => change(without(settings, where, channel_id), { act: "forget", tv: where, channel_id }),
    ban: (v: Banned) => change(ban(settings, v), { act: "ban", ...v }),
    unban: (video_id: string) => change(unban(settings, video_id), { act: "unban", video_id }),
    master: (mode: Mode | "") => change(setMaster(settings, mode), { act: "master", mode }),
    mode: (tvs: string[], mode: Mode) => change(tvs.reduce((s, tv) => setMode(s, tv, mode), settings), ...tvs.map((tv) => ({ act: "mode", tv, mode }))),
  };

  const block = (b: Video, what: "video" | "channel") => {
    if (what === "video") return rules.ban({ video_id: b.video_id, title: b.title, channel: b.channel });
    const old = choiceFor(settings, b.tv, b.channel_id);
    // Undoing gives the channel back what it had, also when it was already allowed.
    undo.current = old && old.choice !== "block" ? old : null;
    rules.choose({ tv: old?.tv ?? "", channel_id: b.channel_id, channel: b.channel, choice: "block" });
  };
  const unblock = (b: Video) => {
    if (ruleOf(settings, b) === "video") return rules.unban(b.video_id);
    const old = choiceFor(settings, b.tv, b.channel_id);
    if (!old) return;
    if (undo.current?.channel_id === b.channel_id && undo.current.tv === old.tv) rules.choose(undo.current);
    else rules.forget(old.tv, old.channel_id);
  };

  return { news: shown, past, settings, at, net, main, state, beat, notice, press, block, unblock, ...rules };
}

export const position = (b: Beat, now: number) => {
  const at = b.position_ms + (b.playing ? Math.max(0, now - b.place_ms) : 0);
  return b.duration_ms > 0 ? Math.min(at, b.duration_ms) : at;
};
