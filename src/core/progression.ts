import { TEMP_STATS } from './tempOverrides'; // TEMP card balance editor
import { getChar } from './characters';
import { BALANCE_V2 } from './balanceV2';
import type { CharacterDef } from './types';

/*
 * v0.23.0 — CARTA SEM NÍVEL: RARIDADE + DEGRAU (base, "+", "++")
 * `stars` (1..6) = RARIDADE da carta: 1 Comum · 2 Incomum · 3 Raro · 4 Épico · 5 Lendário · 6 Mítico.
 * `plus` (0, 1, 2) = DEGRAU dentro da raridade: base → "+" → "++" → próxima raridade.
 * - Não existe mais nível numerado. Cada degrau tem só uma BARRA DE XP; com a barra cheia, o Despertar
 *   (Treinar) sobe o degrau gastando Essências ✴.
 * - Status: base × 1,17^índice, índice = (raridade − 1) × 3 + degrau. O XP NÃO aumenta status.
 * - Habilidades e visual mudam com a RARIDADE; algumas habilidades ganham +1 a partir de um degrau
 *   (antes: a partir de um nível — ver abilities.ts).
 * - Até a v0.22.0: nível 1..60 (8% por nível), cor +15% e "+" +10% (veja o REGRAS.md).
 */

/*
 * v0.79.0 (pedido do jogador): 5 raridades — o Incomum saiu, junto com o "+" e o "++". A carta só sobe trocando de
 * raridade (uma barra e um Despertar por raridade). Os códigos continuam os mesmos (1 Comum · 3 Raro · 4 Épico ·
 * 5 Lendário · 6 Mítico; o 2 não é mais usado), para as habilidades e os saves antigos não mudarem de número.
 */
export const TIER_NAMES: Record<number, string> = { 1: 'Comum', 3: 'Raro', 4: 'Épico', 5: 'Lendário', 6: 'Mítico' };
/** As 5 raridades, em ordem. */
export const RARITIES = [1, 3, 4, 5, 6] as const;
/** Próxima raridade (Comum → Raro → Épico → Lendário → Mítico). */
export const nextRarity = (stars: number) => (stars <= 1 ? 3 : Math.min(6, stars + 1));
/** Raridade anterior. */
export const prevRarity = (stars: number) => (stars <= 3 ? 1 : stars - 1);
/** Posição da raridade (0 Comum … 4 Mítico). */
export const rarityRank = (stars: number) => (stars <= 1 ? 0 : Math.max(1, Math.min(4, stars - 2)));
/** Código válido mais perto: o Incomum antigo (2) vira Raro. */
export const normRarity = (stars: number) => (stars <= 1 ? 1 : stars === 2 ? 3 : Math.min(6, Math.floor(stars)));

/** v0.79.0: não há mais degraus dentro da raridade ("+" e "++" saíram). */
export const STEPS_PER_RARITY = 1;
export const MAX_STEP = 0;

/** Degrau (0, 1 ou 2) de uma carta; aceita o "+" antigo (true = 1) de saves e baralhos antigos. */
export function stepOf(c: { plus?: number | boolean } | undefined): number {
  const p = c?.plus;
  if (p === true) return Math.min(1, MAX_STEP); // v0.79.0: sem degraus, sempre 0
  if (typeof p !== 'number' || !Number.isFinite(p)) return 0;
  return Math.max(0, Math.min(MAX_STEP, Math.floor(p)));
}

/** Nome da raridade, ex.: "Raro" (v0.79.0: sem "+") */
export function tierLabel(stars: number, _step: number = 0): string {
  return TIER_NAMES[normRarity(stars)];
}

/**
 * ESCALA DE FORÇA (degrau antigo: (raridade − 1) × 3 + degrau, 0 … 17). Continua sendo a régua da escada dos inimigos
 * (ladderSteps.ts, hardDecks.ts) e do nível das habilidades. v0.79.0: uma carta numa raridade vale o topo antigo dela
 * ("++"), porque o "+" e o "++" viraram parte do salto de raridade.
 */
