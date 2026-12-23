import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { CHAR_BY_ID } from "../../src/core/characters";
import { waitFor } from "../../src/core/battle";
import {
  applyEdits,
  exportJSON,
  TEMP_CARD_BALANCE_EDITOR,
} from "../../src/app/tempCardBalanceEditor";

const mem: Record<string, string> = {};
beforeEach(() => {
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem[k] ?? null,
    setItem: (k: string, v: string) => (mem[k] = v),
    removeItem: (k: string) => delete mem[k],
  };
});

describe("v0.56.0 editor temporário de balanceamento", () => {
  it("ligado nesta versão (fácil de desligar)", () =>
    expect(TEMP_CARD_BALANCE_EDITOR).toBe(true));
  it("aplica ATQ/Vida/espera e volta ao original ao restaurar", () => {
    const id = Object.keys(CHAR_BY_ID)[0];
    const atk = CHAR_BY_ID[id].atk;
    const w = waitFor(id);
    applyEdits({
      [id]: { atk: 99, hp: 77, wait: 9, abilities: ["nova coisa"] },
    });
    expect(CHAR_BY_ID[id].atk).toBe(99);
    expect(CHAR_BY_ID[id].hp).toBe(77);
    expect(waitFor(id)).toBe(9);
    expect(CHAR_BY_ID[id].abilities).toEqual([]);
    expect(JSON.parse(exportJSON({ [id]: { atk: 99 } }))[id].atk).toBe(99);
    applyEdits({});
    expect(CHAR_BY_ID[id].atk).toBe(atk);
    expect(waitFor(id)).toBe(w);
  });
});

describe("v0.56.0 login, dica e gotas", () => {
  it("jogo abre na tela de login e Sair volta para ela", () => {
    expect(readFileSync("src/main.ts", "utf8")).toContain("loginScreen();");
    expect(readFileSync("src/app/profile.ts", "utf8")).toContain(
      "exitToLogin()",
    );
    const l = readFileSync("src/app/login.ts", "utf8");
    expect(l).toContain('id="lgEye"');
    expect(l).toContain('id="lgSave"');
  });
  it("dica com faixa nunca cai sobre a mão", () => {
    const s = readFileSync("src/ui/spotlight.ts", "utf8");
    expect(s).toContain("const useStrip = !!opts.strip;");
    expect(readFileSync("src/app/tutorial.ts", "utf8")).toContain(
      "root.querySelector('.board-wrap')",
    );
  });
  it("gota sem ::before (igual na carta assada e na viva)", () => {
    expect(readFileSync("src/ui/style.css", "utf8")).not.toContain(
      ".ck-cost::before",
    );
  });
});

describe("v0.58.0 editor: abas por raridade", () => {
  it("ATQ/Vida por raridade valem no jogo e o export traz raridades, nível e descrição", async () => {
    const { statsFor } = await import("../../src/core/progression");
    const id = Object.keys(CHAR_BY_ID).find(
      (k) =>
        CHAR_BY_ID[k].abilities.length &&
        CHAR_BY_ID[k].maxStars > CHAR_BY_ID[k].minStars,
    )!;
    const d = CHAR_BY_ID[id];
    const lo = d.minStars;
    const hi = lo === 1 ? 3 : lo + 1; // v0.79.0: a raridade seguinte (sem o Incomum)
    const ab = d.abilities[0];
    const rar = {
      [lo]: { atk: 11, hp: 22, lv: [3], ds: ["texto novo"] },
      [hi]: { atk: 13, hp: 25, lv: [4], ds: ["texto novo"] },
    };
    applyEdits({
      [id]: { minStars: lo, maxStars: hi, wait: 2, abilities: [ab], rar },
    });
    expect(statsFor(d, lo, 0)).toEqual({ atk: 11, hp: 22 }); // v0.75.0: fim do ataque em dobro
    expect(statsFor(d, hi, 0)).toEqual({ atk: 13, hp: 25 });
    expect(waitFor(id)).toBe(2);
    const j = JSON.parse(
      exportJSON({
        [id]: { minStars: lo, maxStars: hi, wait: 2, abilities: [ab], rar },
      }),
    );
    const h = j[id].raridades[String(hi)].habilidades[0];
    expect(h).toMatchObject({
      id: ab,
      nivel: 4,
      descricao: "texto novo",
      descricaoAlterada: true,
    });
    expect(j._comoAplicar).toContain("escopo");
    applyEdits({});
    expect(statsFor(d, lo, 0).atk).not.toBe(11);
  });
  it("conflito: mesma habilidade com textos diferentes em cartas editadas", () => {
    const ids = Object.keys(CHAR_BY_ID).filter(
      (k) => CHAR_BY_ID[k].abilities.length,
    );
    const first = ids.find((k) =>
      ids.some(
        (o) =>
          o !== k &&
          CHAR_BY_ID[o].abilities.includes(CHAR_BY_ID[k].abilities[0]),
      ),
    )!;
    ids.splice(ids.indexOf(first), 1);
    ids.unshift(first);
    const ab = CHAR_BY_ID[first].abilities[0];
    const other = ids.find(
      (k) => k !== first && CHAR_BY_ID[k].abilities.includes(ab),
    )!;
    const mk = (t: string, st: number) => ({
      abilities: [ab],
      rar: { [st]: { atk: 1, hp: 1, lv: [0], ds: [t] } },
    });
    const j = JSON.parse(
      exportJSON({
        [ids[0]]: mk("A", CHAR_BY_ID[ids[0]].minStars),
        [other]: mk("B", CHAR_BY_ID[other].minStars),
      }),
    );
    expect(j._conflitos[ab]).toEqual([
      CHAR_BY_ID[ids[0]].name,
      CHAR_BY_ID[other].name,
    ]);
  });
  it("espera só editável na raridade inicial (travada nas outras)", () => {
    const s = readFileSync("src/app/tempCardBalanceEditor.ts", "utf8");
    expect(s).toContain('disabled title="Só na raridade inicial"');
    expect(s).not.toContain("data-tab="); // v0.59.5: sem abas
    expect(s).toContain("tbe-rar-name");
    expect(readFileSync("src/app/heroes.ts", "utf8")).toContain('data-stars="${st}"');
  });
});

