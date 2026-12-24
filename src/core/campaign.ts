import type { CardInstance } from './types';
import { LADDER_STEPS } from './ladderSteps';
import { fromStepIndex, nextRarity, orbOf, prevRarity, rarityFloorStep, stepIndex } from './progression';
import { DECK_SLOTS, MAX_COPIES, copiesOf } from './deck';
import { LEADER_HP, heroHp } from './leaders';
/** v0.70.0: vida do Comandante do jogador por nível da escala de 10 níveis (v0.62.0) — referência da vida do inimigo (não muda com os 30 níveis). */
const LEADER_HP_REF = [20, 26, 32, 38, 44, 48, 52, 56, 60, 64];
import { getSpell } from './spells';
import { cardPower } from './power';
import { COMMANDER_LOOK, isCleanCommander } from './commanders';
import { PLAYABLE, getChar } from './characters';
import { shuffle } from './rng';
import { bagXp, orbXp } from './progression';
import { REGIONS, STAGES_PER_REGION, WORLD_NAMES, WORLD_STAGE_COUNT, localOf, regionOf } from './world';
import type { OrbBag } from './progression';

export interface Stage {
  id: number;
  name: string;
  enemyHeroHp: number;
  enemyDeck: CardInstance[];
  /** recompensa no Fácil (v0.22.0: Orbes Comum e Incomum); Normal e Difícil em adventure.ts (`rewardsFor`) */
  rewards: { essencias: number; orbs: OrbBag };
  unlock?: string;
  /** v0.25.0: pacote da primeira vitória — todos os personagens que a fase dá (o `unlock` e um de Comum) */
  pack: string[];
  /** v0.37.0: nível da IA inimiga (0 = simples; 1–3 = esperta, ver aiSmart.ts) */
  aiLevel?: number;
}

const NAMES = [
  'Vila do Vale Sereno',
  'Floresta dos Ecos',
  'Ponte das Mil Lanças',
  'Deserto Rubro',
  'Templo Submerso',
  'Cidade-Laboratório',
  'Picos Congelados',
  'Ninho do Parasita',
  'Arena Celestial',
  'Trono do Dragão Ancestral',
];

/** Baralho da IA em cada fase: até a v0.32.0, sempre 10 personagens DIFERENTES (v0.8). */
const POOLS_V8: string[][] = [
  // v0.67.0: a diferença de força entre raridades ficou grande (como no jogo de referência); a região 1 usa só cartas que
  // nascem Comuns (fases 1–7) e, no fim, Incomuns — nada que nasce Raro ou acima (antes: Zarek, Kenji e Vorax Lendários)
  ['riku', 'nara', 'sora', 'ysmera', 'wex', 'suri', 'hana', 'jin', 'ren', 'kuro'],
  ['riku', 'nara', 'toru', 'daichi', 'ysmera', 'wex', 'suri', 'hana', 'jin', 'ren'],
  ['riku', 'nara', 'toru', 'daichi', 'sora', 'wex', 'jin', 'hana', 'kuro', 'aiko'],
  ['riku', 'nara', 'daichi', 'ysmera', 'wex', 'jin', 'ren', 'bolt', 'toru', 'fen'],
  ['riku', 'daichi', 'sora', 'wex', 'jin', 'kuro', 'quorr', 'ossian', 'nara', 'mira'],
  ['riku', 'toru', 'ysmera', 'suri', 'jin', 'grub', 'shin', 'taro', 'medi3', 'wex'],
  ['nara', 'daichi', 'wex', 'hana', 'kuro', 'grav', 'bram', 'pip', 'sora', 'fen'],
  ['riku', 'toru', 'ysmera', 'jin', 'quorr', 'ossian', 'lyra', 'gorath', 'yume', 'hana'],
  ['nara', 'daichi', 'wex', 'bolt', 'taro', 'mira', 'aiko', 'mei', 'isel', 'cador'],
  ['riku', 'toru', 'jin', 'grub', 'shin', 'medi3', 'gorath', 'yume', 'tobi', 'bufo'],
];

/**
 * v0.33.0 — o jogador sai do tutorial com 3 personagens, e a IA também começa pequena: a fase 1 tem 3 personagens
 * diferentes e cada fase libera +1 (fase 8 em diante: 10). Fases 1–3 só com personagens de Comum (os 3 iniciais do
 * jogador levam vantagem); da fase 4 em diante, os personagens mais fortes do baralho de antes da fase.
 */
/** v0.71.0: começo bem mais leve (pedido do jogador: vencer quase sempre nas primeiras fases); até a v0.70: 3, 4, 5, 6, 7, 8, 9, 10, 10, 10. */
export const ENEMY_DISTINCT = [3, 3, 4, 4, 5, 5, 5, 5, 5, 5];
const EARLY_POOLS: string[][] = [
  ['hana', 'daichi', 'kuro'],
  ['kuro', 'ren', 'hana'], // v0.71.0: 3 (antes + ysmera)
  ['daichi', 'ysmera', 'ren', 'suri'], // v0.71.0: 4 (antes + jin)
];
/** v0.71.0: a fase 10 (fim da região 1) com só 1 Incomum, o Bufo (mago da Bola de Fogo); antes Gorath, Yume, Tobi e Bufo. */
const LATE_POOLS: Record<number, string[]> = { 9: ['toru', 'jin', 'shin', 'medi3', 'bufo'] };
/** só para o simulador (scripts/balance/region1.ts): o baralho da fase i com `n` personagens diferentes */
export const POOLS_V8_FOR_TEST = (i: number, n: number): string[] => (EARLY_POOLS[i] && EARLY_POOLS[i].length >= n ? EARLY_POOLS[i].slice(0, n) : POOLS_V8[i].slice(POOLS_V8[i].length - n));
export const POOLS: string[][] = POOLS_V8.map((pool, i) => EARLY_POOLS[i] ?? LATE_POOLS[i] ?? pool.slice(pool.length - ENEMY_DISTINCT[i]));

