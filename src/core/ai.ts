import { getChar } from './characters';
import { BAD_EFFECTS, castSpell, Ctx, deploy, deployCells, DEPLOY_DEPTH, dir, effectOf, enemyOf, spellTargets, unitAt, waitOf } from './battle';
import { rangeOf } from './battleRules';
import { getSpell, isSpell } from './spells';
import { has } from './abilities';
import { nextRandom } from './rng';
import type { BattleState, Side, Unit } from './types';
import { smartDeploy } from './aiSmart';

/**
 * Jogada da IA. v0.37.0: o INIMIGO usa a IA esperta (aiSmart.ts) quando a batalha tem `aiLevel` ≥ 1; o modo Auto
 * do jogador e o nível 0 usam a IA simples abaixo.
 */
export function aiDeploy(state: BattleState, ctx: Ctx, side: Side) {
  if (side === 'enemy' && (state.aiLevel ?? 0) > 0) return smartDeploy(state, ctx, side, state.aiLevel!, simpleDeploy);
  simpleDeploy(state, ctx, side);
}

/**
 * v0.77.1: fila de corpo a corpo. Quem só bate na casa da frente (alcance 1, sem Salto) fica PARADO atrás de um
 * aliado corpo a corpo que já está lutando. Por isso a IA não põe um corpo a corpo numa fileira que já tem outro
 * corpo a corpo seu perto (na zona ou até BLOCK_AHEAD casas à frente dela) — segura a carta ou usa a outra fileira.
 * Exceção: com o próprio Comandante abaixo de BLOCK_DANGER da vida, defende como der.
 */
export const BLOCK_AHEAD = 3;
export const BLOCK_DANGER = 0.4;
const meleeDef = (def: ReturnType<typeof getChar>) => def.range <= 1 && !has(def.abilities, (a) => a.rangeBonus || a.jump);
const meleeUnit = (u: Unit) => rangeOf(u) <= 1 && !has(u.abilities, (a) => a.jump);
/** A casa (r, c) deixaria a carta `charId` (de `side`) presa atrás de um corpo a corpo aliado? */
export function wouldQueue(state: BattleState, side: Side, charId: string, r: number, c: number): boolean {
  if (isSpell(charId) || !meleeDef(getChar(charId))) return false;
  const h = state.heroes[side];
  if (h.hp < h.maxHp * BLOCK_DANGER) return false;
  const d = dir(side);
  return state.units.some((u) => u.side === side && u.hp > 0 && u.row === r && meleeUnit(u) && (u.col - c) * d >= -(DEPLOY_DEPTH - 1) && (u.col - c) * d <= BLOCK_AHEAD);
}

/** IA simples: invoca TODAS as cartas prontas (contagem 0), as mais caras primeiro, reforçando as fileiras ameaçadas. */
export function simpleDeploy(state: BattleState, ctx: Ctx, side: Side) {
  for (let guard = 0; guard < 12; guard++) {
    const hand = state.decks[side].hand;
    const options = hand
      .map((c, i) => ({ c, i }))
      .filter((o) => !isSpell(o.c.charId) && waitOf(o.c) === 0)
      .map((o) => ({ ...o, def: getChar(o.c.charId) }))
      .sort((a, b) => b.def.cost - a.def.cost || nextRandom(state) - 0.5);
    if (!options.length) break;
    // v0.77.1: a mais cara que tenha casa sem fila de corpo a corpo (as outras ficam na mão)
    const pick = options.find((o) => deployFree(state, side, o.c.charId));
    if (!pick) break;
    const backline = pick.def.range >= 3 || !!has(pick.def.abilities, (a) => a.rangeBonus);
    const front = side === 'enemy' ? state.cols - DEPLOY_DEPTH : DEPLOY_DEPTH - 1;
    const back = side === 'enemy' ? state.cols - 1 : 0;
    const mid = Array.from({ length: Math.max(0, DEPLOY_DEPTH - 2) }, (_, k) => (side === 'enemy' ? state.cols - 2 - k : 1 + k));
    const colsPref = backline ? [back, front, ...mid] : [front, back, ...mid];
    const foe = enemyOf(side);
    let best: { r: number; c: number; score: number } | null = null;
    for (let r = 0; r < state.rows; r++) {
      const threat = state.units
        .filter((u) => u.side === foe && u.row === r)
        .reduce((s, u) => s + u.atk + (side === 'enemy' ? u.col : state.cols - u.col), 0);
      const mine = state.units.filter((u) => u.side === side && u.row === r).length;
      for (const c of colsPref) {
        if (unitAt(state, r, c) || wouldQueue(state, side, pick.c.charId, r, c)) continue;
        const score = threat * 2 - mine * 3 + (c === colsPref[0] ? 2 : 0) - (mid.includes(c) ? 50 : 0) + nextRandom(state) * 2;
        if (!best || score > best.score) best = { r, c, score };
      }
    }
    if (!best) break;
    const res = deploy(state, side, pick.i, best.r, best.c, ctx);
    if (!res.ok) break;
  }
  aiCast(state, ctx, side);
}

