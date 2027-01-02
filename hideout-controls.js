/* Hideout environment and decoration editor. The renderer consumes the same state. */
(function () {
  'use strict';
  const lighting = [
    {id:'off', name:'Lights off', icon:'off'},
    {id:'candles', name:'Candles', icon:'candle', station:'illumination', level:1},
    {id:'bulbs', name:'Incandescent', icon:'bulb', station:'illumination', level:2},
    {id:'tubes', name:'Fluorescent', icon:'tube', station:'illumination', level:3},
    {id:'decor', name:'String lights', icon:'string', station:'christmas-tree', level:1}
  ];
  const endings = ['Survivor','Savior','Fallen','Debtor'];
  const originalIds={walls:'wall_default',floor:'floor_default',ceiling:'ceiling_default'};
  // Menu order from the user's three captures. Unseen numbers are intentionally omitted.
  const captureTiles={
    walls:[1,2,3,4,5,6,7,8,9,10,11,12,14,15,17,19,20,21,22,23,24,25,26,27,28],
    floor:[1,2,3,4,5,6,7,8,9,10,11,12,15,16,18,19,20,21,22,23,24,25,26,27],
    ceiling:[1,2,3,4,5,6,7,8,9,11,14,15,16,17,18,19,20,21,22,23,24,25]
  };
  const tabNames = {walls:'Walls',floor:'Floor',ceiling:'Ceiling',posters:'Posters'};
  const paths = {
    night:'<path d="M2 12c3-4 6-6 10-6s7 2 10 6c-3 4-6 6-10 6s-7-2-10-6Z"/><path d="M14 9a3.5 3.5 0 1 0 1 5 3.7 3.7 0 0 1-1-5Z"/>',
    off:'<circle cx="12" cy="12" r="8"/><path d="m6 18 12-12"/>',
    candle:'<path d="M9 12h6v8H9zM7 21h10M11 10c-3-3 1-5 2-8 2 4 3 6-1 8"/>',
    bulb:'<path d="M9 16c0-3-3-3-3-7a6 6 0 1 1 12 0c0 4-3 4-3 7zM9 19h6m-5 3h4"/>',
    tube:'<path d="m4 15 11-11 5 5L9 20zM4 13l-2 2m4 0-2 2M17 4l2-2m0 4 2-2"/>',
    string:'<path d="M2 4q10 8 20 0M5 7v4m7-2v6m7-8v4"/><circle cx="5" cy="13" r="1.5"/><circle cx="12" cy="17" r="1.5"/><circle cx="19" cy="13" r="1.5"/>',
    finishes:'<path d="m4 17 9-12 5 4-9 12H4zM10 9l5 4m-3 7h9"/>',
    lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    walls:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v6m6 0v5m-6 0v5"/>',
    floor:'<path d="m2 15 10-9 10 9-10 6zM6 12l10 6m-5-11 10 8"/>',
    ceiling:'<path d="M3 7h18v3H3zm4 3v6m10-6v6m-12 3h14"/>',
    posters:'<rect x="5" y="2" width="14" height="20" rx="1"/><path d="m7 17 4-5 3 3 3-5"/>',
    undo:'<path d="m8 4-5 5 5 5M4 9h9a6 6 0 0 1 0 12"/>'
  };
  function element(tag,className,text) {
    const el=document.createElement(tag);
    if(className) el.className=className;
    if(text) el.textContent=text;
    return el;
  }
  function icon(name) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML=paths[name];
    return svg;
  }
  function button(className,label,action) {
    const btn=element('button',className);
    btn.type='button';
    if(label) btn.setAttribute('aria-label',label);
    btn.addEventListener('click',action);
    return btn;
  }
  window.createHideoutControls=function(container,stations,state,onChange,preview={}) {
    const levels=()=>state.built || {};
    const canLight=option=>!option.station || Number(levels()[option.station] || 0)>=option.level;
    state.finishes ||= {};
    state.posters ||= {};
    const bays=[{id:'stash',name:'Stash',slots:1},{id:'shooting-range',name:'Shooting Range',slots:2}];
    let bay=bays[0], slot=0, tab='walls';
    let catalog=null, loading=false, failed=false;
    const dock=element('div','hc-dock');
    dock.setAttribute('role','group');
    dock.setAttribute('aria-label','Hideout environment');
    container.append(dock);
    const changed=()=>{onChange(); update();};
    function tool(name,iconName,action) {
      const btn=button('hc-tool',name,action);
      btn.append(icon(iconName),element('span','hc-tool-text',name));
      return btn;
    }
    const night=tool('Night vision','night',()=>{state.night=!state.night;changed();});
    const lightWrap=element('div','hc-light-wrap');
    const lightMenu=element('div','hc-light-menu');
    const lightTrigger=tool('Lighting','bulb',()=>setExpanded(true));
    lightTrigger.setAttribute('aria-controls','hc-light-options');
    lightMenu.id='hc-light-options';
    function setExpanded(open) {
      lightMenu.hidden=!open;
      lightTrigger.setAttribute('aria-expanded',String(open));
    }
    setExpanded(false);
    lightWrap.append(lightTrigger,lightMenu);
    lightWrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse') setExpanded(true);});
    lightWrap.addEventListener('pointerleave',()=>{if(!lightWrap.matches(':focus-within'))setExpanded(false);});
    lightWrap.addEventListener('focusin',()=>setExpanded(true));
    lightWrap.addEventListener('focusout',e=>{if(!lightWrap.contains(e.relatedTarget)) setExpanded(false);});
    // On touch the focus stays on a tapped button until another page control is used.
    document.addEventListener('pointerdown',e=>{if(!lightWrap.contains(e.target)) setExpanded(false);});
    lightWrap.addEventListener('keydown',e=>{if(e.key==='Escape' && !lightMenu.hidden){
      e.preventDefault(); e.stopPropagation(); lightTrigger.focus(); setExpanded(false);
    }});
    const lightButtons=lighting.map(option=>{
      const b=button('hc-light-option',option.name,()=>{
        if(!canLight(option))return;
        state.lighting=option.id;changed();lightTrigger.focus();setExpanded(false);
      });
      const lightIcon=icon(option.icon), name=element('span','',option.name);
      const lock=element('span','hc-lock');lock.append(icon('lock'));
      b.append(lightIcon,name,lock);lightMenu.append(b);
      return b;
    });
    const shell=container.closest('.scene-shell') || container.parentElement;
    const dialog=element('aside','hc-dialog');
    dialog.hidden=true;
    dialog.setAttribute('aria-labelledby','hc-heading');
    shell.append(dialog);
    let comparing=false, roomOnly=false;
    function showInspector(visible){
      roomOnly=!visible;
      dialog.hidden=!visible;
      shell.classList.toggle('hc-room-only',roomOnly);
      roomToggle.hidden=visible;
      if(visible) title.focus({preventScroll:true});
      else roomToggle.focus({preventScroll:true});
    }
    function closeRoomPreview(){
      if(!comparing)return false;
      comparing=false;roomOnly=false;dialog.hidden=true;roomToggle.hidden=true;
      shell.classList.remove('hc-editing','hc-room-only');
      preview.setPreviewLighting?.(null);
      preview.exitRoomPreview?.();
      edit.focus({preventScroll:true});
      return true;
    }
    function enterRoom(){
      if(!levels()[bay.id]){bay=bays.find(place=>levels()[place.id]>0) || bays[0];slot=0;}
      setExpanded(false);
      if(!comparing){
        comparing=true;shell.classList.add('hc-editing');
        // Give new hideouts a lit material inspection without changing owned station levels.
        previewLamp.value=state.lighting==='off'?'tubes':'installed';
        preview.setPreviewLighting?.(previewLamp.value==='installed'?null:previewLamp.value);
      }
      renderEditor();showInspector(true);
      preview.enterRoomPreview?.(tab,tab==='posters'?bay.id:null);
      if(!catalog && !loading) loadCatalog();
    }
    const edit=tool('Customize','finishes',enterRoom);
    edit.title='Compare finishes in the room';
    dock.append(night,lightWrap,edit);
    const roomToggle=button('hc-room-toggle','Compare finishes',()=>{
      showInspector(true);preview.enterRoomPreview?.(tab,tab==='posters'?bay.id:null);
    });
    roomToggle.append(icon('finishes'),element('span','','Compare finishes'));
    roomToggle.hidden=true;shell.append(roomToggle);
    const title=element('h2','','Compare finishes');title.id='hc-heading';title.tabIndex=-1;
    const heading=element('div','hc-dialog-head');
    const close=button('hc-close','Close customization',closeRoomPreview);
    close.title='Close customization';close.append(icon('close'));heading.append(title,close);
    const toolsRow=element('div','hc-preview-tools');
    const lightField=element('label','hc-field','Preview lighting');
    const previewLamp=element('select');previewLamp.setAttribute('aria-label','Preview lighting');
    function labelLights(){
      const installed=lighting.find(lamp=>lamp.id===state.lighting);
      const value=previewLamp.value || 'installed';
      previewLamp.replaceChildren(new Option('Installed · '+(installed?.name || 'Lights off'),'installed'));
      for(const lamp of lighting)previewLamp.add(new Option(lamp.name+' · Preview',lamp.id));
      previewLamp.value=value;
    }
    labelLights();
    previewLamp.onchange=()=>{
      preview.setPreviewLighting?.(previewLamp.value==='installed'?null:previewLamp.value);
    };
    lightField.append(previewLamp);
    const roomButton=button('hc-show-room','View in room',()=>showInspector(false));
    roomButton.textContent='View in room';toolsRow.append(lightField,roomButton);
    const tabs=element('div','hc-tabs');
    tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Customization category');
    const tabButtons={};
    for(const [id,label] of Object.entries(tabNames)){
      const btn=button('hc-tab',label,()=>{
        tab=id;renderEditor();
        preview.enterRoomPreview?.(tab,tab==='posters'?bay.id:null);
      });
      btn.append(icon(id),element('span','',label));tabs.append(btn);tabButtons[id]=btn;
    }
    const content=element('div','hc-content');
    dialog.append(heading,toolsRow,tabs,content);
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape' || !comparing || document.querySelector('dialog[open]'))return;
      if(e.target?.matches?.('select:open'))return;
      e.preventDefault();e.stopImmediatePropagation();closeRoomPreview();
    },true);
    async function loadCatalog(){
      loading=true;failed=false;
      if(comparing && !roomOnly) renderEditor();
      try{
        const response=await fetch('assets/hideout-finishes.json');
        if(!response.ok) throw new Error('Catalog unavailable');
        const data=await response.json();
        for(const group of ['walls','floor','ceiling']){
          if(!Array.isArray(data[group])) throw new Error('Invalid finish catalog');
        }
        catalog=data;
        let initialized=false;
        for(const group of Object.keys(originalIds)){
          const original=originalFinish(group);
          const saved=state.finishes[group];
          if(original && !catalog[group].some(entry=>entry.src && entry.src===saved)){
            state.finishes[group]=original.src;
            initialized=true;
          }
        }
        if(initialized) changed();
      }catch{
        failed=true;
      }finally{
        loading=false;
        if(comparing && !roomOnly) renderEditor();
      }
    }
    function originalFinish(group){
      return catalog?.[group]?.find(entry=>entry.id===originalIds[group] && entry.src);
    }
    function refGallery(group){
      const details=element('details','hc-reference-section');
      details.append(element('summary','','In-game reference images'));
      const numbered=element('div','hc-numbered');
      const category=group==='walls'?'Wall':tabNames[group];
      captureTiles[group].forEach((number,index)=>{
        const tile=element('figure','hc-number');
        const preview=element('span','hc-tile');
        preview.style.backgroundImage='url("assets/hideout-references/'+group+'.png")';
        preview.style.backgroundPosition=(index%5*25)+'% '+(Math.floor(index/5)*25)+'%';
        tile.append(preview,element('figcaption','',category+' '+number));
        numbered.append(tile);
      });
      details.append(element('p','hc-note','Locks and selections are shown as captured.'),numbered);
      const gallery=element('div','hc-rewards');
      for(const ending of endings){
        const item=element('figure','hc-reward');
        const img=element('img');
        img.loading='lazy';img.src='assets/story/'+ending.toLowerCase()+'/'+group+'.webp';
        img.alt=ending+' '+group+' in-game reward preview';
        item.append(img,element('figcaption','',ending));gallery.append(item);
      }
      details.append(element('h3','','Story reward previews'),gallery);
      return details;
    }
    function choice(label,src,thumb,selected,disabled,apply){
      const b=button('hc-choice',label,apply);
      b.dataset.choice=src;
      b.setAttribute('aria-pressed',String(selected));
      b.disabled=disabled;
      const img=element('img');
      img.alt='';img.loading='lazy';img.src=thumb || src;
      b.append(img,element('span','hc-choice-name',label));
      if(selected)b.append(icon('check'));
      return b;
    }
    function flush(){
      const key=document.activeElement?.dataset.choice;
      changed();renderEditor();
      if(key) [...content.querySelectorAll('[data-choice]')].find(btn=>btn.dataset.choice===key)?.focus({preventScroll:true});
    }
    function surfaceEditor(){
      const group=tab;
      const grid=element('div','hc-choices');
      if(failed){
        const retry=button('hc-action','Retry loading finishes',loadCatalog);
        retry.textContent='Retry';content.append(element('p','hc-note','Could not load the finish catalog.'),retry);
      }else if(!catalog){
        content.append(element('p','hc-note','Loading finishes…'));
      }else{
        const options=catalog[group].filter(entry=>entry && typeof entry.src==='string' && entry.src.length);
        if(!options.length)content.append(element('p','hc-note','No extracted textures are available for this surface.'));
        for(const entry of options){
          const name=entry.name || String(entry.id);
          grid.append(choice(name,entry.src,entry.thumb,state.finishes[group]===entry.src,false,()=>{
            state.finishes[group]=entry.src;flush();
          }));
        }
        content.append(grid);
      }
      const original=originalFinish(group);
      if(original && state.finishes[group]!==original.src){
        const reset=button('hc-action','Restore original '+group,()=>{state.finishes[group]=original.src;flush();});
        reset.textContent='Restore original '+group;content.append(reset);
      }
      content.append(refGallery(group));
    }
    function posterEditor(){
      const fields=element('div','hc-fields');
      const stationLabel=element('label','hc-field','Station');
      const select=element('select');select.setAttribute('aria-label','Station');
      for(const place of bays){
        const used=(state.posters[place.id]||[]).filter(Boolean).length;
        select.add(new Option(place.name+' · '+used+'/'+place.slots+(levels()[place.id]?'':' · Locked'),place.id,false,place.id===bay.id));
      }
      select.onchange=()=>{bay=bays.find(place=>place.id===select.value);slot=0;renderEditor();preview.enterRoomPreview?.(tab,bay.id);content.querySelector('select').focus();};
      stationLabel.append(select);fields.append(stationLabel);
      const slotLabel=element('label','hc-field','Poster slot');
      const slotSelect=element('select');slotSelect.setAttribute('aria-label','Poster slot');
      const posters=Array.isArray(state.posters[bay.id])?state.posters[bay.id]:[];
      for(let i=0;i<bay.slots;i++){
        slotSelect.add(new Option('Slot '+(i+1)+(posters[i]?' · Occupied':' · Empty'),String(i),false,i===slot));
      }
      slotSelect.onchange=()=>{slot=Number(slotSelect.value);renderEditor();content.querySelectorAll('select')[1].focus();};
      slotLabel.append(slotSelect);fields.append(slotLabel);content.append(fields);
      const available=Number(levels()[bay.id] || 0)>0;
      if(!available) content.append(element('p','hc-note','Build '+bay.name+' level 1 to hang a poster here.'));
      function setPoster(src){
        const next=posters.slice(0,bay.slots);next[slot]=src;
        while(next.length && !next[next.length-1])next.pop();
        state.posters[bay.id]=next;flush();
      }
      const grid=element('div','hc-poster-choices');
      for(const ending of endings){
        const src='assets/story/'+ending.toLowerCase()+'/poster.webp';
        grid.append(choice(ending+' poster',src,src,posters[slot]===src,!available,()=>setPoster(src)));
      }
      content.append(grid);
      if(posters[slot]){
        const remove=button('hc-action','Remove poster from slot '+(slot+1),()=>setPoster(null));
        remove.textContent='Remove poster';content.append(remove);
      }
    }
    function renderEditor(){
      for(const [id,btn] of Object.entries(tabButtons))btn.setAttribute('aria-pressed',String(id===tab));
      content.replaceChildren();
      if(tab==='posters')posterEditor();
      else surfaceEditor();
    }
    function update(){
      const current=lighting.find(option=>option.id===state.lighting);
      if(!current || !canLight(current)){
        state.lighting='off';
        onChange();
      }
      if(comparing && previewLamp.options[0].textContent!=='Installed · '+(lighting.find(lamp=>lamp.id===state.lighting)?.name || 'Lights off')) labelLights();
      night.setAttribute('aria-pressed',String(!!state.night));
      night.title=state.night?'Disable night vision':'Enable night vision';
      lightTrigger.title='Lighting · '+(lighting.find(option=>option.id===state.lighting)?.name || 'Lights off');
      lighting.forEach((option,i)=>{
        const b=lightButtons[i],available=canLight(option);
        b.setAttribute('aria-disabled',String(!available));b.setAttribute('aria-pressed',String(state.lighting===option.id));
        b.querySelector('.hc-lock').hidden=available;
        const prerequisite=stations.find(s=>s.id===option.station)?.name;
        const tooltip=available?option.name:option.name+' · Requires '+prerequisite+' level '+option.level;
        b.title=tooltip;b.setAttribute('aria-label',tooltip);
      });
    }
    if(!lighting.some(option=>option.id===state.lighting && canLight(option)))state.lighting='off';
    update();
    loadCatalog();
    return {update,closeRoomPreview};
  };
})();
