/**
 * v0.20.0 — Aventura: dificuldades (Fácil, Normal, Difícil) e limite diário por fase (lógica pura, sem DOM).
 *
 * - As 3 dificuldades têm as MESMAS 10 fases. O Fácil é a campanha de sempre; Normal e Difícil usam os mesmos
 *   baralhos inimigos com as cartas em degraus mais altos e, quando configurado, 1 ou 2 cartas trocadas.
 *   Os números ainda são provisórios (o ajuste fino da dificuldade vem depois).
 * - Cada dificuldade tem o próprio progresso. v0.28.0: a fase N do Normal abre com a fase N do Fácil e a N−1 do Normal (Difícil igual).
 * - v0.21.0: ⭐ estrelas por fase e dificuldade (3 objetivos; v0.28.0: vencer + 2 objetivos da fase); o Repetir só fica liberado com 3 ⭐.
 * - Limite diário por fase e dificuldade: DAILY_LIMIT vezes por dia. Gastam 1: cada "Repetir" e cada vitória em
 *   fase já vencida. A primeira vitória e as derrotas não gastam. Volta à meia-noite de Brasília (UTC−3).
 */
import { LADDER_STEPS } from './ladderSteps';
import { ENEMY_HERO_HP_V62, ENEMY_SPELL_COPIES, enemySpellStars, STAGE_AI_V37, WORLD_SPELLS, WORLD_STEPS, WORLD_STEPS_V673, enemyCard, enemyDeckFor, spreadStep, getStage, regionOrbTier, type Stage } from './campaign';
import { heroHp } from './leaders';
import { HARD_DECKS } from './hardDecks';
import { getChar } from './characters';
import { getSpell } from './spells';
import { STAGES_PER_REGION, localOf, regionOf } from './world';
import type { CardInstance } from './types';
import { bagXp, orbXp, type OrbBag, type XpItemId } from './progression';
import { stageGearDrop } from './gear';
import { spellsAt } from './spells';

export type Difficulty = 'facil' | 'normal' | 'dificil';
export const DIFFICULTIES: Difficulty[] = ['facil', 'normal', 'dificil'];
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
export const DIFFICULTY_ICON: Record<Difficulty, string> = { facil: '🟢', normal: '🟡', dificil: '🔴' };

export interface DifficultyRule {
  /** v0.23.0: degraus a mais em TODAS as cartas inimigas (limitado ao topo de cada personagem). Até a v0.22.0: níveis (+3 / +6). */
  stepBonus: number;
  /** trocas de personagem por fase (índice 0 = fase 1): [sai, entra] */
  swaps: Record<number, [string, string][]>;
}

/** Provisório: o ajuste fino de cada dificuldade será feito depois. */
export const DIFFICULTY_RULES: Record<Difficulty, DifficultyRule> = {
  facil: { stepBonus: 0, swaps: {} },
  normal: { stepBonus: 1, swaps: {} },
  dificil: { stepBonus: 2, swaps: {} },
};

/**
 * v0.67.2: ESCADA de dificuldade pelo mundo inteiro (pedido do jogador). Dificuldade = degrau das cartas inimigas.
 * - Fácil: a curva de sempre (fase 1 a 100).
 * - Normal k = dificuldade da Fácil (5 + 2·(k − 1)): a Normal 1 é a Fácil 5, a Normal 2 é a Fácil 7, …
 * - Difícil k = dificuldade da Normal (5 + 2·(k − 1)) = Fácil (13 + 4·(k − 1)).
 * Depois da Fácil 100 a curva continua subindo até Mítico+ (degrau 16) na última fase do Difícil.
 */
