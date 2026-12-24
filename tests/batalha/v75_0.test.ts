import { describe, expect, it } from 'vitest';
import { ABILITIES, abilityPower } from '../../src/core/abilities';
import { BALANCE_V2 } from '../../src/core/balanceV2';
import { spreadStep } from '../../src/core/campaign';
import { Ctx, act, castSpell, createBattle, onEnter, placeUnit } from '../../src/core/battle';
import { effectiveAtk, rangeOf } from '../../src/core/battleRules';
import { PLAYABLE, getChar } from '../../src/core/characters';
import { createDeck } from '../../src/core/deck';
import { SPELL_EPICO_COPIES, SPELL_RARO_COPIES, spellStars } from '../../src/core/spells';
import { statsFor } from '../../src/core/progression';
import type { AbilityId, BattleState, CardInstance } from '../../src/core/types';

const c = (id: string, stars = getChar(id).minStars): CardInstance => ({ charId: id, stars });
const empty = (): BattleState => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed: 1 });

describe('v0.75.0 — Balanceamento v3', () => {
  it('ataque e vida vêm direto da tabela (sem ataque em dobro); vida no máximo 25', () => {
    expect(statsFor(getChar('riku'), 1, 0)).toEqual({ atk: 3, hp: 2 }); // v0.76.0 (v0.75.0: 2|4)
    for (const d of PLAYABLE) for (let s = d.minStars; s <= d.maxStars; s++) expect(statsFor(d, s, 0).hp, d.id).toBeLessThanOrEqual(25);
  });

  it('habilidade de contagem de raça: +1 de ataque a cada X outros aliados da raça', () => {
    const s = empty();
    const m = placeUnit(s, c('masao'), 'player', 0, 0);
    const base = effectiveAtk(s, m);
    const per = abilityPower('disciplina', m.stars, 0);
    const humanos = PLAYABLE.filter((d) => d.race === 'humano' && d.id !== 'masao' && !BALANCE_V2[d.id].aura).slice(0, per * 2);
    humanos.forEach((d, i) => placeUnit(s, c(d.id), 'player', i % 2, 2 + Math.floor(i / 2)));
    expect(effectiveAtk(s, m)).toBe(base + 2);
    // outra raça não conta
    placeUnit(s, c(PLAYABLE.find((d) => d.race === 'monstro' && !BALANCE_V2[d.id].aura)!.id), 'player', 1, 9);
    expect(effectiveAtk(s, m)).toBe(base + 2);
  });

  it('habilidade de raça "−espera": ao entrar, as cartas da raça na mão esperam menos', () => {
    const s = empty();
    s.decks.player = createDeck(['riku', 'nara', 'toru', 'daichi', 'sora', 'tobi', 'kael', 'suri', 'hana', 'jin'].map((id) => ({ ...c(id), copies: 1 })), { seed: 1 });
    const hand = s.decks.player.hand;
    hand.forEach((h) => (h.wait = 3));
    const g = placeUnit(s, c('goro'), 'player', 0, 0);
    onEnter(s, new Ctx(), g);
    const v = abilityPower('treinamento', g.stars, 0);
    for (const h of hand) expect(h.wait, h.charId).toBe(getChar(h.charId).race === 'humano' ? 3 - v : 3);
  });

  it('Dobra Espacial (v0.75.5): traz o inimigo mais forte fora do alcance para a casa mais distante livre do alcance', () => {
    const s = empty();
    const z = placeUnit(s, c('zarek', 5), 'player', 0, 0);
    const r = rangeOf(z);
    const weak = placeUnit(s, c('riku'), 'enemy', 1, 3, { atk: 1, hp: 99 });
    const strong = placeUnit(s, c('riku'), 'enemy', 1, 9, { atk: 9, hp: 99 });
    act(s, new Ctx(), z);
    expect([z.row, z.col]).toEqual([0, 0]);
    expect([strong.row, strong.col]).toEqual([0, r]); // a casa mais longe do alcance
    expect([weak.row, weak.col]).toEqual([1, 3]);
    // casa mais longe ocupada: usa a anterior
    const s2 = empty();
    const z2 = placeUnit(s2, c('zarek', 5), 'player', 0, 0);
    placeUnit(s2, c('toru'), 'player', 0, r, { hp: 50 });
    const f2 = placeUnit(s2, c('riku'), 'enemy', 1, 9, { atk: 9, hp: 99 });
    act(s2, new Ctx(), z2);
    expect([f2.row, f2.col]).toEqual([0, r - 1]);
  });

  it('Tempestade Arcana: dano mágico em todos os inimigos, a cada 3 rodadas', () => {
    const s = empty();
    const a = placeUnit(s, c('aethra'), 'player', 0, 0);
    const foes = [placeUnit(s, c('riku'), 'enemy', 0, 10, { hp: 30 }), placeUnit(s, c('riku'), 'enemy', 1, 11, { hp: 30 })];
    foes.forEach((f) => (f.magRes = 0));
    act(s, new Ctx(), a);
    for (const f of foes) expect(f.hp).toBeLessThan(30);
    const hp = foes.map((f) => f.hp);
    act(s, new Ctx(), a); // mesma rodada: não repete
    expect(foes[1].hp).toBe(hp[1]);
  });

  it('feitiço: evolui pelas cópias e a raça favorita ganha bônus (Chuva de Flechas: Humano 2, outros 1)', () => {
    expect([1, SPELL_RARO_COPIES - 1, SPELL_RARO_COPIES, SPELL_EPICO_COPIES].map(spellStars)).toEqual([1, 1, 3, 4]); // v0.79.0: nasce Comum
    const shot = (archer: string) => {
      const s = empty();
      placeUnit(s, c(archer), 'player', 0, 0);
      const foes = [placeUnit(s, c('riku'), 'enemy', 0, 10, { hp: 30 }), placeUnit(s, c('riku'), 'enemy', 1, 10, { hp: 30 })];
      foes.forEach((f) => (f.physRes = 0));
      s.decks.player = createDeck([{ charId: 'f-chuva', stars: 2, copies: 1 }, ...['riku', 'nara', 'toru', 'daichi', 'sora', 'tobi', 'kael'].map((id) => ({ ...c(id), copies: 1 }))], { seed: 1 });
      const d = s.decks.player;
      d.slots[0].inHand++;
      d.hand.unshift({ ...d.slots[0].card, slot: 0, wait: 0 });
      const [row, col] = s.units.length ? [0, 1] : [0, 0];
      expect(castSpell(s, 'player', 0, row, col).ok).toBe(true);
      return 30 - foes[0].hp;
    };
    const human = PLAYABLE.find((d) => d.category === 'arqueiro' && d.race === 'humano')!.id;
    const other = PLAYABLE.find((d) => d.category === 'arqueiro' && d.race !== 'humano')!.id;
    expect(shot(human)).toBe(2);
    expect(shot(other)).toBe(1);
  });

  it('rival com raridades misturadas: em volta do degrau da fase, as primeiras cartas acima e as últimas abaixo', () => {
    const steps = Array.from({ length: 10 }, (_, k) => spreadStep(5.5, k, 10));
    // v0.79.0: espalha ±1,5 degrau (cada raridade ocupa 3), para a troca de raridade chegar aos poucos
    expect(steps).toEqual([7, 7, 6, 6, 6, 5, 5, 5, 4, 4]);
    const at5 = Array.from({ length: 10 }, (_, k) => spreadStep(5, k, 10));
    expect(Math.max(...at5)).toBeGreaterThanOrEqual(6); // já tem cartas Raras (degrau 6) antes da fase "virar" Raro
    expect(Math.abs(at5.reduce((a, b) => a + b, 0) / 10 - 5)).toBeLessThanOrEqual(0.1);
  });
});

