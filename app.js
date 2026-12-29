const $ = (id        ) => document.getElementById(id);
const node = (tag        , cls='', value='') => {
  const el = document.createElement(tag);
  if (cls) el.className=cls;
  if (value) el.textContent=value;
  return el;
};
function readPref(key, fallback){
  try {return JSON.parse(localStorage.getItem('loot:'+key) || 'null') ?? fallback;} catch{return fallback;}
}
function savePref(key,value){try{localStorage.setItem('loot:'+key,JSON.stringify(value));}catch{}}
const money = (n       ) => '₽'+Math.round(n).toLocaleString('en-US');
const every = 30*60*1000;
const categoryLimit=50;
let state=bundledSnapshot, names=new Map(), groups=new Map(), mode='loot', caliber='All calibers';
const lootViews=['LABS','AMMO PACKS','ALL'];
let view=readPref('view','LABS'), category=readPref('all-category','All');
if(!lootViews.includes(view))view='LABS';
const hiddenIds=new Set(readPref('hidden-labs',[]));
let showHidden=false;
let pinned=[], ranked={}, notes={}, busy=false, lastCheck=0;
const colors=['#a77470','#c18c70','#d3a36f','#d2b775','#bfc68a','#99c691','#83c6ac'];
const weaponTypes=new Set(['Assault rifles','Assault carbines','Bolt-action rifles','Grenade launchers','Marksman rifles','Melee weapons','Pistols','Shotguns','Submachine guns']);
const keyFilters=new Set(['Electronic keys','Mechanical keys','Customs','Factory','Ground Zero','Icebreaker','Interchange','Lighthouse','Reserve','Shoreline','Streets of Tarkov','Terminal','The Lab','The Labyrinth','Woods']);
const sightTypes=new Set(['Assault scopes','Collimators','Compact collimators','Iron sights','Optics','Special purpose sights']);
const medicalTypes=new Set(['Medical supplies','Medication','Medkits','Injury treatment','Pills','Injectors']);
const muzzleTypes=new Set(['Flashhiders & brakes','Suppressors','Muzzle adapters']);
const partTypes=new Set(['Weapon Parts',...muzzleTypes,'Auxiliary parts','Barrels','Charging handles','Foregrips',
  'Functional mods','Gas blocks','Gear mods','Handguards','Laser aiming modules','Light & laser devices',
  'Muzzle devices','Pistol grips','Receivers & slides','Stocks & chassis','Tactical combo devices','Vital parts']);
