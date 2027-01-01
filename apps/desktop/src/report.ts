/** What goes in a report: its days, its bars, how the goals went and the spreadsheets. */
import { categoryOf } from "./categories.ts";
import { amountOf, type Goal, KINDS, mondayOf, type Round, rounds } from "./goals.ts";
import { partOf } from "./habits.ts";
import { between, byDay, dateOf, dayOf, type Entry, hourOf, only, weekday } from "./stats.ts";

export const PERIODS = [
  ["today", "Hoje"], ["week", "Esta semana"], ["lastWeek", "Semana passada"], ["month", "Este mês"], ["lastMonth", "Mês passado"],
  ["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"], ["all", "Todo o histórico"],
] as const;
export type Period = (typeof PERIODS)[number][0];

/** What a report is about. An empty `tv` or `profile` is all of them. */
export interface Scope { tv: string; profile: "" | "kids" | "normal"; first: number; last: number }
/** A report to print, and the parts the person wants in it. */
export interface Job extends Scope { goals: boolean; alerts: boolean; videos: boolean }

/** The first and the last day of a period. Weeks start on Monday. */
export function daysOf(period: Period, all: Entry[], now: number): [number, number] {
  const today = dayOf(now), monday = mondayOf(today), d = dateOf(today);
  const firstOf = (back: number) => dayOf(+new Date(d.getFullYear(), d.getMonth() - back, 1));
  switch (period) {
    case "today": return [today, today];
    case "week": return [monday, today];
    case "lastWeek": return [monday - 7, monday - 1];
    case "month": return [firstOf(0), today];
    case "lastMonth": return [firstOf(1), firstOf(0) - 1];
    case "all": return [all.reduce((least, e) => Math.min(least, dayOf(e.started_ms)), today), today];
    default: return [today - Number(period) + 1, today];
  }
}

const two = (n: number) => String(n).padStart(2, "0");
export const fullDate = (day: number) => { const d = dateOf(day); return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`; };
const shortDate = (day: number) => fullDate(day).slice(0, 5);
export const datesOf = ({ first, last }: Pick<Scope, "first" | "last">) => (first === last ? fullDate(first) : `${fullDate(first)} a ${fullDate(last)}`);
export const PROFILE_NAMES = { "": "Todos os perfis", kids: "Perfil infantil", normal: "Perfil normal" };

export const inScope = (all: Entry[], s: Scope) => between(only(all, s.tv, s.profile), s.first, s.last);

/** The time of each day; of each week when there are many days; of each month when there
    are many weeks. */
export function bars(all: Entry[], first: number, last: number) {
  const days = byDay(all, first, last);
  if (days.length <= 31) return { by: "dia", list: days.map((ms, i) => ({ label: days.length <= 7 ? `${weekday(first + i)} ${two(dateOf(first + i).getDate())}` : two(dateOf(first + i).getDate()), ms })) };
  const months = days.length > 26 * 7;
  const out = new Map<string, number>();
  days.forEach((ms, i) => {
    const day = first + i, label = months ? fullDate(day).slice(3) : shortDate(Math.max(first, mondayOf(day)));
    out.set(label, (out.get(label) ?? 0) + ms);
  });
  return { by: months ? "mês" : "semana", list: [...out].map(([label, ms]) => ({ label, ms })) };
}

export interface GoalLine { goal: Goal; rounds: Round[]; /** Those already decided. */ done: number; kept: number }

/** How each goal about these TVs and profiles went. A goal keeps its own reach: one for all
    the TVs still adds them up in the report of a single one. */
export const goalLines = (goals: Goal[], all: Entry[], s: Scope, now: number, channels: string[]): GoalLine[] =>
  goals.filter((g) => (!g.tv || !s.tv || g.tv === s.tv) && (!g.profile || !s.profile || g.profile === s.profile)).map((goal) => {
    const list = rounds(goal, all, s.first, s.last, now, channels);
    const done = list.filter((r) => decided(goal, r));
    return { goal, rounds: list, done: done.length, kept: done.filter((r) => r.kept).length };
  });

/** A limit that was passed stays passed; the rest waits for the end of the day or week. */
const decided = (g: Goal, r: Round) => !r.going || (g.kind !== "useful" && !r.kept);

// The spreadsheets -----------------------------------------------------------

const NOTES: Record<string, string> = { blocked: "Bloqueado", stopped: "Pausado pela regra de parar tudo", swapped: "Trocado", goal: "Pausado por uma meta", waiting: "Cortado à espera de liberação" };
type Cell = string | number | null;
const MINUTE = 6e4;
const tenth = (n: number) => Math.round(n * 10) / 10;

export const videoRows = (all: Entry[]): Cell[][] => [
  ["Data", "Hora", "TV", "Perfil", "Título", "Canal", "Formato", "Assistido (min)", "Duração (min)", "Parte vista (%)", "Categoria", "O que o Pipa fez", "Link"],
  ...[...all].sort((a, b) => a.started_ms - b.started_ms).map((e) => {
    const part = partOf(e);
    return [fullDate(dayOf(e.started_ms)), hourOf(e.started_ms), e.tv, { kids: "Infantil", normal: "Normal" }[e.profile] ?? "", e.title, e.channel, e.short === null ? "" : e.short ? "Short" : "Vídeo",
      tenth(e.watched_ms / MINUTE), e.duration_ms ? tenth(e.duration_ms / MINUTE) : null, part === null ? null : Math.round(part * 100), e.category ? categoryOf(e.category) : "", NOTES[e.note] ?? "", `https://www.youtube.com/watch?v=${e.video_id}`];
  }),
];

export const goalRows = (lines: GoalLine[]): Cell[][] => [
  ["Meta", "Combinado", "TV", "Perfil", "De", "Até", "Medido", "Unidade", "Situação"],
  ...lines.flatMap(({ goal: g, rounds: list }) => list.map((r) => {
    const [value, unit] = g.kind === "useful" ? [Math.round(r.value * 100), "%"] : g.kind === "again" ? [r.value, "vezes"] : [tenth(r.value / MINUTE), "min"];
    return [KINDS[g.kind].name, amountOf(g.kind, g.amount), g.tv || "Todas", PROFILE_NAMES[g.profile], fullDate(r.first), fullDate(r.last), value, unit, !decided(g, r) ? "Em andamento" : r.kept ? "Cumprida" : "Não cumprida"];
  })),
];

/** A title may start like a formula, and a spreadsheet would run it. */
const safe = (text: string) => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);
const cell = (c: Cell) => (c === null ? "" : typeof c === "number" ? String(c).replace(".", ",") : /[";\r\n]/.test(safe(c)) ? `"${safe(c).replaceAll('"', '""')}"` : safe(c));
/** As Excel in Portuguese expects: semicolons, decimal commas and a mark for the accents. */
export const csvOf = (rows: Cell[][]) => `\uFEFF${rows.map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`;

const iso = (day: number) => { const d = dateOf(day); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const slug = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** "pipa-videos-quarto-2026-12-01-a-2026-12-31". */
export const fileName = (what: string, s: Scope) =>
  ["pipa", what, slug(s.tv), { "": "", kids: "infantil", normal: "normal" }[s.profile], iso(s.first), ...(s.last > s.first ? ["a", iso(s.last)] : [])].filter(Boolean).join("-");
