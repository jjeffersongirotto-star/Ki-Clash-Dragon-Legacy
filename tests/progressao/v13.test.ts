/// <reference types="vite/client" />
import { heroHp } from '../../src/core/leaders';
import { ATK_MULT } from '../../src/core/progression';
import { beforeEach, describe, expect, it } from 'vitest';
import { ABILITY_WEIGHT, POWER_SCALE, abilityWeight, cardPower, deckPower } from '../../src/core/power';
import { LEADERS, LEADER_HP, LEADER_THRESHOLDS, canEvolve, evolveLeader, getLeader, leaderHp, nextRequirement, reachableLevel } from '../../src/core/leaders';
import { PLAYABLE, STARTER_IDS, getChar } from '../../src/core/characters';
import { STAGES, PLAYER_HERO_HP, enemyLeaderHp } from '../../src/core/campaign';
import { statsFor } from '../../src/core/progression';
import { defaultSave, loadSave, migrateV13 } from '../../src/ui/save';
// v0.28.1: as telas saíram do main.ts para src/app/ — o "código do app" é o main.ts mais essas telas
// v0.28.3: a tela de batalha foi dividida em battleView.ts + battleHand/Modals/Render/Effects.ts
const battleSrc = Object.values(import.meta.glob(['../../src/ui/battleView.ts', '../../src/ui/battle*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
const mainSrc = Object.values(import.meta.glob(['../../src/main.ts', '../../src/app/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');

const KEY = 'kicdl-save-v1';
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
});

describe('v0.13 — Poder das cartas', () => {
  it('fórmula: 10 × peso da habilidade × √(ataque × vida)', () => {
    const def = getChar('riku');
    const st = statsFor(def, 1, 0);
    expect(cardPower({ charId: 'riku', stars: 1 })).toBe(Math.round(POWER_SCALE * ABILITY_WEIGHT.riku * Math.sqrt((st.atk / ATK_MULT) * st.hp))); // v0.73.0: Poder na mesma escala com o ataque em dobro
    expect(cardPower({ charId: 'riku', stars: 1 })).toBe(24); // v0.76.0: Riku 3|2 (v0.75.0: 27) // v0.75.0: Riku 2|4 (v0.67.3: peso medido de novo (v0.67.0: 25) Riku 2/3 (v0.66.0: 36) (v0.62.0: 25): tabela do balanceamento v2.0 (v0.57.0: 29)
    expect(cardPower({ charId: 'toru', stars: 1 })).toBe(25); // v0.76.0: Toru 1|7 (v0.75.0: 23) // v0.75.0: Toru 1|6 (v0.73.0: 25) v0.73.0: tanque +1 de vida (v0.67.3: 23) (v0.67.0: 35) (v0.62.0: 24) (v0.57.0: 26)
  });
  it('todo personagem jogável tem peso de habilidade, com média ~1', () => {
    // v0.30.0: as cartas novas ainda não foram medidas no simulador e usam o peso neutro 1
    for (const d of PLAYABLE) expect(abilityWeight(d.id), d.id).toBeGreaterThan(0.4); // v0.67.3: pesos medidos para as 120 cartas
    for (const id of Object.keys(ABILITY_WEIGHT)) expect(PLAYABLE.some((d) => d.id === id)).toBe(true);
    const ws = PLAYABLE.map((d) => abilityWeight(d.id));
    expect(ws.reduce((a, b) => a + b, 0) / ws.length).toBeCloseTo(1, 1);
  });
  it('sobe a cada degrau ("+", "++" e raridade; v0.23.0, sem nível)', () => {
    for (const d of PLAYABLE) {
      let prev = 0;
      for (let st = d.minStars; st <= d.maxStars; st++)
        for (let p = 0; p <= 2; p++) {
          const pw = cardPower({ charId: d.id, stars: st, plus: p });
          // v0.62.0: dentro da raridade o Poder nunca cai; ao trocar de raridade compara com a base anterior
          // (a tabela v2.0 às vezes troca vida por ataque, ex.: Yume Raro 3|2 → Épico 4|2)
          expect(pw, `${d.id} ${st}/${p}`).toBeGreaterThanOrEqual(p === 0 ? cardPower({ charId: d.id, stars: Math.max(d.minStars, st - 1) }) : prev);
          prev = pw;
        }
      expect(cardPower({ charId: d.id, stars: d.minStars, plus: 2 })).toBeGreaterThan(cardPower({ charId: d.id, stars: d.minStars }));
    }
  });
  it('habilidade mais forte = mais Poder com os mesmos status', () => {
    // v0.67.3: Vorax (Prole + Necromancia) tem o maior peso medido; Sanguis o menor
    const top = Object.entries(ABILITY_WEIGHT).sort((a, b) => b[1] - a[1]);
    expect(top[0][0]).toBe('vorax');
    expect(top[top.length - 1][0]).toBe('sanguis');
  });
  it('Poder do baralho = soma das 10 cartas', () => {
    const team = STARTER_IDS.slice(0, 10).map((id) => ({ charId: id, stars: 1 }));
    expect(deckPower(team)).toBe(team.reduce((s, c) => s + cardPower(c), 0));
    expect(deckPower(team)).toBe(228); // v0.78.0: ataques e tanques revisados (v0.77.3: 226) // v0.77.3: Hana volta a 2/2 (v0.77.2: 224) // v0.76.0: ataque e vida variados (v0.75.0: 208) // v0.75.0: Balanceamento v3 (v0.73.0: 220); // v0.73.0: tanques +1 de vida; // v0.67.4: rodadas ajustadas (v0.67.3: 210); sem habilidade = mesmos números, 1 rodada a menos (v0.67.0: 247): revisão das 6 raças (v0.66.0: 222) Humanos revisados (v0.63.0: 199) (v0.62.0: 198) (v0.57.0: 246)
    // v0.25.0: o save novo começa só com o Riku (os 10 de Comum vinham no save novo até a v0.24)
    expect(defaultSave().deck).toEqual(['riku']);
  });
});

describe('v0.13 — Líder', () => {
  const bar = getLeader('barbaro');
  it('Líderes são uma lista preparada para o futuro; só o Bárbaro disponível', () => {
    expect(LEADERS.filter((l) => l.available).map((l) => l.id)).toEqual(['barbaro']);
    for (const l of LEADERS) {
      expect(l.hpByLevel.length).toBe(l.thresholds.length);
      expect(Array.isArray(l.abilities)).toBe(true);
      expect(l.category).toBeTruthy();
      expect(l.art).toBeTruthy();
    }
    expect(getLeader('nao-existe').id).toBe('barbaro');
  });
  it('vida por nível (v0.70.0: 30 níveis, 20 → 64); nível 1 = vida antiga', () => {
    expect(LEADER_HP.length).toBe(30);
    expect(LEADER_HP[0]).toBe(20);
    expect(LEADER_HP[29]).toBe(64);
    for (let i = 1; i < 30; i++) expect(LEADER_HP[i] - LEADER_HP[i - 1]).toBeGreaterThanOrEqual(1);
    expect(leaderHp(bar, 1)).toBe(PLAYER_HERO_HP);
    expect(PLAYER_HERO_HP).toBe(20); // v0.75.0: sem o × 1,5 (ataques na escala nova)
    expect(leaderHp(bar, 99)).toBe(64);
    expect(leaderHp(bar, 0)).toBe(20);
  });
  it('requisitos crescentes de Poder', () => {
    expect(LEADER_THRESHOLDS[0]).toBe(0);
    for (let i = 1; i < LEADER_THRESHOLDS.length; i++) expect(LEADER_THRESHOLDS[i]).toBeGreaterThan(LEADER_THRESHOLDS[i - 1]);
    expect(nextRequirement(bar, 1)).toBe(LEADER_THRESHOLDS[1]);
    expect(nextRequirement(bar, 30)).toBeNull();
    expect(LEADER_THRESHOLDS[29]).toBe(6075); // v0.71.0: nível 30 = baralho máximo contando as cópias (v0.70.0: 4785)
  });
  it('trava pelo Poder: só evolui com Poder ≥ requisito, 1 nível por vez', () => {
    const t = LEADER_THRESHOLDS[1];
    expect(canEvolve(bar, 1, t - 1)).toBe(false);
    expect(evolveLeader(bar, 1, t - 1)).toEqual({ ok: false, level: 1 });
    expect(canEvolve(bar, 1, t)).toBe(true);
    expect(evolveLeader(bar, 1, 5000)).toEqual({ ok: true, level: 2 });
    expect(evolveLeader(bar, 30, 1e9)).toEqual({ ok: false, level: 30 });
    // v0.70.0: um toque sobe todos os níveis que o Poder alcança
    expect(reachableLevel(bar, 1, LEADER_THRESHOLDS[5])).toBe(6);
    expect(reachableLevel(bar, 8, 0)).toBe(8);
  });
  it('nunca perde nível quando o Poder cai depois', () => {
    let lv = 1;
    for (const p of LEADER_THRESHOLDS.slice(1, 4)) lv = evolveLeader(bar, lv, p).level;
    expect(lv).toBe(4);
    // trocou cartas: Poder bem abaixo do requisito do nível atual
    const r = evolveLeader(bar, lv, 50);
    expect(r.ok).toBe(false);
    expect(r.level).toBe(4);
    expect(leaderHp(bar, r.level)).toBe(heroHp(LEADER_HP[3]));
    // o save guarda o nível e a vida da batalha vem dele, não do Poder
    const s = defaultSave();
    s.leaders = { barbaro: { level: 4 } };
    s.deck = s.deck.slice(0, 10);
    localStorage.setItem(KEY, JSON.stringify(s));
    expect(loadSave().leaders!.barbaro.level).toBe(4);
  });
});

describe('v0.13 — migração do save', () => {
  it('save novo: Bárbaro nível 1 e ativo', () => {
    const s = defaultSave();
    expect(s.leaders).toEqual({ barbaro: { level: 1 } });
    expect(s.activeLeader).toBe('barbaro');
    expect(s.v13).toBe(true);
  });
  it('save antigo (v0.12, sem Líder) ganha o Líder no nível 1, sem mexer nas cartas', () => {
    const old = defaultSave() as unknown as Record<string, unknown>;
    delete old.leaders;
    delete old.activeLeader;
    delete old.v13;
    (old.cards as Record<string, { level: number }>).riku.level = 9;
    localStorage.setItem(KEY, JSON.stringify(old));
    const s = loadSave();
    expect(s.leaders).toEqual({ barbaro: { level: 1 } });
    expect(s.activeLeader).toBe('barbaro');
    expect(s.v13).toBe(true);
    expect(s.cards.riku.stars).toBe(1); // v0.23.0: o nível vira barra de XP (migrateV23)
  });
  it('dados de Líder inválidos são corrigidos', () => {
    const s = defaultSave();
    (s as unknown as { leaders: unknown }).leaders = { barbaro: { level: 'x' } };
    s.activeLeader = 'fantasma';
    migrateV13(s);
    expect(s.leaders).toEqual({ barbaro: { level: 1 } });
    expect(s.activeLeader).toBe('barbaro');
    s.leaders = { barbaro: { level: 999 } };
    migrateV13(s);
    expect(s.leaders.barbaro.level).toBe(30);
  });
});

describe('v0.13 — campanha e batalha', () => {
  // v0.28.0: tabela reequilibrada no simulador (até a v0.27.0: 12 + 7·i)
  it('Líder inimigo: vida por fase da tabela da v0.33.0', () => {
    expect(STAGES.map((s) => s.enemyHeroHp)).toEqual([8, 8, 8, 9, 10, 11, 11, 11, 12, 12].map(heroHp)); // v0.73.1 (12, 12, 13 … 15) · v0.73.0: × 1,5 // v0.71.0: começo mais leve (v0.62.0: 14, 14, 16 … 30) // v0.62.0 (v0.37.0: 14, 14, 18, 34, 36, 40, 36, 41, 39, 56)
    for (let i = 0; i < 10; i++) expect(heroHp(enemyLeaderHp(i))).toBe(STAGES[i].enemyHeroHp);
  });
  it('a batalha usa a vida do nível do Líder', () => {
    expect(battleSrc).toContain('playerHeroHp: cb.playerHeroHp ?? PLAYER_HERO_HP');
    expect(mainSrc).toContain('playerHeroHp: leaderHp(activeLeader(), leaderLevel())');
  });
  it('Coleção mostra Poder do baralho, painel do Líder e modal do jogo (sem diálogo nativo)', () => {
    expect(mainSrc).toContain('leaderPanelHTML()');
    expect(mainSrc).toContain('deck-power');
    expect(mainSrc).toContain('evolveDialog');
    expect(mainSrc).not.toMatch(/\b(window\.)?(alert|confirm|prompt)\(/);
  });
});

describe('v0.13.1 — herói principal se chama Comandante', () => {
  const files = import.meta.glob(['../../src/**/*.ts', '../../src/ui/style.css'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  it('nenhum texto do jogo usa "Líder" ou "herói" (v0.59.0: exceto a tela Heróis, o álbum)', () => {
    expect(Object.keys(files).length).toBeGreaterThan(10);
    for (const [f, src] of Object.entries(files)) expect(src.replace(/Heróis/g, ''), f).not.toMatch(/L[íi]der|LÍDER|[Hh]er[óo]i(s)?\b|HERÓI/);
  });
  it('painel, janela de evoluir e batalha falam em Comandante', () => {
    expect(mainSrc).toContain('👑 Comandante ${esc(def.name)}');
    expect(mainSrc).toContain('Evoluir o Comandante');
    expect(battleSrc).toContain('Comandante: ');
    expect(getLeader('barbaro').title).toBe('Comandante Aliado');
  });
  it('o save continua com as mesmas chaves (leaders/activeLeader)', () => {
    const s = defaultSave();
    expect(Object.keys(s)).toEqual(expect.arrayContaining(['leaders', 'activeLeader', 'v13']));
  });
});
