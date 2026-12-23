import { describe, expect, it } from 'vitest';
import { createBattle, placeUnit } from '../../src/core/battle';
import { tierLabel } from '../../src/core/progression';
import { migrateV10, type SaveData } from '../../src/ui/save';

const empty = () => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed: 1 });

describe('v0.10 — cores com "+" no lugar das estrelas', () => {
  it('nome do tier segue a cor: Comum, Raro, Épico, Lendário, Mítico (v0.79.0: sem Incomum e sem "+")', () => {
    expect([1, 3, 4, 5, 6].map((n) => tierLabel(n))).toEqual(['Comum', 'Raro', 'Épico', 'Lendário', 'Mítico']);
    expect(tierLabel(3, 1)).toBe('Raro');
    expect(tierLabel(2)).toBe('Raro'); // o Incomum antigo vira Raro
  });





  it('migração: estrelas antigas viram a cor BASE correspondente, mantendo nível', () => {
    const old = {
      version: 1,
      cards: { riku: { charId: 'riku', level: 27, xp: 50, stars: 3 }, kenji: { charId: 'kenji', level: 50, xp: 0, stars: 5 } },
      deck: ['riku', 'kenji'],
      items: { pergaminho: 0, cristal: 0, orbe: 0 },
      essencias: 0,
      cleared: [],
      speed: 1,
      team10: true,
      v8: true,
    } as unknown as SaveData;
    const m = migrateV10(old);
    expect(m.cards.riku).toMatchObject({ stars: 3, plus: false, level: 27, xp: 50 });
    expect(tierLabel(m.cards.riku.stars, m.cards.riku.plus)).toBe('Raro');
    expect(m.cards.kenji).toMatchObject({ stars: 5, plus: false, level: 50 });
    expect(m.v10).toBe(true);
  });

  it('topo (Mítico++) continua vencível: dano mínimo 1 e resistência limitada', () => {
    const s = empty();
    const k = placeUnit(s, { charId: 'kenji', stars: 6, plus: 2 }, 'player', 0, 3);
    expect(k.physRes).toBeLessThanOrEqual(4); // v0.67.0: Kenji virou tanque (Guarda 4 no Mítico)
    expect(k.magRes).toBeLessThanOrEqual(3);
  });
});
