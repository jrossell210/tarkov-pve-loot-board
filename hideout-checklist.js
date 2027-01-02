const storageKey = 'loot-board-hideout-checklist-v1';
const el = id => document.getElementById(id);
const node = (tag, text = '') => Object.assign(document.createElement(tag), {textContent: text});

function numeric(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
}
function materialKey(item) {
  return item.id + (item.fir ? '-fir' : '');
}
function duration(seconds) {
  const value = Math.max(0, Math.ceil(seconds));
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  if (hours) return hours + ' h' + (minutes ? ' ' + minutes + ' min' : '');
  if (minutes) return minutes + ' min';
  return value + ' s';
}
function button(text, action, className = 'track') {
  const btn = node('button', text);
  btn.type = 'button';
  btn.className = className;
  btn.onclick = action;
  return btn;
}
function quantityInput(value, label, onChange) {
  const input = node('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.value = numeric(value);
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => onChange(numeric(input.value)));
  input.addEventListener('change', () => { input.value = numeric(input.value); });
  return input;
}
function icon(id) {
  const img = node('img');
  img.className = 'item-icon';
  img.alt = '';
  img.loading = 'lazy';
  img.width = img.height = 56;
  img.src = 'assets/hideout-icons/' + id + '.webp';
  return img;
}
function readState() {
  let state;
  try {state = JSON.parse(localStorage.getItem(storageKey));} catch {}
  if (!state || typeof state !== 'object' || Array.isArray(state)) state = {};
  for (const group of ['built','targets','have','jobs','qualifications','finishes','posters','installedReceipts']) {
    if (!state[group] || typeof state[group] !== 'object' || Array.isArray(state[group])) state[group] = {};
  }
  state.lighting ||= 'off';
  state.night = !!state.night;
  return state;
}

