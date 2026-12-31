import { MotionProvider, TooltipProvider } from "@antoniobsilva/ui";
import { createRoot } from "react-dom/client";
import "./app.css";
import { CardWindow } from "./card/CardWindow";
import { Board } from "./board/Board";

const board = location.hash === "#board";
document.documentElement.dataset.window = board ? "board" : "card";

createRoot(document.getElementById("root")!).render(
  <MotionProvider>
    <TooltipProvider delayDuration={300}>{board ? <Board /> : <CardWindow />}</TooltipProvider>
  </MotionProvider>,
);
