/** What was agreed at home, measured over the history, and what the goals that act stop
    now. The screen and `goals.cjs` use the same sums. */
import { repeated, sessions, timesOf } from "./habits.ts";
import { dateOf, dayOf, type Entry, spell } from "./stats.ts";
import type { Beat } from "./tv.ts";

const MINUTE = 6e4;
const DAY = 864e5;
/** From this part of a limit on, it is near: 12 of 15 minutes. */
const NEAR = 0.8;
/** Screens off this long before bed, and until the morning. */
const BEFORE_BED = 60;
const MORNING = 6 * 60;
/** How long before that the notice comes. */
const SOON_MS = 15 * MINUTE;
/** A rest shorter than this does not count as one. */
export const REST = 10;
/** A share says nothing before this much was watched. */
const ENOUGH_MS = 60 * MINUTE;
/** YouTube's numbers for education, and for science and technology. */
const USEFUL = new Set([27, 28]);

/** `amount` is in minutes, but for `night`, the minute of the day to go to bed; `useful`, a
    percentage; and `again`, times. `prefs.cjs` knows the same names. */
export type Kind = "day" | "week" | "shorts" | "night" | "pause" | "useful" | "again";
/** An empty `tv` or `profile` is all of them together. One that `acts` pauses the TV. */
export interface Goal { id: string; kind: Kind; amount: number; tv: string; profile: "" | "kids" | "normal"; acts?: boolean }
/** `open` is a goal to reach that was not reached yet; the others are limits, but `met`. */
export type State = "ok" | "near" | "over" | "open" | "met";
export interface Progress { /** Time, a share or times, as the goal. */ value: number; /** From 0 to 1. */ part: number; state: State; /** Time still to go to a share. */ missing: number; /** What is worth a notice, and the period or session it is about. */ alarm: { key: number; state: "near" | "over" | "met" } | null }

export const KINDS: Record<Kind, { name: string; about: string; /** What it does when it acts. */ act: string; first: number; amounts: number[] }> = {
  day: { name: "Limite por dia", about: "Tempo total de tela em um dia.", act: "Ao chegar no limite, o Pipa pausa a TV até o dia acabar.", first: 60, amounts: [15, 30, 45, 60, 90, 120, 150, 180, 240] },
  week: { name: "Limite por semana", about: "Um banco de horas, de segunda a domingo, para dividir entre os dias.", act: "Ao chegar no limite, o Pipa pausa a TV até o domingo acabar.", first: 420, amounts: [60, 120, 180, 240, 300, 360, 420, 480, 600, 720, 840, 1020, 1260] },
  shorts: { name: "Teto de Shorts", about: "Tempo de vídeos curtos por dia, dentro do total.", act: "Ao chegar no limite, o Pipa pausa cada Short. Os vídeos longos continuam.", first: 15, amounts: [5, 10, 15, 20, 30, 45, 60] },
  night: { name: "Desligar antes de dormir", about: "Nada de tela na hora antes de dormir.", act: "Uma hora antes de dormir, o Pipa pausa a TV até as 6h.", first: 21 * 60, amounts: Array.from({ length: 11 }, (_, i) => 18.5 * 60 + i * 30) },
  pause: { name: "Pausas", about: `Uma pausa de ${REST} minutos depois de um tempo seguido.`, act: `Ao chegar no tempo, o Pipa pausa a TV por ${REST} minutos.`, first: 30, amounts: [15, 20, 30, 45, 60, 90] },
  useful: { name: "Conteúdo educativo", about: "A parte da semana em vídeos educativos.", act: "Enquanto faltar conteúdo educativo, o Pipa pausa os outros vídeos.", first: 30, amounts: [10, 20, 30, 40, 50, 60, 70, 80] },
  again: { name: "Sem repetição", about: "Quantas vezes o mesmo vídeo passa em um dia.", act: "Passou disso, o Pipa pausa o vídeo repetido. Os outros continuam.", first: 3, amounts: [1, 2, 3, 4, 5] },
};

