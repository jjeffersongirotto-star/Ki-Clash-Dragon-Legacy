/**
 * Resumo da simulação da escada: vitória/alvo por região (10 fases) de cada modo.
 * npx vite-node scripts/balance/ladderSummary.ts <pasta> <prefixo> [processos=4]
 * Lê <pasta>/<prefixo>0.json … <prefixo>(processos−1).json, gerados por ladder.ts.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { target } from './ladder-target';

const [dir, prefix, pArg] = process.argv.slice(2);
const P = Number(pArg ?? 4);
const fs = Array.from({ length: P }, (_, i) => JSON.parse(readFileSync(join(dir, `${prefix}${i}.json`), 'utf8')));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const order: { id: number; diff: string }[] = fs[0].order;
for (const d of ['facil', 'normal', 'dificil'] as const) {
  const row: string[] = [];
  for (let r = 0; r < 10; r++) {
    const idx = order.map((o, i) => (o.diff === d && o.id > r * 10 && o.id <= r * 10 + 10 ? i : -1)).filter((i) => i >= 0);
    const w = mean(idx.flatMap((i) => fs.flatMap((f) => f.win[i])));
    row.push(`${Math.round(100 * w)}/${Math.round(100 * target(d, r * 10 + 5))}`);
  }
  console.log(d.padEnd(8), row.join(' '));
}
