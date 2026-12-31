import { Badge, BarListChart, Button, Empty } from "@antoniobsilva/ui";
import { MonitorIcon } from "@antoniobsilva/icons";
import { between, dayOf, only, spell, total } from "../contas";
import { go, type Pipa } from "../estado";
import { MODE, modeOf } from "../regras";
import { stateOf, TV } from "../tv";
import { Grade, Pagina, Secao } from "./Pagina";
import { BADGE, type PageProps } from "./Painel";
import { Tv } from "./Tv";

export function Tvs(props: PageProps) {
  const { p, shell } = props;
  if (p.news?.tvs.includes(shell.sub)) return <Tv {...props} tv={shell.sub} />;
  const none = p.news ? TV.notv : TV[p.state];
  return (
    <Pagina name="TVs" about="Como está cada uma agora e quanto foi vista nos últimos 7 dias.">
      {p.news?.tvs.length ? <Grade>{p.news.tvs.map((tv) => <Uma key={tv} p={p} tv={tv} />)}</Grade> : <Empty icon={<MonitorIcon />} title={none.title} description={none.text} />}
    </Pagina>
  );
}

function Uma({ p, tv }: { p: Pipa; tv: string }) {
  const state = stateOf(p.news, tv, p.at);
  const beat = p.news?.beats.find((b) => b.tv === tv);
  const today = dayOf(Date.now());
  const week = between(only(p.past ?? [], tv, ""), today - 6, today);
  const mode = modeOf(p.settings, tv);
  const by = [["kids", "Infantil"], ["normal", "Normal"], ["", "Não informado"]]
    .map(([id, label]) => ({ id: id || "sem", label, value: total(week.filter((e) => e.profile === id)) })).filter((o) => o.value > 0);
  const showing = beat?.video_id && ["playing", "paused", "loading", "ad"].includes(state);
  return (
    <Secao
      name={tv} about={showing ? beat.title : TV[state].text} aside={<Badge variant={BADGE[TV[state].tone]}>{TV[state].label}</Badge>}
      footer={<><span className="text-xs text-muted-foreground"><strong className="text-foreground">{p.settings.master ? "Chave geral: " : ""}{MODE[mode].name}.</strong> {MODE[mode].means}</span><Button variant="outline" size="sm" onClick={() => go("tvs", tv)}>Configurar</Button></>}
    >
      <BarListChart variant="plain" title={`Por perfil: ${spell(total(week))} em 7 dias`} loading={!p.past} items={by} formatValue={(ms) => spell(ms)} emptyLabel="Nada nos últimos 7 dias" />
      {beat?.for_kids && <p className="text-xs text-muted-foreground">{beat.remote ? "No perfil infantil a TV só aceita pausar. Trocar por outro vídeo só funciona no YouTube normal." : "No perfil infantil, falta autorizar o controle da TV. Até lá o Pipa só grava."}</p>}
    </Secao>
  );
}
