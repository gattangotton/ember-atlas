import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {decodeMessagePack} from './read-messagepack.mjs';
import {abilityName} from '../public/ability-names.js';
import {validateResearchSpecs} from '../public/strategy-model.js';
import {GAME_RESEARCH_ICONS} from '../public/game-research-icons.js';

const [directory,capturedAt]=process.argv.slice(2);
if(!directory||!/^\d{4}-\d{2}-\d{2}$/.test(capturedAt||''))throw Error('Usage: node tools/import-game-wisdom.mjs MASTER_DIR YYYY-MM-DD');
const bytes=fs.readFileSync(directory+'/Research');
const group=decodeMessagePack(bytes).find(g=>g[0]===6&&g[1]==='叡智');
if(!group?.[4]?.length||group[3]!==4)throw Error('Expected Wisdom research in season 4');
const abilities=new Map(decodeMessagePack(fs.readFileSync(directory+'/Ability')).map(a=>[a[0],a]));
const load=name=>JSON.parse(fs.readFileSync('public/data/'+name+'.json','utf8'));
const game=load('game-masters'),mechanics=load('mechanics'),icons={...GAME_RESEARCH_ICONS};
const rawNodes=group[4],idFor=id=>'research-5-'+id,ids=new Set(rawNodes.map(n=>n[0]));
const costSource=`PC版ゲーム設定（${capturedAt}取得） / Research 6`;
const imported=[];

for(const raw of rawNodes){
 const [masterId,name,description,iconId]=[raw[0],raw[1],raw[2],raw[3]];
 const id=idFor(masterId),stages=raw[7],first=stages[0][0];
 const lab=first.find(r=>r[-1]===2)?.[0];
 if(!Number.isInteger(lab)||first.filter(r=>r[-1]===2).length!==1||first.some(r=>![1,2].includes(r[-1]))||stages.slice(1).some(s=>s[0]?.length))throw Error('Unexpected conditions '+id);
 const requirements=first.filter(r=>r[-1]===1).map(r=>{
  if(!ids.has(r[1]))throw Error('Missing prerequisite '+r[1]);
  return {id:idFor(r[1]),level:r[2]};
 });
 const effects=stages.map(s=>s[2].filter(e=>e[0]?.[0]!==1));
 const abilityId=effects[0][0]?.[0]?.[0],ability=abilities.get(abilityId),percent=ability?.[1]===1;
 if(!ability||![0,1].includes(ability[1]??0)||effects.some(e=>e.length!==1||e[0][-1]!==1||e[0][0][0]!==abilityId||!Number.isFinite(e[0][0][1])))throw Error('Unexpected effect '+id);
 const values=effects.map(e=>e[0][0][1]/(percent?100:1));
 const unit=percent?'%':/\(秒\)$/.test(ability[3])?'秒':'';
 const resources=[1,2,4,8];
 const levels=stages.map(s=>{
  const costs=new Map(s[4].map(r=>[r[0],r[1]]));
  if(costs.size!==s[4].length||[...costs].some(([key,value])=>!resources.includes(key)||!Number.isSafeInteger(value)||value<0)||!Number.isSafeInteger(s[5])||s[5]<0)throw Error('Unverified costs '+id);
  return [...resources.map(key=>costs.get(key)??0),s[5]];
 });
 const [stamp,offset]=raw[8]||[];
 if(stamp?.extension!==-1||!/^[0-9a-f]{8}$/i.test(stamp.hex)||offset!==540)throw Error('Unverified schedule '+id);
 const releaseAt=new Date(parseInt(stamp.hex,16)*1000).toISOString().slice(0,19)+'+09:00';
 const masterPosition={x:raw[5]?.[0]??0,y:raw[5]?.[1]??0};
 if(masterPosition.x%100||masterPosition.x<0||masterPosition.y%150||Math.abs(masterPosition.y)>300)throw Error('Unverified position '+id);
 const path='assets/game/research/'+String(iconId).padStart(5,'0')+'.png';
 if(!fs.existsSync('public/'+path))throw Error('Missing icon '+path);
 const source={sheet:'PC版 Research 6',row:masterId};
 imported.push({id,group:group[1],name,description,lab,source,costSource,levels,parents:requirements.map(r=>r.id),linksConfirmed:true,documentedMax:levels.length,addedAt:releaseAt,releaseAt,minimumSeason:group[3],masterPosition});
 game.researchMapping[id]={groupId:group[0],masterId,name,lab,kind:'ability',abilityId};
 game.researchSpecs[id]={ability:abilityName(ability[3]),unit,values,requirementsKnown:true,requirements,note:`${costSource}:${masterId} / Ability ${abilityId}。各Lv到達時の累計値。`};
 game.researchCosts[id]=levels;
 icons[id]={path,masterId,iconId,name};
}

mechanics.research=[...mechanics.research.filter(n=>n.group!==group[1]),...imported];
validateResearchSpecs(game.researchSpecs,mechanics.research);
const sha256=createHash('sha256').update(bytes).digest('hex');
game.files.Research={sha256,bytes:bytes.length};
game.summary.research=Object.keys(game.researchMapping).length;
game.summary.numericResearch=Object.keys(game.researchSpecs).length;
game.wisdomResearch={capturedAt,groupId:group[0],minimumSeason:group[3],sha256};
for(const [name,data] of [['mechanics',mechanics],['game-masters',game]])fs.writeFileSync('public/data/'+name+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/game-research-icons.js','// Research field[3] maps to Research/Thumbnail.\nexport const GAME_RESEARCH_ICONS='+JSON.stringify(icons)+';\n');
console.log(Object.fromEntries([...new Set(imported.map(n=>n.releaseAt))].map(at=>[at,imported.filter(n=>n.releaseAt===at).length])));