/** Topo da escada (último Difícil): Mítico+ (degrau 16). Com 17 o fim do Difícil ficava quase impossível no simulador. */
export const LADDER_TOP = 16;
export function easyCurve(x: number): number {
  if (x <= 10) return Math.max(0, (x - 1) / 9);
  if (x <= 100) return WORLD_STEPS_V673[Math.round(x) - 1];
  return Math.min(LADDER_TOP, WORLD_STEPS_V673[99] + ((LADDER_TOP - WORLD_STEPS_V673[99]) * (x - 100)) / 309);
}
export function ladderStep(diff: Difficulty, stageId: number): number {
  const k = Math.min(100, Math.max(1, stageId));
  if (diff === 'facil') return WORLD_STEPS[k - 1];
  const t = LADDER_STEPS[diff]; // v0.67.4: escada calibrada pela vitória ao chegar
  if (t) return t[k - 1];
  return easyCurve(diff === 'normal' ? 5 + 2 * (k - 1) : 13 + 4 * (k - 1));
}

/**
 * v0.67.2: baralho inimigo do Normal/Difícil — escolhido na tabela gerada por simulação (hardDecks.ts): na faixa do
 * degrau da fase, os baralhos vão do mais fraco ao mais forte; a fase pega o da força que a escada pede e nunca um
 * quase igual (7+ cartas em comum) aos 3 anteriores nem um repetido nas últimas 10 fases da mesma dificuldade.
 */
let hardPlan: Record<'normal' | 'dificil', string[][]> | null = null;
export function hardDeckIds(diff: 'normal' | 'dificil', stageId: number): string[] {
  if (!hardPlan) {
    hardPlan = { normal: [], dificil: [] };
    for (const d of ['normal', 'dificil'] as const) {
      const chosen: string[][] = [];
      for (let k = 1; k <= 100; k++) {
        const s = ladderStep(d, k);
        const b = Math.max(0, Math.min(17, Math.floor(s)));
        const list = HARD_DECKS[b] ?? [];
        if (!list.length) {
          chosen.push([]);
          continue;
        }
        const want = Math.round((s - b) * (list.length - 1));
        const same = (a: string[], c: string[]) => a.filter((id) => c.includes(id)).length;
        const ok = (ids: string[]) => chosen.slice(-3).every((c) => same(c, ids) < 7) && !chosen.slice(-10).some((c) => same(c, ids) === 10);
        const order = list.map((_, j) => j).sort((x, y) => Math.abs(x - want) - Math.abs(y - want) || y - x);
        const pick = order.find((j) => ok(list[j].ids)) ?? want;
        chosen.push(list[pick].ids);
      }
      hardPlan[d] = chosen;
    }
  }
  return hardPlan[diff][Math.min(100, Math.max(1, stageId)) - 1];
}

/** A fase `stageId` na dificuldade escolhida (mesmo nome e recompensa; v0.67.2: baralho da escada de dificuldade). */
export function stageFor(stageId: number, diff: Difficulty): Stage {
  if (diff === 'facil') return getStage(stageId);
  return hardStageAt(stageId, diff, ladderStep(diff, stageId), hardDeckIds(diff, stageId));
}

/** Baralho da faixa do degrau `s` na posição que ele pede (sem o filtro de repetição; usado na calibração). */
export function hardIdsAt(s: number): string[] {
  const b = Math.max(0, Math.min(17, Math.floor(s)));
  const list = HARD_DECKS[b] ?? [];
  return list.length ? list[Math.round((s - b) * (list.length - 1))].ids : [];
}

