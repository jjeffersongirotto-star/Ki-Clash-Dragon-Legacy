import type { AbilityId, Race } from './types';

/**
 * v0.23.0 — habilidades que antes melhoravam num NÍVEL agora melhoram num DEGRAU global (raridade − 1) × 3 + degrau:
 * o primeiro degrau em que aquele nível já estava garantido na escada antiga (nível 20 → Incomum+, 25 → Raro, 30 → Raro+).
 */
export const STEP_INCOMUM_PLUS = 4;
export const STEP_RARO = 6;
export const STEP_RARO_PLUS = 7;

/**
 * Registro de habilidades orientado a dados. O motor de batalha consulta
 * estas flags/valores; para criar uma habilidade nova basta registrá-la aqui
 * e tratar o gancho correspondente em battle.ts.
 *
 * `power(stars, step)` define a força da habilidade conforme a RARIDADE da carta (`stars` = 1 Comum … 6 Mítico) e o
 * degrau global (`step` = (raridade − 1) × 3 + degrau; v0.23.0, no lugar do nível);
 * o degrau "+" não muda habilidades (v0.10),
 * sempre com teto (`cap`) para que nenhuma unidade fique invencível.
 */
export interface AbilityDef {
  id: AbilityId;
  name: string;
  description: string;
  icon: string;
  /** v0.65.0: descrição antiga (sem números), para reconhecer textos não editados salvos no editor */
  legacyDescription?: string;
  /** v0.65.0: descrição com o valor da raridade (v = força nessa raridade) */
  text?: (v: number, stars: number) => string;
  /** v0.64.7: descrição própria de uma raridade (undefined = a padrão) */
  descAt?: (stars: number) => string | undefined;
  /** texto curto de evolução por estrela/nível (exibido nas telas) */
  scaling?: string;
  /** força atual da habilidade (já limitada pelo teto) */
  power?: (stars: number, step: number) => number;
  /** como exibir a força atual */
  powerLabel?: (p: number) => string;
  /** gancho de mira (sempre na própria fileira, exceto diagonais) */
  targeting?: 'diagFrente' | 'diagTras' | 'retaguarda' | 'menorVida' | 'longoAlcance' | 'maiorAtaque' | 'costas';
  /** bônus de alcance */
  rangeBonus?: number;
  /** alcance (em colunas à frente) da mira especial */
  reach?: number;
  /** Salto: anda SALTO_MOVE (3) casas fixas e pode pular 1 unidade (inclusive inimiga) */
  jump?: boolean;
  /** ao derrotar: invoca uma unidade */
  onKillSummon?: string;
  /** ao ser atingido por físico corpo a corpo de frente: contra-ataca */
  counter?: boolean;
  /** aura: reduz o ataque de todos os inimigos (valor = power) */
  enemyAtkAura?: boolean;
  /** não pode ser empurrado */
  unpushable?: boolean;
  /** ao sofrer golpe físico corpo a corpo de frente: devolve `power` de dano fixo */
  thorns?: boolean;
  /** no início da ação: cura `power` o aliado mais ferido da própria fileira */
  healRow?: boolean;
  /** aura: aliados vizinhos ganham `power` de ataque (não acumula) */
  allyAtkAura?: boolean;
  /** ao acertar uma unidade: `power` de dano na unidade inimiga da mesma coluna na outra fileira */
  splashOtherRow?: boolean;
  /** `power` de dano extra contra o Comandante */
  heroBonus?: boolean;
  /** ignora `power` de resistência */
  pierce?: boolean;
  /** `power` de dano extra em alvos a 2 ou mais casas */
  farBonus?: boolean;
  /** `power` de dano extra contra unidades de longo alcance */
  rangedBonus?: boolean;
  /** `power` de dano extra em alvos com a vida cheia */
  fullHpBonus?: boolean;
  /** v0.17.0: resistência é habilidade (decisão 14) — valor por cor */
  resBonus?: (stars: number) => { phys: number; mag: number };
  /** v0.17.0: Vigia — age antes dos outros, de trás para frente */
  alert?: boolean;
  /** v0.17.0: Renascer — ao morrer pela 1ª vez, volta com `power`% da vida */
  revive?: boolean;
  /** v0.17.0: Anjo da Guarda — 1 vez por partida salva da morte um aliado vizinho (ou ele mesmo) */
  guardian?: boolean;
  /** v0.17.0: Reflexo de Magia — devolve `power`% do dano mágico (ataques e feitiços) */
  spellReflect?: boolean;
  /** v0.17.0: empurra o alvo 1 casa ao acertar corpo a corpo de frente */
  pushOnHit?: boolean;
  /** v0.17.0: ao entrar em campo, traz da Necropolis a última carta aliada derrotada */
  necro?: boolean;
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

/** Tetos globais */
export const RES_CAP = 3;
/** v0.64.3: a Couraça Adaptativa vai até 4 de resistência física (pedido do jogador; antes 3, o mesmo teto geral). */
export const COURACA_CAP = 4;
export const AURA_CAP = 2;
export const MINION_CAP = 3;
/** bônus de ataque máximo vindo de aliados (Tambor de Guerra) */
export const BUFF_CAP = 2;

export const ABILITIES: Record<AbilityId, AbilityDef> = {
  diagFrente: {
    id: 'diagFrente',
    name: 'Corte Diagonal',
    // v0.75.3 (pedido do jogador): ataca só na sua vez, como as outras cartas; a habilidade muda apenas a ordem do alvo —
    // atrás, diagonal de trás, ao lado, frente e diagonal da frente. Protege o Comandante de quem passou pela linha.
    description: 'Na sua vez, escolhe o alvo nesta ordem: atrás, diagonal de trás, ao lado, frente e diagonal da frente.',
    descAt: (s) =>
      s <= 2
        ? 'Na sua vez, escolhe o alvo nesta ordem: atrás, diagonal de trás e frente.'
        : s <= 4
          ? 'Na sua vez, escolhe o alvo nesta ordem: atrás, diagonal de trás, ao lado, frente e diagonal da frente.'
          : 'Na sua vez, escolhe o alvo nesta ordem: atrás, diagonal de trás, ao lado, frente e diagonal da frente. Corte duplo: também acerta o próximo inimigo dessa ordem.',
    icon: '↗',
    targeting: 'diagFrente',
    scaling: 'Raro em diante: também ao lado e na diagonal da frente. Lendário em diante: corte duplo — também acerta o próximo inimigo dessa ordem.',
    power: (s) => (s >= 5 ? 1 : 0),
    powerLabel: (p) => (p ? 'corte duplo' : 'sem corte duplo'),
  },
  diagTras: {
    id: 'diagTras',
    name: 'Golpe Reverso',
    description: 'Prioriza o inimigo na diagonal logo atrás (pega quem passou por ele na outra fileira).',
    icon: '↙',
    targeting: 'diagTras',
  },
  guarda: {
    id: 'guarda',
    name: 'Postura de Guarda',
    description: 'Resistência física: reduz o dano de cada golpe físico.',
    icon: '🛡',
    scaling: 'Resistência física 1 (Comum–Incomum) · 2 (Raro) · 3 (Épico, máx.).',
    resBonus: (s) => ({ phys: s >= 4 ? 3 : s >= 3 ? 2 : 1, mag: 0 }),
    power: (s) => (s >= 4 ? 3 : s >= 3 ? 2 : 1),
    powerLabel: (p) => `resist. física ${p}`,
  },
  salto: {
    id: 'salto',
    name: 'Salto Vendaval',
    description: 'Move-se sempre saltando para a 3ª casa à frente, por cima de aliados ou inimigos (2ª ou 1ª se a de cima estiver ocupada). Salta também por cima do inimigo da frente. Ao cair, ataca com bônus.',
    icon: '⤴',
    jump: true,
    scaling: 'Salto: sempre até a 3ª casa (fixo, não aumenta com raridade nem degrau) · Bônus de investida (logo depois do salto): +1 em Raro, +2 em Raro+ e Raro++, +3 a partir de Épico (máx. +3).',
    power: (s, g) => clamp(Math.max(0, s - 2) + (g >= STEP_RARO_PLUS ? 1 : 0), 3),
    powerLabel: (p) => `investida +${p}`,
  },
  longoAlcance: {
    id: 'longoAlcance',
    name: 'Longo Alcance',
    description: 'Ataca o inimigo mais próximo até 4 casas à frente na sua fileira (inclusive o Comandante). Não avança quando consegue atacar.',
    icon: '🎯',
    rangeBonus: 3,
  },
  flechaDupla: {
    id: 'flechaDupla',
    name: 'Flecha Dupla',
    description: 'Dispara uma segunda flecha no mesmo alvo.',
    icon: '➶',
    scaling: 'Incomum: 2ª flecha de 1 · a partir de Raro: 3 (máx. 3).',
    power: (s, g) => clamp(s - 1 + (g >= STEP_RARO ? 1 : 0), 3),
    powerLabel: (p) => (p ? `2ª flecha ${p}` : 'sem 2ª flecha'),
  },
  perfurante: {
    id: 'perfurante',
    name: 'Feixe Perfurante',
    description: 'O feixe atravessa a fileira: acerta o inimigo mais próximo e também os que estão atrás dele no alcance (só na própria fileira).',
    icon: '⇶',
    scaling: 'Dano nos de trás: 50% (Incomum) · 75% (Raro em diante, máx.).',
    power: (s) => (s >= 3 ? 75 : 50),
    powerLabel: (p) => `atrás ${p}%`,
  },
  retaguarda: {
    id: 'retaguarda',
    name: 'Emboscada',
    description: 'Ataca o inimigo mais distante da sua fileira até 2 casas à frente, ignorando parte da resistência.',
    icon: '🗡️',
    targeting: 'retaguarda',
    reach: 2,
    scaling: 'Perfura 2 de resistência em Raro e 3 a partir de Épico (máx. 3).',
    power: (s, g) => clamp(s - 2 + (g >= STEP_RARO ? 1 : 0), 3),
    powerLabel: (p) => `perfura ${p}`,
  },
  menorVida: {
    id: 'menorVida',
    name: 'Instinto Predador',
    description: 'Ataca o inimigo com menos vida da sua fileira até 2 casas à frente. Causa dano extra em alvos com metade da vida ou menos.',
    icon: '🩸',
    targeting: 'menorVida',
    reach: 2,
    scaling: 'Execução: +2 em Raro e +3 a partir de Épico (máx. +3).',
    power: (s, g) => clamp(s - 2 + (g >= STEP_RARO ? 1 : 0), 3),
    powerLabel: (p) => `execução +${p}`,
  },
  prole: {
    id: 'prole',
    name: 'Prole Sombria',
    description:
      'Ao derrotar um inimigo, uma Cria Sombria (maga frágil com ataque mágico até 2 casas à frente) surge no campo. Crias que derrotam alguém também geram novas crias. Máximo de 3 crias por lado.',
    icon: '🥚',
    onKillSummon: 'cria',
    scaling: 'Cria: ataque 2 e vida 1 (Lendário) · ataque 3 e vida 2 (Mítico).',
    power: (s) => (s >= 6 ? 2 : 1),
    powerLabel: (p) => `cria com ${p} de vida`,
  },
  contraGolpe: {
    id: 'contraGolpe',
    name: 'Punho Espelhado',
    description:
      'Ao sofrer ataque físico corpo a corpo de frente, contra-ataca com ataque multiplicado e empurra o agressor 1 casa para trás.',
    icon: '🔁',
    counter: true,
    scaling: 'Multiplicador: ×2 (Lendário) · ×2,25 (Mítico, máx.).',
    power: (s) => (s >= 6 ? 2.25 : 2),
    powerLabel: (p) => `contra ×${String(p).replace('.', ',')}`,
  },
  sifao: {
    id: 'sifao',
    name: 'Sifão de Energia',
    description: 'Enquanto estiver em campo, todos os inimigos perdem ataque (redução total máxima de 2, ataque mínimo 1).',
    icon: '🌀',
    enemyAtkAura: true,
    scaling: '−1 de ataque (Épico–Lendário) · −2 (Mítico).',
    power: (s) => (s >= 6 ? 2 : 1),
    powerLabel: (p) => `inimigos −${p} ataque`,
  },
  lotus: {
    id: 'lotus',
    name: 'Bênção do Lótus',
    description: 'No início da sua ação, cura os 2 aliados vizinhos mais feridos (inclusive diagonais e a outra fileira).',
    icon: '✚',
    scaling: 'Cura 2 em Incomum · 3 em Incomum+, Incomum++ e Raro · 4 a partir de Épico (máx. 4).',
    power: (s, g) => clamp((s >= 4 ? 3 : 2) + (g >= STEP_INCOMUM_PLUS ? 1 : 0), 4),
    powerLabel: (p) => `cura ${p}`,
  },
  inabalavel: {
    id: 'inabalavel',
    name: 'Inabalável',
    description: 'Não pode ser empurrado. Resistência física (e mágica no Épico).',
    icon: '⛰',
    scaling: 'Resistência física 2 (Incomum) · 3 (Raro–Épico) · resistência mágica 1 no Épico.',
    resBonus: (s) => ({ phys: s >= 3 ? 3 : 2, mag: s >= 4 ? 1 : 0 }),
    power: (s) => (s >= 3 ? 3 : 2),
    powerLabel: (p) => `resist. física ${p}`,
    unpushable: true,
  },
  disparoSombrio: {
    id: 'disparoSombrio',
    name: 'Disparo Sombrio',
    description: 'Ataque mágico no inimigo mais próximo até 2 casas à frente na sua fileira (inclusive o Comandante). Não avança quando consegue atacar.',
    icon: '🌑',
    rangeBonus: 1,
  },
  // ---------- personagens iniciais (Comum → Épico) ----------
  espinhos: {
    id: 'espinhos',
    name: 'Couraça de Espinhos',
    description: 'Quem o ataca corpo a corpo de frente sofre dano fixo de volta (se ele sobreviver ao golpe). Couraça: resistência física 1.',
    icon: '🌵',
    thorns: true,
    resBonus: () => ({ phys: 1, mag: 0 }),
    scaling: 'Devolve 1 (Comum–Incomum) · 2 (Raro) · 3 (Épico, máx.).',
    power: (s) => (s >= 4 ? 3 : s >= 3 ? 2 : 1),
    powerLabel: (p) => `devolve ${p}`,
  },
  sopro: {
    id: 'sopro',
    name: 'Sopro Restaurador',
    description: 'No início da sua ação, cura o aliado mais ferido da própria fileira (qualquer distância).',
    icon: '🍃',
    healRow: true,
    scaling: 'Cura 1 (Comum–Incomum) · 2 (Raro) · 3 (Épico, máx.).',
    power: (s) => (s >= 4 ? 3 : s >= 3 ? 2 : 1),
    powerLabel: (p) => `cura ${p}`,
  },
  tambor: {
    id: 'tambor',
    name: 'Tambor de Guerra',
    description: 'Enquanto estiver em campo, os aliados vizinhos (inclusive diagonais e a outra fileira) ganham ataque. Vários tambores não se somam.',
    icon: '🥁',
    allyAtkAura: true,
    scaling: '+1 de ataque (Comum–Raro) · +2 (Épico, máx.).',
    power: (s) => (s >= 4 ? 2 : 1),
    powerLabel: (p) => `vizinhos +${p} ataque`,
  },
  brasa: {
    id: 'brasa',
    name: 'Explosão de Brasas',
    description: 'Ao acertar uma unidade, a explosão também atinge com dano mágico o inimigo da mesma coluna na outra fileira.',
    icon: '💥',
    splashOtherRow: true,
    scaling: 'Explosão de 1 (Comum–Incomum) · 2 (Raro–Épico, máx.).',
    power: (s) => (s >= 3 ? 2 : 1),
    powerLabel: (p) => `explosão ${p}`,
  },
  mare: {
    id: 'mare',
    name: 'Maré Implacável',
    description: 'Causa dano extra ao atacar o Comandante inimigo.',
    icon: '🌊',
    heroBonus: true,
    scaling: '+1 no Comandante (Comum–Incomum) · +2 (Raro) · +3 (Épico, máx.).',
    power: (s) => (s >= 4 ? 3 : s >= 3 ? 2 : 1),
    powerLabel: (p) => `Comandante +${p}`,
  },
  precisao: {
    id: 'precisao',
    name: 'Tiro Certeiro',
    description: 'A flecha ignora parte da resistência física do alvo.',
    icon: '➹',
    pierce: true,
    scaling: 'Ignora 1 de resistência (Comum–Incomum) · 2 (Raro–Épico, máx.).',
    power: (s) => (s >= 3 ? 2 : 1),
    powerLabel: (p) => `perfura ${p}`,
  },
  olhoAguia: {
    id: 'olhoAguia',
    name: 'Olho de Águia',
    description: 'Causa dano extra em unidades a 2 ou mais casas de distância (quanto mais longe, mais certeiro).',
    icon: '🦅',
    farBonus: true,
    scaling: '+1 de dano à distância (Comum–Incomum) · +2 (Raro–Épico, máx.).',
    power: (s) => (s >= 3 ? 2 : 1),
    powerLabel: (p) => `longe +${p}`,
  },
  cacaMagos: {
    id: 'cacaMagos',
    name: 'Caça-Conjuradores',
    description: 'Prioriza unidades de longo alcance (magos, arqueiros e suportes à distância) da sua fileira até 2 casas à frente.',
    icon: '🪓',
    targeting: 'longoAlcance',
    reach: 2,
    rangedBonus: true,
    scaling: 'Dano extra nelas: +1 (Comum–Incomum) · +2 (Raro–Épico, máx.).',
    power: (s) => (s >= 3 ? 2 : 1),
    powerLabel: (p) => `caçada +${p}`,
  },
  surpresa: {
    id: 'surpresa',
    name: 'Ataque Surpresa',
    description: 'Mira o inimigo de maior ataque da sua fileira até 2 casas à frente e causa dano extra em quem ainda está com a vida cheia.',
    icon: '🐾',
    targeting: 'maiorAtaque',
    reach: 2,
    fullHpBonus: true,
    scaling: 'Dano extra: +1 (Comum–Incomum) · +2 (Raro–Épico, máx.).',
    power: (s) => (s >= 3 ? 2 : 1),
    powerLabel: (p) => `surpresa +${p}`,
  },
  // ---------- v0.17.0 (fase 2) ----------
  vigia: {
    id: 'vigia',
    name: 'Vigia',
    description: 'Em alerta: age antes de todas as outras unidades do lado, de trás para frente (o Vigia mais recuado primeiro).',
    icon: '👁',
    alert: true,
  },
  renascer: {
    id: 'renascer',
    name: 'Renascer',
    description: 'Na primeira vez que cai, renasce na mesma casa com parte da vida (uma vez por partida). Não vai para a Necropolis.',
    icon: '♻',
    revive: true,
    scaling: 'Volta com 30% da vida (Raro) · 40% (Épico) · 50% (Lendário, máx.).',
    power: (s) => (s >= 5 ? 50 : s >= 4 ? 40 : 30),
    powerLabel: (p) => `renasce com ${p}%`,
  },
  anjo: {
    id: 'anjo',
    name: 'Anjo da Guarda',
    description: 'Uma vez por partida, quando ela ou um aliado vizinho (inclusive diagonais) cairia, o golpe deixa o aliado com 1 de vida.',
    icon: '👼',
    guardian: true,
  },
  reflexo: {
    id: 'reflexo',
    name: 'Reflexo de Magia',
    description: 'Dano mágico recebido (ataques e feitiços) é reduzido e a parte refletida volta para quem atacou (feitiço: para o Comandante de quem lançou).',
    icon: '🪞',
    spellReflect: true,
    scaling: 'Reflete 30% (Épico) · 40% (Lendário) · 50% (Mítico, máx.).',
    power: (s) => (s >= 6 ? 50 : s >= 5 ? 40 : 30),
    powerLabel: (p) => `reflete ${p}%`,
  },
  ombrada: {
    id: 'ombrada',
    name: 'Ombrada',
    description: 'Ao acertar um inimigo corpo a corpo de frente, causa +2 de dano (+3 no Lendário e no Mítico) e empurra o alvo 1 casa para trás (se a casa estiver livre).',
    icon: '💢',
    pushOnHit: true,
  },
  necromancia: {
    id: 'necromancia',
    name: 'Chamado da Necropolis',
    description: 'Ao entrar em campo, traz de volta da Necropolis a última carta aliada derrotada: ela volta para a mão já pronta (ou para o baralho, com a mão cheia).',
    icon: '⚰️',
    necro: true,
  },
  barreira: {
    id: 'barreira',
    name: 'Barreira Arcana',
    description: 'Resistência mágica: reduz o dano de cada golpe mágico.',
    icon: '🔰',
    scaling: 'Resistência mágica 1 (Incomum–Raro) · 2 (Épico, máx.).',
    resBonus: (s) => ({ phys: 0, mag: s >= 4 ? 2 : 1 }),
    power: (s) => (s >= 4 ? 2 : 1),
    powerLabel: (p) => `resist. mágica ${p}`,
  },
  // ---------- v0.30.0: habilidades das 99 cartas novas (CARTAS.md) ----------
  critico: {
    id: 'critico',
    name: 'Golpe Crítico',
    description: 'Cada golpe principal tem chance de causar o dobro de dano.',
    icon: '🎯',
    scaling: 'Chance de 25% (Comum–Épico) · 30% (Lendário e Mítico).',
    power: (s) => (s >= 5 ? 30 : 25),
    powerLabel: (p) => `crítico ${p}%`,
  },
  provocar: {
    id: 'provocar',
    name: 'Provocar',
    description: 'Os inimigos que podem atingi-lo são obrigados a atacá-lo (na fileira dele, no alcance deles, ou na diagonal para quem corta na diagonal).',
    icon: '🗯️',
  },
  sangramento: {
    id: 'sangramento',
    name: 'Sangramento',
    description: 'Golpes físicos abrem feridas: o alvo perde 1 de vida por turno por 3 turnos, e mais 1 em cada turno em que andar.',
    icon: '🩸',
    power: () => 1,
  },
  lentidao: {
    id: 'lentidao',
    name: 'Lentidão',
    description: 'O alvo fica lento por 2 turnos: anda só 1 casa e perde o ataque no primeiro desses turnos.',
    icon: '🐌',
  },
  ataqueCostas: {
    id: 'ataqueCostas',
    name: 'Golpe pelas Costas',
    description: 'Ataca primeiro o inimigo que já passou por ele na mesma fileira (logo atrás dele). Causa dano extra em quem está atrás dele ou lutando com outro aliado seu.',
    icon: '🔙',
    targeting: 'costas',
    power: () => 1,
    powerLabel: (p) => `costas +${p}`,
  },
  veneno: {
    id: 'veneno',
    name: 'Veneno',
    description: 'O alvo fica envenenado: perde vida no começo de cada turno dele por 3 turnos. Não acumula; um novo golpe renova.',
    icon: '🧪',
    scaling: '1 por turno (Comum–Raro) · 2 (Épico em diante).',
    power: (s) => (s >= 4 ? 2 : 1),
    powerLabel: (p) => `veneno ${p}/turno`,
  },
  maldicao: {
    id: 'maldicao',
    name: 'Maldição',
    description: 'O alvo recebe +25% de dano de todas as fontes por 2 turnos.',
    icon: '🕯️',
    power: () => 25,
    powerLabel: (p) => `+${p}% de dano`,
  },
  purificar: {
    id: 'purificar',
    name: 'Purificar',
    description: 'No início da sua ação, tira um efeito ruim (veneno, queimadura, sangramento, congelamento, atordoamento, lentidão ou maldição) do aliado vizinho mais afetado (ou dele mesmo).',
    icon: '🌿',
  },
  furia: {
    id: 'furia',
    name: 'Fúria',
    description: 'Ganha +1 de ataque a cada inimigo derrotado (por qualquer aliado), até +3.',
    icon: '📈',
    power: () => 3,
    powerLabel: (p) => `até +${p}`,
  },
  regeneracao: {
    id: 'regeneracao',
    name: 'Regeneração',
    description: 'No fim de cada turno dele, recupera vida.',
    icon: '💗',
    scaling: 'Recupera 1 (Comum–Raro) · 2 (Épico em diante).',
    power: (s) => (s >= 4 ? 2 : 1),
    powerLabel: (p) => `+${p} por turno`,
  },
  explosao: {
    id: 'explosao',
    name: 'Explosão',
    description: 'Ao morrer, causa dano em todos os inimigos vizinhos (inclusive diagonais e a outra fileira).',
    icon: '💥',
    scaling: '2 de dano (Comum–Raro) · 3 (Épico em diante).',
    power: (s) => (s >= 4 ? 3 : 2),
    powerLabel: (p) => `explode ${p}`,
  },
  congelar: {
    id: 'congelar',
    name: 'Congelamento',
    description: 'Ao acertar, 50% de chance de congelar o alvo: ele não ataca no próximo turno (ainda pode andar). Não congela o mesmo alvo duas vezes seguidas.',
    icon: '❄️',
    power: () => 50,
    powerLabel: (p) => `${p}% de congelar`,
  },
  gritoGuerra: {
    id: 'gritoGuerra',
    name: 'Grito de Guerra',
    description: 'Enquanto estiver vivo, todos os aliados da MESMA FILEIRA ganham +1 de ataque (não soma com o Tambor de Guerra; teto de bônus 2).',
    icon: '📯',
    power: () => 1,
    powerLabel: (p) => `fileira +${p}`,
  },
  protetor: {
    id: 'protetor',
    name: 'Protetor',
    description: 'Recebe no lugar dos aliados vizinhos parte do dano que eles sofreriam.',
    icon: '🛡️',
    scaling: '30% do dano (Comum–Raro) · 40% (Épico em diante).',
    power: (s) => (s >= 4 ? 40 : 30),
    powerLabel: (p) => `protege ${p}%`,
  },
  perfurar: {
    id: 'perfurar',
    name: 'Perfurar',
    description: 'O ataque ignora escudos e TODA a resistência do alvo.',
    icon: '🗡️',
  },
  escudoInicial: {
    id: 'escudoInicial',
    name: 'Escudo de Entrada',
    description: 'Entra em campo com um escudo que absorve dano (dura até acabar).',
    icon: '🔰',
    scaling: 'Escudo de 3 (Comum–Raro) · 5 (Épico em diante).',
    power: (s) => (s >= 4 ? 5 : 3),
    powerLabel: (p) => `escudo ${p}`,
  },
  queimadura: {
    id: 'queimadura',
    name: 'Queimadura',
    description: 'O alvo pega fogo: sofre 1 de dano mágico no começo de cada turno dele. Acumula até 2 queimaduras (2 por turno).',
    icon: '🔥',
    scaling: 'Dura 2 turnos (Comum–Raro) · 3 (Épico em diante).',
    power: (s) => (s >= 4 ? 3 : 2),
    powerLabel: (p) => `${p} turnos`,
  },
  vampirismo: {
    id: 'vampirismo',
    name: 'Vampirismo',
    description: 'Cura a si mesmo numa parte do dano que causa.',
    icon: '🧛',
    scaling: '25% (Comum–Incomum) · 30% (Raro–Épico) · 35% (Lendário e Mítico).',
    power: (s) => (s >= 5 ? 35 : s >= 3 ? 30 : 25),
    powerLabel: (p) => `cura ${p}%`,
  },
  investida: {
    id: 'investida',
    name: 'Investida',
    description: 'Na primeira ação depois de entrar em campo, anda 2 casas a mais e o primeiro golpe causa +1 de dano.',
    icon: '🐎',
    power: () => 1,
    powerLabel: (p) => `investida +${p}`,
  },
  atordoar: {
    id: 'atordoar',
    name: 'Atordoamento',
    description: 'Ao acertar, 50% de chance de atordoar o alvo: no próximo turno ele não age (não anda, não ataca, não usa habilidade). Não atordoa o mesmo alvo duas vezes seguidas.',
    icon: '💫',
    power: () => 50,
    powerLabel: (p) => `${p}% de atordoar`,
  },
  teleporte: {
    id: 'teleporte',
    name: 'Teleporte',
    description: 'Uma vez por partida, no início da ação, pula para a casa livre logo atrás do inimigo mais avançado da fileira e o ataca pelas costas (+1 de dano).',
    icon: '🌀',
    power: () => 1,
  },
  anular: {
    id: 'anular',
    name: 'Selo do Vazio',
    description: 'Cada golpe físico tira TODAS as habilidades do alvo até o fim da partida (ele vira uma unidade sem habilidades). Não afeta Comandantes.',
    icon: '🚫',
  },
  ultimaResistencia: {
    id: 'ultimaResistencia',
    name: 'Vontade Inquebrável',
    description: 'Na primeira vez que receberia um golpe fatal, fica com 1 de vida e imune a todo dano até o fim do turno inimigo.',
    icon: '⏳',
  },
  evasao: {
    id: 'evasao',
    name: 'Evasão',
    description: 'Desvia de TODOS os ataques à distância (longo alcance, flechas e feitiços de 1 alvo). Se estiver congelado, atordoado ou lento, é atingido normalmente.',
    icon: '💨',
  },
  dominio: {
    id: 'dominio',
    name: 'Domínio Enfraquecedor',
    description: 'Enquanto estiver em campo, todos os inimigos perdem 1 de ataque (soma com o Sifão de Energia até o teto de −2). Cada ataque dele tira mais 1 de ataque do alvo (até −3 por alvo; ataque mínimo 1).',
    icon: '🌀',
    enemyAtkAura: true,
    power: () => 1,
    powerLabel: (p) => `inimigos −${p} ataque`,
  },
  copiador: {
    id: 'copiador',
    name: 'Copiador',
    description: 'Ao atacar um personagem, copia uma habilidade dele, ganha +1 de ataque e fica com ela até o fim da partida (de até 2 personagens diferentes).',
    icon: '🪞',
  },
  retaliacao: {
    id: 'retaliacao',
    name: 'Protocolo de Retaliação',
    description: 'Enquanto estiver em campo, quando o seu Comandante sofrer dano, o inimigo mais próximo dele sofre o mesmo dano (até 5 por vez).',
    icon: '⚖️',
    power: () => 5,
    powerLabel: (p) => `até ${p}`,
  },
  clone: {
    id: 'clone',
    name: 'Clone',
    description: 'Ao entrar em campo, cria uma cópia com metade da vida e do ataque na casa livre vizinha. A cópia não tem habilidades.',
    icon: '👥',
  },
  raioCadeia: {
    id: 'raioCadeia',
    name: 'Raio em Cadeia',
    description: 'O ataque salta para até mais 2 inimigos vizinhos do alvo, com 60% e 30% do dano.',
    icon: '⚡',
  },
  couracaAdaptativa: {
    id: 'couracaAdaptativa',
    name: 'Couraça Adaptativa',
    description: 'Começa com resistência física 1. Cada golpe físico recebido cura 1 de vida e soma +1 de resistência física (até 4).',
    icon: '🛡️',
    resBonus: () => ({ phys: 1, mag: 0 }),
  },
  execucao: {
    id: 'execucao',
    name: 'Execução',
    description: 'Derrota na hora o inimigo atingido (não o Comandante) se ele ficar com 25% da vida ou menos.',
    icon: '☠️',
    power: () => 25,
  },
  vinganca: {
    id: 'vinganca',
    name: 'Vingança',
    description: 'Ganha +1 de ataque a cada ALIADO derrotado, até +4.',
    icon: '🕯️',
    power: () => 4,
    powerLabel: (p) => `até +${p}`,
  },
  sedeEterna: {
    id: 'sedeEterna',
    name: 'Sede Eterna',
    description: 'Cada ataque tira vida EXTRA do alvo e cura ele mesmo nessa quantidade. Ao derrotar um inimigo, passa a "Marca da Sede" para o aliado mais próximo, que também tira 1 de vida extra por ataque e se cura (mas não passa a marca adiante).',
    icon: '🧛',
    scaling: '2 de vida extra (Lendário) · 3 (Mítico).',
    // v0.79.0: o Mítico vale o antigo Mítico++ (3)
    power: (s) => (s >= 6 ? 3 : 2),
    powerLabel: (p) => `drena ${p}`,
  },
  marcaSede: {
    id: 'marcaSede',
    name: 'Marca da Sede',
    description: 'Recebida da Sede Eterna: cada ataque tira 1 de vida extra do alvo e cura quem ataca.',
    icon: '🩸',
    power: () => 1,
    powerLabel: (p) => `drena ${p}`,
  },
  ressurreicao: {
    id: 'ressurreicao',
    name: 'Ressurreição',
    description: 'No início da ação, traz de volta ao campo, na casa livre mais próxima, o último aliado derrotado com 50% da vida. Uma vez a cada 10 rodadas (a primeira a partir da rodada 3).',
    icon: '✨',
    power: () => 50,
  },
  // v0.66.0: Aura de raça — a raça e o valor ficam na carta (balanceV2 `aura`)
  auraAtaque: {
    id: 'auraAtaque',
    name: 'Aura de Ataque',
    description: 'Enquanto estiver em campo, os outros aliados de uma raça ganham ataque. Cópias da mesma carta não somam.',
    icon: '🌟',
  },
  // v0.67.0: habilidades novas (ideias do jogo de referência)
  auraVida: { id: 'auraVida', name: 'Aura de Vida', description: 'Enquanto estiver em campo, os outros aliados de uma raça ganham vida (atual e máxima). Cópias da mesma carta não somam.', icon: '💚' },
  pressao: { id: 'pressao', name: 'Pressão no Comandante', description: 'No início do turno dele, causa dano direto no Comandante inimigo (ignora resistência).', icon: '🎯' },
  bateRecua: { id: 'bateRecua', name: 'Bate e Recua', description: 'Depois de atacar, recua para trás, saindo do alcance de quem está na frente.', icon: '↩️' },
  preparacao: { id: 'preparacao', name: 'Preparação', description: 'Ao entrar em campo, a carta da mão com mais espera perde rodadas de espera.', icon: '⏩' },
  reconstrucao: { id: 'reconstrucao', name: 'Reconstrução', description: 'Uma vez por partida, ao ser derrotado, tem chance de voltar com a vida cheia.', icon: '🔧' },
  disparoInstavel: { id: 'disparoInstavel', name: 'Disparo Instável', description: 'Cada golpe causa, ao acaso, 50%, 100%, 150% ou 200% do dano.', icon: '🎲' },
  arrancada: { id: 'arrancada', name: 'Arrancada', description: 'Na rodada em que entra em campo, anda casas a mais.', icon: '💨' },
  ondaCurativa: { id: 'ondaCurativa', name: 'Onda Curativa', description: 'No início da ação, cura o aliado mais ferido do campo inteiro.', icon: '🌊' },
  golpeFinal: { id: 'golpeFinal', name: 'Golpe Final', description: 'Todo golpe causa +1 de dano (+2 no Mítico), e o inimigo que ele derrotar não pode renascer, se reconstruir nem ser trazido de volta por Ressurreição.', icon: '⚔️' },
  golpeDuplo: { id: 'golpeDuplo', name: 'Golpe Duplo', description: 'Ataca duas vezes por turno.', icon: '✌️' },
  kiOculto: { id: 'kiOculto', name: 'Ki Oculto', description: 'Não pode ser alvo de feitiços de alvo único do inimigo e recebe 1 de dano a menos (2 no Mítico) de ataques de 2 casas ou mais.', icon: '🫥' },
  impeto: { id: 'impeto', name: 'Ímpeto', description: 'Depois de cada golpe que causa dano, ganha ataque (sem limite).', icon: '📈' },
  // v0.74.0: Oculus — habilidades extremas (só nele)
  venenoRapido: { id: 'venenoRapido', name: 'Olhar Venenoso', description: 'O inimigo atingido fica envenenado por 2 rodadas: perde vida no começo de cada turno dele, antes de agir. Um novo golpe do mesmo Oculus só renova as 2 rodadas; o veneno de Oculus diferentes soma.', icon: '🧪' },
  praga: { id: 'praga', name: 'Olhar Medonho', description: 'Ao entrar em campo, todos os inimigos perdem 1 de vida (pode derrotar). Enquanto ele estiver em campo, a vida máxima deles também fica 1 menor; quem entra depois perde 1 também. Quando ele sai, os inimigos recuperam a vida. Cópias somam.', icon: '👁️' },
  // v0.63.0: habilidades novas (ideias do jogador)
  contraCrescente: {
    id: 'contraCrescente',
    name: 'Contra-ataque Crescente',
    description:
      'Ao sofrer ataque físico corpo a corpo de frente, golpeia PRIMEIRO (antes de receber o dano) e ganha +1 de ataque a cada contra-ataque, sem limite. Depois do golpe, empurra o agressor 2 casas para trás.',
    icon: '🔄',
  },
  // v0.75.0: Balanceamento v3 — ataques em área (gerais), habilidades de raça e pilares
  golpeAmplo: { id: 'golpeAmplo', name: 'Golpe Amplo', description: 'Ao acertar, também causa dano no inimigo ao lado do alvo (mesma coluna, na outra fileira).', icon: '↕️' },
  golpeAtravessado: { id: 'golpeAtravessado', name: 'Golpe Atravessado', description: 'Ao acertar, também causa dano no inimigo logo atrás do alvo.', icon: '⇉' },
  ondaChoque: { id: 'ondaChoque', name: 'Onda de Choque', description: 'Ao acertar, também causa dano no inimigo ao lado e no inimigo logo atrás do alvo.', icon: '💢' },
  disciplina: { id: 'disciplina', name: 'Disciplina', description: 'Ganha ataque conforme os aliados Humanos em campo.', icon: '🥋' },
  constelacao: { id: 'constelacao', name: 'Constelação', description: 'Ganha ataque conforme os aliados Extraterrestres em campo.', icon: '✨' },
  sincronia: { id: 'sincronia', name: 'Sincronia', description: 'Ganha ataque conforme os aliados Androides em campo.', icon: '🔗' },
  ressonancia: { id: 'ressonancia', name: 'Ressonância Arcana', description: 'Ganha ataque conforme os aliados Magos Arcanos em campo.', icon: '🔮' },
  reiMatilha: { id: 'reiMatilha', name: 'Rei da Matilha', description: 'Ganha ataque conforme os aliados Monstros em campo.', icon: '👑' },
  legiao: { id: 'legiao', name: 'Legião', description: 'Ganha ataque conforme os aliados Necromantes em campo.', icon: '💀' },
  treinamento: { id: 'treinamento', name: 'Treinamento', description: 'Ao entrar em campo, as cartas Humanas da mão perdem espera.', icon: '⏩' },
  prepEstelar: { id: 'prepEstelar', name: 'Preparação Estelar', description: 'Ao entrar em campo, as cartas Extraterrestres da mão perdem espera.', icon: '⏩' },
  linhaMontagem: { id: 'linhaMontagem', name: 'Linha de Montagem', description: 'Ao entrar em campo, as cartas Androides da mão perdem espera.', icon: '⏩' },
  estudoArcano: { id: 'estudoArcano', name: 'Estudo Arcano', description: 'Ao entrar em campo, as cartas Magos Arcanos da mão perdem espera.', icon: '⏩' },
  chamadoMatilha: { id: 'chamadoMatilha', name: 'Chamado da Matilha', description: 'Ao entrar em campo, as cartas Monstros da mão perdem espera.', icon: '⏩' },
  chamadoSombrio: { id: 'chamadoSombrio', name: 'Chamado Sombrio', description: 'Ao entrar em campo, as cartas Necromantes da mão perdem espera.', icon: '⏩' },
  escudoGrupo: {
    id: 'escudoGrupo',
    name: 'Escudo Protetor',
    description: 'Ao entrar em campo, cada aliado vizinho (inclusive diagonais e a outra fileira) ganha um escudo que absorve dano (dura até acabar). Ele mesmo não ganha.',
    icon: '🛡️',
  },
  dobraEspacial: { id: 'dobraEspacial', name: 'Dobra Espacial', description: 'A cada 2 rodadas, puxa o inimigo de maior ataque no alcance para a casa livre logo à frente dos seus aliados daquela fileira.', icon: '🌌' },
  redeReparos: { id: 'redeReparos', name: 'Rede de Reparos', description: 'No início do turno, todos os Androides aliados em campo recuperam vida.', icon: '🛠️' },
  tempestadeArcana: { id: 'tempestadeArcana', name: 'Tempestade Arcana', description: 'A cada 3 rodadas, causa dano mágico em todos os inimigos em campo.', icon: '🌩️' },
  // v0.79.0: habilidades novas de Lendário e Mítico (pedido do jogador: a raridade muda o papel da carta)
  pousoPesado: { id: 'pousoPesado', name: 'Pouso Pesado', description: 'Ao cair de um Salto, causa dano em cada inimigo ao redor.', icon: '💥' },
  curaTransbordante: { id: 'curaTransbordante', name: 'Cura Transbordante', description: 'A cura que sobra vira escudo no aliado.', icon: '🫧' },
  estilhacar: { id: 'estilhacar', name: 'Estilhaçar', description: 'Causa mais dano em quem está congelado, lento ou atordoado.', icon: '🧊' },
  banqueteToxico: { id: 'banqueteToxico', name: 'Banquete Tóxico', description: 'Causa mais dano em quem está envenenado, queimando ou sangrando, e se cura.', icon: '🦂' },
  contagio: { id: 'contagio', name: 'Contágio', description: 'Quando um inimigo amaldiçoado cai, a maldição passa para o inimigo mais próximo.', icon: '🦠' },
  atraso: { id: 'atraso', name: 'Atraso', description: 'Ao entrar em campo, a carta da mão inimiga mais perto de entrar espera 1 rodada a mais.', icon: '⏳' },
  pactoMisto: { id: 'pactoMisto', name: 'Pacto Misto', description: 'Ganha ataque para cada raça diferente da dela entre os aliados em campo.', icon: '🤝' },
  pulsoVital: {
    id: 'pulsoVital',
    name: 'Pulso Vital',
    description: 'Sempre que sofre dano e continua de pé, os aliados nas casas ao redor ganham +1 de vida (também na vida máxima).',
    icon: '💗',
  },
  cascaReativa: {
    id: 'cascaReativa',
    name: 'Casca Reativa',
    description: 'Sempre que sofre dano e continua de pé, ganha +1 de resistência física, sem limite.',
    icon: '🪨',
  },
};

// ---------- v0.65.0: valores claros por raridade (Comum · Incomum · Raro · Épico · Lendário · Mítico), sem tetos padrão ----------
// v0.79.0: a 2ª posição (Incomum) não é mais usada — as raridades são Comum, Raro, Épico, Lendário e Mítico.
// Tambor, Preparo Estelar e Chamado da Matilha ficam em 1 até o Lendário (2 só no Mítico), decisão do jogador.
const RAR = ['Comum', '', 'Raro', 'Épico', 'Lendário', 'Mítico'];
const at = (vals: number[], s: number) => vals[Math.max(1, Math.min(6, s)) - 1];
const n = (v: number) => String(v).replace('.', ',');
type V65 = { v?: number[]; text: (v: number, s: number) => string; unit?: string };
const V65_TABLE: Partial<Record<AbilityId, V65>> = {
  guarda: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Reduz em ${v} o dano de cada golpe físico recebido.` },
  barreira: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Reduz em ${v} o dano de cada golpe mágico recebido.` },
  inabalavel: { v: [1, 1, 1, 2, 2, 2], text: (v, s) => { const m = at([0, 0, 0, 1, 1, 1], s); return `Não pode ser empurrado. Reduz em ${v} o dano físico${m ? ` e em ${m} o dano mágico` : ''} de cada golpe recebido.`; } },
  espinhos: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Reduz em 1 o dano físico recebido. Quem o ataca corpo a corpo de frente sofre ${v} de dano de volta.` },
  escudoInicial: { v: [2, 2, 2, 3, 3, 4], text: (v) => `Entra em campo com um escudo que absorve ${v} de dano. O escudo não some com o tempo: só acaba quando absorver esse dano.` },
  escudoGrupo: { v: [2, 2, 2, 3, 3, 3], text: (v) => `Ao entrar em campo, cada aliado vizinho (inclusive diagonais e a outra fileira) ganha um escudo que absorve ${v} de dano. O escudo só acaba quando absorver esse dano. Ele mesmo não ganha.` },
  sopro: { v: [1, 1, 1, 2, 2, 2], text: (v) => `No início da sua ação, cura ${v} de vida do aliado mais ferido da própria fileira (qualquer distância).` },
  lotus: { v: [1, 1, 1, 1, 2, 2], text: (v) => `No início da sua ação, cura ${v} de vida dos 2 aliados vizinhos mais feridos (inclusive diagonais e a outra fileira).` },
  regeneracao: { v: [1, 1, 1, 1, 2, 2], text: (v) => `No fim de cada turno dele, recupera ${v} de vida.` },
  tambor: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Os aliados vizinhos (inclusive diagonais e a outra fileira) ganham +${v} de ataque. Dois tambores não se somam.` },
  gritoGuerra: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Enquanto estiver vivo, os aliados da mesma fileira ganham +${v} de ataque (soma com o Tambor de Guerra).` },
  sifao: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Enquanto estiver em campo, todos os inimigos perdem ${v} de ataque.` },
  dominio: { v: [1, 1, 1, 1, 1, 1], text: () => 'Enquanto estiver em campo, todos os inimigos perdem 1 de ataque, e cada golpe dele tira mais 1 de ataque do alvo (sem limite).' },
  protetor: { v: [1, 1, 1, 2, 2, 3], text: (v) => `Recebe no lugar dos aliados vizinhos até ${v} do dano de cada golpe que eles sofreriam.` },
  salto: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Move-se saltando até a 3ª casa à frente, por cima de aliados ou inimigos (também por cima do inimigo da frente). Ao cair, o golpe causa +${v} de dano.` },
  investida: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Na primeira ação depois de entrar em campo, anda 2 casas a mais e o golpe causa +${v} de dano.` },
  ataqueCostas: { v: [2, 2, 2, 3, 3, 3], text: (v) => `Ataca primeiro o inimigo logo atrás dele na mesma fileira. Causa +${v} de dano em quem está atrás dele ou distraído lutando com outro aliado seu (vizinho dele).` },
  teleporte: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Uma vez por partida, pula para a casa livre atrás do inimigo mais avançado da fileira e o ataca pelas costas com +${v} de dano.` },
  retaguarda: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Ataca o inimigo mais distante da sua fileira até 2 casas à frente, ignorando ${v} de resistência.` },
  menorVida: { v: [2, 2, 2, 3, 3, 3], text: (v) => `Ataca o inimigo com menos vida da sua fileira até 2 casas à frente; se ele estiver com metade da vida ou menos, causa +${v} de dano.` },
  cacaMagos: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Prioriza inimigos que atacam de longe, até 2 casas à frente na sua fileira, causando +${v} de dano neles.` },
  surpresa: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Mira o inimigo de maior ataque da sua fileira até 2 casas à frente; se ele estiver com a vida cheia, causa +${v} de dano.` },
  olhoAguia: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Causa +${v} de dano em alvos a 2 casas ou mais de distância.` },
  precisao: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ignora ${v} de resistência física do alvo.` },
  mare: { v: [3, 3, 4, 4, 5, 5], text: (v) => `Causa +${v} de dano ao atacar o Comandante inimigo.` },
  flechaDupla: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Dispara uma 2ª flecha de ${v} de dano no mesmo alvo.` },
  perfurante: { v: [1, 1, 1, 2, 2, 3], text: (v) => `O feixe atravessa a fileira: acerta o inimigo mais próximo e causa ${v} de dano em cada inimigo atrás dele, no alcance.` },
  brasa: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao acertar, a explosão põe fogo no inimigo ao lado do alvo (mesma coluna, outra fileira): ${v} queimadura${v > 1 ? 's' : ''} de 1 de dano mágico por turno, por 2 turnos.` },
  raioCadeia: { v: [2, 2, 2, 2, 2, 3], text: (v) => `O ataque salta para até mais 2 inimigos vizinhos do alvo, com ${v} e ${v - 1} de dano.` },
  critico: { v: [20, 20, 25, 25, 30, 35], text: (v) => `Cada golpe principal tem chance de ${chance(v)} de causar o dobro de dano.` },
  atordoar: { v: [60, 60, 60, 60, 60, 60], text: (v) => `Ao acertar, chance de ${chance(v)} de atordoar: no próximo turno o alvo não age (não anda, não ataca, não usa habilidade).` },
  provocar: { text: () => 'Os inimigos que podem atingi-lo são obrigados a atacá-lo (na fileira dele, no alcance deles, ou na diagonal para quem corta na diagonal). Se um aliado ao redor dele for atingido, ele recebe o dano no lugar.' },
  congelar: { v: [40, 40, 50, 50, 55, 60], text: (v) => `Ao acertar, chance de ${chance(v)} de congelar: no próximo turno o alvo não ataca (ainda anda). Não congela o mesmo alvo duas vezes seguidas.` },
  veneno: { v: [1, 1, 1, 1, 2, 2], text: (v) => `O alvo perde ${v} de vida no começo de cada turno dele, por 3 turnos (ignora resistência; um novo golpe renova).` },
  queimadura: { v: [2, 2, 2, 3, 3, 3], text: (v) => `O alvo pega fogo: cada queimadura causa 1 de dano mágico no começo de cada turno dele, por ${v} turnos. Cada golpe soma mais uma queimadura (sem limite).` },
  sangramento: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Golpes físicos abrem feridas: o alvo perde ${v} de vida por turno, por 3 turnos, e mais 1 em cada turno em que andar.` },
  maldicao: { v: [1, 1, 1, 1, 1, 2], text: (v) => `O alvo recebe +${v} de dano em cada golpe ou dano que sofrer, por 2 turnos.` },
  vampirismo: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Cura ${v} de vida a cada golpe que causa dano.` },
  furia: { text: () => 'Ganha +1 de ataque a cada inimigo derrotado (por qualquer aliado), sem limite.' },
  vinganca: { v: [2, 2, 3, 4, 5, 99], text: (v) => v >= 99 ? 'Ganha +1 de ataque a cada aliado derrotado, sem limite.' : `Ganha +1 de ataque a cada aliado derrotado, até +${v}.` },
  execucao: { v: [3, 3, 3, 3, 3, 4], text: (v) => `Derrota na hora o inimigo atingido (não o Comandante) se ele ficar com ${v} de vida ou menos.` },
  renascer: { v: [2, 2, 2, 3, 3, 4], text: (v) => `Na primeira vez que cai, renasce na mesma casa com ${v} de vida (uma vez por partida). Não vai para a Necropolis.` },
  reflexo: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Reduz em ${v} o dano mágico de cada golpe recebido (ataques e feitiços) e devolve ${v} a quem atacou (feitiço: ao Comandante de quem lançou).` },
  contraGolpe: { v: [2, 2, 2, 2, 2, 2.5], text: (v) => `Ao sofrer ataque físico corpo a corpo de frente, contra-ataca com ${n(v)}× o próprio ataque e empurra o agressor 1 casa para trás.` },
  retaliacao: { text: () => 'Enquanto estiver em campo, quando o seu Comandante sofrer dano, o inimigo mais próximo dele sofre o mesmo dano.' },
  explosao: { v: [2, 2, 2, 3, 3, 4], text: (v) => `Ao morrer, causa ${v} de dano em todos os inimigos vizinhos (inclusive diagonais e a outra fileira).` },
  prole: { v: [1, 1, 1, 1, 1, 2], text: (v, s) => `Enquanto estiver em campo, todo inimigo derrotado (por qualquer aliado) vira uma Cria Sombria na casa dele (ataque ${s >= 6 ? 3 : 2}, vida ${v}, ataque mágico até 2 casas à frente). Sem limite de crias.` },
  // v0.67.0
  auraVida: { text: () => 'Enquanto estiver em campo, os outros aliados da raça indicada ganham vida (atual e máxima). Cópias da mesma carta não somam.' },
  pressao: { v: [1, 1, 1, 1, 1, 2], text: (v) => `No início do turno dele, causa ${v} de dano direto no Comandante inimigo (ignora resistência).` },
  bateRecua: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Depois de atacar, recua ${v} casa${v > 1 ? 's' : ''} para trás (se a casa estiver livre).` },
  preparacao: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao entrar em campo, a carta da mão com mais espera perde ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  reconstrucao: { v: [25, 25, 30, 33, 40, 50], text: (v) => `Uma vez por partida, ao ser derrotado, tem chance de ${chance(v)} de voltar com a vida cheia.` },
  disparoInstavel: { text: () => 'Cada golpe causa, ao acaso, 1 de dano a menos, o dano normal, 1 a mais ou 2 a mais.' },
  arrancada: { v: [3, 3, 4, 4, 5, 5], text: (v) => `Na rodada em que entra em campo, anda ${v} casas a mais.` },
  ondaCurativa: { v: [1, 1, 1, 2, 2, 2], text: (v) => `No início da sua ação, cura ${v} de vida do aliado mais ferido do campo inteiro.` },
  golpeFinal: { text: () => 'Todo golpe causa +1 de dano (+2 no Mítico), e o inimigo que ele derrotar não pode renascer, se reconstruir nem ser trazido de volta por Ressurreição.' },
  golpeDuplo: { text: () => 'Ataca duas vezes por turno (o segundo golpe só acontece se ainda houver alvo).' },
  kiOculto: { text: () => 'Não pode ser alvo de feitiços de alvo único do inimigo e recebe 1 de dano a menos (2 no Mítico) de ataques de 2 casas ou mais.' },
  venenoRapido: { v: [2, 2, 2, 2, 2, 3], text: (v) => `O inimigo atingido perde ${v} de vida no começo de cada turno dele, antes de agir, por 2 rodadas (ignora resistência). Um novo golpe do mesmo Oculus só renova as 2 rodadas; o veneno de Oculus diferentes soma.` },
  praga: { v: [1, 1, 1, 1, 1, 1], text: () => 'Ao entrar em campo, todos os inimigos perdem 1 de vida (pode derrotar; não afeta o Comandante). Enquanto ele estiver em campo, a vida máxima deles fica 1 menor e quem entra depois também perde 1. Quando ele sai, os inimigos vivos recuperam essa vida. Cópias somam: 2 Oculus tiram 2.' },
  impeto: { v: [1, 1, 1, 1, 1, 1], text: (v) => `Depois de cada golpe que causa dano, ganha +${v} de ataque (sem limite).` },
  contraCrescente: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Quando um inimigo o ataca de perto, golpeia ANTES e o empurra 2 casas para trás; se o agressor ainda o alcançar (preso por quem está atrás ou atacando de 2+ casas), o ataque acontece. Ganha +${v} de ataque a cada contra-ataque e a cada ataque no próprio turno (sem limite).` },
  purificar: { text: (_v, s) => `No início da sua ação, tira um efeito ruim (veneno, queimadura, sangramento, congelamento, atordoamento, lentidão ou maldição) ${s >= 6 ? 'de qualquer aliado afetado' : 'do aliado vizinho mais afetado'} (ou dele mesmo).` },
  ressurreicao: { v: [3, 3, 3, 4, 4, 5], text: (v) => `No início da ação, traz de volta ao campo, na casa livre mais próxima, o último aliado derrotado com ${v} de vida. Uma vez a cada 10 rodadas (a primeira a partir da rodada 3).` },
  // v0.75.0: Balanceamento v3
  golpeAmplo: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao acertar, também causa ${v} de dano no inimigo ao lado do alvo (mesma coluna, na outra fileira).` },
  golpeAtravessado: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao acertar, também causa ${v} de dano no inimigo logo atrás do alvo.` },
  ondaChoque: { v: [1, 1, 1, 2, 2, 2], text: (v) => `Ao acertar, também causa ${v} de dano no inimigo ao lado do alvo (outra fileira) e no inimigo logo atrás dele.` },
  disciplina: { v: [2, 2, 2, 2, 1, 1], text: (v) => v > 1 ? 'Ganha +1 de ataque a cada 2 outros aliados Humanos em campo.' : 'Ganha +1 de ataque a cada outro aliado Humanos em campo.' },
  constelacao: { v: [2, 2, 2, 2, 1, 1], text: (v) => v > 1 ? 'Ganha +1 de ataque a cada 2 outros aliados Extraterrestres em campo.' : 'Ganha +1 de ataque a cada outro aliado Extraterrestres em campo.' },
  sincronia: { v: [2, 2, 2, 2, 1, 1], text: (v) => v > 1 ? 'Ganha +1 de ataque a cada 2 outros aliados Androides em campo.' : 'Ganha +1 de ataque a cada outro aliado Androides em campo.' },
  ressonancia: { v: [2, 2, 2, 2, 1, 1], text: (v) => v > 1 ? 'Ganha +1 de ataque a cada 2 outros aliados Magos Arcanos em campo.' : 'Ganha +1 de ataque a cada outro aliado Magos Arcanos em campo.' },
  reiMatilha: { v: [2, 2, 2, 2, 1, 1], text: (v) => v > 1 ? 'Ganha +1 de ataque a cada 2 outros aliados Monstros em campo.' : 'Ganha +1 de ataque a cada outro aliado Monstros em campo.' },
  legiao: { v: [2, 2, 2, 2, 1, 1], text: (v) => v > 1 ? 'Ganha +1 de ataque a cada 2 outros aliados Necromantes em campo.' : 'Ganha +1 de ataque a cada outro aliado Necromantes em campo.' },
  treinamento: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao entrar em campo, as cartas Humanas da mão perdem ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  prepEstelar: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Ao entrar em campo, as cartas Extraterrestres da mão perdem ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  linhaMontagem: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao entrar em campo, as cartas Androides da mão perdem ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  estudoArcano: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao entrar em campo, as cartas Magos Arcanos da mão perdem ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  chamadoMatilha: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Ao entrar em campo, as cartas Monstros da mão perdem ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  chamadoSombrio: { v: [1, 1, 1, 1, 2, 2], text: (v) => `Ao entrar em campo, as cartas Necromantes da mão perdem ${v} rodada${v > 1 ? 's' : ''} de espera.` },
  dobraEspacial: { v: [1, 1, 1, 1, 1, 1], text: () => 'A cada 2 rodadas (a primeira ao agir pela 1ª vez), puxa o inimigo de maior ataque no seu alcance para a casa livre logo à frente dos seus aliados daquela fileira; depois ataca normalmente.' },
  redeReparos: { v: [1, 1, 1, 1, 1, 2], text: (v) => `No início do turno, todos os Androides aliados em campo (inclusive ele) recuperam ${v} de vida.` },
  tempestadeArcana: { v: [1, 1, 1, 1, 1, 2], text: (v) => `A cada 3 rodadas (a primeira ao agir pela 1ª vez), causa ${v} de dano mágico em todos os inimigos em campo.` },
  // v0.79.0
  pousoPesado: { v: [1, 1, 1, 1, 1, 1], text: (v) => `Ao cair de um Salto, causa ${v} de dano físico em cada inimigo ao redor (inclusive diagonais e a outra fileira); depois ataca normalmente.` },
  curaTransbordante: { v: [2, 2, 2, 2, 2, 2], text: (v) => `A cura que sobra (o aliado já fica com a vida cheia) vira escudo nele, até ${v}. Sem ninguém ferido na fileira, dá 1 de escudo ao aliado mais à frente dela.` },
  estilhacar: { v: [1, 1, 1, 1, 1, 1], text: (v) => `Causa +${v} de dano em quem está congelado, lento ou atordoado.` },
  banqueteToxico: { v: [1, 1, 1, 1, 1, 2], text: (v) => `Causa +${v} de dano em quem está envenenado, queimando ou sangrando, e recupera 1 de vida.` },
  contagio: { text: () => 'Quando um inimigo amaldiçoado cai, a maldição dele passa para o inimigo mais próximo (uma vez por inimigo; a maldição não soma).' },
  atraso: { v: [1, 1, 1, 1, 1, 1], text: (v) => `Ao entrar em campo, a carta de personagem da mão inimiga com menos espera espera ${v} rodada a mais.` },
  pactoMisto: { v: [2, 2, 2, 2, 2, 2], text: (v) => `Ganha +1 de ataque para cada raça diferente da dela entre os aliados em campo (até +${v}).` },
};
for (const [id, t] of Object.entries(V65_TABLE) as [AbilityId, V65][]) {
  const a = ABILITIES[id];
  a.legacyDescription = a.description;
  a.text = t.text;
  if (t.v) {
    const vals = t.v;
    a.power = (s) => at(vals, s);
    a.scaling = vals.map((v, i) => `${RAR[i]} ${n(v)}`).filter((_, i) => i !== 1).join(' · '); // v0.79.0: sem o Incomum
  } else {
    a.power = undefined;
    a.scaling = undefined;
  }
  a.description = t.text(at(t.v ?? [0, 0, 0, 0, 0, 0], 6), 6);
}
// Sede Eterna: drena 2 no Lendário e 3 no Mítico (v0.79.0; antes 3 só no Mítico++)
ABILITIES.sedeEterna.legacyDescription = ABILITIES.sedeEterna.description;
ABILITIES.sedeEterna.text = (v) =>
  `Cada ataque tira ${v} de vida extra do alvo e cura ele mesmo nessa quantidade. Ao derrotar um inimigo, passa a Marca da Sede ao aliado mais próximo (1 de vida extra por ataque, e ele se cura).`;
ABILITIES.diagFrente.legacyDescription = 'Também ataca o inimigo na diagonal logo à frente (outra fileira, 1 coluna adiante).';
// v0.75.4 (pedido do jogador): texto da carta curto — diz o que a habilidade faz, sem explicar como o sistema age.
// Os detalhes ficam no REGRAS.md.
const pl = (v: number, w: string) => `${v} ${w}${v > 1 ? 's' : ''}`;
const RACE_ONE: Record<string, [string, string]> = {
  disciplina: ['Humano', 'Humanos'], constelacao: ['Extraterrestre', 'Extraterrestres'], sincronia: ['Androide', 'Androides'],
  ressonancia: ['Mago Arcano', 'Magos Arcanos'], reiMatilha: ['Monstro', 'Monstros'], legiao: ['Necromante', 'Necromantes'],
};
const RACE_HAND: Record<string, string> = {
  treinamento: 'Humanas', prepEstelar: 'Extraterrestres', linhaMontagem: 'Androides', estudoArcano: 'de Magos Arcanos', chamadoMatilha: 'de Monstros', chamadoSombrio: 'de Necromantes',
};
const SHORT: Partial<Record<AbilityId, (v: number, s: number) => string>> = {
  diagFrente: (_v, s) =>
    (s <= 2 ? 'Ataca primeiro quem estiver atrás ou na diagonal de trás.' : 'Ataca primeiro quem estiver atrás, na diagonal de trás ou ao lado.') +
    (s >= 5 ? ' Acerta também mais um inimigo.' : ''),
  diagTras: () => 'Ataca primeiro o inimigo na diagonal de trás.',
  longoAlcance: () => 'Ataca de longe, até 4 casas.',
  disparoSombrio: () => 'Ataque mágico de até 2 casas.',
  guarda: (v) => `Recebe ${v} a menos de dano físico.`,
  barreira: (v) => `Recebe ${v} a menos de dano mágico.`,
  inabalavel: (v, s) => { const m = at([0, 0, 0, 1, 1, 1], s); return `Não pode ser empurrado. Recebe ${v} a menos de dano físico${m ? ` e ${m} a menos de mágico` : ''}.`; },
  espinhos: (v) => `Recebe 1 a menos de dano físico e devolve ${v} a quem o ataca de perto.`,
  escudoInicial: (v) => `Entra em campo com um escudo de ${v}.`,
  sopro: (v) => `Cura ${v} do aliado mais ferido da sua fileira.`,
  lotus: (v) => `Cura ${v} dos 2 aliados vizinhos mais feridos.`,
  ondaCurativa: (v) => `Cura ${v} do aliado mais ferido do campo.`,
  regeneracao: (v) => `Recupera ${v} de vida a cada turno.`,
  tambor: (v) => `Aliados vizinhos ganham +${v} de ataque.`,
  gritoGuerra: (v) => `Aliados da mesma fileira ganham +${v} de ataque.`,
  sifao: (v) => `Inimigos perdem ${v} de ataque.`,
  dominio: () => 'Inimigos perdem 1 de ataque, e cada golpe dele tira mais 1.',
  protetor: (v) => `Recebe por eles até ${v} do dano dos aliados vizinhos.`,
  salto: (v) => `Salta por cima de quem estiver à frente e cai golpeando com +${v}.`,
  investida: (v) => `Ao entrar, avança mais e o primeiro golpe dá +${v}.`,
  arrancada: (v) => `Ao entrar, anda ${v} casas a mais.`,
  ataqueCostas: (v) => `Ataca primeiro quem está atrás dele. +${v} de dano em quem está atrás ou cercado.`,
  teleporte: (v) => `Uma vez, surge atrás do inimigo e ataca pelas costas com +${v}.`,
  retaguarda: (v) => `Ataca o inimigo mais distante, ignorando ${v} de resistência.`,
  menorVida: (v) => `Ataca o inimigo com menos vida. +${v} se ele estiver ferido.`,
  cacaMagos: (v) => `Prioriza quem ataca de longe, com +${v} de dano.`,
  surpresa: (v) => `Ataca o inimigo mais forte. +${v} se ele estiver com a vida cheia.`,
  olhoAguia: (v) => `+${v} de dano em alvos distantes.`,
  precisao: (v) => `Ignora ${v} de resistência física.`,
  perfurar: () => 'Ignora escudos e resistência.',
  mare: (v) => `+${v} de dano no Comandante inimigo.`,
  flechaDupla: (v) => `Dispara uma 2ª flecha de ${v}.`,
  perfurante: (v) => `Atravessa o alvo e causa ${v} em quem está atrás dele.`,
  brasa: (v) => `Queima também o inimigo ao lado do alvo (${v} de fogo).`,
  raioCadeia: (v) => `O raio salta para mais 2 inimigos, com ${v} e ${v - 1} de dano.`,
  critico: (v) => `Chance de ${chance(v)} de causar dano dobrado.`,
  atordoar: (v) => `Chance de ${chance(v)} de atordoar o alvo.`,
  congelar: (v) => `Chance de ${chance(v)} de congelar o alvo.`,
  lentidao: () => 'Deixa o alvo lento.',
  provocar: () => 'Obriga os inimigos a atacá-lo e protege os aliados ao redor.',
  veneno: (v) => `Envenena: o alvo perde ${v} de vida por turno.`,
  venenoRapido: (v) => `Veneno forte: o alvo perde ${v} de vida por turno.`,
  queimadura: (v) => `Queima o alvo por ${v} turnos. Os golpes acumulam.`,
  sangramento: (v) => `Faz o alvo sangrar ${v} por turno.`,
  maldicao: (v) => `O alvo amaldiçoado recebe +${v} de dano.`,
  vampirismo: (v) => `Cura ${v} a cada golpe.`,
  sedeEterna: (v) => `Rouba ${v} de vida a cada golpe e passa a Marca da Sede ao derrotar.`,
  marcaSede: () => 'Rouba 1 de vida a cada golpe.',
  furia: () => '+1 de ataque a cada inimigo derrotado.',
  vinganca: (v) => (v >= 99 ? '+1 de ataque a cada aliado derrotado.' : `+1 de ataque a cada aliado derrotado (até +${v}).`),
  impeto: (v) => `+${v} de ataque a cada golpe.`,
  execucao: (v) => `Derrota na hora o inimigo que ficar com ${v} de vida ou menos.`,
  golpeFinal: (_v, s) => `+${s >= 6 ? 2 : 1} de dano, e quem ele derrota não volta.`,
  golpeDuplo: () => 'Ataca duas vezes.',
  ombrada: (_v, s) => `+${s >= 5 ? 3 : 2} de dano de frente e empurra o alvo.`,
  golpeAmplo: (v) => `Também causa ${v} no inimigo ao lado do alvo.`,
  golpeAtravessado: (v) => `Também causa ${v} no inimigo atrás do alvo.`,
  ondaChoque: (v) => `Também causa ${v} nos inimigos ao lado e atrás do alvo.`,
  disparoInstavel: () => 'O dano de cada golpe varia: de 1 a menos até 2 a mais.',
  renascer: (v) => `Renasce uma vez com ${v} de vida.`,
  reconstrucao: (v) => `Chance de ${chance(v)} de voltar com a vida cheia ao ser derrotado.`,
  ultimaResistencia: () => 'Uma vez, aguenta um golpe fatal com 1 de vida.',
  anjo: () => 'Uma vez, salva um aliado vizinho de cair.',
  ressurreicao: (v) => `Traz de volta o último aliado derrotado com ${v} de vida.`,
  necromancia: () => 'Ao entrar, traz de volta para a mão a última carta aliada derrotada.',
  reflexo: (v) => `Recebe ${v} a menos de dano mágico e devolve ${v}.`,
  contraGolpe: (v) => `Contra-ataca com ${n(v)}× o ataque quem o golpeia de frente.`,
  contraCrescente: (v) => `Golpeia antes quem o ataca de perto, empurra e ganha +${v} de ataque.`,
  retaliacao: () => 'Quando seu Comandante sofre dano, o inimigo mais próximo dele sofre o mesmo.',
  explosao: (v) => `Ao morrer, causa ${v} nos inimigos ao redor.`,
  prole: (v, s) => `Inimigos derrotados viram Crias Sombrias (ataque ${s >= 6 ? 3 : 2}, vida ${v}).`,
  praga: () => 'Enquanto estiver em campo, os inimigos ficam com 1 de vida a menos.',
  pressao: (v) => `Causa ${v} de dano no Comandante inimigo a cada turno.`,
  bateRecua: (v) => `Depois de atacar, recua ${pl(v, 'casa')}.`,
  preparacao: (v) => `Ao entrar, a carta mais demorada da mão espera ${pl(v, 'rodada')} a menos.`,
  vigia: () => 'Age antes dos outros aliados.',
  evasao: () => 'Desvia de ataques à distância.',
  anular: () => 'Tira todas as habilidades de quem ele acerta.',
  copiador: () => 'Copia habilidades de quem ataca e ganha +1 de ataque por cópia.',
  clone: () => 'Ao entrar, cria uma cópia mais fraca de si.',
  couracaAdaptativa: () => 'Fica mais resistente e se cura a cada golpe físico recebido.',
  cascaReativa: () => 'Ganha +1 de resistência física a cada dano sofrido.',
  pulsoVital: () => 'Ao sofrer dano, os aliados ao redor ganham +1 de vida.',
  purificar: (_v, s) => (s >= 6 ? 'Remove um efeito ruim de qualquer aliado.' : 'Remove um efeito ruim de um aliado vizinho.'),
  auraAtaque: () => 'Aliados da raça indicada ganham ataque.',
  auraVida: () => 'Aliados da raça indicada ganham vida.',
  kiOculto: (_v, s) => `Imune a feitiços de 1 alvo e recebe ${s >= 6 ? 2 : 1} a menos de ataques de longe.`,
  dobraEspacial: () => 'Traz o inimigo mais forte para o seu campo de ação.',
  redeReparos: (v) => `Androides aliados recuperam ${v} de vida a cada turno.`,
  escudoGrupo: (v) => `Ao entrar, os aliados vizinhos ganham um escudo de ${v}.`,
  tempestadeArcana: (v) => `A cada 3 rodadas, causa ${v} de dano em todos os inimigos.`,
  pousoPesado: (v) => `Ao cair do Salto, causa ${v} em cada inimigo ao redor.`,
  curaTransbordante: (v) => `A cura que sobra vira escudo (até ${v}).`,
  estilhacar: (v) => `+${v} de dano em quem está congelado, lento ou atordoado.`,
  banqueteToxico: (v) => `+${v} de dano em quem está envenenado, queimando ou sangrando; cura 1.`,
  contagio: () => 'Quando um inimigo amaldiçoado cai, a maldição passa para o inimigo mais próximo.',
  atraso: (v) => `Ao entrar, a carta inimiga mais perto de entrar espera ${pl(v, 'rodada')} a mais.`,
  pactoMisto: (v) => `+1 de ataque por raça diferente entre os aliados (até +${v}).`,
};
for (const [id, [one, many]] of Object.entries(RACE_ONE)) SHORT[id as AbilityId] = (v) => (v > 1 ? `+1 de ataque a cada 2 aliados ${many} em campo.` : `+1 de ataque a cada aliado ${one} em campo.`);
for (const [id, who] of Object.entries(RACE_HAND)) SHORT[id as AbilityId] = (v) => `Ao entrar, as cartas ${who} da mão esperam ${pl(v, 'rodada')} a menos.`;
for (const [id, f] of Object.entries(SHORT) as [AbilityId, (v: number, s: number) => string][]) {
  const a = ABILITIES[id];
  if (!a) continue;
  a.text = f;
  a.descAt = undefined;
  a.description = f(a.power?.(6, 15) ?? 0, 6);
}
/** v0.72.3: textos antigos que não valem mais (podem estar salvos no editor do aparelho) */
export const STALE_DESC = new Set(['Também ataca o inimigo na diagonal logo à frente (outra fileira, 1 coluna adiante).']);
ABILITIES.guarda.resBonus = (s) => ({ phys: at([1, 1, 1, 1, 2, 2], s), mag: 0 });
ABILITIES.barreira.resBonus = (s) => ({ phys: 0, mag: at([1, 1, 1, 1, 2, 2], s) });
ABILITIES.inabalavel.resBonus = (s) => ({ phys: at([1, 1, 1, 2, 2, 2], s), mag: at([0, 0, 0, 1, 1, 1], s) });

export function has(abilities: AbilityId[], pred: (a: AbilityDef) => unknown): AbilityDef | undefined {
  for (const id of abilities) {
    const a = ABILITIES[id];
    if (a && pred(a)) return a;
  }
  return undefined;
}

/** Força da habilidade na raridade e no degrau (0, 1, 2) da carta. */
/** v0.75.0: habilidades que contam aliados da raça (+1 de ataque a cada `power` aliados) */
export const RACE_COUNT: Partial<Record<AbilityId, Race>> = { disciplina: 'humano', constelacao: 'extraterrestre', sincronia: 'androide', ressonancia: 'mago', reiMatilha: 'monstro', legiao: 'necromante' };
/** v0.75.0: habilidades de raça que tiram espera das cartas da raça na mão ao entrar em campo */
export const RACE_PREP: Partial<Record<AbilityId, Race>> = { treinamento: 'humano', prepEstelar: 'extraterrestre', linhaMontagem: 'androide', estudoArcano: 'mago', chamadoMatilha: 'monstro', chamadoSombrio: 'necromante' };

/** v0.75.1 (pedido do jogador): chance escrita sem porcentagem ("1 em 5", "3 em 10"…). */
export function chance(pct: number): string {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  if (pct === 33) return '1 em 3';
  const k = g(pct, 100);
  return `${pct / k} em ${100 / k}`;
}

/** v0.79.0: sem "+" e "++", a raridade vale o topo antigo dela (degrau "++") também nas habilidades. */
export function abilityPower(id: AbilityId, stars: number, _step = 0): number {
  return ABILITIES[id].power?.(stars, (stars - 1) * 3 + 2) ?? 0;
}
