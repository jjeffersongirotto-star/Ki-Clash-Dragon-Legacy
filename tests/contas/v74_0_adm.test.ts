import { describe, expect, it } from 'vitest';
import { adminMinSave, adminSave, adminTopUp } from '../../src/ui/accounts';
import { defaultSave } from '../../src/ui/save';
import { PLAYABLE } from '../../src/core/characters';
import { LEADERS } from '../../src/core/leaders';
import { WORLD_STAGES } from '../../src/core/campaign';
import { GEAR, GEAR_RARITIES, gearKey } from '../../src/core/gear';
import { TOWER_FLOORS } from '../../src/core/tower';
import { MAX_STEP } from '../../src/core/progression';
import { deckMax } from '../../src/ui/save';

const checkMax = (d: ReturnType<typeof adminSave>, min: boolean) => {
  for (const def of PLAYABLE) {
    expect(d.cards[def.id], def.id).toMatchObject(min ? { stars: def.minStars, plus: 0 } : { stars: def.maxStars, plus: MAX_STEP });
    for (const x of d.extra?.[def.id] ?? []) expect(x).toMatchObject({ stars: d.cards[def.id].stars, plus: d.cards[def.id].plus });
  }
  for (const l of LEADERS) expect(d.leaders?.[l.id]?.level).toBe(l.hpByLevel.length);
  for (const s of WORLD_STAGES) {
    expect(d.cleared).toContain(s.id);
    expect(d.clearedDiff?.dificil).toContain(s.id);
    expect(d.stars?.[`dificil:${s.id}`]).toBe(7);
  }
  for (const g of GEAR) for (const r of GEAR_RARITIES) {
    expect(d.gear?.[gearKey(g.id, r)]).toBeGreaterThanOrEqual(99);
    expect(d.gearSeen).toContain(gearKey(g.id, r));
  }
  expect(d.gems).toBeGreaterThanOrEqual(9999);
  expect(deckMax(d)).toBe(40);
};

describe('v0.74.0 — conta ADM sempre com tudo no máximo', () => {
  it('ADM nova: tudo no máximo e Torre completa', () => {
    const d = adminSave();
    checkMax(d, false);
    expect(d.tower?.best).toBe(TOWER_FLOORS);
  });
  it('adm2: cartas na raridade mínima e Torre do começo', () => {
    const d = adminMinSave();
    checkMax(d, true);
    expect(d.tower?.best).toBe(0);
  });
  it('ADM antiga (Comandante baixo, sem Torre, itens trancados, carta nova faltando) volta para o máximo', () => {
    const d = adminSave();
    d.leaders = Object.fromEntries(LEADERS.map((l) => [l.id, { level: 7 }]));
    d.tower = { best: 3 };
    d.gearSeen = [];
    d.gems = 0;
    delete d.cards[PLAYABLE[5].id];
    d.cleared = d.cleared.slice(0, 50);
    const deck = d.deck.slice();
    expect(adminTopUp(d, false)).toBe(true);
    checkMax(d, false);
    expect(d.tower?.best).toBe(TOWER_FLOORS);
    expect(d.deck).toEqual(deck); // o baralho escolhido não muda
    expect(adminTopUp(d, false)).toBe(false); // já no máximo: nada muda
  });
  it('conta comum não é a ADM (o save padrão não vem no máximo)', () => {
    expect(defaultSave().gems ?? 0).toBeLessThan(9999);
  });
});