export function stepIndex(stars: number, _step = 0): number {
  return (normRarity(stars) - 1) * 3 + 2;
}
/** Primeiro degrau da escala em que a raridade aparece (piso de uma carta nos inimigos). */
export const rarityFloorStep = (stars: number) => (normRarity(stars) <= 1 ? 0 : (normRarity(stars) - 1) * 3);
/**
 * Raridade de uma carta inimiga num degrau da escala: até 5 é Comum (o Incomum antigo virou Comum), depois cada 3
 * degraus uma raridade (6–8 Raro, 9–11 Épico, 12–14 Lendário, 15+ Mítico).
 */
export const fromStepIndex = (i: number) => ({ stars: i < 6 ? 1 : Math.min(6, Math.floor(i / 3) + 1), plus: 0 });

/** Crescimento de ataque e vida por degrau (v0.23.0): Mítico base ≈ 10,5× o Comum base. */
export const STEP_GROWTH = 1.17;

export function statMultiplier(stars: number, step = 0): number {
  return Math.pow(STEP_GROWTH, stepIndex(stars, step));
}

/**
 * v0.73.0 dobrou o ataque de todas as cartas; v0.75.0 (Balanceamento v3) acabou com o ataque em dobro: a tabela já tem
 * os números que aparecem na carta (ataque e vida, inclusive o +1 de vida dos tanques).
 */
export const ATK_MULT = 1;
export function statsFor(def: CharacterDef, stars: number, step = 0): { atk: number; hp: number } {
  return statsBase(def, stars, step);
}
/** valores da tabela (antes do ATK_MULT) */
export function statsBase(def: CharacterDef, stars: number, step = 0): { atk: number; hp: number } {
  // v0.62.0: balanceamento v2.0 — ATQ/vida da tabela por raridade; "+" dá +1 de vida (o "++" mantém esse +1) e o "++"
  // dá +1 de ataque só na raridade máxima da carta (nas outras, o "++" melhora a habilidade). Fora da faixa, a raridade mais perto.
  const b = BALANCE_V2[def.id];
  if (b) {
    const r = Math.max(b.min, Math.min(b.max, normRarity(stars)));
    const [atk, hp] = b.stats[r] ?? b.stats[b.min];
    // v0.79.0: sem "+" e "++" — os números da tabela já são os da raridade
    void step;
    const t2 = TEMP_STATS[def.id]?.[r]; // TEMP card balance editor
    const base = t2 ? { atk: t2.atk, hp: t2.hp } : { atk, hp };
    return { atk: Math.max(1, base.atk), hp: Math.max(1, base.hp) };
  }
  const m = statMultiplier(stars, step);
  const t = TEMP_STATS[def.id]?.[stars]; // TEMP card balance editor
  if (t) return { atk: Math.max(1, Math.round(t.atk * m / statMultiplier(stars))), hp: Math.max(1, Math.round(t.hp * m / statMultiplier(stars))) }; // TEMP card balance editor
  return { atk: Math.max(1, Math.round(def.atk * m)), hp: Math.max(1, Math.round(def.hp * m)) };
}

/** Curva antiga (v0.9) de XP por nível: 80 × 1,12^(nível−1). Usada só para medir o tamanho das barras. */
export function baseXp(level: number): number {
  return Math.round(80 * Math.pow(1.12, level - 1));
}
const sumBase = (from: number, to: number) => {
  let s = 0;
  for (let l = from; l < to; l++) s += baseXp(l);
  return s;
};
/** XP que a raridade base custava até a v0.22.0 (Raro = níveis 20→30 da curva antiga, etc.). */
const rarityBaseXp = (stars: number) => (stars === 1 ? sumBase(1, 10) : sumBase(10 * (stars - 1), 10 * stars));
/** v0.23.0: tamanho de cada barra (base 1 · "+" 1,25 · "++" 1,5 × o custo da raridade base). Usado só para converter saves da v0.23. */
export const STEP_BAR_V23 = [1, 1.25, 1.5];
/** v0.24.0: proporção das barras — subir para "+" = 30%, para "++" = 60% e o Despertar (nova raridade) = 100% (ex.: 3 / 6 / 10). */
export const STEP_BAR_RATIO = [0.3, 0.6, 1];
/**
 * Tamanho de cada barra em relação ao custo da raridade base. O XP TOTAL de uma raridade continua o da v0.23.0
 * (3,75 × a barra base), só redistribuído na proporção 3 / 6 / 10.
 */
