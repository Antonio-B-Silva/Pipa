/** What comes out of the history: screen time, channels and hours, always in local time.
    It only knows the YouTube of the linked TVs. */
export interface Entry {
  tv: string; video_id: string; title: string; channel: string; channel_id: string;
  started_ms: number; watched_ms: number; note: string; profile: string;
  /** How long the whole video is, or 0. */ duration_ms: number; /** null while nobody knows. */ short: boolean | null;
}
/** Which videos to count: all of them, the long ones or the Shorts. */
export type Format = "" | "video" | "short";
export interface Total { id: string; name: string; ms: number; videos: number }

const DAY = 864e5;
const HOUR = 36e5;

/** Days since 1970 in the local calendar, so that the day turns at local midnight. */
export const dayOf = (ms: number) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 6e4) / DAY);

/** The start of that day, to name it. */
export const dateOf = (day: number) => {
  const utc = new Date(day * DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};

export const only = (all: Entry[], tv: string, profile: string, format: Format = "") =>
  all.filter((e) => (!tv || e.tv === tv) && (!profile || e.profile === profile) && (!format || e.short === (format === "short"))).sort((a, b) => b.started_ms - a.started_ms);

export const between = (all: Entry[], first: number, last: number) =>
  all.filter((e) => { const d = dayOf(e.started_ms); return d >= first && d <= last; });

export const total = (all: Entry[]) => all.reduce((sum, e) => sum + e.watched_ms, 0);

/** The time of each day, in order; an idle day is zero. */
export function byDay(all: Entry[], first: number, last: number) {
  const out = new Array<number>(last - first + 1).fill(0);
  for (const e of all) { const i = dayOf(e.started_ms) - first; if (i >= 0 && i < out.length) out[i] += e.watched_ms; }
  return out;
}

/** The time in Shorts, in videos and in what nobody knows yet. */
export function byFormat(all: Entry[]) {
  const of = (short: boolean | null) => { const some = all.filter((e) => e.short === short); return { ms: total(some), videos: some.length }; };
  return { short: of(true), video: of(false), unknown: of(null) };
}

/** The history with these viewings in it, new or grown. */
export function merge(all: Entry[], some: Entry[]) {
  const key = (e: Entry) => `${e.started_ms} ${e.tv}`;
  const fresh = new Map(some.map((e) => [key(e), e]));
  const out = all.map((e) => { const now = fresh.get(key(e)); fresh.delete(key(e)); return now ?? e; });
  return [...out, ...fresh.values()].sort((a, b) => a.started_ms - b.started_ms);
}

/** The time per channel, from most to least watched. */
export function byChannel(all: Entry[]): Total[] {
  const out = new Map<string, Total>();
  for (const e of all) {
    const t = out.get(e.channel_id) ?? { id: e.channel_id, name: e.channel || "Sem canal", ms: 0, videos: 0 };
    t.ms += e.watched_ms;
    t.videos += 1;
    out.set(e.channel_id, t);
  }
  return [...out.values()].sort((a, b) => b.ms - a.ms);
}

/** 7 rows of 24 hours, from Monday. What crosses the hour goes on in the next one. */
export function byHour(all: Entry[]) {
  const out = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  for (const e of all) {
    let at = e.started_ms;
    let left = e.watched_ms;
    while (left > 0) {
      const d = new Date(at);
      const part = Math.min(left, HOUR - (d.getMinutes() * 6e4 + d.getSeconds() * 1e3 + d.getMilliseconds()));
      out[(d.getDay() + 6) % 7][d.getHours()] += part;
      at += part;
      left -= part;
    }
  }
  return out;
}

export const cut = (all: Entry[]) => all.filter((e) => e.note).length;

/** One of each, the latest. */
export function distinct<K>(all: Entry[], key: (e: Entry) => K) {
  const had = new Set<K>();
  return all.filter((e) => { const k = key(e); if (had.has(k)) return false; had.add(k); return true; });
}

/** "1 h 5 min"; a chart axis has less room: "1h05". */
export function spell(ms: number, tight = false) {
  if (ms > 0 && ms < 6e4) return tight ? "<1min" : "menos de 1 min";
  const m = Math.floor(ms / 6e4), h = Math.floor(m / 60), rest = m % 60;
  if (!h) return tight ? `${m}min` : `${m} min`;
  if (tight) return rest ? `${h}h${String(rest).padStart(2, "0")}` : `${h}h`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export const clock = (ms: number) => {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`;
};

export const weekday = (day: number) => dateOf(day).toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3);
export const hourOf = (ms: number) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function dayName(day: number, today: number) {
  if (day === today) return "Hoje";
  if (day === today - 1) return "Ontem";
  return `${weekday(day)}, ${dateOf(day).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
}
