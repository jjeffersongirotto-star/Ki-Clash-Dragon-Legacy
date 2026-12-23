/**
 * v0.24.0 — ITENS DE ASCENSÃO (lógica pura, sem DOM).
 *
 * - 30 itens: cada categoria de personagem tem o seu conjunto de 5 (roupas, armas, acessórios…).
 * - v0.79.0: cada item existe em 4 raridades, mostradas só pela cor do fundo do ícone:
 *   Comum (verde) · Raro (azul) · Épico (roxo) · Lendário (laranja). Não há item Mítico (o cinza saiu).
 * - O Despertar (um por raridade) pede 12 itens: 6 da cor da carta e 6 da cor de cima. Carta Comum: 12 verdes.
 *   Cartas Lendárias e Míticas pedem só itens Lendários (laranja).
 *   Quais itens (e quais são os "de cima"): fixos para cada personagem, numa ordem sorteada do conjunto da categoria.
 * - Cada fase dá sempre os mesmos 3 itens (de categorias diferentes); as 10 fases cobrem os 30.
 *   A cor sai pela curva GEAR_CURVE (v0.72.0: cor da fase e chance de 1, 2 ou 3 itens virem uma cor acima).
 */
import { getChar } from './characters';
import { shuffle } from './rng';
import type { Category } from './types';
import { ascend, ascendCost, canAscend, type OwnedCard } from './progression';
import type { Difficulty } from './adventure';

export interface GearDef {
  id: string;
  name: string;
  icon: string;
  category: Category;
}

const set = (category: Category, list: [string, string, string][]): GearDef[] => list.map(([id, name, icon]) => ({ id, name, icon, category }));

/** Os 6 conjuntos de 5 itens (na ordem: cabeça, corpo, arma/escudo, acessório, pés/extra). */
export const GEAR_SETS: Record<Category, GearDef[]> = {
  tanque: set('tanque', [['elmo', 'Elmo', '⛑️'], ['armadura', 'Armadura', '🦺'], ['escudo', 'Escudo', '🛡️'], ['manoplas', 'Manoplas', '🥊'], ['botas-ferro', 'Botas de ferro', '🥾']]),
  suporte: set('suporte', [['tiara', 'Tiara', '👑'], ['tunica', 'Túnica', '👘'], ['amuleto', 'Amuleto', '📿'], ['bastao', 'Bastão', '🦯'], ['sandalias', 'Sandálias', '🩴']]),
  dps: set('dps', [['bandana', 'Bandana', '🎽'], ['colete', 'Colete', '🦺'], ['espada', 'Espada', '⚔️'], ['luvas', 'Luvas', '🧤'], ['botas', 'Botas', '👢']]),
  mago: set('mago', [['chapeu', 'Chapéu', '🎩'], ['manto', 'Manto', '🧥'], ['cajado', 'Cajado', '🪄'], ['cristal', 'Cristal', '💎'], ['anel', 'Anel', '💍']]),
  arqueiro: set('arqueiro', [['capuz', 'Capuz', '🧢'], ['jaqueta', 'Jaqueta', '🧥'], ['arco', 'Arco', '🏹'], ['aljava', 'Aljava', '🎒'], ['botas-leves', 'Botas leves', '👟']]),
  assassino: set('assassino', [['mascara', 'Máscara', '🎭'], ['capa', 'Capa', '🦇'], ['adagas', 'Adagas', '🗡️'], ['cinto', 'Cinto', '🎗️'], ['diamante-negro', 'Diamante negro', '🖤']]),
};

export const GEAR_CATEGORIES = Object.keys(GEAR_SETS) as Category[];
export const GEAR: GearDef[] = GEAR_CATEGORIES.flatMap((c) => GEAR_SETS[c]);
export const GEAR_BY_ID: Record<string, GearDef> = Object.fromEntries(GEAR.map((g) => [g.id, g]));

/**
 * Raridades de item. v0.79.0 (pedido do jogador): 4 cores — 2 Comum (verde) · 3 Raro (azul) · 4 Épico (roxo) ·
 * 5 Lendário (laranja). O cinza (1) saiu: os itens cinza dos jogadores viraram verdes, 1 por 1. Os números continuam
 * os mesmos de antes para os saves não mudarem.
 */
export const GEAR_MIN_RARITY = 2;
export const GEAR_MAX_RARITY = 5;
export const GEAR_RARITIES = [2, 3, 4, 5];
export const GEAR_RARITY_NAMES: Record<number, string> = { 2: 'Comum', 3: 'Raro', 4: 'Épico', 5: 'Lendário' };