export const STEP_BAR = STEP_BAR_RATIO.map((r) => (r * STEP_BAR_V23.reduce((a, b) => a + b, 0)) / STEP_BAR_RATIO.reduce((a, b) => a + b, 0));

/** Até a v0.78: XP da barra de cada degrau (base, "+", "++") — usado só para converter saves antigos. */
export function oldStepXp(stars: number, step = 0): number {
  return Math.round(rarityBaseXp(stars) * STEP_BAR[Math.max(0, Math.min(2, step))]);
}
/**
 * v0.79.0: XP da barra de cada raridade (a barra cheia libera o Despertar para a próxima). Do Raro para cima é a soma
 * dos 3 degraus antigos daquela raridade; o Comum fica em 9.000 (decisão do jogador: o 1º Despertar sai por volta da
 * fase 3 a 4 do Fácil).
 */
export const RARITY_BAR: Record<number, number> = { 1: 9000, 3: 45341, 4: 140828, 5: 437381, 6: 0 };
/** XP para encher a barra da raridade (o XP não muda os status). */
export function stepXp(stars: number, _step = 0): number {
  return RARITY_BAR[normRarity(stars)] ?? 0;
}

/** v0.24.0: converte a barra de uma carta da v0.23.0 mantendo a MESMA fração de progresso no degrau. */
export function migrateBarV24(card: OwnedCard): OwnedCard {
  if (isMaxTier(card)) return { ...card, xp: 0 };
  const step = stepOf(card);
  const oldBar = Math.round(rarityBaseXp(card.stars) * STEP_BAR_V23[step]);
  const frac = Math.max(0, Math.min(1, card.xp / oldBar));
  return { ...card, xp: frac >= 1 ? cardBarXp(card) : Math.round(frac * cardBarXp(card)) };
}

export interface OwnedCard {
  charId: string;
  /** XP na barra do degrau atual (0 … stepXp) */
  xp: number;
  /** raridade (1 Comum … 6 Mítico) */
  stars: number;
  /** degrau na raridade: 0 base, 1 "+", 2 "++" */
  plus: number;
}

export function newOwned(charId: string): OwnedCard {
  const def = getChar(charId);
  return { charId, xp: 0, stars: def.minStars, plus: 0 };
}

export function cardBarXp(card: { stars: number; plus?: number | boolean }): number {
  return stepXp(card.stars, stepOf(card));
}

/** Progresso da barra (0..1); no topo, 1 */
export function xpProgress(card: OwnedCard): number {
  if (isMaxTier(card)) return 1;
  return Math.min(1, card.xp / cardBarXp(card));
}

/** A barra do degrau está cheia? */
export const barFull = (card: OwnedCard) => !isMaxTier(card) && card.xp >= cardBarXp(card);

/**
 * Alimenta XP no personagem. A barra enche até o tamanho do degrau; o que passar do cheio é perdido
 * (para não guardar XP sobrando). No topo (raridade máxima "++") todo XP é perdido.
 */
export function feedXp(card: OwnedCard, amount: number): { filled: boolean; wasted: number } {
  if (isMaxTier(card)) return { filled: false, wasted: amount };
  const cap = cardBarXp(card);
  const was = card.xp >= cap;
  const total = card.xp + Math.max(0, amount);
  card.xp = Math.min(cap, total);
  return { filled: !was && card.xp >= cap, wasted: Math.max(0, total - cap) };
}