const timeOfDay = (minute: number) => `${Math.floor(minute / 60) % 24}h${minute % 60 ? String(minute % 60).padStart(2, "0") : ""}`;
const offAt = (g: Goal) => timeOfDay(g.amount - BEFORE_BED);
const times = (n: number) => (n === 1 ? "1 vez" : `${n} vezes`);
export const amountOf = (kind: Kind, amount: number) =>
  kind === "night" ? timeOfDay(amount) : kind === "useful" ? `${amount}%` : kind === "again" ? times(amount) : spell(amount * MINUTE);

export const scopeOf = (g: Goal) => `${{ "": "Todos os perfis", kids: "Perfil infantil", normal: "Perfil normal" }[g.profile]}, ${g.tv ? `TV ${g.tv}` : "todas as TVs"}`;
const fits = (g: Goal, e: Pick<Entry, "tv" | "profile">) => (!g.tv || e.tv === g.tv) && (!g.profile || e.profile === g.profile);
export const isUseful = (e: Pick<Entry, "category" | "channel_id">, channels: string[]) => USEFUL.has(e.category ?? 0) || channels.includes(e.channel_id);

/** The time watched between two moments. */
const during = (all: Entry[], from: number, to: number) =>
  all.reduce((sum, e) => sum + Math.max(0, Math.min(e.started_ms + e.watched_ms, to) - Math.max(e.started_ms, from)), 0);
/** Monday of that day's week. */
export const mondayOf = (day: number) => day - ((dateOf(day).getDay() + 6) % 7);

export function measure(g: Goal, all: Entry[], now: number, channels: string[]): Progress {
  const mine = all.filter((e) => fits(g, e));
  const today = dayOf(now);
  const start = +dateOf(today);
  const limit = (value: number, most: number, key: number): Progress => {
    const state = value >= most ? "over" : value >= most * NEAR ? "near" : "ok";
    return { value, part: Math.min(1, value / most), state, missing: 0, alarm: state === "ok" ? null : { key, state } };
  };
  switch (g.kind) {
    case "day": return limit(during(mine, start, +dateOf(today + 1)), g.amount * MINUTE, start);
    case "shorts": return limit(during(mine.filter((e) => e.short), start, +dateOf(today + 1)), g.amount * MINUTE, start);
    case "week": {
      const monday = mondayOf(today);
      return limit(during(mine, +dateOf(monday), +dateOf(monday + 7)), g.amount * MINUTE, +dateOf(monday));
    }
    case "night": {
      // Before the morning it is still the night of the day before.
      const night = now < start + MORNING * MINUTE ? today - 1 : today;
      const off = +dateOf(night) + (g.amount - BEFORE_BED) * MINUTE;
      const value = during(mine, off, +dateOf(night + 1) + MORNING * MINUTE);
      const on = mine.some((e) => now - (e.started_ms + e.watched_ms) < 2 * MINUTE);
      const state = value >= MINUTE ? "over" : on && now < off && off - now <= SOON_MS ? "near" : "ok";
      return { value, part: value >= MINUTE ? 1 : 0, state, missing: 0, alarm: state === "ok" ? null : { key: off, state } };
    }
    case "pause": {
      const runs = sessions(mine.filter((e) => dayOf(e.started_ms) === today), REST * MINUTE);
      // The page shows the longest of the day; the notice is about the one going on.
      const going = runs.filter((s) => now - s.ended_ms < REST * MINUTE).sort((a, b) => b.ms - a.ms)[0];
      return { ...limit(runs[0]?.ms ?? 0, g.amount * MINUTE, 0), alarm: going ? limit(going.ms, g.amount * MINUTE, going.started_ms).alarm : null };
    }
    case "again": {
      const value = repeated(mine.filter((e) => dayOf(e.started_ms) === today), 1)[0]?.times ?? 0;
      const state = value > g.amount ? "over" : value === g.amount ? "near" : "ok";
      return { value, part: Math.min(1, value / g.amount), state, missing: 0, alarm: state === "over" ? { key: start, state } : null };
    }
    case "useful": {
      const from = +dateOf(mondayOf(today));
      const week = mine.filter((e) => e.started_ms >= from && e.started_ms <= now);
      const whole = during(week, 0, Infinity);
      const good = during(week.filter((e) => isUseful(e, channels)), 0, Infinity);
      const wanted = g.amount / 100;
      const value = whole ? good / whole : 0;
      const met = whole > 0 && value >= wanted;
      // What is watched to get there also makes the whole larger.
      return { value, part: Math.min(1, value / wanted), state: met ? "met" : "open", missing: met ? 0 : (wanted * whole - good) / (1 - wanted), alarm: met && whole >= ENOUGH_MS ? { key: from, state: "met" } : null };
    }
  }
}

