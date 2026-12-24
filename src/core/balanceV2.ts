import type { AbilityId, Category, Race } from './types';

/**
 * v0.63.0 — Balanceamento v2.1. Gerado a partir do "Documento Oficial de Balanceamento (v2.0)" com as mudanças pedidas:
 * - trocas de vaga (raridade mín→máx) entre cartas e mudanças de função (cat);
 * - Regra de Origem: dentro da mesma raça e função, toda carta que nasce numa raridade acima tem, em cada raridade,
 *   pelo menos 1 ponto (ATQ + vida) a mais que a mais forte das que nasceram abaixo; todas crescem +1 por raridade;
 * - Espera calculada pela força na raridade de origem: (ATQ × 2 + vida) ÷ 3 (ATQ × 1,5 para quem nasce Comum/Incomum),
 *   +1 com habilidade de Tier 4–5 desde a origem; até 6 (só quem nasce Mítico chega a 7–8);
 * - habilidades: `ab` = todas; `up` = raridade em que a habilidade é desbloqueada (Épico/Lendário ganham +1 ao subir).
 * Degraus: "+" dá +1 de vida (mantido no "++"); o "++" dá +1 de ataque só na raridade máxima da carta (progression.ts).
 */
export interface BalanceEntry {
  min: number;
  max: number;
  wait: number;
  /** raridade (1..6) → [ataque, vida] */
  stats: Record<number, [number, number]>;
  /** função nova (quando mudou) */
  cat?: Category;
  /** habilidades da carta (incluindo as desbloqueadas depois) */
  ab: AbilityId[];
  /** habilidade → raridade em que passa a valer */
  up?: Partial<Record<AbilityId, number>>;
  /** v0.64.5: alcance em casas (1 = corpo a corpo) e tipo de dano, quando o jogador mudou no editor */
  range?: number;
  dmg?: 'fisico' | 'magico';
  /** v0.64.5: descrição própria de uma habilidade só nesta carta (mudança "só esta carta" do editor) */
  desc?: Partial<Record<AbilityId, string>>;
  /** v0.64.5: variações de habilidade só nesta carta (ver battle.ts) */
  tweaks?: CardTweak[];
  /** v0.64.5: valores ajustados à mão pelo jogador — ficam fora das regras automáticas (origem e espera) */
  manual?: boolean;
  /** v0.66.0: Aura de raça — aliados (não ele mesmo) daquela raça em campo ganham ataque/vida. Poucas cartas-chave. */
  aura?: { race: Race; atk?: number; hp?: number };
  /** v0.74.0: o ataque da tabela já é o que aparece na carta (fora do ATK_MULT) */
  atkFinal?: boolean;
}

/** Variações de habilidade só de uma carta. */
export type CardTweak = 'couracaMagica' | 'execucao13' | 'predadorVidaCheia' | 'emboscadaComAliado' | 'retaguardaSemPerfurar' | 'furiaSemLimite' | 'vampirismoTotal' | 'inabalavelSemMagia' | 'explosaoCell'
  // v0.79.0: Contágio da Pira — as queimaduras de quem cai passam para todos os inimigos vizinhos (até 3 em cada)
  | 'contagioFogo';
/** A unidade/carta tem essa variação? */
export const hasTweak = (charId: string, t: CardTweak) => !!BALANCE_V2[charId]?.tweaks?.includes(t);

