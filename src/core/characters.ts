import type { AbilityId, Category, CharacterDef, Race, Rarity } from './types';
import { NEW_CHARACTERS } from './charactersNew';
import { BALANCE_V2 } from './balanceV2';

export const RARITY_INFO: Record<Rarity, { label: string; color: string; glow: string; order: number }> = {
  comum: { label: 'Comum', color: '#9aa3ad', glow: '#c9d1d9', order: 0 },
  incomum: { label: 'Incomum', color: '#3fbf5f', glow: '#7dffa0', order: 1 },
  raro: { label: 'Raro', color: '#2f8fff', glow: '#86c1ff', order: 2 },
  epico: { label: 'Épico', color: '#a24dff', glow: '#d3a6ff', order: 3 },
  lendario: { label: 'Lendário', color: '#ff9a1f', glow: '#ffd27a', order: 4 },
  mitico: { label: 'Mítico', color: '#ff2d55', glow: '#ff9bb0', order: 5 },
};

export const CATEGORY_INFO: Record<Category, { label: string; icon: string; desc: string }> = {
  tanque: { label: 'Tanque', icon: '🛡️', desc: 'Muita vida e resistência, pouco ataque. Segura a linha.' },
  suporte: { label: 'Suporte', icon: '➕', desc: 'Cura aliados ou enfraquece inimigos.' },
  dps: { label: 'DPS', icon: '⚔️', desc: 'Dano físico corpo a corpo.' },
  mago: { label: 'Mago', icon: '🪄', desc: 'Dano mágico à distância (até 4 casas), pouca vida.' },
  arqueiro: { label: 'Arqueiro', icon: '🏹', desc: 'Dano físico à distância (até 4 casas), pouca vida.' },
  assassino: { label: 'Assassino', icon: '💀', desc: 'Frágil, mas escolhe o alvo dentro da fileira.' },
};

export const RACE_INFO: Record<Race, { label: string; icon: string; color: string; desc: string }> = {
  humano: { label: 'Humano', icon: '🌍', color: '#38bdf8', desc: 'Artistas marciais e guerreiros da Terra que dominam o fluxo de Ki.' },
  extraterrestre: { label: 'Extraterrestre', icon: '🪐', color: '#c084fc', desc: 'Combatentes cósmicos vindos de luas e galáxias distantes.' },
  monstro: { label: 'Monstro', icon: '👹', color: '#fb923c', desc: 'Colossos, feras místicas e titãs de força bruta ancestral.' },
  mago: { label: 'Mago Arcano', icon: '🔮', color: '#f472b6', desc: 'Sábios e conjuradores que moldam os elementos e o éter.' },
  androide: { label: 'Androide', icon: '🤖', color: '#2dd4bf', desc: 'Unidades cibernéticas com reatores de energia e armas de plasma.' },
  necromante: { label: 'Necromante', icon: '☠️', color: '#a3e635', desc: 'Senhores abissais que manipulam sombras, almas e proles.' },
};

/** Cor da carta pelo TIER (campo `stars`, 1..6). v0.10: não há mais estrelas — o nome do tier é TIER_NAMES em progression.ts */
export const STAR_COLORS: Record<number, { color: string; glow: string; label: string }> = {
  // v0.79.0 (pedido do jogador): o Comum é verde (o cinza saiu junto com o Incomum)
  1: { color: '#3fbf5f', glow: '#8dffab', label: 'verde' },
  2: { color: '#3fbf5f', glow: '#8dffab', label: 'verde' },
  3: { color: '#2f8fff', glow: '#9ccaff', label: 'azul' },
  4: { color: '#a24dff', glow: '#d6adff', label: 'roxo' },
  5: { color: '#ff9a1f', glow: '#ffd27a', label: 'laranja' },
  6: { color: '#ff2d55', glow: '#ff9bb0', label: 'vermelho' },
};

const base = { move: 2, range: 1, physRes: 0, magRes: 0 };