const weekly = (g: Goal) => g.kind === "week" || g.kind === "useful";
/** A goal in one day or week of the past. */
export interface Round { first: number; last: number; value: number; kept: boolean; /** Not over yet: it may still change. */ going: boolean }

/** A goal in each day with something watched, or in each week that ends in these days or
    still goes on. It measures the past by the goal as it is now. */
export function rounds(g: Goal, all: Entry[], first: number, last: number, now: number, channels: string[]): Round[] {
  const days = Map.groupBy(all.filter((e) => fits(g, e)), (e) => dayOf(e.started_ms));
  const today = dayOf(now), long = weekly(g) ? 7 : 1;
  const out: Round[] = [];
  for (let day = long === 7 ? mondayOf(first) : first; day <= Math.min(last, today); day += long) {
    const end = day + long - 1;
    if (end > last && end < today) continue;
    const near = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => days.get(from + i) ?? []).flat();
    if (!near(day, end).length) continue;
    // A night only ends in the next morning.
    const close = +dateOf(end + 1) + (g.kind === "night" ? MORNING * MINUTE : 0) - 1;
    // What started the day before may cross midnight.
    const { value, state } = measure(g, near(day - 1, end + 1), g.kind === "night" ? close : Math.min(close, now), channels);
    out.push({ first: day, last: end, value, kept: g.kind === "useful" ? state === "met" : state !== "over", going: close >= now });
  }
  return out;
}

/** On how many of the last 7 days with something watched a daily goal was kept. null for
    those of the whole week. */
export function keptOf(g: Goal, all: Entry[], now: number) {
  if (weekly(g)) return null;
  const today = dayOf(now);
  const list = rounds(g, all, today - 7, today - 1, now, []);
  return { kept: list.filter((r) => r.kept).length, days: list.length };
}

/** Where a goal stands, in words. */
export function standing(g: Goal, p: Progress) {
  const most = spell(g.amount * MINUTE);
  switch (g.kind) {
    case "day": case "shorts": return `${spell(p.value)} de ${most} hoje`;
    case "week": return `${spell(p.value)} de ${most} nesta semana`;
    case "night": return p.state === "over" ? `${spell(p.value)} depois das ${offAt(g)}` : `Telas desligadas às ${offAt(g)}`;
    case "pause": return `Até ${spell(p.value)} seguidos hoje, de ${most}`;
    case "again": return p.value ? `O mesmo vídeo passou ${times(p.value)} hoje, de ${g.amount}` : "Nenhum vídeo hoje";
    case "useful": return p.state === "met" ? `${Math.floor(p.value * 100)}% da semana, de ${g.amount}%` : p.missing ? `Faltam ${spell(p.missing)} educativos nesta semana` : "Nada assistido nesta semana";
  }
}

