import { useOnlineStatus } from "@antoniobsilva/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Entry } from "./contas";
import { ban, type Banned, choiceFor, choose, type Choice, type Mode, ruleOf, same, setMaster, setMode, type Settings, unban, without } from "./regras";
import { type Beat, type Known, mainTv, stateOf } from "./tv";

export interface Video { tv: string; video_id: string; title: string; channel: string; channel_id: string }
interface News extends Known { kind: "news"; before: Video[] }
type Line = News | { kind: "history"; entries: Entry[] } | { kind: "down" } | { kind: "trouble"; what: string; tv: string };

export type Page = "inicio" | "videos" | "regras" | "tvs" | "config";
/** O que fica guardado entre uma abertura e outra. */
export interface Prefs {
  original: boolean; dark: boolean; radius: "sharp" | "subtle" | "soft"; motion: "full" | "reduced" | "none"; pinned: boolean;
  density: "compact" | "default" | "comfortable"; text: "default" | "large" | "larger"; contrast: "default" | "more";
  /** `sub` é a TV aberta, ou a tela dentro de Configurações. */
  page: Page; sub: string; /** O painel em tela cheia, agora e ao abrir. */ cover: boolean; period: 7 | 30; profile: "" | "kids" | "normal"; tv: string; narrow: boolean;
}
export interface Shell extends Prefs { open: boolean; leaving: boolean; /** null: só o programa gerado sabe abrir com o Windows. */ autostart: boolean | null; }

export const go = (page: Page, sub = "") => window.pipa.save({ page, sub });

export interface Order { act: string; tv?: string; for_kids?: boolean; video_id?: string; title?: string; channel?: string; channel_id?: string; mode?: string }

declare global {
  interface Window {
    pipa: {
      onLine(fn: (l: Line) => void): () => void; onShell(fn: (s: Shell) => void): () => void; ready(): void; news(): void; ask(o: Order): void;
      save(change: Partial<Prefs>): void; autostart(on: boolean): void; board(): void; leave(): void; stay(): void; quit(): void;
      hide(): void; hidden(): void; size(w: number, h: number): void; grab(): void; drop(): void; tip(text: string): void;
    };
  }
}

/** Quanto confiar no botão antes de a TV confirmar. */
const TRUST_MS = 14000;
/** O motor leva isto para chegar às TVs quando abre. */
const WARM_MS = 25000;
const EMPTY: Settings = { modes: [], choices: [], videos: [], master: "" };

/** A aparência vai para a raiz do documento, onde o Design System a lê. */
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
      // No padrão vale o que o Windows pede.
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
  const [down, setDown] = useState(false);
  const [warm, setWarm] = useState(true);
  const [notice, setNotice] = useState("");
  /** O botão que acabou de ser tocado, até a TV falar depois dele. */
  const [nudge, setNudge] = useState<{ beat: Beat; at: number } | null>(null);
  /** A escolha que acabou de ser feita, até o arquivo dizer o mesmo. */
  const [draft, setDraft] = useState<Settings | null>(null);
  const undo = useRef<Choice | null>(null);
  const { state: net, isOnline } = useOnlineStatus();

  useEffect(() => {
    const t = setTimeout(() => setWarm(false), WARM_MS);
    const off = window.pipa.onLine((l) => {
      if (l.kind === "down") { setDown(true); setNews(null); return; }
      if (l.kind === "history") { setPast(l.entries); return; }
      if (l.kind === "news") {
        setDown(false);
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
  // Sem contato, o último vídeo já não quer dizer nada.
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
    // Qual é o próximo só o YouTube sabe.
    if (act !== "next") setNudge({ at: now, beat: { ...still, playing: act === "play", state: act === "play" ? "playing" : "paused" } });
    window.pipa.ask({ act, tv: b.tv, for_kids: b.for_kids });
  }, []);

  /** Muda a tela já e manda salvar. */
  const change = (next: Settings, order: Order) => { setNotice(""); setDraft(next); window.pipa.ask(order); };
  const rules = {
    choose: (c: Choice) => change(choose(settings, c), { act: c.choice, tv: c.tv, channel_id: c.channel_id, channel: c.channel, video_id: c.video_id, title: c.video_title }),
    forget: (where: string, channel_id: string) => change(without(settings, where, channel_id), { act: "forget", tv: where, channel_id }),
    ban: (v: Banned) => change(ban(settings, v), { act: "ban", ...v }),
    unban: (video_id: string) => change(unban(settings, video_id), { act: "unban", video_id }),
    master: (mode: Mode | "") => change(setMaster(settings, mode), { act: "master", mode }),
    mode: (where: string, mode: Mode) => change(setMode(settings, where, mode), { act: "mode", tv: where, mode }),
  };

  const block = (b: Video, what: "video" | "channel") => {
    if (what === "video") return rules.ban({ video_id: b.video_id, title: b.title, channel: b.channel });
    const old = choiceFor(settings, b.tv, b.channel_id);
    // Desfazer devolve o canal ao que era, também quando já estava liberado.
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