/** Os 21 personagens até a v0.29.0 (e a Cria Sombria). */
const BASE_CHARACTERS: CharacterDef[] = [
  {
    ...base,
    id: 'riku',
    name: 'Riku Vendaval',
    title: 'O Saltador das Nuvens',
    category: 'dps',
    plusStat: 'atk',
    race: 'humano',
    minStars: 1,
    maxStars: 4,
    cost: 2,
    atk: 2,
    hp: 4,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['salto'],
    palette: { primary: '#2a9d8f', secondary: '#e9c46a', hair: '#1d3557', aura: '#7ef9ff', skin: '#f1c27d', eyes: '#00b4d8' },
    hairStyle: 0,
    lore: 'Aprendiz humano de um mosteiro nas montanhas, concentra espirais de Ki nos punhos e salta sobre inimigos como o vento.',
  },
  {
    ...base,
    id: 'nara',
    name: 'Nara Lâmina-Lunar',
    title: 'Espadachim do Crescente',
    category: 'dps',
    plusStat: 'atk',
    race: 'extraterrestre',
    minStars: 1,
    maxStars: 4,
    cost: 2,
    atk: 2,
    hp: 4,
    wait: 1,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['diagFrente'],
    palette: { primary: '#3a3f58', secondary: '#c0c0ff', hair: '#e0e0ff', aura: '#b8b8ff', skin: '#e8d7ff', eyes: '#7b6cff' },
    hairStyle: 1,
    lore: 'Guerreira extraterrestre das luas prateadas; sua lâmina curva de plasma corta em arcos quem tenta flanquear.',
  },
  {
    ...base,
    id: 'toru',
    name: 'Toru Sombra-Reversa',
    title: 'O Guardião Blindado',
    category: 'tanque',
    plusStat: 'hp',
    race: 'androide',
    minStars: 1,
    maxStars: 4,
    cost: 3,
    atk: 1,
    hp: 7,
    wait: 3,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['diagTras', 'guarda'],
    palette: { primary: '#5c2a2a', secondary: '#f4a261', hair: '#111111', aura: '#ff7b54', skin: '#c68642', eyes: '#ff3d00' },
    hairStyle: 2,
    lore: 'Ciborgue guardião de placas pesadas que segura a linha de frente.',
  },
  {
    ...base,
    id: 'aiko',
    name: 'Aiko Flecha-Celeste',
    title: 'Arqueira do Horizonte',
    category: 'arqueiro',
    plusStat: 'atk',
    race: 'extraterrestre',
    minStars: 2,
    maxStars: 4,
    cost: 3,
    atk: 2,
    hp: 4,
    wait: 1,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['longoAlcance', 'flechaDupla'],
    palette: { primary: '#1b4965', secondary: '#bee9e8', hair: '#ffb4a2', aura: '#9bf6ff', skin: '#ffe0bd', eyes: '#00a6fb' },
    hairStyle: 3,
    lore: 'Sentinela estelar de órbita alta que dispara flechas duplas de fótons capazes de cruzar metade da arena.',
  },
  {
    ...base,
    id: 'lyra',
    name: 'Lyra Olho-de-Falcão',
    title: 'Feiticeira Perfurante',
    category: 'mago',
    plusStat: 'atk',
    race: 'mago',
    minStars: 2,
    maxStars: 4,
    cost: 3,
    atk: 2,
    hp: 3,
    wait: 4,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'perfurante', 'barreira'],
    palette: { primary: '#6a0572', secondary: '#f7d6ff', hair: '#2b2d42', aura: '#e0aaff', skin: '#f1c27d', eyes: '#c77dff' },
    hairStyle: 4,
    lore: 'Arquimaga do observatório astral que dispara raios de estrelas com seu cajado; no auge do poder, o feixe atravessa a fileira inteira.',
  },
  {
    ...base,
    id: 'gorath',
    name: 'Gorath Muralha-de-Ferro',
    title: 'O Colosso Blindado',
    category: 'tanque',
    plusStat: 'hp',
    race: 'monstro',
    minStars: 2,
    maxStars: 4,
    cost: 4,
    atk: 1,
    hp: 8,
    wait: 4,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['inabalavel', 'ombrada'],
    palette: { primary: '#495057', secondary: '#adb5bd', hair: '#6c4f3d', aura: '#ffd166', skin: '#8d5524', eyes: '#ffd166' },
    hairStyle: 5,
    lore: 'Behemoth monstruoso de couraça metálica e presas de titânio: golpes físicos mal arranham sua carapaça.',
  },
  {
    ...base,
    id: 'mei',
    name: 'Mei Lótus-Celeste',
    title: 'Curandeira do Templo',
    category: 'suporte',
    plusStat: 'hp',
    race: 'mago',
    minStars: 2,
    maxStars: 4,
    cost: 3,
    atk: 1,
    hp: 4,
    wait: 5,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'lotus', 'anjo'],
    palette: { primary: '#f8f9fa', secondary: '#ff8fab', hair: '#ffafcc', aura: '#caffbf', skin: '#ffe0bd', eyes: '#38b000' },
    hairStyle: 1,
    lore: 'Sacerdotisa arcana que canaliza o Ki sagrado da flor de lótus para restaurar a vida dos aliados ao redor.',
  },
  {
    ...base,
    id: 'yume',
    name: 'Yume Caçadora',
    title: 'A Ceifadora Carmesim',
    category: 'assassino',
    plusStat: 'atk',
    race: 'necromante',
    minStars: 3,
    maxStars: 5,
    cost: 3,
    atk: 3,
    hp: 3,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['menorVida'],
    palette: { primary: '#1a1a2e', secondary: '#e94560', hair: '#e94560', aura: '#ff6b81', skin: '#f5e6e8', eyes: '#ffd23f' },
    hairStyle: 1,
    lore: 'Ceifadora necromante que fareja a energia vital enfraquecida e ceifa quem está por um fio com sua foice espectral.',
  },
  {
    ...base,
    id: 'zarek',
    name: 'Zarek do Eclipse',
    title: 'Assassino da Retaguarda',
    category: 'assassino',
    plusStat: 'atk',
    race: 'extraterrestre',
    minStars: 3,
    maxStars: 5,
    cost: 4,
    atk: 3,
    hp: 4,
    wait: 7,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['retaguarda', 'renascer'],
    palette: { primary: '#14213d', secondary: '#fca311', hair: '#e5e5e5', aura: '#fca311', skin: '#c68642', eyes: '#fca311' },
    hairStyle: 2,
    lore: 'Mercenário alienígena do planeta Eclipse: rastreia alvos pelo visor tático e teleporta-se atrás das linhas inimigas.',
  },
  {
    ...base,
    id: 'kenji',
    name: 'Kenji Punho-Espelhado',
    title: 'Mestre do Contra-Golpe',
    category: 'dps',
    plusStat: 'atk',
    race: 'humano',
    minStars: 5,
    maxStars: 6,
    cost: 5,
    atk: 2,
    hp: 5,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['contraGolpe'],
    palette: { primary: '#f77f00', secondary: '#003049', hair: '#fcbf49', aura: '#ffe66d', skin: '#f1c27d', eyes: '#06d6a0' },
    hairStyle: 0,
    lore: 'Grande mestre humano do Estilo Dragão Espelhado: quem o ataca de frente apanha antes, e cada golpe o deixa mais forte.',
  },
  {
    ...base,
    id: 'nyx',
    name: 'Nyx-07',
    title: 'Androide Sifão',
    category: 'suporte',
    plusStat: 'hp',
    race: 'androide',
    minStars: 4,
    maxStars: 6,
    cost: 5,
    atk: 1,
    hp: 4,
    wait: 3,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'sifao', 'reflexo'],
    palette: { primary: '#adb5bd', secondary: '#00f5d4', hair: '#212529', aura: '#00f5d4', skin: '#e9ecef', eyes: '#ff006e' },
    hairStyle: 3,
    lore: 'Androide experimental de geração 07 cujo reator quântico drena continuamente a energia de ataque dos inimigos.',
  },
  {
    ...base,
    id: 'vorax',
    name: 'Vorax',
    title: 'O Rei-Parasita Necromante',
    category: 'mago',
    plusStat: 'atk',
    race: 'necromante',
    minStars: 5,
    maxStars: 6,
    cost: 6,
    atk: 2,
    hp: 4,
    wait: 9,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'prole', 'necromancia'],
    palette: { primary: '#2d6a4f', secondary: '#1b1b1b', hair: '#40916c', aura: '#b5ff3b', skin: '#95d5b2', eyes: '#ff0054' },
    hairStyle: 4,
    lore: 'Soberano necromante do abismo: cada vítima derrotada ergue-se como um ninho de onde brotam Crias Sombrias famintas… e, ao cair, seu corpo explode em energia sombria.',
  },
  // ---------- v0.8: novos personagens iniciais (Comum → Épico) ----------
  {
    ...base,
    id: 'daichi',
    name: 'Daichi Punho-de-Rocha',
    title: 'O Golem da Montanha',
    category: 'tanque',
    plusStat: 'hp',
    race: 'monstro',
    minStars: 1,
    maxStars: 4,
    cost: 3,
    atk: 1,
    hp: 6,
    wait: 1,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['espinhos'],
    palette: { primary: '#6b4226', secondary: '#d4a373', hair: '#3e2723', aura: '#ffb347', skin: '#a0522d', eyes: '#ff8c00' },
    hairStyle: 7,
    lore: 'Titã monstruoso de rocha viva e magma que veste uma carapaça de espinhos minerais. Quem o golpeia sangra junto.',
  },
  {
    ...base,
    id: 'sora',
    name: 'Sora Brisa-Serena',
    title: 'Monja do Vento Curativo',
    category: 'suporte',
    plusStat: 'hp',
    race: 'mago',
    minStars: 1,
    maxStars: 4,
    cost: 2,
    atk: 1,
    hp: 4,
    wait: 1,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'sopro'],
    palette: { primary: '#d8f3dc', secondary: '#52b788', hair: '#95d5b2', aura: '#b7e4c7', skin: '#ffe0bd', eyes: '#2d6a4f' },
    hairStyle: 6,
    lore: 'Conjuradora dos picos de bambu: seu leque de jade sopra o Ki da montanha até o aliado mais ferido da fileira.',
  },
  {
    ...base,
    id: 'tobi',
    name: 'Tobi Tambor-de-Guerra',
    title: 'O Oni dos Tambores',
    category: 'suporte',
    plusStat: 'hp',
    race: 'monstro',
    minStars: 1,
    maxStars: 4,
    cost: 3,
    atk: 1,
    hp: 5,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['tambor'],
    palette: { primary: '#9d0208', secondary: '#ffba08', hair: '#370617', aura: '#ff7b00', skin: '#c68642', eyes: '#ffba08' },
    hairStyle: 5,
    lore: 'Guerreiro Oni cujo tambor trovão faz o sangue e o Ki dos aliados vizinhos ferverem em combate.',
  },
  {
    ...base,
    id: 'kael',
    name: 'Kael Chama-Rubra',
    title: 'Piromante das Brasas',
    category: 'mago',
    plusStat: 'atk',
    race: 'mago',
    minStars: 1,
    maxStars: 4,
    cost: 3,
    atk: 2,
    hp: 3,
    wait: 3,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'brasa'],
    palette: { primary: '#6a040f', secondary: '#f48c06', hair: '#dc2f02', aura: '#ff4800', skin: '#f1c27d', eyes: '#ffba08' },
    hairStyle: 0,
    lore: 'Mago pirocinético marcado pela chama ancestral: suas esferas de fogo explodem em brasas que saltam para a fileira vizinha.',
  },
  {
    ...base,
    id: 'suri',
    name: 'Suri Maré-Gélida',
    title: 'Sereia Astral da Maré',
    category: 'mago',
    plusStat: 'hp',
    race: 'extraterrestre',
    minStars: 1,
    maxStars: 4,
    cost: 2,
    atk: 1,
    hp: 4,
    wait: 1,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['longoAlcance', 'mare'],
    palette: { primary: '#023e8a', secondary: '#90e0ef', hair: '#caf0f8', aura: '#48cae4', skin: '#d8f3ff', eyes: '#00b4d8' },
    hairStyle: 1,
    lore: 'Habitante dos oceanos congelados de Europa: invoca lanças e marés criogênicas que quebram as defesas do Comandante inimigo.',
  },
  {
    ...base,
    id: 'hana',
    name: 'Hana Pena-Veloz',
    title: 'Batedora da Floresta',
    category: 'arqueiro',
    plusStat: 'atk',
    race: 'humano',
    minStars: 1,
    maxStars: 4,
    cost: 2,
    atk: 1,
    hp: 4,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['longoAlcance', 'precisao'],
    palette: { primary: '#386641', secondary: '#f2e8cf', hair: '#bc6c25', aura: '#a7c957', skin: '#ffe0bd', eyes: '#6a994e' },
    hairStyle: 3,
    lore: 'Caçadora humana de pés leves: suas flechas revestidas de Ki verde encontram a fresta de qualquer armadura.',
  },
  {
    ...base,
    id: 'jin',
    name: 'Jin Arco-Trovão',
    title: 'Ciborgue da Tempestade',
    category: 'arqueiro',
    plusStat: 'atk',
    race: 'androide',
    minStars: 1,
    maxStars: 4,
    cost: 3,
    atk: 2,
    hp: 4,
    wait: 4,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['longoAlcance', 'olhoAguia', 'vigia'],
    palette: { primary: '#22223b', secondary: '#f9c74f', hair: '#4a4e69', aura: '#ffee32', skin: '#f1c27d', eyes: '#ffee32' },
    hairStyle: 2,
    lore: 'Atirador cibernético ligado em rede: dispara mais forte com outros Androides por perto.',
  },
  {
    ...base,
    id: 'ren',
    name: 'Ren Presa-Oculta',
    title: 'Shinobi das Vielas',
    category: 'assassino',
    plusStat: 'atk',
    race: 'humano',
    minStars: 1,
    maxStars: 4,
    cost: 2,
    atk: 2,
    hp: 4,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['cacaMagos'],
    palette: { primary: '#2b2d42', secondary: '#8d99ae', hair: '#edf2f4', aura: '#a2d2ff', skin: '#e0ac69', eyes: '#4cc9f0' },
    hairStyle: 3,
    lore: 'Ninja humano que cresceu nas vielas sombrias caçando conjuradores que se escondem atrás da linha de frente.',
  },
  {
    ...base,
    id: 'kuro',
    name: 'Kuro Garra-Noturna',
    title: 'A Fera das Sombras',
    category: 'assassino',
    plusStat: 'atk',
    race: 'monstro',
    minStars: 1,
    maxStars: 4,
    cost: 3,
    atk: 2,
    hp: 4,
    wait: 2,
    physRes: 0,
    magRes: 0,
    damageType: 'fisico',
    abilities: ['surpresa'],
    palette: { primary: '#10002b', secondary: '#c77dff', hair: '#240046', aura: '#9d4edd', skin: '#d8c2ef', eyes: '#e0aaff' },
    hairStyle: 4,
    lore: 'Homem-fera felino da noite eterna: salta das sombras com garras de Ki púrpura sobre o inimigo mais perigoso.',
  },
  {
    ...base,
    id: 'cria',
    name: 'Cria Sombria',
    title: 'Prole de Vorax',
    category: 'mago',
    plusStat: 'atk',
    race: 'necromante',
    minStars: 1,
    maxStars: 1,
    cost: 0,
    atk: 2,
    hp: 1,
    physRes: 0,
    magRes: 0,
    damageType: 'magico',
    abilities: ['disparoSombrio', 'prole'],
    palette: { primary: '#2d6a4f', secondary: '#081c15', hair: '#52b788', aura: '#b5ff3b', skin: '#74c69d', eyes: '#ff0054' },
    hairStyle: 4,
    lore: 'Entidade necromântica pequena, frágil e faminta invocada dos restos dos caídos.',
    summonOnly: true,
  },
];

