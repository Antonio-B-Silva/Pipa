/** How the watching goes, beyond how much: what reached the end, what came in a row, what
    was new. It all comes from the same history. */
import { byChannel, dayOf, dateOf, type Entry, total, type Total } from "./stats.ts";

const MINUTE = 6e4;
/** A longer break starts another session. */
const BREAK_MS = 30 * MINUTE;
/** Left before this, a video was only a passing glance. */
export const GLANCE_MS = 30e3;
/** The next video this close to the end of the last one probably started by itself. */
const ROW_MS = 20e3;
/** Times in one day from which a video counts as repeated. */
const AGAIN = 3;

/** How much of a video was watched: 90% or more, half or more, less, cut by Pipa, or
    unknown without its length. */
export type Reach = "most" | "half" | "less" | "cut" | "unknown";
/** The days of a period, or 0 for the last hour. */
export type Span = 0 | 1 | 7 | 30 | 90;

const end = (e: Entry) => e.started_ms + e.watched_ms;
const oldest = (all: Entry[]) => [...all].sort((a, b) => a.started_ms - b.started_ms);

/** The part watched, from 0 to 1; more when it repeats. null without its length. */
export const partOf = (e: Entry) => (e.duration_ms > 0 ? e.watched_ms / e.duration_ms : null);

export function reachOf(e: Entry): Reach {
  if (e.note) return "cut";
  const part = partOf(e);
  if (part === null) return "unknown";
  return part >= 0.9 ? "most" : part >= 0.5 ? "half" : "less";
}

/** When a period starts. */
export const startOf = (span: Span, now: number) => (span ? +dateOf(dayOf(now) - span + 1) : now - 60 * MINUTE);

export const within = (all: Entry[], span: Span, now: number) => {
  const from = startOf(span, now);
  return all.filter((e) => (span ? e.started_ms : end(e)) >= from);
};

/** How many viewings of each format got how far. */
export function reaches(all: Entry[]) {
  const out = new Map<string, number>();
  for (const e of all) {
    const key = `${e.short === null ? "unknown" : e.short ? "short" : "video"} ${reachOf(e)}`;
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return [...out].map(([key, value]) => { const [format, reach] = key.split(" "); return { format: format as "video" | "short" | "unknown", reach: reach as Reach, value }; });
}

export interface Session { tv: string; started_ms: number; ended_ms: number; ms: number; videos: number }

/** Viewings of one TV without a long break between them, longest session first. */
export function sessions(all: Entry[], rest = BREAK_MS): Session[] {
  const out: Session[] = [];
  const open = new Map<string, Session>();
  for (const e of oldest(all)) {
    const last = open.get(e.tv);
    if (last && e.started_ms - last.ended_ms <= rest) {
      last.ms += e.watched_ms;
      last.videos += 1;
      last.ended_ms = Math.max(last.ended_ms, end(e));
    } else {
      const session = { tv: e.tv, started_ms: e.started_ms, ended_ms: end(e), ms: e.watched_ms, videos: 1 };
      out.push(session);
      open.set(e.tv, session);
    }
  }
  return out.sort((a, b) => b.ms - a.ms);
}

/** The time out of the agreed hours, which may cross midnight. */
export function outside(hours: number[][], [from, to]: [number, number]) {
  const fine = (h: number) => (from < to ? h >= from && h < to : h >= from || h < to);
  return hours.reduce((sum, row) => sum + row.reduce((s, ms, h) => s + (fine(h) ? 0 : ms), 0), 0);
}

/** Channels never seen before the period. null when nothing came before: then everything
    would look new. */
export function newcomers(all: Entry[], from: number): { fresh: Total[]; part: number } | null {
  const known = new Set(all.filter((e) => e.started_ms < from).map((e) => e.channel_id));
  if (!known.size) return null;
  const now = all.filter((e) => e.started_ms >= from);
  const fresh = now.filter((e) => e.channel_id && !known.has(e.channel_id));
  const whole = total(now);
  return { fresh: byChannel(fresh), part: whole ? total(fresh) / whole : 0 };
}

/** Videos left right after starting. The latest one may still go on, and a Short that
    ended is no glance. */
export const glances = (all: Entry[], now: number) =>
  all.filter((e) => !e.note && e.watched_ms < GLANCE_MS && now - e.started_ms > 2 * GLANCE_MS && (partOf(e) ?? 0) < 0.9);

/** Videos that started as the one before ended. The TV does not say who chose them. */
export function inARow(all: Entry[]) {
  const last = new Map<string, Entry>();
  return oldest(all).filter((e) => {
    const before = last.get(e.tv);
    last.set(e.tv, e);
    return !!before && reachOf(before) === "most" && e.started_ms - end(before) <= ROW_MS;
  });
}

/** How many times a video played in one viewing. */
export const timesOf = (e: Entry) => Math.max(1, Math.round(partOf(e) ?? 1));

/** Videos seen again and again in one day, with the most times in a day. A video that
    repeats by itself is one long viewing, so its length tells the times. */
export function repeated(all: Entry[], least = AGAIN) {
  const days = new Map<string, { e: Entry; times: number }>();
  for (const e of all) {
    if (e.note) continue;
    const key = `${dayOf(e.started_ms)} ${e.tv} ${e.video_id}`;
    const day = days.get(key) ?? { e, times: 0 };
    day.times += timesOf(e);
    days.set(key, day);
  }
  const out = new Map<string, { e: Entry; times: number }>();
  for (const day of days.values()) if (day.times >= least && day.times > (out.get(day.e.video_id)?.times ?? 0)) out.set(day.e.video_id, day);
  return [...out.values()].sort((a, b) => b.times - a.times);
}

const EMPTY_WORDS = new Set("para pelo pela pelos pelas como com sem mais menos muito muita todo toda todos todas essa esse isso esta este isto aquele aquela quando onde quem qual quais porque sobre entre depois antes agora ainda tambem voce voces dele dela deles delas nosso nossa minha meus seus suas nunca sempre cada outro outra outros outras foram fazer fica ficou tudo nada numa umas uns video videos short shorts parte episodio completo completa oficial official novo nova the and with from this that your you for".split(" "));
/** Without accents or capitals. */
export const plain = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The words most videos have in their titles. */
export function themes(all: Entry[], most = 14) {
  const titles = new Map(all.map((e) => [e.video_id, e.title]));
  const out = new Map<string, { word: string; videos: number }>();
  for (const title of titles.values()) {
    const words = new Map((title.match(/\p{L}{4,}/gu) ?? []).map((w) => [plain(w), w.toLowerCase()]));
    for (const [key, word] of words) {
      if (EMPTY_WORDS.has(key)) continue;
      const seen = out.get(key) ?? { word, videos: 0 };
      seen.videos += 1;
      out.set(key, seen);
    }
  }
  return [...out.values()].filter((w) => w.videos > 1).sort((a, b) => b.videos - a.videos || a.word.localeCompare(b.word, "pt-BR")).slice(0, most);
}

/** The time by any key, from most to least. */
export function timeBy(all: Entry[], key: (e: Entry) => string) {
  const out = new Map<string, number>();
  for (const e of all) out.set(key(e), (out.get(key(e)) ?? 0) + e.watched_ms);
  return [...out].map(([id, ms]) => ({ id, ms })).filter((o) => o.ms > 0).sort((a, b) => b.ms - a.ms);
}
