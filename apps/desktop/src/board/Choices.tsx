/** The two choices of the first steps, told with pictures. The settings have the short
    versions: `ModePicker` and `Looks`. */
import { LookScene, ModeScene } from "@pipa/motion";
import { MODE, type Mode } from "../rules";
import type { Prefs, Shell } from "../state";
import { type PictureCard, PictureCards } from "./PictureCards";

const MODES: Record<Mode, { about: string; pick: string }> = {
  record: { about: "A TV funciona como sempre. O Pipa só anota cada vídeo para você ver depois.", pick: "Para começar" },
  filter: { about: "Tudo passa, menos os vídeos e canais que você bloquear.", pick: "Para o dia a dia" },
  strict: { about: "Só passam os canais que você liberar. O resto é pausado.", pick: "Para os menores" },
  stop: { about: "Nenhum vídeo passa. O Pipa pausa todos, até você mudar.", pick: "Para dormir ou estudar" },
};

export function ModeCards({ label, value, dark, onChange }: { label: string; value: Mode | ""; dark: boolean; onChange: (m: Mode) => void }) {
  return <PictureCards label={label} value={value} onChange={onChange} cards={(Object.keys(MODE) as Mode[]).map((m) => ({ id: m, name: MODE[m].name, ...MODES[m], picture: <ModeScene mode={m} dark={dark} className="w-full" /> }))} />;
}

type Look = "light" | "dark" | "easy";
/** What each look sets. The rest stays as it is. */
const SETS: Record<Look, Pick<Prefs, "dark" | "text" | "contrast" | "density" | "motion">> = {
  light: { dark: false, text: "default", contrast: "default", density: "default", motion: "full" },
  dark: { dark: true, text: "default", contrast: "default", density: "default", motion: "full" },
  easy: { dark: false, text: "large", contrast: "more", density: "comfortable", motion: "reduced" },
};
const LOOKS: PictureCard<Look>[] = [
  { id: "light", name: "Claro", about: "Fundo claro e cores suaves.", pick: "Para o dia", picture: <LookScene look="light" className="w-full" /> },
  { id: "dark", name: "Escuro", about: "Fundo escuro, que cansa menos no quarto ou à noite.", pick: "Para a noite", picture: <LookScene look="dark" className="w-full" /> },
  { id: "easy", name: "Fácil de ler", about: "Letras maiores, contraste forte, mais espaço e menos movimento.", pick: "Para enxergar melhor", picture: <LookScene look="easy" className="w-full" /> },
];

export function LookCards({ shell }: { shell: Shell }) {
  const now = LOOKS.find(({ id }) => (Object.entries(SETS[id]) as [keyof Prefs, unknown][]).every(([k, v]) => shell[k] === v));
  return <PictureCards label="Aparência" value={now?.id ?? ""} onChange={(id) => window.pipa.save(SETS[id])} cards={LOOKS} />;
}
