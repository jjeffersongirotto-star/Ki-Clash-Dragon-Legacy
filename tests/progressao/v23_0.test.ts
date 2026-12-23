import { beforeEach, describe, expect, it } from 'vitest';
import { PLAYABLE, getChar } from '../../src/core/characters';
import { ladderStep, DIFFICULTIES, stageFor } from '../../src/core/adventure';
import { ENEMY_STEPS, STAGES } from '../../src/core/campaign';
import { MAX_STEP, isMaxTier, migrateOldCard, stepXp } from '../../src/core/progression';
import { isSpell } from '../../src/core/spells';
import { adminSave } from '../../src/ui/accounts';
import { defaultSave, loadSave, setSaveKey, writeSave } from '../../src/ui/save';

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

describe('v0.23.0 — inimigos por degrau', () => {
  it('toda carta inimiga tem raridade e degrau válidos (dentro da faixa do personagem), nas 3 dificuldades', () => {
    expect(ENEMY_STEPS).toHaveLength(STAGES.length);
    for (const st of STAGES)
      for (const diff of DIFFICULTIES)
        for (const c of stageFor(st.id, diff).enemyDeck) {
          if (isSpell(c.charId)) continue;
          const d = getChar(c.charId);
          expect(c.stars).toBeGreaterThanOrEqual(d.minStars);
          expect(c.stars).toBeLessThanOrEqual(d.maxStars);
          expect([0, 1, 2]).toContain(c.plus);
          expect('level' in c).toBe(false);
        }
  });
  it('v0.67.4: escada calibrada — tabela LADDER_STEPS, sobe com o nível, até Mítico no fim do Difícil', () => {
    for (const d of ['normal', 'dificil'] as const) for (let k = 2; k <= 100; k++) expect(ladderStep(d, k)).toBeGreaterThanOrEqual(ladderStep(d, k - 1));
    expect(ladderStep('dificil', 100)).toBeGreaterThan(ladderStep('normal', 100));
    const top = (diff: (typeof DIFFICULTIES)[number], id: number) => Math.max(...stageFor(id, diff).enemyDeck.filter((c) => !isSpell(c.charId)).map((c) => c.stars));
    expect(top('dificil', 100)).toBe(6);
  });
});

describe('v0.23.0 — conversão dos saves', () => {
  it('mesma raridade e degrau; barra cheia na proporção do progresso antigo', () => {
    // Comum base no nível máximo (10) = barra cheia; nível 1 sem XP = barra vazia
    expect(migrateOldCard({ charId: 'riku', level: 10, xp: 0, stars: 1 })).toMatchObject({ stars: 1, plus: 0, xp: stepXp(1, 0) });
    expect(migrateOldCard({ charId: 'riku', level: 1, xp: 0, stars: 1 })).toMatchObject({ stars: 1, plus: 0, xp: 0 });
    // Raro+ antigo: v0.79.0 fica Raro (sem "+"), com XP na barra
    const mid = migrateOldCard({ charId: 'lyra', level: 32, xp: 0, stars: 3, plus: true });
    expect(mid).toMatchObject({ stars: 3, plus: 0 }); // v0.79.0: sem "+"
    expect(mid.xp).toBeGreaterThan(0);
    // quanto mais nível, mais cheia a barra
    const a = migrateOldCard({ charId: 'riku', level: 4, xp: 0, stars: 1 }).xp;
    const b = migrateOldCard({ charId: 'riku', level: 7, xp: 0, stars: 1 }).xp;
    expect(b).toBeGreaterThan(a);
  });

  it('loadSave converte um save antigo sem perder nenhum personagem', () => {
    const old = defaultSave() as unknown as Record<string, unknown>;
    delete old.v23;
    const cards: Record<string, unknown> = {};
    for (const d of PLAYABLE) cards[d.id] = { charId: d.id, level: d.minStars * 10, xp: 0, stars: d.minStars, plus: d.id === 'riku' };
    old.cards = cards;
    store.set('kicdl-save-v1', JSON.stringify(old));
    const s = loadSave();
    expect(Object.keys(s.cards).sort()).toEqual(PLAYABLE.map((d) => d.id).sort());
    for (const c of Object.values(s.cards)) {
      expect('level' in c).toBe(false);
      expect(typeof c.plus).toBe('number');
    }
    expect(s.cards.riku).toMatchObject({ stars: 1, plus: 0 }); // v0.79.0: o "+" antigo vira XP na barra
    expect(s.cards.nara).toMatchObject({ stars: 1, plus: 0 });
    expect(s.v23).toBe(true);
    // carregar de novo não muda nada (a conversão é feita uma vez)
    writeSave(s);
    expect(loadSave().cards).toEqual(s.cards);
  });

  it('conta ADM: todos os personagens no topo (raridade máxima "++")', () => {
    const d = adminSave();
    for (const def of PLAYABLE) expect(d.cards[def.id]).toMatchObject({ stars: def.maxStars, plus: MAX_STEP });
    expect(Object.values(d.cards).every(isMaxTier)).toBe(true);
  });
});