/** Mochila de itens: chave "item:raridade" → quantidade */
export type GearBag = Record<string, number>;
export const gearKey = (id: string, rarity: number) => `${id}:${rarity}`;
export const gearCount = (bag: GearBag | undefined, id: string, rarity: number) => bag?.[gearKey(id, rarity)] ?? 0;
export function addGear(bag: GearBag, id: string, rarity: number, n = 1) {
  const k = gearKey(id, rarity);
  bag[k] = (bag[k] ?? 0) + n;
}

/**
 * Raridade dos itens "da carta" e "de cima" (v0.79.0): carta Comum → só verdes; Raro → azuis e roxos; Épico → roxos e
 * laranja; Lendária e Mítica → só laranja.
 */
export const gearOwnRarity = (stars: number) => (stars <= 1 ? 2 : Math.max(GEAR_MIN_RARITY, Math.min(GEAR_MAX_RARITY, stars)));
export const gearAboveRarity = (stars: number) => (stars <= 1 ? 2 : Math.max(GEAR_MIN_RARITY, Math.min(GEAR_MAX_RARITY, stars + 1)));

/**
 * v0.79.0: o Despertar (um por raridade) pede o mesmo que os 3 degraus antigos somados: 12 itens — o1 ×2, o2 ×3, o3 ×3,
 * o4 ×2, o5 ×2 (o2 e o3 da cor da carta, o1, o4 e o5 da cor de cima).
 */
export const GEAR_PER_STEP = [12];
export const GEAR_ABOVE_PER_STEP = [6];
/** Até a v0.78: itens de cada degrau (base → "+" · "+" → "++" · "++" → nova raridade). Só para devolver nos saves. */
export const OLD_GEAR_PER_STEP = [3, 4, 5];

/** Um item pedido: `above` = da raridade um acima da carta. */
export interface GearReq {
  id: string;
  above: boolean;
}

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h | 0;
};

/**
 * Os itens de cada personagem (fixos): ordem sorteada do conjunto da categoria pelo id do personagem (o = ordem).
 * "+"  = o1, o2, o3 (de cima: o1)
 * "++" = o2, o3, o4, o5 (de cima: o4, o5)
 * Despertar = os 5 (de cima: o1, o4, o5)
 * Os itens "da carta" são sempre o2 e o3. A ordem varia de um personagem para outro.
 */
export function charGear(charId: string): { plus: GearReq[]; plus2: GearReq[]; awaken: GearReq[]; despertar: (GearReq & { n: number })[] } {
  const all = GEAR_SETS[getChar(charId).category].map((g) => g.id);
  const o = shuffle(all, { seed: hash(charId) });
  const up = (id: string): GearReq => ({ id, above: true });
  const own = (id: string): GearReq => ({ id, above: false });
  return {
    plus: [up(o[0]), own(o[1]), own(o[2])],
    plus2: [own(o[1]), own(o[2]), up(o[3]), up(o[4])],
    awaken: [up(o[0]), own(o[1]), own(o[2]), up(o[3]), up(o[4])],
    despertar: [{ ...up(o[0]), n: 2 }, { ...own(o[1]), n: 3 }, { ...own(o[2]), n: 3 }, { ...up(o[3]), n: 2 }, { ...up(o[4]), n: 2 }],
  };
}

/** Até a v0.78: raridade de item da carta e de cima numa raridade ANTIGA (1 cinza … 5 laranja; cinza vira verde). */
const oldOwn = (stars: number) => Math.max(GEAR_MIN_RARITY, Math.min(GEAR_MAX_RARITY, stars));
const oldAbove = (stars: number) => Math.max(GEAR_MIN_RARITY, Math.min(GEAR_MAX_RARITY, stars + 1));
/** v0.79.0: itens gastos nos degraus "+" e "++" antigos (a devolver), já nas cores novas. */
export function oldStepGear(charId: string, oldStars: number, oldPlus: number): { id: string; rarity: number }[] {
  const g = charGear(charId);
  const out: { id: string; rarity: number }[] = [];
  for (let k = 0; k < Math.min(2, oldPlus); k++) for (const r of k === 0 ? g.plus : g.plus2) out.push({ id: r.id, rarity: r.above ? oldAbove(oldStars) : oldOwn(oldStars) });
  return out;
}

/** Raridade de um item pedido para uma carta dessa raridade. */
export const reqRarity = (r: GearReq, stars: number) => (r.above ? gearAboveRarity(stars) : gearOwnRarity(stars));