async function start() {
  const response = await fetch('assets/hideout-checklist.json');
  if (!response.ok) throw Error('Checklist unavailable');
  const stations = await response.json();
  const byId = new Map(stations.map(station => [station.id, station]));
  const byName = new Map(stations.map(station => [station.name.toLowerCase(), station]));
  const state = readState();
  const panel = el('panel');
  let selected = null;
  let preview = null;
  let mode = 'overview';
  let scene;
  let controls;
  const builtLevel = station => numeric(state.built[station.id]);
  const nextStage = station => station.levels.find(stage => stage.level > builtLevel(station));
  const owned = item => numeric(state.have[materialKey(item)]);
  function prerequisite(text) {
    const match = /^(.*) (\d+)$/.exec(text);
    const name = match ? match[1] : text;
    const required = match ? Number(match[2]) : 1;
    const station = byName.get(name.toLowerCase());
    const current = station ? builtLevel(station) : numeric(state.qualifications[name]);
    return {name, required, current, station, met: current >= required};
  }
  function ready(stage) {
    return !!stage && stage.needs.every(item => owned(item) >= item.qty) &&
      stage.requires.every(text => prerequisite(text).met);
  }
  function jobFor(station) {
    const job = state.jobs[station.id];
    return job && job.level === nextStage(station)?.level && Number.isFinite(job.end) ? job : null;
  }
  function labelFor(station) {
    const job = jobFor(station);
    if (job) return job.end <= Date.now() ? 'Ready to install' : 'Under construction';
    const level = builtLevel(station);
    if (level) return 'Level ' + level;
    return ready(nextStage(station)) ? 'Ready to construct' : 'Locked';
  }
  function save() {
    try {localStorage.setItem(storageKey, JSON.stringify(state));}
    catch {el('status').textContent = 'Progress is available for this visit. Browser storage is full or disabled.';}
  }
  let previewLighting = null;
  function updateWorld() {
    state.status = {};
    const visibleStations = {};
    for (const station of stations) {
      const job = jobFor(station);
      const first = station.levels.find(stage => stage.level === 1);
      // Trader and skill requirements remain editable inside an available station.
      visibleStations[station.id] = !!(builtLevel(station) || job || first?.requires.every(text => {
        const requirement = prerequisite(text);
        return !requirement.station || requirement.met;
      }));
      let status = builtLevel(station) ? 'built' : 'locked';
      if (job ? job.end <= Date.now() : ready(nextStage(station))) status = 'ready';
      state.status[station.id] = status;
    }
    controls?.update();
    scene?.update({...state, visibleStations, lighting:previewLighting || state.lighting});
  }
  function setMode(value) {
    mode = value;
    document.body.dataset.mode = mode;
    scene?.setMode(mode);
    el('walk').textContent = mode === 'walk' ? 'Return to overview' : 'Enter hideout';
    el('walk').setAttribute('aria-pressed', mode === 'walk');
    el('mode-hint').textContent = mode === 'walk'
      ? 'WASD to move · Mouse or ← → to turn · E to interact · L for list · Esc for overview'
      : 'WASD to pan · Scroll to zoom · Select a station';
  }
  function openStation(id) {
    selected = byId.get(id);
    if (!selected) return;
    if (document.pointerLockElement) document.exitPointerLock();
    // On foot the interaction opens the next requirement immediately.
    preview = (mode === 'walk' || !builtLevel(selected) || jobFor(selected)) ? nextStage(selected) : null;
    stationPanel();
    scene?.inspectStation?.(id);
    if (!panel.open) panel.showModal();
  }
  el('close').onclick = () => panel.close();
  panel.addEventListener('close', () => {
    selected = preview = null;
    scene?.releaseInspection?.();
    setMode('overview');
  });
  el('walk').onclick = () => setMode(mode === 'walk' ? 'overview' : 'walk');
  function showView(shopping) {
    if (shopping) { controls?.closeRoomPreview(); setMode('overview'); }
    document.body.dataset.view = shopping ? 'shopping' : 'scene';
    el('catalog').hidden = shopping;
    el('basket').hidden = !shopping;
    el('browse').setAttribute('aria-pressed', !shopping);
    el('shopping').setAttribute('aria-pressed', shopping);
    if (!shopping) requestAnimationFrame(() => scene?.resize());
  }
  el('browse').onclick = () => showView(false);
  el('shopping').onclick = () => showView(true);
  el('shopping').title = 'My shopping list (L)';
  el('shopping').setAttribute('aria-keyshortcuts','L');
  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 'l' || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        panel.open || event.target.closest('input, textarea, select, [contenteditable=true]')) return;
    event.preventDefault();
    showView(el('basket').hidden);
    (el('basket').hidden ? el('shopping') : el('browse')).focus();
  });

  function benefits(detail, stage) {
    if (!stage) return;
    if (stage.description) detail.append(node('p',stage.description));
    if (Array.isArray(stage.bonuses)) {
      for (const bonus of stage.bonuses) if (typeof bonus === 'string') detail.append(node('p',bonus));
    }
    if (stage.products.length) {
      const crafts = node('details');
      crafts.append(node('summary','Crafts unlocked (' + stage.products.length + ')'));
      const list = node('ul');
      for (const name of stage.products) list.append(node('li',name));
      crafts.append(list);
      detail.append(crafts);
    }
  }
  function refresh() {
    updateWorld();
    renderShopping();
    if (selected) stationPanel();
    save();
  }
  function startConstruction(station, stage) {
    if (jobFor(station) || stage !== nextStage(station) || !ready(stage)) return;
    const spent = {};
    for (const item of stage.needs) {
      const id = materialKey(item);
      state.have[id] = owned(item) - item.qty;
      spent[id] = (spent[id] || 0) + item.qty;
    }
    state.jobs[station.id] = {level:stage.level, end:Date.now() + numeric(stage.seconds) * 1000, spent};
    if (state.targets[station.id] === stage.level) delete state.targets[station.id];
    refresh();
  }
  function install(station) {
    const job = jobFor(station);
    if (!job || job.end > Date.now()) return;
    state.built[station.id] = job.level;
    state.installedReceipts[station.id + ':' + job.level] = job.spent || {};
    delete state.jobs[station.id];
    preview = null;
    refresh();
  }
  function refund(spent) {
    for (const [id, amount] of Object.entries(spent || {})) state.have[id] = numeric(state.have[id]) + numeric(amount);
  }
  function usesInstalledLevel(station, level) {
    return stations.some(other => {
      if (other === station) return false;
      const installedOrPending = jobFor(other)?.level || builtLevel(other);
      return other.levels.some(stage => stage.level <= installedOrPending && stage.requires.some(text => {
        const requirement = prerequisite(text);
        return requirement.station === station && requirement.required >= level;
      }));
    });
  }
  function stationPanel() {
    const station = selected;
    const level = builtLevel(station);
    const next = nextStage(station);
    const job = jobFor(station);
    const detail = el('detail');
    const title = node('h2',station.name);
    title.id = 'station-name';
    const stationImage = node('img');
    stationImage.alt = '';
    stationImage.src = 'assets/station-icons/' + station.id + '-icon.png';
    title.prepend(stationImage);
    const phase = node('p',labelFor(station));
    phase.className = 'phase';
    phase.dataset.status = state.status?.[station.id] || 'locked';
    detail.replaceChildren(title,phase);
    if (job) {
      const done = job.end <= Date.now();
      detail.append(node('h3','Level ' + job.level));
      if (!done) {
        const time = node('p',duration((job.end - Date.now()) / 1000) + ' remaining');
        time.dataset.countdown = 'true';
        detail.append(time);
      }
      const complete = button('Install level ' + job.level, () => install(station), 'track build-action');
      complete.disabled = !done;
      detail.append(complete);
      detail.append(button('Cancel construction', () => {
        refund(job.spent);
        delete state.jobs[station.id];
        preview = next;
        refresh();
      }));
      return;
    }
    if (!preview) {
      const current = station.levels.find(stage => stage.level === level);
      detail.append(node('h3','Current level ' + level));
      benefits(detail,current);
      if (next) detail.append(button('View level ' + next.level + ' requirements', () => {preview = next; stationPanel();},'track build-action'));
      else detail.append(node('p','Fully upgraded'));
      if (current) {
        const undo = button('Undo last level', () => {
          if (usesInstalledLevel(station,level)) return;
          const receipt = station.id + ':' + level;
          refund(state.installedReceipts[receipt]);
          delete state.installedReceipts[receipt];
          state.built[station.id] = level - 1;
          preview = level === 1 ? current : null;
          refresh();
        });
        undo.disabled = usesInstalledLevel(station,level);
        if (undo.disabled) undo.title = 'Another installed or active upgrade requires this level.';
        detail.append(undo);
      }
      return;
    }
    const stage = preview;
    const selector = node('select');
    selector.className = 'station-level';
    selector.setAttribute('aria-label', station.name + ' upgrade level');
    for (const row of station.levels) selector.add(new Option('Level ' + row.level,row.level,false,row === stage));
    selector.onchange = () => {preview = station.levels.find(row => row.level === Number(selector.value)); stationPanel();};
    detail.append(selector,node('h3','Construction requirements'));
    const list = node('ul'), markers = [];
    const prepare = button((level ? 'Upgrade to level ' : 'Construct level ') + stage.level, () => startConstruction(station,stage),'track build-action');
    const onInventory = () => {
      prepare.disabled = next !== stage || !ready(stage);
      updateWorld();
      phase.textContent = labelFor(station);
      phase.dataset.status = state.status[station.id];
      for (const update of markers) update();
      renderShopping();
      save();
    };
    for (const item of stage.needs) {
      const row = node('li'), description = node('div');
      row.className = 'material';
      description.append(node('strong',item.name));
      if (item.fir) description.append(node('br'),node('small','Found in raid'));
      const amount = node('span','×' + item.qty.toLocaleString());
      amount.className = 'amount';
      const count = node('label','Owned '); count.className = 'material-owned';
      count.append(quantityInput(owned(item),item.name + ' owned',value => {
        state.have[materialKey(item)] = value;
        onInventory();
      }));
      const mark = () => {row.classList.toggle('met', owned(item) >= item.qty);};
      mark(); markers.push(mark);
      row.append(icon(item.id),description,amount,count);
      list.append(row);
    }
    detail.append(list);
    if (!stage.needs.length) detail.append(node('p','No materials required.'));
    if (stage.requires.length) {
      const prerequisites = node('ul');
      for (const text of stage.requires) {
        const req = prerequisite(text), entry = node('li');
        entry.className = 'requirement';
        const label = node('span');
        const mark = () => {
          const met = prerequisite(text).met;
          entry.classList.toggle('met',met);
          label.textContent = (met ? '✓ ' : '○ ') + text;
        };
        mark(); markers.push(mark);
        entry.append(label);
        if (!req.station) {
          const field = node('label','Your level ');
          field.append(quantityInput(req.current,req.name + ' current level',value => {
            state.qualifications[req.name] = value;
            onInventory();
          }));
          entry.append(field);
        }
        prerequisites.append(entry);
      }
      detail.append(node('h3','Prerequisites'),prerequisites);
    }
    detail.append(node('p','Construction time · ' + (stage.seconds ? duration(stage.seconds) : 'Instant')));
    benefits(detail,stage);
    const actions = node('div'); actions.className = 'actions';
    const tracked = state.targets[station.id] === stage.level;
    actions.append(button(tracked ? 'Untrack materials' : 'Track materials', () => {
      if (tracked) delete state.targets[station.id];
      else state.targets[station.id] = stage.level;
      refresh();
    }));
    prepare.disabled = stage !== next || !ready(stage);
    actions.append(prepare);
    if (level) actions.append(button('Current level', () => {preview = null; stationPanel();}));
    detail.append(actions);
  }

  function renderShopping() {
    const totals = new Map();
    const prereqs = el('prereqs').querySelector('div');
    prereqs.replaceChildren();
    let count = 0;
    for (const station of stations) {
      const stage = station.levels.find(row => row.level === state.targets[station.id]);
      if (!stage) continue;
      count++;
      const target = station.name + ' ' + stage.level;
      prereqs.append(node('p',target + ' · ' + (stage.requires.join(', ') || 'No prerequisites')));
      for (const item of stage.needs) {
        const id = materialKey(item);
        if (!totals.has(id)) totals.set(id,{id, item, qty:0, uses:[]});
        const entry = totals.get(id);
        entry.qty += item.qty;
        entry.uses.push(target + ' ×' + item.qty.toLocaleString());
      }
    }
    el('shopping').textContent = count ? 'My shopping list (' + count + ')' : 'My shopping list';
    el('prereqs').hidden = !count;
    const list = el('list');
    list.replaceChildren();
    function summary() {
      const outstanding = [...totals.values()].filter(entry => numeric(state.have[entry.id]) < entry.qty).length;
      el('status').textContent = count ? count + (count === 1 ? ' upgrade' : ' upgrades') + ' · ' + outstanding + ' item types left' : 'Track an upgrade from its station to add materials.';
    }
    for (const entry of [...totals.values()].sort((a,b) => a.item.name.localeCompare(b.item.name))) {
      const row = node('li'), check = node('input'), info = node('div'), sub = node('small');
      row.className = 'row';
      check.type = 'checkbox';
      check.setAttribute('aria-label','Collected all ' + entry.item.name);
      const name = node('strong',entry.item.name + (entry.item.fir ? ' · Found in raid' : ''));
      const amount = node('span','×' + entry.qty.toLocaleString()); amount.className = 'amount';
      name.append(amount); info.append(name,sub);
      const label = node('label','Have ');
      const input = quantityInput(state.have[entry.id],entry.item.name + ' already collected',setHave);
      label.append(input);
      function updateRow() {
        const left = Math.max(0,entry.qty - numeric(state.have[entry.id]));
        row.classList.toggle('done',!left);
        row.hidden = !left && !!state.missing && document.activeElement !== input;
        check.checked = !left;
        sub.textContent = 'Need ' + left.toLocaleString() + ' more · ' + entry.uses.join(', ');
      }
      function setHave(value) {
        state.have[entry.id] = value;
        updateRow(); summary(); updateWorld(); save();
      }
      input.addEventListener('blur',() => requestAnimationFrame(updateRow));
      check.onchange = () => {
        input.value = check.checked ? entry.qty : 0;
        setHave(Number(input.value));
      };
      row.append(check,icon(entry.item.id),info,label); list.append(row);
      updateRow();
    }
    summary();
  }
  el('missing').checked = !!state.missing;
  el('missing').onchange = () => {state.missing = el('missing').checked; renderShopping(); save();};
  scene = window.createHideoutScene(el('overview'), stations, {
    open:openStation,
    exit:() => {if (!panel.open) setMode('overview');}
  });
  controls = window.createHideoutControls(el('toolbar'), stations, state, () => {updateWorld(); save();}, {
    enterRoomPreview(surface, station) { scene.previewFinish(surface, station); requestAnimationFrame(scene.resize); },
    exitRoomPreview() { scene.endFinishPreview(); requestAnimationFrame(scene.resize); },
    setPreviewLighting(value) { previewLighting = value; scene.update(value ? {...state,lighting:value} : state); }
  });
  setMode('overview');
  showView(false);
  renderShopping();
  updateWorld();

  const completed = new Map();
  setInterval(() => {
    let changed = false;
    for (const [id, job] of Object.entries(state.jobs)) {
      if (job.end <= Date.now() && completed.get(id) !== job.end) {
        completed.set(id,job.end);
        changed = true;
      }
    }
    if (changed) {
      updateWorld();
      if (selected && jobFor(selected)) stationPanel();
    }
    const counter = panel.querySelector('[data-countdown]');
    if (counter && selected && jobFor(selected)) counter.textContent = duration((jobFor(selected).end - Date.now()) / 1000) + ' remaining';
  },1000);
  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    Object.assign(state,readState());
    if (selected && preview) preview = nextStage(selected) || null;
    el('missing').checked = !!state.missing;
    updateWorld(); renderShopping();
    if (selected) stationPanel();
  });
}

start().catch(error => {
  console.error(error);
  el('basket').hidden = false;
  el('status').textContent = 'Could not load the hideout. Refresh to try again.';
});
