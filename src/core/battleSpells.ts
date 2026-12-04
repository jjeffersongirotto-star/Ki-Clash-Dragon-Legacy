/**
 * v0.17.0 — Feitiços na batalha (lógica pura). v0.28.1: separado de battle.ts, que reexporta estas funções.
 */
import { BAD_EFFECTS, addEffect, applyDamage, computeDamage, Ctx, effectiveAtk, enemyOf, evades, isDeployCell, nameOf, pushBack, unitAt, waitOf, type DamageSource } from './battle';
import { getChar } from './characters';
import { castFromHand, returnFromNecropolis } from './deck';
import { SPELL_NUM, getSpell, isSpell, raceSpellVal, spellNum, type SpellNumKey } from './spells';
import type { BattleState, RecordedEvent, Side, Unit } from './types';

/**
 * Aliados em campo que podem conjurar o feitiço (categoria do feitiço; v0.75.0: feitiço de raça = qualquer carta da
 * raça). Quem é de uma raça favorita vem primeiro (o feitiço ganha o bônus); depois, o de maior ataque.
 */
export function spellCasters(state: BattleState, side: Side, spellId: string): Unit[] {
  const sp = getSpell(spellId);
  const fav = (u: Unit) => (sp.fav?.includes(getChar(u.charId).race) ? 1 : 0);
  return state.units
    .filter((u) => u.side === side && u.hp > 0 && !u.isMinion && (sp.race ? getChar(u.charId).race === sp.race : sp.categories.includes(getChar(u.charId).category)))
    .sort((a, b) => fav(b) - fav(a) || effectiveAtk(state, b) - effectiveAtk(state, a) || a.uid - b.uid);
}

/** Casas válidas para o feitiço (vazio se não houver conjurador). */
export function spellTargets(state: BattleState, side: Side, spellId: string): [number, number][] {
  const sp = getSpell(spellId);
  if (!spellCasters(state, side, spellId).length) return [];
  const foe = enemyOf(side);
  // v0.67.0: Ki Oculto — não pode ser alvo de feitiço de alvo único do inimigo
  if (sp.target === 'enemy') return state.units.filter((u) => u.side === foe && u.hp > 0 && !u.abilities.includes('kiOculto')).map((u) => [u.row, u.col]);
  if (sp.target === 'ally') {
    // v0.75.0: Reinicialização só em Androide; Frenesi só em Monstro
    const only = sp.id === 'f-reinicializacao' || sp.id === 'f-frenesi' ? sp.race : undefined;
    return state.units.filter((u) => u.side === side && u.hp > 0 && (!only || (!u.isMinion && getChar(u.charId).race === only))).map((u) => [u.row, u.col]);
  }
  const out: [number, number][] = [];
  if (sp.target === 'row') {
    for (let r = 0; r < state.rows; r++) for (let c = 0; c < state.cols; c++) out.push([r, c]);
    return out;
  }
  if (sp.id !== 'f-necropolis' || state.decks[side].defeated.length) {
    for (let r = 0; r < state.rows; r++) for (let c = 0; c < state.cols; c++) if (isDeployCell(state, side, r, c)) out.push([r, c]);
  }
  return out;
}

