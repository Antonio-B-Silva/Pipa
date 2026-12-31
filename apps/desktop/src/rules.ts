/** The same rules as `core.hub`, so that the screen changes before the file is saved. */
export interface Choice { tv: string; channel_id: string; channel: string; choice: string; video_id?: string; video_title?: string }
export interface Banned { video_id: string; title: string; channel: string }
export interface Settings { modes: { tv: string; mode: string }[]; choices: Choice[]; videos: Banned[]; master: Mode | "" }
export type Mode = "record" | "filter" | "strict" | "stop";
export type Rule = "video" | "allow" | "block" | "swap" | "wait" | "";

/** The TV's own choice beats the general one. */
export const choiceFor = (s: Settings, tv: string, channel: string) =>
  s.choices.find((c) => c.channel_id === channel && c.tv === tv) ?? s.choices.find((c) => c.channel_id === channel && c.tv === "");

export const ownMode = (s: Settings, tv: string) => (s.modes.find((m) => m.tv === tv)?.mode ?? "record") as Mode;

/** The filter in force: the master switch, when on, beats the TV's. */
export const modeOf = (s: Settings, tv: string) => s.master || ownMode(s, tv);

export function ruleOf(s: Settings, v: { tv: string; video_id: string; channel_id: string }): Rule {
  if (s.videos.some((b) => b.video_id === v.video_id)) return "video";
  if (!v.channel_id) return "";
  const c = choiceFor(s, v.tv, v.channel_id);
  if (c) return c.choice as Rule;
  return modeOf(s, v.tv) === "strict" ? "wait" : "";
}

/** A choice for every TV erases those of each one. */
export const without = (s: Settings, tv: string, channel: string): Settings =>
  ({ ...s, choices: s.choices.filter((c) => c.channel_id !== channel || (tv !== "" && c.tv !== tv)) });
export const choose = (s: Settings, c: Choice): Settings => {
  const rest = without(s, c.tv, c.channel_id);
  return { ...rest, choices: [...rest.choices, c] };
};
export const unban = (s: Settings, id: string): Settings => ({ ...s, videos: s.videos.filter((v) => v.video_id !== id) });
export const ban = (s: Settings, v: Banned): Settings => ({ ...s, videos: [...unban(s, v.video_id).videos, v] });
export const setMaster = (s: Settings, master: Mode | ""): Settings => ({ ...s, master });
export const setMode = (s: Settings, tv: string, mode: Mode): Settings => ({ ...s, modes: [...s.modes.filter((m) => m.tv !== tv), { tv, mode }] });

/** Saving may change the order of the lists. */
export function same(a: Settings, b: Settings) {
  const flat = (s: Settings) =>
    [...s.choices.map((c) => `c ${c.tv} ${c.channel_id} ${c.choice} ${c.video_id ?? ""}`), ...s.videos.map((v) => `v ${v.video_id}`), ...s.modes.map((m) => `m ${m.tv} ${m.mode}`), `g ${s.master}`].sort().join("\n");
  return flat(a) === flat(b);
}

export const RULE: Record<Exclude<Rule, "">, string> = {
  video: "Vídeo bloqueado", allow: "Canal liberado", block: "Canal bloqueado", swap: "Canal trocado", wait: "Canal não liberado",
};
export const MODE: Record<Mode, { name: string; means: string }> = {
  record: { name: "Só gravar", means: "Guarda o histórico e não mexe na TV." },
  filter: { name: "Filtrar", means: "Passa tudo, menos o que você bloqueou ou trocou." },
  strict: { name: "Só liberados", means: "Só passam os canais que você liberou." },
  stop: { name: "Parar tudo", means: "Nada passa: todo vídeo é pausado." },
};