/** Fase do Normal/Difícil com as cartas inimigas no degrau `s` (v0.67.4: separado para a calibração). */
export function hardStageAt(stageId: number, diff: 'normal' | 'dificil', s: number, ids: string[] = hardIdsAt(s)): Stage {
  const i = stageId - 1;
  // v0.71.0: o começo do Fácil ficou mais leve; o Normal e o Difícil continuam com a vida e a IA de antes na região 1
  const base0 = getStage(stageId);
  const base = i < STAGE_AI_V37.length ? { ...base0, enemyHeroHp: heroHp(ENEMY_HERO_HP_V62[i]), aiLevel: STAGE_AI_V37[i] } : base0;
  if (!ids.length) return { ...base, enemyDeck: enemyDeckFor(i, s, WORLD_SPELLS[i], 0), aiLevel: Math.min(3, (base.aiLevel ?? 0) + (diff === 'normal' ? 1 : 2)) };
  // v0.75.0: degraus espalhados em volta do da fase (a raridade sobe aos poucos)
  const deck: CardInstance[] = ids.map((id, k) => ({ ...enemyCard(id, spreadStep(s, k, ids.length)), copies: 3 }));
  const casts = (sid: string) => getSpell(sid).categories.some((c) => ids.some((id) => getChar(id).category === c));
  for (const sid of WORLD_SPELLS[i].filter(casts)) deck.push({ charId: sid, stars: enemySpellStars(s), copies: ENEMY_SPELL_COPIES });
  for (const [out, inn] of DIFFICULTY_RULES[diff].swaps[i] ?? []) {
    const j = deck.findIndex((c) => c.charId === out);
    if (j >= 0 && !deck.some((c) => c.charId === inn)) deck[j] = { ...deck[j], charId: inn };
  }
  return { ...base, enemyDeck: deck, aiLevel: Math.min(3, (base.aiLevel ?? 0) + (diff === 'normal' ? 1 : 2)) };
}

// ---------- progresso por dificuldade ----------

/** Fases vencidas em cada dificuldade (o Fácil é o `cleared` de sempre). */
export interface AdventureProgress {
  cleared: number[];
  clearedDiff?: Partial<Record<Exclude<Difficulty, 'facil'>, number[]>>;
}

export const clearedIn = (p: AdventureProgress, diff: Difficulty): number[] => (diff === 'facil' ? p.cleared : (p.clearedDiff?.[diff] ?? []));
export const isCleared = (p: AdventureProgress, diff: Difficulty, stageId: number) => clearedIn(p, diff).includes(stageId);

export function markCleared(p: AdventureProgress, diff: Difficulty, stageId: number) {
  if (isCleared(p, diff, stageId)) return;
  if (diff === 'facil') p.cleared.push(stageId);
  else ((p.clearedDiff ??= {})[diff] ??= []).push(stageId);
}

/**
 * v0.28.0: a fase N do Normal abre quando a fase N foi vencida no Fácil E a fase N−1 foi vencida no Normal
 * (a fase 1, só com a fase 1 do Fácil). O Difícil funciona igual em relação ao Normal.
 * Até a v0.27.0: o Normal inteiro abria só ao vencer a fase 10 no Fácil.
 */
export function stageUnlocked(p: AdventureProgress, diff: Difficulty, stageId: number): boolean {
  const k = DIFFICULTIES.indexOf(diff);
  if (k > 0 && !isCleared(p, DIFFICULTIES[k - 1], stageId)) return false;
  return stageId === 1 || isCleared(p, diff, stageId - 1);
}

/** A dificuldade está liberada? (a fase 1 dela está liberada: Fácil sempre; Normal/Difícil com a fase 1 da anterior) */
export const difficultyUnlocked = (p: AdventureProgress, diff: Difficulty) => stageUnlocked(p, diff, 1);

/** v0.39.0: a região está liberada na dificuldade? (a fase 1 dela: região 1 como antes; região N+1 com a fase 10 da região N vencida) */
export const regionUnlocked = (p: AdventureProgress, diff: Difficulty, region: number) => stageUnlocked(p, diff, (region - 1) * STAGES_PER_REGION + 1);

// ---------- limite diário ----------

/** v0.68.0: 10 (antes 5). */
export const DAILY_LIMIT = 10;
/** Brasília não tem horário de verão desde 2019: UTC−3 fixo. */
const BRASILIA_OFFSET_MS = 3 * 3600 * 1000;
/** dia de hoje em Brasília, "AAAA-MM-DD" */
export const brasiliaDay = (now = Date.now()) => new Date(now - BRASILIA_OFFSET_MS).toISOString().slice(0, 10);

export interface DailyUse {
  day: string;
  used: Record<string, number>;
}

