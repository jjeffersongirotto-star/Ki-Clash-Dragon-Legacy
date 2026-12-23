import { beforeEach, describe, expect, it } from 'vitest';
import { BALANCE_V2 } from '../../src/core/balanceV2';
import { PLAYABLE, STAR_COLORS, getChar } from '../../src/core/characters';
import {
  RARITIES,
  TIER_NAMES,
  XP_ITEMS,
  ascend,
  ascendCost,
  feedXp,
  isMaxTier,
  migrateCard079,
  newOwned,
  nextRarity,
  nextTier,
  oldStepXp,
  statsFor,
  stepXp,
  tierLabel,
} from '../../src/core/progression';
import { abilityPower } from '../../src/core/abilities';
import { BANNERS, rarityGroups, cardPoolFor } from '../../src/core/banner';
import { FIRST_PICK_ODDS } from '../../src/core/firstPick';
import { GEAR_RARITIES, gearNeeded, normalizeGear, normalizeGearSeen, stageGearRarity } from '../../src/core/gear';
import { SPELLS, spellStars } from '../../src/core/spells';
import { TUTORIAL_REWARD, tutorialGear } from '../../src/core/tutorial';
import { defaultSave, loadSave, setSaveKey } from '../../src/ui/save';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
  setSaveKey('kicdl-save-v1');
});

describe('v0.79.0 — 5 raridades, sem Incomum e sem "+"/"++"', () => {
  it('as raridades são Comum, Raro, Épico, Lendário e Mítico; o Comum é verde', () => {
    expect(RARITIES.map((r) => TIER_NAMES[r])).toEqual(['Comum', 'Raro', 'Épico', 'Lendário', 'Mítico']);
    expect(TIER_NAMES[2]).toBeUndefined();
    expect(STAR_COLORS[1].label).toBe('verde');
    expect(tierLabel(3, 2)).toBe('Raro'); // sem "+"
    expect(nextRarity(1)).toBe(3);
    expect(nextRarity(5)).toBe(6);
  });

  it('toda carta sobe até Lendário; só as 52 de antes chegam a Mítico; ninguém nasce Incomum', () => {
    for (const d of PLAYABLE) {
      expect(d.minStars).not.toBe(2);
      expect(d.maxStars).toBeGreaterThanOrEqual(5);
    }
    expect(PLAYABLE.filter((d) => d.maxStars === 6).length).toBe(52);
    expect(PLAYABLE.filter((d) => d.minStars === 1).length).toBe(35);
    expect(PLAYABLE.filter((d) => d.minStars === 3).length).toBe(33);
    // a divisão aprovada das 25 que nasciam Incomum
    for (const id of ['lyra', 'yuna', 'orun', 'thessa', 'zynna', 'kraz9', 'cryo6', 'isel', 'bufo', 'ghul', 'lethe']) expect(getChar(id).minStars).toBe(1);
    for (const id of ['aiko', 'gorath', 'mei', 'yume', 'tobi', 'akemi', 'rin', 'velka', 'vex4', 'bastion2', 'dorian', 'cador', 'lamenta', 'drakon']) expect(getChar(id).minStars).toBe(3);
  });

  it('a mesma carta melhora a cada raridade (ataque e vida nunca caem) e os números são os da tabela', () => {
    for (const d of PLAYABLE) {
      const rs = RARITIES.filter((r) => r >= d.minStars && r <= d.maxStars);
      for (const r of rs) expect(BALANCE_V2[d.id].stats[r]).toBeDefined();
      for (let i = 1; i < rs.length; i++) {
        const a = statsFor(d, rs[i - 1]), b = statsFor(d, rs[i]);
        expect(b.atk).toBeGreaterThanOrEqual(a.atk);
        expect(b.hp).toBeGreaterThanOrEqual(a.hp);
        expect(b.atk * 2 + b.hp).toBeGreaterThan(a.atk * 2 + a.hp);
      }
    }
    // exemplos aprovados
    expect(statsFor(getChar('riku'), 5)).toEqual({ atk: 6, hp: 6 });
    expect(statsFor(getChar('vex4'), 3)).toEqual({ atk: 5, hp: 3 });
    expect(statsFor(getChar('shin'), 3)).toEqual({ atk: 4, hp: 3 });
    expect(statsFor(getChar('vorax'), 5)).toEqual({ atk: 4, hp: 22 });
    expect(statsFor(getChar('drakon'), 4)).toEqual({ atk: 4, hp: 9 });
    expect(getChar('gorath').wait).toBe(2);
  });

  it('uma barra e um Despertar por raridade: 9.000 · 45.341 · 140.828 · 437.381 de XP e 30 · 45 · 60 · 75 Essências', () => {
    expect([1, 3, 4, 5].map((s) => stepXp(s))).toEqual([9000, 45341, 140828, 437381]);
    // do Raro para cima, a barra é a soma dos 3 degraus antigos
    for (const s of [3, 4, 5]) expect(Math.abs(stepXp(s) - (oldStepXp(s, 0) + oldStepXp(s, 1) + oldStepXp(s, 2)))).toBeLessThanOrEqual(2);
    const c = newOwned('riku');
    expect(ascendCost(c)).toBe(30);
    expect(nextTier(c)).toEqual({ stars: 3, plus: 0 });
    expect(ascend(c, 999).ok).toBe(false); // barra vazia
    feedXp(c, 9000);
    expect(ascend(c, 999)).toEqual({ ok: true, cost: 30 });
    expect(c).toMatchObject({ stars: 3, plus: 0, xp: 0 });
    const top = { charId: 'riku', stars: 5, plus: 0, xp: 0 };
    expect(isMaxTier(top)).toBe(true);
    expect(nextTier(top)).toBeNull();
    expect(feedXp(top, 500)).toEqual({ filled: false, wasted: 500 });
  });

  it('habilidades: a raridade vale o topo antigo (o Incomum some); Tambor, Chamado da Matilha e Preparo Estelar ficam 1 até o Lendário', () => {
    expect([1, 3, 4, 5, 6].map((s) => abilityPower('tambor', s))).toEqual([1, 1, 1, 1, 2]);
    expect([1, 3, 4, 5, 6].map((s) => abilityPower('chamadoMatilha', s))).toEqual([1, 1, 1, 1, 2]);
    expect([1, 3, 4, 5, 6].map((s) => abilityPower('prepEstelar', s))).toEqual([1, 1, 1, 1, 2]);
    expect([1, 3, 4, 5, 6].map((s) => abilityPower('critico', s))).toEqual([20, 25, 25, 30, 35]);
    expect([5, 6].map((s) => abilityPower('sedeEterna', s))).toEqual([2, 3]);
  });
});

