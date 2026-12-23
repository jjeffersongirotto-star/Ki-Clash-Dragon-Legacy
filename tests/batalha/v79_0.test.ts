import { describe, expect, it } from 'vitest';
import { Ctx, act, addEffect, attack, createBattle, effectOf, effectiveAtk, onEnter, placeUnit, resolveSide } from '../../src/core/battle';
import type { AbilityId, BattleState, Unit } from '../../src/core/types';

const empty = (seed = 1): BattleState => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed });
function unit(s: BattleState, side: 'player' | 'enemy', row: number, col: number, abilities: AbilityId[] = [], o: { atk?: number; hp?: number; stars?: number; charId?: string } = {}): Unit {
  const u = placeUnit(s, { charId: o.charId ?? 'riku', stars: o.stars ?? 5 }, side, row, col, { atk: o.atk ?? 3, hp: o.hp ?? 20 });
  u.abilities = abilities.slice();
  u.physRes = 0;
  u.magRes = 0;
  return u;
}

describe('v0.79.0 — mecânicas novas de Lendário e Mítico', () => {
  it('Estilhaçar: +1 em quem está congelado, lento ou atordoado', () => {
    const s = empty();
    const a = unit(s, 'player', 0, 3, ['estilhacar']);
    const t = unit(s, 'enemy', 0, 4);
    attack(s, new Ctx(), a, t);
    expect(t.hp).toBe(17);
    addEffect(s, new Ctx(), t, 'congelado', 1, 1);
    attack(s, new Ctx(), a, t);
    expect(t.hp).toBe(13);
  });

  it('Banquete Tóxico: +X em quem está envenenado/queimando/sangrando e cura 1', () => {
    const s = empty();
    const a = unit(s, 'player', 0, 3, ['banqueteToxico'], { stars: 6 });
    a.hp = 10;
    const t = unit(s, 'enemy', 0, 4);
    addEffect(s, new Ctx(), t, 'veneno', 1, 3);
    attack(s, new Ctx(), a, t);
    expect(t.hp).toBe(20 - 3 - 2); // Mítico: +2
    expect(a.hp).toBe(11);
  });

  it('Pouso Pesado: ao cair do Salto, 1 de dano em cada inimigo ao redor', () => {
    const s = empty();
    const a = unit(s, 'player', 0, 2, ['salto', 'pousoPesado']);
    unit(s, 'enemy', 0, 3, [], { atk: 1 }); // o inimigo da frente (salta por cima dele)
    const side = unit(s, 'enemy', 1, 5, [], { atk: 1 });
    const far = unit(s, 'enemy', 1, 8, [], { atk: 1 });
    act(s, new Ctx(), a);
    expect(a.col).toBe(5); // saltou
    expect(side.hp).toBe(19); // vizinho da casa onde caiu
    expect(far.hp).toBe(20); // longe: nada
  });

  it('Cura Transbordante: a cura que sobra vira escudo (até 2)', () => {
    const s = empty();
    const healer = unit(s, 'player', 0, 0, ['sopro', 'curaTransbordante'], { atk: 1 });
    const ally = unit(s, 'player', 0, 1);
    ally.hp = 19;
    resolveSide(s, new Ctx(), 'player');
    expect(ally.hp).toBe(20);
    expect(effectOf(ally, 'escudo')?.amount ?? 0).toBeGreaterThan(0);
    expect(effectOf(ally, 'escudo')!.amount).toBeLessThanOrEqual(2);
    void healer;
  });

  it('Contágio: a maldição de quem cai passa para o inimigo mais próximo', () => {
    const s = empty();
    const a = unit(s, 'player', 0, 3, ['contagio'], { atk: 30 });
    const t = unit(s, 'enemy', 0, 4, [], { hp: 5 });
    const next = unit(s, 'enemy', 1, 4);
    addEffect(s, new Ctx(), t, 'maldicao', 1, 2);
    attack(s, new Ctx(), a, t);
    expect(s.units.includes(t)).toBe(false);
    expect(effectOf(next, 'maldicao')).toBeTruthy();
  });

  it('Atraso: ao entrar, a carta da mão inimiga com menos espera espera 1 a mais', () => {
    const s = createBattle({ playerDeck: [], enemyDeck: [{ charId: 'riku', stars: 1, copies: 3 }, { charId: 'kenji', stars: 5, copies: 3 }], playerHeroHp: 30, enemyHeroHp: 30, seed: 3 });
    const hand = s.decks.enemy.hand;
    const before = hand.map((h) => h.wait ?? 0);
    const min = Math.min(...before);
    const u = unit(s, 'player', 0, 0, ['atraso']);
    onEnter(s, new Ctx(), u);
    const after = hand.map((h) => h.wait ?? 0);
    expect(after.reduce((a, b) => a + b, 0)).toBe(before.reduce((a, b) => a + b, 0) + 1);
    expect(after[before.indexOf(min)]).toBe(min + 1);
  });

  it('Pacto Misto: +1 por raça diferente da dela entre os aliados (até +2)', () => {
    const s = empty();
    const m = unit(s, 'player', 0, 0, ['pactoMisto'], { charId: 'mimic', stars: 6 });
    const base = effectiveAtk(s, m);
    unit(s, 'player', 1, 0, [], { charId: 'riku' }); // Humano
    expect(effectiveAtk(s, m)).toBe(base + 1);
    unit(s, 'player', 0, 1, [], { charId: 'jin' }); // Androide = mesma raça: não conta
    expect(effectiveAtk(s, m)).toBe(base + 1);
    unit(s, 'player', 1, 1, [], { charId: 'grub' }); // Monstro
    unit(s, 'player', 0, 2, [], { charId: 'suri' }); // Extraterrestre (teto 2)
    expect(effectiveAtk(s, m)).toBe(base + 2);
  });
});