const dailyKey = (diff: Difficulty, stageId: number) => `${diff}:${stageId}`;

/** Zera as contagens quando o dia (de Brasília) muda. */
export function freshDaily(d: DailyUse | undefined, now = Date.now()): DailyUse {
  const day = brasiliaDay(now);
  return d && d.day === day ? d : { day, used: {} };
}

/** Quantas vezes ainda dá para jogar/repetir a fase hoje. */
export function dailyLeft(d: DailyUse | undefined, diff: Difficulty, stageId: number, now = Date.now()): number {
  return Math.max(0, DAILY_LIMIT - (freshDaily(d, now).used[dailyKey(diff, stageId)] ?? 0));
}

/** Gasta 1 vez da fase hoje. Retorna o registro atualizado (o anterior, se for de outro dia, é trocado). */
export function useDaily(d: DailyUse | undefined, diff: Difficulty, stageId: number, now = Date.now()): DailyUse {
  const cur = freshDaily(d, now);
  const k = dailyKey(diff, stageId);
  cur.used[k] = Math.min(DAILY_LIMIT, (cur.used[k] ?? 0) + 1);
  return cur;
}

/** O jogador pode tocar em Jogar nesta fase? (fase nova: sempre; fase vencida: se ainda houver vezes no dia) */
export function canPlay(p: AdventureProgress, d: DailyUse | undefined, diff: Difficulty, stageId: number, now = Date.now()): boolean {
  if (!stageUnlocked(p, diff, stageId)) return false;
  return !isCleared(p, diff, stageId) || dailyLeft(d, diff, stageId, now) > 0;
}

/** O jogador pode tocar em Repetir nesta fase? (fase com 3 ⭐ nesta dificuldade e com vezes no dia — v0.21.0) */
export const canRepeat = (p: AdventureProgress & StarProgress, d: DailyUse | undefined, diff: Difficulty, stageId: number, now = Date.now()) =>
  isCleared(p, diff, stageId) && starCount(starsOf(p, diff, stageId)) === STAR_COUNT && dailyLeft(d, diff, stageId, now) > 0;

// ---------- v0.21.0: estrelas por fase (v0.28.0: objetivos por fase) ----------

/**
 * v0.28.0: a 1ª ⭐ é sempre vencer. A 2ª e a 3ª são 2 objetivos FIXOS de cada fase em cada dificuldade, da lista:
 * ❤️ vida do Comandante ≥ 50/70/100% · 🃏 usar no máximo 8/10/12 cartas · 🪄 sem feitiços ou com pelo menos 2 ·
 * 💀 derrotar pelo menos 6/8/10 personagens inimigos. Normal e Difícil usam outros objetivos ou números mais apertados.
 * Escolhidos com o simulador (scripts/balance/v28.ts) para todos serem possíveis.
 * Até a v0.27.0: vencer · Comandante com 50% · até 15 turnos, iguais em todas as fases.
 */
export type GoalKind = 'hp' | 'cards' | 'nospell' | 'spells' | 'kills';
export interface StarGoal {
  kind: GoalKind;
  n: number;
}
const G = (kind: GoalKind, n = 0): StarGoal => ({ kind, n });
export const STAGE_GOALS: Record<Difficulty, [StarGoal, StarGoal][]> = {
  // v0.72.5: região 1 do Fácil só com objetivos simples (vida do Comandante e derrotar inimigos)
  facil: [
    [G('hp', 50), G('kills', 3)],
    [G('kills', 3), G('hp', 50)],
    [G('hp', 50), G('kills', 4)],
    [G('kills', 4), G('hp', 70)],
    [G('hp', 50), G('kills', 5)],
    [G('kills', 5), G('hp', 70)],
    [G('hp', 70), G('kills', 6)],
    [G('kills', 6), G('hp', 70)],
    [G('hp', 70), G('kills', 6)],
    [G('kills', 6), G('hp', 70)],
  ],
  normal: [
    [G('hp', 70), G('cards', 10)],
    [G('hp', 100), G('cards', 12)],
    [G('kills', 8), G('nospell')],
    [G('cards', 10), G('hp', 70)],
    [G('kills', 10), G('spells', 2)],
    [G('hp', 70), G('cards', 12)],
    [G('kills', 10), G('nospell')],
    [G('hp', 100), G('cards', 10)],
    [G('kills', 8), G('hp', 70)],
    [G('spells', 2), G('cards', 10)],
  ],
  dificil: [
    [G('hp', 100), G('cards', 8)],
    [G('hp', 100), G('cards', 10)],
    [G('kills', 10), G('cards', 10)],
    [G('cards', 8), G('hp', 100)],
    [G('kills', 10), G('hp', 100)],
    [G('spells', 2), G('cards', 10)],
    [G('kills', 10), G('hp', 100)],
    [G('hp', 100), G('cards', 8)],
    [G('hp', 100), G('spells', 2)],
    [G('hp', 100), G('cards', 8)],
  ],
};

