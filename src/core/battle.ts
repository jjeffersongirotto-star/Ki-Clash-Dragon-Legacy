import { TEMP_WAIT } from './tempOverrides'; // TEMP card balance editor
import { ABILITIES, COURACA_CAP, RACE_PREP, has } from './abilities';
import { abilitiesAt, getChar } from './characters';
import { BALANCE_V2, hasTweak } from './balanceV2';
import { statsFor, tierLabel, stepOf } from './progression';
import { DECK_ABS_MAX, createDeck, deckProblem, defeatCopy, drawOpening, drawStep, playFromHand, returnFromNecropolis, toPile, HAND_SIZE } from './deck';
import { getSpell, isSpell } from './spells';
import { nextRandom } from './rng';
import type {
  BattleEvent,
  BattleState,
  CardInstance,
  Effect,
  EffectKind,
  RecordedEvent,
  Side,
  Snapshot,
  Unit,
} from './types';

import { diagCells, rangeOf, hasRangeBonus, pw, furyBonus, effectiveAtk, computeDamage, findTarget } from './battleRules';
import { leapLanding, moveUnit } from './battleMove';

export { rangeOf, hasRangeBonus, auraPenalty, FURY_START, FURY_EVERY, furyBonus, allyBuff, effectiveAtk, computeDamage, distanceToEnemyHero, findTarget } from './battleRules';
export { SALTO_MOVE, moveRange, leapLanding, moveUnit } from './battleMove';

export const ROWS = 2;
export const COLS = 10; // v0.36.0: arena 2 × 10 (antes 2 × 12)
export const DEPLOY_DEPTH = 3;
export const HAND_MAX = HAND_SIZE;
/**
 * v0.16.0: contagem de rodadas no lugar da energia. Cada carta que entra na mão espera
 * `2 × custo − 1` rodadas (custo 2 → 3, 3 → 5, 4 → 7, 5 → 9, 6 → 11; a gota mostra quantas faltam)
 * e só pode ser invocada quando chega a 0. Escolhido pela simulação das 10 fases
 * (espera = custo deixava as fases 4–6 e 10 muito difíceis: enxurrada de unidades caras).
 */
export const waitFor = (charId: string) => (TEMP_WAIT[charId] != null ? TEMP_WAIT[charId] : isSpell(charId) ? Math.max(1, getSpell(charId).cost - 1) : charWait(getChar(charId)));
/** v0.57.0: espera da carta de personagem — `wait` próprio (1–9) ou min(9, 2×custo−1). */
export const charWait = (def: { wait?: number; cost: number }) => Math.min(9, Math.max(1, def.wait ?? 2 * def.cost - 1));
/** v0.67.0: a mão inicial NÃO começa adiantada (antes: 2 rodadas). */
export const OPENING_HEADSTART = 0; // v0.67.0: sem adiantamento (espera 1 entra na 1ª rodada)

export interface BattleSetup {
  playerDeck: CardInstance[];
  enemyDeck: CardInstance[];
  playerHeroHp: number;
  enemyHeroHp: number;
  seed?: number;
  rows?: number;
  cols?: number;
  maxTurns?: number;
  /** Fúria de batalha ligada (padrão: sim) */
  fury?: boolean;
  /** v0.33.0: tutorial — as cartas não esperam na mão (as dos dois lados ficam prontas na hora) */
  noWait?: boolean;
  /** v0.37.0: nível da IA inimiga (0 = simples; 1–3 = esperta) */
  aiLevel?: number;
}

/** Coletor de eventos: cada evento leva um retrato do estado para a UI animar. */
export class Ctx {
  /** v0.71.0: simulador — sem retrato do estado nem texto do registro (só a tela usa; o resultado da batalha é o mesmo) */
  static headless = false;
  events: RecordedEvent[] = [];
  emit(state: BattleState, ev: BattleEvent) {
    if (Ctx.headless) {
      this.events.push({ ...ev } as RecordedEvent);
      return;
    }
    state.log.push(ev.text);
    this.events.push({ ...ev, snap: snapshot(state) } as RecordedEvent);
  }
}

export function snapshot(state: BattleState): Snapshot {
  return {
    units: state.units.map((u) => ({ ...u, abilities: u.abilities.slice(), effects: u.effects?.map((e) => ({ ...e })) })),
    heroes: { player: { ...state.heroes.player }, enemy: { ...state.heroes.enemy } },
    turn: state.turn,
    active: state.active,
  };
}

export const dir = (side: Side) => (side === 'player' ? 1 : -1);
export const enemyOf = (side: Side): Side => (side === 'player' ? 'enemy' : 'player');

/**
 * Cria a batalha. O baralho não pode ter entradas repetidas nem passar do máximo, e precisa de 1 personagem;
 * um baralho vazio só é aceito para cenários de teste (unidades colocadas à mão).
 * v0.33.0: o MÍNIMO de cartas é conferido pela tela (`deckIssue`, que conhece as cópias que o jogador tem —
 * v0.32.0); aqui o mínimo é 1, porque um personagem recém-ganho tem só 1 cópia.
 */
export function createBattle(setup: BattleSetup): BattleState {
  for (const [who, cards] of [['jogador', setup.playerDeck], ['inimigo', setup.enemyDeck]] as const) {
    const problem = cards.length ? deckProblem(cards, DECK_ABS_MAX, 1) : null;
    if (problem) throw new Error(`Baralho do ${who} inválido: ${problem}`);
  }
  const state: BattleState = {
    rows: setup.rows ?? ROWS,
    cols: setup.cols ?? COLS,
    turn: 1,
    active: 'player',
    heroes: {
      player: { hp: setup.playerHeroHp, maxHp: setup.playerHeroHp },
      enemy: { hp: setup.enemyHeroHp, maxHp: setup.enemyHeroHp },
    },
    units: [],
    decks: { player: createDeck([], { seed: 0 }), enemy: createDeck([], { seed: 0 }) },
    winner: null,
    nextUid: 1,
    seed: setup.seed ?? Math.floor(Math.random() * 1e9),
    maxTurns: setup.maxTurns ?? 40,
    fury: setup.fury ?? true,
    noWait: setup.noWait || undefined,
    aiLevel: setup.aiLevel || undefined,
    log: [],
    stats: { player: { cards: 0, spells: 0, kills: 0 }, enemy: { cards: 0, spells: 0, kills: 0 } },
  };
  // v0.18.0: grava a configuração com a semente INICIAL (o sorteio muda state.seed a cada uso)
  state.record = { version: 1, setup: JSON.parse(JSON.stringify({ ...setup, seed: state.seed })), actions: [] };
  state.decks.player = createDeck(setup.playerDeck, state);
  state.decks.enemy = createDeck(setup.enemyDeck, state);
  for (const side of ['player', 'enemy'] as const)
    for (const h of drawOpening(state.decks[side], state)) h.wait = state.noWait ? 0 : Math.max(0, waitFor(h.charId) - OPENING_HEADSTART);
  startTurn(state, new Ctx(), 'player');
  return state;
}

/** v0.67.0: pode trocar a mão inicial? Só no 1º turno, uma vez, antes de jogar qualquer carta. */
export function canMulligan(state: BattleState, side: Side): boolean {
  return !state.winner && state.turn === 1 && state.active === side && !state.mulliganUsed?.[side] && !(state.stats?.[side].cards ?? 0) && !state.units.some((u) => u.side === side);
}

/** v0.67.0: troca grátis da mão inicial — as 6 cartas voltam ao baralho e outras 6 são sorteadas (com a espera de início). */
export function mulligan(state: BattleState, side: Side): boolean {
  if (!canMulligan(state, side)) return false;
  const d = state.decks[side];
  for (const h of d.hand) if (d.slots[h.slot]) {
    d.slots[h.slot].inHand = Math.max(0, d.slots[h.slot].inHand - 1);
    toPile(d.slots[h.slot], h.copy);
  }
  d.hand = [];
  // o turno 1 já começou: a espera já andou 1 rodada
  for (const h of drawOpening(d, state)) h.wait = state.noWait ? 0 : Math.max(0, waitFor(h.charId) - OPENING_HEADSTART - 1);
  (state.mulliganUsed ??= {})[side] = true;
  return true;
}

/**
 * Compra da rodada: quantas cartas faltarem para a mão voltar a ter 6 (tudo numa compra só).
 * Mão cheia: não compra e a fila não anda.
 */
export function refillCount(state: BattleState, side: Side): number {
  return Math.max(0, HAND_SIZE - state.decks[side].hand.length);
}
function drawCard(state: BattleState, side: Side) {
  for (const h of drawStep(state.decks[side], state, refillCount(state, side))) h.wait = state.noWait ? 0 : waitFor(h.charId);
}
/** Rodadas que faltam para a carta da mão poder ser invocada (0 = pronta). */
export const waitOf = (card: { charId: string; wait?: number }) => card.wait ?? 0;
/** Início do turno do lado: as cartas que já estavam na mão andam 1 rodada. */
function tickHand(state: BattleState, side: Side) {
  for (const h of state.decks[side].hand) h.wait = Math.max(0, waitOf(h) - 1);
}

export function startTurn(state: BattleState, ctx: Ctx, side: Side) {
  state.active = side;
  tickHand(state, side);
  drawCard(state, side);
  if (side === 'player' && state.fury && furyBonus(state.turn) > furyBonus(state.turn - 1))
    ctx.emit(state, { type: 'aura', uid: 0, text: `🔥 Fúria de batalha! Todas as unidades ganham +${furyBonus(state.turn)} de ataque.` });
  ctx.emit(state, {
    type: 'turn',
    side,
    turn: state.turn,
    text: `— Turno ${state.turn}: ${side === 'player' ? 'sua vez' : 'vez do inimigo'} (${state.decks[side].hand.filter((h) => !waitOf(h)).length} carta(s) pronta(s)) —`,
  });
}

// ---------- utilidades de grade ----------

export function unitAt(state: BattleState, row: number, col: number): Unit | undefined {
  return state.units.find((u) => u.hp > 0 && u.row === row && u.col === col);
}

export function inBoard(state: BattleState, row: number, col: number) {
  return row >= 0 && row < state.rows && col >= 0 && col < state.cols;
}

export function isDeployCell(state: BattleState, side: Side, row: number, col: number) {
  if (!inBoard(state, row, col)) return false;
  return side === 'player' ? col < DEPLOY_DEPTH : col >= state.cols - DEPLOY_DEPTH;
}

export function deployCells(state: BattleState, side: Side): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < state.rows; r++)
    for (let c = 0; c < state.cols; c++)
      if (isDeployCell(state, side, r, c) && !unitAt(state, r, c)) out.push([r, c]);
  return out;
}

// ---------- criação de unidades ----------

export function makeUnit(
  state: BattleState,
  card: CardInstance,
  side: Side,
  row: number,
  col: number,
  opts: { minion?: boolean; atk?: number; hp?: number } = {},
): Unit {
  const def = getChar(card.charId);
  const step = opts.minion ? 0 : stepOf(card);
  const s = statsFor(def, card.stars, step);
  const hp = opts.hp ?? s.hp;
  // v0.17.0 (decisão 14): resistência só vem de habilidade
  let physRes = 0;
  let magRes = 0;
  const abilities = abilitiesAt(def, card.stars);
  for (const id of abilities) {
    const rb = ABILITIES[id].resBonus?.(card.stars);
    if (rb) {
      // v0.65.2: Couraça Adaptativa do Kolossus começa com resistência mágica 1 (não física)
      if (id === 'couracaAdaptativa' && hasTweak(def.id, 'couracaMagica')) {
        magRes += rb.phys;
        continue;
      }
      physRes += rb.phys;
      // v0.64.5: o Inabalável do Titan-X é só físico
      if (!(id === 'inabalavel' && hasTweak(def.id, 'inabalavelSemMagia'))) magRes += rb.mag;
    }
  }
  return {
    uid: state.nextUid++,
    charId: def.id,
    side,
    row,
    col,
    atk: opts.atk ?? s.atk,
    maxHp: hp,
    hp,
    damageType: def.damageType,
    physRes, // v0.65.0: resistência sem teto (o golpe pode tirar 0)
    magRes,
    move: def.move,
    range: def.range,
    abilities: abilities.slice(),
    stars: card.stars,
    plus: step,
    isMinion: !!opts.minion,
    card: opts.minion ? undefined : { ...card },
  };
}

