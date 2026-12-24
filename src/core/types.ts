// Tipos centrais do jogo. Este módulo (src/core) é lógica pura, sem DOM,
// para poder ser reutilizado no servidor quando houver modo online.

export type Side = 'player' | 'enemy';
export type DamageType = 'fisico' | 'magico';
export type Rarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico';

export type Category = 'tanque' | 'suporte' | 'dps' | 'mago' | 'arqueiro' | 'assassino';

export type Race = 'humano' | 'extraterrestre' | 'monstro' | 'mago' | 'androide' | 'necromante';

export type AbilityId =
  | 'diagFrente'
  | 'diagTras'
  | 'guarda'
  | 'salto'
  | 'longoAlcance'
  | 'flechaDupla'
  | 'perfurante'
  | 'retaguarda'
  | 'menorVida'
  | 'prole'
  | 'contraGolpe'
  | 'sifao'
  | 'lotus'
  | 'inabalavel'
  | 'disparoSombrio'
  | 'espinhos'
  | 'sopro'
  | 'tambor'
  | 'brasa'
  | 'mare'
  | 'precisao'
  | 'olhoAguia'
  | 'cacaMagos'
  | 'surpresa'
  // v0.17.0 (fase 2)
  | 'vigia'
  | 'renascer'
  | 'anjo'
  | 'reflexo'
  | 'ombrada'
  | 'necromancia'
  | 'barreira'
  // v0.30.0: habilidades das 99 cartas novas (CARTAS.md)
  | 'critico'
  | 'provocar'
  | 'sangramento'
  | 'lentidao'
  | 'ataqueCostas'
  | 'veneno'
  | 'maldicao'
  | 'purificar'
  | 'furia'
  | 'regeneracao'
  | 'explosao'
  | 'congelar'
  | 'gritoGuerra'
  | 'protetor'
  | 'perfurar'
  | 'escudoInicial'
  | 'queimadura'
  | 'vampirismo'
  | 'investida'
  | 'atordoar'
  | 'teleporte'
  | 'anular'
  | 'ultimaResistencia'
  | 'evasao'
  | 'dominio'
  | 'copiador'
  | 'retaliacao'
  | 'clone'
  | 'raioCadeia'
  | 'couracaAdaptativa'
  | 'execucao'
  | 'vinganca'
  | 'sedeEterna'
  | 'marcaSede'
  | 'ressurreicao'
  // v0.66.0: Aura de raça (cartas-chave)
  | 'auraAtaque'
  // v0.63.0: habilidades novas
  | 'contraCrescente'
  | 'pulsoVital'
  | 'cascaReativa'
  // v0.67.0: revisão completa (ideias do jogo de referência)
  | 'auraVida'
  | 'pressao'
  | 'bateRecua'
  | 'preparacao'
  | 'reconstrucao'
  | 'disparoInstavel'
  | 'arrancada'
  | 'ondaCurativa'
  | 'golpeFinal'
  | 'golpeDuplo'
  | 'kiOculto'
  | 'impeto'
  // v0.74.0: Oculus (habilidades extremas)
  | 'venenoRapido'
  | 'praga'
  // v0.75.0: Balanceamento v3 — ataques em área, habilidades de raça e pilares
  | 'golpeAmplo'
  | 'golpeAtravessado'
  | 'ondaChoque'
  | 'disciplina'
  | 'constelacao'
  | 'sincronia'
  | 'ressonancia'
  | 'reiMatilha'
  | 'legiao'
  | 'treinamento'
  | 'prepEstelar'
  | 'linhaMontagem'
  | 'estudoArcano'
  | 'chamadoMatilha'
  | 'chamadoSombrio'
  | 'dobraEspacial'
  | 'redeReparos'
  | 'escudoGrupo'
  | 'tempestadeArcana'
  // v0.79.0: habilidades novas de Lendário e Mítico
  | 'pousoPesado'
  | 'curaTransbordante'
  | 'estilhacar'
  | 'banqueteToxico'
  | 'contagio'
  | 'atraso'
  | 'pactoMisto';

/** v0.17.0: efeitos com duração (contador de rodadas) */
export type EffectKind = 'veneno' | 'queimadura' | 'atordoado' | 'escudo' | 'anjo'
  // v0.30.0
  | 'sangramento' | 'lento' | 'congelado' | 'maldicao' | 'imune'
  // v0.75.0: feitiços de raça (Grito de Guerra, Frenesi)
  | 'forca' | 'frenesi';