/** Até a v0.78: Essências de cada degrau (base → "+" = 4 × raridade, → "++" = 5 ×, → próxima = 6 ×). Só para saves. */
export const oldAscendCost = (stars: number, step = 0) => stars * (4 + Math.max(0, Math.min(2, step)));
/** v0.79.0: Essências do Despertar de cada raridade (Comum → Raro 30 · Raro → Épico 45 · Épico → Lendário 60 · Lendário → Mítico 75). */
export const RARITY_ESSENCES: Record<number, number> = { 1: 30, 3: 45, 4: 60, 5: 75, 6: 0 };
export function ascendCostFor(stars: number, _step = 0): number {
  return RARITY_ESSENCES[normRarity(stars)] ?? 0;
}

export function ascendCost(card: { stars: number; plus?: number | boolean }): number {
  return ascendCostFor(card.stars, stepOf(card));
}

/** Já está na raridade máxima da carta? */
export function isMaxTier(card: { charId: string; stars: number; plus?: number | boolean }): boolean {
  return card.stars >= getChar(card.charId).maxStars;
}

/** Próximo degrau do Despertar (ou null no topo). */
export function nextTier(card: { charId: string; stars: number; plus?: number | boolean }): { stars: number; plus: number } | null {
  if (isMaxTier(card)) return null;
  return { stars: nextRarity(card.stars), plus: 0 };
}

export function canAscend(card: OwnedCard): boolean {
  return barFull(card);
}

/** Despertar: sobe para a próxima raridade. Exige a barra cheia e as Essências; a barra zera. */
export function ascend(card: OwnedCard, essences: number): { ok: boolean; cost: number } {
  const cost = ascendCost(card);
  if (!canAscend(card) || essences < cost) return { ok: false, cost };
  const nt = nextTier(card)!;
  card.stars = nt.stars;
  card.plus = nt.plus;
  card.xp = 0;
  return { ok: true, cost };
}

/**
 * v0.23.0 — conversão de uma carta antiga (nível + "+" booleano) para degrau + barra.
 * Mesma raridade e mesmo degrau ("+" antigo = "+"); a barra fica com a mesma FRAÇÃO de progresso que a carta
 * tinha no degrau antigo (níveis já subidos nele + XP atual). Carta antiga no nível máximo do degrau = barra cheia.
 */
export function migrateOldCard(old: { charId: string; level?: number; xp?: number; stars: number; plus?: number | boolean }): OwnedCard {
  const def = getChar(old.charId);
  const stars = Math.max(def.minStars, Math.min(def.maxStars, Math.floor(old.stars) || def.minStars));
  const step = stepOf(old);
  const card: OwnedCard = { charId: old.charId, xp: 0, stars, plus: step };
  if (typeof old.level === 'number' && step <= 1) {
    const plus = step === 1;
    const from = plus ? stars * 10 : stars === 1 ? 1 : (stars - 1) * 10 + 5;
    const to = stars * 10 + (plus ? 5 : 0);
    const lv = Math.max(from, Math.min(to, Math.floor(old.level)));
    const total = sumBase(from, to);
    const k = (plus ? 1.5 : 1) * rarityBaseXp(stars) / total; // escala da curva antiga do degrau
    let done = sumBase(from, lv) * k + (lv < to ? Math.max(0, old.xp ?? 0) : 0);
    if (lv >= to) done = total * k;
    const frac = Math.max(0, Math.min(1, done / (total * k)));
    card.xp = isMaxTier(card) ? 0 : Math.round(frac * cardBarXp(card));
  } else card.xp = Math.max(0, Math.min(cardBarXp(card), Math.floor(old.xp ?? 0)));
  return card;
}

/**
 * v0.22.0 — 🔮 Orbes por raridade: o único item de XP (substituem o 📜 Pergaminho e o 💎 Cristal).
 * `rarity` = raridade (1 Comum … 6 Mítico), mostrada pela cor do Orbe.
 */