/**
 * v0.39.0: objetivos das fases 11–100, da mesma lista. O par de objetivos gira de fase em fase e os números apertam
 * com a dificuldade e a partir da região 6: ❤️ 50 → 70 → 100% · 🃏 12 → 10 → 8 cartas · 💀 6 → 8 → 10 abates.
 */
const WORLD_GOAL_PAIRS: [GoalKind, GoalKind][] = [
  ['hp', 'cards'],
  ['kills', 'nospell'],
  ['cards', 'hp'],
  ['kills', 'hp'],
  ['spells', 'cards'],
  ['hp', 'nospell'],
  ['kills', 'cards'],
  ['hp', 'spells'],
  ['cards', 'nospell'],
  ['hp', 'kills'],
];
const GOAL_LEVELS: Record<GoalKind, number[]> = { hp: [50, 70, 100], cards: [12, 10, 8], kills: [6, 8, 10], spells: [2, 2, 2], nospell: [0, 0, 0] };
export function worldGoals(diff: Difficulty, stageId: number): [StarGoal, StarGoal] {
  const region = regionOf(stageId);
  const lvl = Math.min(2, DIFFICULTIES.indexOf(diff) + (region >= 6 ? 1 : 0));
  const [a, b] = WORLD_GOAL_PAIRS[(localOf(stageId) - 1 + region) % WORLD_GOAL_PAIRS.length];
  return [G(a, GOAL_LEVELS[a][lvl]), G(b, GOAL_LEVELS[b][lvl])];
}
/** Os 2 objetivos da fase (além de vencer) na dificuldade. */
const rawGoalPair = (diff: Difficulty, stageId: number): [StarGoal, StarGoal] => (stageId <= STAGE_GOALS[diff].length ? STAGE_GOALS[diff][stageId - 1] : worldGoals(diff, stageId));
/**
 * v0.72.5 (pedido do jogador): sem o objetivo de "usar no máximo N cartas" — no começo não dá para escolher o baralho
 * e as fases já são equilibradas. Ele vira "derrotar inimigos" (ou "vida do Comandante", se a fase já pede abates),
 * com o número do mesmo nível.
 */
export const goalPair = (diff: Difficulty, stageId: number): [StarGoal, StarGoal] => {
  const pair = rawGoalPair(diff, stageId);
  const lvl = Math.max(0, GOAL_LEVELS.cards.indexOf(pair.find((g) => g.kind === 'cards')?.n ?? 12));
  return pair.map((g, i) => {
    if (g.kind !== 'cards') return g;
    const other = pair[1 - i].kind;
    const kind: GoalKind = other !== 'kills' ? 'kills' : 'hp';
    return G(kind, GOAL_LEVELS[kind][lvl]);
  }) as [StarGoal, StarGoal];
};

