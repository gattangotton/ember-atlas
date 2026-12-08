import {simulateLoadout} from './loadout-model.js?v=20261209';
import {formationBonus, heroCombat} from './territory-model.js?v=20261209';
import {TERRITORY_COMBAT} from './territory-combat-data.js?v=20261209';
import {memoryTypeKey, normalizeMemorySelection} from './memory-selection.js';
import {equipmentCopies} from './equipment-inventory.js';
import {PVP_TROOPS} from './pvp-effects.js';

const round = n => Math.round(n * 1e6) / 1e6;
const baseOff = {mode: 'none'};

export function pvpContext(leader, settings) {
 const troop = settings.troop === 'auto' ? leader?.troop : settings.troop;
 return {
  mode: 'attack', battle: 'pvp', element: leader?.element || '',
  troop: PVP_TROOPS.includes(troop) ? troop : '歩兵',
  enemyTroop: settings.enemyTroop, enemyElement: settings.enemyElement,
  attackType: settings.attackType, chargeEffects: settings.chargeEffects,
 };
}

function matchup(leader, context, data) {
 const efficiency = heroCombat(leader, data)?.efficiency?.[context.troop];
 const normal = ['normal', 'counter'].includes(context.attackType);
 const elementAffinity = normal ? data.affinities.find(a => a.from === leader.element && a.to === context.enemyElement)?.troop ?? 1 : 1;
 const troopAffinity = normal ? data.troopAffinities?.[context.troop]?.[context.enemyTroop] ?? 1 : 1;
 return {efficiency: efficiency ?? 1, efficiencyKnown: efficiency != null, elementAffinity, troopAffinity};
}

function damageBonus(value, charge = null) {
 return round(Math.min(200, value + (charge?.groups.outgoing ?? 0) + (charge?.groups.enemyIncoming ?? 0)));
}

function offense(total, damage) {
 return Math.max(0, 1 + total / 100) * Math.max(0, 1 + damage / 100);
}

function score(total, damage, bonus, factors) {
 return round(100 * offense(total, damage) * (1 + bonus / 100) * factors.efficiency * factors.elementAffinity * factors.troopAffinity);
}

export function evaluatePvp(args, data = TERRITORY_COMBAT) {
 const leader = args.heroes[0]?.record;
 const result = simulateLoadout({...args, heroes: args.heroes.filter(h => h?.record && !h.support)});
 const bonus = formationBonus(args.heroes, args.state, data);
 const damage = damageBonus(result.damageBonus, result.charge);
 const factors = leader ? matchup(leader, args.context, data) : null;
 return {
  result, bonus, factors, damage, score: factors ? score(result.total, damage, bonus.total, factors) : null,
  unknown: result.unknown + bonus.unknown + Number(factors?.efficiencyKnown === false),
 };
}

export function rankPvpSeconds(candidates, args, order, data = TERRITORY_COMBAT) {
 const [leader,, ...supports] = args.heroes;
 if (!leader?.record) return [];
 const {context, state} = args;
 const fixed = simulateLoadout({...args, context: {...context, chargeEffects: 'off'}, heroes: []});
 const factors = matchup(leader.record, context, data);
 const used = new Set([leader, ...supports].map(h => h?.record?.id));
 return candidates.filter(h => !used.has(h.record.id)).map(h => {
  const heroes = [leader, h];
  const buffs = simulateLoadout({context, state, heroes, base: baseOff});
  const bonus = formationBonus([...heroes, ...supports], state, data);
  const damage = damageBonus(fixed.damageBonus + buffs.damageBonus, buffs.charge);
  return {
   ...h, bonus: bonus.rows[0], score: score(fixed.total + buffs.total, damage, bonus.total, factors),
   unknown: buffs.unknown + bonus.unknown,
  };
 }).sort((a,b) => (order === 'bonus' ? b.bonus.total - a.bonus.total : b.score - a.score)
   || (order === 'bonus' ? b.score - a.score : b.bonus.total - a.bonus.total)
   || a.unknown - b.unknown || a.record.name.localeCompare(b.record.name, 'ja'));
}

export function pvpItemChoices(records, memories, state, {gearSource, memorySource, grade}) {
 return {
  gear: records.filter(r => r.kind === 'equipment').flatMap(record => gearSource === 'catalog'
   ? [{key: record.id, record, grade, label: record.name}]
   : equipmentCopies(state.progress?.[record.id]).map((c, i) => ({
    key: record.id+':'+c.id, record, grade: c.grade, owned: true, subAbilities: c.subAbilities,
    label: record.name+' · '+(i+1)+'個目',
   }))),
  memories: memories.flatMap(record => memorySource === 'catalog'
   ? [{key: record.id, record, label: record.name}]
   : (state.memoryInventory?.[record.id] || []).map((copy, i) => ({
    key: record.id+':'+copy.id, record, copy, label: record.name+' · '+(copy.label || (i+1)+'個目'),
   }))),
 };
}

export function rankPvpItems(items, type, args) {
 const {context} = args;
 const rankingContext = {...context, chargeEffects: 'off'};
 const fixed = simulateLoadout(args);
 const fixedDamage = damageBonus(fixed.damageBonus, fixed.charge);
 const fixedOffense = offense(fixed.total, fixedDamage);
 return items.map(item => {
  const mainItem = {...item, owned: false, subAbilities: [], copy: undefined};
  const projected = x => simulateLoadout({context: rankingContext, base: baseOff, [type]: [x]});
  const main = projected(mainItem);
  const actual = item.owned || item.copy ? projected(item) : main;
  const gain = offense(fixed.total + actual.total, damageBonus(fixed.damageBonus + actual.damageBonus, fixed.charge)) - fixedOffense;
  return {...item, main, actual, gain: round(100 * gain)};
 }).sort((a,b) => b.gain - a.gain || a.actual.unknown - b.actual.unknown
  || a.label.localeCompare(b.label, 'ja') || a.key.localeCompare(b.key));
}

export function pvpMemoryOptions(items, selected, activeSlot, count) {
 const byId = new Map(items.map(item => [item.key, memoryTypeKey(item.record)]));
 const equipped = new Set(normalizeMemorySelection(selected.slice(0, count), items)
  .filter((key, i) => key && i !== activeSlot).map(key => byId.get(key)));
 return items.filter(item => !equipped.has(byId.get(item.key)));
}
