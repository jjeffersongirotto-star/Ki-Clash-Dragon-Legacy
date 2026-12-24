import { describe, expect, it } from 'vitest';
import { BALANCE_V2 } from '../../src/core/balanceV2';
import { getChar } from '../../src/core/characters';

describe('v0.78.0 — ataques misturados e tanques revisados', () => {
  it('menos cartas com 1 de ataque a cada raridade, do Comum ao Lendário (fora os tanques, que podem ficar com 1)', () => {
    // v0.79.0: os tanques que nascem Comum agora chegam ao Épico com 1 de ataque (tanque com defesa pode ficar com 1,
    // regra da v0.78.0); a conta olha as outras funções
    const share = (r: number) => {
      const st = Object.entries(BALANCE_V2).flatMap(([id, b]) => (b.stats[r] && (b.cat ?? getChar(id).category) !== 'tanque' ? [b.stats[r]] : []));
      return st.filter(([a]) => a === 1).length / st.length;
    };
    const rs = [1, 3, 4, 5]; // v0.79.0: sem o Incomum
    for (let k = 1; k < rs.length; k++) expect(share(rs[k]), `raridade ${rs[k]}`).toBeLessThanOrEqual(share(rs[k - 1]));
  });
  it('tanques dentro dos tetos de vida (Comum 8, Incomum 10, Raro 12, Épico 16, Lendário 23)', () => {
    const cap: Record<number, number> = { 1: 8, 2: 10, 3: 12, 4: 16, 5: 23 };
    for (const [id, b] of Object.entries(BALANCE_V2)) {
      if ((b.cat ?? getChar(id).category) !== 'tanque') continue;
      for (const [r, [, hp]] of Object.entries(b.stats)) if (cap[+r]) expect(hp, `${id} ${r}`).toBeLessThanOrEqual(cap[+r]);
    }
  });
  it('a mesma carta nunca piora ao subir de raridade', () => {
    for (const [id, b] of Object.entries(BALANCE_V2)) {
      const rs = Object.keys(b.stats).map(Number).sort();
      for (let i = 1; i < rs.length; i++) {
        const [a0, h0] = b.stats[rs[i - 1]], [a1, h1] = b.stats[rs[i]];
        expect(2 * a1 + h1, `${id} ${rs[i]}`).toBeGreaterThanOrEqual(2 * a0 + h0);
      }
    }
  });
  it('Daichi com Espinhos; Vorax de volta como o "Cell" (mago de longe, 4/22 e 6/23)', () => {
    expect(BALANCE_V2.daichi.ab).toContain('espinhos');
    expect(BALANCE_V2.vorax.stats).toEqual({ 5: [4, 22], 6: [6, 23] });
    expect(BALANCE_V2.vorax.range).toBe(4);
    expect(BALANCE_V2.vorax.cat).toBeUndefined();
    expect(getChar('vorax').category).toBe('mago');
  });
});

describe('v0.78.0 — colocar carta no baralho põe só 1 cópia', () => {
  it('addToDeck com limite 1 coloca 1 cópia mesmo tendo mais', async () => {
    const { addToDeck, copiesIn } = await import('../../src/ui/save');
    const { defaultSave } = await import('../../src/ui/save');
    const s = defaultSave();
    s.cards.daichi = { charId: 'daichi', stars: 1 } as never;
    (s as never as { extra: Record<string, unknown[]> }).extra = { daichi: [{ stars: 1 }, { stars: 1 }] };
    expect(addToDeck(s, 'daichi', 1)).toBe(1);
    expect(copiesIn(s, 'daichi')).toBe(1);
  });
});