/** Coloca uma unidade diretamente (útil para testes e cenários). */
export function placeUnit(state: BattleState, card: CardInstance, side: Side, row: number, col: number, opts?: { minion?: boolean; atk?: number; hp?: number }): Unit {
  const u = makeUnit(state, card, side, row, col, opts);
  state.units.push(u);
  refreshAuraHp(state);
  return u;
}

/**
 * v0.67.0: Aura de Vida — cada carta-chave em campo dá vida (atual e máxima) aos OUTROS aliados da raça dela.
 * Cópias da mesma carta não somam. Quando a aura sai de campo, a vida extra sai junto (sem derrubar ninguém).
 */
export function refreshAuraHp(state: BattleState) {
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const race = u.isMinion ? undefined : getChar(u.charId).race;
    const best = new Map<string, number>();
    if (race)
      for (const a of state.units) {
        if (a === u || a.hp <= 0 || a.side !== u.side || !a.abilities.includes('auraVida')) continue;
        const au = BALANCE_V2[a.charId]?.aura;
        if (au?.race === race && au.hp) best.set(a.charId, Math.max(best.get(a.charId) ?? 0, au.hp));
      }
    let want = 0;
    for (const v of best.values()) want += v;
    const delta = want - (u.auraHp ?? 0);
    if (!delta) continue;
    u.auraHp = want;
    u.maxHp += delta;
    u.hp = delta > 0 ? u.hp + delta : Math.max(1, Math.min(u.hp, u.maxHp));
  }
}

/**
 * v0.74.0: Olhar Medonho (Praga) do Oculus — enquanto um Oculus está em campo, cada inimigo perde 1 de vida atual e
 * máxima (pode derrotar; não afeta o Comandante). Quem entra depois também perde. Cópias somam (v0.74.1). Quando um
 * Oculus sai, os inimigos vivos recuperam a vida que ele tirava (atual e máxima).
 */
export function refreshPraga(state: BattleState, ctx: Ctx) {
  for (const u of state.units.slice()) {
    if (u.hp <= 0 || !state.units.includes(u)) continue;
    // v0.74.1: cópias somam (2 Oculus = −2 de vida)
    const srcsP = state.units.filter((a) => a.hp > 0 && a.side !== u.side && a.abilities.includes('praga'));
    const src = srcsP[0];
    const want = srcsP.reduce((s, a) => s + pw(a, 'praga'), 0);
    const delta = want - (u.pragaHp ?? 0);
    if (!delta) continue;
    u.pragaHp = want;
    u.maxHp -= delta;
    u.hp -= delta;
    if (delta > 0) {
      ctx.emit(state, { type: 'damage', uid: u.uid, amount: delta, damageType: 'magico', text: `  👁️ Olhar Medonho de ${nameOf(src!)}: ${nameOf(u)} perde ${delta} de vida.` });
      if (u.hp <= 0) checkDeath(state, ctx, u, src);
    } else ctx.emit(state, { type: 'heal', uid: u.uid, amount: -delta, text: `  👁️ O Olhar Medonho acaba: ${nameOf(u)} recupera ${-delta} de vida.` });
  }
}

// ---------- regras de combate: alcance, ataque efetivo, dano e alvo (v0.28.1: em battleRules.ts) ----------

function isMeleeFrontAttack(att: Unit, target: Unit): boolean {
  if (att.damageType !== 'fisico' || hasRangeBonus(att)) return false;
  if (att.row !== target.row) return false;
  return (att.col - target.col) * dir(target.side) === 1;
}

export const nameOf = (u: Unit) => `${getChar(u.charId).name}${u.side === 'enemy' ? ' (inimigo)' : ''}`;

function checkWinner(state: BattleState, ctx: Ctx) {
  if (state.winner) return;
  if (state.heroes.enemy.hp <= 0) state.winner = 'player';
  else if (state.heroes.player.hp <= 0) state.winner = 'enemy';
  if (state.winner)
    ctx.emit(state, { type: 'end', winner: state.winner, text: state.winner === 'player' ? '🏆 Vitória! O Comandante inimigo caiu.' : '💀 Derrota... seu Comandante caiu.' });
}

export interface AttackOpts {
  /** multiplicador do ataque (contra-golpe) */
  mult?: number;
  /** é um contra-ataque (não gera outro contra) */
  counter?: boolean;
  /** bônus somado ao ataque */
  bonus?: number;
  /** porcentagem do ataque (golpes secundários) */
  pct?: number;
  /** ataque fixo (2ª flecha) */
  fixed?: number;
  /** golpe secundário: não aciona contra-golpe */
  secondary?: boolean;
  label?: string;
}

// ---------- v0.17.0: efeitos com duração, dano centralizado, salvamentos ----------

export const effectOf = (u: Unit, kind: EffectKind): Effect | undefined => u.effects?.find((e) => e.kind === kind && e.turns > 0);
export const isStunned = (u: Unit) => !!effectOf(u, 'atordoado');
const EFFECT_ICON: Record<EffectKind, string> = { veneno: '🧪', queimadura: '🔥', atordoado: '💫', escudo: '🛡', anjo: '👼', sangramento: '🩸', lento: '🐌', congelado: '❄️', maldicao: '🕯️', imune: '⏳', forca: '💪', frenesi: '🩸' };
const EFFECT_NAME: Record<EffectKind, string> = {
  veneno: 'envenenado',
  queimadura: 'em chamas',
  atordoado: 'atordoado',
  escudo: 'com escudo',
  anjo: 'protegido pelo Anjo da Guarda',
  sangramento: 'sangrando',
  lento: 'lento',
  congelado: 'congelado',
  maldicao: 'amaldiçoado',
  imune: 'imune até o fim do turno',
  forca: 'mais forte',
  frenesi: 'em frenesi',
};
/** v0.30.0: efeitos ruins (Purificar tira um deles; Evasão falha com congelado, atordoado ou lento). */
export const BAD_EFFECTS: EffectKind[] = ['atordoado', 'congelado', 'lento', 'maldicao', 'veneno', 'queimadura', 'sangramento'];
export const isHindered = (u: Unit) => !!(effectOf(u, 'atordoado') || effectOf(u, 'congelado') || effectOf(u, 'lento'));
/** v0.30.0: Evasão — desvia de ataques à distância e feitiços de 1 alvo, se não estiver preso. */
export const evades = (u: Unit) => u.abilities.includes('evasao') && !isHindered(u);
const roll = (state: BattleState, pct: number) => nextRandom(state) * 100 < pct;
const usedOf = (u: Unit) => (u.used ??= {});

/**
 * Aplica um efeito com duração. Veneno/queimadura: fica o mais forte e a duração maior (não acumula).
 * Escudo: soma os pontos (teto 99) e fica a duração maior. Atordoar/anjo: só renova.
 */
export function addEffect(state: BattleState, ctx: Ctx, u: Unit, kind: EffectKind, amount: number, turns: number, stackTo = 0) {
  if (u.hp <= 0) return;
  u.effects ??= [];
  const cur = u.effects.find((e) => e.kind === kind);
  if (cur) {
    cur.amount = kind === 'escudo' ? Math.min(99, cur.amount + amount) : stackTo ? Math.min(stackTo, cur.amount + amount) : Math.max(cur.amount, amount);
    cur.turns = Math.max(cur.turns, turns);
  } else u.effects.push({ kind, amount, turns });
  const extra =
    kind === 'veneno' || kind === 'queimadura' || kind === 'sangramento'
      ? ` (${amount}/rodada, ${turns} rodada${turns > 1 ? 's' : ''})`
      : kind === 'escudo'
        ? turns >= 99 ? ` (${amount})` : ` (${amount}, ${turns} rodadas)`
        : '';
  ctx.emit(state, { type: 'effect', uid: u.uid, kind, text: `  ${EFFECT_ICON[kind]} ${nameOf(u)} fica ${EFFECT_NAME[kind]}${extra}.` });
}

function dropExpired(u: Unit) {
  if (u.effects) u.effects = u.effects.filter((e) => e.turns > 0 && (e.kind !== 'escudo' || e.amount > 0));
}

/** Início do lado: veneno (ignora resistência) e queimadura (reduzida pela resistência mágica) fazem dano. */
function tickDots(state: BattleState, ctx: Ctx, side: Side) {
  for (const u of state.units.filter((x) => x.side === side && x.hp > 0)) {
    for (const kind of ['veneno', 'queimadura', 'sangramento'] as const) {
      const e = effectOf(u, kind);
      if (!e || state.winner || u.hp <= 0) continue;
      const dmg = kind === 'queimadura' ? computeDamage(e.amount, 'magico', u) : e.amount;
      e.turns--;
      ctx.emit(state, { type: 'effect', uid: u.uid, kind, text: `${EFFECT_ICON[kind]} ${nameOf(u)} sofre ${dmg} de ${kind}.` });
      applyDamage(state, ctx, u, dmg, kind === 'queimadura' ? 'magico' : 'fisico', { side: enemyOf(side), dot: true });
    }
    dropExpired(u);
  }
}

/**
 * Fim do lado: o atordoar das unidades desse lado perde 1 rodada; o escudo temporário perde 1 rodada
 * no fim do turno do ADVERSÁRIO (v0.17.1: escudo de 2 rodadas protege contra 2 turnos inimigos).
 */
function tickEnd(state: BattleState, ctx: Ctx, side: Side) {
  for (const u of state.units) {
    for (const e of u.effects ?? []) {
      if ((e.kind === 'atordoado' || e.kind === 'congelado' || e.kind === 'maldicao' || e.kind === 'forca' || e.kind === 'frenesi') && u.side === side) e.turns--;
      // v0.30.0: Lentidão — perde o ataque no 1º turno lento (amount 1) e ataca no 2º (amount 0)
      if (e.kind === 'lento' && u.side === side) {
        e.turns--;
        e.amount = 0;
      }
      if ((e.kind === 'escudo' || e.kind === 'imune') && u.side !== side) e.turns--;
    }
    dropExpired(u);
    // v0.30.0: Regeneração no fim do turno do próprio lado
    const reg = u.side === side && u.hp > 0 ? pw(u, 'regeneracao') : 0;
    if (reg && u.hp < u.maxHp) {
      const h = Math.min(reg, u.maxHp - u.hp);
      u.hp += h;
      ctx.emit(state, { type: 'heal', uid: u.uid, amount: h, text: `💗 ${nameOf(u)} regenera ${h} de vida.` });
    }
  }
}

export interface DamageSource {
  side: Side;
  unit?: Unit;
  spell?: boolean;
  dot?: boolean;
  /** v0.30.0: Perfurar — ignora escudos */
  ignoreShield?: boolean;
  /** v0.30.0: já é a parte desviada pelo Protetor (não desvia de novo) */
  noProtect?: boolean;
  /** v0.75.0: dano devolvido pelo Reflexo (não é refletido de novo) */
  reflected?: boolean;
}