export const BALANCE_V2: Record<string, BalanceEntry> = {
  // v0.75.0: Balanceamento v3 (docs/balanceamento-v3*.md) — números como aparecem na carta (fim do ataque em dobro)
  // v0.67.0: revisão completa das 6 raças (força = 2 × ataque + vida, pela raridade e pela espera; ver REGRAS.md)
  riku: { min: 1, max: 5, wait: 2, stats: { 1: [3, 2], 3: [4, 4], 4: [5, 5], 5: [6, 6] }, ab: ['salto', 'pousoPesado'], up: { pousoPesado: 5 }, range: 1, manual: true },
  nara: { min: 1, max: 5, wait: 2, stats: { 1: [2, 4], 3: [4, 4], 4: [5, 5], 5: [5, 7] }, ab: ['arrancada'], range: 1, manual: true },
  toru: { min: 1, max: 5, wait: 1, stats: { 1: [1, 7], 3: [2, 11], 4: [2, 14], 5: [2, 17] }, ab: ['guarda'], up: { guarda: 5 }, range: 1, manual: true },
  aiko: { min: 3, max: 5, wait: 3, stats: { 3: [4, 3], 4: [5, 3], 5: [6, 3] }, ab: ['flechaDupla'], range: 4, manual: true },
  lyra: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [3, 3], 4: [3, 5], 5: [4, 6] }, ab: ['perfurante'], up: { perfurante: 5 }, range: 4, manual: true },
  gorath: { min: 3, max: 5, wait: 2, stats: { 3: [1, 12], 4: [1, 15], 5: [2, 20] }, ab: ['inabalavel'], range: 1, manual: true },
  mei: { min: 3, max: 5, wait: 1, stats: { 3: [2, 7], 4: [2, 9], 5: [3, 10] }, ab: ['lotus'], range: 4, manual: true },
  yume: { min: 3, max: 5, wait: 2, stats: { 3: [4, 5], 4: [5, 6], 5: [6, 7] }, ab: ['diagFrente', 'menorVida'], range: 1, manual: true },
  zarek: { min: 5, max: 6, wait: 7, stats: { 5: [6, 4], 6: [7, 5] }, cat: 'dps', ab: ['dobraEspacial', 'renascer'], up: { renascer: 6 }, range: 4, dmg: 'magico', manual: true },
  kenji: { min: 5, max: 6, wait: 6, stats: { 5: [2, 19], 6: [3, 23] }, cat: 'tanque', ab: ['contraCrescente', 'guarda'], range: 1, manual: true },
  nyx: { min: 3, max: 5, wait: 4, stats: { 3: [3, 3], 4: [3, 5], 5: [5, 6] }, ab: ['sifao'], range: 4, manual: true },
  vorax: { min: 5, max: 6, wait: 9, stats: { 5: [4, 22], 6: [6, 23] }, ab: ['prole', 'explosao'], range: 4, tweaks: ['explosaoCell'], desc: { explosao: 'Ao morrer, explode e causa 8 de dano mágico em todos os inimigos ao redor.' }, manual: true },
  daichi: { min: 1, max: 5, wait: 1, stats: { 1: [1, 7], 3: [1, 11], 4: [1, 14], 5: [2, 17] }, ab: ['espinhos'], range: 1, manual: true },
  sora: { min: 1, max: 5, wait: 1, stats: { 1: [1, 3], 3: [2, 6], 4: [2, 7], 5: [2, 9] }, ab: ['sopro', 'curaTransbordante'], up: { curaTransbordante: 5 }, range: 4, manual: true },
  tobi: { min: 3, max: 5, wait: 2, stats: { 3: [2, 7], 4: [2, 8], 5: [2, 10] }, ab: ['tambor', 'gritoGuerra'], up: { gritoGuerra: 5 }, range: 1, manual: true },
  kael: { min: 5, max: 6, wait: 7, stats: { 5: [6, 3], 6: [7, 4] }, cat: 'dps', ab: ['brasa', 'furia', 'queimadura'], up: { queimadura: 6 }, range: 4, dmg: 'magico', tweaks: ['furiaSemLimite'], desc: { furia: '+1 de ataque a cada inimigo derrotado.' }, manual: true },
  suri: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [4, 2], 4: [4, 4], 5: [5, 4] }, ab: ['mare', 'estilhacar'], up: { estilhacar: 5 }, range: 4, manual: true },
  hana: { min: 1, max: 5, wait: 1, stats: { 1: [2, 2], 3: [4, 2], 4: [5, 2], 5: [5, 3] }, ab: ['precisao'], up: { precisao: 5 }, range: 4, manual: true },
  jin: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [3, 6], 4: [4, 7], 5: [4, 8] }, ab: ['sincronia'], range: 4, manual: true },
  ren: { min: 1, max: 5, wait: 1, stats: { 1: [3, 2], 3: [4, 4], 4: [5, 4], 5: [6, 5] }, cat: 'dps', ab: ['cacaMagos'], up: { cacaMagos: 5 }, range: 2, manual: true },
  kuro: { min: 1, max: 5, wait: 1, stats: { 1: [2, 2], 3: [3, 5], 4: [4, 7], 5: [5, 7] }, ab: ['diagFrente', 'surpresa'], range: 1, manual: true },
  taro: { min: 1, max: 5, wait: 1, stats: { 1: [2, 6], 3: [2, 11], 4: [2, 14], 5: [3, 16] }, ab: ['escudoInicial'], up: { escudoInicial: 5 }, range: 1, manual: true },
  akemi: { min: 3, max: 5, wait: 3, stats: { 3: [4, 5], 4: [5, 6], 5: [6, 7] }, ab: ['diagFrente', 'sangramento'], range: 1, manual: true },
  shin: { min: 1, max: 5, wait: 1, stats: { 1: [2, 3], 3: [4, 3], 4: [5, 4], 5: [6, 4] }, ab: ['diagFrente'], range: 1, manual: true },
  yuna: { min: 1, max: 5, wait: 2, stats: { 1: [1, 4], 3: [2, 5], 4: [2, 6], 5: [3, 7] }, ab: ['ondaCurativa', 'purificar'], up: { purificar: 5 }, range: 4, manual: true },
  daisuke: { min: 5, max: 6, wait: 5, stats: { 5: [8, 6], 6: [9, 7] }, ab: ['lentidao', 'diagFrente', 'critico'], up: { critico: 6 }, cat: 'assassino', range: 1, dmg: 'fisico', manual: true },
  masao: { min: 3, max: 5, wait: 3, stats: { 3: [3, 6], 4: [5, 7], 5: [6, 7] }, ab: ['disciplina'], range: 2, manual: true },
  sayuri: { min: 4, max: 6, wait: 4, stats: { 4: [5, 3], 5: [6, 3], 6: [7, 4] }, ab: ['perfurar', 'retaguarda', 'kiOculto'], up: { kiOculto: 5 }, cat: 'mago', range: 4, dmg: 'magico', manual: true },
  goro: { min: 3, max: 5, wait: 2, stats: { 3: [2, 10], 4: [2, 15], 5: [3, 20] }, ab: ['treinamento'], range: 1, manual: true },
  emi: { min: 3, max: 5, wait: 3, stats: { 3: [4, 2], 4: [5, 3], 5: [6, 3] }, ab: ['maldicao', 'contagio'], up: { contagio: 5 }, range: 4, manual: true },
  ryuji: { min: 4, max: 6, wait: 4, stats: { 4: [6, 5], 5: [7, 6], 6: [8, 8] }, ab: ['furia', 'critico', 'golpeAmplo'], up: { golpeAmplo: 5 }, range: 2, manual: true },
  kaori: { min: 4, max: 6, wait: 3, stats: { 4: [2, 8], 5: [2, 9], 6: [2, 12] }, ab: ['gritoGuerra', 'purificar'], up: { purificar: 5 }, range: 1, manual: true },
  tetsuo: { min: 4, max: 6, wait: 4, stats: { 4: [1, 16], 5: [2, 20], 6: [3, 24] }, ab: ['protetor', 'provocar', 'espinhos'], up: { espinhos: 5 }, range: 1, manual: true },
  hayato: { min: 5, max: 6, wait: 5, stats: { 5: [6, 6], 6: [8, 8] }, ab: ['atordoar', 'auraAtaque', 'diagFrente'], up: { diagFrente: 6 }, range: 2, desc: { auraAtaque: 'Aliados Humanos ganham +1 de ataque.' }, manual: true, aura: { race: 'humano', atk: 1 } },
  rin: { min: 3, max: 5, wait: 3, stats: { 3: [4, 3], 4: [5, 3], 5: [6, 4] }, ab: ['olhoAguia'], range: 4, manual: true },
  kaito: { min: 5, max: 6, wait: 5, stats: { 5: [4, 10], 6: [6, 12] }, ab: ['anular', 'critico', 'investida'], up: { investida: 6 }, range: 1, manual: true },
  aya: { min: 5, max: 6, wait: 4, stats: { 5: [7, 7], 6: [8, 9] }, ab: ['ultimaResistencia', 'ombrada', 'vinganca'], up: { vinganca: 6 }, range: 1, manual: true },
  quorr: { min: 1, max: 5, wait: 1, stats: { 1: [1, 8], 3: [2, 11], 4: [2, 14], 5: [2, 18] }, ab: ['provocar'], up: { provocar: 5 }, range: 1, manual: true },
  pip: { min: 1, max: 5, wait: 1, stats: { 1: [1, 3], 3: [2, 5], 4: [3, 5], 5: [3, 7] }, ab: ['prepEstelar', 'purificar'], up: { purificar: 5 }, range: 4, manual: true },
  velka: { min: 3, max: 5, wait: 2, stats: { 3: [4, 3], 4: [5, 4], 5: [6, 5] }, cat: 'dps', ab: ['golpeFinal'], range: 2, manual: true },
  orun: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [3, 3], 4: [4, 4], 5: [5, 4] }, ab: ['congelar'], up: { congelar: 5 }, range: 4, manual: true },
  thessa: { min: 1, max: 5, wait: 1, stats: { 1: [2, 3], 3: [3, 5], 4: [4, 7], 5: [5, 7] }, ab: ['salto', 'pousoPesado'], up: { pousoPesado: 5 }, range: 1, manual: true },
  kryx: { min: 3, max: 5, wait: 3, stats: { 3: [4, 6], 4: [5, 7], 5: [6, 7] }, ab: ['constelacao'], range: 2, manual: true },
  ilun: { min: 4, max: 6, wait: 6, stats: { 4: [4, 5], 5: [5, 5], 6: [6, 6] }, ab: ['perfurante', 'maldicao', 'atordoar'], up: { maldicao: 5, atordoar: 6 }, range: 4, manual: true },
  brakk: { min: 3, max: 5, wait: 2, stats: { 3: [1, 12], 4: [1, 16], 5: [2, 21] }, ab: ['espinhos'], range: 1, manual: true },
  zynna: { min: 1, max: 5, wait: 2, stats: { 1: [2, 3], 3: [3, 5], 4: [5, 5], 5: [6, 5] }, ab: ['diagFrente', 'bateRecua'], range: 1, manual: true },
  morv: { min: 3, max: 5, wait: 2, stats: { 3: [4, 2], 4: [5, 3], 5: [5, 5] }, ab: ['estilhacar'], up: { estilhacar: 5 }, range: 4, manual: true },
  aurel: { min: 5, max: 6, wait: 5, stats: { 5: [4, 4], 6: [5, 6] }, ab: ['auraVida', 'escudoGrupo', 'anjo'], up: { anjo: 6 }, range: 4, desc: { auraVida: 'Aliados Extraterrestres ganham +2 de vida.' }, manual: true, aura: { race: 'extraterrestre', hp: 2 } },
  vexar: { min: 5, max: 6, wait: 6, stats: { 5: [6, 8], 6: [7, 10] }, ab: ['furia', 'diagFrente', 'evasao', 'sangramento'], up: { sangramento: 6 }, range: 1, manual: true },
  lunaris: { min: 5, max: 6, wait: 5, stats: { 5: [7, 2], 6: [8, 4] }, ab: ['olhoAguia', 'precisao', 'vigia'], up: { vigia: 6 }, range: 4, manual: true },
  gorm: { min: 5, max: 6, wait: 5, stats: { 5: [2, 21], 6: [2, 24] }, ab: ['inabalavel', 'provocar', 'regeneracao'], up: { regeneracao: 6 }, range: 1, manual: true },
  sylith: { min: 4, max: 6, wait: 3, stats: { 4: [2, 9], 5: [3, 10], 6: [4, 11] }, ab: ['gritoGuerra', 'purificar', 'escudoGrupo'], up: { escudoGrupo: 5 }, range: 1, manual: true },
  nhyra: { min: 4, max: 6, wait: 3, stats: { 4: [6, 4], 5: [7, 6], 6: [8, 8] }, ab: ['diagFrente', 'ataqueCostas', 'golpeAtravessado', 'evasao'], up: { golpeAtravessado: 5, evasao: 6 }, range: 1, manual: true },
  bolt: { min: 1, max: 5, wait: 2, stats: { 1: [3, 1], 3: [4, 3], 4: [5, 4], 5: [6, 4] }, ab: ['linhaMontagem'], range: 2, manual: true },
  medi3: { min: 1, max: 5, wait: 1, stats: { 1: [1, 3], 3: [2, 5], 4: [2, 7], 5: [3, 8] }, ab: ['sopro', 'curaTransbordante'], up: { curaTransbordante: 5 }, range: 4, manual: true },
  kraz9: { min: 1, max: 5, wait: 2, stats: { 1: [2, 4], 3: [3, 6], 4: [4, 7], 5: [5, 7] }, ab: ['diagFrente'], range: 1, manual: true },
  vex4: { min: 3, max: 5, wait: 1, stats: { 3: [5, 3], 4: [6, 4], 5: [7, 4] }, ab: ['diagFrente'], range: 1, manual: true },
  cryo6: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [3, 4], 4: [4, 5], 5: [5, 5] }, ab: ['congelar'], up: { congelar: 5 }, range: 4, manual: true },
  bastion2: { min: 3, max: 5, wait: 3, stats: { 3: [1, 12], 4: [1, 15], 5: [2, 19] }, ab: ['reconstrucao'], range: 1, manual: true },
  echo5: { min: 3, max: 5, wait: 3, stats: { 3: [4, 2], 4: [5, 3], 5: [6, 5] }, ab: ['perfurar', 'golpeAtravessado'], up: { golpeAtravessado: 5 }, range: 4, manual: true },
  halo8: { min: 4, max: 6, wait: 5, stats: { 4: [2, 8], 5: [2, 10], 6: [3, 11] }, ab: ['auraVida', 'sopro', 'pulsoVital'], up: { sopro: 5, pulsoVital: 6 }, range: 4, desc: { auraVida: 'Aliados Androides ganham +2 de vida.' }, manual: true, aura: { race: 'androide', hp: 2 } },
  spike11: { min: 3, max: 5, wait: 2, stats: { 3: [4, 4], 4: [6, 4], 5: [7, 5] }, ab: ['disparoInstavel', 'ombrada'], up: { ombrada: 5 }, range: 2, manual: true },
  phase3: { min: 3, max: 5, wait: 3, stats: { 3: [3, 5], 4: [5, 6], 5: [7, 6] }, ab: ['diagFrente', 'teleporte'], range: 1, manual: true },
  titanx: { min: 5, max: 6, wait: 5, stats: { 5: [2, 21], 6: [3, 25] }, ab: ['provocar', 'inabalavel', 'cascaReativa'], up: { cascaReativa: 6 }, range: 1, tweaks: ['inabalavelSemMagia'], desc: { inabalavel: 'Não pode ser empurrado e resiste a dano físico.' }, manual: true },
  pulse7: { min: 4, max: 6, wait: 6, stats: { 4: [3, 5], 5: [4, 5], 6: [6, 6] }, ab: ['raioCadeia', 'lentidao'], up: { lentidao: 5 }, range: 4, manual: true },
  omega9: { min: 5, max: 6, wait: 6, stats: { 5: [4, 5], 6: [7, 6] }, ab: ['dominio', 'atraso'], up: { atraso: 6 }, range: 4, manual: true },
  sentinel0: { min: 4, max: 6, wait: 4, stats: { 4: [1, 16], 5: [2, 21], 6: [3, 24] }, ab: ['escudoInicial', 'guarda'], up: { guarda: 5 }, range: 1, manual: true },
  razorv: { min: 5, max: 6, wait: 5, stats: { 5: [4, 8], 6: [6, 10] }, ab: ['diagFrente', 'golpeDuplo', 'vampirismo'], up: { vampirismo: 6 }, range: 1, manual: true },
  mimic: { min: 5, max: 6, wait: 6, stats: { 5: [5, 7], 6: [7, 9] }, ab: ['copiador', 'anular', 'pactoMisto'], up: { pactoMisto: 6 }, range: 1, manual: true },
  aegis: { min: 5, max: 6, wait: 6, stats: { 5: [2, 18], 6: [3, 22] }, ab: ['redeReparos', 'retaliacao', 'guarda'], range: 1, manual: true },
  fen: { min: 1, max: 5, wait: 2, stats: { 1: [2, 3], 3: [3, 4], 4: [3, 6], 5: [4, 6] }, ab: ['ressonancia'], range: 4, manual: true },
  bram: { min: 1, max: 5, wait: 1, stats: { 1: [1, 8], 3: [1, 11], 4: [2, 14], 5: [2, 17] }, ab: ['barreira'], up: { barreira: 5 }, range: 1, manual: true },
  isel: { min: 1, max: 5, wait: 2, stats: { 1: [2, 4], 3: [3, 4], 4: [4, 4], 5: [4, 6] }, ab: ['diagFrente'], range: 1, manual: true },
  odo: { min: 4, max: 6, wait: 3, stats: { 4: [3, 8], 5: [4, 9], 6: [5, 10] }, cat: 'suporte', ab: ['escudoGrupo', 'purificar', 'lentidao'], up: { purificar: 5, lentidao: 6 }, range: 4, manual: true },
  celina: { min: 3, max: 5, wait: 3, stats: { 3: [4, 3], 4: [5, 3], 5: [6, 4] }, ab: ['estudoArcano'], range: 4, manual: true },
  tiberius: { min: 5, max: 6, wait: 5, stats: { 5: [3, 11], 6: [4, 12] }, ab: ['auraVida', 'purificar', 'lotus'], up: { lotus: 6 }, range: 4, desc: { auraVida: 'Aliados Magos Arcanos ganham +2 de vida.' }, manual: true, aura: { race: 'mago', hp: 2 } },
  nalia: { min: 3, max: 5, wait: 2, stats: { 3: [4, 3], 4: [4, 5], 5: [5, 5] }, ab: ['olhoAguia'], up: { olhoAguia: 5 }, range: 4, manual: true },
  varo: { min: 3, max: 5, wait: 2, stats: { 3: [2, 11], 4: [2, 15], 5: [2, 20] }, ab: ['reflexo'], up: { reflexo: 5 }, range: 1, manual: true },
  selene: { min: 4, max: 6, wait: 5, stats: { 4: [4, 5], 5: [5, 6], 6: [6, 7] }, ab: ['queimadura', 'congelar', 'maldicao'], up: { congelar: 5, maldicao: 6 }, range: 4, manual: true },
  dorian: { min: 3, max: 5, wait: 1, stats: { 3: [2, 6], 4: [3, 7], 5: [3, 9] }, ab: ['auraAtaque', 'sopro'], up: { sopro: 5 }, range: 4, desc: { auraAtaque: 'Aliados Humanos ganham +1 de ataque.' }, manual: true, aura: { race: 'humano', atk: 1 } },
  kaela: { min: 4, max: 6, wait: 3, stats: { 4: [6, 5], 5: [7, 7], 6: [8, 9] }, ab: ['diagFrente', 'maldicao', 'surpresa', 'contagio'], up: { surpresa: 5, contagio: 6 }, range: 1, manual: true },
  morgause: { min: 5, max: 6, wait: 6, stats: { 5: [5, 5], 6: [6, 7] }, ab: ['clone', 'reflexo', 'barreira'], up: { barreira: 6 }, range: 4, manual: true },
  eldrin: { min: 5, max: 6, wait: 6, stats: { 5: [6, 3], 6: [7, 5] }, ab: ['brasa', 'olhoAguia', 'perfurante'], up: { perfurante: 6 }, range: 4, manual: true },
  vesna: { min: 5, max: 6, wait: 6, stats: { 5: [5, 6], 6: [7, 6] }, cat: 'arqueiro', ab: ['congelar', 'lentidao', 'flechaDupla'], up: { flechaDupla: 6 }, range: 4, manual: true },
  corvin: { min: 5, max: 6, wait: 4, stats: { 5: [6, 8], 6: [8, 9] }, ab: ['furia', 'perfurar'], up: { perfurar: 6 }, range: 2, manual: true },
  aethra: { min: 5, max: 6, wait: 8, stats: { 5: [4, 6], 6: [6, 6] }, ab: ['tempestadeArcana', 'raioCadeia'], range: 4, manual: true },
  grub: { min: 1, max: 5, wait: 2, stats: { 1: [2, 3], 3: [3, 6], 4: [5, 6], 5: [5, 8] }, ab: ['chamadoMatilha', 'sangramento'], up: { sangramento: 5 }, range: 2, manual: true },
  skarr: { min: 4, max: 6, wait: 3, stats: { 4: [6, 4], 5: [7, 5], 6: [8, 7] }, ab: ['diagFrente', 'retaguarda', 'veneno', 'banqueteToxico'], up: { veneno: 5, banqueteToxico: 6 }, range: 1, manual: true },
  bufo: { min: 1, max: 5, wait: 2, stats: { 1: [2, 3], 3: [3, 4], 4: [4, 4], 5: [5, 4] }, ab: ['perfurar'], up: { perfurar: 5 }, range: 4, manual: true },
  trokk: { min: 5, max: 6, wait: 5, stats: { 5: [6, 8], 6: [7, 10] }, ab: ['diagFrente', 'auraAtaque', 'furia'], up: { furia: 6 }, range: 1, desc: { auraAtaque: 'Aliados Monstros ganham +1 de ataque.' }, manual: true, aura: { race: 'monstro', atk: 1 } },
  magra: { min: 3, max: 5, wait: 3, stats: { 3: [1, 12], 4: [2, 15], 5: [2, 20] }, ab: ['explosao'], range: 1, manual: true },
  fenra: { min: 3, max: 5, wait: 2, stats: { 3: [2, 6], 4: [2, 8], 5: [3, 8] }, ab: ['auraVida', 'chamadoMatilha'], up: { chamadoMatilha: 5 }, range: 1, desc: { auraVida: 'Aliados Necromantes ganham +2 de vida.' }, manual: true, aura: { race: 'necromante', hp: 2 } },
  spindra: { min: 3, max: 5, wait: 2, stats: { 3: [4, 2], 4: [5, 2], 5: [6, 3] }, ab: ['veneno'], up: { veneno: 5 }, range: 4, manual: true },
  ghul: { min: 1, max: 5, wait: 1, stats: { 1: [2, 4], 3: [3, 6], 4: [4, 7], 5: [5, 8] }, ab: ['salto', 'banqueteToxico'], up: { banqueteToxico: 5 }, range: 1, manual: true },
  krag: { min: 4, max: 6, wait: 3, stats: { 4: [5, 8], 5: [6, 9], 6: [7, 11] }, ab: ['investida', 'ombrada', 'ondaChoque'], up: { ombrada: 5, ondaChoque: 6 }, range: 1, manual: true },
  ysmera: { min: 1, max: 5, wait: 1, stats: { 1: [1, 4], 3: [2, 5], 4: [3, 5], 5: [4, 6] }, cat: 'suporte', ab: ['veneno'], range: 4, manual: true },
  borgo: { min: 4, max: 6, wait: 4, stats: { 4: [1, 16], 5: [2, 22], 6: [2, 24] }, ab: ['regeneracao', 'provocar', 'espinhos'], up: { espinhos: 5 }, range: 1, manual: true },
  rhazor: { min: 3, max: 5, wait: 3, stats: { 3: [4, 5], 4: [5, 7], 5: [6, 7] }, ab: ['reiMatilha'], range: 2, manual: true },
  oculus: { min: 5, max: 6, wait: 6, stats: { 5: [5, 3], 6: [6, 4] }, ab: ['pressao', 'venenoRapido', 'praga'], range: 4, manual: true }, // v0.74.0: habilidades extremas; ataque já como aparece (fora do × 2)
  grendar: { min: 5, max: 6, wait: 4, stats: { 5: [2, 21], 6: [3, 25] }, ab: ['protetor', 'pulsoVital'], up: { pulsoVital: 6 }, range: 1, manual: true },
  kolossus: { min: 5, max: 6, wait: 6, stats: { 5: [2, 20], 6: [3, 23] }, ab: ['couracaAdaptativa', 'provocar', 'guarda'], up: { guarda: 6 }, range: 1, tweaks: ['couracaMagica'], desc: { couracaAdaptativa: 'Fica mais resistente a magia e se cura a cada golpe físico recebido.' }, manual: true },
  vharga: { min: 5, max: 6, wait: 6, stats: { 5: [6, 7], 6: [7, 8] }, cat: 'dps', ab: ['execucao', 'menorVida', 'vampirismo'], up: { vampirismo: 6 }, range: 2, dmg: 'magico', tweaks: ['vampirismoTotal', 'predadorVidaCheia'], desc: { menorVida: 'Ataca o inimigo com menos vida. +3 se ele estiver com a vida cheia.', vampirismo: 'Recupera toda a vida ao derrotar um inimigo.' }, manual: true },
  ossian: { min: 1, max: 5, wait: 1, stats: { 1: [3, 2], 3: [4, 3], 4: [4, 5], 5: [5, 6] }, ab: ['golpeAtravessado'], up: { golpeAtravessado: 5 }, range: 2, manual: true },
  mira: { min: 1, max: 5, wait: 2, stats: { 1: [2, 3], 3: [2, 5], 4: [3, 5], 5: [3, 7] }, ab: ['chamadoSombrio'], range: 4, manual: true },
  grav: { min: 1, max: 5, wait: 1, stats: { 1: [2, 6], 3: [2, 10], 4: [2, 13], 5: [3, 16] }, ab: ['renascer'], up: { renascer: 5 }, range: 1, manual: true },
  pira: { min: 5, max: 6, wait: 5, stats: { 5: [5, 5], 6: [7, 5] }, ab: ['queimadura', 'brasa', 'contagio'], up: { contagio: 6 }, range: 4, manual: true, tweaks: ['contagioFogo'], desc: { contagio: 'Quando um inimigo cai com maldição, ela passa para o inimigo mais próximo; as queimaduras dele passam para todos os vizinhos (até 3 em cada).' } },
  lethe: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [3, 3], 4: [4, 4], 5: [4, 6] }, cat: 'arqueiro', ab: ['olhoAguia'], up: { olhoAguia: 5 }, range: 4, manual: true },
  cador: { min: 3, max: 5, wait: 3, stats: { 3: [3, 4], 4: [4, 5], 5: [5, 5] }, ab: ['veneno'], range: 4, manual: true },
  brunna: { min: 5, max: 6, wait: 4, stats: { 5: [6, 8], 6: [7, 10] }, ab: ['impeto', 'vinganca', 'diagFrente'], up: { diagFrente: 6 }, range: 1, manual: true },
  wex: { min: 1, max: 5, wait: 2, stats: { 1: [2, 2], 3: [3, 3], 4: [4, 3], 5: [5, 4] }, ab: ['maldicao'], up: { maldicao: 5 }, range: 4, manual: true },
  morrigan: { min: 3, max: 5, wait: 2, stats: { 3: [4, 5], 4: [5, 6], 5: [6, 7] }, ab: ['diagFrente'], range: 1, manual: true },
  thane: { min: 4, max: 6, wait: 4, stats: { 4: [1, 16], 5: [2, 21], 6: [2, 25] }, ab: ['provocar', 'espinhos', 'cascaReativa'], up: { cascaReativa: 5 }, range: 1, manual: true },
  ivra: { min: 5, max: 6, wait: 4, stats: { 5: [3, 9], 6: [4, 11] }, ab: ['auraVida', 'purificar', 'sopro'], up: { sopro: 6 }, range: 4, desc: { auraVida: 'Aliados Necromantes ganham +2 de vida.' }, manual: true, aura: { race: 'necromante', hp: 2 } },
  sabbath: { min: 4, max: 6, wait: 3, stats: { 4: [5, 6], 5: [6, 8], 6: [8, 9] }, ab: ['diagFrente', 'sangramento', 'ataqueCostas'], up: { ataqueCostas: 5 }, range: 1, manual: true },
  nocturna: { min: 4, max: 6, wait: 5, stats: { 4: [4, 5], 5: [5, 5], 6: [6, 6] }, ab: ['maldicao', 'veneno', 'queimadura'], up: { veneno: 5, queimadura: 6 }, range: 4, manual: true },
  ghor: { min: 5, max: 6, wait: 6, stats: { 5: [2, 22], 6: [3, 25] }, ab: ['provocar', 'guarda', 'regeneracao'], up: { regeneracao: 6 }, range: 1, manual: true },
  lamenta: { min: 3, max: 5, wait: 3, stats: { 3: [3, 4], 4: [4, 4], 5: [5, 5] }, ab: ['vinganca'], range: 4, manual: true },
  drakon: { min: 3, max: 5, wait: 2, stats: { 3: [3, 7], 4: [4, 9], 5: [5, 9] }, ab: ['legiao'], range: 2, manual: true },
  sanguis: { min: 5, max: 6, wait: 5, stats: { 5: [5, 10], 6: [7, 11] }, ab: ['sedeEterna', 'critico', 'investida'], up: { investida: 6 }, range: 1, manual: true },
  elegia: { min: 3, max: 5, wait: 4, stats: { 3: [2, 6], 4: [3, 6], 5: [3, 8] }, ab: ['ressurreicao'], range: 4, manual: true },
};
