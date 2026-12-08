/** Alvos de vitória da escada (mesma fórmula de ladder.ts), separados para o resumo não rodar a simulação ao importar. */
export const target = (d: 'facil' | 'normal' | 'dificil', k: number) =>
  d === 'facil' ? 0.97 - (0.52 * (k - 1)) / 99 : d === 'normal' ? 0.55 - (0.25 * (k - 1)) / 99 : 0.5 - (0.3 * (k - 1)) / 99;
