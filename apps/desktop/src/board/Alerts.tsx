import { Badge, Button, Chip, type ColumnDef, DataTable, Drawer, Empty, FormField, Input, Skeleton, Switch } from "@antoniobsilva/ui";
import { useMemo, useState } from "react";
import { CHANGES, changes, detail, foundVideos, isWord, placeOf, sameWord, type Topic, TOPICS, wordsOf } from "../alerts";
import { startOf, within } from "../habits";
import type { Shell } from "../state";
import { dayName, dayOf, hourOf, only, spell } from "../stats";
import type { PageProps } from "./Board";
import { Rows, Section, Setting } from "./Layout";
import { VideoCell } from "./VideoCell";

const NAMES = Object.entries(TOPICS) as [Topic, (typeof TOPICS)[Topic]][];
const EVERY = NAMES.map(([id]) => id);
const save = (change: Parameters<typeof window.pipa.save>[0]) => window.pipa.save(change);

/** What may be worth a talk: sensitive words in what played, and days far from the usual. */
export function Alerts({ p, shell, open }: PageProps) {
  const [picking, setPicking] = useState(false);
  const { topics, muted, words, sudden } = shell;
  const now = Date.now(), today = dayOf(now);
  const ever = useMemo(() => only(p.past ?? [], shell.tv, shell.profile), [p.past, shell.tv, shell.profile]);
  const list = useMemo(() => foundVideos(within(ever, shell.span, now), { topics, muted, words }), [ever, shell.span, topics, muted, words, today]);
  const odd = useMemo(() => (sudden ? changes(ever, dayOf(startOf(shell.span, now)), today) : []), [ever, shell.span, sudden, today]);
  const columns = useMemo(() => columnsOf(open, today), [open, today]);
  const count = wordsOf(shell).length;
  const looking = count > 0;

  return (
    <div className="flex flex-col gap-6">
      {!looking && !sudden && (
        <Empty title="Nenhum alerta ligado" description="O Pipa pode avisar quando uma palavra sensível aparecer no título de um vídeo ou quando o dia fugir do costume. A TV continua como está." action={<Button onClick={() => save({ topics: EVERY, sudden: true })}>Ligar os alertas sugeridos</Button>} />
      )}
      {looking && (
        <Section name="Palavras sensíveis" about="Vídeos com uma das palavras no título ou no nome do canal. Abra um para decidir o que fazer com ele.">
          <DataTable columns={columns} data={list} loading={!p.past} searchable searchPlaceholder="Buscar palavra, vídeo ou canal" pageSize={5} emptyTitle="Nenhuma palavra neste período" emptyDescription="Uma palavra só no título não diz tudo, e um vídeo impróprio pode não ter nenhuma." />
        </Section>
      )}
      {sudden && (
        <Section name="Mudança brusca" about="Dias longe do costume de cada perfil em cada TV.">
          {!p.past ? <Skeleton className="h-16 w-full" /> : odd.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {odd.map((c) => (
                <li key={`${c.day} ${c.kind} ${placeOf(c)}`} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0"><p className="text-sm font-medium">{CHANGES[c.kind]}</p><p className="text-xs text-muted-foreground">{detail(c)}</p></div>
                  <p className="shrink-0 text-right font-mono text-xs tabular-nums">{dayName(c.day, today)}<br /><span className="text-muted-foreground">{placeOf(c)}</span></p>
                </li>
              ))}
            </ul>
          ) : <Empty compact title="Nada fora do costume neste período" description="O Pipa precisa de 4 dias parecidos no histórico para saber qual é o costume." />}
        </Section>
      )}
      <Rows>
        <Setting name="Palavras sensíveis" about={looking ? `${count} ${count === 1 ? "palavra" : "palavras"} na lista.` : "Uma lista sugerida por tema, que você pode mudar."}><Button variant="outline" onClick={() => setPicking(true)}>Escolher</Button></Setting>
        <Setting name="Mudança brusca" about="O dobro do tempo de costume, um horário nunca usado ou quase só canais novos. Dias de semana e fins de semana são comparados em separado."><Switch aria-label="Alertar sobre mudança brusca" checked={sudden} onCheckedChange={(on: boolean) => save({ sudden: on })} /></Setting>
        <Setting name="Avisar pelo Windows" about="Vale também para as metas. O aviso aparece neste computador, não na TV."><Switch aria-label="Avisar pelo Windows" checked={shell.notices} onCheckedChange={(notices: boolean) => save({ notices })} /></Setting>
      </Rows>
      <Words shell={shell} open={picking} close={() => setPicking(false)} />
    </div>
  );
}

