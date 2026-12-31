/** Em que pé está cada TV. Um nome para cada situação, e um lugar só que diz
    o que mostrar em cada uma. */
import { modeOf, type Settings } from "./regras.ts";

export interface Beat {
  tv: string; for_kids: boolean; remote: boolean; video_id: string; title: string; channel: string; channel_id: string;
  playing: boolean; state: string; position_ms: number; duration_ms: number; place_ms: number;
}
export type TvState = "offline" | "down" | "warming" | "notv" | "lost" | "off" | "away" | "idle" | "loading" | "ad" | "playing" | "paused";
export interface Known { tvs: string[]; beats: Beat[]; settings: Settings }

/** O que vale para tudo vem antes do que vale para uma TV. */
export function stateOf(news: Known | null, tv: string, at: { online: boolean; down: boolean; warm: boolean }): TvState {
  if (!at.online) return "offline";
  if (!news) return at.down ? "down" : "warming";
  if (!news.tvs.length) return "notv";
  const b = news.beats.find((o) => o.tv === tv);
  if (!b) return at.warm ? "warming" : "lost";
  return ["off", "away", "idle", "loading", "ad", "playing", "paused"].find((s) => s === b.state) as TvState | undefined ?? "warming";
}

export type Tone = "success" | "neutral" | "warning" | "destructive";
interface Say { label: string; title: string; text: string; tone: Tone }

export const TV: Record<TvState, Say> = {
  offline: { label: "Sem internet", title: "Este PC está sem internet", text: "Sem ela o Pipa não fala com o YouTube e nada é bloqueado. Volta sozinho quando a rede voltar.", tone: "destructive" },
  down: { label: "Reiniciando", title: "O Pipa está reiniciando", text: "Enquanto isso nada é bloqueado. Leva alguns segundos.", tone: "destructive" },
  warming: { label: "Conectando", title: "Chamando a TV", text: "Leva alguns segundos.", tone: "neutral" },
  notv: { label: "Sem TV", title: "Nenhuma TV vinculada", text: "Vincule uma TV para começar.", tone: "neutral" },
  lost: { label: "Sem contato", title: "Sem contato com a TV", text: "Tentando de novo a cada poucos segundos. Enquanto isso nada é bloqueado.", tone: "destructive" },
  off: { label: "Desligada", title: "TV desligada", text: "Ou fora da rede de casa. Quando o YouTube abrir nela, o vídeo aparece aqui.", tone: "neutral" },
  away: { label: "Sem YouTube", title: "O YouTube não está aberto na TV", text: "Quando abrir, o vídeo aparece aqui.", tone: "neutral" },
  idle: { label: "Sem vídeo", title: "Nada passando agora", text: "O YouTube está aberto na TV. Quando um vídeo começar, ele aparece aqui.", tone: "success" },
  loading: { label: "Carregando", title: "Carregando o vídeo", text: "", tone: "success" },
  ad: { label: "Anúncio", title: "Passando um anúncio", text: "", tone: "success" },
  playing: { label: "Tocando", title: "Tocando", text: "", tone: "success" },
  paused: { label: "Pausado", title: "Pausado", text: "", tone: "success" },
};

/** O estado no meio de uma frase, sem mexer nos nomes próprios. */
export const midway = (s: TvState) => TV[s].label[0].toLowerCase() + TV[s].label.slice(1);

/** Sem contato, as escolhas não valem: é o que precisa aparecer primeiro. */
export const isBroken = (s: TvState) => TV[s].tone === "destructive";

/** A TV de que o cartão e o cabeçalho falam: a que perdeu o filtro, depois a
    que toca, depois a primeira. */
export function mainTv(news: Known | null, tv: string, at: Parameters<typeof stateOf>[2]) {
  const tvs = news?.tvs.filter((t) => !tv || t === tv) ?? [];
  const lost = tvs.find((t) => modeOf(news!.settings, t) !== "record" && isBroken(stateOf(news, t, at)));
  const shown = news?.beats.filter((b) => tvs.includes(b.tv) && b.video_id) ?? [];
  return lost ?? (shown.find((b) => b.playing) ?? shown[0])?.tv ?? tvs[0] ?? "";
}