describe('v0.79.0 — itens com 4 cores', () => {
  it('Comum verde, Raro azul, Épico roxo, Lendário laranja; o Despertar pede 12 itens', () => {
    expect(GEAR_RARITIES).toEqual([2, 3, 4, 5]);
    const count = (c: { charId: string; stars: number }) => gearNeeded(c).reduce((n, g) => n + g.n, 0);
    const byColor = (c: { charId: string; stars: number }) => gearNeeded(c).reduce<Record<number, number>>((o, g) => ((o[g.rarity] = (o[g.rarity] ?? 0) + g.n), o), {});
    expect(count({ charId: 'riku', stars: 1 })).toBe(12);
    expect(byColor({ charId: 'riku', stars: 1 })).toEqual({ 2: 12 }); // Comum → Raro: 12 verdes
    expect(byColor({ charId: 'riku', stars: 3 })).toEqual({ 3: 6, 4: 6 });
    expect(byColor({ charId: 'riku', stars: 4 })).toEqual({ 4: 6, 5: 6 });
    expect(byColor({ charId: 'kenji', stars: 5 })).toEqual({ 5: 12 });
    expect(gearNeeded({ charId: 'riku', stars: 5 })).toEqual([]); // topo
  });

  it('cinza vira verde 1 por 1 (mochila e "já vistos"); nenhuma fase dá cinza', () => {
    expect(normalizeGear({ 'elmo:1': 3, 'elmo:2': 2, 'arco:3': 1 })).toEqual({ 'elmo:2': 5, 'arco:3': 1 });
    expect(normalizeGearSeen(['elmo:1', 'elmo:2', 'arco:4'])).toEqual(['elmo:2', 'arco:4']);
    for (const diff of ['facil', 'normal', 'dificil'] as const) for (let s = 1; s <= 100; s++) expect(stageGearRarity(s, diff)[0]).toBeGreaterThanOrEqual(2);
  });
});

