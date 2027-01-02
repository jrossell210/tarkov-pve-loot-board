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
  let level = 1;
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
  const levels = [...new Set(stations.flatMap(s => s.levels.map(l => l.level)))].sort((a,b) => a-b);
  for (const n of levels) {
    const button = node('button', 'Level ' + n);
    button.dataset.level = n;
    button.onclick = () => {level = n; gallery();};
    el('tiers').append(button);
  }
  function gallery() {
    for (const button of el('tiers').children) button.setAttribute('aria-pressed', Number(button.dataset.level) === level);
    el('gallery').replaceChildren();
    for (const station of stations) {
      const stage = station.levels.find(s => s.level === level);
      if (!stage) continue;
      const card = node('article'), heading = node('header'), list = node('ul');
      card.className = 'station';
      const track = node('button');
      function updateTrack() {
        const active = state.targets[station.id] === level;
        track.textContent = active ? '✓ Tracking' : '+ Track';
        track.setAttribute('aria-pressed', active);
        track.setAttribute('aria-label', (active ? 'Untrack ' : 'Track ') + station.name + ' level ' + level);
      }
      updateTrack();
      track.className = 'track';
      track.onclick = () => {state.targets[station.id] = state.targets[station.id] === level ? 0 : level; updateTrack(); render(); save();};
      heading.append(node('h2',station.name),track); card.append(heading,list);
      for (const item of stage.needs) {
        const row = node('li'), description = node('div');
        row.className = 'material';
        description.append(node('strong',item.name));
        if (item.fir) description.append(node('br'),node('small','Found in raid'));
        const amount = node('span','×' + item.qty.toLocaleString()); amount.className = 'amount';
        row.append(icon(item.id),description,amount); list.append(row);
      }
      if (!stage.needs.length) card.append(node('p','No materials required.'));
      if (stage.requires.length) card.append(node('p','Requires ' + stage.requires.join(', ')));
      el('gallery').append(card);
    }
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
