/**
 * v0.17.0 — Feitiços (decisões 4, 20 e 22).
 * - Ocupam vagas do baralho (1 a 3 cópias) e esperam na mão como as outras cartas (custo − 1 rodadas, mínimo 1).
 * - Cada categoria tem 2 feitiços próprios; alguns são CRUZADOS (valem para 2 categorias).
 * - Para lançar, é preciso ter em campo um aliado de uma das categorias do feitiço: ele é o conjurador
 *   (o de maior ataque). A força do feitiço sai do ataque atual do conjurador (ou da vida do alvo, nas curas),
 *   então acompanha a evolução das suas cartas.
 * - v0.77.1: cada cópia lançada é gasta, como um personagem derrotado (não volta para o monte na mesma
 *   batalha); com todas as cópias lançadas, o feitiço sai do rodízio.
 * - Nenhum feitiço vai para a Necropolis.
 * v0.41.0: os feitiços deixaram de vir todos liberados. São cartas colecionáveis como os personagens: cada um tem
 * uma raridade (Comum a Épico) e chega pelo 🎴 Banner (na raridade dele), pela 1ª vitória das fases 2, 5 e 8 de
 * cada região e pelo pacote do tutorial. O baralho usa até 3 cópias, mas só as que você tem; as que sobram ficam
 * no 🎒 Inventário e podem ser desmanchadas (em Orbes, como o Desmanchar geral dos personagens).
 */
import type { Category, Race } from './types';

export type SpellTarget = 'enemy' | 'ally' | 'row' | 'none';

export interface SpellDef {
  id: string;
  name: string;
  icon: string;
  /** categorias que podem conjurar (2 = feitiço cruzado) */
  categories: Category[];
  cost: number;
  target: SpellTarget;
  /** tipo do dano (feitiços de dano) */
  damageType?: 'fisico' | 'magico';
  description: string;
  /** v0.41.0: raridade da carta de feitiço (1 Comum … 4 Épico): em que raridade ela sai no Banner */
  rarity: number;
  /** raridade final (máxima). v0.75.0: o feitiço evolui juntando cópias (ver spellStars) */
  maxRarity?: number;
  /** v0.75.0: raças favoritas — o efeito ganha bônus quando quem lança é de uma delas */
  fav?: Race[];
  /** v0.75.0: feitiço de raça — só com uma carta dessa raça em campo (qualquer tipo); ela conjura */
  race?: Race;
}

export type SpellNumKey =
  | 'investida' | 'giratoria' | 'muralhaHp' | 'muralhaTurns' | 'tremor' | 'chuva'
  | 'flechaHit' | 'flechaDot' | 'flechaTurns' | 'bolaHit' | 'bolaDot' | 'bolaTurns'
  | 'raio' | 'veneno' | 'venenoTurns' | 'sombras' | 'cura' | 'kiAtk' | 'kiBurn' | 'kiTurns';

export const SPELL_PREFIX = 'f-';