/**
 * Desbloqueio pela progressão normal (primeira vitória na fase): Incomum, Raro e Épico.
 * Quem começa em Lendário/Mítico (Kenji, Vorax) fica bloqueado — "em breve".
 */
export const UNLOCKS: Record<number, string> = { 1: 'aiko', 2: 'mei', 3: 'lyra', 4: 'gorath', 5: 'tobi', 6: 'yume', 8: 'nyx' }; // v0.63.0: Tobi no lugar do Zarek (Mítico)

/**
 * v0.25.0 — o jogador novo sai do tutorial só com Riku, Sora e Nara. Os outros personagens de Comum chegam no
 * pacote da primeira vitória de cada fase, junto com o desbloqueio de sempre (UNLOCKS). A fase 10 não tem pacote
 * (só faltariam Kenji e Vorax, que ainda estão "em breve").
 */
export const PACK_COMMONS: Record<number, string> = { 1: 'daichi', 2: 'hana', 3: 'ysmera', 4: 'wex', 5: 'toru', 6: 'jin', 7: 'suri', 8: 'ren', 9: 'kuro' };
export const stagePack = (stageId: number): string[] => [UNLOCKS[stageId], PACK_COMMONS[stageId]].filter((id): id is string => !!id);
/** v0.33.0: as fases não dão mais personagens garantidos (o pacote acabou); no lugar, 💠 Gemas de Invocação. */
export const STAGE_PACKS = false;

/**
 * v0.13.0 — vida do Comandante inimigo por fase (índice 0 = fase 1).
 * Antes: 12 + 2·i. Agora soma METADE do acréscimo de vida que o Comandante do jogador tem no nível
 * esperado para aquela fase (nível = número da fase, +10 por nível → +5 por fase): 12 + 7·i.
 * Assim o Comandante do jogador deixa de ser derrubado num turno só, sem a campanha ficar fácil.
 */
export function enemyLeaderHp(i: number): number {
  return ENEMY_HERO_HP[i] ?? 12 + 2 * i + Math.round((LEADER_HP_REF[Math.min(i, LEADER_HP_REF.length - 1)] - LEADER_HP_REF[0]) / 2);
}
/**
 * v0.28.0 — vida do Comandante inimigo por fase, reequilibrada no simulador (scripts/balance/v28.ts) junto com
 * ENEMY_STEPS e ENEMY_SPELLS para a vitória ao chegar ficar ~90% nas fases 1–3, ~75% nas 4–7 e ~65% nas 8–10.
 * Até a v0.27.0: 12 + 7·i (12, 19, 26, 33, 40, 47, 54, 61, 68, 75).
 */
/* v0.62.0 (balanceamento v2.0, escala enxuta): vida do Comandante inimigo reduzida junto com o ataque das cartas
   (até a v0.61.0: 14, 14, 18, 34, 36, 40, 36, 41, 39, 56). */
/** v0.71.0: vida do Comandante inimigo nas fases 1–10 do Fácil (até a v0.70: 14, 14, 16, 18, 20, 22, 24, 26, 28, 30 — que o Normal e o Difícil continuam usando). */
export const ENEMY_HERO_HP = [8, 8, 8, 9, 10, 11, 11, 11, 12, 12];
export const ENEMY_HERO_HP_V62 = [14, 14, 16, 18, 20, 22, 24, 26, 28, 30];
/* v0.37.0: com a IA esperta nas fases 4–10 (STAGE_AI), reequilibrado no simulador (scripts/balance/v28.ts, SIM_SPELLS=0).
   v0.36.0: 14, 14, 18, 32, 30, 37, 56, 62, 72, 106. */
/* v0.36.0: arena de 10 colunas (os dois lados chegam mais rápido), reequilibrado no simulador (scripts/balance/v28.ts,
   SIM_COLS=10 SIM_SPELLS=0). v0.33.0–v0.35.0: 16, 20, 18, 32, 22, 40, 47, 52, 56, 74. */
/* v0.33.0: com a IA menor nas primeiras fases (3 → 10 personagens) e sem pacotes de fase, reequilibrado no simulador
   (scripts/balance/v28.ts, SIM_SPELLS=0). v0.28.0–v0.32.0: 12, 20, 26, 30, 33, 44, 47, 52, 62, 70. */

/**
 * v0.18.0 — feitiços da IA por fase (índice 0 = fase 1), 2 cópias de cada, somados aos 30 personagens.
 * Junto com ENEMY_LEVELS, escolhidos no simulador (scripts/balance/v18.ts) para a vitória ao chegar
 * cair de fase em fase. Todo feitiço precisa de pelo menos um personagem da categoria dele na fase (conjurador).
 */
