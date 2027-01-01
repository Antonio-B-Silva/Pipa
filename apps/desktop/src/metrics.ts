/** What the parental page can show, in the order of the page. `prefs.cjs` knows the same
    names. */
export const METRICS = [
  ["reach", "Shorts e vídeos", "Quanto de cada vídeo foi visto."],
  ["hours", "Horários", "As horas da semana e o horário combinado."],
  ["sessions", "Sessões", "Quanto tempo seguido, sem pausa longa."],
  ["tvs", "Por TV", "O tempo em cada aparelho."],
  ["channels", "Canais e temas", "Os 5 mais vistos e as palavras dos títulos."],
  ["newcomers", "Canais novos", "O que nunca tinha aparecido antes."],
  ["categories", "Categorias", "Precisa da chave gratuita do YouTube."],
  ["pace", "Ritmo", "Trocas rápidas e vídeos um atrás do outro."],
  ["repeated", "Vídeos repetidos", "Vistos várias vezes no mesmo dia."],
  ["stopped", "Tentativas bloqueadas", "O que o Pipa cortou ou trocou."],
] as const;
export type Metric = (typeof METRICS)[number][0];