/**
 * Aplica dano numa unidade: escudo temporário absorve primeiro; Reflexo de Magia devolve parte do dano mágico
 * ou de feitiço (só se ela continuar de pé); depois confere morte (Anjo da Guarda e Renascer salvam). Retorna true se a unidade caiu.
 */
export function applyDamage(state: BattleState, ctx: Ctx, target: Unit, dmg: number, type: 'fisico' | 'magico', src: DamageSource, note = ''): boolean {
  let amount = Math.max(0, dmg);
  // v0.30.0: Vontade Inquebrável — imune até o fim do turno inimigo
  if (amount > 0 && effectOf(target, 'imune')) {
    ctx.emit(state, { type: 'damage', uid: target.uid, amount: 0, damageType: type, text: `  ⏳ ${nameOf(target)} está imune: 0 de dano.` });
    return false;
  }
  // v0.30.0: Maldição — +25% de dano de todas as fontes
  const curse = effectOf(target, 'maldicao');
  if (amount > 0 && curse) amount += curse.amount; // v0.75.0: +X de dano (número fixo)
  // v0.65.2: Provocar — um aliado vizinho com Provocar recebe TODO o dano no lugar (não em dano contínuo)
  if (amount > 0 && !src.dot && !src.noProtect) {
    const taunter = state.units
      .filter((a) => a !== target && a.side === target.side && a.hp > 0 && a.abilities.includes('provocar') && Math.abs(a.row - target.row) <= 1 && Math.abs(a.col - target.col) <= 1)
      .sort((a, b) => a.uid - b.uid)[0];
    if (taunter) {
      applyDamage(state, ctx, taunter, amount, type, { ...src, noProtect: true }, ` 🗯️ (${nameOf(taunter)} recebe no lugar de ${nameOf(target)})`);
      return false;
    }
  }
  // v0.30.0: Protetor — um aliado vizinho com Protetor recebe parte do dano (não em dano contínuo)
  if (amount > 0 && !src.dot && !src.noProtect) {
    const guard = state.units
      .filter((a) => a !== target && a.side === target.side && a.hp > 0 && a.abilities.includes('protetor') && Math.abs(a.row - target.row) <= 1 && Math.abs(a.col - target.col) <= 1)
      .sort((a, b) => a.uid - b.uid)[0];
    const share = guard ? Math.min(amount, pw(guard, 'protetor')) : 0; // v0.75.0: até X de cada golpe
    if (guard && share > 0) {
      amount -= share;
      applyDamage(state, ctx, guard, share, type, { ...src, noProtect: true }, ` 🛡️ (${nameOf(guard)} protege ${nameOf(target)})`);
    }
  }
  // Reflexo de Magia (só contra dano mágico de ataque ou de feitiço; não reflete veneno/queimadura)
  const refl = !src.dot && !src.reflected && (type === 'magico' || src.spell) ? pw(target, 'reflexo') : 0;
  let reflected = 0;
  if (refl && amount > 0) {
    reflected = Math.min(amount, refl); // v0.75.0: reduz e devolve X
    amount -= reflected;
  }
  const sh = src.ignoreShield ? undefined : effectOf(target, 'escudo');
  let absorbed = 0;
  if (sh && amount > 0) {
    absorbed = Math.min(sh.amount, amount);
    sh.amount -= absorbed;
    amount -= absorbed;
    dropExpired(target);
  }
  target.hp -= amount;
  if (!src.dot || absorbed)
    ctx.emit(state, {
      type: 'damage',
      uid: target.uid,
      amount,
      damageType: type,
      text: `  → ${amount} de dano ${type === 'fisico' ? 'físico' : 'mágico'}${note}${absorbed ? ` (🛡 escudo absorve ${absorbed})` : ''}.`,
    });
  else ctx.emit(state, { type: 'damage', uid: target.uid, amount, damageType: type, text: `  → ${amount} de dano.` });
  const dead = target.hp <= 0 ? checkDeath(state, ctx, target, src.unit) : false;
  // v0.30.0: Couraça Adaptativa — cada golpe físico recebido cura 1 e soma +1 de resistência física (até 4, v0.64.3)
  if (!dead && type === 'fisico' && !src.dot && target.abilities.includes('couracaAdaptativa') && target.hp > 0) {
    // v0.65.2: a Couraça do Kolossus soma resistência MÁGICA
    const mag = hasTweak(target.charId, 'couracaMagica');
    if (mag) target.magRes = Math.min(COURACA_CAP, target.magRes + 1);
    else target.physRes = Math.min(COURACA_CAP, target.physRes + 1);
    if (target.hp < target.maxHp) target.hp += 1;
    ctx.emit(state, { type: 'effect', uid: target.uid, kind: 'habilidade', text: `  🛡️ ${nameOf(target)} se adapta: resistência ${mag ? `mágica ${target.magRes}` : `física ${target.physRes}`}.` });
  }
  // v0.63.0: Casca Reativa (+1 de resistência física, sem limite) e Pulso Vital (+1 de vida nos aliados ao redor)
  if (!dead && amount > 0 && !src.dot && target.hp > 0) {
    if (target.abilities.includes('cascaReativa')) {
      target.physRes += 1;
      ctx.emit(state, { type: 'effect', uid: target.uid, kind: 'habilidade', text: `  🪨 ${nameOf(target)} endurece: resistência física ${target.physRes}.` });
    }
    if (target.abilities.includes('pulsoVital')) {
      const near = state.units.filter((a) => a !== target && a.side === target.side && a.hp > 0 && Math.abs(a.row - target.row) <= 1 && Math.abs(a.col - target.col) <= 1);
      for (const a of near) {
        a.maxHp += 1;
        a.hp += 1;
        ctx.emit(state, { type: 'heal', uid: a.uid, amount: 1, text: `  💗 Pulso Vital de ${nameOf(target)}: ${nameOf(a)} +1 de vida.` });
      }
    }
  }
  // v0.20.1: só reflete quem continua de pé (derrotada, a Nyx não devolve dano; salva pelo Anjo/Renascer, devolve)
  if (reflected > 0 && !dead) {
    ctx.emit(state, { type: 'effect', uid: target.uid, kind: 'reflexo', text: `  🪞 ${nameOf(target)} reflete ${reflected} de dano mágico!` });
    if (src.unit && !src.spell && src.unit.hp > 0 && state.units.includes(src.unit)) applyDamage(state, ctx, src.unit, reflected, 'magico', { side: target.side, unit: target, dot: false, spell: false, reflected: true });
    else if (src.spell) hitHero(state, ctx, src.side, reflected, `🪞 O reflexo atinge o Comandante ${src.side === 'player' ? 'aliado' : 'inimigo'}`);
  }
  return dead;
}

function hitHero(state: BattleState, ctx: Ctx, side: Side, amount: number, why: string) {
  if (state.winner) return;
  state.heroes[side].hp = Math.max(0, state.heroes[side].hp - amount);
  ctx.emit(state, { type: 'hero', side, amount, text: `${why}: ${amount} de dano (${state.heroes[side].hp}/${state.heroes[side].maxHp}).` });
  checkWinner(state, ctx);
  retaliate(state, ctx, side, amount);
}

/** v0.30.0: Protocolo de Retaliação — o Comandante do lado `side` sofreu dano: o inimigo mais próximo dele sofre o mesmo (até 5). */
function retaliate(state: BattleState, ctx: Ctx, side: Side, amount: number) {
  if (state.winner || amount <= 0) return;
  const guard = state.units.find((a) => a.side === side && a.hp > 0 && a.abilities.includes('retaliacao'));
  if (!guard) return;
  const foes = state.units.filter((e) => e.side !== side && e.hp > 0);
  if (!foes.length) return;
  // o Comandante fica atrás da coluna 0 (jogador) ou da última coluna (inimigo)
  const near = foes.sort((a, b) => (side === 'player' ? a.col - b.col : b.col - a.col) || a.row - b.row)[0];
  ctx.emit(state, { type: 'effect', uid: guard.uid, kind: 'habilidade', text: `⚖️ ${nameOf(guard)} ativa o Protocolo de Retaliação contra ${nameOf(near)}!` });
  applyDamage(state, ctx, near, amount, 'fisico', { side, unit: guard }, ' ⚖️'); // v0.65.0: sem limite
}

/** A unidade chegou a 0: Anjo da Guarda (efeito do feitiço, depois a habilidade de um vizinho) e Renascer salvam. */
function checkDeath(state: BattleState, ctx: Ctx, victim: Unit, killer?: Unit): boolean {
  if (victim.hp > 0) return false;
  const shield = effectOf(victim, 'anjo');
  if (shield) {
    shield.turns = 0;
    dropExpired(victim);
    victim.hp = Math.max(1, Math.min(victim.maxHp, shield.amount)); // v0.75.0: o feitiço lançado pela raça favorita deixa com 3
    ctx.emit(state, { type: 'effect', uid: victim.uid, kind: 'anjo', text: `  👼 O Anjo da Guarda salva ${nameOf(victim)} (fica com ${victim.hp} de vida)!` });
    return false;
  }
  const angel = state.units.find((a) => a.side === victim.side && (a.hp > 0 || a === victim) && !a.angelUsed && a.abilities.includes('anjo') && Math.abs(a.row - victim.row) <= 1 && Math.abs(a.col - victim.col) <= 1);
  if (angel) {
    angel.angelUsed = true;
    victim.hp = 1;
    ctx.emit(state, { type: 'effect', uid: victim.uid, kind: 'anjo', text: angel === victim ? `  👼 ${nameOf(angel)} (Anjo da Guarda) se salva: fica com 1 de vida!` : `  👼 ${nameOf(angel)} (Anjo da Guarda) salva ${nameOf(victim)}: fica com 1 de vida!` });
    return false;
  }
  // v0.30.0: Vontade Inquebrável — fica com 1 de vida e imune até o fim do turno inimigo (uma vez)
  if (victim.abilities.includes('ultimaResistencia') && !victim.used?.lastStand) {
    usedOf(victim).lastStand = true;
    victim.hp = 1;
    victim.effects ??= [];
    victim.effects.push({ kind: 'imune', amount: 1, turns: 1 });
    ctx.emit(state, { type: 'effect', uid: victim.uid, kind: 'imune', text: `  ⏳ ${nameOf(victim)} se recusa a cair (Vontade Inquebrável): fica com 1 de vida e imune até o fim do turno!` });
    return false;
  }
  // v0.67.0: Golpe Final — quem ele derrota não renasce nem se reconstrói
  const final = !!killer && killer.abilities.includes('golpeFinal');
  if (!final && victim.abilities.includes('reconstrucao') && !victim.used?.rebuilt && !victim.isMinion) {
    usedOf(victim).rebuilt = true;
    if (roll(state, pw(victim, 'reconstrucao'))) {
      victim.effects = [];
      victim.hp = victim.maxHp;
      ctx.emit(state, { type: 'effect', uid: victim.uid, kind: 'renascer', text: `  🔧 ${nameOf(victim)} se reconstrói com a vida cheia!` });
      return false;
    }
  }
  if (!final && victim.abilities.includes('renascer') && !victim.revived && !victim.isMinion) {
    victim.revived = true;
    victim.effects = [];
    victim.hp = Math.max(1, Math.min(victim.maxHp, pw(victim, 'renascer'))); // v0.75.0: volta com X de vida
    ctx.emit(state, { type: 'effect', uid: victim.uid, kind: 'renascer', text: `  ♻ ${nameOf(victim)} renasce com ${victim.hp} de vida!` });
    return false;
  }
  kill(state, ctx, victim, killer);
  return true;
}

