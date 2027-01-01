/** What is worth a word at home: sensitive words in what played, and a day far from the
    usual. Nothing here touches the TV. The screen and `alerts.cjs` use the same sums. */
import { plain } from "./habits.ts";
import { byHour, dayOf, type Entry, spell, total } from "./stats.ts";

const DAY = 864e5;
const MINUTE = 6e4;

export type Topic = "violence" | "sex" | "drugs" | "dares" | "harm" | "bets";
/** A suggestion of Pipa, not an official list. Each word also finds its plural in "s". */
export const TOPICS: Record<Topic, { name: string; about: string; words: string[] }> = {
  violence: { name: "Violência", about: "Armas, mortes e cenas fortes.", words: ["arma de fogo", "tiroteio", "assassinato", "assassino", "assassina", "chacina", "massacre", "tortura", "espancamento", "esfaqueado", "decapitação", "sequestro", "gore"] },
  sex: { name: "Sexo", about: "Conteúdo sexual e nudez.", words: ["sexo", "sexual", "sexuais", "pornô", "pornografia", "erótico", "erótica", "nudes", "pelado", "hentai", "onlyfans", "estupro", "+18", "18+"] },
  drugs: { name: "Drogas e álcool", about: "Uso, venda e bebida.", words: ["droga", "maconha", "cocaína", "ecstasy", "LSD", "lança perfume", "overdose", "traficante", "cigarro", "vape", "narguilé", "cachaça", "bêbado", "bêbada"] },
  dares: { name: "Desafios perigosos", about: "Brincadeiras que já machucaram crianças.", words: ["desafio do desodorante", "desafio do apagão", "desafio do desmaio", "jogo do desmaio", "brincadeira do desmaio", "jogo da asfixia", "desafio da rasteira", "quebra crânio", "desafio do fogo", "desafio da canela", "blackout challenge", "baleia azul", "desafio da momo"] },
  harm: { name: "Autolesão e suicídio", about: "Também automutilação e transtornos alimentares.", words: ["suicídio", "suicida", "automutilação", "autolesão", "se matar", "enforcamento", "anorexia", "bulimia"] },
  bets: { name: "Apostas", about: "Cassinos, bets e jogos de azar.", words: ["aposta", "apostar", "bet", "cassino", "jogo do tigrinho", "fortune tiger", "caça níquel", "caça níqueis", "jogo de azar", "bet365", "betano"] },
};

/** What to look for: whole topics, without the words left out, and the person's own. */
export interface Watch { topics: Topic[]; /** Words of the topics left out. */ muted: string[]; words: string[] }
export interface Found { e: Entry; word: string }

/** Without accents, capitals or marks: "Caça-níquel!" is "caca niquel". The plus stays, for "+18". */
const flat = (text: string) => plain(text).replace(/[^\p{L}\p{N}+]+/gu, " ").trim();
export { dayOf };
export const sameWord = (a: string, b: string) => flat(a) === flat(b);
/** Short enough to keep, long enough to mean something. */
export const isWord = (word: string) => flat(word).length > 1 && word.length <= 40;

export const wordsOf = ({ topics, muted, words }: Watch) => [...topics.flatMap((t) => TOPICS[t].words.filter((w) => !muted.includes(w))), ...words];

/** The first word of the list in a text, or an empty one. Only whole words count. */
export function finder(words: string[]): (text: string) => string {
  const names = new Map(words.map((w) => [flat(w), w]));
  names.delete("");
  if (!names.size) return () => "";
  // The longest first: "aposta esportiva" says more than "aposta".
  const any = [...names.keys()].sort((a, b) => b.length - a.length).map((w) => w.replaceAll("+", "\\+")).join("|");
  const look = new RegExp(`(?<= )(${any})s?(?= )`, "u");
  return (text) => names.get(look.exec(` ${flat(text)} `)?.[1] ?? "") ?? "";
}

/** The viewings with a word in the title or in the channel's name. */
export function found(all: Entry[], watch: Watch): Found[] {
  const look = finder(wordsOf(watch));
  return all.flatMap((e) => { const word = look(e.title) || look(e.channel); return word ? [{ e, word }] : []; });
}

/** The same, one line for each video: its latest viewing, how many there were and their time. */
export function foundVideos(all: Entry[], watch: Watch) {
  const out = Map.groupBy(found(all, watch), (f) => f.e.video_id).values();
  return [...out].map((some) => ({ ...some.reduce((a, b) => (b.e.started_ms > a.e.started_ms ? b : a)), times: some.length, ms: total(some.map((f) => f.e)) }))
    .sort((a, b) => b.e.started_ms - a.e.started_ms);
}

/** How far back the usual goes, and how many days like this one it takes to know it. */
export const USUAL_DAYS = 28;
const KNOWN_DAYS = 4;
/** Twice the usual, and at least this much more. */
const MORE_MS = 45 * MINUTE;
/** Less than this at a strange hour is nobody's habit. */
const HOUR_MS = 10 * MINUTE;
/** Most of the time in new channels, on days that used to have few. */
const FRESH_MS = 45 * MINUTE, FRESH = 0.6, FEW = 0.3;