export interface Effect {
  kind: EffectKind;
  /** dano por rodada (veneno/queimadura) ou pontos de escudo que restam */
  amount: number;
  /** rodadas que faltam (o anjo do feitiço dura até ser usado: 99) */
  turns: number;
  /** v0.74.1: veneno do Olhar Venenoso de cada Oculus (uid → dano); cópias diferentes somam */
  srcs?: Record<number, number>;
}

export interface Palette {
  primary: string;
  secondary: string;
  hair: string;
  aura: string;
  skin: string;
  eyes: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  category: Category;
  /** v0.10: status que o degrau "+" melhora (vida ou ataque) */
  plusStat: 'atk' | 'hp';
  race: Race;
  minStars: number;
  maxStars: number;
  cost: number;
  atk: number;
  hp: number;
  /** v0.57.0: rodadas de espera na mão (1–9). Independente da raridade; sem valor = min(9, 2×custo−1). */
  wait?: number;
  damageType: DamageType;
  physRes: number;
  magRes: number;
  move: number;
  range: number;
  abilities: AbilityId[];
  /** v0.63.0: habilidade → raridade em que é desbloqueada (as outras valem desde a origem) */
  unlock?: Partial<Record<AbilityId, number>>;
  /** v0.64.5: descrição de habilidade só desta carta */
  abilityDesc?: Partial<Record<AbilityId, string>>;
  palette: Palette;
  /** variação visual do cabelo (0..7) */
  hairStyle: number;
  lore: string;
  /** unidades invocadas (não aparecem na coleção) */
  summonOnly?: boolean;
}

/** Uma carta possuída / usada num deck */
export interface CardInstance {
  charId: string;
  /** raridade da carta (1 Comum … 6 Mítico); o nome "stars" ficou por compatibilidade */
  stars: number;
  /** v0.23.0: degrau na raridade (0 base, 1 "+", 2 "++"); `true` de baralhos antigos vale 1. Sem nível desde a v0.23.0. */
  plus?: number | boolean;
  /** v0.17.0: cópias no baralho (1–3; padrão 3). Feitiços usam o id do feitiço em `charId`. */
  copies?: number;
  /**
   * v0.71.0: cada cópia é uma carta própria (cor e "+" dela). Uma entrada por cópia (`copies` = tamanho);
   * sem valor, todas as cópias são iguais à carta (`stars`/`plus`).
   */
  variants?: { stars: number; plus?: number }[];
  /** v0.71.0: na mão/derrotadas, qual cópia do grupo é (índice em `variants`) */
  copy?: number;
}

export interface Unit {
  uid: number;
  charId: string;
  side: Side;
  row: number;
  col: number;
  atk: number;
  maxHp: number;
  /** v0.45.1: vida máxima sem buff/debuff (se ausente, = maxHp) */
  baseMaxHp?: number;
  hp: number;
  damageType: DamageType;
  physRes: number;
  magRes: number;
  move: number;
  range: number;
  abilities: AbilityId[];
  stars: number;
  /** v0.23.0: degrau (0, 1, 2) */
  plus: number;
  isMinion: boolean;
  /** carta de origem */
  card?: CardInstance;
  /** grupo do baralho de onde a cópia saiu (vai para as derrotadas quando a unidade cai) */
  slot?: number;
  /** v0.71.0: qual cópia do grupo esta unidade é */
  copy?: number;
  /** v0.17.0: efeitos com duração */
  effects?: Effect[];
  /** v0.17.0: Renascer já usado / Anjo da Guarda (habilidade) já usado */
  revived?: boolean;
  angelUsed?: boolean;
  /** v0.30.0: ataque somado/tirado por habilidades (Fúria, Vingança, Domínio Enfraquecedor) */
  atkMod?: number;
  /** v0.30.0: usos únicos e contadores (Teleporte, Copiador, Vontade Inquebrável, Investida, Ressurreição, Congelar/Atordoar) */
  /** v0.67.0: vida extra vinda de Aura de Vida (para tirar quando a aura sai de campo) */
  auraHp?: number;
  /** v0.74.0: vida tirada pela Praga do Oculus inimigo (volta quando ele sai de campo) */
  pragaHp?: number;
  used?: { rebuilt?: boolean; dashed?: boolean; teleport?: boolean; copied?: boolean; copies?: number; copiedFrom?: string[]; lastStand?: boolean; charged?: boolean; resTurn?: number; frozenTurn?: number; stunTurn?: number; furia?: number; vinganca?: number; drained?: number; stormTurn?: number; foldTurn?: number };
}

