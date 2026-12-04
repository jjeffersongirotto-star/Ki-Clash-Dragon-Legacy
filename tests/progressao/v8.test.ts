import { describe, expect, it } from 'vitest';
import { act, attack, createBattle, Ctx, effectiveAtk, findTarget, placeUnit } from '../../src/core/battle';
import { CHARACTERS, NEW_IDS, PLAYABLE, STARTER_IDS, getChar, isComingSoon } from '../../src/core/characters';
import { STAGES, UNLOCKS } from '../../src/core/campaign';
import { abilityPower } from '../../src/core/abilities';
import { defaultSave, migrateV8, migrateV32, migrateV17, migrateV71, teamReady, type SaveData } from '../../src/ui/save';
import { newOwned } from '../../src/core/progression';
import type { BattleState, CardInstance, Category } from '../../src/core/types';

const c = (charId: string, _level = 1, stars = 1, plus = 0): CardInstance => ({ charId, stars, plus });
const empty = (): BattleState => createBattle({ playerDeck: [], enemyDeck: [], playerHeroHp: 30, enemyHeroHp: 30, seed: 1, cols: 7 });
const NEW = ['daichi', 'sora', 'ysmera', 'wex', 'suri', 'hana', 'jin', 'ren', 'kuro']; // v0.63.0: Tobi e Kael subiram de raridade

describe('progressão v0.8', () => {
  it('os personagens de Comum (que todo jogador recebia até a v0.24) cobrem as 6 categorias por igual; v0.25.0: o save novo começa só com o Riku', () => {
    expect(STARTER_IDS.length).toBeGreaterThanOrEqual(10);
    for (const id of STARTER_IDS) expect(getChar(id).minStars).toBe(1);
    const per: Record<string, number> = {};
    for (const id of STARTER_IDS) per[getChar(id).category] = (per[getChar(id).category] ?? 0) + 1;
    const cats: Category[] = ['tanque', 'suporte', 'dps', 'mago', 'arqueiro', 'assassino'];
    for (const k of cats) expect(per[k]).toBeGreaterThanOrEqual(1); // v0.63.0: trocas de raridade (antes: 2 de cada)
    const s = defaultSave();
    expect(Object.keys(s.cards)).toEqual(['riku']);
    expect(s.deck).toEqual(['riku']);
    expect(teamReady(s)).toBe(true); // 3 cópias = mínimo de quem tem 1 personagem
  });
  it('novos personagens: 1★ → 4★, únicos, com cena e habilidade própria', () => {
    for (const id of NEW) {
      const d = getChar(id);
      expect(d.minStars).toBe(1);
      expect(d.maxStars).toBe(['taro', 'hana', 'nara', 'pip', 'suri', 'daichi', 'sora'].includes(id) ? 3 : 4); // v0.62.0
    }
    // v0.67.0: cerca de 1/3 das cartas ficou sem habilidade; as que têm continuam únicas
    const withAb = NEW.filter((id) => getChar(id).abilities.length);
    expect(new Set(withAb.map((id) => getChar(id).abilities.join('+'))).size).toBe(withAb.length);
    expect(new Set(CHARACTERS.map((d) => d.id)).size).toBe(CHARACTERS.length);
  });
  it('2★, 3★ e 4★ desbloqueiam pelas fases; 5★/6★ ficam "em breve" e não saem em nenhuma fase', () => {
    const unlockables = PLAYABLE.filter((d) => d.minStars >= 2 && d.minStars <= 4 && !NEW_IDS.has(d.id)).map((d) => d.id).sort();
    expect(Object.values(UNLOCKS).sort()).toEqual(unlockables);
    expect(Object.values(UNLOCKS)).toContain('nyx');
    expect(PLAYABLE.filter((d) => isComingSoon(d) && !NEW_IDS.has(d.id)).map((d) => d.id).sort()).toEqual(['kael', 'kenji', 'vorax', 'zarek']); // v0.63.0: Kael e Zarek viraram Míticos
    for (const st of STAGES) if (st.unlock) expect(isComingSoon(getChar(st.unlock))).toBe(false);
    // ordem: quem começa com menos estrelas sai antes
    const order = Object.entries(UNLOCKS).sort((a, b) => +a[0] - +b[0]).map(([, id]) => getChar(id).minStars);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThanOrEqual(order[i - 1]);
  });
  it('baralho da IA: personagens diferentes (v0.71.0: 3 a 5, começo mais leve)', () => {
    // v0.18.0: os feitiços da IA ficam fora da contagem de personagens
    const chars = (st: (typeof STAGES)[number]) => st.enemyDeck.filter((x) => !x.charId.startsWith('f-'));
    const want = [3, 3, 4, 4, 5, 5, 5, 5, 5, 5];
    STAGES.forEach((st, i) => {
      expect(chars(st)).toHaveLength(want[i]);
      expect(new Set(chars(st).map((x) => x.charId)).size).toBe(want[i]);
    });
    // as primeiras fases usam só personagens de 1★
    for (const st of STAGES.slice(0, 3)) for (const x of chars(st)) expect(getChar(x.charId).minStars).toBe(1);
  });
  it('migração de save antigo: mantém o que tinha (inclusive Kenji), ganha os novos de 1★ e completa a equipe até 10', () => {
    const old: SaveData = {
      version: 1,
      cards: Object.fromEntries(['riku', 'nara', 'toru', 'aiko', 'kenji'].map((id) => [id, newOwned(id)])),
      deck: ['riku', 'nara', 'kenji'],
      items: { pergaminho: 0, cristal: 0, orbe: 0 } as never,
      essencias: 0,
      cleared: [1, 2, 3],
      speed: 1,
      team10: true,
    };
    old.cards.riku.xp = 12;
    const m = migrateV8(old);
    expect(m.cards.kenji).toBeTruthy();
    expect(m.cards.riku.xp).toBe(12);
    for (const id of STARTER_IDS) expect(m.cards[id]).toBeTruthy();
    expect(m.deck.slice(0, 3)).toEqual(['riku', 'nara', 'kenji']);
    expect(m.deck).toHaveLength(10);
    migrateV32(m, {}); // v0.32.0: save antigo ganha 3 cópias de cada personagem (o baralho não perde nada)
    migrateV71(m, {}); // v0.71.0: as cópias do baralho viram cópias próprias
    migrateV17(m); // v0.73.1: com 3 fases vencidas o limite é 10 — a migração corta o excesso
    expect(teamReady(m)).toBe(true);
    expect(m.v8).toBe(true);
  });
});

