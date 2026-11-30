/**
 * v0.72.6 — 🗂️ 5 baralhos salvos (lógica pura, sem DOM). Pedido do jogador: guardar baralhos diferentes, com nome,
 * e trocar entre eles na tela Baralho.
 * Cada baralho guarda as cartas e quantas cópias de cada uma; ao carregar, entram as cópias mais fortes que você tem.
 */
export const DECK_SLOT_COUNT = 5;
export const DECK_NAME_MAX = 20;

export interface SavedDeck {
  name: string;
  /** personagens e feitiços, na ordem do baralho */
  deck: string[];
  /** cópias de cada carta (1 a 3) */
  n: Record<string, number>;
}
export interface DeckSlots {
  /** baralho em uso (0 a 4) */
  active: number;
  slots: (SavedDeck | null)[];
}

export const defaultDeckName = (i: number) => `Baralho ${i + 1}`;
export const cleanDeckName = (name: unknown, i: number) => {
  const s = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, DECK_NAME_MAX);
  return s || defaultDeckName(i);
};

export function normalizeDeckSlots(v: unknown): DeckSlots {
  const raw = v as Partial<DeckSlots> | undefined;
  const slots: (SavedDeck | null)[] = [];
  for (let i = 0; i < DECK_SLOT_COUNT; i++) {
    const s = Array.isArray(raw?.slots) ? (raw!.slots[i] as Partial<SavedDeck> | null) : null;
    if (!s || typeof s !== 'object' || !Array.isArray(s.deck)) {
      slots.push(null);
      continue;
    }
    const deck = [...new Set(s.deck.filter((x): x is string => typeof x === 'string'))];
    const n: Record<string, number> = {};
    for (const id of deck) n[id] = Math.max(1, Math.min(3, Math.floor(Number(s.n?.[id]) || 1)));
    slots.push({ name: cleanDeckName(s.name, i), deck, n });
  }
  const a = Math.floor(Number(raw?.active));
  return { active: a >= 0 && a < DECK_SLOT_COUNT ? a : 0, slots };
}

export const slotName = (s: DeckSlots, i: number) => s.slots[i]?.name ?? defaultDeckName(i);