export const ENEMY_SPELLS: string[][] = [
  [],
  [],
  [], // v0.67.0: sem o Raio Paralisante (a fase ficou difícil demais na escala nova)
  [],
  ['f-raio'],
  [], // v0.28.0: sem feitiços (até a v0.27.0: Flecha Envenenada e Bola de Fogo)
  ['f-tremor', 'f-muralha'],
  [], // v0.23.0: sem feitiços (até a v0.22.0: Veneno e Sombras) — a fase já tem Raros, Épico e Lendário no piso da raridade
  ['f-raio', 'f-cura'],
  ['f-bola-fogo', 'f-anjo'], // v0.28.0: sem a Lâmina Giratória
];
export const ENEMY_SPELL_COPIES = 2;

/**
 * v0.23.0 — DEGRAU das cartas da IA por fase (índice 0 = fase 1), contado na escada inteira:
 * 0 = Comum, 1 = Comum+, 2 = Comum++, 3 = Incomum, … (raridade × 3 + degrau). Cada personagem fica nesse degrau,
 * mas nunca abaixo do degrau base da raridade mínima dele nem acima do topo (raridade máxima "++").
 * Valor quebrado mistura: 0,5 = metade das cartas no degrau 0 e metade no 1. Fases com muitos personagens de raridade
 * alta (6, 8 e 10) já ficam fortes pelo piso da raridade e por isso têm degrau baixo.
 * Escolhidos no simulador (scripts/balance/v18.ts) para a vitória ao chegar ficar perto da v0.22.0.
 * Até a v0.22.0: NÍVEL por fase (1, 4, 4, 5, 6, 6, 11, 14, 17, 12). v0.23.0–v0.27.0: 0, 0,5, 0, 1, 0,5, 0, 3, 0, 0,5, 0,5.
 * v0.28.0: reequilíbrio (scripts/balance/v28.ts).
 */
/** v0.73.1: o rival tem o mesmo número de cartas que o jogador (antes ficava sem cartas antes) — região 1 com cartas na base. */
export const ENEMY_STEPS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
/* v0.66.0: 2,8, 1, 0,5, 1,5, 2,5, 0,5, 0, 0, 0, 0 (v0.67.0: cartas de raridade alta ficaram bem mais fortes). */
/* v0.37.0 (IA esperta). v0.36.0: 2,8, 1, 0,5, 1,5, 1,5, 0, 1,5, 0, 0, 0. */
/* v0.36.0 (arena de 10 colunas). v0.33.0–v0.35.0: 3,34, 3,25, 0,5, 1,5, 0, 0, 1,5, 0, 0, 0. */
/* v0.33.0: fases 1–2 com só 3–4 personagens de Comum ficam em Incomum (1 deles Incomum+); v0.28.0: 0, 0,5, 0,5, 0,5, 0, 0, 1,5, 0, 0, 0. */

/**
 * Raridade e degrau do personagem da IA: degrau `target` (limitado à faixa dele) e mais `bonus` degraus
 * (dificuldade Normal/Difícil), sempre dentro do topo do personagem.
 */
export function enemyCard(charId: string, target: number, bonus = 0): CardInstance {
  const def = getChar(charId);
  // v0.79.0: piso = primeiro degrau da escala em que a raridade mínima aparece; topo = a raridade máxima
  const lo = rarityFloorStep(def.minStars);
  const hi = stepIndex(def.maxStars, 2);
  // v0.67.1: o bônus de dificuldade soma ao degrau da fase (não ao piso da carta): um Lendário no Normal fica Lendário
  const g = Math.min(hi, Math.max(lo, Math.floor(target) + Math.max(0, Math.floor(bonus))));
  return { charId, ...fromStepIndex(g) };
}

/**
 * v0.67.1: Normal e Difícil sobem a raridade das cartas inimigas até Lendário e Mítico. Quem não chega à raridade
 * da fase (raridade máxima abaixo dela) dá lugar a um personagem que chega, de preferência da raça da região —
 * sempre o mesmo para a mesma fase (sorteio fixo). O Comandante (1ª carta) fica.
 */
export function poolAtRarity(i: number, pool: string[], r: number): string[] {
  const races = i < STAGES_PER_REGION ? [] : REGIONS[regionOf(i + 1) - 1].races;
  const st = { seed: 15485863 * (i + 1) + r };
  const cand = shuffle(PLAYABLE.filter((d) => d.minStars <= r && d.maxStars >= r && !pool.includes(d.id)).map((d) => d.id), st).sort(
    (a, b) => (races.includes(getChar(b).race) ? 1 : 0) - (races.includes(getChar(a).race) ? 1 : 0),
  );
  return pool.map((id, k) => (k === 0 || getChar(id).maxStars >= r ? id : (cand.shift() ?? id)));
}

/**
 * v0.75.0 (pedido do jogador): as cartas do rival não sobem de raridade todas juntas. Em volta do degrau da fase, as
 * primeiras cartas (o Comandante à frente) ficam até 1 degrau acima e as últimas até 1 abaixo; a média continua sendo o
 * degrau da fase. Assim a troca de raridade (Incomum → Raro…) chega aos poucos, ao longo de várias fases.
 */
