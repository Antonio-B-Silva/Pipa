import { Badge, Button, Empty, FormField, Input, InputOtp, Progress, Spinner } from "@antoniobsilva/ui";
import { ArrowLeftIcon, CheckIcon, KeyRoundIcon, MonitorIcon, SearchIcon, WifiIcon } from "@antoniobsilva/icons";
import { Fragment, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { FoundTv, Linked } from "../state";
import { Grid, Section } from "./Layout";

type Step = "choose" | "scan" | "name" | "allow" | "youtube" | "code" | "done";

const CODE = 12;
/** The TV waits 45 seconds for a yes; the rest is the way there and back. */
const ALLOW_MS = 45000;
const LATE_MS = 60000;
const LOOK_MS = 3000;

const WHY: Record<string, string> = {
  code: "O YouTube não reconheceu este código. Ele vence em poucos minutos: gere outro na TV e digite de novo.",
  offline: "Não consegui falar com o YouTube. Confira a internet deste computador e tente de novo.",
  denied: "A TV recusou. Nela, abra Configurações > Geral > Gerenciador de dispositivos externos > Gerenciador de conexão > Lista de dispositivos, libere o Pipa e tente de novo.",
  silent: "Ninguém respondeu na TV a tempo. Deixe a TV ligada, olhe para a tela e peça de novo.",
  changed: "A TV mudou o certificado dela. Peça a permissão de novo.",
  unreachable: "A TV não respondeu. Confira se ela está ligada e na mesma rede deste computador.",
  unsaved: "Não consegui salvar neste computador. Tente de novo.",
  late: "Demorou demais para responder. Tente de novo.",
};

/** Links a TV without a command line: finds it on the home network and asks for its
    permission, or takes the code it shows. With `only`, just asks for the permission. */
export function ConnectTv({ tvs, only, onDone }: { tvs: string[]; only?: string; onDone: (tv: string) => void }) {
  const [step, setStep] = useState<Step>(only ? "scan" : "choose");
  const [found, setFound] = useState<FoundTv | null>(null);
  const [name, setName] = useState(only ?? "");
  const [allowed, setAllowed] = useState(false);
  const [byCode, setByCode] = useState(false);
  const tv = name.trim();

  const toName = (byCode: boolean, at: FoundTv | null) => { setByCode(byCode); setFound(at); setStep("name"); };
  if (step === "choose") return (
    <Grid>
      <Section name="Procurar na rede" about="O Pipa acha a TV, e você só confirma na tela dela." aside={<Badge>Mais fácil</Badge>}>
        <List items={["Ligue a TV na mesma rede deste computador.", "Abra o YouTube nela.", "Quando a TV perguntar pelo Pipa, escolha Permitir."]} />
        <Button className="mt-auto" leadingIcon={<SearchIcon className="size-4" />} onClick={() => setStep("scan")}>Procurar TVs</Button>
      </Section>
      <Section name="Digitar o código da TV" about="Funciona mesmo com a TV em outra rede.">
        <List items={["Na TV, abra o YouTube e entre em Configurações.", "Escolha Vincular com código da TV.", `Digite aqui os ${CODE} números que aparecerem.`]} />
        <Button className="mt-auto" variant="outline" leadingIcon={<KeyRoundIcon className="size-4" />} onClick={() => toName(true, null)}>Tenho o código</Button>
      </Section>
    </Grid>
  );
  if (step === "scan") return <Scan back={only ? undefined : () => setStep("choose")} pick={(t) => { setFound(t); if (only) setStep("allow"); else toName(false, t); }} />;
  if (step === "name") return <NameTv name={name} setName={setName} tvs={tvs} found={found} back={() => setStep(byCode ? "choose" : "scan")} next={() => setStep(byCode ? "code" : "allow")} />;
  if (step === "allow") return <Allow tv={tv} ip={found!.ip} back={() => setStep("scan")} skip={only ? undefined : () => setStep("youtube")} next={() => { setAllowed(true); setStep(only ? "done" : "youtube"); }} />;
  if (step === "youtube") return <OpenYouTube tv={tv} ip={found!.ip} code={() => setStep("code")} next={() => setStep("done")} />;
  if (step === "code") return <Code tv={tv} back={() => setStep(found ? "youtube" : "name")} next={() => setStep("done")} />;
  return (
    <Section name={only ? "Controle autorizado" : `TV ${tv} vinculada`} aside={<Badge variant="success">Pronto</Badge>} footer={<><span /><Button leadingIcon={<CheckIcon className="size-4" />} onClick={() => onDone(tv)}>Continuar</Button></>}>
      <p className="text-sm">{only ? `O Pipa já pode pausar a TV ${tv}, também no perfil infantil.` : "O próximo vídeo que passar nela já aparece no Pipa. A primeira conexão leva alguns segundos."}</p>
      {!allowed && <p className="text-sm text-muted-foreground">No perfil infantil, bloquear depende da permissão da TV. Peça quando quiser em TVs, na página dela.</p>}
    </Section>
  );
}

function Scan({ pick, back }: { pick: (t: FoundTv) => void; back?: () => void }) {
  const [list, setList] = useState<FoundTv[] | null>(null);
  const here = useRef(true);
  const look = useCallback(() => { setList(null); window.pipa.scan().then((all) => { if (here.current) setList(all ?? []); }, () => { if (here.current) setList([]); }); }, []);
  useEffect(() => { here.current = true; look(); return () => { here.current = false; }; }, [look]);
  return (
    <Section name="TVs nesta rede" about="Só TVs Samsung ligadas aparecem. Procurar não mostra nada na tela delas." footer={<><Back onClick={back} /><Button variant="outline" disabled={!list} onClick={look}>Procurar de novo</Button></>}>
      <div aria-live="polite">
        {!list ? <Waiting>Procurando na rede de casa. Leva alguns segundos.</Waiting>
          : !list.length ? <Empty icon={<WifiIcon />} title="Nenhuma TV encontrada" description="Confira se a TV está ligada e na mesma rede deste computador. Rede de visitantes e VPN costumam atrapalhar." />
          : (
            <ul className="flex flex-col gap-2">
              {list.map((t) => (
                <li key={t.ip} className="flex items-center gap-3 rounded-[var(--as-radius)] border border-border bg-background p-3">
                  <MonitorIcon className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{t.name}</span><span className="block truncate font-mono text-xs text-muted-foreground">{[t.model, t.ip].filter(Boolean).join(" · ")}</span></span>
                  <Button size="sm" aria-label={`Conectar ${t.name}`} onClick={() => pick(t)}>Conectar</Button>
                </li>
              ))}
            </ul>
          )}
      </div>
    </Section>
  );
}

function NameTv({ name, setName, tvs, found, back, next }: { name: string; setName: (n: string) => void; tvs: string[]; found: FoundTv | null; back: () => void; next: () => void }) {
  const tv = name.trim();
  const taken = tvs.some((t) => t.toLowerCase() === tv.toLowerCase());
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (tv && !taken) next(); }}>
      <Section name="Como esta TV se chama?" about={found ? `${found.name}, em ${found.ip}.` : "O nome aparece no histórico e nas regras."} footer={<><Back onClick={back} /><Button type="submit" disabled={!tv || taken}>{found ? "Pedir permissão à TV" : "Continuar"}</Button></>}>
        <FormField label="Nome da TV" error={taken ? "Já existe uma TV com este nome." : undefined}>
          <Input autoFocus maxLength={40} placeholder="Quarto" value={name} onChange={(e) => setName(e.target.value.replace(/^\+/, ""))} />
        </FormField>
        <div className="flex flex-wrap gap-2">
          {["Sala", "Quarto", "Quarto das crianças", "Cozinha"].filter((s) => !tvs.includes(s)).map((s) => <Button key={s} type="button" size="sm" variant="outline" onClick={() => setName(s)}>{s}</Button>)}
        </div>
      </Section>
    </form>
  );
}