/** A day far from the usual: much more time, an hour never used, or almost only new channels. */
export interface Change { kind: "time" | "hour" | "fresh"; tv: string; profile: string; day: number; /** The time it is about. */ ms: number; /** The usual time, the hour, or the part in new channels. */ than: number }

const middle = (all: number[]) => { const s = [...all].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
const weekend = (day: number) => [2, 3].includes(((day % 7) + 7) % 7);

/** The changes of these days, latest first, for each profile of each TV. Weekdays are
    compared with weekdays, and weekends with weekends. */
export function changes(all: Entry[], first: number, last: number): Change[] {
  const groups = Map.groupBy([...all].sort((a, b) => a.started_ms - b.started_ms), (e) => JSON.stringify([e.tv, e.profile]));
  const out: Change[] = [];
  for (const [key, list] of groups) {
    const [tv, profile] = JSON.parse(key) as [string, string];
    const seen = new Map<string, number>(), fresh = new Set<string>();
    const days = [...Map.groupBy(list, (e) => dayOf(e.started_ms))].map(([day, some]) => {
      for (const e of some) {
        const before = seen.get(e.channel_id);
        if (e.channel_id && (before === undefined || before < day - USUAL_DAYS)) fresh.add(`${day} ${e.channel_id}`);
        seen.set(e.channel_id, day);
      }
      const ms = total(some), week = byHour(some);
      return { day, ms, hours: week[0].map((_, h) => week.reduce((sum, row) => sum + row[h], 0)), fresh: total(some.filter((e) => fresh.has(`${day} ${e.channel_id}`))) };
    }).filter((d) => d.ms > 0);
    for (const d of days) {
      if (d.day < first || d.day > last) continue;
      const usual = days.filter((o) => o.day < d.day && o.day >= d.day - USUAL_DAYS && weekend(o.day) === weekend(d.day));
      if (usual.length < KNOWN_DAYS) continue;
      const say = (kind: Change["kind"], ms: number, than: number) => out.push({ kind, tv, profile, day: d.day, ms, than });
      const time = middle(usual.map((o) => o.ms));
      if (d.ms >= 2 * time && d.ms >= time + MORE_MS) say("time", d.ms, time);
      // An hour beside a known one is the same habit.
      const strange = d.hours.map((ms, h) => (usual.some((o) => [23, 0, 1].some((by) => o.hours[(h + by) % 24] > 0)) ? 0 : ms));
      const most = Math.max(...strange);
      if (most >= HOUR_MS) say("hour", most, strange.indexOf(most));
      if (d.fresh >= FRESH_MS && d.fresh / d.ms >= FRESH && middle(usual.map((o) => o.fresh / o.ms)) < FEW) say("fresh", d.fresh, d.fresh / d.ms);
    }
  }
  return out.sort((a, b) => b.day - a.day || b.ms - a.ms);
}

export const CHANGES: Record<Change["kind"], string> = { time: "Bem mais tela que o costume", hour: "Tela em um horário fora do costume", fresh: "Quase tudo em canais novos" };

/** The numbers of a change, in words. */
export function detail(c: Change) {
  if (c.kind === "time") return `${spell(c.ms)}, e o costume é ${spell(c.than)}`;
  if (c.kind === "hour") return `${spell(c.ms)} a partir das ${c.than}h, quando a TV não costuma ser usada`;
  return `${Math.round(c.than * 100)}% do tempo em canais que não passaram nos ${USUAL_DAYS} dias antes`;
}

export const placeOf = (o: { tv: string; profile: string }) => [`TV ${o.tv}`, { kids: "perfil infantil", normal: "perfil normal" }[o.profile]].filter(Boolean).join(", ");

const clip = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);

/** What Windows shows. Several videos at once make a single notice. */
export function wordNotice(list: Found[]) {
  const [{ e, word }] = list;
  const where = `“${clip(e.title || "Vídeo sem título", 90)}”, ${clip(e.channel || "canal não informado", 40)}. ${placeOf(e)}.`;
  if (list.length === 1) return { title: clip(`Palavra sensível: ${word}`, 60), content: where };
  return { title: `${list.length} vídeos com palavras sensíveis`, content: `O último tem “${word}”: ${where}` };
}
export function changeNotice(list: Change[]) {
  const [c] = list;
  if (list.length === 1) return { title: CHANGES[c.kind], content: `${detail(c)}. ${placeOf(c)}.` };
  return { title: "O dia está longe do costume", content: clip(list.map((o) => `${CHANGES[o.kind]} (${placeOf(o)})`).join("; "), 240) };
}

/** The oldest viewing the changes of today need: the usual days, and what was already known
    on the first of them. */
export const neededFrom = (now: number) => now - 2 * (USUAL_DAYS + 1) * DAY;
