import { describe, expect, it } from 'vitest';
import { DECK_SLOT_COUNT, cleanDeckName, normalizeDeckSlots, slotName } from '../../src/core/deckSlots';
import { copiesIn, currentDeck, defaultSave, loadDeck, addToDeck, removeFromDeck } from '../../src/ui/save';

describe('v0.72.6 — 5 baralhos salvos, com nome', () => {
  it('5 espaços; nomes limpos (vazio = "Baralho N", até 20 letras)', () => {
    const s = normalizeDeckSlots(undefined);
    expect(s.slots).toHaveLength(DECK_SLOT_COUNT);
    expect(s.active).toBe(0);
    expect(slotName(s, 2)).toBe('Baralho 3');
    expect(cleanDeckName('   ', 1)).toBe('Baralho 2');
    expect(cleanDeckName('  Fogo   e  Gelo ', 0)).toBe('Fogo e Gelo');
    expect(cleanDeckName('x'.repeat(40), 0)).toHaveLength(20);
    const bad = normalizeDeckSlots({ active: 9, slots: [{ name: '', deck: ['a', 'a', 3], n: { a: 7 } }, 'lixo'] });
    expect(bad.active).toBe(0);
    expect(bad.slots[0]).toEqual({ name: 'Baralho 1', deck: ['a'], n: { a: 3 } });
    expect(bad.slots[1]).toBeNull();
  });
  it('salvar e carregar: volta com as mesmas cartas e cópias', () => {
    const d = defaultSave();
    for (const id of ['riku', 'nara', 'sora']) d.cards[id] ??= { charId: id, xp: 0, stars: 1, plus: 0 };
    (d.dupes ??= {}).nara = { 1: 2 };
    for (const id of [...d.deck]) removeFromDeck(d, id);
    addToDeck(d, 'riku');
    addToDeck(d, 'nara');
    const saved = currentDeck(d, 'Meu');
    expect(saved.deck).toEqual(['riku', 'nara']);
    expect(saved.n.nara).toBe(3);
    removeFromDeck(d, 'riku');
    removeFromDeck(d, 'nara');
    addToDeck(d, 'sora');
    loadDeck(d, saved);
    expect(d.deck).toEqual(['riku', 'nara']);
    expect(copiesIn(d, 'nara')).toBe(3);
    // carta que você não tem mais fica de fora
    loadDeck(d, { name: 'x', deck: ['riku', 'naoexiste'], n: { riku: 1, naoexiste: 2 } });
    expect(d.deck).toEqual(['riku']);
  });
});