describe('v0.79.0 — banner, recompensa do rival, feitiços e tutorial', () => {
  it('banner Comum 56 · Raro 35 · Épico 8 · Lendário 0,8 · Mítico 0,2; no Comum, 1 em 5 é feitiço', () => {
    expect(BANNERS[0].odds).toEqual({ 1: 0.56, 3: 0.35, 4: 0.08, 5: 0.008, 6: 0.002 });
    const g = rarityGroups(1);
    expect(g.map((x) => x.share)).toEqual([0.8, 0.2]);
    expect(g[1].ids.length).toBe(SPELLS.length);
    expect(cardPoolFor(3).some((id) => id.startsWith('f-'))).toBe(false);
    expect(FIRST_PICK_ODDS).toEqual({ 1: 0.38, 3: 0.42, 4: 0.15, 5: 0.04, 6: 0.01 });
  });

  it('feitiços nascem Comum (com os números do antigo Incomum) e sobem até Épico: 4 cópias = Raro, 7 = Épico', () => {
    for (const s of SPELLS) expect([s.rarity, s.maxRarity]).toEqual([1, 4]);
    expect([1, 3, 4, 7].map(spellStars)).toEqual([1, 1, 3, 4]);
  });

  it('não existe mais Orbe Incomum', () => {
    expect(XP_ITEMS.map((o) => o.id)).toEqual(['orbe1', 'orbe3', 'orbe4', 'orbe5', 'orbe6']);
  });

  it('tutorial: o bastante para 1 personagem fazer o primeiro Despertar (9.000 de XP, 30 Essências, 12 verdes)', () => {
    const xp = Object.entries(TUTORIAL_REWARD.orbs).reduce((n, [id, k]) => n + XP_ITEMS.find((o) => o.id === id)!.xp * (k ?? 0), 0);
    expect(xp).toBe(9000);
    expect(TUTORIAL_REWARD.essencias).toBe(30);
    expect(Object.entries(tutorialGear()).reduce((n, [k, v]) => n + (k.endsWith(':2') ? v : 0), 0)).toBe(12);
  });
});

describe('v0.79.0 — conversão do que o jogador já tem', () => {
  it('Incomum vira Raro (também nas que agora nascem Comum); o XP vai para a barra; "+"/"++" devolvem Essências', () => {
    const a = migrateCard079({ charId: 'riku', stars: 2, plus: 0, xp: 100 });
    expect(a.card).toMatchObject({ stars: 3, plus: 0, xp: 100 });
    const b = migrateCard079({ charId: 'riku', stars: 2, plus: 2, xp: 0 });
    expect(b.card.stars).toBe(3);
    expect(b.card.xp).toBe(oldStepXp(2, 0) + oldStepXp(2, 1));
    expect(b.essences).toBe(8 + 10);
    const c = migrateCard079({ charId: 'riku', stars: 1, plus: 1, xp: 50 });
    expect(c.card).toMatchObject({ stars: 1, xp: oldStepXp(1, 0) + 50 });
    expect(c.essences).toBe(4);
    // na raridade máxima não há barra: o XP volta (Orbes)
    const d = migrateCard079({ charId: 'kenji', stars: 6, plus: 2, xp: 0 });
    expect(d.card).toMatchObject({ stars: 6, xp: 0 });
    expect(d.xpBack).toBe(oldStepXp(6, 0) + oldStepXp(6, 1));
  });

  it('loadSave: cartas, cópias guardadas, Orbes Incomum e itens cinza convertidos sem perder nada', () => {
    const old = defaultSave() as unknown as Record<string, unknown>;
    delete old.v79;
    old.cards = { riku: { charId: 'riku', stars: 2, plus: 1, xp: 10 }, sora: { charId: 'sora', stars: 1, plus: 0, xp: 0 } };
    old.dupes = { riku: { 2: 2 } };
    old.items = { orbe1: 1, orbe2: 4 };
    old.gear = { 'elmo:1': 2 };
    old.essencias = 0;
    store.set('kicdl-save-v1', JSON.stringify(old));
    const s = loadSave();
    expect(s.cards.riku).toMatchObject({ stars: 3, plus: 0, xp: oldStepXp(2, 0) + 10 });
    expect(s.dupes?.riku).toEqual({ 3: 2 });
    expect('orbe2' in s.items).toBe(false);
    const orbXp = Object.entries(s.items).reduce((n, [id, k]) => n + (XP_ITEMS.find((o) => o.id === id)?.xp ?? 0) * k, 0);
    expect(orbXp + (s.genXp ?? 0)).toBe(100 + 4 * 250);
    expect(s.essencias).toBe(8); // o "+" do Incomum
    expect(s.gear!['elmo:2']).toBeGreaterThanOrEqual(2);
    expect(s.v79).toBe(true);
  });
});