/** Há casa livre da zona onde a carta não ficaria presa na fila? */
function deployFree(state: BattleState, side: Side, charId: string): boolean {
  return deployCells(state, side).some(([r, c]) => !wouldQueue(state, side, charId, r, c));
}

/** v0.17.0: depois de invocar, a IA lança os feitiços prontos que tenham conjurador e um alvo que valha a pena. */
export function aiCast(state: BattleState, ctx: Ctx, side: Side) {
  const tried = new Set<string>();
  for (let guard = 0; guard < 8 && !state.winner; guard++) {
    const hand = state.decks[side].hand;
    const i = hand.findIndex((c) => isSpell(c.charId) && waitOf(c) === 0 && !tried.has(c.charId));
    if (i < 0) return;
    const id = hand[i].charId;
    tried.add(id);
    const t = pickSpellTarget(state, side, id);
    if (!t) continue;
    const res = castSpell(state, side, i, t[0], t[1], ctx);
    if (res.ok) tried.delete(id);
  }
}

/** alvo heurístico do feitiço (null = segurar a carta) */
export function pickSpellTarget(state: BattleState, side: Side, spellId: string): [number, number] | null {
  const cells = spellTargets(state, side, spellId);
  if (!cells.length) return null;
  const sp = getSpell(spellId);
  const foe = enemyOf(side);
  const adv = (u: Unit) => (u.side === 'player' ? u.col : state.cols - 1 - u.col);
  const at = (r: number, c: number) => unitAt(state, r, c)!;
  if (sp.target === 'enemy') {
    const foes = cells.map(([r, c]) => at(r, c));
    const score = (u: Unit) =>
      spellId === 'f-veneno' || spellId === 'f-flecha-veneno'
        ? (effectOf(u, 'veneno') ? -100 : 0) + u.hp + adv(u)
        : adv(u) * 3 + u.atk - u.hp / 4;
    const best = foes.sort((a, b) => score(b) - score(a))[0];
    return [best.row, best.col];
  }
  if (sp.target === 'ally') {
    const mine = cells.map(([r, c]) => at(r, c));
    const pool = spellId === 'f-anjo' ? mine.filter((u) => !effectOf(u, 'anjo')) : mine;
    if (!pool.length) return null;
    // v0.75.0: feitiços de raça — Reinicialização no mais ferido (ou afetado); Frenesi no de maior ataque; Teleporte no mais ferido ou no mais avançado
    if (spellId === 'f-reinicializacao' || spellId === 'f-teleporte') {
      const need = (u: Unit) => u.maxHp - u.hp + (u.effects ?? []).filter((e) => e.turns > 0 && BAD_EFFECTS.includes(e.kind)).length * 2;
      const best = pool.sort((a, b) => need(b) - need(a) || adv(b) - adv(a))[0];
      if (spellId === 'f-reinicializacao' && need(best) < 2) return null;
      return [best.row, best.col];
    }
    if (spellId === 'f-frenesi') {
      const best = pool.sort((a, b) => b.atk - a.atk || adv(b) - adv(a))[0];
      return [best.row, best.col];
    }
    const best = pool.sort((a, b) => (spellId === 'f-anjo' ? b.atk + b.maxHp / 4 - (a.atk + a.maxHp / 4) : adv(b) - adv(a) || a.hp - b.hp))[0];
    return [best.row, best.col];
  }
  if (sp.target === 'row') {
    let bestRow = -1;
    let bestScore = 0;
    for (let r = 0; r < state.rows; r++) {
      const sc =
        spellId === 'f-cura'
          ? state.units.filter((u) => u.side === side && u.row === r).reduce((s, u) => s + Math.min(u.maxHp - u.hp, Math.ceil(u.maxHp / 5)), 0)
          : state.units.filter((u) => u.side === foe && u.row === r).length;
      if (sc > bestScore) {
        bestScore = sc;
        bestRow = r;
      }
    }
    if (bestRow < 0 || (spellId === 'f-cura' && bestScore < 3)) return null;
    return [bestRow, 0];
  }
  // v0.75.0: sem alvo — só vale a pena com alvos suficientes
  if (spellId === 'f-chuva' && state.units.filter((u) => u.side === foe && u.hp > 0).length < 2) return null;
  if (spellId === 'f-grito' && state.units.filter((u) => u.side === side && u.hp > 0 && !u.isMinion && getChar(u.charId).race === 'humano').length < 2) return null;
  if (spellId === 'f-fluxo-mana' && !state.decks[side].hand.some((h) => waitOf(h) > 0 && h.charId !== spellId)) return null;
  // sem alvo (Necropolis): toca em qualquer casa da própria zona
  return cells[0];
}