export const XP_ITEMS = [
  { id: 'orbe1', rarity: 1, name: 'Orbe Comum', xp: 100, icon: '🔮' },
  { id: 'orbe3', rarity: 3, name: 'Orbe Raro', xp: 400, icon: '🔮' },
  { id: 'orbe4', rarity: 4, name: 'Orbe Épico', xp: 800, icon: '🔮' },
  { id: 'orbe5', rarity: 5, name: 'Orbe Lendário', xp: 1500, icon: '🔮' },
  { id: 'orbe6', rarity: 6, name: 'Orbe Mítico', xp: 3000, icon: '🔮' },
] as const;
export type XpItemId = (typeof XP_ITEMS)[number]['id'];
export type OrbBag = Partial<Record<XpItemId, number>>;
export const orbXp = (id: XpItemId) => XP_ITEMS.find((o) => o.id === id)?.xp ?? 0;
/** v0.79.0: Orbe da raridade (o Incomum saiu: pede-se o Raro no lugar). */
export const orbOf = (stars: number) => `orbe${normRarity(Math.max(1, Math.min(6, stars)))}` as XpItemId;
/** v0.79.0: XP de um Orbe Incomum antigo (saiu do jogo; os que o jogador tinha viram outros Orbes com o mesmo XP). */
export const LEGACY_ORB2_XP = 250;
/** XP total de um conjunto de Orbes */
export const bagXp = (bag: OrbBag) => Object.entries(bag).reduce((n, [id, k]) => n + orbXp(id as XpItemId) * (k ?? 0), 0);
/** v0.22.0: conversão sem perder XP — 📜 Pergaminho → Orbe Comum, 💎 Cristal → Orbe Raro, 🔮 antigo → Orbe Lendário */
export const LEGACY_ITEM_TO_ORB: Record<string, XpItemId> = { pergaminho: 'orbe1', cristal: 'orbe3', orbe: 'orbe5' };
/** XP por jogar (v0.22.0): todo o baralho ganha isto ao VENCER jogando a fase (derrota e Repetir não dão). */
export const playXp = (stageId: number) => 15 + 5 * stageId;

/**
 * v0.79.0 — conversão de uma carta salva antes das 5 raridades (pedido do jogador: ninguém desce de cor e o que foi
 * pago nos degraus "+" e "++" volta):
 * - Incomum (2) vira Raro (3), também nas cartas que agora nascem Comum (a carta Incomum já pagou o Comum inteiro);
 * - o XP já colocado na raridade (barras dos degraus vencidos + barra atual) vai para a barra nova; na raridade máxima
 *   da carta (sem barra) ele volta como XP (Orbes);
 * - as Essências e os itens gastos no "+" e no "++" voltam (`refundSteps`, itens em gear.ts).
 * `oldPlus` = degrau antigo (0, 1, 2).
 */
export function migrateCard079(old: { charId: string; xp?: number; stars: number; plus?: number | boolean }): { card: OwnedCard; xpBack: number; essences: number; oldStars: number; oldPlus: number } {
  const def = getChar(old.charId);
  const oldStars = Math.max(1, Math.min(6, Math.floor(old.stars) || def.minStars));
  const p = old.plus === true ? 1 : typeof old.plus === 'number' && Number.isFinite(old.plus) ? Math.max(0, Math.min(2, Math.floor(old.plus))) : 0;
  const stars = Math.max(def.minStars, Math.min(def.maxStars, normRarity(oldStars)));
  let spent = Math.max(0, Math.floor(old.xp ?? 0));
  let essences = 0;
  for (let k = 0; k < p; k++) {
    spent += oldStepXp(oldStars, k);
    essences += oldAscendCost(oldStars, k);
  }
  const card: OwnedCard = { charId: old.charId, xp: 0, stars, plus: 0 };
  let xpBack = 0;
  if (isMaxTier(card)) xpBack = spent;
  else {
    const cap = cardBarXp(card);
    card.xp = Math.min(cap, spent);
    xpBack = spent - card.xp;
  }
  return { card, xpBack, essences, oldStars, oldPlus: p };
}
