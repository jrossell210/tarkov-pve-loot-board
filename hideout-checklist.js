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
  for (const station of stations) {
    const label = node('label', station.name);
    const select = node('select');
    select.setAttribute('aria-label', station.name);
    select.add(new Option('Skip this station', ''));
    for (const stage of station.levels) select.add(new Option('Build level ' + stage.level, stage.level));
    select.value = state.targets[station.id] || '';
    select.onchange = () => { state.targets[station.id] = Number(select.value); render(); save(); };
    label.append(select); el('stations').append(label);
  }
  el('picker').open = !Object.values(state.targets).some(Boolean);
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
        if (!totals.has(id)) totals.set(id, {id, name:item.name, fir:item.fir, qty:0, uses:[]});
        const entry = totals.get(id);
        entry.qty += item.qty; entry.uses.push(target + ' ×' + item.qty.toLocaleString());
      }
    }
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
      label.append(input); row.append(check,info,label); el('list').append(row);
    }
    el('status').textContent = count ? count + (count === 1 ? ' upgrade' : ' upgrades') + ' · ' + outstanding + ' item types left' : 'Select a station level above to start your list.';
  }
  render();
}
start().catch(() => { el('status').textContent = 'Could not load the checklist. Refresh to try again.'; });