/** Asks for the TV's remote. The question shows on the TV, so this one counts down. */
function Allow({ tv, ip, next, skip, back }: { tv: string; ip: string; next: () => void; skip?: () => void; back: () => void }) {
  const { how, send, busy } = useLink("remote", tv, next);
  const [left, setLeft] = useState(ALLOW_MS);
  const ask = useCallback(() => { setLeft(ALLOW_MS); send({ act: "remote", tv, ip }); }, [send, tv, ip]);
  useOnce(ask);
  useEffect(() => {
    if (!busy) return;
    const end = Date.now() + ALLOW_MS;
    const t = setInterval(() => setLeft(Math.max(0, end - Date.now())), 1000);
    return () => clearInterval(t);
  }, [busy]);
  return (
    <Section name="Olhe para a TV" about={`Pedindo permissão à TV ${tv}.`} footer={<><Back onClick={busy ? undefined : back} /><span className="flex gap-2">{skip && <Button variant="outline" onClick={skip}>Pular</Button>}<Button loading={busy} disabled={busy} onClick={ask}>Pedir de novo</Button></span></>}>
      {how ? <Problem how={how} /> : (
        <>
          <p className="text-sm">A TV pergunta se o <strong>Pipa</strong> pode se conectar. Com o controle dela, escolha <strong>Permitir</strong>.</p>
          <Progress value={(left / ALLOW_MS) * 100} aria-label="Tempo para responder na TV" />
          <p className="text-xs text-muted-foreground" role="timer">{Math.ceil(left / 1000)} segundos para responder</p>
        </>
      )}
      <p className="text-xs text-muted-foreground">Com a permissão, o Pipa consegue pausar a TV também no perfil infantil.</p>
    </Section>
  );
}