/** v0.30.0: + as 99 cartas novas (charactersNew.ts). */
export const CHARACTERS: CharacterDef[] = [...BASE_CHARACTERS, ...NEW_CHARACTERS];
// v0.62.0: balanceamento v2.0 — raridade mínima/máxima e Espera de cada personagem vêm da tabela (balanceV2.ts)
for (const c of CHARACTERS) {
  const b = BALANCE_V2[c.id];
  if (!b) continue;
  c.minStars = b.min;
  c.maxStars = b.max;
  c.wait = b.wait;
  const [atk, hp] = b.stats[b.min];
  c.atk = atk;
  c.hp = hp;
  // v0.63.0: função, habilidades e habilidades desbloqueadas por raridade também vêm da tabela
  if (b.cat && b.cat !== c.category) {
    c.category = b.cat;
    // DPS e arqueiros causam dano físico (Kael vira lutador; Vesna, arqueira)
    if (b.cat === 'dps' || b.cat === 'arqueiro') c.damageType = 'fisico';
  }
  c.abilities = b.ab.slice();
  if (b.up) c.unlock = { ...b.up };
  // v0.64.5: alcance, tipo de dano e descrições próprias ajustados pelo jogador no editor
  if (b.range) c.range = b.range;
  if (b.dmg) c.damageType = b.dmg;
  if (b.desc) c.abilityDesc = { ...b.desc };
}

