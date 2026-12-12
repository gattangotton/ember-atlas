const commonDataFiles=[
 'catalog','builtin-base','mechanics','strategy-evidence',
 'game-masters','game-heroes','game-memories','sub-candidates'
];
const updatedDataFiles=new Set(['game-masters','game-heroes','game-memories','game-simulation']);

export async function fetchAppData(name) {
 const revision=['mechanics','game-masters'].includes(name)?'?v=20261212':updatedDataFiles.has(name)?'?v=20261209':'';
 const response=await fetch('data/'+name+'.json'+revision);
 if(!response.ok)throw Error('データを読み込めませんでした。');
 return response.json();
}

export async function loadCommonData() {
 const entries=await Promise.all(commonDataFiles.map(async name=>[name,await fetchAppData(name)]));
 return Object.fromEntries(entries);
}

// Share in-flight work across navigation and allow failed page requests to retry.
export function lazyPageData(load) {
 let pending;
 let ready=false;
 return {
  get ready(){return ready;},
  load(){
   pending??=Promise.resolve().then(load).then(()=>{ready=true;}).catch(error=>{
    pending=undefined;
    throw error;
   });
   return pending;
  }
 };
}
