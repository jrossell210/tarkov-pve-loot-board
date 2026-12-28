const questUI = id => document.getElementById(id);
let questCatalog = [], questLoading, questDirectory, questScanning = false;
const questFileCache = new Map();
let questProgress = {};
try { questProgress = JSON.parse(localStorage.getItem('pve-quest-progress') || '{}') || {}; } catch {}

let traderFilter='', mapFilter='', reverseOrder=false, questPage='quests';
const objectiveChecks=readQuestSetting('objectives',{});
function readQuestSetting(key,fallback){
  try{return JSON.parse(localStorage.getItem('quest:'+key))??fallback;}catch{return fallback;}
}
function saveQuestSetting(key,value){localStorage.setItem('quest:'+key,JSON.stringify(value));}
questUI('quest-level').value=readQuestSetting('level',1);
function elem(tag,text,cls){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function press(label,action,selected){
  const button=elem('button',label);
  button.onclick=action;
  if(selected!==undefined)button.setAttribute('aria-pressed',String(selected));
  return button;
}
function questState(q){
  if(questProgress[q.id]?.status)return questProgress[q.id].status;
  const names={complete:'Completed',active:'Active',failed:'Failed'};
  const blocked=q.requirements.some(r=>!r.status.some(s=>names[s]===questProgress[r.task]?.status));
  return blocked||q.level>Number(questUI('quest-level').value)?'Locked':'Available';
}
function filters(id,values,current,change,all){
  const area=questUI(id);
  area.replaceChildren(...['',...values].map(v=>press(v||all,()=>{change(v);drawQuests();},v===current)));
}
function renderOverview(){
  const stats=questUI('quest-stats');stats.replaceChildren();
  for(const [label,value] of [['Available now','Available'],['Locked','Locked'],['Done','Completed'],['Total PvE','All quests']]){
    const count=value==='All quests'?questCatalog.length:questCatalog.filter(q=>questState(q)===value).length;
    const btn=press(label,()=>{questUI('quest-status').value=value;questPage='quests';drawQuests();});
    btn.append(elem('strong',count));stats.append(btn);
  }
  stats.firstChild.title='Estimate from your level and recorded prerequisite quests. Additional trader and other requirements appear in quest details.';
  const strip=questUI('quest-progress-strip');strip.replaceChildren();
  for(const [label,key] of [['Kappa','kappa'],['Lightkeeper','lightkeeper']]){
    const tasks=questCatalog.filter(q=>q[key]),done=tasks.filter(q=>questState(q)==='Completed').length;
    const btn=press(label+'   '+done+' / '+tasks.length,()=>{questPage='quests';questUI('quest-line').value=label;questUI('quest-status').value='All quests';drawQuests();});
    const meter=elem('progress');meter.max=tasks.length||1;meter.value=done;btn.append(meter);strip.append(btn);
  }
}
function questRow(q,byId){
  const status=questState(q), row=elem('details',null,'quest-record'),head=elem('summary');
  head.append(elem('strong',q.name),elem('span',status+' · Level '+q.level+' · '+(q.maps.join(', ')||'Any map'),'quest-meta'),elem('span',q.objectives[0]||'','quest-excerpt'));
  row.append(head);
  q.objectives.forEach((text,i)=>{
    const label=elem('label',null,'quest-objective'),box=elem('input');box.type='checkbox';
    const key=q.id+'/'+i;box.checked=!!objectiveChecks[key];
    box.onchange=()=>{objectiveChecks[key]=box.checked;saveQuestSetting('objectives',objectiveChecks);};
    label.append(box,document.createTextNode(text));row.append(label);
  });
  const req=q.requirements.map(r=>(byId.get(r.task)?.name||'Prerequisite quest')+' ('+r.status.join(' or ')+')');
  if(req.length||q.conditions.length)row.append(elem('p','Requires: '+[...req,...q.conditions].join(' · ')));
  if(q.keys.length)row.append(elem('p','Bring: '+q.keys.join(', ')));
  const select=elem('select');select.setAttribute('aria-label','Set status for '+q.name);
  for(const v of ['Automatic','Active','Completed','Failed'])select.add(new Option(v,v));
  select.value=questProgress[q.id]?.status||'Automatic';
  select.onchange=()=>{if(select.value==='Automatic')delete questProgress[q.id];else questProgress[q.id]={status:select.value,order:new Date().toISOString()};localStorage.setItem('pve-quest-progress',JSON.stringify(questProgress));drawQuests();};
  row.append(select);
  for(const map of q.mapLinks){
    const link=elem('a',map.name+' map');const url=new URL(map.path,'https://tarkov.dev');
    if(map.focus.length)url.searchParams.set('q',map.focus.join(','));
    link.href=url.href;link.target='_blank';link.rel='noopener';row.append(link);
  }
  if(q.wiki?.startsWith('https://')){const a=elem('a','Quest guide');a.href=q.wiki;a.target='_blank';a.rel='noopener';row.append(a);}
  return row;
}
function drawQuests(){
  renderOverview();
  const statusSelect=questUI('quest-status');
  questUI('quest-status-tabs').replaceChildren(...Array.from(statusSelect.options,option=>press(option.text,()=>{
    statusSelect.value=option.value;drawQuests();
  },option.selected)));
  const traders=[...new Set(questCatalog.map(q=>q.trader))].sort(), maps=[...new Set(questCatalog.flatMap(q=>q.maps))].sort();
  filters('quest-traders',traders,traderFilter,v=>traderFilter=v,'All traders');
  filters('quest-maps',maps,mapFilter,v=>mapFilter=v,'All maps');
  const list=questUI('quest-list'),query=questUI('quest-search').value.trim().toLowerCase();
  const status=questUI('quest-status').value,line=questUI('quest-line').value,group=questUI('quest-group').value;
  const byId=new Map(questCatalog.map(q=>[q.id,q]));
  const matches=questCatalog.filter(q=>{
    const faction=questUI('quest-faction').value;
    if(faction!=='Any'&&['USEC','BEAR'].includes(q.faction)&&q.faction!==faction)return false;
    if(status!=='All quests'&&questState(q)!==status)return false;
    if(traderFilter&&q.trader!==traderFilter||mapFilter&&!q.maps.includes(mapFilter))return false;
    if(line==='Kappa'&&!q.kappa||line==='Lightkeeper'&&!q.lightkeeper)return false;
    if(questPage==='items'&&!q.keys.length&&!q.needed.length)return false;
    return !query||[q.name,q.trader,...q.maps,...q.keys,...q.objectives].join(' ').toLowerCase().includes(query);
  });
  matches.sort((a,b)=>((questUI('quest-sort').value==='Level'?a.level-b.level:0)||a.name.localeCompare(b.name))*(reverseOrder?-1:1));
  const sections=new Map();
  for(const q of matches){
    const groups=group==='Trader'?[q.trader]:group==='Status'?[questState(q)]:mapFilter?[mapFilter]:q.maps.length?q.maps:['Any map'];
    for(const g of groups){if(!sections.has(g))sections.set(g,[]);sections.get(g).push(q);}
  }
  list.replaceChildren(elem('div',matches.length+' matching quests','quest-count'));
  for(const name of [...sections.keys()].sort()){
    const section=elem('section',null,'quest-group'),quests=sections.get(name);section.append(elem('h3',name+' · '+quests.length));
    for(const q of quests){
      if(questPage==='items'){
        const row=elem('article',null,'quest-record');row.append(elem('strong',q.name));
        for(const item of q.needed)row.append(elem('p',item.text+(item.fir?' · Found in raid':'')));
        if(q.keys.length)row.append(elem('p','Bring: '+q.keys.join(', ')));section.append(row);
      }else section.append(questRow(q,byId));
    }
    list.append(section);
  }
  questUI('quest-needed').setAttribute('aria-pressed',String(questPage==='items'));
  questUI('quest-progression').setAttribute('aria-pressed',String(questPage==='progression'));
}
questUI('quest-settings').onclick=()=>{const panel=questUI('quest-settings-panel');panel.hidden=!panel.hidden;questUI('quest-settings').setAttribute('aria-expanded',String(!panel.hidden));};
questUI('quest-faction').value=readQuestSetting('faction','Any');
questUI('quest-faction').onchange=()=>{saveQuestSetting('faction',questUI('quest-faction').value);drawQuests();};
questUI('quest-level').onchange=()=>{const input=questUI('quest-level');input.value=Math.min(79,Math.max(1,Number(input.value)||1));saveQuestSetting('level',Number(input.value));drawQuests();};
questUI('quest-needed').onclick=()=>{questPage=questPage==='items'?'quests':'items';drawQuests();};
questUI('quest-progression').onclick=()=>{questPage=questPage==='progression'?'quests':'progression';questUI('quest-line').value=questPage==='progression'?'Kappa':'All quest lines';questUI('quest-status').value='All quests';drawQuests();};
questUI('quest-direction').onclick=()=>{reverseOrder=!reverseOrder;questUI('quest-direction').textContent=reverseOrder?'Descending':'Ascending';drawQuests();};
for(const id of ['quest-group','quest-sort'])questUI(id).onchange=drawQuests;
async function loadQuestCatalog() {
  if (questLoading) return questLoading;
  questLoading = fetch('assets/quests.json').then(response => {
    if (!response.ok) throw Error(); return response.json();
  }).then(data => { questCatalog = data; drawQuests(); }).catch(() => {
    questLoading = null; questUI('quest-list').textContent = 'Quest catalog unavailable. Reopen the tracker to retry.';
  });
  return questLoading;
}

// Each output log starts with unknown mode. Only messages inside an explicit PvE session count.
function readQuestEvents(text) {
  const events = [], states = {10:'Active',11:'Failed',12:'Completed'};
  let pve = false, block = [], timestamp = '';
  for (const line of text.split(/\r?\n/)) {
    const mode = /Session mode:\s*(\w+)/i.exec(line);
    if (mode) { pve = mode[1].toLowerCase() === 'pve'; block = []; }
    const date = /^(\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:[.,]\d+)?)/.exec(line);
    if (date) { timestamp = date[1].replace(' ','T').replace(',','.'); block = []; }
    if (!pve) continue;
    const start = line.indexOf('{');
    if (!block.length && start === -1) continue;
    block.push(block.length ? line : line.slice(start));
    if (block.length > 4096) { block = []; continue; }
    if (!line.trimEnd().endsWith('}')) continue;
    let record;
    try { record = JSON.parse(block.join('\n')); } catch { continue; }
    block = [];
    const message = record?.message;
    const id = /^(\w{24})(?:\s|$)/.exec(message?.templateId || '')?.[1];
    if (id && states[message.type]) events.push({id,status:states[message.type],timestamp});
  }
  return events;
}
async function* questLogs(dir, path = '') {
  for await (const entry of dir.values()) {
    const name = path + entry.name;
    if (entry.kind === 'directory') yield* questLogs(entry, name + '/');
    else if (/output[^/]*\.log$|^Player(?:-prev)?\.log$/i.test(entry.name)) yield [name,entry];
  }
}
async function syncQuests() {
  if (!questDirectory || questScanning) return;
  questScanning = true;
  try {
    let files = 0, changed = false;
    for await (const [name,handle] of questLogs(questDirectory)) {
      const file = await handle.getFile(); files++;
      const stamp = file.lastModified + ':' + file.size;
      if (questFileCache.get(name) === stamp) continue;
      for (const event of readQuestEvents(await file.text())) {
        const order = event.timestamp || new Date(file.lastModified).toISOString();
        const prior = questProgress[event.id];
        if (!prior || order > prior.order || order === prior.order && prior.status !== event.status) {
          questProgress[event.id] = {order,status:event.status}; changed = true;
        }
      }
      questFileCache.set(name, stamp);
    }
    if (changed) { localStorage.setItem('pve-quest-progress', JSON.stringify(questProgress)); drawQuests(); }
    questUI('quest-sync').textContent = files ? 'Watching ' + files + ' log files · ' + Object.keys(questProgress).length + ' tracked quests' : 'No supported logs in this folder. Select the EFT Logs folder.';
  } catch { questUI('quest-sync').textContent = 'Could not read logs. Reconnect your folder.'; }
  finally { questScanning = false; }
}
questUI('quest-connect').onclick = async () => {
  if (!window.showDirectoryPicker) { questUI('quest-sync').textContent = 'Open this site in desktop Chrome or Edge to connect logs.'; return; }
  try {
    questDirectory = await window.showDirectoryPicker({id:'eft-logs',mode:'read'});
    questUI('quest-resync').disabled=false;questFileCache.clear(); await syncQuests();
  } catch (e) { if (e.name !== 'AbortError') questUI('quest-sync').textContent = 'Folder access was unavailable. Try connecting again.'; }
};
for (const id of ['quest-search','quest-status','quest-line']) questUI(id).oninput = drawQuests;
questUI('quest-resync').onclick=syncQuests;
setInterval(syncQuests, 20000);
