import type { Entry } from "../contas";
import { Miniatura } from "../tocando";

/** Um vídeo em uma lista, para tocar e abrir. */
export function Video({ e, note, onClick }: { e: Entry; note?: string; onClick: () => void }) {
  return (
    <button type="button" className="flex w-full cursor-pointer items-center gap-3 rounded-[var(--as-radius)] p-2 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onClick}>
      <span className="aspect-video w-24 shrink-0 overflow-hidden rounded-[var(--as-radius)] bg-muted"><Miniatura id={e.video_id} /></span>
      <span className="min-w-0">
        <span className="line-clamp-2 text-sm font-medium">{e.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{[e.channel || "Canal não informado", note].filter(Boolean).join(" · ")}</span>
      </span>
    </button>
  );
}
