import { beforeEach, describe, expect, it } from 'vitest';
import { Ctx, applyDamage, attack, createBattle, placeUnit } from '../../src/core/battle';
import { BALANCE_V2 } from '../../src/core/balanceV2';
import { PLAYABLE, abilitiesAt, getChar } from '../../src/core/characters';
import { cardHTML } from '../../src/ui/components';
import { defaultSave, loadSave } from '../../src/ui/save';
import type { BattleState, CardInstance } from '../../src/core/types';

const KEY = 'kicdl-save-v1';
const c = (id: string, stars = getChar(id).minStars): CardInstance => ({ charId: id, stars });
const empty = (): BattleState => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed: 1 });
const total = (id: string, r: number) => BALANCE_V2[id].stats[r][0] + BALANCE_V2[id].stats[r][1];

describe('v0.63.0 — trocas de raridade, Regra de Origem, Espera e habilidades novas', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  });

  it('trocas de vaga pedidas pelo jogador', () => {
    const range = (id: string) => [getChar(id).minStars, getChar(id).maxStars];
    expect(range('hayato')).toEqual([5, 6]); // v0.67.0: ninguém nasce Mítico
    expect(range('aya')).toEqual([5, 6]);
    expect(range('daisuke')).toEqual([5, 6]);
    expect(range('rin')).toEqual([3, 5]); // v0.79.0: nasce Raro e vai até Lendário
    expect(range('zarek')).toEqual([5, 6]); // v0.67.0: ninguém nasce Mítico
    expect(range('nhyra')).toEqual([4, 6]);
    expect(range('zynna')).toEqual([1, 5]); // v0.79.0: nasce Comum e vai até Lendário
    expect(range('trokk')).toEqual([5, 6]);
    expect(range('ghor')).toEqual([5, 6]); // v0.67.0: ninguém nasce Mítico
    expect(range('thane')).toEqual([4, 6]);
    expect([range('wex'), range('lamenta'), range('nocturna'), range('pira'), range('vorax')]).toEqual([[1, 5], [3, 5], [4, 6], [5, 6], [5, 6]]);
    expect(getChar('ysmera').category).toBe('suporte');
    expect(getChar('odo').category).toBe('suporte');
    expect(getChar('kael').category).toBe('dps');
    expect(getChar('kael').abilities).not.toContain('longoAlcance');
    expect(getChar('vesna').category).toBe('arqueiro');
  });

  it('v0.67.0: a força (2 × ataque + vida) sempre cresce ao subir de raridade', () => {
    const force = (id: string, r: number) => 2 * BALANCE_V2[id].stats[r][0] + BALANCE_V2[id].stats[r][1];
    // v0.79.0: raridades 1, 3, 4, 5, 6 (sem o Incomum)
    for (const d of PLAYABLE) {
      const rs = [1, 3, 4, 5, 6].filter((r) => r >= d.minStars && r <= d.maxStars);
      for (let k = 1; k < rs.length; k++) expect(force(d.id, rs[k]), `${d.id} @${rs[k]}`).toBeGreaterThan(force(d.id, rs[k - 1]));
    }
    void total;
  });

  it('Espera pela força: até 6, e 7–8 só para quem nasce Mítico', () => {
    for (const d of PLAYABLE) {
      expect(d.wait!, d.id).toBeGreaterThanOrEqual(1);
      expect(d.wait!, d.id).toBeLessThanOrEqual(d.id === 'vorax' ? 9 : 8); // v0.67.0: a espera é da carta (1 a 8)
    }
    expect(getChar('zarek').wait).toBe(7); // v0.67.4: rodadas ajustadas pela força medida (v0.65.2: 5)
    expect(getChar('zynna').wait).toBeLessThan(7);
    expect(getChar('velka').wait).toBeLessThanOrEqual(3);
  });

  it('habilidades: Épico/Lendário ganham +1 ao subir; Mítico tem 3', () => {
    // v0.75.0: o Ryuji abre o Golpe Amplo no Lendário (o Contra-ataque Crescente foi para o Kenji, que nasce Lendário)
    expect(abilitiesAt(getChar('ryuji'), 4)).not.toContain('golpeAmplo');
    expect(abilitiesAt(getChar('ryuji'), 5)).toContain('golpeAmplo');
    for (const d of PLAYABLE.filter((x) => x.minStars >= 6 && !BALANCE_V2[x.id].manual)) expect(d.abilities.filter((a) => a !== 'longoAlcance').length, d.id).toBeGreaterThanOrEqual(3);
    // a unidade em campo só tem o que já foi desbloqueado
    const s = empty();
    expect(placeUnit(s, c('ryuji', 4), 'player', 0, 0).abilities).not.toContain('golpeAmplo');
    expect(placeUnit(s, c('ryuji', 6), 'player', 1, 0).abilities).toContain('golpeAmplo');
    // a carta mostra a habilidade bloqueada apagada
    expect(cardHTML(c('ryuji', 4))).toContain('ck-ab lk');
    expect(cardHTML(c('ryuji', 5))).not.toContain('ck-ab lk');
  });

  it('v0.67.0: Contra-ataque Crescente (estilo Goten): golpeia antes, ganha ataque e empurra; o agressor só bate se ainda alcançar', () => {
    const s = empty();
    const d = placeUnit(s, c('ryuji', 5), 'enemy', 0, 6, { atk: 3, hp: 50 });
    d.abilities = ['contraCrescente', 'furia']; // v0.75.0: o Contra-ataque Crescente ficou no Kenji
    const a = placeUnit(s, c('riku'), 'player', 0, 5, { atk: 2, hp: 3 });
    attack(s, new Ctx(), a, d);
    // golpe antes: Riku (3 de vida) cai e não chega a bater
    expect(a.hp).toBeLessThanOrEqual(0);
    expect(d.hp).toBe(50);
    expect(d.atkMod).toBe(1 + 1); // v0.75.0: +1 do contra-ataque (Lendário) e +1 da Fúria (derrubou o Riku)
    // empurrado 2 casas e fora do alcance: não bate
    const b = placeUnit(s, c('toru'), 'player', 0, 5, { atk: 2, hp: 40 });
    attack(s, new Ctx(), b, d);
    expect(d.atkMod).toBe(3);
    expect(b.col).toBe(3);
    expect(d.hp).toBe(50);
    // preso por quem está atrás: não é empurrado e completa o ataque
    const s2 = empty();
    const d2 = placeUnit(s2, c('ryuji', 5), 'enemy', 0, 6, { atk: 3, hp: 50 });
    const e = placeUnit(s2, c('toru'), 'player', 0, 5, { atk: 2, hp: 40 });
    placeUnit(s2, c('toru'), 'player', 0, 4, { hp: 40 });
    attack(s2, new Ctx(), e, d2);
    expect(e.col).toBe(5);
    expect(d2.hp).toBeLessThan(50);
  });

  it('Casca Reativa (sem limite) e Pulso Vital', () => {
    const s = empty();
    const t = placeUnit(s, c('titanx', 6), 'player', 0, 3, { hp: 60 });
    const src = { side: 'enemy' as const, unit: placeUnit(s, c('riku'), 'enemy', 0, 9) };
    const r0 = t.physRes;
    for (let i = 0; i < 5; i++) applyDamage(s, new Ctx(), t, 10, 'fisico', src);
    expect(t.physRes).toBe(r0 + 5);
    const g = placeUnit(s, c('grendar', 6), 'player', 1, 5, { hp: 60 });
    const ally = placeUnit(s, c('riku'), 'player', 1, 4, { hp: 3 });
    const far = placeUnit(s, c('riku'), 'player', 1, 1, { hp: 3 });
    applyDamage(s, new Ctx(), g, 2, 'fisico', src);
    expect([ally.hp, ally.maxHp]).toEqual([4, 4]);
    expect(far.hp).toBe(3);
  });

  it('save antigo: quem subiu de raridade vai para a nova mínima; quem desceu volta ao topo com reembolso', () => {
    const s = defaultSave();
    s.cards = { kael: { stars: 2, plus: 1, xp: 0 }, aya: { stars: 6, plus: 2, xp: 0 }, riku: { stars: 1, plus: 0, xp: 0 } } as never;
    s.dupes = { kael: { 1: 2 } };
    delete (s as { v63?: boolean }).v63;
    localStorage.setItem(KEY, JSON.stringify(s));
    const l = loadSave();
    expect(l.cards.kael.stars).toBe(5); // v0.67.0: Kael nasce Lendário
    expect(l.cards.aya.stars).toBe(6); // Aya vai até Mítico (Lendário → Mítico)
    expect(l.dupes!.kael[5]).toBe(2);
    expect(l.v63).toBe(true);
  });
});
