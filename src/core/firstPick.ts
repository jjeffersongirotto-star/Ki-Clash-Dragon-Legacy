import { PLAYABLE, getChar } from './characters';
import { BANNER_EXCLUSIVE, rollRarity } from './banner';
import { isSpell } from './spells';
import { stepOf } from './progression';

/**
 * v0.52.1: na PRIMEIRA vitória de uma fase o jogador escolhe 1 entre 3 cartas do rival.
 * Cada uma das 3 vagas sorteia a raridade com as chances do pacote (Banner); entra a carta do rival
 * com a raridade mais próxima da sorteada. Dentro da mesma raridade (ou quando o rival só tem um tipo),
 * a carta mais forte no rival é mais difícil de aparecer: peso 1 / (1 + força).
 */
export interface FoeEntry { charId: string; stars: number; plus?: number | boolean }

export const FIRST_PICK_COUNT = 3;
// v0.77.0 (pedido do jogador): a recompensa do rival continua com as chances antigas do banner (o banner mudou).
// v0.79.0 (5 raridades): os 30 do Incomum foram divididos como as cartas que nasciam Incomum (11 de 25 Comum, 14 Raro).
export const FIRST_PICK_ODDS: Record<number, number> = { 1: 0.38, 3: 0.42, 4: 0.15, 5: 0.04, 6: 0.01 };

export const foePower = (c: FoeEntry) => c.stars * 3 + stepOf(c);

/**
 * v0.75.0 (pedido do jogador): carta que nasce Lendária ou Mítica só entra na escolha se o jogador já a tem nos Heróis
 * (vem mais uma cópia). Com 1% de chance, uma Lendária/Mítica do rival que ele ainda não tem entra numa das vagas.
 * Se o rival só tem cartas assim, a escolha mostra cartas Épicas que viram Lendárias (entregues como Épicas).
 */
export const NEW_LEGEND_CHANCE = 0.01;
const bornLegend = (id: string) => getChar(id).minStars >= 5;

export function firstClearOffer(deck: FoeEntry[], rng: () => number = Math.random, odds: Record<number, number> = FIRST_PICK_ODDS, owned?: ReadonlySet<string>): string[] {
  // a força de cada personagem = a cópia mais forte dele no baralho do rival
  const best = new Map<string, number>();
  const newLegends: string[] = [];
  for (const c of deck) {
    if (isSpell(c.charId) || BANNER_EXCLUSIVE.includes(c.charId)) continue;
    if (owned && bornLegend(c.charId) && !owned.has(c.charId)) {
      if (!newLegends.includes(c.charId)) newLegends.push(c.charId);
      continue;
    }
    best.set(c.charId, Math.max(best.get(c.charId) ?? -1, foePower(c)));
  }
  if (!best.size && newLegends.length) {
    // só Lendárias/Míticas que o jogador não tem: Épicas que chegam ao Lendário, das raças do rival
    const races = new Set(newLegends.map((id) => getChar(id).race));
    const epic = PLAYABLE.filter((d) => d.minStars === 4 && d.maxStars >= 5 && !BANNER_EXCLUSIVE.includes(d.id));
    const same = epic.filter((d) => races.has(d.race));
    for (const d of same.length >= FIRST_PICK_COUNT ? same : epic) best.set(d.id, 4 * 3);
  }
  const pool = [...best.keys()];
  const out: string[] = [];
  while (out.length < FIRST_PICK_COUNT && out.length < pool.length) {
    const left = pool.filter((id) => !out.includes(id));
    const target = rollRarity(odds, rng);
    const dist = (id: string) => Math.abs(getChar(id).minStars - target);
    const d = Math.min(...left.map(dist));
    const group = left.filter((id) => dist(id) === d);
    const w = group.map((id) => 1 / (1 + best.get(id)!));
    let x = rng() * w.reduce((a, b) => a + b, 0);
    let pick = group[group.length - 1];
    for (let i = 0; i < group.length; i++) if ((x -= w[i]) < 0) { pick = group[i]; break; }
    out.push(pick);
  }
  if (newLegends.length && rng() < NEW_LEGEND_CHANCE) {
    const leg = newLegends[Math.floor(rng() * newLegends.length)];
    if (out.length < FIRST_PICK_COUNT) out.push(leg);
    else out[out.length - 1] = leg;
  }
  return out;
}