/** Itens (id + cor + quantidade) que o próximo Despertar da carta pede. Vazio no topo. */
export function gearNeeded(card: { charId: string; stars: number; plus?: number | boolean }): { id: string; rarity: number; n: number }[] {
  const def = getChar(card.charId);
  if (card.stars >= def.maxStars) return [];
  // v0.79.0: um Despertar por raridade, com 12 itens (sem "+" e "++")
  const out: { id: string; rarity: number; n: number }[] = [];
  for (const r of charGear(card.charId).despertar) {
    const rarity = reqRarity(r, card.stars);
    const same = out.find((x) => x.id === r.id && x.rarity === rarity);
    if (same) same.n += r.n;
    else out.push({ id: r.id, rarity, n: r.n });
  }
  return out;
}

/** A mochila tem todos os itens do próximo Despertar? */
export const hasGearFor = (bag: GearBag | undefined, card: { charId: string; stars: number; plus?: number | boolean }) =>
  gearNeeded(card).every((n) => gearCount(bag, n.id, n.rarity) >= n.n);

/** Gasta os itens do próximo Despertar (chamar só depois de conferir com `hasGearFor`). */
export function spendGearFor(bag: GearBag, card: { charId: string; stars: number; plus?: number | boolean }) {
  for (const n of gearNeeded(card)) addGear(bag, n.id, n.rarity, -n.n);
}

// ---------- itens das fases ----------

/**
 * Os 3 itens fixos de cada fase (de categorias diferentes). Item n = 0..29: categoria = n % 6, item = ⌊n / 6⌋.
 * Fase 1 = n 0–2, fase 2 = n 3–5, … ⇒ as 10 fases cobrem os 30 itens, 1 vez cada.
 */
export const STAGE_GEAR: string[][] = Array.from({ length: 10 }, (_, p) =>
  [0, 1, 2].map((k) => {
    const n = p * 3 + k;
    return GEAR_SETS[GEAR_CATEGORIES[n % 6]][Math.floor(n / 6)].id;
  }),
);

/**
 * v0.72.0 — COR DOS ITENS POR DIFICULDADE E FASE (pedido do jogador; mude só aqui).
 * Cada fase tem um "nível de cor" x (2 = verde … 5 = laranja; v0.79.0: sem cinza), que sobe aos poucos ao longo das fases (`GEAR_CURVE`,
 * ligando os pontos). A parte inteira é a **cor da fase**; a parte quebrada (t, de 0 a 1) diz quantos dos 3 itens da
 * vitória vêm **uma cor acima** (`GEAR_ODDS`, ligando as duas pontas):
 *   t = 0 → 94,9% nenhum · 4% um · 1% dois · 0,1% os três (pedido do jogador: "nem jogando as 10 vezes é garantido");
 *   t = 1 (perto da fase em que a cor faz falta) → ~30% dos itens na cor nova e ~70% na mais fraca (a diferença diminui,
 *   mas não se inverte). Poucas fases depois a cor nova vira a cor da fase e a próxima começa do t = 0.
 * Os pontos vêm de scripts/balance/firstColor.ts (onde um baralho que precisa da cor começa a travar).
 * Até a v0.71: faixas fixas `GEAR_BANDS` (cor comum, cor rara e uma chance por item).
 */
