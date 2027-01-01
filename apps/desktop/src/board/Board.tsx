import { Badge, Button, ErrorBoundary, Sheet, Sidebar, Skeleton, toast, Toaster, useMotionTransitions } from "@antoniobsilva/ui";
import { BanIcon, HomeIcon, MonitorIcon, SettingsIcon, ShieldUserIcon, VideoIcon, WifiIcon } from "@antoniobsilva/icons";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { TvLight, Rabiola } from "../shared";
import type { Entry } from "../stats";
import { ADD, go, type Page, type Pipa, type Shell, tvOf, usePipa, useShell } from "../state";
import { TV } from "../tv";
import { SettingsPage } from "./SettingsPage";
import { VideoSheet } from "./VideoSheet";
import { FirstSteps } from "./FirstSteps";
import { HomePage } from "./HomePage";
import { ParentalPage } from "./ParentalPage";
import { RulesPage } from "./RulesPage";
import { type Crumb, TopBar } from "./TopBar";
import { TvsPage } from "./TvsPage";
import { TvSwitcher } from "./TvSwitcher";
import { VideosPage } from "./VideosPage";

export const BADGE = { success: "success", neutral: "secondary", warning: "warning", destructive: "destructive" } as const;

export interface PageProps { p: Pipa; shell: Shell; open: (e: Entry, swap?: boolean) => void }

const PAGES: { id: Page; name: string; icon: ReactNode; Page: (props: PageProps) => ReactNode }[] = [
  { id: "home", name: "Início", icon: <HomeIcon />, Page: HomePage },
  { id: "videos", name: "Vídeos", icon: <VideoIcon />, Page: VideosPage },
  { id: "rules", name: "Regras", icon: <BanIcon />, Page: RulesPage },
  { id: "tvs", name: "TVs", icon: <MonitorIcon />, Page: TvsPage },
  { id: "parental", name: "Controle parental", icon: <ShieldUserIcon />, Page: ParentalPage },
  { id: "settings", name: "Configurações", icon: <SettingsIcon />, Page: SettingsPage },
];

export function Board() {
  const shell = useShell();
  return shell && <Frame shell={shell} />;
}

function Frame({ shell }: { shell: Shell }) {
  // Nothing is painted before this, so the first paint is the whole first screen.
  useEffect(() => {
    const seen = new PerformanceObserver((list) => { if (list.getEntriesByName("first-contentful-paint").length) window.pipa.drawn(); });
    seen.observe({ type: "paint", buffered: true });
    return () => seen.disconnect();
  }, []);
  const p = usePipa(tvOf(shell));
  return shell.welcomed ? <Pages p={p} shell={shell} /> : <FirstSteps p={p} shell={shell} />;
}