/** Empurra a unidade 1 casa para trás (do ponto de vista dela), se a casa estiver livre e ela não for Inabalável. */
export function pushBack(state: BattleState, ctx: Ctx, u: Unit): boolean {
  if (u.hp <= 0 || has(u.abilities, (a) => a.unpushable)) return false;
  const newCol = u.col - dir(u.side);
  if (!inBoard(state, u.row, newCol) || unitAt(state, u.row, newCol)) return false;
  const from: [number, number] = [u.row, u.col];
  u.col = newCol;
  ctx.emit(state, { type: 'push', uid: u.uid, from, to: [u.row, u.col], text: `  ${nameOf(u)} é empurrado para trás.` });
  return true;
}

/** v0.75.0 (reforço das habilidades fracas): números por raridade (Comum … Mítico) */
export const OMBRADA_BONUS = [2, 2, 2, 2, 3, 3];
export const GOLPE_FINAL_BONUS = [1, 1, 1, 1, 1, 2];
export const KI_OCULTO_BLOCK = [1, 1, 1, 1, 1, 2];
export const COPIADOR_MAX = 2;
export const FOLD_EVERY = 2;
const byStars = (a: number[], u: Unit) => a[Math.max(1, Math.min(6, u.stars)) - 1];

export function attack(state: BattleState, ctx: Ctx, u: Unit, target: Unit | 'hero', opts: AttackOpts = {}) {
  let atk = opts.fixed ?? Math.round(effectiveAtk(state, u) * (opts.mult ?? 1)) + (opts.bonus ?? 0);
  if (opts.pct != null && opts.fixed == null) atk = Math.ceil((atk * opts.pct) / 100);
  const verb = opts.label ?? (opts.counter ? 'contra-ataca' : 'ataca');
  if (target === 'hero') {
    if (!opts.counter && !opts.secondary) atk += pw(u, 'mare');
    const side = enemyOf(u.side);
    ctx.emit(state, { type: 'attack', uid: u.uid, target: 'hero', targetSide: side, ranged: true, damageType: u.damageType, text: `${nameOf(u)} ${verb} o Comandante ${side === 'enemy' ? 'inimigo' : 'aliado'}!` });
    state.heroes[side].hp = Math.max(0, state.heroes[side].hp - atk);
    ctx.emit(state, { type: 'hero', side, amount: atk, text: `Comandante ${side === 'enemy' ? 'inimigo' : 'aliado'} sofre ${atk} de dano (${state.heroes[side].hp}/${state.heroes[side].maxHp}).` });
    checkWinner(state, ctx);
    retaliate(state, ctx, side, atk);
    return;
  }
  // execução (Instinto Predador)
  // v0.65.2: o Instinto Predador da Vharga dá o bônus em alvo com a vida CHEIA
  if (!opts.counter && u.abilities.includes('menorVida') && (hasTweak(u.charId, 'predadorVidaCheia') ? target.hp >= target.maxHp : target.hp * 2 <= target.maxHp)) atk += pw(u, 'menorVida');
  const dist = Math.max(Math.abs(target.col - u.col), Math.abs(target.row - u.row));
  if (!opts.counter && !opts.secondary && opts.fixed == null) {
    // Olho de Águia (2+ casas), Caça-Conjuradores (alvo de longo alcance), Ataque Surpresa (vida cheia)
    if (dist >= 2) atk += pw(u, 'olhoAguia');
    if (hasRangeBonus(target)) atk += pw(u, 'cacaMagos');
    if (target.hp >= target.maxHp) atk += pw(u, 'surpresa');
    // v0.79.0: Estilhaçar (+X em quem está congelado, lento ou atordoado)
    if (isHindered(target)) atk += pw(u, 'estilhacar');
    // v0.79.0: Banquete Tóxico (+X em quem está envenenado, queimando ou sangrando; cura 1)
    if (u.abilities.includes('banqueteToxico') && (effectOf(target, 'veneno') || effectOf(target, 'queimadura') || effectOf(target, 'sangramento'))) {
      atk += pw(u, 'banqueteToxico');
      if (u.hp < u.maxHp) {
        u.hp += 1;
        ctx.emit(state, { type: 'heal', uid: u.uid, amount: 1, text: `  🦂 ${nameOf(u)} se alimenta do veneno e recupera 1.` });
      }
    }
  }
  // v0.30.0: Golpe pelas Costas (+1 em quem está atrás, na mesma fileira) e Golpe Crítico (dobro)
  const behind = target.row === u.row && (target.col - u.col) * dir(u.side) < 0;
  // v0.75.0 (reforço): também vale em quem está distraído lutando com outro aliado seu (vizinho dele)
  const flanked = () => state.units.some((a) => a !== u && a.side === u.side && a.hp > 0 && Math.abs(a.row - target.row) <= 1 && Math.abs(a.col - target.col) <= 1);
  if (!opts.counter && u.abilities.includes('ataqueCostas') && (behind || flanked())) atk += pw(u, 'ataqueCostas');
  // v0.75.0 (reforço): Ombrada +X no golpe de frente; Golpe Final +X
  // em todo golpe; Ki Oculto recebe X a menos de ataques de 2+ casas
  if (!opts.counter && !opts.secondary && opts.fixed == null) {
    if (u.abilities.includes('ombrada') && isMeleeFrontAttack(u, target)) atk += byStars(OMBRADA_BONUS, u);
    if (u.abilities.includes('golpeFinal')) atk += byStars(GOLPE_FINAL_BONUS, u);
  }
  if (target.abilities.includes('kiOculto') && dist >= 2) atk = Math.max(0, atk - byStars(KI_OCULTO_BLOCK, target));
  let crit = false;
  if (!opts.counter && !opts.secondary && opts.fixed == null && u.abilities.includes('critico') && roll(state, pw(u, 'critico'))) {
    atk *= 2;
    crit = true;
  }
  // v0.67.0: Disparo Instável — 50%, 100%, 150% ou 200% do dano, ao acaso
  let wild = 0;
  if (!opts.counter && !opts.secondary && opts.fixed == null && u.abilities.includes('disparoInstavel')) {
    // v0.75.0: em números — 1 a menos, normal, 1 a mais ou 2 a mais
    const off = [-1, 0, 1, 2][Math.min(3, Math.floor(nextRandom(state) * 4))];
    wild = off || 100;
    atk = Math.max(0, atk + off);
  }
  const piercing = u.abilities.includes('perfurar');
  const pierce = piercing ? 99 : (hasTweak(u.charId, 'retaguardaSemPerfurar') ? 0 : pw(u, 'retaguarda')) + pw(u, 'precisao');
  const ranged = !(u.damageType === 'fisico' && dist <= 1 && !hasRangeBonus(u));
  const dmg = computeDamage(atk, u.damageType, target, pierce);
  ctx.emit(state, { type: 'attack', uid: u.uid, target: target.uid, targetSide: target.side, ranged, damageType: u.damageType, text: `${nameOf(u)} ${verb} ${nameOf(target)}${crit ? ' — 🎯 CRÍTICO!' : ''}${wild ? ` — 🎲 ${wild === 100 ? 'normal' : wild > 0 ? `+${wild}` : wild}` : ''}` });
  // v0.30.0: Evasão — desvia de ataques à distância
  if (ranged && evades(target)) {
    ctx.emit(state, { type: 'effect', uid: target.uid, kind: 'habilidade', text: `  💨 ${nameOf(target)} desvia do ataque à distância!` });
    return;
  }
  const resisted = atk - dmg;
  const front = isMeleeFrontAttack(u, target);
  // v0.67.0: Contra-ataque Crescente (estilo Goten) — golpeia ANTES, ganha ataque e tenta empurrar o agressor 2 casas;
  // o agressor só completa o ataque se ainda alcançar (preso por quem está atrás ou atacando de 2+ casas)
  const crescent = !opts.counter && !opts.secondary && front && target.abilities.includes('contraCrescente') && target.hp > 0 && !isHindered(target);
  if (crescent) {
    ctx.emit(state, { type: 'counter', uid: target.uid, target: u.uid, text: `🔄 ${nameOf(target)} ativa ${ABILITIES.contraCrescente.name}!` });
    attack(state, ctx, target, u, { counter: true });
    target.atkMod = (target.atkMod ?? 0) + pw(target, 'contraCrescente');
    if (state.winner || u.hp <= 0 || !state.units.includes(u)) return;
    if (pushBack(state, ctx, u)) pushBack(state, ctx, u);
    const still = u.row === target.row && Math.abs(target.col - u.col) <= rangeOf(u);
    if (!still) return;
  }
  const hpBefore = target.hp;
  const died = applyDamage(state, ctx, target, dmg, u.damageType, { side: u.side, unit: u, ignoreShield: piercing }, resisted > 0 ? ` (${resisted} resistido)` : '');
  // v0.67.0: Ímpeto (+X a cada golpe que causa dano) e Contra-ataque Crescente (+X também a cada ataque no próprio turno)
  if (!opts.counter && !opts.secondary && u.hp > 0) {
    const gain = (dmg > 0 ? pw(u, 'impeto') : 0) + pw(u, 'contraCrescente');
    if (gain) {
      u.atkMod = (u.atkMod ?? 0) + gain;
      ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `  📈 ${nameOf(u)} ganha +${gain} de ataque.` });
    }
  }
  // v0.30.0: Vampirismo — cura parte do dano causado
  const vamp = hasTweak(u.charId, 'vampirismoTotal') ? 0 : pw(u, 'vampirismo'); // v0.64.5: o da Vharga cura ao derrotar
  if (vamp && u.hp > 0 && u.hp < u.maxHp && state.units.includes(u)) {
    const dealt = Math.min(dmg, Math.max(0, hpBefore));
    const h = dealt > 0 ? Math.min(u.maxHp - u.hp, vamp) : 0; // v0.75.0: cura X a cada golpe que causa dano
    if (h > 0) {
      u.hp += h;
      ctx.emit(state, { type: 'heal', uid: u.uid, amount: h, text: `  🧛 ${nameOf(u)} drena ${h} de vida.` });
    }
  }
  // v0.75.0: Frenesi (feitiço dos Monstros) — cura a cada golpe que acerta
  const fren = effectOf(u, 'frenesi');
  if (fren && dmg > 0 && u.hp > 0 && u.hp < u.maxHp && state.units.includes(u)) {
    const h = Math.min(fren.amount, u.maxHp - u.hp);
    u.hp += h;
    ctx.emit(state, { type: 'heal', uid: u.uid, amount: h, text: `  🩸 ${nameOf(u)} se cura em ${h} (Frenesi).` });
  }
  if (died) return;
  if (state.winner || u.hp <= 0 || !state.units.includes(u)) return;
  if (!opts.counter && target.hp > 0 && state.units.includes(target)) onHit(state, ctx, u, target, !!opts.secondary);
  if (crescent) return;
  if (state.winner || u.hp <= 0 || !state.units.includes(u) || target.hp <= 0 || !state.units.includes(target)) return;
  // gancho: Couraça de Espinhos (só golpe principal, físico corpo a corpo de frente)
  if (!opts.counter && !opts.secondary && has(target.abilities, (a) => a.thorns) && front) {
    const back = pw(target, 'espinhos');
    if (applyDamage(state, ctx, u, back, 'fisico', { side: target.side, unit: target }, ` 🌵 dos espinhos de ${nameOf(target)} em ${nameOf(u)}`)) return;
  }
  // gancho: contra-golpe
  if (!opts.counter && !opts.secondary && u.hp > 0 && has(target.abilities, (a) => a.counter) && front) {
    ctx.emit(state, { type: 'counter', uid: target.uid, target: u.uid, text: `🔁 ${nameOf(target)} ativa ${ABILITIES.contraGolpe.name}!` });
    attack(state, ctx, target, u, { mult: pw(target, 'contraGolpe'), counter: true });
    if (u.hp > 0 && state.units.includes(u)) pushBack(state, ctx, u);
    return;
  }
  // v0.17.0 gancho: Ombrada (Gorath) — empurra o alvo ao acertar corpo a corpo de frente
  if (!opts.counter && !opts.secondary && front && has(u.abilities, (a) => a.pushOnHit) && target.hp > 0 && state.units.includes(target)) pushBack(state, ctx, target);
}