/** What Windows says about it. */
export function notice(g: Goal, p: Progress) {
  const near = p.alarm?.state === "near";
  const left = spell(g.amount * MINUTE - p.value);
  const title = {
    day: near ? `Faltam ${left} de tela hoje` : "O tempo de tela de hoje acabou",
    week: near ? `Faltam ${left} de tela nesta semana` : "O tempo de tela da semana acabou",
    shorts: near ? `Faltam ${left} de Shorts hoje` : "O tempo de Shorts de hoje acabou",
    night: near ? `Às ${offAt(g)} é hora de desligar` : "Passou da hora de desligar",
    pause: near ? "Uma pausa está chegando" : `Hora de uma pausa de ${REST} minutos`,
    again: `Um vídeo já passou ${times(p.value)} hoje`,
    useful: "Meta educativa da semana cumprida",
  }[g.kind];
  return { title, content: `${scopeOf(g)}. ${p.alarm?.state === "met" ? standing(g, p) : g.acts ? "Esta meta pausa a TV" : "O Pipa só avisa: a TV continua"}.` };
}

/** What the engine must stop: on one TV or all, on one profile or any, one video or all. */
export interface Hold { goal: string; tv: string; profile: string; video_id: string }
/** How long a TV goes on without a rest, and until when the rest it owes lasts. */
export interface Run { ms: number; at: number; on: boolean; played: number; until: number }
/** News of a TV come every 10 seconds or so; after a longer silence, nobody knows. */
const SILENCE_MS = 30e3;

const profileOf = (b: Beat) => (b.for_kids ? "kids" : "normal");

/** The next moment of a run. Attempts to go on during the rest do not make it longer. */
export function nextRun(g: Goal, b: Beat, old: Run, now: number): Run {
  const rest = REST * MINUTE;
  if (old.until > now && old.until - now <= rest) return old;
  const on = b.playing && (!g.profile || g.profile === profileOf(b));
  const ms = old.until || now - old.played >= rest ? 0 : old.ms + (on && old.on ? Math.min(Math.max(0, now - old.at), SILENCE_MS) : 0);
  return { ms, at: now, on, played: on || old.until ? now : old.played, until: ms >= g.amount * MINUTE ? now + rest : 0 };
}

/** Without any way to tell what is educational, a share could never be reached. */
export const canTell = (all: Entry[], channels: string[]) => channels.length > 0 || all.some((e) => e.category !== null);

/** What the goals stop now. `runs` keeps the time without a rest from one call to the next. */
export function holds(goals: Goal[], all: Entry[], now: number, channels: string[], beats: Beat[], runs: Map<string, Run>): Hold[] {
  const out: Hold[] = [];
  for (const g of goals) {
    const stop = (tv = g.tv, video_id = "") => out.push({ goal: g.id, tv, profile: g.profile, video_id });
    const near = beats.filter((b) => !g.tv || b.tv === g.tv);
    const showing = near.filter((b) => b.video_id && (!g.profile || g.profile === profileOf(b)));
    const seen = (b: Beat) => all.findLast((e) => e.video_id === b.video_id);
    switch (g.kind) {
      case "day": case "week":
        if (measure(g, all, now, channels).state === "over") stop();
        break;
      case "night": {
        const d = new Date(now), minute = d.getHours() * 60 + d.getMinutes();
        if (minute >= g.amount - BEFORE_BED || minute < MORNING) stop();
        break;
      }
      case "pause":
        for (const b of near) {
          const key = `${g.id} ${g.amount} ${b.tv}`;
          const going = () => sessions(all.filter((e) => fits(g, e) && e.tv === b.tv), REST * MINUTE).find((s) => now - s.ended_ms < REST * MINUTE);
          const run = nextRun(g, b, runs.get(key) ?? { ms: going()?.ms ?? 0, at: now, on: false, played: now, until: 0 }, now);
          runs.set(key, run);
          if (run.until) stop(b.tv);
        }
        break;
      case "shorts":
        if (measure(g, all, now, channels).state === "over") for (const b of showing) if (seen(b)?.short) stop(b.tv, b.video_id);
        break;
      case "again":
        for (const b of showing) {
          const today = all.filter((e) => fits(g, e) && e.video_id === b.video_id && dayOf(e.started_ms) === dayOf(now));
          if ((repeated(today, 1)[0]?.times ?? 0) > g.amount) stop(b.tv, b.video_id);
        }
        break;
      case "useful": {
        if (!canTell(all, channels) || measure(g, all, now, channels).state === "met") break;
        // With a key, the category comes a moment after the video.
        const late = all.some((e) => e.category !== null);
        for (const b of showing) {
          const category = seen(b)?.category ?? null;
          if (b.channel_id && !isUseful({ category, channel_id: b.channel_id }, channels) && !(late && category === null)) stop(b.tv, b.video_id);
        }
      }
    }
  }
  return out;
}

