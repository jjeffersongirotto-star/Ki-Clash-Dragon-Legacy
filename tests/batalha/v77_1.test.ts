import { describe, expect, it } from 'vitest';
import { createBattle, Ctx, endPlayerTurn } from '../../src/core/battle';
import { aiDeploy, wouldQueue } from '../../src/core/ai';
import { getStage } from '../../src/core/campaign';
import type { BattleEvent, BattleState } from '../../src/core/types';

/** Ctx que, a cada invocação do inimigo, confere se a carta caiu numa fila de corpo a corpo. */
class Watch extends Ctx {
  queued = 0;
  deploys = 0;
  emit(state: BattleState, ev: BattleEvent) {
    if (ev.type === 'deploy') {
      const u = state.units.find((x) => x.uid === ev.uid)!;
      if (u.side === 'enemy') {
        this.deploys++;
        // confere sem contar a própria unidade
        const others = { ...state, units: state.units.filter((x) => x !== u) };
        if (wouldQueue(others, 'enemy', u.charId, u.row, u.col)) this.queued++;
      }
    }
    super.emit(state, ev);
  }
}

describe('v0.77.1 — o adversário não enfileira corpo a corpo', () => {
  it('corpo a corpo não entra atrás de outro corpo a corpo do mesmo lado; distância conta', () => {
    const st = getStage(1);
    const s = createBattle({ playerDeck: st.enemyDeck, enemyDeck: st.enemyDeck, playerHeroHp: 60, enemyHeroHp: 60, seed: 1 });
    const melee = st.enemyDeck.find((c) => !wouldQueue(s, 'enemy', c.charId, 0, s.cols - 1))!;
    s.units.push({ uid: 999, side: 'enemy', row: 0, col: s.cols - 3, charId: melee.charId, hp: 5, maxHp: 5, atk: 1, range: 1, move: 2, abilities: [], stars: 1 } as never);
    // fileira 0 tem um corpo a corpo na frente da zona → bloqueada; fileira 1 livre
    const id = st.enemyDeck.map((c) => c.charId).find((cid) => wouldQueue(s, 'enemy', cid, 0, s.cols - 1));
    expect(id).toBeDefined();
    if (id) {
      expect(wouldQueue(s, 'enemy', id, 1, s.cols - 1)).toBe(false);
      // longe à frente (mais de 3 casas) já não bloqueia
      s.units[s.units.length - 1].col = 1;
      expect(wouldQueue(s, 'enemy', id, 0, s.cols - 1)).toBe(false);
      // Comandante em perigo: defende como der
      s.units[s.units.length - 1].col = s.cols - 3;
      s.heroes.enemy.hp = 10;
      expect(wouldQueue(s, 'enemy', id, 0, s.cols - 1)).toBe(false);
    }
  });

  it('nas primeiras fases (IA simples e esperta) nenhuma invocação cai na fila', () => {
    let deploys = 0;
    for (const stageId of [1, 2, 3, 5, 8, 12, 15]) {
      const st = getStage(stageId);
      for (const level of [0, 1, 2]) {
        const s = createBattle({ playerDeck: st.enemyDeck, enemyDeck: st.enemyDeck, playerHeroHp: 40, enemyHeroHp: 40, seed: 7 + stageId, aiLevel: level });
        const ctx = new Watch();
        for (let t = 0; t < 8 && !s.winner; t++) endPlayerTurn(s, (state, _c, side) => aiDeploy(state, ctx, side));
        expect(ctx.queued).toBe(0);
        deploys += ctx.deploys;
      }
    }
    expect(deploys).toBeGreaterThan(20);
  });
});

describe('v0.77.1 — mágica lançada é gasta', () => {
  it('cada cópia lançada sai do rodízio e não volta para o monte', async () => {
    const { createDeck, drawOpening, drawStep, castFromHand, alive, inRotation } = await import('../../src/core/deck');
    const rng = { seed: 3 };
    const d = createDeck([{ charId: 'riku', stars: 3, copies: 3 } as never, { charId: 'f-investida', stars: 2, copies: 2 } as never], rng);
    const spell = d.slots.find((s) => s.card.charId === 'f-investida')!;
    drawOpening(d, rng);
    let cast = 0;
    for (let k = 0; k < 40 && cast < 4; k++) {
      const i = d.hand.findIndex((h) => h.charId === 'f-investida');
      if (i >= 0) {
        castFromHand(d, i);
        cast++;
      }
      drawStep(d, rng);
    }
    expect(cast).toBe(2);
    expect(alive(spell)).toBe(0);
    expect(inRotation(d).some((s) => s.card.charId === 'f-investida')).toBe(false);
    expect(d.defeated.some((c) => c.charId === 'f-investida')).toBe(false); // não vai para a Necropolis
  });
});