/** v0.30.0: efeitos ao acertar uma unidade (o alvo continua de pé). Golpes secundários só aplicam os efeitos de dano contínuo. */
function onHit(state: BattleState, ctx: Ctx, u: Unit, t: Unit, secondary: boolean) {
  if (u.abilities.includes('veneno')) addEffect(state, ctx, t, 'veneno', pw(u, 'veneno'), 3);
  // v0.74.0: Olhar Venenoso do Oculus — veneno de 2 rodadas; um novo golpe do mesmo Oculus só renova as 2 rodadas.
  // v0.74.1: Oculus diferentes somam o veneno (2 cópias = 4 por rodada).
  if (u.abilities.includes('venenoRapido')) {
    const v = pw(u, 'venenoRapido');
    const cur = effectOf(t, 'veneno');
    const srcs = { ...(cur?.srcs ?? {}), [u.uid]: v };
    const sum = Object.values(srcs).reduce((a, b) => a + b, 0);
    addEffect(state, ctx, t, 'veneno', sum, 2);
    const e = effectOf(t, 'veneno');
    if (e) {
      e.srcs = srcs;
      e.amount = Math.max(cur && !cur.srcs ? cur.amount : 0, sum);
    }
  }
  if (u.abilities.includes('sangramento') && u.damageType === 'fisico') addEffect(state, ctx, t, 'sangramento', pw(u, 'sangramento'), 3);
  if (u.abilities.includes('queimadura')) addEffect(state, ctx, t, 'queimadura', 1, pw(u, 'queimadura'), 99); // v0.65.0: acumula sem limite
  if (secondary) return;
  if (u.abilities.includes('maldicao')) addEffect(state, ctx, t, 'maldicao', pw(u, 'maldicao'), 2);
  if (u.abilities.includes('lentidao')) addEffect(state, ctx, t, 'lento', 1, 2);
  const tu = usedOf(t);
  if (u.abilities.includes('congelar') && (tu.frozenTurn == null || tu.frozenTurn < state.turn - 1) && roll(state, pw(u, 'congelar'))) {
    tu.frozenTurn = state.turn;
    addEffect(state, ctx, t, 'congelado', 1, 1);
  }
  // v0.65.2: Atordoamento pode atordoar o mesmo alvo em seguida
  if (u.abilities.includes('atordoar') && roll(state, pw(u, 'atordoar'))) {
    tu.stunTurn = state.turn;
    addEffect(state, ctx, t, 'atordoado', 1, 1);
  }
  // Domínio Enfraquecedor: cada golpe tira 1 de ataque do alvo (até −3 por alvo)
  if (u.abilities.includes('dominio')) { // v0.65.0: sem limite por alvo
    tu.drained = (tu.drained ?? 0) + 1;
    t.atkMod = (t.atkMod ?? 0) - 1;
    ctx.emit(state, { type: 'effect', uid: t.uid, kind: 'habilidade', text: `  🌀 ${nameOf(t)} perde 1 de ataque.` });
  }
  // Copiador: no primeiro golpe, copia a 1ª habilidade do alvo
  const uu = usedOf(u);
  // v0.75.0 (reforço): copia de até 2 personagens diferentes
  if (u.abilities.includes('copiador') && (uu.copies ?? 0) < COPIADOR_MAX && !(uu.copiedFrom ?? []).includes(t.charId)) {
    uu.copies = (uu.copies ?? 0) + 1;
    (uu.copiedFrom ??= []).push(t.charId);
    const copy = t.abilities.find((a) => !u.abilities.includes(a)); // v0.64.5: copia também habilidades de Míticos
    if (copy) {
      u.abilities.push(copy);
      u.atkMod = (u.atkMod ?? 0) + 1; // v0.75.0 (reforço): +1 de ataque a cada cópia
      ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `  🪞 ${nameOf(u)} copia ${ABILITIES[copy].name} de ${nameOf(t)}!` });
    }
  }
  // Selo do Vazio: golpe físico tira todas as habilidades do alvo
  if (u.abilities.includes('anular') && u.damageType === 'fisico' && t.abilities.length) {
    t.abilities = [];
    t.physRes = 0;
    t.magRes = 0;
    ctx.emit(state, { type: 'effect', uid: t.uid, kind: 'habilidade', text: `  🚫 ${nameOf(t)} perde todas as habilidades (Selo do Vazio)!` });
  }
  // Sede Eterna / Marca da Sede: drena vida extra
  const drain = pw(u, 'sedeEterna') || pw(u, 'marcaSede');
  if (drain) {
    const real = Math.min(drain, t.hp);
    applyDamage(state, ctx, t, drain, 'magico', { side: u.side, unit: u }, ' 🧛 (sede)');
    if (u.hp > 0 && u.hp < u.maxHp && real > 0) {
      const h = Math.min(real, u.maxHp - u.hp);
      u.hp += h;
      ctx.emit(state, { type: 'heal', uid: u.uid, amount: h, text: `  🧛 ${nameOf(u)} se cura em ${h}.` });
    }
  }
  // Execução: derrota na hora quem ficar com 25% da vida ou menos
  // v0.65.2: Execução da Vharga — derrota quem ficar com 13 de vida ou menos
  const exec = t.hp <= pw(u, 'execucao'); // v0.75.0: derrota quem ficar com X de vida ou menos
  if (u.abilities.includes('execucao') && t.hp > 0 && state.units.includes(t) && exec) {
    ctx.emit(state, { type: 'effect', uid: t.uid, kind: 'habilidade', text: `  ☠️ ${nameOf(u)} executa ${nameOf(t)}!` });
    t.hp = 0;
    checkDeath(state, ctx, t, u);
  }
}

/**
 * v0.79.0: Contágio — com alguém do outro lado que tenha a habilidade em campo, a maldição de quem cai passa para o
 * inimigo mais próximo dele; com a variação da Pira, as queimaduras passam para todos os vizinhos (até 3 em cada).
 */
function spreadContagion(state: BattleState, ctx: Ctx, victim: Unit) {
  const holders = state.units.filter((a) => a.hp > 0 && a.side !== victim.side && a.abilities.includes('contagio'));
  if (!holders.length) return;
  const curse = victim.effects?.find((e) => e.kind === 'maldicao' && e.turns > 0);
  const near = (a: Unit) => Math.max(Math.abs(a.row - victim.row), Math.abs(a.col - victim.col));
  const mates = state.units.filter((a) => a !== victim && a.hp > 0 && a.side === victim.side);
  if (curse) {
    const next = mates.sort((a, b) => near(a) - near(b))[0];
    if (next) {
      ctx.emit(state, { type: 'effect', uid: next.uid, kind: 'habilidade', text: `🦠 A maldição de ${nameOf(victim)} passa para ${nameOf(next)}.` });
      addEffect(state, ctx, next, 'maldicao', curse.amount, curse.turns);
    }
  }
  const burn = victim.effects?.find((e) => e.kind === 'queimadura' && e.turns > 0);
  if (burn && holders.some((h) => hasTweak(h.charId, 'contagioFogo'))) {
    for (const n of mates.filter((a) => near(a) <= 1)) addEffect(state, ctx, n, 'queimadura', burn.amount, burn.turns, 3);
  }
}

function kill(state: BattleState, ctx: Ctx, victim: Unit, killer?: Unit) {
  victim.hp = 0;
  state.units = state.units.filter((x) => x !== victim);
  if (victim.slot != null) defeatCopy(state.decks[victim.side], victim.slot, victim.copy);
  // v0.28.0: personagem derrotado conta para o outro lado (a Cria Sombria não conta)
  const st = state.stats?.[enemyOf(victim.side)];
  if (st && !victim.isMinion) st.kills++;
  ctx.emit(state, { type: 'death', uid: victim.uid, text: `✖ ${nameOf(victim)} foi derrotado.` });
  spreadContagion(state, ctx, victim);
  // v0.30.0: Ressurreição guarda as cartas derrotadas; Fúria e Vingança somam ataque; Explosão ao morrer
  if (!victim.isMinion && victim.card && !(killer && killer.abilities.includes('golpeFinal'))) ((state.fallen ??= { player: [], enemy: [] })[victim.side] ??= []).push({ ...victim.card });
  // v0.64.5: Vampirismo da Vharga — ao derrotar um inimigo, cura toda a vida
  if (killer && killer.hp > 0 && killer.side !== victim.side && killer.abilities.includes('vampirismo') && hasTweak(killer.charId, 'vampirismoTotal') && killer.hp < killer.maxHp) {
    const h = killer.maxHp - killer.hp;
    killer.hp = killer.maxHp;
    ctx.emit(state, { type: 'heal', uid: killer.uid, amount: h, text: `  🧛 ${nameOf(killer)} devora ${nameOf(victim)} e recupera toda a vida.` });
  }
  for (const a of state.units) {
    if (a.hp <= 0) continue;
    const au = a.side !== victim.side && !victim.isMinion && a.abilities.includes('furia') ? usedOf(a) : null;
    if (au) { // v0.65.0: Fúria sem limite para todos
      au.furia = (au.furia ?? 0) + 1;
      a.atkMod = (a.atkMod ?? 0) + 1;
      ctx.emit(state, { type: 'effect', uid: a.uid, kind: 'habilidade', text: `  📈 Fúria: ${nameOf(a)} ganha +1 de ataque.` });
    }
    const av = a.side === victim.side && !victim.isMinion && a.abilities.includes('vinganca') ? usedOf(a) : null;
    if (av && (av.vinganca ?? 0) < pw(a, 'vinganca')) { // v0.75.0: Vingança com limite pela raridade (Mítico sem limite)
      av.vinganca = (av.vinganca ?? 0) + 1;
      a.atkMod = (a.atkMod ?? 0) + 1;
      ctx.emit(state, { type: 'effect', uid: a.uid, kind: 'habilidade', text: `  🕯️ Vingança: ${nameOf(a)} ganha +1 de ataque.` });
    }
  }
  // v0.67.5: Vorax (referência do "Cell") explode com dano maior (v0.75.0: 5; v0.78.0: volta a 8, pedido do jogador)
  // v0.78.0: a explosão do Vorax (mago) causa dano mágico; as outras continuam físicas
  const cell = !!pw(victim, 'explosao') && hasTweak(victim.charId, 'explosaoCell');
  const boom = cell ? 8 : pw(victim, 'explosao');
  if (boom) {
    ctx.emit(state, { type: 'effect', uid: victim.uid, kind: 'habilidade', text: `💥 ${nameOf(victim)} explode!` });
    for (const e of state.units.filter((e) => e.side !== victim.side && e.hp > 0 && Math.abs(e.row - victim.row) <= 1 && Math.abs(e.col - victim.col) <= 1)) {
      if (state.winner) break;
      applyDamage(state, ctx, e, boom, cell ? 'magico' : 'fisico', { side: victim.side }, ' 💥');
    }
  }
  const spawner = state.units.find((a) => a.hp > 0 && a.side !== victim.side && has(a.abilities, (x) => x.onKillSummon));
  // v0.75.0: uma cria derrotada não vira outra cria (evita ciclo sem fim com o Olhar Medonho)
  if (spawner && !victim.isMinion && inBoard(state, victim.row, victim.col) && !unitAt(state, victim.row, victim.col)) {
    const summon = has(spawner.abilities, (x) => x.onKillSummon)!.onKillSummon!;
    const m = placeUnit(state, { charId: summon, stars: spawner.stars, plus: spawner.plus }, spawner.side, victim.row, victim.col, { minion: true, atk: criaAtk(spawner.stars), hp: pw(spawner, 'prole') || 1 });
    ctx.emit(state, { type: 'spawn', uid: m.uid, text: `🥚 ${nameOf(victim)} vira uma ${getChar(summon).name} de ${nameOf(spawner)}!` });
  }
  refreshAuraHp(state);
  refreshPraga(state, ctx);
  if (!killer) return;
  // Sede Eterna: passa a Marca da Sede ao aliado mais próximo
  if (killer.side !== victim.side && killer.abilities.includes('sedeEterna') && killer.hp > 0) {
    const ally = state.units
      .filter((a) => a !== killer && a.side === killer.side && a.hp > 0 && !a.abilities.includes('sedeEterna') && !a.abilities.includes('marcaSede'))
      .sort((a, b) => Math.abs(a.col - killer.col) + Math.abs(a.row - killer.row) - (Math.abs(b.col - killer.col) + Math.abs(b.row - killer.row)) || a.uid - b.uid)[0];
    if (ally) {
      ally.abilities.push('marcaSede');
      ctx.emit(state, { type: 'effect', uid: ally.uid, kind: 'habilidade', text: `  🩸 ${nameOf(ally)} recebe a Marca da Sede!` });
    }
  }
  // v0.15.0: sem "passo da vitória" — quem derrota fica onde está.
  const oldPos: [number, number] = [killer.row, killer.col];
  // v0.67.0: Prole Sombria no estilo "Cell" — QUALQUER inimigo derrotado (por qualquer aliado) vira cria na casa dele, sem limite
  void oldPos;

}