// v0.79.0: sem "+" e "++", cada raridade ocupa 3 degraus da escala; espalhar ±1,5 faz a troca de raridade chegar aos
// poucos (antes ±1 bastava, porque cada degrau mudava os números)
export const ENEMY_STEP_SPREAD = 1.5;
export const spreadStep = (s: number, k: number, n: number) => Math.round(s + ENEMY_STEP_SPREAD - (2 * ENEMY_STEP_SPREAD * (k + 0.5)) / Math.max(1, n));

/** v0.75.0: raridade dos feitiços do rival pelo degrau da fase (v0.79.0: Comum até o Raro; Raro no Épico; Épico no Lendário+). */
export const enemySpellStars = (step: number) => (step < 9 ? 1 : step < 12 ? 3 : 4);

/** Baralho da IA na fase `i`: os personagens da fase (v0.33.0: 3 a 10) com 3 cópias (no degrau da fase + `bonus`) e os feitiços da fase com 2 cópias. */
export function enemyDeckFor(i: number, target = WORLD_STEPS[i], spellIds = WORLD_SPELLS[i], bonus = 0, poolOverride?: string[]): CardInstance[] {
  // v0.39.0: fases 11–100 (regiões 2–10) com os baralhos gerados em `worldPlan`
  const base = poolOverride ?? (i < POOLS.length ? POOLS[i] : worldPlan().pools[i - POOLS.length]);
  const pool = bonus > 0 ? poolAtRarity(i, base, fromStepIndex(Math.floor(target + bonus)).stars) : base;
  if (new Set(pool).size !== pool.length || pool.length > DECK_SLOTS) throw new Error(`Fase ${i + 1}: a IA precisa de até ${DECK_SLOTS} personagens diferentes`);
  const frac = target - Math.floor(target);
  // degrau quebrado: espalha o degrau a mais entre as cartas (k-ésima carta sobe quando a conta "vira")
  // v0.75.0: da região 2 em diante, degraus espalhados em volta do da fase (região 1 ajustada à mão)
  const deck = pool.map((charId, k) => enemyCard(charId, i >= POOLS.length ? spreadStep(target, k, pool.length) : Math.floor(target) + (Math.floor((k + 1) * frac) > Math.floor(k * frac) ? 1 : 0), bonus));
  // v0.67.1: no Normal/Difícil a troca de personagens pode tirar o conjurador — o feitiço sai do baralho
  const castable = (sid: string) => getSpell(sid).categories.some((k) => pool.some((id) => getChar(id).category === k));
  const spells = spellIds.filter((sid) => bonus <= 0 || castable(sid)).map((sid) => {
    if (!getSpell(sid).categories.some((k) => pool.some((id) => getChar(id).category === k))) throw new Error(`Fase ${i + 1}: ${sid} sem conjurador`);
    return { charId: sid, stars: enemySpellStars(target + Math.max(0, bonus)), copies: ENEMY_SPELL_COPIES };
  });
  return [...deck, ...spells];
}

/**
 * v0.73.1 (pedido do jogador) — o baralho do rival com `size` cartas (o limite do baralho do jogador agora).
 * Diminuir: até size/5 cópias de feitiço (na ordem do baralho), o resto com os personagens na ordem (o Comandante
 * primeiro), 3 cópias cada; o último fica com o que sobrar. Aumentar: completa as cópias até 3 e depois põe personagens
 * novos no degrau do personagem do meio do baralho (sempre os mesmos para o mesmo baralho).
 */
export function fitDeckSize(deck: CardInstance[], size: number): CardInstance[] {
  const n = Math.max(1, Math.floor(size));
  const isSp = (c: CardInstance) => c.charId.startsWith('f-');
  const chars = deck.filter((c) => !isSp(c));
  if (!chars.length) return deck;
  const out: CardInstance[] = [];
  let spellRoom = Math.floor(n / 5);
  for (const c of deck.filter(isSp)) {
    const k = Math.min(copiesOf(c), spellRoom);
    if (k < 1) break;
    out.push({ ...c, copies: k });
    spellRoom -= k;
  }
  let room = n - out.reduce((t, c) => t + copiesOf(c), 0);
  const picked: CardInstance[] = [];
  for (const c of chars) {
    if (room <= 0) break;
    const k = Math.min(MAX_COPIES, room);
    picked.push({ ...c, copies: k });
    room -= k;
  }
  if (room > 0) {
    const mid = chars[Math.floor(chars.length / 2)];
    const g = stepIndex(mid.stars, Number(mid.plus ?? 0));
    const used = new Set(deck.map((c) => c.charId));
    const st = { seed: deck.reduce((h, c) => (h * 31 + c.charId.length * 7 + c.charId.charCodeAt(0)) % 1000003, 17) };
    const cand = shuffle(PLAYABLE.filter((d) => !used.has(d.id) && rarityFloorStep(d.minStars) <= g && stepIndex(d.maxStars, 2) >= g).map((d) => d.id), st);
    for (const id of cand) {
      if (room <= 0) break;
      const k = Math.min(MAX_COPIES, room);
      picked.push({ ...enemyCard(id, g), copies: k });
      room -= k;
    }
  }
  return [...picked, ...out];
}

/**
 * v0.37.0 — nível da IA inimiga por fase no Fácil (0 = simples, 1–3 = esperta: pensa mais turnos à frente).
 * As primeiras fases ficam com a IA simples; Normal e Difícil somam +1 e +2 (até 3), em adventure.ts.
 */
