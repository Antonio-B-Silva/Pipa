import { MotionProvider, TooltipProvider } from "@antoniobsilva/ui";
import { createRoot } from "react-dom/client";
import "./app.css";
import { Janela } from "./cartao/Janela";
import { Painel } from "./painel/Painel";

const board = location.hash === "#painel";
document.documentElement.dataset.janela = board ? "painel" : "cartao";

createRoot(document.getElementById("root")!).render(
  <MotionProvider>
    <TooltipProvider delayDuration={300}>{board ? <Painel /> : <Janela />}</TooltipProvider>
  </MotionProvider>,
);