describe('v0.58.1 escopo da habilidade escolhido ao salvar', () => {
  it('changedAbilities / abilityConflicts / propagateAbility', async () => {
    const m = await import('../../src/app/tempCardBalanceEditor');
    const ids = Object.keys(CHAR_BY_ID);
    const a = ids.map((k) => CHAR_BY_ID[k].abilities[0]).find((x) => x && ids.filter((k) => CHAR_BY_ID[k].abilities.includes(x)).length >= 3)!;
    const [c1, c2, c3] = ids.filter((k) => CHAR_BY_ID[k].abilities.includes(a));
    const mk = (id: string, t: string) => {
      const d = CHAR_BY_ID[id];
      const abil = [...d.abilities] as string[];
      const rar: Record<string, any> = {};
      for (let st = d.minStars; st <= d.maxStars; st++) {
        const r = m.defaultRar(d, st, abil);
        if (t) r.ds[abil.indexOf(a)] = t;
        rar[st] = r;
      }
      return { abilities: abil, rar };
    };
    expect(m.changedAbilities(mk(c1, ''))).toEqual([]);
    expect(m.changedAbilities(mk(c1, 'X'))).toEqual([a]);
    const edits: Record<string, any> = { [c2]: mk(c2, 'Y') };
    const e1 = mk(c1, 'X');
    expect(m.abilityConflicts(edits, c1, a, e1)).toEqual([c2]);
    edits[c1] = e1;
    m.propagateAbility(edits, c1, a, 'uneditedOnly');
    const at = (id: string) => { const e = edits[id]; const st = Object.keys(e.rar)[0]; return e.rar[st].ds[e.abilities.indexOf(a)]; };
    expect(at(c2)).toBe('Y');
    expect(at(c3)).toBe('X');
    expect(edits[c3].escopo[a]).toBe('uneditedOnly');
    m.propagateAbility(edits, c1, a, 'all');
    expect(at(c2)).toBe('X');
    const before = JSON.stringify(edits);
    m.propagateAbility(edits, c1, a, 'this');
    expect(JSON.stringify(edits)).toBe(before);
  });
  it('pergunta na edição com Voltar', () => {
    const s = readFileSync('src/app/tempCardBalanceEditor.ts', 'utf8');
    for (const t of ['Todos os personagens', 'Apenas este personagem', 'Só nas cartas ainda não editadas', 'Para todos', '"Voltar"']) expect(s).toContain(t);
  });
});

describe('v0.58.2 seletor de habilidades', () => {
  it('toda habilidade tem grupo e frase curta sem números; picker em 3 seções', async () => {
    const { ABILITIES } = await import('../../src/core/abilities');
    const { ABILITY_INFO } = await import('../../src/app/tempAbilityInfo');
    const { pickerHtml } = await import('../../src/app/tempCardBalanceEditor');
    for (const id of Object.keys(ABILITIES)) {
      const i = (ABILITY_INFO as any)[id];
      expect(i, id).toBeTruthy();
      expect(['perto', 'longe', 'hibrido']).toContain(i.g);
      expect(i.b).not.toMatch(/\d/);
    }
    expect(ABILITY_INFO.vampirismo.g).toBe('hibrido');
    const h = pickerHtml('vampirismo');
    for (const t of ['Ataque de perto', 'Ataque de longe', 'Híbrido', 'Básica', 'Normal', 'Épica']) expect(h).toContain(t);
    expect((h.match(/data-pick=/g) ?? []).length).toBe(Object.keys(ABILITIES).length - 1); // + "nova", − Longo Alcance (v0.64.6), − Golpe Reverso (v0.64.7)
  });
});

describe("v0.67.9 — espera original no arquivo", () => {
  it("é a espera real da carta (Kaori 3, não 7)", () => {
    expect(JSON.parse(exportJSON({ kaori: { atk: 2 } })).kaori.original.wait).toBe(waitFor("kaori"));
    expect(waitFor("kaori")).toBe(3);
  });
});