/** v0.71.0: IA simples em toda a região 1 do Fácil (até a v0.70: 0, 0, 0, 1, 1, 1, 2, 2, 2, 3 — base do Normal e do Difícil). */
export const STAGE_AI = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
export const STAGE_AI_V37 = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3];

/**
 * Orbes da região 1 (v0.22.0: o antigo 📜 vira Orbes Comuns; 💎 e 🔮 viravam Orbes Incomuns). v0.79.0: o Orbe Incomum
 * saiu — o mesmo XP vem em Orbes Raros (o resto em Comuns).
 */
function region1Orbs(i: number): OrbBag {
  const oldIncomum = Math.round(((1 + Math.floor(i / 2)) * 400 + (i >= 5 ? 1500 : 0)) / 250) * 250;
  const raro = Math.floor(oldIncomum / 400);
  return { orbe1: 4 + i * 2 + Math.round((oldIncomum - raro * 400) / 100), ...(raro > 0 ? { orbe3: raro } : {}) };
}

export const STAGES: Stage[] = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  enemyHeroHp: heroHp(enemyLeaderHp(i)),
  enemyDeck: enemyDeckFor(i, ENEMY_STEPS[i], ENEMY_SPELLS[i]),
  // v0.22.0: mesmo XP de antes em Orbes — o antigo 📜 (4 + 2i) vira Orbes Comuns; 💎 (1 + i/2) e 🔮 (fase 6+) viram Orbes Incomuns
  rewards: { essencias: 6 + i * 3, orbs: region1Orbs(i) },
  unlock: STAGE_PACKS ? UNLOCKS[i + 1] : undefined,
  pack: STAGE_PACKS ? stagePack(i + 1) : [],
  aiLevel: STAGE_AI[i],
}));

/** Vida do Comandante do jogador no nível 1 (v0.13: sobe com o nível do Comandante — ver leaders.ts). */
export const PLAYER_HERO_HP = heroHp(LEADER_HP[0]);

/**
 * v0.28.0 — Comandante inimigo de cada fase (só a arte; a vida continua `enemyHeroHp`). Fases 1 a 9: o personagem
 * mais forte do baralho da fase (no Fácil) que ainda NÃO foi Comandante de uma fase anterior, então nenhum se repete.
 * A fase 10 é o minotauro de sempre (`null`). O Comandante do jogador não muda.
 * v0.38.0: só personagens com recorte limpo (commanders.ts) — a Nyx (redemoinho cortado) e o Zarek (buraco negro cortado)
 * deixaram de ser Comandantes; entram os seguintes mais fortes do baralho.
 */
export const STAGE_COMMANDERS: (string | null)[] = (() => {
  const used = new Set<string>();
  return STAGES.map((st, i) => {
    if (i === STAGES.length - 1) return null;
    const best = st.enemyDeck
      .filter((c) => !c.charId.startsWith('f-') && isCleanCommander(c.charId) && !used.has(c.charId))
      .sort((a, b) => cardPower(b) - cardPower(a) || a.charId.localeCompare(b.charId))[0];
    used.add(best.charId);
    return best.charId;
  });
})();

/** Carta do Comandante inimigo da fase (na raridade em que ele está no baralho dessa dificuldade), ou `null` = minotauro. */
export function stageCommander(stage: Pick<Stage, 'id' | 'enemyDeck'>): CardInstance | null {
  const id = stage.id >= 1 ? WORLD_COMMANDERS[stage.id - 1] : [...stage.enemyDeck].filter((c) => isCleanCommander(c.charId)).sort((a, b) => cardPower(b) - cardPower(a))[0]?.charId;
  // v0.67.2: no Normal/Difícil o baralho é outro — sem o Comandante da fase, vai o mais forte com recorte limpo
  if (!id) return null; // minotauro
  return stage.enemyDeck.find((c) => c.charId === id) || [...stage.enemyDeck].filter((c) => isCleanCommander(c.charId)).sort((a, b) => cardPower(b) - cardPower(a))[0] || null;
}

// ---------------- v0.39.0: mapa do mundo (regiões 2–10, fases 11–100) ----------------

/**
 * Degrau-alvo das cartas inimigas no Fácil (escada inteira: 0 = Comum … 17 = Mítico++) na fase 1 e na fase 10 de cada
 * região; as fases do meio ficam na reta entre os dois. Índice 0 = região 2. Escolhidos no simulador de longo prazo
 * (scripts/balance/world.ts, 32 jogadores) para a vitória ao chegar cair devagar de região em região:
 * 83 · 77 · 75 · 74 · 69 · 63 · 60 · 58 · 53 · 52% (média de cada região, 1 a 10). As regiões 8–10 têm degrau bem
 * mais alto porque o jogador chega com muitas cartas Lendárias e Míticas do Banner.
 */