function Pages({ p, shell }: { p: Pipa; shell: Shell }) {
  const t = useMotionTransitions();
  const [seen, setSeen] = useState<{ e: Entry; swap: boolean } | null>(null);
  const small = useSmall(shell.text);
  const narrow = shell.narrow || small;
  // Collapsed, everything lines up with the middle of the icon column.
  const middle = narrow ? "justify-center px-0" : "";
  // The parental page only exists for those who turned it on.
  const pages = PAGES.filter((o) => o.id !== "parental" || shell.parental);
  const here = pages.find((o) => o.id === shell.page) ?? pages[0];
  // Tabs change in place; a TV is a page of its own.
  const where = here.id === "settings" || here.id === "parental" ? here.id : `${here.id} ${shell.sub}`;
  const inside = here.id === "tvs" && (shell.sub === ADD ? "Adicionar TV" : shell.sub.startsWith(ADD) ? `Autorizar ${shell.sub.slice(1)}` : p.news?.tvs.includes(shell.sub) && shell.sub);
  const trail: Crumb[] = [
    ...(here.id === "home" ? [] : [{ name: "Início", open: () => go("home") }]),
    { name: here.name, open: inside ? () => go(here.id) : undefined },
    ...(inside ? [{ name: inside }] : []),
  ];
  useEffect(() => { if (p.notice) toast.error(p.notice, { id: "notice" }); }, [p.notice]);

  return (
    <Sidebar.Provider collapsed={narrow} onCollapsedChange={(on) => window.pipa.save({ narrow: on })}>
      <a href="#main" className="as-skip-link" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Pular para o conteúdo</a>
      <div className="flex h-screen bg-background text-foreground">
        <Sidebar.Root className="shrink-0">
          <Sidebar.Header className={`h-16 py-0 ${middle || "justify-between"}`}>
            <span className="flex items-center gap-2">
              <Rabiola flying={p.state === "playing"} className="size-8" />
              {!narrow && <span className="font-display text-lg font-medium">Pipa</span>}
            </span>
            {!narrow && <Sidebar.Trigger />}
          </Sidebar.Header>
          {narrow && !small && <div className="flex justify-center pt-3"><Sidebar.Trigger /></div>}
          {p.news?.tvs.length !== 0 && <div className="px-3 pt-3">{p.news ? <TvSwitcher p={p} shell={shell} narrow={narrow} /> : <Skeleton className="h-13 w-full" />}</div>}
          <Sidebar.Content>
            <Sidebar.Group>
              {pages.map((o) => (
                <Sidebar.Item key={o.id} icon={o.icon} active={o === here} badge={o.id === "rules" && p.settings.choices.length + p.settings.videos.length > 0 ? <Badge size="sm">{p.settings.choices.length + p.settings.videos.length}</Badge> : undefined} onClick={() => go(o.id)}>
                  {o.name}
                </Sidebar.Item>
              ))}
            </Sidebar.Group>
          </Sidebar.Content>
          {!narrow && <Sidebar.Footer><TvLight p={p} /></Sidebar.Footer>}
        </Sidebar.Root>
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar p={p} shell={shell} trail={trail} />
          <main id="main" tabIndex={-1} className="relative outline-none min-w-0 flex-1 overflow-y-auto p-6 [scrollbar-gutter:stable]" key={where}>
            <ErrorBoundary resetKeys={[where]}>
              <AnimatePresence mode="wait">
                <motion.div className="@container" initial={{ opacity: 0, y: t.distance }} animate={{ opacity: 1, y: 0, transition: t.overlay }}>
                  <here.Page p={p} shell={shell} open={(e, swap = false) => setSeen({ e, swap })} />
                </motion.div>
              </AnimatePresence>
            </ErrorBoundary>
          </main>
        </div>
      </div>
      <VideoSheet p={p} seen={seen} close={() => setSeen(null)} />
      <Connection p={p} />
      <Toaster position="bottom-right" />
    </Sidebar.Provider>
  );
}

const NARROW = { default: 899, large: 1012, larger: 1124 };

/** In a narrow window the sidebar keeps only the icons; with larger text, sooner. */
function useSmall(text: Shell["text"]) {
  const query = `(max-width: ${NARROW[text]}px)`;
  const [small, setSmall] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const on = () => setSmall(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return small;
}

/** Without a network nothing is blocked: it stays on screen until it is back or
    dismissed. */
function Connection({ p }: { p: Pipa }) {
  const [away, setAway] = useState(false);
  useEffect(() => setAway(false), [p.net]);
  const back = p.net === "reconnected";
  return (
    <Sheet.Root open={p.net !== "online" && !away} onOpenChange={(on: boolean) => setAway(!on)}>
      <Sheet.Content snapPoints={[0.42]}>
        <Sheet.Body className="flex flex-col items-center gap-3 text-center">
          <span className={`flex size-12 items-center justify-center rounded-[var(--as-radius)] ${back ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}><WifiIcon size={24} /></span>
          <Sheet.Title>{back ? "A internet voltou" : TV.offline.title}</Sheet.Title>
          <Sheet.Description>{back ? "O Pipa volta a acompanhar as TVs em alguns segundos." : TV.offline.text}</Sheet.Description>
          {!back && <Button variant="outline" onClick={() => setAway(true)}>Entendi</Button>}
        </Sheet.Body>
      </Sheet.Content>
    </Sheet.Root>
  );
}
