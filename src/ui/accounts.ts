/**
 * v0.16.0 — Contas LOCAIS (só neste aparelho).
 * ATENÇÃO: isto NÃO é segurança de verdade. Não há servidor; tudo fica no armazenamento do navegador
 * e a senha da conta de teste ADM está visível no código. Serve só para separar o progresso de
 * pessoas que dividem o mesmo aparelho e para testes.
 */
import { GEAR, GEAR_RARITIES, gearKey } from '../core/gear';
import { CHAR_BY_ID, PLAYABLE } from '../core/characters';
import { autoDeck, deckMaxFor, PROFILE_MAX_LEVEL } from '../core/deckbuild';
import { PROFILE_MAX, totalXpFor } from '../core/profile';
import { LEADERS } from '../core/leaders';
import { WORLD_STAGES } from '../core/campaign';
import { MAX_STEP, type OwnedCard } from '../core/progression';
import { allSpells, defaultSave, type SaveData } from './save';
import { TUT_DONE } from '../core/tutorial';
import { TOWER_FLOORS } from '../core/tower';

export const ACCOUNTS_KEY = 'kicdl-accounts-v1';
/** chave do progresso sem conta (o progresso antigo de quem já jogava continua aqui) */
export const GUEST_SAVE_KEY = 'kicdl-save-v1';
/** conta de testes pré-criada: perfil no nível máximo */
export const ADMIN_NAME = 'ADM';
export const ADMIN_PASS = '12345';
/** v0.55.1: 2ª conta de testes — todas as cartas na raridade MÍNIMA (para revisar o equilíbrio de ataque/vida) */
export const ADMIN_MIN_NAME = 'adm2';
export const ADMIN_MIN_PASS = '12345';
export const NAME_MAX = 16;
export const PASS_MIN = 3;

export interface Account { name: string; hash: string; admin?: boolean; adminMin?: boolean }
export interface AccountStore { accounts: Record<string, Account>; current: string | null }

/** "hash" simples (FNV-1a) só para não guardar a senha em texto puro — NÃO é criptografia. */
export function weakHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export const accountId = (name: string) => name.trim().toLowerCase();
export const saveKeyFor = (id: string | null) => (id ? `${GUEST_SAVE_KEY}:${id}` : GUEST_SAVE_KEY);

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadAccounts(): AccountStore {
  let st: AccountStore = { accounts: {}, current: null };
  try {
    const raw = storage()?.getItem(ACCOUNTS_KEY);
    if (raw) {
      const d = JSON.parse(raw) as AccountStore;
      if (d && typeof d.accounts === 'object') st = { accounts: d.accounts, current: d.current ?? null };
    }
  } catch {
    /* corrompido: recomeça */
  }
  // a conta ADM sempre existe, com a senha padrão
  st.accounts[accountId(ADMIN_NAME)] = { name: ADMIN_NAME, hash: weakHash(ADMIN_PASS), admin: true };
  st.accounts[accountId(ADMIN_MIN_NAME)] = { name: ADMIN_MIN_NAME, hash: weakHash(ADMIN_MIN_PASS), adminMin: true };
  if (st.current && !st.accounts[st.current]) st.current = null;
  return st;
}

export function writeAccounts(st: AccountStore) {
  try {
    storage()?.setItem(ACCOUNTS_KEY, JSON.stringify(st));
  } catch {
    /* armazenamento indisponível */
  }
}

export function validateName(name: string): string | null {
  const n = name.trim();
  if (!n) return 'Digite um nome.';
  if (n.length > NAME_MAX) return `O nome pode ter até ${NAME_MAX} letras.`;
  if (!/^[\p{L}\p{N} _.-]+$/u.test(n)) return 'Use só letras, números, espaço, ponto, hífen ou _.';
  return null;
}

export type AuthResult = { ok: true; id: string; created?: boolean } | { ok: false; error: string };

/** Cria a conta (nome livre + senha) e já entra nela. */
export function createAccount(st: AccountStore, name: string, pass: string): AuthResult {
  const bad = validateName(name);
  if (bad) return { ok: false, error: bad };
  if (pass.length < PASS_MIN) return { ok: false, error: `A senha precisa de pelo menos ${PASS_MIN} caracteres.` };
  const id = accountId(name);
  if (st.accounts[id]) return { ok: false, error: 'Esse nome já existe neste aparelho. Use "Entrar".' };
  st.accounts[id] = { name: name.trim(), hash: weakHash(pass) };
  st.current = id;
  writeAccounts(st);
  return { ok: true, id, created: true };
}