const omittedLootTypes=new Set(['Sealed containers [!]','Flashlights','Launchers','Task items','Tactical rigs','Special weapons','Bipods','Body armor','Backpacks','Maps','Dogtags']);
function indexCatalog(){
  names=new Map();groups=new Map([['All',[]]]);
  for(const item of state.items){
    names.set(item.id,item);
    if(!item.value || item.slug==='t-7-thermal-goggles-with-a-night-vision-mount')continue;
    if(!item.caliber && !item.groups.some(g=>omittedLootTypes.has(g)))groups.get('All').push(item);
    const itemGroups=new Set(item.groups);
    if(item.groups.some(g=>keyFilters.has(g)))itemGroups.add('Keys');
    if(item.groups.some(g=>partTypes.has(g)))itemGroups.add('Weapon parts & mods');
    if(item.groups.some(g=>weaponTypes.has(g)))itemGroups.add('Weapons');
    if(item.groups.some(g=>medicalTypes.has(g)))itemGroups.add('Medical');
    for(const g of itemGroups){if(!groups.has(g))groups.set(g,[]);groups.get(g).push(item);}
  }
  groups.set('LABS',state.items.filter(item=>item.value>0 && !item.caliber && labsPool.has(item.id)));
  for(const g of ['Ammunition'])groups.get(g)?.sort((a,b)=>b.value-a.value || a.name.localeCompare(b.name));
}
function icon(item){
  const img=node('img');img.alt='';img.loading='lazy';img.decoding='async';
  img.src='https://assets.tarkov.dev/'+item.id+'-8x.webp';
  img.onerror=()=>{img.onerror=null;img.src='https://assets.tarkov.dev/'+item.id+'-icon.webp';};
  return img;
}
function armor(item){
  const wrap=node('span','armor');const rating=armorRatings[item.slug];
  wrap.title='Armor class 1–6 · effectiveness 0 (low) to 6 (high) · EFT Ammo';
  if(!rating){wrap.textContent='No class rating';return wrap;}
  [...rating].forEach((v,i)=>{const cell=node('i','',v);cell.style.background=colors[+v];cell.title='Class '+(i+1)+' · '+v+'/6';wrap.append(cell);});
  return wrap;
}
function line(a,b,cls=''){const div=node('div','line '+cls);div.append(a,b);return div;}
function details(item){
  return [item.allowed ? (item.flea?'Flea '+money(item.flea):'No flea offers') : 'Flea restricted',
    'Best trader '+money(item.vendor),lastCheck?'Board checked '+new Date(lastCheck).toLocaleString():'Bundled prices',item.scan?'Last flea scan '+new Date(item.scan).toLocaleString():''].filter(Boolean).join(' · ');
}
function restrictionBadge(){
  const badge=node('span','flea-ban','FLEA');
  badge.title='Cannot be listed on the flea market';
  badge.setAttribute('role','img');
  badge.setAttribute('aria-label',badge.title);
  return badge;
}
function card(item,rank){
  const el=node('button','card'+(item.caliber?' ammo':''));el.title=item.name+' · '+details(item);el.onclick=()=>{openFinder();addPick(item.id);};
  const well=node('div','well');well.append(icon(item),node('span','rank',String(rank).padStart(2,'0')));
  if(!item.allowed)well.append(restrictionBadge());
  const count=item.allowed && item.flea && item.lastOfferCount>0 ? ' · '+item.lastOfferCount+(item.lastOfferCount===1?' offer':' offers') : '';
  const info=node('div','info');info.append(node('span','short',item.short),node('span','name',item.name));
  if(item.caliber){
    info.append(node('span','stats','DMG '+(item.projectiles>1?item.projectiles+'×':'')+item.damage+'     PEN '+item.pen),
      line(armor(item),node('span','mini','CLASS 1–6')),
      line(node('span','mini',item.buyer+' · '+item.stack+' rds'+count),node('span','amount',money(item.value))));
  }else{
    info.append(line(node('span','mini','₽ / SQUARE'),node('span','amount',money(item.unit))),
      line(node('span','',item.buyer+' · '+item.dim.join('×')+count),node('span','',money(item.value)+' total'),'total'));
  }
  el.append(well,info);return el;
}
function ticker(list, fallback){
  const wrap=node('div','ticker'), text=node('span');wrap.tabIndex=0;wrap.append(text);
  const idle=list?.length ? list[0]+(list.length>1?'   ·   +'+(list.length-1)+' more':'') : fallback;
  let anim;
  function stop(){anim?.cancel();text.textContent=idle;}
  function start(){
    if(!list?.length)return;
    stop();const sentence=list.join('　 •　 ')+'　 |　 ';text.textContent=sentence;
    const dist=text.getBoundingClientRect().width;
    if(list.length===1 && dist<wrap.clientWidth){text.textContent=list[0];return;}
    text.textContent=sentence+sentence;
    anim=text.animate([{transform:'translateX(0)'},{transform:'translateX(-'+dist+'px)'}],
      {duration:1000*dist/Math.max(35,window.innerWidth*.03),iterations:Infinity,delay:350});
  }
  stop();wrap.title=(list?.length?list.join(' • ')+'\n':'')+'PvE · checked '+new Date(lastCheck || state.time).toLocaleString();
  wrap.onmouseenter=wrap.onfocus=start;wrap.onmouseleave=()=>{if(document.activeElement!==wrap)stop();};wrap.onblur=stop;
  return wrap;
}
function categoryLabel(group){return group==='Others'?'Posters':group;}
function selector(label, options, value, change){
  const select=node('select');
  select.setAttribute('aria-label',label);
  for(const group of options){
    const opt=node('option','',categoryLabel(group));opt.value=group;select.append(opt);
  }
  select.value=value;
  select.onchange=()=>{change(select.value);$('board').replaceChildren();render();};
  return select;
}
function hiddenControl(label,action){
  const button=node('button','hidden-control',label);button.onclick=action;return button;
}
function labCard(item,rank){
  const wrap=node('div','lab-card'),isHidden=hiddenIds.has(item.id);
  const button=hiddenControl(isHidden?'↶':'×',()=>{
    if(isHidden)hiddenIds.delete(item.id);else hiddenIds.add(item.id);
    savePref('hidden-labs',[...hiddenIds]);render();
  });
  button.title=(isHidden?'Restore ':'Hide ')+item.name;
  button.setAttribute('aria-label',button.title);
  wrap.append(card(item,rank),button);return wrap;
}
function panel(title,options,items,change,marketNotes,fallback,categories=[]){
  const section=node('section','panel'),bar=node('div','panelbar');
  const labs=mode==='loot' && title==='LABS';
  bar.append(node('span','lamp'),selector(mode==='ammo'?'Caliber':'Loot view',options,title,change));
  if(categories.length)bar.append(selector('All loot categories',categories,category,next=>{
    category=next;savePref('all-category',next);
  }));
  if(labs && hiddenIds.size){
    const toggle=hiddenControl('Show hidden ('+hiddenIds.size+')',()=>{showHidden=!showHidden;render();});
    toggle.setAttribute('aria-pressed',String(showHidden));bar.append(toggle);
    if(showHidden)bar.append(hiddenControl('Reset',()=>{hiddenIds.clear();savePref('hidden-labs',[]);showHidden=false;render();}));
  }
  bar.append(node('span','lamp'),ticker(marketNotes,fallback));section.append(bar);
  const grid=node('div','items');grid.tabIndex=0;grid.setAttribute('aria-label',title+' ranked items');section.append(grid);
  // Add subsequent batches as the player scrolls through the full catalog.
  let shown=0;
  const more=()=>{const end=Math.min(shown+60,items.length);for(;shown<end;shown++)
    grid.append(labs?labCard(items[shown],shown+1):card(items[shown],shown+1));};
  more();grid.onscroll=()=>{if(grid.scrollTop+grid.clientHeight>=grid.scrollHeight-grid.clientHeight)more();};
  if(!items.length)grid.append(node('p','missing','No priced items.'));
  return section;
}
function render(){
  const board=$('board'),scroll=[...board.querySelectorAll('.items')].map(e=>e.scrollTop);
  board.replaceChildren();$('loot').setAttribute('aria-pressed',String(mode==='loot'));$('ammo').setAttribute('aria-pressed',String(mode==='ammo'));
  const showingQuests=location.hash==='#quests';
  const story=location.hash==='#story-quest-progress';
  const frame=document.getElementById('story-frame')                     ;
  frame.hidden=!story;
  if(story&&!frame.hasAttribute('src'))frame.src='story.html?v=chamber-guide-1#story-quest-progress';
  board.style.display=showingQuests||story?'none':'';
  $('quest-view').hidden=!showingQuests;
  $('quests').setAttribute('aria-current',story?'page':'false');
  if(story){$('loot').setAttribute('aria-pressed','false');$('ammo').setAttribute('aria-pressed','false');return;}
  if(showingQuests){
    $('loot').setAttribute('aria-pressed','false');
    $('ammo').setAttribute('aria-pressed','false');
    loadQuestCatalog();
    return;
  }
  const label=lastCheck?'No top-10 changes':'First snapshot';
  if(mode==='loot'){
    const hiddenLootGroups=new Set([...partTypes,...weaponTypes,...keyFilters,...sightTypes,...medicalTypes,...omittedLootTypes,'Ammo','Ammunition',...(groups.get('Ammunition') || []).map(item=>item.caliber)]);
    const categories=[...groups.keys()].filter(name=>name!=='All' && !hiddenLootGroups.has(name));
    const allCategories=['All',...categories.filter(name=>name!=='LABS').sort((a,b)=>categoryLabel(a).localeCompare(categoryLabel(b)))];
    if(!allCategories.includes(category))category='All';
    const group=view==='LABS'?'LABS':view==='AMMO PACKS'?'Ammo packs':category;
    let items=groups.get(group)||[];
    if(view==='LABS'){
      if(showHidden && hiddenIds.size)items=items.filter(item=>hiddenIds.has(item.id));
      else{showHidden=false;items=items.filter(item=>!hiddenIds.has(item.id)).slice(0,categoryLimit);}
    }
    board.append(panel(view,lootViews,items,next=>{view=next;showHidden=false;savePref('view',view);},
      notes[group],label,view==='ALL'?allCategories:[]));
  }else{
    const rounds=groups.get('Ammunition')||[], options=['All calibers',...new Set(rounds.map(i=>i.caliber).sort())];
    const list=caliber==='All calibers'?rounds.slice(0,20):rounds.filter(i=>i.caliber===caliber).slice(0,categoryLimit);
    board.append(panel(caliber,options,list,next=>{caliber=next;},[],
      caliber==='All calibers'?'Top 20 · full-stack value':list.length+' rounds · full-stack value'));
  }
  board.querySelectorAll('.items').forEach((e,i)=>{e.scrollTop=scroll[i]||0;});
}
function openFinder(){
  if(!$('finder').open)$('finder').showModal();
  $('filter').value=$('query').value;renderFinder();$('filter').focus();
}
function addPick(id){
  if(!pinned.includes(id) && pinned.length<3)pinned.push(id);
  renderFinder();
}
function renderFinder(){
  const picks=$('picks');picks.replaceChildren();
  for(const id of pinned){
    const item=names.get(id);if(!item)continue;
    const box=node('div','pick'),remove=node('button','','×');remove.setAttribute('aria-label','Remove '+item.short);
    remove.onclick=()=>{pinned=pinned.filter(v=>v!==id);renderFinder();};
    box.append(remove,icon(item),node('strong','',item.name),node('p','',money(item.value)+(item.caliber?' / '+item.stack+' rounds':' total')+' · '+item.buyer),
      node('p','',money(item.unit)+' per square'),node('p','',details(item)));
    if(!item.allowed)box.append(restrictionBadge());
    if(item.caliber)box.append(node('p','','DMG '+item.damage+' · PEN '+item.pen),armor(item));
    picks.append(box);
  }
  const q=$('filter').value.trim().toLowerCase(),list=$('results');list.replaceChildren();
  if(!q)return;
  const results=state.items.filter(i=>(i.name+' '+i.short).toLowerCase().includes(q))
    .sort((a,b)=>Number(!a.short.toLowerCase().startsWith(q))-Number(!b.short.toLowerCase().startsWith(q)) || b.unit-a.unit);
  for(const item of results.slice(0,60)){
    const btn=node('button');btn.disabled=pinned.includes(item.id)||pinned.length>=3;btn.onclick=()=>addPick(item.id);
    btn.append(icon(item),node('span','',item.name),node('strong','',item.value?money(item.unit)+' / sq':'No price'));if(!item.allowed)btn.insertBefore(restrictionBadge(),btn.lastChild);list.append(btn);
  }
  if(!results.length)list.append(node('p','','No matches.'));
}
$('query').oninput=openFinder;$('query').onclick=openFinder;$('filter').oninput=renderFinder;
$('close').onclick=()=>$('finder').close();$('finder').onclose=()=>{$('query').value='';$('loot').focus();};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('finder').open && !['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();openFinder();}});
window.addEventListener('hashchange',render);
$('quests').onclick=()=>{const frame=document.getElementById('story-frame')                     ;if(frame.hasAttribute('src'))frame.src='story.html?v=chamber-guide-1#story-quest-progress';};
for(const id of ['loot','ammo'])$(id).onclick=()=>{if(location.hash==='#quests'||location.hash==='#story-quest-progress')history.replaceState(null,'',location.pathname+location.search);mode=id;caliber='All calibers';$('board').replaceChildren();render();};
async function dbOp(write, payload ){
  const db=await new Promise     ((resolve,reject)=>{const req=indexedDB.open('tarkov-loot-pve',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
  try{return await new Promise     ((resolve,reject)=>{const tx=db.transaction('data',write?'readwrite':'readonly');
    const store=tx.objectStore('data');const req=write?store.put(payload,'latest'):store.get('latest');
    tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
function ranks(){return Object.fromEntries([...groups].map(([name,items])=>[name,items.slice(0,10).map(i=>i.id)]));}
let refreshTimer;
function scheduleRefresh(delay){
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(checkFreshness,delay);
}
function checkFreshness(){
  if(busy)return;
  const remaining=every-(Date.now()-lastCheck);
  if(remaining<=0)refresh();
  else scheduleRefresh(remaining);
}
async function refresh(){
  if(busy)return;busy=true;clearTimeout(refreshTimer);
  try{
    const load=async(name)=>{const r=await fetch('https://json.tarkov.dev/pve/'+name,{cache:'no-store',signal:AbortSignal.timeout(45000)});
      if(!r.ok)throw Error('HTTP '+r.status);return (await r.json()).data;};
    const [raw,en,traders]=await Promise.all(['items','items_en','traders'].map(load));
    const items=normalize(raw,en,traders);if(items.length<1000)throw Error('Incomplete catalog');
    const old=ranked;state={items,time:new Date().toISOString()};indexCatalog();
    ranked=ranks();notes=Object.fromEntries(Object.entries(ranked).map(([k,ids])=>[k,changes(old[k],ids,names)]));
    lastCheck=Date.now();$('status').textContent='';render();if($('finder').open)renderFinder();
    await dbOp(true,{schema:2,state,ranked,notes,lastCheck}).catch(()=>{});
  }catch{
    $('status').textContent='Offline prices · '+new Date(state.time).toLocaleDateString();
    $('status').title='Could not reach Tarkov.dev. Click to retry.';$('status').onclick=refresh;
  }finally{busy=false;scheduleRefresh(Math.max(60000,every-(Date.now()-lastCheck)));}
}
async function start(){
  indexCatalog();ranked=ranks();render();
  try{const cache=await dbOp(false);if(cache?.schema===2 && cache.state?.items?.length && cache.lastCheck>Date.parse(bundledSnapshot.time)){
    state=cache.state;ranked=cache.ranked;notes=cache.notes;lastCheck=cache.lastCheck;indexCatalog();render();
  }}catch{}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkFreshness();});
  for(const event of ['focus','pageshow','online'])window.addEventListener(event,checkFreshness);
  checkFreshness();
}
start();