describe('habilidades dos novos personagens', () => {
  it('Couraça de Espinhos (Brakk; v0.67.0: o Daichi ficou sem habilidade): quem bate corpo a corpo de frente sofre dano de volta', () => {
    const s = empty();
    const d = placeUnit(s, c('brakk', 1, 3), 'enemy', 0, 3, { hp: 50 });
    const a = placeUnit(s, c('riku'), 'player', 0, 2, { hp: 10 });
    attack(s, new Ctx(), a, d);
    expect(a.hp).toBe(10 - abilityPower('espinhos', 3, 0));
    // à distância não fere
    const s2 = empty();
    const d2 = placeUnit(s2, c('brakk', 1, 3), 'enemy', 0, 4, { hp: 50 });
    const h = placeUnit(s2, c('hana'), 'player', 0, 2, { hp: 4 });
    attack(s2, new Ctx(), h, d2);
    expect(h.hp).toBe(4);
  });
  it('Sopro Restaurador (Medi-3; v0.67.0: a Sora ficou sem habilidade): cura o aliado mais ferido da própria fileira, a qualquer distância', () => {
    const s = empty();
    const so = placeUnit(s, c('medi3'), 'player', 0, 0);
    const far = placeUnit(s, c('daichi'), 'player', 0, 2, { hp: 10 });
    far.hp = 4;
    const other = placeUnit(s, c('daichi'), 'player', 1, 0, { hp: 10 });
    other.hp = 1;
    act(s, new Ctx(), so);
    expect(far.hp).toBe(5);
    expect(other.hp).toBe(1);
  });
  it('Tambor de Guerra (Tobi): vizinhos ganham ataque, sem acumular', () => {
    const s = empty();
    const a = placeUnit(s, c('riku'), 'player', 0, 1, { atk: 3 });
    expect(effectiveAtk(s, a)).toBe(3);
    placeUnit(s, c('tobi'), 'player', 1, 0);
    expect(effectiveAtk(s, a)).toBe(4);
    placeUnit(s, c('tobi', 1, 4), 'player', 1, 1);
    placeUnit(s, c('tobi', 1, 4), 'player', 1, 2);
    expect(effectiveAtk(s, a)).toBe(4); // v0.75.0: Tambor 1 até o Épico; cópias não somam
    const farA = placeUnit(s, c('riku'), 'player', 0, 5, { atk: 3 });
    expect(effectiveAtk(s, farA)).toBe(3);
  });
  it('Explosão de Brasas (Pira): queima o inimigo da mesma coluna na outra fileira (v0.75.0)', () => {
    const s = empty();
    const k = placeUnit(s, c('pira', 1, 5), 'player', 0, 1, { atk: 3 }); // v0.63.0: Kael virou lutador; Pira tem as Brasas
    const t = placeUnit(s, c('toru'), 'enemy', 0, 3, { hp: 30 });
    const o = placeUnit(s, c('toru'), 'enemy', 1, 3, { hp: 30 });
    const n = placeUnit(s, c('toru'), 'enemy', 1, 4, { hp: 30 });
    act(s, new Ctx(), k);
    expect(t.hp).toBe(27);
    expect(o.effects?.find((e) => e.kind === 'queimadura')?.amount).toBe(2); // v0.75.0: 2 de queimadura no Lendário
    expect(n.hp).toBe(30);
  });
  it('Maré Implacável (Suri): dano extra no herói', () => {
    const s = empty();
    const u = placeUnit(s, c('suri', 1, 3), 'player', 0, 4, { atk: 2 });
    act(s, new Ctx(), u);
    expect(s.heroes.enemy.hp).toBe(30 - 2 - abilityPower('mare', 3, 0));
  });
  it('Tiro Certeiro (Hana): ignora resistência física', () => {
    const s = empty();
    const h = placeUnit(s, c('hana'), 'player', 0, 1, { atk: 3 });
    h.abilities = ['precisao']; // v0.67.0: a Hana ficou sem habilidade (o Tiro Certeiro está na Lunaris)
    const g = placeUnit(s, c('gorath', 1, 2), 'enemy', 0, 2, { hp: 30 });
    g.physRes = 2;
    attack(s, new Ctx(), h, g);
    expect(g.hp).toBe(30 - (3 - (2 - 1)));
  });
  it('Olho de Águia (Jin): mais dano a 2–3 casas do que colado', () => {
    const s = empty();
    const j = placeUnit(s, c('jin'), 'player', 0, 1, { atk: 3 });
    j.abilities = ['olhoAguia']; // v0.67.0: o Jin ficou sem habilidade
    const near = placeUnit(s, c('toru'), 'enemy', 0, 2, { hp: 30 });
    near.physRes = 1;
    attack(s, new Ctx(), j, near);
    expect(near.hp).toBe(28); // 3 − 1 de resist. física
    const s2 = empty();
    const j2 = placeUnit(s2, c('jin'), 'player', 0, 1, { atk: 3 });
    j2.abilities = ['olhoAguia'];
    const far = placeUnit(s2, c('toru'), 'enemy', 0, 4, { hp: 30 });
    far.physRes = 1;
    attack(s2, new Ctx(), j2, far);
    expect(far.hp).toBe(27); // +1 a 3 casas
  });
  it('Caça-Conjuradores (Ren): prioriza quem ataca de longe até 2 casas', () => {
    const s = empty();
    const r = placeUnit(s, c('ren'), 'player', 0, 2);
    r.abilities = ['cacaMagos']; // v0.67.0: o Ren virou DPS de longe sem habilidade
    r.range = 1;
    placeUnit(s, c('toru'), 'enemy', 0, 3);
    const mage = placeUnit(s, c('wex'), 'enemy', 0, 4);
    expect(findTarget(s, r)).toBe(mage);
  });
  it('Ataque Surpresa (Kuro): mira o maior ataque até 2 casas e bate mais em vida cheia', () => {
    const s = empty();
    const k = placeUnit(s, c('kuro'), 'player', 0, 2, { atk: 3 });
    k.abilities = ['surpresa']; // v0.67.0: assassinos também têm Corte Diagonal; aqui só o Ataque Surpresa
    placeUnit(s, c('toru'), 'enemy', 0, 3, { atk: 1, hp: 30 });
    const big = placeUnit(s, c('riku'), 'enemy', 0, 4, { atk: 6, hp: 30 });
    expect(findTarget(s, k)).toBe(big);
    attack(s, new Ctx(), k, big);
    expect(big.hp).toBe(30 - 3 - 1);
    attack(s, new Ctx(), k, big);
    expect(big.hp).toBe(30 - 4 - 3);
  });
});
