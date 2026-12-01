import { describe, expect, it } from 'vitest';
import { DECK_ABS_MAX, deckLimitFor, deckSize, nextDeckGrowAt } from '../../src/core/deck';
import { fitDeckSize, STAGES, WORLD_STAGES } from '../../src/core/campaign';
import { stageFor } from '../../src/core/adventure';
import { defaultSave, deckMax, deckMin, sizedFoe } from '../../src/ui/save';

describe('v0.73.1 — limite do baralho pela campanha e rival do mesmo tamanho', () => {
  it('10 no começo, +5 a cada 5 fases do Fácil, 40 na fase 30', () => {
    expect([0, 4, 5, 9, 10, 15, 20, 25, 29, 30, 60, 100].map(deckLimitFor)).toEqual([10, 10, 15, 15, 20, 25, 30, 35, 35, 40, 40, 40]);
    expect(nextDeckGrowAt(0)).toBe(5);
    expect(nextDeckGrowAt(7)).toBe(10);
    expect(nextDeckGrowAt(30)).toBe(0);
    const d = defaultSave();
    d.cleared = [1, 2, 3, 4, 5, 6];
    expect(deckMax(d)).toBe(15);
    expect(deckMin(d)).toBeLessThanOrEqual(15);
  });
  it('o rival fica com exatamente o tamanho do limite (diminuindo e aumentando)', () => {
    const decks = [STAGES[0].enemyDeck, STAGES[9].enemyDeck, WORLD_STAGES[40].enemyDeck, stageFor(1, 'normal').enemyDeck, stageFor(80, 'dificil').enemyDeck];
    for (const deck of decks)
      for (let n = 10; n <= DECK_ABS_MAX; n += 5) {
        const f = fitDeckSize(deck, n);
        expect(deckSize(f)).toBe(n);
        expect(new Set(f.map((c) => c.charId)).size).toBe(f.length);
        expect(f.every((c) => (c.copies ?? 3) >= 1 && (c.copies ?? 3) <= 3)).toBe(true);
        expect(f.filter((c) => c.charId.startsWith('f-')).reduce((t, c) => t + (c.copies ?? 3), 0)).toBeLessThanOrEqual(Math.floor(n / 5));
        expect(JSON.stringify(fitDeckSize(deck, n))).toBe(JSON.stringify(f)); // sempre o mesmo
      }
  });
  it('a fase usa o tamanho do limite do jogador', () => {
    const d = defaultSave();
    d.cleared = Array.from({ length: 12 }, (_, i) => i + 1);
    expect(deckSize(sizedFoe(d, stageFor(3, 'normal')).enemyDeck)).toBe(20);
  });
});