export const goalText = (g: StarGoal): string =>
  g.kind === 'hp'
    ? g.n >= 100
      ? '❤️ Vencer sem o seu Comandante levar dano'
      : `❤️ Vencer com o seu Comandante com ${g.n}% ou mais da vida`
    : g.kind === 'cards'
      ? `🃏 Vencer usando no máximo ${g.n} cartas`
      : g.kind === 'nospell'
        ? '🪄 Vencer sem usar feitiços'
        : g.kind === 'spells'
          ? `🪄 Vencer usando pelo menos ${g.n} feitiços`
          : `💀 Vencer derrotando pelo menos ${g.n} personagens inimigos`;

/** Número de estrelas por fase. */
export const STAR_COUNT = 3;
/** Os 3 objetivos da fase na dificuldade (o 1º é sempre vencer). */
export function starGoals(diff: Difficulty, stageId: number): { kind: 'win' | GoalKind; text: string }[] {
  const pair = goalPair(diff, stageId);
  return [{ kind: 'win', text: 'Vencer a fase' }, ...pair.map((g) => ({ kind: g.kind, text: goalText(g) }))];
}

/** Estrelas guardadas como bits por "dificuldade:fase" (bit 0 vencer, bits 1 e 2 os objetivos da fase). */
export interface StarProgress {
  stars?: Record<string, number>;
}
const starKey = (diff: Difficulty, stageId: number) => `${diff}:${stageId}`;
export const starsOf = (p: StarProgress, diff: Difficulty, stageId: number) => p.stars?.[starKey(diff, stageId)] ?? 0;
export const starCount = (mask: number) => [0, 1, 2].filter((i) => mask & (1 << i)).length;

export interface WinResult {
  playerHp: number;
  playerMaxHp: number;
  turn: number;
  /** cartas e feitiços usados pelo jogador e personagens inimigos derrotados */
  stats?: { cards: number; spells: number; kills: number };
}

/** O objetivo foi cumprido nesta vitória? */
export function goalMet(g: StarGoal, r: WinResult): boolean {
  if (g.kind === 'hp') return r.playerHp * 100 >= r.playerMaxHp * g.n;
  // sem a contagem da partida, só o objetivo de vida pode valer
  const st = r.stats;
  if (!st) return false;
  switch (g.kind) {
    case 'cards':
      return st.cards <= g.n;
    case 'nospell':
      return st.spells === 0;
    case 'spells':
      return st.spells >= g.n;
    case 'kills':
      return st.kills >= g.n;
  }
}

/** Objetivos cumpridos numa vitória (máscara de bits). */
export function starsForWin(r: WinResult, diff: Difficulty = 'facil', stageId = 1): number {
  const pair = goalPair(diff, stageId);
  let m = 1;
  pair.forEach((g, i) => {
    if (goalMet(g, r)) m |= 2 << i;
  });
  return m;
}

/** Soma os objetivos desta vitória aos que a fase já tinha. Retorna a máscara das estrelas NOVAS. */
export function addStars(p: StarProgress, diff: Difficulty, stageId: number, mask: number): number {
  const before = starsOf(p, diff, stageId);
  (p.stars ??= {})[starKey(diff, stageId)] = before | mask;
  return mask & ~before;
}

// ---------- v0.22.0: Orbes por dificuldade ----------

/** v0.24.1: na primeira vitória de cada fase, os itens da fase saem 2 vezes e o XP por jogar vem multiplicado por isto. */
export const FIRST_WIN_XP_MULT = 2;

/** v0.33.0: 💠 Gemas de Invocação na PRIMEIRA vitória da fase (em cada dificuldade): fases 3, 6 e 9 = 1; fase 10 = 3. v0.39.0: em cada região. */
export const GEMS_BY_STAGE: Record<number, number> = { 3: 1, 6: 1, 9: 1, 10: 3 };
export const gemsFor = (stageId: number) => GEMS_BY_STAGE[localOf(stageId)] ?? 0;