export function login(st: AccountStore, name: string, pass: string): AuthResult {
  const id = accountId(name);
  const acc = st.accounts[id];
  if (!acc) return { ok: false, error: 'Conta não encontrada neste aparelho. Use "Criar conta".' };
  if (acc.hash !== weakHash(pass)) return { ok: false, error: 'Senha incorreta.' };
  st.current = id;
  writeAccounts(st);
  return { ok: true, id };
}

export function logout(st: AccountStore) {
  st.current = null;
  writeAccounts(st);
}

/**
 * Perfil da conta ADM: todos os personagens no topo (raridade máxima "++", v0.23.0),
 * todas as fases concluídas, Comandantes no nível máximo e itens de sobra para testar.
 */
export function adminSave(): SaveData {
  const d = defaultSave();
  const cards: Record<string, OwnedCard> = {};
  for (const def of PLAYABLE) {
    if (!CHAR_BY_ID[def.id]) continue;
    cards[def.id] = { charId: def.id, xp: 0, stars: def.maxStars, plus: MAX_STEP };
  }
  d.cards = cards;
  // v0.32.0: 9 cópias guardadas de cada personagem (baralho com 3 e sobras para testar o Desmanchar)
  d.dupes = Object.fromEntries(Object.values(cards).map((c) => [c.charId, { [c.stars]: 9 }]));
  d.genXp = 0;
  // v0.41.0: 9 cópias de cada feitiço (os feitiços passaram a ser colecionáveis)
  d.spells = allSpells(9);
  d.cleared = WORLD_STAGES.map((s) => s.id);
  d.clearedDiff = { normal: WORLD_STAGES.map((s) => s.id), dificil: WORLD_STAGES.map((s) => s.id) };
  // v0.21.0: 3 ⭐ em todas as fases, nas 3 dificuldades
  d.stars = Object.fromEntries(['facil', 'normal', 'dificil'].flatMap((diff) => WORLD_STAGES.map((s) => [`${diff}:${s.id}`, 7])));
  // v0.17: baralho de 40 (máximo) com os 10 mais fortes × 3 e 10 cartas de feitiço
  const deck = autoDeck(Object.values(cards).map((c) => ({ charId: c.charId, stars: c.stars, plus: c.plus })), deckMaxFor(PROFILE_MAX_LEVEL), 10);
  d.deck = deck.map((c) => c.charId);
  d.copies = Object.fromEntries(deck.map((c) => [c.charId, c.copies ?? 3]));
  deckAsCopies(d, deck);
  d.items = { orbe1: 999, orbe2: 999, orbe3: 999, orbe4: 999, orbe5: 999, orbe6: 999 };
  // v0.24.0: 99 de cada item de ascensão em cada raridade
  d.gear = Object.fromEntries(GEAR.flatMap((g) => GEAR_RARITIES.map((r) => [gearKey(g.id, r), 99])));
  d.essencias = 99999;
  d.tutorial = TUT_DONE; // v0.25.0: a ADM pula o tutorial
  // v0.26.0: perfil no nível 100, muita energia e Ouro de Dragão
  d.profile = { xp: totalXpFor(PROFILE_MAX), energy: 9999, at: Date.now(), gold: 999999 };
  d.leaders = Object.fromEntries(LEADERS.map((l) => [l.id, { level: l.hpByLevel.length }]));
  adminTopUp(d, false);
  return d;
}

/**
 * v0.74.0: deixa a conta ADM (ou adm2) com tudo no máximo, sem mexer no baralho escolhido. Roda toda vez que a conta
 * abre, então o que entrar no jogo depois (personagens, feitiços, itens, fases, níveis do Comandante) já vem completo.
 * Devolve true se mudou algo. A adm2 (`min`) mantém as cartas na raridade mínima e a Torre do começo (para testar).
 */
