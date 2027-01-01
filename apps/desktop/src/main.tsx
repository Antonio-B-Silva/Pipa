import { MotionProvider, TooltipProvider } from "@antoniobsilva/ui";
import { createRoot } from "react-dom/client";
import "./app.css";
import { CardWindow } from "./card/CardWindow";
import { Board } from "./board/Board";
import { ReportWindow } from "./report/ReportWindow";

const WINDOWS = { board: Board, card: CardWindow, report: ReportWindow };
const name = location.hash.slice(1) as keyof typeof WINDOWS;
const Window = WINDOWS[name];
document.documentElement.dataset.window = name;

// With the fonts already here, the text does not change shape after it appears.
Promise.allSettled([...document.fonts].map((font) => font.load())).then(() => {
  createRoot(document.getElementById("root")!).render(
    <MotionProvider>
      <TooltipProvider delayDuration={300}><Window /></TooltipProvider>
    </MotionProvider>,
  );
});