export interface Hero {
  hp: number;
  maxHp: number;
}

export type { DeckState as SideDeck } from './deck';
import type { DeckState } from './deck';

export interface BattleState {
  rows: number;
  cols: number;
  turn: number;
  active: Side;
  heroes: Record<Side, Hero>;
  units: Unit[];
  decks: Record<Side, DeckState>;
  winner: Side | 'empate' | null;
  nextUid: number;
  seed: number;
  maxTurns: number;
  fury: boolean;
  log: string[];
  /** v0.18.0: gravação da partida (configuração inicial + jogadas do jogador) para refazer e verificar */
  record?: MatchRecord;
  /** v0.28.0: contagem da partida por lado (estrelas): cartas usadas, feitiços usados e personagens inimigos derrotados */
  stats?: Record<Side, BattleStats>;
  /** v0.30.0: cartas de personagem derrotadas por lado, na ordem (Ressurreição) */
  fallen?: Record<Side, CardInstance[]>;
  /** v0.67.0: troca grátis da mão inicial já usada (por lado) */
  mulliganUsed?: Partial<Record<Side, boolean>>;
  /** v0.33.0: tutorial — as cartas não esperam na mão (ninguém fica travado pela espera) */
  noWait?: boolean;
  /** v0.37.0: nível da IA inimiga (0 = simples; 1–3 = esperta, ver aiSmart.ts) */
  aiLevel?: number;
}

export interface BattleStats {
  cards: number;
  spells: number;
  kills: number;
}

/** v0.18.0: jogada do jogador gravada (ver match.ts). `auto` = a IA do Auto invocou/lançou pelo jogador. */
export type PlayerAction =
  | { t: 'use'; hand: number; row: number; col: number }
  | { t: 'auto' }
  | { t: 'end' }
  | { t: 'mull' };

/** v0.18.0: tudo o que é preciso para refazer a partida: baralhos, vidas, semente inicial e jogadas. */
export interface MatchRecord {
  version: 1;
  setup: {
    playerDeck: CardInstance[];
    enemyDeck: CardInstance[];
    playerHeroHp: number;
    enemyHeroHp: number;
    seed: number;
    rows?: number;
    cols?: number;
    maxTurns?: number;
    fury?: boolean;
    noWait?: boolean;
    aiLevel?: number;
  };
  actions: PlayerAction[];
}

export interface Snapshot {
  units: Unit[];
  heroes: Record<Side, Hero>;
  turn: number;
  active: Side;
}

export type BattleEvent =
  | { type: 'turn'; side: Side; turn: number; text: string }
  | { type: 'deploy'; uid: number; text: string }
  | { type: 'move'; uid: number; from: [number, number]; to: [number, number]; jumped: boolean; through?: [number, number][]; text: string }
  | { type: 'attack'; uid: number; target: number | 'hero'; targetSide: Side; ranged: boolean; damageType: DamageType; text: string }
  | { type: 'damage'; uid: number; amount: number; damageType: DamageType; text: string }
  | { type: 'hero'; side: Side; amount: number; text: string }
  | { type: 'death'; uid: number; text: string }
  | { type: 'spawn'; uid: number; text: string }
  | { type: 'counter'; uid: number; target: number; text: string }
  | { type: 'push'; uid: number; from: [number, number]; to: [number, number]; text: string }
  | { type: 'aura'; uid: number; text: string }
  | { type: 'heal'; uid: number; amount: number; text: string }
  | { type: 'end'; winner: Side | 'empate'; text: string }
  | { type: 'effect'; uid: number; kind: EffectKind | 'renascer' | 'reflexo' | 'necropolis' | 'habilidade'; text: string }
  | { type: 'cast'; side: Side; spellId: string; caster: number; target?: [number, number]; text: string };

export type RecordedEvent = BattleEvent & { snap: Snapshot };
