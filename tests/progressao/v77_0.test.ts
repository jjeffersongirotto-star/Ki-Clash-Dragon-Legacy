import { describe, expect, it } from 'vitest';
import { BANNERS, EVOLVED_SHARE, cardChance, drawAt, pull, rarityGroups } from '../../src/core/banner';
import { PLAYABLE, getChar } from '../../src/core/characters';
import { spellsAt } from '../../src/core/spells';

const lcg = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const B = BANNERS[0];

describe('v0.77.0 — banner: chances por personagem (pedido do jogador)', () => {
  it('chances da raridade (v0.79.0): Comum 56 · Rara 35 · Épica 8 · Lendária 0,8 · Mítica 0,2 (em 100)', () => {
    expect(B.odds).toEqual({ 1: 0.56, 3: 0.35, 4: 0.08, 5: 0.008, 6: 0.002 });
    expect(Object.values(B.odds).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(B.featuredShare).toBe(0);
  });

  it('grupos: Comum com 1 parte de 5 para feitiços; Rara a Lendária 9 partes para quem começa nela e 1 para evoluídos; Mítica metade/metade', () => {
    const [chars, spells] = rarityGroups(1);
    expect(chars.share).toBeCloseTo(0.8, 12);
    expect(chars.ids.every((id) => getChar(id).minStars === 1)).toBe(true);
    expect(spells.share).toBeCloseTo(0.2, 12);
    expect(spells.ids.sort()).toEqual(spellsAt(1).sort());
    for (const r of [3, 4, 5]) {
      const [base, evo] = rarityGroups(r);
      expect(base.share).toBeCloseTo(1 - EVOLVED_SHARE, 12);
      expect(evo.share).toBeCloseTo(EVOLVED_SHARE, 12);
      for (const id of base.ids) expect(getChar(id).minStars).toBe(r);
      for (const id of evo.ids) {
        expect(getChar(id).minStars).toBeLessThan(r);
        expect(getChar(id).maxStars).toBeGreaterThanOrEqual(r);
      }
    }
    const [lend, low] = rarityGroups(6);
    expect(lend.share).toBe(0.5);
    expect(low.share).toBe(0.5);
    expect(lend.ids.every((id) => getChar(id).minStars === 5 && getChar(id).maxStars === 6)).toBe(true);
    expect(low.ids.every((id) => getChar(id).minStars <= 4 && getChar(id).maxStars === 6)).toBe(true);
  });

  it('valores exatos: a soma das chances de todas as cartas em todas as raridades dá 1', () => {
    let total = 0;
    for (const r of [1, 3, 4, 5, 6]) {
      const ids = new Set(rarityGroups(r).flatMap((g) => g.ids));
      for (const id of ids) total += cardChance(B, id, r);
    }
    expect(total).toBeCloseTo(1, 12);
    // exemplo da tabela: um Comum = 0,56 × 0,8 / 35; Kenji = 0,008 × 0,9 / 33 (sem destaque)
    const comuns = PLAYABLE.filter((c) => c.minStars === 1).length;
    expect(cardChance(B, rarityGroups(1)[0].ids[0], 1)).toBeCloseTo((0.56 * 0.8) / comuns, 12);
    const lend = rarityGroups(5)[0].ids.length;
    expect(cardChance(B, 'kenji', 5)).toBeCloseTo((0.008 * 0.9) / lend, 12);
  });

  it('sorteio segue os grupos (1 de cada 10 Épicas vem evoluída de baixo)', () => {
    const rng = lcg(5);
    let evo = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) if (getChar(drawAt(B, 4, rng).charId).minStars < 4) evo++;
    expect(evo / n).toBeGreaterThan(0.08);
    expect(evo / n).toBeLessThan(0.12);
  });

  it('pacote de 10 sem Épica ou melhor: a 10ª vem exatamente Épica', () => {
    const rng = lcg(17);
    let fired = 0;
    for (let i = 0; i < 3000; i++) {
      const got = pull(B, 10, rng);
      expect(got.some((c) => c.stars >= 4)).toBe(true);
      if (got.slice(0, 9).every((c) => c.stars < 4) && got[9].stars === 4) fired++;
    }
    expect(fired).toBeGreaterThan(0);
  });

  it('garantia das 80: Lendária ou Mítica na proporção 4 para 1', () => {
    const rng = lcg(23);
    let mit = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const pity = { [B.id]: 79 };
      const [c] = pull(B, 1, rng, pity);
      expect(c.stars).toBeGreaterThanOrEqual(5);
      if (c.stars === 6) mit++;
    }
    expect(mit / n).toBeGreaterThan(0.16);
    expect(mit / n).toBeLessThan(0.24);
  });
});