/**
 * v0.41.0: ✦ carta de feitiço na PRIMEIRA vitória das fases 2, 5 e 8 de cada região (em cada dificuldade).
 * A raridade sobe com a região e a dificuldade: Fácil = Comum nas regiões 1–3, Incomum nas 4–6, Raro nas 7–9 e
 * Épico na 10; o Normal começa 1 raridade acima e o Difícil 2 (até Épico). Dentro da raridade, os feitiços se
 * revezam em ordem (o mesmo feitiço pode vir de novo: a cópia a mais vale no baralho, até 3).
 */
export const SPELL_REWARD_STAGES = [2, 5, 8];
export const SPELL_REWARD_BASE: Record<Difficulty, number> = { facil: 1, normal: 2, dificil: 3 };
export function spellRewardRarity(stageId: number, diff: Difficulty): number {
  return Math.max(2, Math.min(4, SPELL_REWARD_BASE[diff] + Math.floor((regionOf(stageId) - 1) / 3))); // v0.75.0: feitiços de Incomum a Épico
}
export function spellRewardFor(stageId: number, diff: Difficulty): string | undefined {
  const k = SPELL_REWARD_STAGES.indexOf(localOf(stageId));
  if (k < 0) return undefined;
  const ids = spellsAt(spellRewardRarity(stageId, diff));
  return ids[(k + SPELL_REWARD_STAGES.length * (regionOf(stageId) - 1)) % ids.length];
}

/** Chances no Difícil, por vitória ou Repetir (independentes). */
export const HARD_LEGENDARY_CHANCE = 0.1;
export const HARD_MYTHIC_CHANCE = 0.02;

/**
 * Recompensa da fase na dificuldade. O XP total dos Orbes fica parecido nas três; a raridade sobe:
 * Fácil = Comum e Incomum (campaign.ts) · Normal = Raro (60% do XP) e Épico (40%) · Difícil = Épicos,
 * mais 10% de chance de 1 Lendário e 2% de 1 Mítico. `rng` decide as chances (Math.random no jogo).
 */
export function rewardsFor(stageId: number, diff: Difficulty, rng: () => number = Math.random): StageReward {
  return { ...orbRewards(stageId, diff, rng), gear: stageGearDrop(stageId, diff, rng) };
}

/** v0.24.0: a recompensa também traz os 3 itens de ascensão da fase (cor sorteada pela dificuldade: Fácil 60/40, Normal e Difícil 80/20, ver gear.ts). */
export interface StageReward {
  essencias: number;
  orbs: OrbBag;
  gear: { id: string; rarity: number }[];
}

function orbRewards(stageId: number, diff: Difficulty, rng: () => number): { essencias: number; orbs: OrbBag } {
  const base = getStage(stageId).rewards;
  if (diff === 'facil') return { essencias: base.essencias, orbs: { ...base.orbs } };
  const xp = bagXp(base.orbs);
  // v0.39.0: nas regiões novas os Orbes do Normal e do Difícil também sobem de raridade (até Mítico)
  const t = regionOrbTier(regionOf(stageId)) - 1;
  const orb = (k: number) => `orbe${Math.min(6, k + t)}` as XpItemId;
  if (diff === 'normal') {
    const orbs: OrbBag = {};
    for (const [k, share] of [[3, 0.6], [4, 0.4]] as const) orbs[orb(k)] = (orbs[orb(k)] ?? 0) + Math.max(1, Math.round((xp * share) / orbXp(orb(k))));
    return { essencias: base.essencias, orbs };
  }
  const orbs: OrbBag = { [orb(4)]: Math.max(1, Math.round(xp / orbXp(orb(4)))) };
  if (rng() < HARD_LEGENDARY_CHANCE) orbs.orbe5 = (orbs.orbe5 ?? 0) + 1;
  if (rng() < HARD_MYTHIC_CHANCE) orbs.orbe6 = (orbs.orbe6 ?? 0) + 1;
  return { essencias: base.essencias, orbs };
}

/** v0.52.1: objetivo de estrela só em texto (sem o emoji do começo), igual nos três. */
export const goalPlain = (text: string) => text.replace(/^\P{L}+\s/u, '');