/** A goal let go for the day stays so until the morning. */
export function morningAfter(now: number) {
  const start = +dateOf(dayOf(now)) + MORNING * MINUTE;
  return now < start ? start : +dateOf(dayOf(now) + 1) + MORNING * MINUTE;
}

export interface Stage { id: string; label: string; ms: number }

/** How much of the time followed what was agreed. Each stage is a part of the one before,
    and only what has a goal becomes one. */
export function funnel(all: Entry[], goals: Goal[], channels: string[], agreed: [number, number] | null): Stage[] {
  const has = (...kinds: Kind[]) => goals.some((g) => kinds.includes(g.kind));
  const spent = new Map<string, number>();
  const sum = { all: 0, hours: 0, limits: 0, again: 0, useful: 0 };
  for (const e of [...all].sort((a, b) => a.started_ms - b.started_ms)) {
    const mine = goals.filter((g) => fits(g, e));
    const day = dayOf(e.started_ms);
    const inHours = e.watched_ms - outOfHours(e, mine, agreed);
    let left = inHours;
    for (const g of mine) {
      if (g.kind !== "day" && g.kind !== "week" && !(g.kind === "shorts" && e.short)) continue;
      const key = `${g.id} ${g.kind === "week" ? mondayOf(day) : day}`;
      const before = spent.get(key) ?? 0;
      spent.set(key, before + inHours);
      left = Math.min(left, Math.max(0, g.amount * MINUTE - before));
    }
    let fresh = left;
    for (const g of mine) {
      if (g.kind !== "again") continue;
      const key = `${g.id} ${day} ${e.tv} ${e.video_id}`;
      const before = spent.get(key) ?? 0;
      spent.set(key, before + timesOf(e));
      fresh = Math.min(fresh, left * Math.min(1, Math.max(0, g.amount - before) / timesOf(e)));
    }
    sum.all += e.watched_ms;
    sum.hours += inHours;
    sum.limits += left;
    sum.again += fresh;
    if (isUseful(e, channels)) sum.useful += fresh;
  }
  return [
    { id: "all", label: "Assistido", ms: sum.all },
    ...(has("night") || agreed ? [{ id: "hours", label: "No horário", ms: sum.hours }] : []),
    ...(has("day", "week", "shorts") ? [{ id: "limits", label: "Dentro do limite", ms: sum.limits }] : []),
    ...(has("again") ? [{ id: "again", label: "Sem repetição", ms: sum.again }] : []),
    ...(has("useful") ? [{ id: "useful", label: "Educativo", ms: sum.useful }] : []),
  ];
}

/** The part of a viewing out of the agreed hours, or after the screens should be off. */
function outOfHours(e: Entry, goals: Goal[], agreed: [number, number] | null) {
  const nights = goals.filter((g) => g.kind === "night");
  let out = 0;
  let at = e.started_ms;
  const end = at + e.watched_ms;
  // Every limit falls on a half hour.
  while (at < end) {
    const d = new Date(at);
    const next = Math.min(end, at + 30 * MINUTE - ((d.getMinutes() % 30) * MINUTE + d.getSeconds() * 1e3 + d.getMilliseconds()));
    const hour = d.getHours(), minute = hour * 60 + d.getMinutes();
    const apart = agreed && (agreed[0] < agreed[1] ? hour < agreed[0] || hour >= agreed[1] : hour < agreed[0] && hour >= agreed[1]);
    if (apart || nights.some((g) => minute >= g.amount - BEFORE_BED || minute < MORNING)) out += next - at;
    at = next;
  }
  return out;
}

/** The oldest viewing the current goals may need. */
export const neededFrom = (now: number) => now - 9 * DAY;
