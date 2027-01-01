import signature from "@pipa/brand/signature-light.svg";
import { useEffect, useState } from "react";
import { fullDate } from "../report";
import type { Sheet } from "../state";
import { dayOf } from "../stats";
import { Report } from "./Report";

/** Time for the charts to measure themselves and draw. */
const SETTLE_MS = 800;

/** The report on paper, in a window nobody sees. */
export function ReportWindow() {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  useEffect(() => { void window.pipa.sheet().then((s) => {
    const root = document.documentElement;
    // Paper is always light and still; only the color is the person's.
    if (s && !s.prefs.original) root.dataset.brand = "papaya";
    Object.assign(root.dataset, { theme: "light", motion: "none" });
    setSheet(s);
  }); }, []);
  useEffect(() => {
    if (!sheet) return;
    const t = setTimeout(() => window.pipa.printed(), SETTLE_MS);
    return () => clearTimeout(t);
  }, [sheet]);
  if (!sheet) return null;
  return (
    <div className="space-y-6 bg-background text-foreground">
      <div className="flex items-center justify-between"><img src={signature} alt="Pipa" className="h-8" /><p className="text-xs text-muted-foreground">Gerado em {fullDate(dayOf(sheet.now))}</p></div>
      <Report job={sheet.job} past={sheet.past} prefs={sheet.prefs} now={sheet.now} />
    </div>
  );
}