export const WORLD_STEP_RANGE: [number, number][] = [
  // v0.67.0: escala nova (raridades bem mais distantes) — recalibrado em scripts/balance/world.ts (STEPS)
  [0.5, 1.5],
  [1.5, 3],
  [2.3, 3.3],
  [2.8, 4.2],
  [4, 5.5],
  [5.5, 7],
  [6.5, 8],
  [8, 9.5],
  [9.5, 11],
];
/** Vida do Comandante inimigo na fase 1 e na fase 10 de cada região (índice 0 = região 2). */
// v0.62.0 (balanceamento v2.0): escala enxuta — antes 50–70 (região 2) … 130–160 (região 10)
export const WORLD_HP_RANGE: [number, number][] = [
  [24, 36], // v0.73.0: região 2 mais leve no começo (antes 32–40)
  [34, 42],
  [36, 44],
  [38, 46],
  [40, 48],
  [42, 50],
  [44, 52],
  [46, 54],
  [48, 56],
];
/** XP dos Orbes de cada região em relação à fase de mesmo número da região 1 (multiplica por isto a cada região). */
export const WORLD_XP_GROWTH = 2;
/** Feitiços que a IA pode receber nas regiões novas (só os que miram um alvo ou uma fileira). */
const WORLD_SPELL_POOL = ['f-raio', 'f-tremor', 'f-muralha', 'f-cura', 'f-bola-fogo', 'f-anjo', 'f-chuva', 'f-flecha-veneno', 'f-veneno', 'f-investida', 'f-giratoria', 'f-sombras'];

/** Nível da IA nas regiões novas (Fácil): sobe dentro da região e de região em região; da região 6 em diante, sempre 3. */
export const worldAiLevel = (region: number, local: number) => Math.max(1, Math.min(3, Math.floor(1 + (region - 2) * 0.5 + (local - 1) / 4.5)));

const lerp = ([a, b]: [number, number], local: number) => a + ((b - a) * (local - 1)) / (STAGES_PER_REGION - 1);
// v0.79.0: raridade das cartas num degrau da escala (até 5 Comum; depois a cada 3 degraus)
const rarityOfStep = (t: number) => fromStepIndex(Math.floor(t)).stars;
/** O personagem chega à raridade `r` (começa nela ou abaixo e termina nela ou acima)? */
const fits = (id: string, r: number) => getChar(id).minStars <= r && getChar(id).maxStars >= r;

/**
 * v0.60.0: Comandantes escolhidos à mão para combinar com a ARENA da fase (só onde o sorteado destoava muito do
 * cenário, ex.: a caveira costurada na Ponte de Arco-Íris). Fase global → personagem (precisa ter recorte limpo).
 * Só troca o Comandante (o resto do baralho fica igual). Vale se o personagem chega a 1 raridade da fase (a carta fica
 * no degrau mais perto); senão, fica o sorteado.
 */
/**
 * v0.63.0: fases em que o Comandante escolhido à mão entrou de fato. Quando a raridade da carta não combina mais com a
 * fase (trocas de raridade da v0.63.0), a fase fica com o Comandante padrão do sorteio, sem repetir na região.
 */
export const OVERRIDE_APPLIED = new Set<number>();
export const COMMANDER_OVERRIDE: Record<number, string> = {
  14: 'cryo6', // Gruta da Maré Baixa (cristais gelados)
  16: 'lethe', // Baía das Sereias de Pedra (barqueira no barco)
  20: 'suri', // Santuário do Coral Rubro (espírito do mar)
  23: 'fenra', // Rio das Piranhas de Jade (fera da selva)
  28: 'bufo', // Lagoa dos Sapos Gigantes (sapo)
  29: 'mei', // Árvore-Mãe Ancestral (lótus, espírito da natureza)
  30: 'kuro', // Coração da Selva (fera noturna da selva)
  32: 'akemi', // Caravana Perdida (guerreira viajante)
  33: 'sayuri', // Mar de Areia Cantante (dança com leques)
  38: 'thane', // Cemitério de Colossos (cavaleiro caído no cavalo esqueleto)
  40: 'ivra', // Trono do Faraó de Âmbar (rainha no trono)
  47: 'bram', // Forja do Gigante (anão da bigorna)
  49: 'kael', // Caldeira Adormecida (fogo)
  50: 'ryuji', // Cume do Primeiro Raio (punho de tempestade)
  55: 'ghor', // Mangue dos Ossos (abominação)
  56: 'pira', // Capela Afundada (vela fúnebre)
  58: 'nocturna', // Torre do Corvo Branco (bruxa vampira)
  64: 'vex4', // Arsenal Silencioso (soldado ciborgue)
  66: 'spike11', // Torre de Vapor (robô de pistão)
  67: 'sentinel0', // Fábrica de Sentinelas (sentinela)
  69: 'halo8', // Sala do Relojoeiro (androide reparadora)
  70: 'bastion2', // Coração Mecânico (robô pesado)
  72: 'tiberius', // Biblioteca Suspensa (mago das runas)
  73: 'sylith', // Jardim de Cristal (tecelã de luz)
  74: 'aethra', // Observatório Arcano (feiticeira dos cristais)
  76: 'aurel', // Ponte de Arco-Íris (anjo de luz)
  80: 'selene', // Torre do Arquimago (maga da lua)
  84: 'spindra', // Nave-Colmeia (aranha)
  85: 'brakk', // Nebulosa Carmesim (couraça de meteoro)
  86: 'vesna', // Planeta de Gelo Negro (senhora do inverno)
  87: 'phase3', // Portal Quântico (salto quântico)
  89: 'nhyra', // Horizonte de Eventos (fantasma estelar)
  92: 'rhazor', // Ponte de Lava (fera)
  93: 'hayato', // Salão dos Ancestrais (mestre ancião)
  99: 'aegis', // Vigília do Último Guardião (guardião)
  100: 'brakk', // Despertar do Dragão Eterno (homem-dragão)
};