describe('v0.75.0 — reforço das habilidades fracas', () => {
  it('Corte Diagonal (v0.75.3): na sua vez, prioriza quem está atrás / na diagonal de trás, com o ataque inteiro', () => {
    const s = empty();
    const u = placeUnit(s, c('yume', 2), 'player', 0, 3, { atk: 3 });
    u.abilities = ['diagFrente'];
    const front = placeUnit(s, c('riku'), 'enemy', 0, 4, { hp: 20 });
    const passed = placeUnit(s, c('riku'), 'enemy', 1, 2, { hp: 20 }); // pulou a linha, indo para o Comandante
    passed.physRes = 0;
    act(s, new Ctx(), u);
    expect(20 - passed.hp).toBe(3);
    expect(front.hp).toBe(20);
  });
  it('Golpe Final: +1 em todo golpe; Ki Oculto: −1 de quem ataca de 2+ casas', () => {
    const s = empty();
    const v = placeUnit(s, c('velka'), 'player', 0, 3, { atk: 3 });
    const e = placeUnit(s, c('riku'), 'enemy', 0, 4, { hp: 20 });
    e.physRes = 0;
    e.magRes = 0;
    act(s, new Ctx(), v);
    expect(20 - e.hp).toBe(4);
    const s2 = empty();
    const a = placeUnit(s2, c('riku'), 'player', 0, 1, { atk: 4 });
    a.abilities = ['longoAlcance'];
    const k = placeUnit(s2, c('sayuri', 5), 'enemy', 0, 4, { hp: 20 });
    k.physRes = 0;
    k.abilities = ['kiOculto'];
    act(s2, new Ctx(), a);
    expect(20 - k.hp).toBe(3);
  });
});

describe('v0.75.4 — textos curtos das habilidades', () => {
  it('nenhuma habilidade passa de 100 letras na carta, em nenhuma raridade', () => {
    for (const [id, a] of Object.entries(ABILITIES)) {
      for (let s = 1; s <= 6; s++) {
        const t = a.descAt?.(s) ?? a.text?.(abilityPower(id as AbilityId, s, (s - 1) * 3), s) ?? a.description;
        expect(t.length, `${id} ${s}: ${t}`).toBeLessThanOrEqual(100);
        expect(t, id).not.toMatch(/%/);
      }
    }
  });
});
