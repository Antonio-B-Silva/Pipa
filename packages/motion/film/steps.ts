import allow from "./guide/allow.png";
import choose from "./guide/choose.png";
import filter from "./guide/filter.png";
import filtered from "./guide/filtered.png";
import found from "./guide/found.png";
import home from "./guide/home.png";
import linked from "./guide/linked.png";
import looks from "./guide/looks.png";
import name from "./guide/name.png";
import named from "./guide/named.png";
import ready from "./guide/ready.png";
import scanning from "./guide/scanning.png";
import started from "./guide/started.png";
import welcome from "./guide/welcome.png";
import youtube from "./guide/youtube.png";

export type OnTv = "home" | "ask" | "youtube" | "video";
/** One screen of the app: how long it stays, what the TV shows and where to click. */
export interface Moment { shot: string; seconds: number; tv: OnTv; at?: [number, number] }
export interface Step { text: string; moments: Moment[] }

/** Real screens of the app, taken at 960x720 with a simulated TV. `at` is in their pixels. */
export const SHOT = { width: 960, height: 720 };

/** The captions are in Portuguese, like the app. */
export const STEPS: Step[] = [
  { text: "Abra o Pipa. A Rabiola recebe você: clique em Começar.", moments: [{ shot: welcome, seconds: 5, tv: "home", at: [879, 686] }] },
  { text: "Escolha o tema, as cores e o tamanho do texto. Depois, clique em Continuar.", moments: [{ shot: looks, seconds: 6, tv: "home", at: [877, 686] }] },
  { text: "Ligue a TV na mesma rede do computador e clique em Procurar TVs.", moments: [{ shot: choose, seconds: 6, tv: "home", at: [244, 469] }, { shot: scanning, seconds: 2.5, tv: "home" }] },
  { text: "O Pipa mostra as TVs Samsung que encontrou. Clique em Conectar.", moments: [{ shot: found, seconds: 5, tv: "home", at: [842, 382] }] },
  { text: "Dê um nome para a TV e clique em Pedir permissão à TV.", moments: [{ shot: name, seconds: 4, tv: "home", at: [146, 445] }, { shot: named, seconds: 3, tv: "home", at: [813, 514] }] },
  { text: "Olhe para a TV: com o controle dela, escolha Permitir.", moments: [{ shot: allow, seconds: 6, tv: "ask" }] },
  { text: "Abra o YouTube na TV. O Pipa percebe e vincula sozinho.", moments: [{ shot: youtube, seconds: 3, tv: "home" }, { shot: youtube, seconds: 2.5, tv: "youtube" }, { shot: linked, seconds: 4, tv: "youtube", at: [837, 400] }] },
  { text: "Escolha o que o Pipa deve fazer nesta TV e clique em Continuar.", moments: [{ shot: filter, seconds: 5, tv: "youtube", at: [216, 393] }, { shot: filtered, seconds: 3, tv: "youtube", at: [877, 686] }] },
  { text: "Se quiser, deixe o Pipa abrir junto com o Windows.", moments: [{ shot: ready, seconds: 4.5, tv: "youtube", at: [874, 368] }, { shot: started, seconds: 3, tv: "youtube", at: [865, 686] }] },
  { text: "Pronto! O que passa na TV aparece no painel, e você decide o que pode.", moments: [{ shot: home, seconds: 7, tv: "video" }] },
];
