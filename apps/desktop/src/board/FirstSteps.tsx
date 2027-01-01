import { Badge, Button, Card, Empty, Steps, Switch, useMotionTransitions } from "@antoniobsilva/ui";
import { ArrowLeftIcon, ArrowRightIcon, MonitorIcon, PlusIcon } from "@antoniobsilva/icons";
import { Welcome } from "@pipa/motion";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { ownMode } from "../rules";
import { Rabiola } from "../shared";
import { type Pipa, type Shell } from "../state";
import { ConnectTv } from "./ConnectTv";
import { Section, Setting } from "./Layout";
import { LookCards, ModeCards } from "./Choices";
import { Pick } from "./Filters";

const STEPS = [
  { id: "hello", title: "Boas-vindas", description: "O que é o Pipa" }, { id: "looks", title: "Aparência", description: "Cores e leitura" }, { id: "tv", title: "TV", description: "Vincular" },
  { id: "filter", title: "Filtro", description: "O que pode passar" }, { id: "ready", title: "Pronto", description: "Últimos ajustes" },
];

/** The first time Pipa opens: hello, looks, a TV and what to do with it. */
export function FirstSteps({ p, shell }: { p: Pipa; shell: Shell }) {
  const [at, setAt] = useState(0);
  /** Where the filter being picked holds: one TV or, empty, all of them. */
  const [where, setWhere] = useState("");
  const [adding, setAdding] = useState(false);
  const t = useMotionTransitions();
  const tvs = p.news?.tvs ?? [];
  // Decided on arrival: the TV shows up in the list before its confirmation is read.
  const to = (step: number) => { setAdding(STEPS[step].id === "tv" && !tvs.length); setAt(step); };
  const chosen = where ? [where] : tvs;
  const modes = new Set(chosen.map((tv) => ownMode(p.settings, tv)));
  /** Empty while the TVs have different filters. */
  const mode = modes.size === 1 ? [...modes][0] : "";
  const linking = STEPS[at].id === "tv" && adding;
  const finish = () => window.pipa.save({ welcomed: true, page: "home", sub: "" });
  const next = () => (at === STEPS.length - 1 ? finish() : to(at + 1));

  const { id } = STEPS[at];
  const actions = (
    <>
      <Button variant="outline" leadingIcon={<ArrowLeftIcon className="size-4" />} disabled={!at} onClick={() => to(at - 1)}>Voltar</Button>
      <Button variant={linking ? "outline" : "primary"} trailingIcon={<ArrowRightIcon className="size-4" />} onClick={next}>{at === 0 ? "Começar" : id === "ready" ? "Abrir o painel" : linking ? "Pular por enquanto" : "Continuar"}</Button>
    </>
  );

  const pages: Record<string, ReactNode> = {
    hello: (
      <Stage actions={actions}>
      <div className="flex flex-col items-center gap-4 text-center">
        <Welcome dark={shell.dark} motion={shell.motion} className="w-full max-w-xl" />
        <h1 className="font-display text-3xl font-medium tracking-tight">Eu sou a Rabiola. Boas-vindas ao Pipa!</h1>
        <p className="max-w-lg text-muted-foreground">Veja o que passa no YouTube das TVs de casa e decida o que pode, em qualquer perfil. São poucos passos e nada para programar.</p>
      </div>
      </Stage>
    ),
    looks: (
      <Stage wide actions={actions} name="Como prefere ver o Pipa?" about="Muda na hora. Cores, cantos e outros detalhes ficam em Aparência, no topo do painel.">
        <LookCards shell={shell} />
      </Stage>
    ),
    tv: (
      <Stage wide={linking} bare={linking} actions={actions} name="Vincule uma TV" about="Só precisa ser feito uma vez em cada TV.">
        {linking ? <ConnectTv tvs={tvs} onDone={() => to(at + 1)} /> : (
          <>
            {tvs.map((tv) => <Setting key={tv} name={tv}><Badge variant="success">Vinculada</Badge></Setting>)}
            <Button className="self-start" variant="outline" leadingIcon={<PlusIcon className="size-4" />} onClick={() => setAdding(true)}>Adicionar outra</Button>
          </>
        )}
      </Stage>
    ),
    filter: (
      <Stage wide={!!tvs.length} actions={actions} name="O que o Pipa deve fazer?" about="Escolha uma opção. Dá para mudar quando quiser, na página de cada TV."
        aside={tvs.length > 1 && <Pick label="Onde vale" value={where} onChange={setWhere} options={[["", "Todas as TVs"], ...tvs.map((tv): [string, string] => [tv, tv])]} />}
      >
        {tvs.length ? <ModeCards label={chosen.length > 1 ? "Filtro de todas as TVs" : `Filtro da TV ${chosen[0]}`} value={mode} dark={shell.dark} onChange={(m) => p.mode(chosen, m)} />
          : <Empty icon={<MonitorIcon />} title="Nenhuma TV ainda" description="O filtro é escolhido por TV. Você pode vincular uma agora ou depois, em TVs." action={<Button variant="outline" onClick={() => to(2)}>Vincular uma TV</Button>} />}
      </Stage>
    ),
    ready: (
      <Stage actions={actions} name="Tudo pronto" about="O Pipa fica ao lado do relógio do Windows, mesmo com a janela fechada. O computador precisa estar ligado para as regras valerem.">
          <Setting name="Abrir junto com o Windows" about={shell.autostart === null ? "Só funciona no programa gerado." : "Começa quieto na bandeja, já acompanhando as TVs."}>
            <Switch aria-label="Abrir junto com o Windows" checked={!!shell.autostart} disabled={shell.autostart === null} onCheckedChange={(on: boolean) => window.pipa.autostart(on)} />
          </Setting>
          <Setting name="Receber atualizações" about="Baixa as versões estáveis do GitHub e troca quando o Pipa abrir.">
            <Switch aria-label="Receber atualizações automaticamente" checked={shell.updates} disabled={!shell.fresh} onCheckedChange={(updates: boolean) => window.pipa.save({ updates })} />
          </Setting>
          <Setting name="Controle parental" about="Uma página a mais, com horários, sessões e outros sinais."><Switch aria-label="Mostrar o controle parental" checked={shell.parental} onCheckedChange={(parental: boolean) => window.pipa.save({ parental })} /></Setting>
      </Stage>
    ),
  };
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 shrink-0 items-center justify-between gap-6 border-b border-border px-6">
        <span className="flex items-center gap-2"><Rabiola flying={false} className="size-8" /><span className="font-display text-lg font-medium">Pipa</span></span>
        {id === "ready" ? null : <Button variant="ghost" size="sm" onClick={finish}>Configurar depois</Button>}
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto p-6 [scrollbar-gutter:stable]">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <Steps steps={STEPS} currentStep={at} onStepClick={(i) => { if (i < at) to(i); }} ariaLabel="Primeiros passos" />
          <AnimatePresence mode="wait">
            <motion.div key={id} className="@container" initial={{ opacity: 0, y: t.distance }} animate={{ opacity: 1, y: 0, transition: t.overlay }}>{pages[id]}</motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

/** One step: its card, with the way back on the left and the way on on the right. `bare`
    leaves the card to what is inside, which has its own. */
function Stage({ name, about, aside, wide, bare, actions, children }: { name?: string; about?: string; aside?: ReactNode; wide?: boolean; bare?: boolean; actions: ReactNode; children: ReactNode }) {
  const width = `mx-auto w-full ${wide ? "max-w-5xl" : "max-w-2xl"}`;
  if (!bare && name) return <div className={width}><Section name={name} about={about} aside={aside} footer={actions}>{children}</Section></div>;
  if (!bare) return <div className={width}><Card.Root><Card.Content className="p-6">{children}</Card.Content><Card.Footer className="justify-between">{actions}</Card.Footer></Card.Root></div>;
  return (
    <div className={`flex flex-col gap-4 ${width}`}>
      <div><h1 className="text-lg font-semibold">{name}</h1><p className="text-sm text-muted-foreground">{about}</p></div>
      {children}
      <div className="flex items-center justify-between border-t border-border pt-4">{actions}</div>
    </div>
  );
}
