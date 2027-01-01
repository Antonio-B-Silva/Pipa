import { Button, Empty, Select, Switch, toast } from "@antoniobsilva/ui";
import { useMemo, useState } from "react";
import { csvOf, datesOf, daysOf, fileName, goalLines, goalRows, inScope, type Job, type Period, PERIODS, videoRows } from "../report";
import { Report } from "../report/Report";
import { dayOf } from "../stats";
import type { PageProps } from "./Board";
import { Notice, Rows, Setting } from "./Layout";

/** What the person picks before saving. */
export interface Choice { period: Period; goals: boolean; alerts: boolean; videos: boolean }
export const FIRST_CHOICE: Choice = { period: "30", goals: true, alerts: true, videos: false };
const TOLD = { locked: "O arquivo está aberto em outro programa. Feche-o e tente de novo.", failed: "Não consegui salvar o arquivo. Tente de novo." };
/** In the preview, the list of videos is only a taste. */
const TASTE = 5;

export function PeriodPick({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <Select.Root value={value} onValueChange={(v: string) => onChange(v as Period)}>
      <Select.Trigger aria-label="Período" className="w-48"><Select.Value /></Select.Trigger>
      <Select.Content>{PERIODS.map(([id, name]) => <Select.Item key={id} value={id}>{name}</Select.Item>)}</Select.Content>
    </Select.Root>
  );
}

/** Takes what is on the page out of Pipa: a PDF to read and spreadsheets to work with. */
export function Reports({ p, shell, choice, choose }: PageProps & { choice: Choice; choose: (c: Choice) => void }) {
  const [saving, setSaving] = useState("");
  const past = p.past ?? [];
  const today = dayOf(Date.now());
  const watching = shell.sudden || shell.topics.length > 0 || shell.words.length > 0;
  const job: Job = useMemo(() => {
    const [first, last] = daysOf(choice.period, past, Date.now());
    return { tv: shell.tv, profile: shell.profile, first, last, goals: choice.goals && shell.goals.length > 0, alerts: choice.alerts && watching, videos: choice.videos };
  }, [choice, past, shell.tv, shell.profile, shell.goals, watching, today]);
  const all = useMemo(() => inScope(past, job), [past, job]);
  const since = useMemo(() => daysOf("all", past, Date.now())[0], [past, today]);
  const preview = useMemo(() => <Report job={job} past={past} prefs={shell} now={Date.now()} most={TASTE} />, [job, past, shell.goals, shell.useful, shell.agreed, shell.topics, shell.muted, shell.words, shell.sudden]);

  const save = async (what: string, file: Parameters<typeof window.pipa.export>[0]) => {
    setSaving(what);
    const done = await window.pipa.export(file).catch(() => null);
    setSaving("");
    if (done?.how === "saved") toast.success(`${done.name} salvo.`, { action: { label: "Mostrar na pasta", onClick: () => window.pipa.reveal() } });
    else if (done?.how !== "canceled") toast.error(TOLD[done?.how === "locked" ? "locked" : "failed"]);
  };
  const pdf = () => save("pdf", { kind: "pdf", name: fileName("relatorio", job), job });
  const videos = () => save("videos", { kind: "csv", name: fileName("videos", job), text: csvOf(videoRows(all)) });
  const goals = () => save("goals", { kind: "csv", name: fileName("metas", job), text: csvOf(goalRows(goalLines(shell.goals, past, job, Date.now(), shell.useful))) });
  const button = (id: string, name: string, onClick: () => void, off = false) => <Button variant={id === "pdf" ? "primary" : "outline"} aria-label={name} loading={saving === id} disabled={off || !p.past || (!!saving && saving !== id)} onClick={onClick}>Salvar</Button>;
  const part = (key: "goals" | "alerts" | "videos", name: string, about: string, off = false) => <Setting name={name} about={about}><Switch aria-label={`Incluir ${name.toLowerCase()}`} disabled={off} checked={!off && choice[key]} onCheckedChange={(on: boolean) => choose({ ...choice, [key]: on })} /></Setting>;

  if (p.past && !past.length) return <Empty title="Ainda não há o que relatar" description="Os relatórios usam o histórico. Quando uma TV tocar algo, eles ficam disponíveis." />;
  return (
    <div className="flex flex-col gap-6">
      {p.past && since > job.first && <Notice>O histórico começa em {datesOf({ first: since, last: since })}, então o início do período fica vazio.</Notice>}
      <Rows>
        <Setting name="PDF" about="Para ler, imprimir ou guardar. Leva o que aparece na prévia abaixo.">{button("pdf", "Salvar o PDF", pdf)}</Setting>
        <Setting name="Planilha dos vídeos" about={`CSV com uma linha para cada vez que um vídeo passou: ${all.length.toLocaleString("pt-BR")} neste período.`}>{button("videos", "Salvar a planilha dos vídeos", videos, !all.length)}</Setting>
        <Setting name="Planilha das metas" about={shell.goals.length ? "CSV com cada dia ou semana de cada meta, o que foi medido e se foi cumprida." : "Crie uma meta para poder salvar."}>{button("goals", "Salvar a planilha das metas", goals, !shell.goals.length)}</Setting>
      </Rows>
      <Rows>
        {part("goals", "Metas no PDF", shell.goals.length ? "Em quantos dias ou semanas cada uma foi cumprida." : "Nenhuma meta criada.", !shell.goals.length)}
        {part("alerts", "Alertas no PDF", watching ? "Palavras sensíveis e mudanças bruscas." : "Nenhum alerta ligado.", !watching)}
        {part("videos", "Lista de vídeos no PDF", "Todos os vídeos do período. Em períodos longos, são muitas páginas.")}
      </Rows>
      <p className="text-xs text-muted-foreground">Os arquivos mostram o que foi assistido em casa. O Pipa não envia nada: eles ficam onde você salvar.</p>
      <div className="rounded-[var(--as-radius-container)] border border-border p-6">{p.past && preview}</div>
    </div>
  );
}