/** Ataque da Cria Sombria: 2 com o Vorax Lendário (ou menos), 3 com o Vorax Mítico (o "+" não muda a Cria). */
export function criaAtk(stars: number): number {
  return stars >= 6 ? 3 : 2;
}

// ---------- movimento (v0.28.1: em battleMove.ts) ----------

/** Bênção do Lótus (v0.15.1): cura só os 2 aliados vizinhos mais feridos (mais vida perdida; empate: menos vida, depois quem entrou antes). */
export const LOTUS_TARGETS = 2;
function healNeighbors(state: BattleState, ctx: Ctx, u: Unit) {
  const amount = pw(u, 'lotus');
  if (!amount) return;
  const hurt = state.units
    .filter((a) => a !== u && a.side === u.side && a.hp > 0 && a.hp < a.maxHp && Math.abs(a.row - u.row) <= 1 && Math.abs(a.col - u.col) <= 1)
    .sort((a, b) => b.maxHp - b.hp - (a.maxHp - a.hp) || a.hp - b.hp || a.uid - b.uid)
    .slice(0, LOTUS_TARGETS);
  for (const a of hurt) {
    const h = Math.min(amount, a.maxHp - a.hp);
    a.hp += h;
    ctx.emit(state, { type: 'heal', uid: a.uid, amount: h, text: `✚ ${nameOf(u)} cura ${nameOf(a)} em ${h}.` });
  }
}

/** Sopro Restaurador: cura o aliado mais ferido da própria fileira. */
function healRow(state: BattleState, ctx: Ctx, u: Unit) {
  const amount = pw(u, 'sopro');
  if (!amount) return;
  const hurt = state.units
    .filter((a) => a !== u && a.side === u.side && a.hp > 0 && a.row === u.row && a.hp < a.maxHp)
    .sort((a, b) => b.maxHp - b.hp - (a.maxHp - a.hp) || a.hp - b.hp)[0];
  const over = u.abilities.includes('curaTransbordante') ? pw(u, 'curaTransbordante') : 0;
  if (!hurt) {
    // v0.79.0: Cura Transbordante — sem ninguém ferido, 1 de escudo no aliado mais à frente da fileira
    if (over) {
      const front = state.units.filter((a) => a !== u && a.side === u.side && a.hp > 0 && a.row === u.row).sort((a, b) => (b.col - a.col) * dir(u.side))[0];
      if (front) overflowShield(state, ctx, front, 1, over);
    }
    return;
  }
  const h = Math.min(amount, hurt.maxHp - hurt.hp);
  hurt.hp += h;
  ctx.emit(state, { type: 'heal', uid: hurt.uid, amount: h, text: `🍃 ${nameOf(u)} cura ${nameOf(hurt)} em ${h}.` });
  // v0.79.0: Cura Transbordante — a cura que sobra vira escudo (até o teto)
  if (over && amount > h) overflowShield(state, ctx, hurt, amount - h, over);
}

/** v0.79.0: escudo da Cura Transbordante — soma no escudo do aliado sem passar de `cap`. */
function overflowShield(state: BattleState, ctx: Ctx, a: Unit, amount: number, cap: number) {
  const cur = effectOf(a, 'escudo')?.amount ?? 0;
  const add = Math.min(amount, Math.max(0, cap - cur));
  if (add > 0) addEffect(state, ctx, a, 'escudo', add, 99);
}

/** v0.79.0: Pouso Pesado — ao cair de um Salto, X de dano físico em cada inimigo ao redor (a resistência reduz). */
function heavyLanding(state: BattleState, ctx: Ctx, u: Unit) {
  const v = u.abilities.includes('pousoPesado') ? pw(u, 'pousoPesado') : 0;
  if (!v) return;
  const near = state.units.filter((e) => e.side !== u.side && e.hp > 0 && Math.abs(e.row - u.row) <= 1 && Math.abs(e.col - u.col) <= 1);
  if (!near.length) return;
  ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `💥 ${nameOf(u)} cai pesado no meio dos inimigos!` });
  for (const e of near) if (e.hp > 0) applyDamage(state, ctx, e, computeDamage(v, 'fisico', e), 'fisico', { side: u.side, unit: u }, ' 💥');
}

/** Golpe completo de uma unidade: alvo principal + efeitos de habilidade. */
function strike(state: BattleState, ctx: Ctx, u: Unit, t: Unit | 'hero', bonus = 0) {
  if (t === 'hero') {
    attack(state, ctx, u, 'hero', { bonus });
    return;
  }
  const d = dir(u.side);
  const tRow = t.row;
  const tCol = t.col;
  attack(state, ctx, u, t, { bonus });
  if (state.winner || u.hp <= 0) return;
  // v0.64.7: Corte Diagonal Lendário+ (corte duplo) — também acerta o próximo inimigo da ordem (v0.75.3: atrás,
  // diagonal de trás, lado, frente, diagonal da frente)
  const cleave = pw(u, 'diagFrente');
  if (cleave) {
    const dc = diagCells(u);
    const cells: [number, number][] = [...dc.filter(([, df]) => df <= 0), [0, 1], ...dc.filter(([, df]) => df > 0)];
    const next = cells
      .map(([dr, df]) => state.units.find((e) => e.side !== u.side && e.hp > 0 && !(e.row === tRow && e.col === tCol) && e.row - u.row === dr && (e.col - u.col) * d === df))
      .find(Boolean);
    if (next) {
      attack(state, ctx, u, next, { secondary: true, label: 'corta também' }); // v0.75.1: com o ataque inteiro
      if (state.winner || u.hp <= 0) return;
    }
  }
  // Feixe Perfurante: atinge os que estão atrás do alvo, na mesma fileira e no alcance
  if (u.abilities.includes('perfurante')) {
    const fixed = pw(u, 'perfurante'); // v0.75.0: X de dano em cada um atrás
    const r = rangeOf(u);
    const behind = state.units.filter((e) => e.side !== u.side && e.hp > 0 && e.row === tRow && (e.col - tCol) * d > 0 && (e.col - u.col) * d <= r);
    for (const e of behind) {
      attack(state, ctx, u, e, { fixed, secondary: true, label: 'atravessa e atinge' });
      if (state.winner || u.hp <= 0) return;
    }
  }
  // v0.75.0: Golpe Amplo (ao lado), Golpe Atravessado (atrás) e Onda de Choque (os dois)
  const side = pw(u, 'golpeAmplo') || pw(u, 'ondaChoque');
  const back = pw(u, 'golpeAtravessado') || pw(u, 'ondaChoque');
  const extra: [Unit | undefined, number, string][] = [
    [side ? state.units.find((e) => e.side !== u.side && e.hp > 0 && e.col === tCol && e.row !== tRow) : undefined, side, 'acerta também ao lado'],
    [back ? state.units.find((e) => e.side !== u.side && e.hp > 0 && e.row === tRow && e.col === tCol + d) : undefined, back, 'acerta também atrás'],
  ];
  for (const [e, fixed, label] of extra) {
    if (!e || !state.units.includes(e) || e.hp <= 0) continue;
    attack(state, ctx, u, e, { fixed, secondary: true, label });
    if (state.winner || u.hp <= 0) return;
  }
  // Explosão de Brasas (v0.75.0): põe fogo no inimigo da mesma coluna na outra fileira (X queimaduras, 2 turnos)
  const embers = pw(u, 'brasa');
  if (embers) {
    for (const e of state.units.filter((e) => e.side !== u.side && e.hp > 0 && e.col === tCol && e.row !== tRow)) {
      ctx.emit(state, { type: 'effect', uid: e.uid, kind: 'habilidade', text: `  🔥 As brasas de ${nameOf(u)} atingem ${nameOf(e)}.` });
      for (let i = 0; i < embers; i++) addEffect(state, ctx, e, 'queimadura', 1, 2, 99);
    }
  }
  // Flecha Dupla
  const second = pw(u, 'flechaDupla');
  if (second && t.hp > 0 && state.units.includes(t)) attack(state, ctx, u, t, { fixed: second, secondary: true, label: 'dispara a 2ª flecha em' });
  if (state.winner || u.hp <= 0) return;
  // v0.30.0: Raio em Cadeia — salta para até 2 inimigos vizinhos (60% e 30%)
  if (u.abilities.includes('raioCadeia')) {
    const hit = new Set<number>([t.uid]);
    let at: [number, number] = [tRow, tCol];
    const v = pw(u, 'raioCadeia');
    for (const fixed of [v, v - 1]) { // v0.75.0: X e X − 1 de dano
      const next = state.units
        .filter((e) => e.side !== u.side && e.hp > 0 && !hit.has(e.uid) && Math.abs(e.row - at[0]) <= 1 && Math.abs(e.col - at[1]) <= 1)
        .sort((a, b) => Math.abs(a.col - at[1]) - Math.abs(b.col - at[1]) || a.uid - b.uid)[0];
      if (!next) break;
      hit.add(next.uid);
      at = [next.row, next.col];
      attack(state, ctx, u, next, { fixed, secondary: true, label: '⚡ o raio salta para' });
      if (state.winner || u.hp <= 0) return;
    }
  }
}