export function adminTopUp(d: SaveData, min: boolean): boolean {
  const before = JSON.stringify(d);
  const atLeast = (v: number | undefined, m: number) => Math.max(v ?? 0, m);
  // cartas: todos os personagens (os novos também) na raridade máxima "++" (adm2: mínima); as cópias do baralho iguais à principal
  for (const def of PLAYABLE) {
    if (!CHAR_BY_ID[def.id]) continue;
    const want = min ? { stars: def.minStars, plus: 0 } : { stars: def.maxStars, plus: MAX_STEP };
    const c = (d.cards[def.id] ??= { charId: def.id, xp: 0, ...want });
    c.stars = want.stars;
    c.plus = want.plus;
    for (const x of d.extra?.[def.id] ?? []) {
      x.stars = want.stars;
      x.plus = want.plus;
    }
    const dp = ((d.dupes ??= {})[def.id] ??= {});
    if (!Object.values(dp).some((n) => n > 0)) dp[want.stars] = 9;
  }
  // feitiços: 9 cópias de cada (os novos também)
  for (const [id, n] of Object.entries(allSpells(9))) (d.spells ??= {})[id] = atLeast(d.spells?.[id], n);
  // fases: todas vencidas com 3 ⭐ nas 3 dificuldades
  const ids = WORLD_STAGES.map((s) => s.id);
  d.cleared = [...new Set([...(d.cleared ?? []), ...ids])];
  d.clearedDiff = { normal: [...new Set([...(d.clearedDiff?.normal ?? []), ...ids])], dificil: [...new Set([...(d.clearedDiff?.dificil ?? []), ...ids])] };
  d.stars ??= {};
  for (const diff of ['facil', 'normal', 'dificil']) for (const id of ids) d.stars[`${diff}:${id}`] = 7;
  // Comandantes no nível máximo (30)
  d.leaders ??= {};
  for (const l of LEADERS) d.leaders[l.id] = { level: l.hpByLevel.length };
  // itens: Orbes, itens de ascensão de todas as cores (todos liberados para fundir e comprar), Essências, Ouro, Gemas e energia
  for (const k of Object.keys(d.items) as (keyof typeof d.items)[]) d.items[k] = atLeast(d.items[k], 999);
  d.gear ??= {};
  for (const g of GEAR) for (const r of GEAR_RARITIES) d.gear[gearKey(g.id, r)] = atLeast(d.gear[gearKey(g.id, r)], 99);
  d.gearSeen = [...new Set([...(d.gearSeen ?? []), ...GEAR.flatMap((g) => GEAR_RARITIES.map((r) => gearKey(g.id, r)))])];
  d.essencias = atLeast(d.essencias, 99999);
  d.gems = atLeast(d.gems, 9999);
  d.profile = { ...(d.profile ?? { at: Date.now() }), xp: atLeast(d.profile?.xp, totalXpFor(PROFILE_MAX)), energy: atLeast(d.profile?.energy, 9999), gold: atLeast(d.profile?.gold, 999999) } as NonNullable<SaveData['profile']>;
  // Torre completa (a adm2 começa do andar 1, para dar para testar a Torre)
  if (!min) d.tower = { best: TOWER_FLOORS };
  // tutoriais concluídos
  d.tutorial = TUT_DONE;
  d.tutBanner = false;
  d.tutLeader = true;
  return JSON.stringify(d) !== before;
}

/**
 * v0.55.1: perfil da conta adm2 — igual à ADM (fases, itens, nível), mas cada personagem na raridade MÍNIMA dele
 * (sem "+"), para comparar ataque e vida no Baralho e na Coleção.
 */
export function adminMinSave(): SaveData {
  const d = adminSave();
  const cards: Record<string, OwnedCard> = {};
  for (const def of PLAYABLE) {
    if (!CHAR_BY_ID[def.id]) continue;
    cards[def.id] = { charId: def.id, xp: 0, stars: def.minStars, plus: 0 };
  }
  d.cards = cards;
  d.dupes = Object.fromEntries(Object.values(cards).map((c) => [c.charId, { [c.stars]: 9 }]));
  const deck = autoDeck(Object.values(cards).map((c) => ({ charId: c.charId, stars: c.stars, plus: c.plus })), deckMaxFor(PROFILE_MAX_LEVEL), 10);
  d.deck = deck.map((c) => c.charId);
  d.copies = Object.fromEntries(deck.map((c) => [c.charId, c.copies ?? 3]));
  deckAsCopies(d, deck);
  d.tower = { best: 0 };
  adminTopUp(d, true);
  return d;
}

/** v0.71.0: as cópias do baralho da ADM são cópias próprias iguais à principal (as 9 guardadas continuam para testar). */
function deckAsCopies(d: SaveData, deck: { charId: string; copies?: number }[]) {
  d.extra = {};
  d.pick = {};
  for (const c of deck) {
    const main = d.cards[c.charId];
    if (!main) continue;
    const n = Math.max(1, Math.min(3, c.copies ?? 3));
    d.extra[c.charId] = Array.from({ length: n - 1 }, () => ({ ...main }));
    d.pick[c.charId] = Array.from({ length: n }, (_, i) => i);
    for (const k of Object.keys(d.copies ?? {})) if (k === c.charId) delete d.copies![k];
  }
}
