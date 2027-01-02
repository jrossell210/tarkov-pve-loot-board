const key = 'loot-board-hideout-checklist-v1';
let state = {};
try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
state.targets ||= {};
state.have ||= {};
const el = id => document.getElementById(id);
const node = (tag, text) => Object.assign(document.createElement(tag), {textContent:text ?? ''});
function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch { el('status').textContent = 'Browser storage unavailable. Progress lasts for this visit.'; } }
async function start() {
  const response = await fetch('assets/hideout-checklist.json');
  if (!response.ok) throw Error();
  const stations = await response.json();
  state.built ||= {};
  let shopping = false;
  const starter = ['water-collector','workbench','medstation','lavatory','generator','security','heating','illumination','vents'];
  const rank = s => starter.includes(s.id) ? starter.indexOf(s.id) : starter.length;
  stations.sort((a,b) => rank(a)-rank(b) || a.name.localeCompare(b.name));
  function icon(id) {
    const img = node('img');
    img.className = 'item-icon'; img.alt = ''; img.loading = 'lazy'; img.width = img.height = 56;
    img.src = 'assets/hideout-icons/' + id + '.webp';
    return img;
  }
  function showView(value) {
    shopping = value;
    el('catalog').hidden = shopping; el('basket').hidden = !shopping;
    el('browse').setAttribute('aria-pressed', !shopping);
    el('shopping').setAttribute('aria-pressed', shopping);
  }
  el('browse').onclick = () => showView(false);
  el('shopping').onclick = () => showView(true);
  // Positions refer to the merged image; stations outside these views use the directory.
  const pins = {
    'shooting-range':[29.6,24.9,'◎'],workbench:[42.8,27.4,'⚒'],lavatory:[31.1,42.1,'WC'],
    stash:[44.5,55.2,'▣'],vents:[59.6,53.2,'✤'],security:[53.2,65.8,'⚿'],
    'rest-space':[80.3,8.8,'☾'],medstation:[72.8,19.1,'✚'],heating:[88.5,17.8,'♨'],
    'water-collector':[64.2,32.3,'☂'],illumination:[59.4,40.3,'☼'],'cultist-circle':[73.2,83.1,'ϟ']
  };
  const panel = el('panel');
  el('close').onclick = () => panel.close();
  function gallery() {
    el('gallery').replaceChildren();
    el('overview').querySelectorAll('button').forEach(button => button.remove());
    for (const station of stations) {
      const built = state.built[station.id] || 0;
      const status = built ? 'Level ' + built : 'Locked';
      const open = () => {
        stationPanel(station, station.levels.find(stage => stage.level > built) || station.levels.at(-1));
        panel.showModal();
      };
      const choice = node('button');
      choice.className = 'station-choice';
      choice.append(node('span',station.name),node('small',status));
      choice.onclick = open;
      el('gallery').append(choice);
      const pin = pins[station.id];
      if (!pin) continue;
      const button = node('button',pin[2]);
      button.className = 'pin' + (built ? ' built' : '');
      button.style.left = pin[0] + '%'; button.style.top = pin[1] + '%';
      button.title = station.name + ' · ' + status;
      button.setAttribute('aria-label',button.title);
      button.onclick = open;
      el('overview').append(button);
    }
  }
  function stationPanel(station, stage) {
    const detail = el('detail');
    const built = state.built[station.id] || 0;
    const next = station.levels.find(row => row.level > built);
    const title = node('h2',station.name);
    title.id = 'station-name';
    const status = node('small',built ? 'Built · Level ' + built : 'Locked');
    const select = node('select');
    select.setAttribute('aria-label',station.name + ' upgrade level');
    for (const row of station.levels) select.add(new Option('Level ' + row.level,row.level,false,row === stage));
    select.onchange = () => stationPanel(station,station.levels.find(row => row.level === Number(select.value)));
    const list = node('ul');
    detail.replaceChildren(title,status,node('br'),select,list);
    for (const item of stage.needs) {
      const row = node('li'), label = node('div');
      row.className = 'material';
      label.append(node('strong',item.name));
      if (item.fir) label.append(node('br'),node('small','Found in raid'));
      const have = Number(state.have[item.id + (item.fir ? '-fir' : '')]) || 0;
      const amount = node('span',Math.min(have,item.qty).toLocaleString() + ' / ' + item.qty.toLocaleString());
      amount.className = 'amount';
      row.append(icon(item.id),label,amount);
      list.append(row);
    }
    if (!stage.needs.length) detail.append(node('p','No materials required.'));
    if (stage.requires.length) detail.append(node('p','Requires ' + stage.requires.join(', ')));
    if (stage.seconds) detail.append(node('p','Construction time · ' + (stage.seconds % 3600 === 0 ? stage.seconds / 3600 + ' h' : Math.ceil(stage.seconds / 60) + ' min')));
    if (stage.products.length) {
      const crafts = node('details');
      crafts.append(node('summary','Crafts unlocked (' + stage.products.length + ')'));
      for (const name of stage.products) crafts.append(node('p',name));
      detail.append(crafts);
    }
    const actions = node('div'); actions.className = 'actions';
    const tracked = state.targets[station.id] === stage.level;
    const track = node('button',tracked ? 'Untrack materials' : 'Track materials');
    track.className = 'track';
    track.onclick = () => {state.targets[station.id] = tracked ? 0 : stage.level; save(); render(); stationPanel(station,stage);};
    const build = node('button',stage.level <= built ? 'Built' : 'Mark level ' + stage.level + ' built');
    build.className = 'track'; build.disabled = stage !== next;
    build.onclick = () => {
      state.built[station.id] = stage.level;
      if (tracked) state.targets[station.id] = 0;
      save(); gallery(); render(); stationPanel(station,station.levels.find(row => row.level > stage.level) || stage);
    };
    actions.append(track,build);
    if (built) {
      const undo = node('button','Undo last level'); undo.className = 'track';
      undo.onclick = () => {state.built[station.id] = station.levels.filter(row => row.level < built).at(-1)?.level || 0; save(); gallery(); stationPanel(station,stage);};
      actions.append(undo);
    }
    detail.append(actions);
  }
  gallery();
  showView(false);
  el('missing').checked = !!state.missing;
  el('missing').onchange = () => { state.missing = el('missing').checked; render(); save(); };
  function render() {
    const totals = new Map();
    const prereqs = el('prereqs').querySelector('div');
    prereqs.replaceChildren();
    let count = 0;
    for (const station of stations) {
      const stage = station.levels.find(s => s.level === state.targets[station.id]);
      if (!stage) continue;
      count++;
      const target = station.name + ' ' + stage.level;
      prereqs.append(node('p', target + ' · ' + (stage.requires.join(', ') || 'No station, skill or trader prerequisite listed')));
      for (const item of stage.needs) {
        const id = item.id + (item.fir ? '-fir' : '');
        if (!totals.has(id)) totals.set(id, {id, iconId:item.id, name:item.name, fir:item.fir, qty:0, uses:[]});
        const entry = totals.get(id);
        entry.qty += item.qty; entry.uses.push(target + ' ×' + item.qty.toLocaleString());
      }
    }
    el('shopping').textContent = count ? 'My shopping list (' + count + ')' : 'My shopping list';
    el('prereqs').hidden = !count;
    el('list').replaceChildren();
    let outstanding = 0;
    for (const entry of [...totals.values()].sort((a,b) => a.name.localeCompare(b.name))) {
      const have = Number(state.have[entry.id]) || 0;
      const left = Math.max(0, entry.qty - have);
      if (left) outstanding++; else if (state.missing) continue;
      const row = node('li'); row.className = 'row' + (left ? '' : ' done');
      const check = node('input'); check.type = 'checkbox'; check.checked = !left;
      check.setAttribute('aria-label', 'Collected all ' + entry.name);
      const info = node('div');
      info.append(node('strong', entry.name + (entry.fir ? ' · Found in raid' : '')), node('small', 'Need ' + left.toLocaleString() + ' more · ' + entry.uses.join(', ')));
      const label = node('label', 'Have '); const input = node('input');
      input.type = 'number'; input.min = 0; input.step = 1; input.value = have;
      input.setAttribute('aria-label', entry.name + ' already collected');
      function setHave(value) { state.have[entry.id] = value; render(); save(); }
      input.onchange = () => setHave(Math.max(0, Math.floor(Number(input.value) || 0)));
      check.onchange = () => setHave(check.checked ? entry.qty : 0);
      const amount = node('span', '×' + entry.qty.toLocaleString()); amount.className = 'amount'; info.querySelector('strong').append(amount);
      label.append(input); row.append(check,icon(entry.iconId),info,label); el('list').append(row);
    }
    el('status').textContent = count ? count + (count === 1 ? ' upgrade' : ' upgrades') + ' · ' + outstanding + ' item types left' : 'Use + Track on an upgrade to add its materials.';
  }
  render();
}
start().catch(() => { el('basket').hidden = false; el('status').textContent = 'Could not load the checklist. Refresh to try again.'; });
