import { describe, it, expect } from 'vitest';
import { firstClearOffer } from '../../src/core/firstPick';
import { PLAYABLE, getChar } from '../../src/core/characters';
import { BANNER_EXCLUSIVE } from '../../src/core/banner';

const seq = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const chars = PLAYABLE.filter((c) => !BANNER_EXCLUSIVE.includes(c.id));

describe('v0.52.1 escolha de 1 entre 3 cartas do rival na primeira vitória', () => {
  it('oferece 3 personagens diferentes, todos do baralho do rival', () => {
    const deck = chars.slice(0, 6).map((c) => ({ charId: c.id, stars: c.minStars }));
    for (let s = 1; s < 50; s++) {
      const o = firstClearOffer(deck, seq(s));
      expect(o).toHaveLength(3);
      expect(new Set(o).size).toBe(3);
      for (const id of o) expect(deck.some((d) => d.charId === id)).toBe(true);
    }
  });
  it('rival com menos de 3 personagens: oferece só os que tem; feitiços e exclusivos do Banner ficam de fora', () => {
    const deck = [{ charId: chars[0].id, stars: 1 }, { charId: chars[0].id, stars: 2 }, { charId: 'kenji', stars: 5 }];
    expect(firstClearOffer(deck, seq(3))).toEqual([chars[0].id]);
  });
  it('mesmo tipo: a carta mais forte do rival aparece menos', () => {
    const r = chars[0].minStars;
    const same = chars.filter((c) => c.minStars === r).slice(0, 4);
    const deck = same.map((c, i) => ({ charId: c.id, stars: i === 0 ? 6 : 1 }));
    let strong = 0;
    for (let s = 1; s < 2000; s++) if (firstClearOffer(deck, seq(s))[0] === same[0].id) strong++;
    expect(strong / 2000).toBeLessThan(0.2); // sem peso seria ~25%
  });
});

describe('v0.75.0 — Lendária nova só com 1% de chance', () => {
  const legend = PLAYABLE.find((d) => d.minStars === 5 && !BANNER_EXCLUSIVE.includes(d.id))!.id;
  const others = PLAYABLE.filter((d) => d.minStars <= 3 && !BANNER_EXCLUSIVE.includes(d.id)).slice(0, 5).map((d) => d.id);
  const deck = [legend, ...others].map((charId) => ({ charId, stars: 5 }));
  let x = 12345;
  const rnd = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  it('Lendária que o jogador não tem quase nunca aparece; a que ele tem aparece normalmente', () => {
    let seen = 0;
    for (let i = 0; i < 3000; i++) if (firstClearOffer(deck, rnd, undefined, new Set(['riku'])).includes(legend)) seen++;
    expect(seen / 3000).toBeLessThan(0.03);
    expect(seen).toBeGreaterThan(0);
    let owned = 0;
    for (let i = 0; i < 300; i++) if (firstClearOffer(deck, rnd, undefined, new Set([legend])).includes(legend)) owned++;
    expect(owned).toBeGreaterThan(30);
  });
  it('rival só com Lendárias que o jogador não tem: oferece Épicas que viram Lendárias', () => {
    const only = PLAYABLE.filter((d) => d.minStars >= 5 && !BANNER_EXCLUSIVE.includes(d.id)).slice(0, 6).map((charId) => ({ charId: charId.id, stars: 5 }));
    const offer = firstClearOffer(only, () => 0.5, undefined, new Set());
    expect(offer).toHaveLength(3);
    for (const id of offer) expect([getChar(id).minStars, getChar(id).maxStars >= 5]).toEqual([4, true]);
  });
});