type Seen = ReturnType<typeof foundVideos>[number];
function columnsOf(open: PageProps["open"], today: number): ColumnDef<Seen, unknown>[] {
  return [
    { id: "video", header: "Vídeo", accessorFn: ({ e }) => `${e.title} ${e.channel}`, cell: ({ row: { original: { e } } }) => <div className="-ml-2 min-w-56"><VideoCell e={e} onClick={() => open(e)} /></div> },
    { id: "word", header: "Palavra", accessorFn: ({ word }) => word, cell: ({ row: { original: { word } } }) => <Badge variant="warning">{word}</Badge> },
    { id: "when", header: "Última vez", accessorFn: ({ e }) => e.started_ms, enableGlobalFilter: false, cell: ({ row: { original: { e } } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{dayName(dayOf(e.started_ms), today)}<br /><span className="text-muted-foreground">{hourOf(e.started_ms)} · {e.tv}</span></span> },
    { id: "time", header: "Assistido", accessorFn: ({ ms }) => ms, enableGlobalFilter: false, cell: ({ row: { original: { ms, times } } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(ms)}<br /><span className="text-muted-foreground">{times === 1 ? "1 vez" : `${times} vezes`}</span></span> },
  ];
}

/** The list of words: whole topics, word by word, and the person's own. */
function Words({ shell, open, close }: { shell: Shell; open: boolean; close: () => void }) {
  const [draft, setDraft] = useState("");
  const { topics, muted, words } = shell;
  const word = draft.trim().replace(/\s+/g, " ");
  const had = wordsOf(shell).some((w) => sameWord(w, word));
  const add = () => { save({ words: [...words, word] }); setDraft(""); };
  return (
    <Drawer.Root open={open} onOpenChange={(on: boolean) => { if (!on) close(); }}>
      <Drawer.Content side="right">
        <Drawer.Header>
          <Drawer.Title>Palavras sensíveis</Drawer.Title>
          <Drawer.Description>Sugestão do Pipa, com temas próximos aos da Classificação Indicativa. Não é uma lista oficial.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <form className="flex items-start gap-2" onSubmit={(e) => { e.preventDefault(); if (isWord(word) && !had) add(); }}>
              <FormField className="min-w-0 flex-1" label="Suas palavras" helperText="Uma palavra ou expressão. Acentos e maiúsculas não importam." error={word && had ? "Esta palavra já está na lista." : undefined}>
                <Input maxLength={40} value={draft} onChange={(e) => setDraft(e.target.value)} />
              </FormField>
              <Button type="submit" variant="outline" className="mt-[1.625rem]" disabled={!isWord(word) || had}>Adicionar</Button>
            </form>
            {!!words.length && <div className="flex flex-wrap gap-2">{words.map((w) => <Chip key={w} dismissLabel={`Remover ${w}`} onDismiss={() => save({ words: words.filter((o) => o !== w) })}>{w}</Chip>)}</div>}
          </section>
          {NAMES.map(([id, t]) => {
            const on = topics.includes(id), out = t.words.filter((w) => muted.includes(w));
            return (
              <section key={id} className="flex flex-col gap-3 border-t border-border pt-6">
                <Setting name={t.name} about={t.about}><Switch aria-label={t.name} checked={on} onCheckedChange={(yes: boolean) => save({ topics: EVERY.filter((o) => (o === id ? yes : topics.includes(o))) })} /></Setting>
                {on && <div role="group" aria-label={`Palavras de ${t.name}`} className="flex flex-wrap gap-2">{t.words.filter((w) => !out.includes(w)).map((w) => <Chip key={w} dismissLabel={`Remover ${w}`} onDismiss={() => save({ muted: [...muted, w] })}>{w}</Chip>)}</div>}
                {on && !!out.length && <Button variant="ghost" size="sm" className="self-start" onClick={() => save({ muted: muted.filter((w) => !out.includes(w)) })}>{out.length === 1 ? "Devolver 1 palavra" : `Devolver ${out.length} palavras`}</Button>}
              </section>
            );
          })}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}
