import { describe, expect, it } from 'vitest';
import { Ctx, attack, createBattle, placeUnit } from '../../src/core/battle';
import { findTarget, rangeOf } from '../../src/core/battleRules';
import { getChar } from '../../src/core/characters';
import { abilityListHTML } from '../../src/ui/components';
import type { BattleState, CardInstance } from '../../src/core/types';

const c = (id: string, stars = getChar(id).minStars): CardInstance => ({ charId: id, stars });
const empty = (): BattleState => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed: 1 });

describe('v0.64.5 — ajustes do jogador no editor', () => {
  it('valores das cartas', () => {
    const v = (id: string) => [getChar(id).wait, getChar(id).range, getChar(id).damageType];
    expect(v('hayato')).toEqual([5, 2, 'fisico']); // v0.67.4: rodadas ajustadas pela força medida
    expect(v('zarek')).toEqual([7, 4, 'magico']); // v0.67.4: espera 7 (v0.65.2: 5)
    expect(v('kael')).toEqual([7, 4, 'magico']); // v0.75.0: Balanceamento v3
    expect(getChar('hayato').abilities).not.toContain('critico');
    expect(getChar('zarek').abilities).not.toContain('critico');
    expect(getChar('mimic').abilities).toEqual(['copiador', 'anular', 'pactoMisto']); // v0.79.0: Pacto Misto no Mítico (antes Investida)
    expect([getChar('titanx').wait, getChar('aethra').wait, getChar('mimic').wait]).toEqual([5, 8, 6]); // v0.75.0
    expect(abilityListHTML(getChar('vharga'), 6)).toContain('toda a vida');
  });

  it('Zarek (v0.75.0): alcance 4, ataca o mais próximo (a mira de longe saiu; agora tem Dobra Espacial)', () => {
    const s = empty();
    const z = placeUnit(s, c('zarek'), 'player', 0, 1);
    expect(rangeOf(z)).toBe(4);
    const near = placeUnit(s, c('riku'), 'enemy', 0, 3);
    const far = placeUnit(s, c('riku'), 'enemy', 0, 5);
    expect(findTarget(s, z)).toBe(near);
    placeUnit(s, c('taro'), 'player', 0, 2);
    expect(findTarget(s, z)).toBe(near);
    expect(far.hp).toBeGreaterThan(0);
  });

  it('Kael: Fúria sem limite', () => {
    const s = empty();
    const k = placeUnit(s, c('kael'), 'player', 0, 1, { atk: 50 });
    for (let i = 0; i < 5; i++) attack(s, new Ctx(), k, placeUnit(s, c('riku'), 'enemy', 0, 2, { hp: 1 }));
    expect(k.atkMod).toBe(5);
  });

  it('Vharga: cura toda a vida ao derrotar; Titan-X sem resistência mágica', () => {
    const s = empty();
    const v = placeUnit(s, c('vharga', 6), 'player', 0, 1, { atk: 50 }); // v0.67.0: nasce Lendária; o Vampirismo abre no Mítico
    v.hp = 2;
    attack(s, new Ctx(), v, placeUnit(s, c('riku'), 'enemy', 0, 2, { hp: 5 }));
    expect(v.hp).toBe(v.maxHp);
    expect(placeUnit(s, c('titanx'), 'player', 1, 1).magRes).toBe(0);
  });
});