interface WorldPlan {
  pools: string[][];
  spells: string[][];
  commanders: string[];
}
let plan: WorldPlan | null = null;
/**
 * Baralhos, feitiços e Comandantes das fases 11–100 (gerados uma vez, sempre iguais). Cada fase tem 10 personagens
 * diferentes: o Comandante, depois os personagens que chegam à raridade da fase com a raça da região e o resto de
 * qualquer raça. O Comandante tem recorte limpo (commanders.ts), não se repete dentro da região e só volta a aparecer
 * no mundo quando todos os recortes limpos que servem para a raridade já foram usados (o que foi usado há mais tempo).
 */
export function worldPlan(): WorldPlan {
  if (plan) return plan;
  const all = PLAYABLE.map((d) => d.id);
  const clean = Object.keys(COMMANDER_LOOK).filter((id) => all.includes(id));
  const lastUsed = new Map<string, number>();
  STAGE_COMMANDERS.forEach((id, i) => id && lastUsed.set(id, i));
  const pools: string[][] = [];
  const spells: string[][] = [];
  const commanders: string[] = [];
  for (let i = POOLS.length; i < WORLD_STAGE_COUNT; i++) {
    const region = regionOf(i + 1);
    const local = localOf(i + 1);
    const races = REGIONS[region - 1].races;
    const r = rarityOfStep(lerp(WORLD_STEP_RANGE[region - 2], local));
    const st = { seed: 7919 * (i + 1) };
    const inRegion = new Set(local > 1 ? commanders.slice(commanders.length - (local - 1)) : []);
    // Comandante: recorte limpo, chega à raridade da fase, ainda não usado nesta região; prefere o que nunca foi usado
    // (ou foi usado há mais tempo) e a raça da região
    // (quem nunca foi Comandante vale mais do que a raça da região; quem termina 1 raridade abaixo da fase ainda serve)
    const reach = (id: string) => (fits(id, r) ? 0 : getChar(id).maxStars >= prevRarity(r) && getChar(id).minStars <= r ? 50 : 1000);
    const score = (id: string) => reach(id) + (races.includes(getChar(id).race) ? 0 : 20) + (lastUsed.has(id) ? 100 + lastUsed.get(id)! / 1000 : 0);
    const cmd = shuffle(clean.filter((id) => !inRegion.has(id)), st).sort((a, b) => score(a) - score(b))[0];
    commanders.push(cmd);
    lastUsed.set(cmd, i);
    // o resto do baralho: quem chega à raridade. v0.75.0 (Balanceamento v3) — 3 formas, pela fase da região:
    // fases 1, 4, 7 e 10 = uma raça só (a do Comandante, completando com outras se faltar); 2, 5 e 8 = raça predominante
    // (até 7 da região); 3, 6 e 9 = misto (no máximo 2 de cada raça)
    const others = shuffle(all.filter((id) => id !== cmd && fits(id, r)), st);
    const form = local % 3 === 1 ? 'pura' : local % 3 === 2 ? 'predominante' : 'mista';
    let mine: string[];
    if (form === 'pura') mine = others.filter((id) => getChar(id).race === getChar(cmd).race);
    else if (form === 'predominante') mine = others.filter((id) => races.includes(getChar(id).race)).slice(0, 7);
    else {
      const per = new Map<string, number>([[getChar(cmd).race, 1]]);
      mine = others.filter((id) => {
        const k = getChar(id).race;
        const n = per.get(k) ?? 0;
        per.set(k, n + 1);
        return n < 2;
      });
    }
    const rest = others.filter((id) => !mine.includes(id));
    const pool = [cmd, ...mine, ...rest].slice(0, DECK_SLOTS);
    if (pool.length < DECK_SLOTS) pool.push(...shuffle(all.filter((id) => !pool.includes(id)), st).slice(0, DECK_SLOTS - pool.length));
    pools.push(pool);
    // feitiços: 1 nas fases 3 e 6, 2 nas fases 9 e 10 (sempre com conjurador no baralho)
    const n = local === 3 || local === 6 ? 1 : local >= 9 ? 2 : 0;
    const castable = shuffle(WORLD_SPELL_POOL, st).filter((sid) => getSpell(sid).categories.some((k) => pool.some((id) => getChar(id).category === k)));
    spells.push(castable.slice(0, n));
  }
  // v0.60.0: troca só o Comandante pelo escolhido à mão (o resto do baralho e o sorteio das outras fases não mudam)
  for (const [k, want] of Object.entries(COMMANDER_OVERRIDE)) {
    const i = Number(k) - 1 - POOLS.length;
    if (i < 0 || !clean.includes(want)) continue;
    const region = regionOf(i + POOLS.length + 1);
    const r = rarityOfStep(lerp(WORLD_STEP_RANGE[region - 2], localOf(i + POOLS.length + 1)));
    if (getChar(want).minStars > nextRarity(r) || getChar(want).maxStars < prevRarity(r)) continue;
    const casts = (p: string[]) => spells[i].every((sid) => getSpell(sid).categories.some((c) => p.some((id) => getChar(id).category === c)));
    const at = pools[i].indexOf(want);
    let pool: string[] | undefined;
    if (at > 0) {
      pool = [...pools[i]];
      [pool[0], pool[at]] = [pool[at], pool[0]];
    } else if (at < 0) {
      // fora do baralho: entra na frente e sai uma carta do fim (a primeira que mantém conjurador para os feitiços);
      // o Comandante sorteado continua no baralho como carta comum
      for (let out = pools[i].length - 1; out >= 0 && !pool; out--) {
        const p = [want, ...pools[i].filter((_, k) => k !== out)].slice(0, DECK_SLOTS);
        if (casts(p)) pool = p;
      }
    } else pool = pools[i];
    if (!pool) continue;
    pools[i] = pool;
    commanders[i] = want;
    OVERRIDE_APPLIED.add(Number(k));
  }
  // um escolhido à mão pode ter sido sorteado em outra fase da mesma região: essa outra fase troca de Comandante
  // por outro personagem do próprio baralho (recorte limpo, ainda não usado na região)
  for (let i = 0; i < commanders.length; i++) {
    const g = i + POOLS.length;
    if (OVERRIDE_APPLIED.has(g + 1)) continue;
    const start = Math.floor(g / STAGES_PER_REGION) * STAGES_PER_REGION - POOLS.length;
    const others = new Set(commanders.slice(Math.max(0, start), start + STAGES_PER_REGION).filter((_, k) => Math.max(0, start) + k !== i));
    if (!others.has(commanders[i])) continue;
    const alt = pools[i].find((id) => clean.includes(id) && !others.has(id));
    if (!alt) continue;
    const pool = [...pools[i]];
    const at = pool.indexOf(alt);
    [pool[0], pool[at]] = [pool[at], pool[0]];
    pools[i] = pool;
    commanders[i] = alt;
  }
  plan = { pools, spells, commanders };
  return plan;
}