/** YouTube tells its screen to the home network while it is open: nothing to type. */
function OpenYouTube({ tv, ip, next, code }: { tv: string; ip: string; next: () => void; code: () => void }) {
  const { how, busy, expect } = useLink("tv", tv, next);
  useEffect(() => {
    if (busy) return;
    let on = true;
    let t: ReturnType<typeof setTimeout>;
    const look = async () => {
      const open = await window.pipa.join(tv, ip).catch(() => false);
      if (!on) return;
      if (open) expect(); else t = setTimeout(look, LOOK_MS);
    };
    t = setTimeout(look, how ? LOOK_MS : 0);
    return () => { on = false; clearTimeout(t); };
  }, [busy, how, tv, ip, expect]);
  return (
    <Section name="Abra o YouTube na TV" about={`Falta só o YouTube da TV ${tv}.`} footer={<><span className="text-xs text-muted-foreground">Já abriu e nada mudou? Algumas TVs só aceitam o código.</span><Button variant="outline" onClick={code}>Digitar o código</Button></>}>
      {how && <Problem how={how} />}
      <Waiting>{busy ? "Achei o YouTube. Vinculando." : "Esperando o YouTube abrir. Esta tela segue sozinha."}</Waiting>
    </Section>
  );
}

function Code({ tv, next, back }: { tv: string; next: () => void; back: () => void }) {
  const [code, setCode] = useState("");
  const [tries, setTries] = useState(0);
  const { how, send, busy, clear } = useLink("tv", tv, next, () => { setCode(""); setTries((n) => n + 1); });
  return (
    <Section name="Digite o código da TV" about="Na TV: YouTube > Configurações > Vincular com código da TV." footer={<><Back onClick={busy ? undefined : back} /><Button loading={busy} disabled={busy || code.length < CODE} onClick={() => send({ act: "pair", tv, code })}>Vincular</Button></>}>
      {/* A new field after each refusal, so typing can start again right away. */}
      <InputOtp.Root
        key={tries}
        autoFocus maxLength={CODE} inputMode="numeric" pattern="^\d+$" aria-label={`Código da TV, ${CODE} números`} aria-invalid={!!how} disabled={busy} value={code}
        pasteTransformer={(text) => text.replace(/\D/g, "")}
        onChange={(v) => { setCode(v); if (v) clear(); }} onComplete={(v: string) => send({ act: "pair", tv, code: v })}
      >
        {[0, 3, 6, 9].map((from) => (
          <Fragment key={from}>
            {from > 0 && <InputOtp.Separator />}
            <InputOtp.Group>{[0, 1, 2].map((i) => <InputOtp.Slot key={i} index={from + i} />)}</InputOtp.Group>
          </Fragment>
        ))}
      </InputOtp.Root>
      {how ? <Problem how={how} /> : <p className="text-xs text-muted-foreground">{busy ? "Conferindo com o YouTube." : "O código vence em poucos minutos. Ao completar, o Pipa vincula sozinho."}</p>}
    </Section>
  );
}

/** One request to the engine and its answer: empty while waiting or fine. */
function useLink(what: Linked["what"], tv: string, next: () => void, failed?: () => void) {
  const [how, setHow] = useState("");
  const [busy, setBusy] = useState(false);
  const act = useRef({ next, failed });
  act.current = { next, failed };
  const end = useCallback((how: string) => {
    setBusy(false);
    if (how === "ok") return act.current.next();
    setHow(how);
    act.current.failed?.();
  }, []);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => end("late"), LATE_MS);
    const off = window.pipa.onLine((l) => {
      if (l.kind === "down") end("late");
      if (l.kind === "linked" && l.what === what && l.tv === tv) end(l.how);
    });
    return () => { clearTimeout(t); off(); };
  }, [busy, what, tv, end]);
  const expect = useCallback(() => { setHow(""); setBusy(true); }, []);
  const send = useCallback((order: Parameters<typeof window.pipa.ask>[0]) => { expect(); window.pipa.ask(order); }, [expect]);
  const clear = useCallback(() => setHow(""), []);
  return { how, busy, send, expect, clear };
}

function useOnce(fn: () => void) {
  const did = useRef(false);
  useEffect(() => { if (!did.current) { did.current = true; fn(); } }, [fn]);
}

const Back = ({ onClick }: { onClick?: () => void }) => (onClick ? <Button type="button" variant="ghost" leadingIcon={<ArrowLeftIcon className="size-4" />} onClick={onClick}>Voltar</Button> : <span />);
const Waiting = ({ children }: { children: ReactNode }) => <p className="flex items-center gap-3 text-sm" role="status"><Spinner size="sm" label="" />{children}</p>;
const Problem = ({ how }: { how: string }) => <p role="alert" className="rounded-[var(--as-radius)] border border-destructive p-3 text-sm">{WHY[how] ?? WHY.late}</p>;

function List({ items }: { items: string[] }) {
  return <ol className="flex flex-col gap-3">{items.map((text, i) => <li key={text} className="flex items-start gap-3 text-sm"><Badge variant="secondary" size="sm">{i + 1}</Badge><span>{text}</span></li>)}</ol>;
}