export const SPELLS: SpellDef[] = [
  // v0.75.0 (Balanceamento v3): números fixos por raridade (Incomum · Raro · Épico) e raça favorita (bônus quando quem
  // lança é dessa raça). Todo feitiço nasce Comum (v0.79.0; antes Incomum) e evolui juntando cópias (4 → Raro, 7 → Épico).
  // ---- DPS ----
  { id: 'f-investida', name: 'Investida de Ki', icon: '💨', categories: ['dps'], cost: 3, target: 'enemy', damageType: 'fisico', description: 'Um inimigo qualquer sofre 3 · 4 · 5 de dano (físico) e é empurrado 1 casa para trás. Humano: +1 de dano.', rarity: 1, maxRarity: 4, fav: ['humano'] },
  { id: 'f-giratoria', name: 'Lâmina Giratória', icon: '🌪', categories: ['dps', 'assassino'], cost: 3, target: 'row', damageType: 'fisico', description: 'Todos os inimigos da fileira escolhida sofrem 1 · 2 · 2 de dano (físico). Extraterrestre ou Androide: +1 de dano.', rarity: 1, maxRarity: 4, fav: ['extraterrestre', 'androide'] },
  // ---- Tanque ----
  { id: 'f-muralha', name: 'Muralha', icon: '🧱', categories: ['tanque'], cost: 2, target: 'ally', description: 'Um aliado ganha um escudo de 3 · 4 · 5 por 2 rodadas. Androide: +2 de escudo.', rarity: 1, maxRarity: 4, fav: ['androide'] },
  { id: 'f-tremor', name: 'Tremor', icon: '🌋', categories: ['tanque', 'dps'], cost: 3, target: 'enemy', damageType: 'fisico', description: 'Um inimigo sofre 1 · 2 · 2 de dano, fica atordoado (perde a próxima ação) e é empurrado 1 casa. Monstro: +1 de dano.', rarity: 1, maxRarity: 4, fav: ['monstro'] },
  // ---- Arqueiro ----
  { id: 'f-chuva', name: 'Chuva de Flechas', icon: '🏹', categories: ['arqueiro'], cost: 3, target: 'none', damageType: 'fisico', description: 'Todos os inimigos em campo sofrem 1 · 1 · 2 de dano (físico). Humano: +1 de dano.', rarity: 1, maxRarity: 4, fav: ['humano'] },
  { id: 'f-flecha-veneno', name: 'Flecha Envenenada', icon: '🧪', categories: ['arqueiro', 'assassino'], cost: 2, target: 'enemy', damageType: 'fisico', description: 'Um inimigo sofre 1 de dano e fica envenenado: 1 · 1 · 2 por rodada, por 3 rodadas. Mago Arcano ou Necromante: +1 de veneno.', rarity: 1, maxRarity: 4, fav: ['mago', 'necromante'] },
  // ---- Mago ----
  { id: 'f-bola-fogo', name: 'Bola de Fogo', icon: '☄️', categories: ['mago'], cost: 3, target: 'enemy', damageType: 'magico', description: 'Um inimigo sofre 3 · 4 · 4 de dano (mágico) e pega fogo: 1 por rodada, por 2 rodadas. Mago Arcano: queimadura de 2.', rarity: 1, maxRarity: 4, fav: ['mago'] },
  { id: 'f-raio', name: 'Raio Paralisante', icon: '⚡', categories: ['mago', 'suporte'], cost: 3, target: 'enemy', damageType: 'magico', description: 'Um inimigo sofre 1 · 2 · 2 de dano (mágico) e fica atordoado (perde a próxima ação). Extraterrestre ou Mago Arcano: atordoa por 2 rodadas.', rarity: 1, maxRarity: 4, fav: ['extraterrestre', 'mago'] },
  // ---- Assassino ----
  { id: 'f-veneno', name: 'Veneno Mortal', icon: '☠️', categories: ['assassino'], cost: 2, target: 'enemy', description: 'Um inimigo fica envenenado: 1 · 2 · 2 por rodada, por 3 rodadas (o veneno ignora resistência). Necromante ou Monstro: +1 por rodada.', rarity: 1, maxRarity: 4, fav: ['necromante', 'monstro'] },
  { id: 'f-sombras', name: 'Golpe nas Sombras', icon: '🗡️', categories: ['assassino'], cost: 3, target: 'enemy', damageType: 'fisico', description: 'Um inimigo sofre 3 · 4 · 5 de dano, ignorando toda a resistência. Necromante: +1 de dano.', rarity: 1, maxRarity: 4, fav: ['necromante'] },
  // ---- Suporte ----
  { id: 'f-cura', name: 'Cura em Massa', icon: '💖', categories: ['suporte'], cost: 2, target: 'row', description: 'Cura 2 · 3 · 4 de vida de cada aliado da fileira escolhida. Androide: +1 de cura.', rarity: 1, maxRarity: 4, fav: ['androide'] },
  { id: 'f-anjo', name: 'Anjo da Guarda', icon: '👼', categories: ['suporte'], cost: 3, target: 'ally', description: 'Protege um aliado: na próxima vez que ele cairia, fica com 1 de vida (uma vez; dura até ser usado). Extraterrestre ou Humano: fica com 3 de vida.', rarity: 1, maxRarity: 4, fav: ['extraterrestre', 'humano'] },
  // ---- Cruzados raros ----
  { id: 'f-explosao-ki', name: 'Explosão de Ki', icon: '🔥', categories: ['dps', 'assassino'], cost: 4, target: 'none', description: 'Todos os aliados em campo ganham +1 · +2 · +2 de ataque até o fim da batalha, mas queimam: 1 de dano por rodada, por 3 rodadas. Monstro: os Monstros aliados não queimam.', rarity: 1, maxRarity: 4, fav: ['monstro'] },
  { id: 'f-necropolis', name: 'Chamado da Necropolis', icon: '⚰️', categories: ['suporte', 'mago'], cost: 3, target: 'none', description: 'Traz de volta da Necropolis a última carta aliada derrotada: volta para a mão com 2 rodadas de espera (ou para o baralho, com a mão cheia). Necromante: volta pronta para jogar.', rarity: 1, maxRarity: 4, fav: ['necromante'] },
  // ---- v0.75.0: feitiços de raça (precisam de uma carta da raça em campo, de qualquer tipo) ----
  { id: 'f-grito', name: 'Grito de Guerra', icon: '📣', categories: [], race: 'humano', cost: 3, target: 'none', description: 'Os Humanos aliados em campo ganham +1 · +1 · +2 de ataque por 2 rodadas.', rarity: 1, maxRarity: 4 },
  { id: 'f-teleporte', name: 'Teleporte', icon: '🌀', categories: [], race: 'extraterrestre', cost: 2, target: 'ally', description: 'Teleporta um aliado: ferido (metade da vida ou menos), vai para a casa livre mais recuada da fileira dele; senão, para a casa livre logo à frente do inimigo mais próximo da fileira. No Raro também cura 2, no Épico 3.', rarity: 1, maxRarity: 4 },
  { id: 'f-reinicializacao', name: 'Reinicialização', icon: '🔄', categories: [], race: 'androide', cost: 2, target: 'ally', description: 'Um Androide aliado recupera 3 · 4 · 6 de vida e perde todos os efeitos ruins (veneno, queimadura, atordoamento…).', rarity: 1, maxRarity: 4 },
  { id: 'f-fluxo-mana', name: 'Fluxo de Mana', icon: '🌀', categories: [], race: 'mago', cost: 2, target: 'none', description: 'Cartas da sua mão esperam 1 rodada a menos: 1 carta (a de maior espera) no Comum, 2 no Raro e a mão toda no Épico.', rarity: 1, maxRarity: 4 },
  { id: 'f-frenesi', name: 'Frenesi', icon: '🩸', categories: [], race: 'monstro', cost: 3, target: 'ally', description: 'Um Monstro aliado ganha +1 · +2 · +2 de ataque por 2 rodadas e recupera 1 · 1 · 2 de vida a cada golpe que acerta nesse tempo.', rarity: 1, maxRarity: 4 },
];

