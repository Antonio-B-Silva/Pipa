import { Badge, BarListChart, Button, Empty } from "@antoniobsilva/ui";
import { MonitorIcon, PlusIcon } from "@antoniobsilva/icons";
import { between, dayOf, only, spell, total } from "../stats";
import { ADD, go, type Pipa } from "../state";
import { MODE, modeOf } from "../rules";
import { stateOf, TV } from "../tv";
import { ConnectTv } from "./ConnectTv";
import { Grid, PageLayout, Section } from "./Layout";
import { BADGE, type PageProps } from "./Board";
import { TvPage } from "./TvPage";

export function TvsPage(props: PageProps) {
  const { p, shell } = props;
  if (p.news?.tvs.includes(shell.sub)) return <TvPage {...props} tv={shell.sub} />;
  if (shell.sub.startsWith(ADD)) {
    const only = shell.sub.slice(1);
    return (
      <PageLayout name={only ? `Autorizar a TV ${only}` : "Adicionar TV"} about={only ? "Para o Pipa conseguir pausar também no perfil infantil." : "Só precisa ser feito uma vez em cada TV."}>
        <ConnectTv key={shell.sub} tvs={p.news?.tvs ?? []} only={only || undefined} onDone={(tv) => go("tvs", tv)} />
      </PageLayout>
    );
  }
  const add = <Button leadingIcon={<PlusIcon className="size-4" />} onClick={() => go("tvs", ADD)}>Adicionar TV</Button>;
  const none = p.news ? TV.notv : TV[p.state];
  return (
    <PageLayout name="TVs" about="Como está cada uma agora e quanto foi vista nos últimos 7 dias." controls={add}>
      {p.news?.tvs.length ? <Grid>{p.news.tvs.map((tv) => <TvCard key={tv} p={p} tv={tv} />)}</Grid> : <Empty icon={<MonitorIcon />} title={none.title} description={none.text} />}
    </PageLayout>
  );
}

function TvCard({ p, tv }: { p: Pipa; tv: string }) {
  const state = stateOf(p.news, tv, p.at);
  const beat = p.news?.beats.find((b) => b.tv === tv);
  const today = dayOf(Date.now());
  const week = between(only(p.past ?? [], tv, ""), today - 6, today);
  const mode = modeOf(p.settings, tv);
  const by = [["kids", "Infantil"], ["normal", "Normal"], ["", "Não informado"]]
    .map(([id, label]) => ({ id: id || "none", label, value: total(week.filter((e) => e.profile === id)) })).filter((o) => o.value > 0);
  const showing = beat?.video_id && ["playing", "paused", "loading", "ad"].includes(state);
  return (
    <Section
      name={tv} about={showing ? beat.title : TV[state].text} aside={<Badge variant={BADGE[TV[state].tone]}>{TV[state].label}</Badge>}
      footer={<><span className="text-xs text-muted-foreground"><strong className="text-foreground">{p.settings.master ? "Chave geral: " : ""}{MODE[mode].name}.</strong> {MODE[mode].means}</span><Button variant="outline" size="sm" onClick={() => go("tvs", tv)}>Configurar</Button></>}
    >
      <BarListChart variant="plain" title={`Por perfil: ${spell(total(week))} em 7 dias`} loading={!p.past} items={by} formatValue={(ms) => spell(ms)} emptyLabel="Nada nos últimos 7 dias" />
      {beat?.for_kids && <p className="text-xs text-muted-foreground">{beat.trouble ? "A TV não obedeceu ao controle do Pipa. Abra Configurar para autorizar de novo." : beat.remote ? "No perfil infantil a TV só aceita pausar. Trocar por outro vídeo só funciona no YouTube normal." : "No perfil infantil, falta autorizar o controle da TV. Até lá o Pipa só grava."}</p>}
    </Section>
  );
}