/** v0.30.0: casa livre mais próxima de (row, col) — mesma coluna/fileira primeiro, depois as vizinhas. */
function nearestFree(state: BattleState, row: number, col: number, maxDist = state.cols): [number, number] | null {
  for (let d = 0; d <= maxDist; d++)
    for (const c of d ? [col - d, col + d] : [col])
      for (const r of [row, 1 - row])
        if (r >= 0 && r < state.rows && inBoard(state, r, c) && !unitAt(state, r, c)) return [r, c];
  return null;
}

/** v0.30.0: Purificar — tira um efeito ruim do aliado vizinho (ou dele mesmo) mais afetado. */
function purify(state: BattleState, ctx: Ctx, u: Unit) {
  const bad = (a: Unit) => (a.effects ?? []).filter((e) => e.turns > 0 && BAD_EFFECTS.includes(e.kind)).length;
  const who = state.units
    // v0.65.0: no Mítico purifica qualquer aliado (antes, só os vizinhos)
    .filter((a) => a.side === u.side && a.hp > 0 && (u.stars >= 6 || (Math.abs(a.row - u.row) <= 1 && Math.abs(a.col - u.col) <= 1)) && bad(a))
    .sort((a, b) => bad(b) - bad(a) || a.uid - b.uid)[0];
  if (!who) return;
  const e = BAD_EFFECTS.map((k) => effectOf(who, k)).find(Boolean)!;
  e.turns = 0;
  dropExpired(who);
  ctx.emit(state, { type: 'effect', uid: who.uid, kind: 'habilidade', text: `🌿 ${nameOf(u)} purifica ${nameOf(who)} (${EFFECT_NAME[e.kind]} some).` });
}

/** v0.30.0: Ressurreição — traz o último aliado derrotado com 50% da vida (rodada 3 em diante, 1 vez a cada 10 rodadas). */
function resurrect(state: BattleState, ctx: Ctx, u: Unit) {
  const uu = usedOf(u);
  if (state.turn < 3 || (uu.resTurn != null && state.turn - uu.resTurn < 10)) return;
  const list = state.fallen?.[u.side];
  if (!list?.length) return;
  const spot = nearestFree(state, u.row, u.col);
  if (!spot) return;
  const card = list.pop()!;
  uu.resTurn = state.turn;
  const r = placeUnit(state, card, u.side, spot[0], spot[1]);
  r.hp = Math.max(1, Math.min(r.maxHp, pw(u, 'ressurreicao'))); // v0.75.0: volta com X de vida
  ctx.emit(state, { type: 'spawn', uid: r.uid, text: `✨ ${nameOf(u)} ressuscita ${nameOf(r)} com ${r.hp} de vida!` });
  refreshPraga(state, ctx);
}

/** v0.30.0: Teleporte — 1 vez por partida, pula para logo atrás do inimigo mais avançado da fileira e o ataca pelas costas. */
function teleport(state: BattleState, ctx: Ctx, u: Unit): boolean {
  const uu = usedOf(u);
  if (uu.teleport) return false;
  const d = dir(u.side);
  const foe = state.units
    .filter((e) => e.side !== u.side && e.hp > 0 && e.row === u.row && (e.col - u.col) * d >= 1)
    .sort((a, b) => (a.col - b.col) * d)[0];
  if (!foe) return false;
  const land = foe.col + d;
  if (!inBoard(state, u.row, land) || unitAt(state, u.row, land)) return false;
  uu.teleport = true;
  const from: [number, number] = [u.row, u.col];
  u.col = land;
  ctx.emit(state, { type: 'move', uid: u.uid, from, to: [u.row, land], jumped: true, through: [], text: `🌀 ${nameOf(u)} se teleporta para trás de ${nameOf(foe)}!` });
  attack(state, ctx, u, foe, { bonus: pw(u, 'teleporte'), label: 'ataca pelas costas' });
  return true;
}

/**
 * Salto Vendaval (v0.15.4): o alvo é o inimigo logo à frente (corpo a corpo) e existe casa de pouso livre
 * (3ª, senão 2ª) → o Riku salta por cima dele em vez de atacá-lo e ataca com investida quem estiver à frente ao cair.
 */
export function canLeapOver(state: BattleState, u: Unit, t: Unit | 'hero'): boolean {
  if (t === 'hero' || !has(u.abilities, (a) => a.jump)) return false;
  if (t.row !== u.row || t.col !== u.col + dir(u.side)) return false;
  return leapLanding(state, u) != null;
}

/** Ação automática: (cura) → ataca se houver alvo; senão anda e tenta atacar. */
export function act(state: BattleState, ctx: Ctx, u: Unit) {
  if (u.hp <= 0 || state.winner) return;
  if (isStunned(u)) {
    ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'atordoado', text: `💫 ${nameOf(u)} está atordoado e perde a ação.` });
    return;
  }
  healNeighbors(state, ctx, u);
  healRow(state, ctx, u);
  // v0.30.0: habilidades no início da ação
  if (u.abilities.includes('purificar')) purify(state, ctx, u);
  if (u.abilities.includes('ressurreicao')) resurrect(state, ctx, u);
  // v0.67.0: Onda Curativa (aliado mais ferido do campo) e Pressão no Comandante
  if (u.abilities.includes('ondaCurativa')) waveHeal(state, ctx, u);
  pillarActions(state, ctx, u);
  if (state.winner || u.hp <= 0 || !state.units.includes(u)) return;
  const press = pw(u, 'pressao');
  if (press) hitHero(state, ctx, enemyOf(u.side), press, `🎯 Pressão de ${nameOf(u)} no Comandante ${u.side === 'player' ? 'inimigo' : 'aliado'}`);
  if (state.winner || u.hp <= 0) return;
  if (u.abilities.includes('teleporte') && teleport(state, ctx, u)) return;
  // v0.30.0: congelado não ataca (ainda anda); lento anda 1 casa e perde o ataque no 1º turno lento
  const frozen = !!effectOf(u, 'congelado');
  const slow = effectOf(u, 'lento');
  const noAttack = frozen || !!slow?.amount;
  // v0.30.0: Investida — na primeira ação, anda 2 casas a mais e o primeiro golpe tem +1
  const uu = usedOf(u);
  const charge = u.abilities.includes('investida') && !uu.charged;
  uu.charged = true;
  const bonus0 = charge ? pw(u, 'investida') : 0;
  // v0.67.0: Arrancada — na primeira ação, anda X casas a mais
  const dash = u.abilities.includes('arrancada') && !uu.dashed ? pw(u, 'arrancada') : 0;
  uu.dashed = true;
  const extra = (charge ? 2 : 0) + dash;
  const moveOpts = { maxMove: slow ? 1 : extra ? u.move + extra : undefined };
  const startCol = u.col;
  const bleedOnMove = () => {
    const b = effectOf(u, 'sangramento');
    if (b && u.col !== startCol && u.hp > 0) applyDamage(state, ctx, u, 1, 'fisico', { side: enemyOf(u.side), dot: true }, ' 🩸 (ferida abre ao andar)');
  };
  if (noAttack) {
    ctx.emit(state, { type: 'effect', uid: u.uid, kind: frozen ? 'congelado' : 'lento', text: frozen ? `❄️ ${nameOf(u)} está congelado e não ataca.` : `🐌 ${nameOf(u)} está lento e não ataca neste turno.` });
    if (!findTarget(state, u)) moveUnit(state, ctx, u, moveOpts);
    bleedOnMove();
    return;
  }
  let t = findTarget(state, u);
  if (t && canLeapOver(state, u, t)) {
    // Salto Vendaval (v0.15.2/v0.15.4): salta por cima do inimigo da frente e ataca com investida ao cair
    const jumped = moveUnit(state, ctx, u, { leapFront: true });
    if (jumped) heavyLanding(state, ctx, u);
    if (u.hp <= 0 || state.winner || !state.units.includes(u)) return;
    t = findTarget(state, u);
    if (t) strikeTurn(state, ctx, u, t, (jumped ? pw(u, 'salto') : 0) + bonus0);
    return;
  }
  if (t) {
    strikeTurn(state, ctx, u, t, bonus0);
    return;
  }
  const jumped = moveUnit(state, ctx, u, moveOpts);
  bleedOnMove();
  if (jumped && u.hp > 0) heavyLanding(state, ctx, u);
  if (u.hp <= 0 || state.winner || !state.units.includes(u)) return;
  t = findTarget(state, u);
  if (t) strikeTurn(state, ctx, u, t, (jumped ? pw(u, 'salto') : 0) + bonus0);
}

/**
 * v0.75.0: pilares — Dobra Espacial (Zarek) e Tempestade Arcana (Aethra), a cada 3 rodadas a partir da 1ª ação.
 */
function pillarActions(state: BattleState, ctx: Ctx, u: Unit) {
  const uu = usedOf(u);
  if (u.abilities.includes('tempestadeArcana') && (uu.stormTurn == null || state.turn - uu.stormTurn >= 3)) {
    uu.stormTurn = state.turn;
    const v = pw(u, 'tempestadeArcana');
    ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `🌩️ ${nameOf(u)} invoca a Tempestade Arcana!` });
    for (const e of state.units.filter((e) => e.side !== u.side && e.hp > 0)) {
      if (state.winner) return;
      if (state.units.includes(e) && e.hp > 0) applyDamage(state, ctx, e, computeDamage(v, 'magico', e), 'magico', { side: u.side, unit: u }, ' 🌩️');
    }
  }
  if (u.abilities.includes('dobraEspacial') && (uu.foldTurn == null || state.turn - uu.foldTurn >= FOLD_EVERY)) {
    // v0.75.5 (pedido do jogador): traz o inimigo de maior ataque que está FORA do alcance para dentro dele, na fileira
    // do Zarek, o mais longe possível (4ª casa à frente, depois 3ª, 2ª e só por último a 1ª): ele ataca de longe e tem
    // pouca vida, então não convém deixar o inimigo colado. O Zarek fica onde está.
    const d = dir(u.side);
    const r = rangeOf(u);
    const fwd = (e: Unit) => (e.col - u.col) * d;
    const inReach = (e: Unit) => e.row === u.row && fwd(e) >= 1 && fwd(e) <= r;
    let col: number | null = null;
    for (let k = r; k >= 1; k--) {
      const c = u.col + k * d;
      if (inBoard(state, u.row, c) && !unitAt(state, u.row, c)) {
        col = c;
        break;
      }
    }
    const foe =
      col == null
        ? undefined
        : state.units
            .filter((e) => e.side !== u.side && e.hp > 0 && !e.isMinion && !inReach(e) && !has(e.abilities, (a) => a.unpushable))
            .sort((a, b) => effectiveAtk(state, b) - effectiveAtk(state, a) || fwd(a) - fwd(b) || a.uid - b.uid)[0];
    if (foe && col != null) {
      uu.foldTurn = state.turn;
      const from: [number, number] = [foe.row, foe.col];
      foe.row = u.row;
      foe.col = col;
      ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `🌌 ${nameOf(u)} dobra o espaço!` });
      ctx.emit(state, { type: 'move', uid: foe.uid, from, to: [u.row, col], jumped: true, through: [], text: `  ${nameOf(foe)} é trazido para o alcance de ${nameOf(u)}.` });
    }
  }
}

/** v0.75.0: Rede de Reparos (Aegis-Ω) — no início do turno do lado, os Androides aliados recuperam X de vida. */
function repairNet(state: BattleState, ctx: Ctx, side: Side) {
  const nets = state.units.filter((a) => a.side === side && a.hp > 0 && a.abilities.includes('redeReparos'));
  if (!nets.length) return;
  const v = Math.max(...nets.map((a) => pw(a, 'redeReparos')));
  for (const a of state.units.filter((a) => a.side === side && a.hp > 0 && a.hp < a.maxHp && !a.isMinion && getChar(a.charId).race === 'androide')) {
    const h = Math.min(v, a.maxHp - a.hp);
    a.hp += h;
    ctx.emit(state, { type: 'heal', uid: a.uid, amount: h, text: `🛠️ Rede de Reparos: ${nameOf(a)} recupera ${h}.` });
  }
}