/** Degrau-alvo das cartas inimigas em cada uma das 100 fases (Fácil). */
export const WORLD_STEPS: number[] = Array.from({ length: WORLD_STAGE_COUNT }, (_, i) =>
  // v0.70.0: as 100 fases do Fácil vêm da escada calibrada (antes as 10 primeiras ficavam fixas em ENEMY_STEPS)
  LADDER_STEPS.facil?.[i] ?? (i < ENEMY_STEPS.length ? ENEMY_STEPS[i] : lerp(WORLD_STEP_RANGE[regionOf(i + 1) - 2], localOf(i + 1))),
);
/** Curva do Fácil de antes da v0.67.4 (base da escada do Normal e do Difícil). */
export const WORLD_STEPS_V673: number[] = Array.from({ length: WORLD_STAGE_COUNT }, (_, i) => (i < ENEMY_STEPS.length ? ENEMY_STEPS[i] : lerp(WORLD_STEP_RANGE[regionOf(i + 1) - 2], localOf(i + 1))));
/** Feitiços da IA em cada uma das 100 fases. */
export const WORLD_SPELLS: string[][] = Array.from({ length: WORLD_STAGE_COUNT }, (_, i) => (i < ENEMY_SPELLS.length ? ENEMY_SPELLS[i] : worldPlan().spells[i - ENEMY_SPELLS.length]));

/** Orbes da recompensa no Fácil das fases 11–100: o XP da fase de mesmo número da região 1 × WORLD_XP_GROWTH^(região−1), em Orbes de raridade maior a cada 2 regiões (60% numa raridade e 40% na de cima). */
export const regionOrbTier = (region: number) => Math.min(5, 1 + Math.ceil((region - 1) / 2));
function worldRewards(i: number): Stage['rewards'] {
  const region = regionOf(i + 1);
  const base = STAGES[localOf(i + 1) - 1].rewards;
  const xp = bagXp(base.orbs) * Math.pow(WORLD_XP_GROWTH, region - 1);
  const t = regionOrbTier(region);
  // v0.79.0: sem Orbe Incomum (vira o Raro); se as duas raridades caírem no mesmo Orbe, as quantidades somam
  const lo = orbOf(t), hi = orbOf(t + 1 === 2 ? 3 : t + 1);
  const orbs: OrbBag = {};
  orbs[lo] = (orbs[lo] ?? 0) + Math.max(1, Math.round((xp * 0.6) / orbXp(lo)));
  orbs[hi] = (orbs[hi] ?? 0) + Math.max(1, Math.round((xp * 0.4) / orbXp(hi)));
  return { essencias: 6 + i * 3, orbs };
}

/** As 100 fases do mundo (as 10 primeiras são `STAGES`, a região 1). */
export const WORLD_STAGES: Stage[] = [
  ...STAGES,
  ...Array.from({ length: WORLD_STAGE_COUNT - STAGES.length }, (_, k): Stage => {
    const i = STAGES.length + k;
    const region = regionOf(i + 1);
    const local = localOf(i + 1);
    return {
      id: i + 1,
      name: WORLD_NAMES[region - 2][local - 1],
      enemyHeroHp: heroHp(Math.round(lerp(WORLD_HP_RANGE[region - 2], local))),
      enemyDeck: enemyDeckFor(i),
      rewards: worldRewards(i),
      pack: [],
      aiLevel: worldAiLevel(region, local),
    };
  }),
];
/** Fase pelo número global (1 a 100). */
export const getStage = (stageId: number): Stage => WORLD_STAGES[stageId - 1];

/** Comandante de cada uma das 100 fases (`null` = minotauro, só na fase 10). */
export const WORLD_COMMANDERS: (string | null)[] = [...STAGE_COMMANDERS, ...worldPlan().commanders];
