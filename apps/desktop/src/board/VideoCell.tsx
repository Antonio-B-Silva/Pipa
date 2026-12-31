import { Badge } from "@antoniobsilva/ui";
import { titleOf } from "../state";
import type { Entry } from "../stats";
import { Thumbnail } from "../playing";

/** One video in a list, to press and open. */
export function VideoCell({ e, note, onClick }: { e: Entry; note?: string; onClick: () => void }) {
  return (
    <button type="button" className="flex w-full cursor-pointer items-center gap-3 rounded-[var(--as-radius)] p-2 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onClick}>
      <span className="aspect-video w-24 shrink-0 overflow-hidden rounded-[var(--as-radius)] bg-muted"><Thumbnail id={e.video_id} /></span>
      <span className="min-w-0">
        <span className="line-clamp-2 text-sm font-medium">{titleOf(e)}</span>
        <span className="mt-0.5 flex items-center gap-1.5">
          {e.short && <Badge size="sm" variant="secondary" className="shrink-0">Short</Badge>}
          <span className="truncate text-xs text-muted-foreground">{[e.channel || "Canal não informado", note].filter(Boolean).join(" · ")}</span>
        </span>
      </span>
    </button>
  );
}