/** Lança o feitiço da mão na casa (row, col). */
export function castSpell(state: BattleState, side: Side, handIndex: number, row: number, col: number, ctx = new Ctx()): { ok: boolean; reason?: string; events: RecordedEvent[] } {
  if (state.winner) return { ok: false, reason: 'Batalha encerrada', events: [] };
  if (state.active !== side) return { ok: false, reason: 'Não é sua vez', events: [] };
  const card = state.decks[side].hand[handIndex];
  if (!card || !isSpell(card.charId)) return { ok: false, reason: 'Carta inválida', events: [] };
  const w = waitOf(card);
  if (w > 0) return { ok: false, reason: `Carta ainda não está pronta (falta${w > 1 ? 'm' : ''} ${w} rodada${w > 1 ? 's' : ''})`, events: [] };
  const sp = getSpell(card.charId);
  const caster = spellCasters(state, side, sp.id)[0];
  if (!caster) return { ok: false, reason: sp.race ? `Precisa de um aliado ${RACE_LABEL[sp.race]} em campo para conjurar` : `Precisa de um aliado ${sp.categories.map((c) => CAT_LABEL[c]).join(' ou ')} em campo para conjurar`, events: [] };
  if (!spellTargets(state, side, sp.id).some(([r, c]) => r === row && c === col)) return { ok: false, reason: 'Alvo inválido para este feitiço', events: [] };
  const foe = enemyOf(side);
  const target = unitAt(state, row, col);
  castFromHand(state.decks[side], handIndex);
  if (state.stats) {
    state.stats[side].cards++;
    state.stats[side].spells++;
  }
  // v0.75.0: números fixos pela raridade do feitiço (Incomum · Raro · Épico) e bônus da raça favorita de quem lança
  const r = Math.max(2, Math.min(4, card.stars ?? 2));
  const fav = !!sp.fav?.includes(getChar(caster.charId).race);
  const v = (k: SpellNumKey) => spellNum(k, r);
  ctx.emit(state, { type: 'cast', side, spellId: sp.id, caster: caster.uid, target: [row, col], text: `${sp.icon} ${nameOf(caster)} conjura ${sp.name}${sp.target === 'row' ? ` na fileira ${row + 1}` : target && sp.target !== 'none' ? ` em ${nameOf(target)}` : ''}!${fav ? ' (raça favorita: bônus)' : ''}` });
  // v0.30.0: Evasão — feitiço de 1 alvo contra um inimigo que desvia
  if (sp.target === 'enemy' && target && target.side === foe && evades(target)) {
    ctx.emit(state, { type: 'effect', uid: target.uid, kind: 'habilidade', text: `  💨 ${nameOf(target)} desvia do feitiço!` });
    return { ok: true, events: ctx.events };
  }
  const src: DamageSource = { side, unit: caster, spell: true };
  const hit = (u: Unit, raw: number, type: 'fisico' | 'magico', ignoreRes = false) => {
    const dmg = ignoreRes ? raw : computeDamage(raw, type, u);
    return applyDamage(state, ctx, u, dmg, type, src, raw > dmg ? ` (${raw - dmg} resistido)` : '');
  };
  const N = SPELL_NUM;
  const plus = fav ? 1 : 0;
  const rowFoes = () => state.units.filter((u) => u.side === foe && u.hp > 0 && u.row === row);
  const heal = (u: Unit, amount: number, why: string) => {
    const h = Math.min(amount, u.maxHp - u.hp);
    if (h <= 0) return;
    u.hp += h;
    ctx.emit(state, { type: 'heal', uid: u.uid, amount: h, text: `${why} ${nameOf(u)} recupera ${h} de vida.` });
  };
  switch (sp.id) {
    case 'f-investida':
      if (target && !hit(target, v('investida') + plus, 'fisico')) pushBack(state, ctx, target);
      break;
    case 'f-giratoria':
      for (const u of rowFoes()) if (!state.winner) hit(u, v('giratoria') + plus, 'fisico');
      break;
    case 'f-muralha':
      if (target) addEffect(state, ctx, target, 'escudo', v('muralhaHp') + (fav ? 2 : 0), N.muralhaTurns);
      break;
    case 'f-tremor':
      if (target && !hit(target, v('tremor') + plus, 'fisico') && state.units.includes(target)) {
        addEffect(state, ctx, target, 'atordoado', 1, 1);
        pushBack(state, ctx, target);
      }
      break;
    case 'f-chuva':
      for (const u of state.units.filter((x) => x.side === foe && x.hp > 0)) if (!state.winner && state.units.includes(u)) hit(u, v('chuva') + plus, 'fisico');
      break;
    case 'f-flecha-veneno':
      if (target && !hit(target, v('flechaHit'), 'fisico') && state.units.includes(target)) addEffect(state, ctx, target, 'veneno', v('flechaDot') + plus, N.flechaTurns);
      break;
    case 'f-bola-fogo':
      if (target && !hit(target, v('bolaHit'), 'magico') && state.units.includes(target)) addEffect(state, ctx, target, 'queimadura', v('bolaDot') + plus, N.bolaTurns, 99);
      break;
    case 'f-raio':
      if (target && !hit(target, v('raio'), 'magico') && state.units.includes(target)) addEffect(state, ctx, target, 'atordoado', 1, fav ? 2 : 1);
      break;
    case 'f-veneno':
      if (target) addEffect(state, ctx, target, 'veneno', v('veneno') + plus, N.venenoTurns);
      break;
    case 'f-sombras':
      if (target) hit(target, v('sombras') + plus, 'fisico', true);
      break;
    case 'f-cura':
      for (const u of state.units.filter((x) => x.side === side && x.hp > 0 && x.row === row && x.hp < x.maxHp)) heal(u, v('cura') + plus, '💖');
      break;
    case 'f-anjo':
      if (target) addEffect(state, ctx, target, 'anjo', fav ? 3 : 1, 99);
      break;
    case 'f-explosao-ki': {
      const k = v('kiAtk');
      for (const u of state.units.filter((x) => x.side === side && x.hp > 0)) {
        u.atkMod = (u.atkMod ?? 0) + k;
        if (!(fav && !u.isMinion && getChar(u.charId).race === 'monstro')) addEffect(state, ctx, u, 'queimadura', N.kiBurn, N.kiTurns);
      }
      ctx.emit(state, { type: 'aura', uid: caster.uid, text: `🔥 Explosão de Ki: todos os aliados ganham +${k} de ataque${fav ? ' (os Monstros não queimam)' : ' e começam a queimar'}!` });
      break;
    }
    case 'f-necropolis': {
      const back = returnFromNecropolis(state.decks[side]);
      if (back?.toHand && !fav) {
        const h = state.decks[side].hand[state.decks[side].hand.length - 1];
        if (h) h.wait = 2;
      }
      ctx.emit(state, {
        type: 'effect',
        uid: caster.uid,
        kind: 'necropolis',
        text: back ? `⚰️ ${nameOf(caster)} traz ${getChar(back.card.charId).name} de volta da Necropolis${back.toHand ? (fav ? ' para a mão (pronta)' : ' para a mão (espera 2)') : ' para o baralho'}.` : `⚰️ ${nameOf(caster)}: a Necropolis está vazia.`,
      });
      break;
    }
    // ---- v0.75.0: feitiços de raça ----
    case 'f-grito': {
      const k = raceSpellVal('grito', r);
      for (const u of state.units.filter((x) => x.side === side && x.hp > 0 && !x.isMinion && getChar(x.charId).race === 'humano')) addEffect(state, ctx, u, 'forca', k, 2);
      break;
    }
    case 'f-teleporte':
      if (target) {
        const d = target.side === 'player' ? 1 : -1;
        const free = (c: number) => c >= 0 && c < state.cols && !unitAt(state, target.row, c);
        let to: number | null = null;
        if (target.hp * 2 <= target.maxHp) {
          for (let i = 0; i < state.cols; i++) {
            const c = d > 0 ? i : state.cols - 1 - i;
            if (free(c)) { to = c; break; }
          }
        } else {
          const foe1 = state.units.filter((e) => e.side !== target.side && e.hp > 0 && e.row === target.row && (e.col - target.col) * d > 0).sort((a, b) => (a.col - b.col) * d)[0];
          if (foe1 && free(foe1.col - d)) to = foe1.col - d;
        }
        if (to != null && to !== target.col) {
          const from: [number, number] = [target.row, target.col];
          target.col = to;
          ctx.emit(state, { type: 'move', uid: target.uid, from, to: [target.row, to], jumped: true, through: [], text: `  🌀 ${nameOf(target)} se teleporta.` });
        }
        heal(target, raceSpellVal('teleporteCura', r), '🌀');
      }
      break;
    case 'f-reinicializacao':
      if (target) {
        target.effects = (target.effects ?? []).filter((e) => !BAD_EFFECTS.includes(e.kind));
        heal(target, raceSpellVal('reinicializacao', r), '🔄');
        ctx.emit(state, { type: 'effect', uid: target.uid, kind: 'habilidade', text: `  🔄 ${nameOf(target)} reinicia: efeitos ruins removidos.` });
      }
      break;
    case 'f-fluxo-mana': {
      const n = raceSpellVal('fluxo', r);
      const hand = state.decks[side].hand.filter((h) => waitOf(h) > 0).sort((a, b) => waitOf(b) - waitOf(a)).slice(0, n);
      for (const h of hand) h.wait = Math.max(0, waitOf(h) - 1);
      ctx.emit(state, { type: 'effect', uid: caster.uid, kind: 'habilidade', text: `  🌀 Fluxo de Mana: ${hand.length} carta${hand.length === 1 ? '' : 's'} da mão −1 de espera.` });
      break;
    }
    case 'f-frenesi':
      if (target) {
        addEffect(state, ctx, target, 'forca', raceSpellVal('frenesiAtk', r), 2);
        addEffect(state, ctx, target, 'frenesi', raceSpellVal('frenesiCura', r), 2);
      }
      break;
  }
  return { ok: true, events: ctx.events };
}

const CAT_LABEL: Record<string, string> = { tanque: 'Tanque', suporte: 'Suporte', dps: 'DPS', mago: 'Mago', arqueiro: 'Arqueiro', assassino: 'Assassino' };
const RACE_LABEL: Record<string, string> = { humano: 'Humano', extraterrestre: 'Extraterrestre', androide: 'Androide', mago: 'Mago Arcano', monstro: 'Monstro', necromante: 'Necromante' };
