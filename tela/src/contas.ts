/** O que sai do histórico: tempo de tela, canais e horários, sempre no
    horário local. Só conhece o YouTube das TVs vinculadas. */
export interface Entry {
  tv: string; video_id: string; title: string; channel: string; channel_id: string;
  started_ms: number; watched_ms: number; note: string; profile: string;
}
export interface Total { id: string; name: string; ms: number; videos: number }

const DAY = 864e5;
const HOUR = 36e5;

/** Dias desde 1970 no calendário local, para o dia virar à meia-noite daqui. */
export const dayOf = (ms: number) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 6e4) / DAY);

/** O começo desse dia, para dar nome a ele. */
export const dateOf = (day: number) => {
  const utc = new Date(day * DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};

export const only = (all: Entry[], tv: string, profile: string) =>
  all.filter((e) => (!tv || e.tv === tv) && (!profile || e.profile === profile)).sort((a, b) => b.started_ms - a.started_ms);

export const between = (all: Entry[], first: number, last: number) =>
  all.filter((e) => { const d = dayOf(e.started_ms); return d >= first && d <= last; });

export const total = (all: Entry[]) => all.reduce((sum, e) => sum + e.watched_ms, 0);

/** O tempo de cada dia, em ordem; dia parado vale zero. */
export function byDay(all: Entry[], first: number, last: number) {
  const out = new Array<number>(last - first + 1).fill(0);
  for (const e of all) { const i = dayOf(e.started_ms) - first; if (i >= 0 && i < out.length) out[i] += e.watched_ms; }
  return out;
}

/** O tempo por canal, do mais visto ao menos visto. */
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

/** 7 linhas de 24 horas, a partir de segunda. O que passa da hora cheia
    continua na seguinte. */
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

/** Um de cada, o mais recente. */
export function distinct<K>(all: Entry[], key: (e: Entry) => K) {
  const had = new Set<K>();
  return all.filter((e) => { const k = key(e); if (had.has(k)) return false; had.add(k); return true; });
}

/** "1 h 5 min"; no eixo dos gráficos cabe menos: "1h05". */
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
