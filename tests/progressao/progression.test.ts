import { describe, expect, it } from 'vitest';
import { ascend, cardBarXp, feedXp, newOwned, statsFor, xpProgress } from '../../src/core/progression';
import { expectedMaxStars, getChar, PLAYABLE, UNIQUE_5STAR } from '../../src/core/characters';

describe('progressão por XP (v0.23.0: barra por degrau, sem nível)', () => {
  it('a barra enche com XP e o que passa do cheio se perde', () => {
    const card = newOwned('riku');
    feedXp(card, cardBarXp(card) - 1);
    expect(xpProgress(card)).toBeCloseTo((cardBarXp(card) - 1) / cardBarXp(card));
    expect(feedXp(card, 1).filled).toBe(true);
    const r = feedXp(card, 1e7);
    expect(card.xp).toBe(cardBarXp(card));
    expect(r.wasted).toBe(1e7);
  });
  it('status crescem com a raridade (v0.79.0: sem "+" e "++"; o degrau antigo não muda nada)', () => {
    const def = getChar('riku');
    expect(statsFor(def, 1, 1)).toEqual(statsFor(def, 1, 0));
    expect(statsFor(def, 5, 0).atk + statsFor(def, 5, 0).hp).toBeGreaterThan(statsFor(def, 1, 0).atk + statsFor(def, 1, 0).hp);
  });
  it('despertar exige a barra cheia e respeita o topo (raridade máxima)', () => {
    const card = newOwned('riku');
    expect(ascend(card, 999).ok).toBe(false);
    // Comum → Raro → Épico → Lendário = 3 despertares
    for (let i = 0; i < 3; i++) {
      feedXp(card, 1e8);
      expect(ascend(card, 999).ok).toBe(true);
    }
    expect(card.stars).toBe(5);
    expect(card.plus).toBe(0);
    feedXp(card, 1e8);
    expect(ascend(card, 999).ok).toBe(false);
  });
  it('faixa de cores (v0.79.0): Comum e Raro → Lendário; Épico e Lendário → Mítico; únicos começam em Lendário', () => {
    for (const d of PLAYABLE) {
      expect(d.maxStars, d.id).toBe(expectedMaxStars(d.minStars));
      if (UNIQUE_5STAR.includes(d.id)) expect(d.minStars).toBe(5);
    }
    expect([1, 3, 4, 5].map(expectedMaxStars)).toEqual([5, 5, 6, 6]);
    expect(UNIQUE_5STAR.sort()).toEqual(['kenji', 'pira']);
  });
});
