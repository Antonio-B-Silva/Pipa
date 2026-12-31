import { MotionProvider, TooltipProvider } from "@antoniobsilva/ui";
import { createRoot } from "react-dom/client";
import "./app.css";
import { CardWindow } from "./card/CardWindow";
import { Board } from "./board/Board";

const board = location.hash === "#board";
document.documentElement.dataset.window = board ? "board" : "card";

// With the fonts already here, the text does not change shape after it appears.
Promise.allSettled([...document.fonts].map((font) => font.load())).then(() => {
  createRoot(document.getElementById("root")!).render(
    <MotionProvider>
      <TooltipProvider delayDuration={300}>{board ? <Board /> : <CardWindow />}</TooltipProvider>
    </MotionProvider>,
  );
});
