import { describe, expect, it } from 'vitest';
import { Ctx, act, attack, createBattle, placeUnit, refreshPraga } from '../../src/core/battle';
import { abilityPower } from '../../src/core/abilities';
import { BALANCE_V2 } from '../../src/core/balanceV2';
import { getChar } from '../../src/core/characters';
import { statsFor } from '../../src/core/progression';
import type { BattleState, CardInstance } from '../../src/core/types';

const c = (id: string, stars = getChar(id).minStars): CardInstance => ({ charId: id, stars });
const empty = (): BattleState => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed: 1 });

describe('v0.74.0 — Oculus com habilidades extremas; Lamenta com Vingança', () => {
  it('Oculus: 5|3 no Lendário e 6|4 no Mítico (v0.76.0: ataca de longe), espera 6, as 3 habilidades', () => {
    const d = getChar('oculus');
    expect(statsFor(d, 5)).toEqual({ atk: 5, hp: 3 });
    expect(statsFor(d, 6)).toEqual({ atk: 6, hp: 4 });
    expect(d.wait).toBe(6);
    expect(BALANCE_V2.oculus.ab).toEqual(['pressao', 'venenoRapido', 'praga']);
    expect(abilityPower('pressao', 5)).toBe(1);
    expect(abilityPower('pressao', 6)).toBe(2);
    expect(abilityPower('venenoRapido', 5)).toBe(2);
    expect(abilityPower('venenoRapido', 6)).toBe(3);
  });

  it('só o Oculus tem Pressão, Olhar Venenoso e Olhar Medonho; a Lamenta tem Vingança', () => {
    for (const [id, b] of Object.entries(BALANCE_V2)) {
      if (id === 'oculus') continue;
      for (const a of ['pressao', 'venenoRapido', 'praga'] as const) expect(b.ab, id).not.toContain(a);
    }
    expect(BALANCE_V2.lamenta.ab).toEqual(['vinganca']);
  });

  it('Olhar Venenoso: o alvo fica envenenado por 2 rodadas com 2 (3 no Mítico); novo golpe só renova', () => {
    const s = empty();
    const o = placeUnit(s, c('oculus', 5), 'player', 0, 2);
    const t = placeUnit(s, c('riku'), 'enemy', 0, 5, { hp: 30 });
    attack(s, new Ctx(), o, t);
    const e = t.effects?.find((x) => x.kind === 'veneno');
    expect(e).toMatchObject({ amount: 2, turns: 2 });
    e!.turns = 1;
    attack(s, new Ctx(), o, t);
    expect(t.effects?.find((x) => x.kind === 'veneno')).toMatchObject({ amount: 2, turns: 2 }); // o mesmo Oculus renova, não soma
    const o2 = placeUnit(s, c('oculus', 5), 'player', 1, 2);
    attack(s, new Ctx(), o2, t);
    expect(t.effects?.find((x) => x.kind === 'veneno')).toMatchObject({ amount: 4, turns: 2 }); // v0.74.1: outro Oculus soma
  });

  it('Olhar Medonho: inimigos perdem 1 de vida atual e máxima; quem entra depois também; ao sair, recuperam', () => {
    const s = empty();
    const ctx = new Ctx();
    const a = placeUnit(s, c('riku'), 'enemy', 0, 6, { hp: 5 });
    const ally = placeUnit(s, c('riku'), 'player', 1, 1, { hp: 5 });
    const o = placeUnit(s, c('oculus', 5), 'player', 0, 1);
    refreshPraga(s, ctx);
    expect([a.hp, a.maxHp]).toEqual([4, 4]);
    expect([ally.hp, ally.maxHp]).toEqual([5, 5]); // aliados não perdem
    const heroHp = s.heroes.enemy.hp;
    const b = placeUnit(s, c('riku'), 'enemy', 1, 6, { hp: 5 });
    refreshPraga(s, ctx);
    expect(b.hp).toBe(4);
    expect(s.heroes.enemy.hp).toBe(heroHp); // não afeta o Comandante
    // v0.74.1: duas cópias somam
    const o2 = placeUnit(s, c('oculus', 5), 'player', 1, 2);
    refreshPraga(s, ctx);
    expect([a.hp, a.maxHp]).toEqual([3, 3]);
    s.units = s.units.filter((u) => u !== o2);
    refreshPraga(s, ctx);
    expect([a.hp, a.maxHp]).toEqual([4, 4]);
    // os dois saem: recuperam
    s.units = s.units.filter((u) => u.charId !== 'oculus');
    void o;
    refreshPraga(s, ctx);
    expect([a.hp, a.maxHp, b.hp]).toEqual([5, 5, 5]);
  });

  it('Olhar Medonho pode derrotar quem tem 1 de vida', () => {
    const s = empty();
    const a = placeUnit(s, c('riku'), 'enemy', 0, 6, { hp: 1 });
    placeUnit(s, c('oculus', 5), 'player', 0, 1);
    refreshPraga(s, new Ctx());
    expect(s.units.includes(a)).toBe(false);
  });

  it('Pressão no Comandante: 1 por turno no Lendário', () => {
    const s = empty();
    const o = placeUnit(s, c('oculus', 5), 'player', 0, 0);
    const before = s.heroes.enemy.hp;
    act(s, new Ctx(), o);
    expect(before - s.heroes.enemy.hp).toBeGreaterThanOrEqual(1);
  });
});