/**
 * v0.64.6: "Longo Alcance" deixou de ser habilidade — quem tinha passa a ter alcance 4 (atacar de longe é o alcance,
 * escolhido no editor). Usado ao carregar as cartas e ao aplicar o editor.
 */
export function rangeFromLongoAlcance(c: CharacterDef): void {
  // v0.64.7: Golpe Reverso virou o mesmo Corte Diagonal (ataca atrás, nas diagonais e ao lado)
  if (c.abilities.includes('diagTras')) c.abilities = [...new Set(c.abilities.map((a) => (a === 'diagTras' ? 'diagFrente' : a)))];
  if (!c.abilities.includes('longoAlcance')) return;
  c.abilities = c.abilities.filter((a) => a !== 'longoAlcance');
  c.range = Math.max(c.range, 4);
}
for (const c of CHARACTERS) rangeFromLongoAlcance(c);

/** v0.63.0: habilidades que a carta tem NESSA raridade (Épicos/Lendários ganham uma ao subir). */
export function abilitiesAt(def: CharacterDef, stars: number): AbilityId[] {
  const u = def.unlock;
  return u ? def.abilities.filter((a) => (u[a] ?? 0) <= stars) : def.abilities;
}
/** v0.30.0: ids das cartas novas (só saem no banner). */
export const NEW_IDS = new Set(NEW_CHARACTERS.map((c) => c.id));

