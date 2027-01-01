import { Badge, Button, FormField, PasswordField, Switch } from "@antoniobsilva/ui";
import { useState } from "react";
import { go, type Shell } from "../state";
import { Rows, Setting } from "./Layout";

const KEY: Record<Shell["key"], string> = {
  none: "Grátis, só para as categorias. O passo a passo está na wiki do Pipa.",
  looking: "Conferindo com o YouTube.",
  ok: "Funcionando. Guardada só neste computador, cifrada pelo Windows.",
  bad: "O YouTube não reconheceu esta chave. Confira e cole de novo.",
  refused: "O YouTube recusou por agora. Veja se a YouTube Data API está ativada no projeto da chave, ou espere o limite do dia renovar.",
  offline: "Sem resposta do YouTube. O Pipa tenta de novo sozinho.",
  unsaved: "Não consegui guardar a chave neste computador.",
};

/** Turns the parental page on, and takes the key for the categories. */
export function ParentalSettings({ shell }: { shell: Shell }) {
  const [key, setKey] = useState("");
  const has = ["ok", "refused", "offline"].includes(shell.key);
  const wrong = shell.key === "bad" || shell.key === "unsaved";
  return (
    <Rows>
      <Setting name="Mostrar a página" about="Horários, sessões, canais novos e outros sinais, tirados do histórico que já existe. Desligar não apaga nada."><span className="flex items-center gap-3">{shell.parental && <Button variant="outline" size="sm" onClick={() => go("parental")}>Abrir</Button>}<Switch aria-label="Mostrar o controle parental" checked={shell.parental} onCheckedChange={(parental: boolean) => window.pipa.save({ parental })} /></span></Setting>
      {shell.parental && (has ? (
        <Setting name="Chave do YouTube" about={<span role="status">{KEY[shell.key]}</span>}>
          <span className="flex items-center gap-2"><Badge variant={shell.key === "ok" ? "success" : "warning"}>{shell.key === "ok" ? "Ativa" : "Em espera"}</Badge><Button variant="outline" onClick={() => void window.pipa.key("")}>Remover</Button></span>
        </Setting>
      ) : (
        <form className="flex items-start gap-2" onSubmit={(e) => { e.preventDefault(); void window.pipa.key(key.trim()).then(() => setKey("")); }}>
          <FormField className="min-w-0 flex-1" label="Chave do YouTube (opcional)" helperText={wrong ? undefined : KEY[shell.key]} error={wrong ? KEY[shell.key] : undefined}>
            <PasswordField autoComplete="off" showLabel="Mostrar a chave" hideLabel="Esconder a chave" value={key} onChange={(e) => setKey(e.target.value)} />
          </FormField>
          <Button type="submit" className="mt-[1.625rem]" variant="outline" loading={shell.key === "looking"} disabled={!key.trim() || shell.key === "looking"}>Salvar</Button>
        </form>
      ))}
    </Rows>
  );
}
