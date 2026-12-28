const questUI = id => document.getElementById(id);
let questCatalog = [], questLoading, questDirectory, questScanning = false;
const questFileCache = new Map();
let questProgress = {};
try { questProgress = JSON.parse(localStorage.getItem('pve-quest-progress') || '{}') || {}; } catch {}

function drawQuests() {
  const list = questUI('quest-list');
  const query = questUI('quest-search').value.trim().toLowerCase();
  const status = questUI('quest-status').value, line = questUI('quest-line').value;
  const cards = document.createDocumentFragment();
  for (const quest of questCatalog) {
    const current = questProgress[quest.id]?.status || 'Untracked';
    if (status !== 'All quests' && current !== status) continue;
    if (line === 'Kappa' && !quest.kappa || line === 'Lightkeeper' && !quest.lightkeeper) continue;
    if (!quest.name.toLowerCase().includes(query)) continue;
    const card = document.createElement('details'), heading = document.createElement('summary');
    heading.textContent = quest.name;
    if (current !== 'Untracked') {
      const badge = document.createElement('small'); badge.textContent = current; heading.append(badge);
    }
    const objectives = document.createElement('ul');
    for (const text of quest.objectives) {
      const row = document.createElement('li'); row.textContent = text; objectives.append(row);
    }
    card.append(heading, objectives); cards.append(card);
  }
  if (!cards.childNodes.length) cards.append('No matching quests.');
  list.replaceChildren(cards);
}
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
    questFileCache.clear(); await syncQuests();
  } catch (e) { if (e.name !== 'AbortError') questUI('quest-sync').textContent = 'Folder access was unavailable. Try connecting again.'; }
};
for (const id of ['quest-search','quest-status','quest-line']) questUI(id).oninput = drawQuests;
setInterval(syncQuests, 20000);