/** v0.41.0: feitiços que saem no Banner numa raridade */
export const spellsAt = (r: number) => SPELLS.filter((s) => r >= s.rarity && r <= (s.maxRarity ?? s.rarity)).map((s) => s.id); // v0.75.0: Incomum a Épico

export const SPELL_BY_ID: Record<string, SpellDef> = Object.fromEntries(SPELLS.map((s) => [s.id, s]));
export const isSpell = (id: string) => id.startsWith(SPELL_PREFIX) && !!SPELL_BY_ID[id];
export const getSpell = (id: string) => {
  const s = SPELL_BY_ID[id];
  if (!s) throw new Error(`Feitiço desconhecido: ${id}`);
  return s;
};
/**
 * v0.75.0: números dos feitiços no Incomum (o editor TEMP troca estes); `SPELL_UP` soma no Raro e no Épico.
 * Os nomes antigos (porcentagens) continuam como chaves: agora são números fixos.
 */
export const SPELL_NUM: Record<SpellNumKey, number> = {
  investida: 3, giratoria: 1, muralhaHp: 3, muralhaTurns: 2, tremor: 1, chuva: 1,
  flechaHit: 1, flechaDot: 1, flechaTurns: 3, bolaHit: 3, bolaDot: 1, bolaTurns: 2,
  raio: 1, veneno: 1, venenoTurns: 3, sombras: 3, cura: 2, kiAtk: 1, kiBurn: 1, kiTurns: 3,
};
/** v0.75.0: quanto soma no Raro e no Épico (sobre o Incomum) */
export const SPELL_UP: Partial<Record<SpellNumKey, [number, number]>> = {
  investida: [1, 2], giratoria: [1, 1], muralhaHp: [1, 2], tremor: [1, 1], chuva: [0, 1], flechaDot: [0, 1],
  bolaHit: [1, 1], raio: [1, 1], veneno: [1, 1], sombras: [1, 2], cura: [1, 2], kiAtk: [1, 1],
};
/** Número do feitiço na raridade (v0.79.0: 1 Comum · 3 Raro · 4 Épico; o Comum tem os números do antigo Incomum). */
export function spellNum(k: SpellNumKey, stars: number): number {
  const up = SPELL_UP[k];
  const r = Math.max(2, Math.min(4, stars));
  return SPELL_NUM[k] + (up && r >= 3 ? up[r - 3] : 0);
}
/** v0.75.0: números dos feitiços de raça (Comum · Raro · Épico; v0.79.0: o Comum tem os números do antigo Incomum) */
export const RACE_SPELL_VALS = {
  grito: [1, 1, 2],
  teleporteCura: [0, 2, 3],
  reinicializacao: [3, 4, 6],
  fluxo: [1, 2, 99],
  frenesiAtk: [1, 2, 2],
  frenesiCura: [1, 1, 2],
};
export const raceSpellVal = (k: keyof typeof RACE_SPELL_VALS, stars: number) => RACE_SPELL_VALS[k][Math.max(2, Math.min(4, stars)) - 2];
/** v0.75.0: o feitiço evolui juntando cópias — Comum (v0.79.0; antes Incomum), Raro com 4 cópias, Épico com 7. */
export const SPELL_RARO_COPIES = 4;
export const SPELL_EPICO_COPIES = 7;
export const spellStars = (copies: number) => (copies >= SPELL_EPICO_COPIES ? 4 : copies >= SPELL_RARO_COPIES ? 3 : 1);