export const GEAR_CURVE: Record<Difficulty, [stage: number, x: number][]> = {
  // verde desde o começo; azul faz falta na 16, roxo na 59, laranja na 88 (raro no Fácil: no máximo ~15% dos itens)
  facil: [[1, 1.71], [10, 1.99], [11, 1.999], [12, 2.0], [16, 2.99], [19, 2.999], [20, 3.0], [44, 3.0], [59, 3.99], [62, 3.999], [63, 4.0], [100, 4.42]],
  // roxo faz falta na 17, laranja na 29 (raro no Normal: no máximo ~20% dos itens; o lugar dele é o Difícil)
  normal: [[1, 3.46], [17, 3.99], [20, 3.999], [21, 4.0], [29, 4.45], [45, 4.63], [100, 4.63]],
  // laranja: começa em ~19% e vira a cor da fase na 34
  dificil: [[1, 4.6], [20, 4.85], [30, 4.99], [33, 4.999], [34, 5.0], [100, 5.0]],
};
/** v0.39.0: os 3 itens da fase pelo número dela na região (a fase 3 de toda região dá os itens da fase 3). */
export const stageGearIds = (stageId: number): string[] => STAGE_GEAR[(stageId - 1) % STAGE_GEAR.length] ?? [];
/** Chance de 0, 1, 2 e 3 itens virem uma cor acima, por t (ligando os pontos). */
export const GEAR_ODDS: [t: number, p: [number, number, number, number]][] = [
  [0, [0.949, 0.04, 0.01, 0.001]],
  [1, [0.38, 0.38, 0.19, 0.05]],
];
const lerp = <T extends number[]>(pts: [number, T][], v: number): T => {
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [a, pa] = pts[i - 1], [b, pb] = pts[i];
    if (v <= b) return pa.map((y, k) => y + ((pb[k] - y) * (v - a)) / (b - a)) as T;
  }
  return pts[pts.length - 1][1];
};
/** Nível de cor da fase (1 a 5). */
const rawGearLevel = (stageId: number, diff: Difficulty): number => lerp(GEAR_CURVE[diff].map(([st, x]) => [st, [x]] as [number, number[]]), stageId)[0];
// v0.79.0: o cinza saiu — o nível de cor nunca fica abaixo do verde; as fases que davam cinza dão só verde
export const stageGearLevel = (stageId: number, diff: Difficulty): number => Math.max(GEAR_MIN_RARITY, rawGearLevel(stageId, diff));
/** Cor da fase, cor acima e a chance de 0/1/2/3 itens virem na cor acima. */
export function stageGearOdds(stageId: number, diff: Difficulty): { low: number; high: number; odds: [number, number, number, number] } {
  if (rawGearLevel(stageId, diff) < GEAR_MIN_RARITY) return { low: GEAR_MIN_RARITY, high: GEAR_MIN_RARITY, odds: [1, 0, 0, 0] };
  const x = Math.round(stageGearLevel(stageId, diff) * 1000) / 1000;
  const low = Math.min(GEAR_MAX_RARITY, Math.floor(x));
  if (low >= GEAR_MAX_RARITY) return { low, high: low, odds: [1, 0, 0, 0] };
  const odds = lerp(GEAR_ODDS.map(([t, p]) => [t, [...p]] as [number, number[]]), x - low).map((p) => Math.round(p * 10000) / 10000) as [number, number, number, number];
  return { low, high: low + 1, odds };
}
/** Cores dos itens na fase: [cor da fase, cor acima] (iguais quando só sai uma cor). */
export function stageGearRarity(stageId: number, diff: Difficulty): [number, number] {
  const { low, high } = stageGearOdds(stageId, diff);
  return [low, high];
}
/** Parte dos itens que vem na cor acima, em média (0 quando só sai uma cor). */
export const stageGearChance = (stageId: number, diff: Difficulty) => {
  const { odds } = stageGearOdds(stageId, diff);
  return Math.round(((odds[1] + 2 * odds[2] + 3 * odds[3]) / 3) * 10000) / 10000;
};
/** Itens que a fase dá numa vitória ou Repetir: os 3 da fase; sorteia quantos vêm na cor acima (e quais). */
export function stageGearDrop(stageId: number, diff: Difficulty, rng: () => number = Math.random): { id: string; rarity: number }[] {
  const { low, high, odds } = stageGearOdds(stageId, diff);
  const ids = stageGearIds(stageId);
  let r = rng(), up = 0;
  while (up < 3 && r >= odds[up]) r -= odds[up++];
  const pos = [0, 1, 2];
  for (let i = 2; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pos[i], pos[j]] = [pos[j], pos[i]]; }
  const which = new Set(pos.slice(0, up));
  return ids.map((id, i) => ({ id, rarity: which.has(i) ? high : low }));
}

/**
 * Onde conseguir um item numa cor: as fases (por dificuldade) que dão esse item nessa cor. `stages` = é a cor da fase
 * (vem sempre, salvo a chance de vir acima); `chance` (v0.72.0) = só com chance (a cor acima da fase).
 */
export function gearSources(id: string, rarity: number, stages = 100): { diff: Difficulty; stages: number[]; chance: number[] }[] {
  const out: { diff: Difficulty; stages: number[]; chance: number[] }[] = [];
  for (const diff of ['facil', 'normal', 'dificil'] as Difficulty[]) {
    const list: number[] = [], chance: number[] = [];
    for (let s = 1; s <= stages; s++) {
      if (!stageGearIds(s).includes(id)) continue;
      const [lo, hi] = stageGearRarity(s, diff);
      if (lo === rarity) list.push(s);
      else if (hi === rarity && stageGearChance(s, diff) > 0) chance.push(s);
    }
    if (list.length || chance.length) out.push({ diff, stages: list, chance });
  }
  return out;
}