export const CHAR_BY_ID: Record<string, CharacterDef> = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export function getChar(id: string): CharacterDef {
  const c = CHAR_BY_ID[id];
  if (!c) throw new Error(`Personagem desconhecido: ${id}`);
  return c;
}

export const PLAYABLE = CHARACTERS.filter((c) => !c.summonOnly);

/**
 * Faixas de cor (antigas faixas de estrelas): começa em Comum/Incomum → máx. Épico; Raro → máx. Lendário; Épico/Lendário → máx. Mítico.
 * "Únicos" (habilidade muito forte) começam em Lendário.
 */
export const UNIQUE_5STAR = ['kenji', 'pira'];

/** Personagens iniciais (v0.8): todo jogador novo começa com todos os de Comum, e só com eles. */
export const STARTER_IDS = BASE_CHARACTERS.filter((c) => !c.summonOnly && c.minStars === 1).map((c) => c.id);

/**
 * Quem começa em Lendário ou Mítico não vem em fase nem em pacote (v0.8: "em breve").
 * v0.27.0: esses personagens (Kenji e Vorax) só saem no 🎴 Banner da Loja (banner.ts).
 */
export function isComingSoon(def: CharacterDef): boolean {
  // v0.30.0: as 99 cartas novas também saem só no banner
  return def.minStars >= 5 || NEW_IDS.has(def.id);
}
export function expectedMaxStars(minStars: number): number {
  // v0.79.0: quem nasce Comum ou Raro vai até Lendário; quem nasce Épico ou Lendário chega a Mítico
  return minStars <= 3 ? 5 : 6;
}
