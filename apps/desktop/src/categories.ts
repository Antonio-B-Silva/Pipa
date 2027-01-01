/** YouTube's categories by their numbers, in Portuguese. */
const NAMES: Record<number, string> = {
  1: "Filmes e animação", 2: "Automóveis", 10: "Música", 15: "Animais", 17: "Esportes", 19: "Viagens", 20: "Jogos", 22: "Pessoas e blogs",
  23: "Comédia", 24: "Entretenimento", 25: "Notícias e política", 26: "Dicas e estilo", 27: "Educação", 28: "Ciência e tecnologia", 29: "Causas sociais",
};
export const categoryOf = (n: number | null) => (n && NAMES[n]) || "Sem categoria";
