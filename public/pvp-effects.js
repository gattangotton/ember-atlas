export const PVP_TROOPS = ['歩兵', '弓兵', '騎兵'];
export const PVP_ELEMENTS = ['火', '水', '風', '土', '雷', '光', '闇'];

export function pvpEffectWeight(name, context, effect = '攻撃力') {
 const {troop, element, enemyTroop, attackType} = context;
 if (!name.endsWith(effect)) return 0;
 if ([effect, '部隊時'+effect, '対部隊'+effect].includes(name)) return 1;
 if (troop && [troop+effect, troop+'単兵種編成時'+effect].includes(name)) return 1;
 if (element && name === element+'属性リーダー'+effect) return 1;
 // The enemy-troop input models 100% of the selected type. This also meets
 // the 70% threshold from Help 61 for the ordinary anti-troop abilities.
 if (PVP_TROOPS.includes(enemyTroop) &&
     [`対${enemyTroop}${effect}`, `対${enemyTroop}単兵種編成${effect}`].includes(name)) return 1;
 const action = {
  normal: ['通常攻撃', '通常攻撃時'],
  counter: ['反撃', '反撃時'],
  charge: ['チャージスキル', 'チャージスキル時'],
 }[attackType] || [];
 return action.some(prefix => name === prefix+effect) ? 1 : 0;
}