/** v0.67.0: golpe do turno + Golpe Duplo (ataca de novo) + Bate e Recua (recua depois de atacar). */
function strikeTurn(state: BattleState, ctx: Ctx, u: Unit, t: Unit | 'hero', bonus: number) {
  strike(state, ctx, u, t, bonus);
  if (u.abilities.includes('golpeDuplo') && u.hp > 0 && !state.winner && state.units.includes(u)) {
    const t2 = findTarget(state, u);
    if (t2) {
      ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `  ✌️ ${nameOf(u)} ataca de novo (Golpe Duplo)!` });
      strike(state, ctx, u, t2, 0);
    }
  }
  const back = pw(u, 'bateRecua');
  if (back && u.hp > 0 && !state.winner && state.units.includes(u)) {
    let moved = false;
    for (let i = 0; i < back; i++) moved = stepBack(state, u) || moved;
    if (moved) ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `  ↩️ ${nameOf(u)} recua depois do golpe.` });
  }
}

/** Recuo voluntário (Bate e Recua): anda 1 casa para trás se estiver livre (vale mesmo para quem não pode ser empurrado). */
function stepBack(state: BattleState, u: Unit): boolean {
  const c = u.col - dir(u.side);
  if (!inBoard(state, u.row, c) || unitAt(state, u.row, c)) return false;
  u.col = c;
  return true;
}

/** v0.67.0: Onda Curativa — cura o aliado mais ferido do campo inteiro. */
function waveHeal(state: BattleState, ctx: Ctx, u: Unit) {
  const t = state.units.filter((a) => a.side === u.side && a.hp > 0 && a.hp < a.maxHp).sort((a, b) => b.maxHp - b.hp - (a.maxHp - a.hp) || a.uid - b.uid)[0];
  if (!t) return;
  const h = Math.min(pw(u, 'ondaCurativa'), t.maxHp - t.hp);
  t.hp += h;
  ctx.emit(state, { type: 'heal', uid: t.uid, amount: h, text: `🌊 Onda Curativa de ${nameOf(u)}: ${nameOf(t)} recupera ${h}.` });
}

/**
 * Ordem de ação do lado: primeiro os Vigias (v0.17.0), do mais recuado para o mais avançado;
 * depois os demais, do mais avançado para o mais recuado. Desempate: fileira de cima primeiro.
 */
export function actionOrder(state: BattleState, side: Side): Unit[] {
  const mine = state.units.filter((u) => u.side === side && u.hp > 0);
  const alert = (u: Unit) => !!has(u.abilities, (a) => a.alert);
  const watch = mine.filter(alert).sort((a, b) => (a.col - b.col) * dir(side) || a.row - b.row);
  const rest = mine.filter((u) => !alert(u)).sort((a, b) => (b.col - a.col) * dir(side) || a.row - b.row);
  return [...watch, ...rest];
}

export function resolveSide(state: BattleState, ctx: Ctx, side: Side) {
  repairNet(state, ctx, side);
  tickDots(state, ctx, side);
  if (state.winner) return;
  const order = actionOrder(state, side).map((u) => u.uid);
  for (const uid of order) {
    if (state.winner) return;
    const u = state.units.find((x) => x.uid === uid);
    if (u) act(state, ctx, u);
  }
  tickEnd(state, ctx, side);
}

export function deploy(state: BattleState, side: Side, handIndex: number, row: number, col: number, ctx = new Ctx()): { ok: boolean; reason?: string; events: RecordedEvent[] } {
  if (state.winner) return { ok: false, reason: 'Batalha encerrada', events: [] };
  if (state.active !== side) return { ok: false, reason: 'Não é sua vez', events: [] };
  const card = state.decks[side].hand[handIndex];
  if (!card) return { ok: false, reason: 'Carta inválida', events: [] };
  if (isSpell(card.charId)) return { ok: false, reason: 'Feitiço: toque num alvo destacado', events: [] };
  const def = getChar(card.charId);
  const w = waitOf(card);
  if (w > 0) return { ok: false, reason: `Carta ainda não está pronta (falta${w > 1 ? 'm' : ''} ${w} rodada${w > 1 ? 's' : ''})`, events: [] };
  if (!isDeployCell(state, side, row, col)) return { ok: false, reason: 'Fora da zona de invocação', events: [] };
  if (unitAt(state, row, col)) return { ok: false, reason: 'Casa ocupada', events: [] };
  playFromHand(state.decks[side], handIndex);
  if (state.stats) state.stats[side].cards++;
  const u = placeUnit(state, { charId: card.charId, stars: card.stars, plus: stepOf(card) }, side, row, col);
  u.slot = card.slot;
  if (card.copy != null) u.copy = card.copy;
  ctx.emit(state, { type: 'deploy', uid: u.uid, text: `${side === 'player' ? 'Você invoca' : 'Inimigo invoca'} ${def.name} (${tierLabel(card.stars, stepOf(card))}).` });
  const aura = has(u.abilities, (a) => a.enemyAtkAura);
  if (aura) ctx.emit(state, { type: 'aura', uid: u.uid, text: `🌀 ${def.name} drena o ataque de todos os inimigos!` });
  if (has(u.abilities, (a) => a.necro)) bringBack(state, ctx, side, u.uid, def.name);
  onEnter(state, ctx, u);
  refreshPraga(state, ctx);
  return { ok: true, events: ctx.events };
}

/** v0.30.0: habilidades ao entrar em campo — Escudo de Entrada e Clone. */
export function onEnter(state: BattleState, ctx: Ctx, u: Unit) {
  // v0.79.0: Atraso — a carta de personagem da mão inimiga com menos espera espera X a mais
  const late = u.abilities.includes('atraso') ? pw(u, 'atraso') : 0;
  if (late) {
    const foeHand = (state.decks[enemyOf(u.side)]?.hand ?? []).filter((h) => !isSpell(h.charId));
    const soon = foeHand.sort((a, b) => waitOf(a) - waitOf(b))[0];
    if (soon) {
      soon.wait = waitOf(soon) + late;
      ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `⏳ ${nameOf(u)} atrasa ${getChar(soon.charId).name}: +${late} de espera.` });
    }
  }
  // v0.67.0: Preparação — a carta da mão com mais espera perde X rodadas
  const prep = pw(u, 'preparacao');
  if (prep) {
    const hand = state.decks[u.side]?.hand ?? [];
    const slow = hand.filter((h) => waitOf(h) > 0).sort((a, b) => waitOf(b) - waitOf(a))[0];
    if (slow) {
      slow.wait = Math.max(0, waitOf(slow) - prep);
      ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `⏩ ${nameOf(u)} prepara ${isSpell(slow.charId) ? getSpell(slow.charId).name : getChar(slow.charId).name}: −${prep} de espera.` });
    }
  }
  // v0.75.0: habilidades de raça "−espera" — as cartas da raça na mão perdem X rodadas
  for (const id of u.abilities) {
    const race = RACE_PREP[id];
    if (!race) continue;
    const v = pw(u, id);
    const hand = (state.decks[u.side]?.hand ?? []).filter((h) => !isSpell(h.charId) && getChar(h.charId).race === race && waitOf(h) > 0);
    for (const h of hand) h.wait = Math.max(0, waitOf(h) - v);
    if (hand.length) ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `⏩ ${nameOf(u)} (${ABILITIES[id].name}): ${hand.length} carta${hand.length > 1 ? 's' : ''} da raça na mão −${v} de espera.` });
  }
  const sh = pw(u, 'escudoInicial');
  if (sh) addEffect(state, ctx, u, 'escudo', sh, 99);
  // v0.77.2: Escudo Protetor (suportes) — o escudo vai para os aliados vizinhos, não para ele
  const gsh = pw(u, 'escudoGrupo');
  if (gsh) {
    const near = state.units.filter((a) => a !== u && a.side === u.side && a.hp > 0 && Math.abs(a.row - u.row) <= 1 && Math.abs(a.col - u.col) <= 1);
    if (near.length) ctx.emit(state, { type: 'effect', uid: u.uid, kind: 'habilidade', text: `🛡️ ${nameOf(u)} protege ${near.length} aliado${near.length > 1 ? 's' : ''} com escudo de ${gsh}.` });
    for (const a of near) addEffect(state, ctx, a, 'escudo', gsh, 99);
  }
  if (u.abilities.includes('clone')) {
    const spot = [
      [u.row, u.col + dir(u.side)],
      [u.row, u.col - dir(u.side)],
      [1 - u.row, u.col],
      [1 - u.row, u.col + dir(u.side)],
      [1 - u.row, u.col - dir(u.side)],
    ].find(([r, c]) => inBoard(state, r, c) && !unitAt(state, r, c));
    if (spot) {
      const c = placeUnit(state, { charId: u.charId, stars: u.stars, plus: u.plus }, u.side, spot[0], spot[1], { minion: true, atk: Math.max(1, Math.ceil(u.atk / 2)), hp: Math.max(1, Math.ceil(u.maxHp / 2)) });
      c.abilities = [];
      c.physRes = 0;
      c.magRes = 0;
      ctx.emit(state, { type: 'spawn', uid: c.uid, text: `👥 ${nameOf(u)} cria um clone!` });
    }
  }
}

export function bringBack(state: BattleState, ctx: Ctx, side: Side, uid: number, who: string) {
  const r = returnFromNecropolis(state.decks[side]);
  ctx.emit(state, {
    type: 'effect',
    uid,
    kind: 'necropolis',
    text: r ? `⚰️ ${who} traz ${getChar(r.card.charId).name} de volta da Necropolis${r.toHand ? ' para a mão (pronta)' : ' para o baralho'}.` : `⚰️ ${who}: a Necropolis está vazia.`,
  });
}

// ---------- v0.17.0: feitiços (v0.28.1: em battleSpells.ts) ----------
export { castSpell, spellCasters, spellTargets } from './battleSpells';

export function endRound(state: BattleState, ctx: Ctx) {
  if (state.winner) return;
  if (state.turn >= state.maxTurns) {
    const p = state.heroes.player.hp / state.heroes.player.maxHp;
    const e = state.heroes.enemy.hp / state.heroes.enemy.maxHp;
    state.winner = p > e ? 'player' : e > p ? 'enemy' : 'empate';
    ctx.emit(state, { type: 'end', winner: state.winner, text: `⏱ Limite de turnos! ${state.winner === 'player' ? 'Vitória por vida restante.' : state.winner === 'enemy' ? 'Derrota por vida restante.' : 'Empate.'}` });
  }
}

/**
 * Encerra o turno do jogador: suas unidades agem, a IA invoca e age,
 * e um novo turno começa. Retorna os eventos para animação.
 */
export function endPlayerTurn(state: BattleState, ai: (s: BattleState, ctx: Ctx, side: Side) => void): RecordedEvent[] {
  const ctx = new Ctx();
  if (state.winner || state.active !== 'player') return ctx.events;
  resolveSide(state, ctx, 'player');
  if (state.winner) return ctx.events;
  startTurn(state, ctx, 'enemy');
  ai(state, ctx, 'enemy');
  resolveSide(state, ctx, 'enemy');
  if (state.winner) return ctx.events;
  endRound(state, ctx);
  if (state.winner) return ctx.events;
  state.turn++;
  startTurn(state, ctx, 'player');
  return ctx.events;
}