// ---------- v0.69.0: cadeado e fusão ----------

/**
 * Itens (id + cor) já ganhos numa fase (ou no tutorial). Só esses podem ser fundidos ou comprados na Loja:
 * a fusão e a Loja não deixam pular etapas. Chave "item:raridade".
 */
export type GearSeen = string[];
export const isGearUnlocked = (seen: GearSeen | undefined, id: string, rarity: number) => !!seen?.includes(gearKey(id, rarity));
export function markGearSeen(seen: GearSeen, id: string, rarity: number) {
  const k = gearKey(id, rarity);
  if (!seen.includes(k)) seen.push(k);
}
/** Fusão: 3 itens iguais de uma cor viram 1 do mesmo item na cor acima. */
export const FUSE_INPUT = 3;
/** Essências da fusão, pela cor que SAI: azul 10 · roxo 20 · laranja 40 (v0.79.0: o verde é a cor mais baixa, sem fusão). */
export const FUSE_COST: Record<number, number> = { 3: 10, 4: 20, 5: 40 };
export type FuseResult = { ok: true; cost: number } | { ok: false; cost: number; reason: 'cadeado' | 'itens' | 'essencias' | 'invalido' };
/** Funde 3 × (`id`, cor `to − 1`) em 1 × (`id`, cor `to`). Muda a mochila e `wallet.essencias`. */
export function fuseGear(bag: GearBag, wallet: { essencias: number }, seen: GearSeen | undefined, id: string, to: number): FuseResult {
  const cost = FUSE_COST[to] ?? 0;
  if (!GEAR_BY_ID[id] || !cost) return { ok: false, cost, reason: 'invalido' };
  if (!isGearUnlocked(seen, id, to)) return { ok: false, cost, reason: 'cadeado' };
  if (gearCount(bag, id, to - 1) < FUSE_INPUT) return { ok: false, cost, reason: 'itens' };
  if (wallet.essencias < cost) return { ok: false, cost, reason: 'essencias' };
  wallet.essencias -= cost;
  addGear(bag, id, to - 1, -FUSE_INPUT);
  addGear(bag, id, to, 1);
  return { ok: true, cost };
}
/** Confere a lista de itens já ganhos. */
export function normalizeGearSeen(v: unknown): GearSeen {
  if (!Array.isArray(v)) return [];
  // v0.79.0: o cinza (1) saiu — "já visto" cinza vale como verde
  const ok = v.filter((k): k is string => typeof k === 'string' && (() => { const [id, r] = k.split(':'); return !!GEAR_BY_ID[id] && Number(r) >= 1 && Number(r) <= GEAR_MAX_RARITY; })());
  return [...new Set(ok.map((k) => (k.endsWith(':1') ? `${k.slice(0, -2)}:2` : k)))];
}

/** Confere uma mochila salva (chaves válidas e quantidades inteiras ≥ 0). */
export function normalizeGear(v: unknown): GearBag {
  const out: GearBag = {};
  if (!v || typeof v !== 'object') return out;
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
    const [id, r] = k.split(':');
    const rr = Number(r);
    if (!GEAR_BY_ID[id] || !Number.isInteger(rr) || rr < 1 || rr > GEAR_MAX_RARITY) continue;
    // v0.79.0 (pedido do jogador): cada item cinza vira 1 verde
    const key = rr === 1 ? gearKey(id, 2) : k;
    if (Number.isFinite(n as number) && (n as number) > 0) out[key] = (out[key] ?? 0) + Math.floor(n as number);
  }
  return out;
}

/**
 * Despertar completo do jogo (v0.24.0): barra cheia + Essências + itens. Gasta Essências e itens e sobe o degrau.
 * (`ascend` de progression.ts é só a parte da barra e das Essências.)
 */
export function ascendWithGear(card: OwnedCard, essences: number, bag: GearBag): { ok: boolean; cost: number; reason?: 'barra' | 'essencias' | 'itens' } {
  const cost = ascendCost(card);
  if (!canAscend(card)) return { ok: false, cost, reason: 'barra' };
  if (essences < cost) return { ok: false, cost, reason: 'essencias' };
  if (!hasGearFor(bag, card)) return { ok: false, cost, reason: 'itens' };
  spendGearFor(bag, card);
  return ascend(card, essences);
}
