/* Original bunker geometry. Coordinates are metres; the Y axis points up. */
(() => {
  'use strict';
  const wings = [
    ['security','vents','air-filtering-unit','generator','solar-power','illumination','heating','water-collector','booze-generator'],
    ['workbench','weapon-rack','shooting-range','gear-rack','stash','scav-case','intelligence-center','bitcoin-farm','defective-wall'],
    ['medstation','lavatory','nutrition-unit','rest-space','library','gym','hall-of-fame','christmas-tree','cultist-circle']
  ];
  const icons = {
    security:'M5 11h14v10H5z M8 11V8a4 4 0 018 0v3 M12 15v3',
    vents:'M12 12c-7 0-7-7-2-8 3 0 4 4 2 8zm0 0c4-6 10-3 8 2-1 3-5 3-8-2zm0 0c3 6-2 11-6 7-2-3 0-6 6-7z',
    'air-filtering-unit':'M4 5h16v14H4z M7 8h10 M7 12h10 M7 16h10',
    generator:'M14 2L5 14h6l-1 8 9-13h-6z', 'solar-power':'M4 7h16l-3 10H2z M9 7l-3 10 M15 7l-3 10 M3 12h15 M9 18v3h6',
    illumination:'M8 15c0-2-3-3-3-7a7 7 0 0114 0c0 4-3 5-3 7z M9 18h6 M10 21h4',
    heating:'M12 2c1 5 7 6 7 13a7 7 0 01-14 0c0-4 3-6 4-8 0 4 2 5 3 5 2-3 1-7 0-10z',
    'water-collector':'M12 2s-7 9-7 13a7 7 0 0014 0c0-4-7-13-7-13z',
    'booze-generator':'M9 3h6 M10 3v7l-5 8q-1 3 3 3h8q4 0 3-3l-5-8V3 M8 16h8',
    workbench:'M4 12h16v3H4z M6 15v6 M18 15v6 M8 11V6h6V4h4v5h-5v2',
    'weapon-rack':'M4 20V4 M20 20V4 M4 8h16 M4 16h16 M8 6v4 M16 14v4',
    'shooting-range':'M12 3a9 9 0 100 18 9 9 0 000-18z M12 8a4 4 0 100 8 4 4 0 000-8z M12 1v5 M12 18v5 M1 12h5 M18 12h5',
    'gear-rack':'M12 8q4-1 2-4-2-3-4 0 M12 8v2L3 16v2h18v-2l-9-6',
    stash:'M3 7l9-4 9 4-9 5z M3 7v10l9 5 9-5V7 M12 12v10',
    'scav-case':'M3 8h18v12H3z M8 8V5h8v3 M3 12h18 M10 12v3h4v-3',
    'intelligence-center':'M3 4h18v13H3z M12 17v4 M7 21h10 M6 8h5 M6 11h8',
    'bitcoin-farm':'M4 3h16v18H4z M7 7h5 M7 12h5 M7 17h5 M16 7h1 M16 12h1 M16 17h1',
    'defective-wall':'M2 5h20v14H2z M6 5v6h7 M2 13h6 M18 5l-4 5 3 3-5 6',
    medstation:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',lavatory:'M4 12h16q0 7-8 7t-8-7z M10 19l-1 3h7l-2-3 M16 12V5h-4v2',
    'nutrition-unit':'M4 11h16v4a5 5 0 01-5 5H9a5 5 0 01-5-5z M2 11h20 M8 7V4 M12 8V3 M16 7V4',
    'rest-space':'M3 18v-9h4v4h14v7 M3 17h18 M9 13V8h9l3 5',
    library:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',
    gym:'M2 11v2 M5 7v10 M8 5v14 M8 12h8 M16 5v14 M19 7v10 M22 11v2',
    'hall-of-fame':'M7 4h10v5c0 7-10 7-10 0z M7 6H3q0 6 5 6 M17 6h4q0 6-5 6 M12 14v5 M8 21h8',
    'christmas-tree':'M12 2L6 9h3l-5 6h4l-4 4h16l-4-4h4l-5-6h3z M12 19v3',
    'cultist-circle':'M12 2l10 18H2z M12 8l4 8H8z'
  };
  const shell = '#434a47', steel = '#657275', dark = '#242c2b', timber = '#826549', brass = '#aa8357';
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const rgb = hex => {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) hex = '#62665f';
    const n = parseInt(hex.slice(1),16); return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];
  };
  function meshBuilder(materials){
    const batches = new Map(), faces = [];
    function face(points,color,material=0,portraitUV){
      const [a,b,c]=points, u=b.map((n,i)=>n-a[i]), v=c.map((n,i)=>n-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const len=Math.hypot(...normal)||1; for(let i=0;i<3;i++)normal[i]/=len;
      const surface=typeof color==='object'?color:null;
      const horizontal=Math.abs(normal[1])>.5;
      const src=surface && (portraitUV || (surface.kind==='walls'?!horizontal:horizontal)) ? surface.src : '';
      const tint=rgb(surface?.fallback||color);
      const meta=materials.get(src);
      const [tileU,tileV]=meta?.metersPerTile || [2,2];
      const [offsetU,offsetV]=meta?.uvOffset || [0,0];
      const uv=portraitUV || points.map(([x,y,z])=>{
        const [u,v]=horizontal ? [x,-z] : Math.abs(normal[0])>.5 ? [-z*Math.sign(normal[0]),-y] : [x*Math.sign(normal[2]),-y];
        return [u/(tileU||2)+offsetU,v/(tileV||2)-offsetV];
      });
      if(!batches.has(src))batches.set(src,[]);
      const triangles=batches.get(src);
      for(let i=1;i<points.length-1;i++)for(const k of [0,i,i+1])triangles.push(...points[k],...normal,...tint,material,...uv[k]);
      faces.push({points,color:tint,normal,material,src,uv});
    }
    function box(x,y,z,w,h,d,color,material=0){
      const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
      face([[a,y,c],[a,t,c],[b,t,c],[b,y,c]],color,material);
      face([[a,y,e],[b,y,e],[b,t,e],[a,t,e]],color,material);
      face([[a,y,c],[a,y,e],[a,t,e],[a,t,c]],color,material);
      face([[b,y,c],[b,t,c],[b,t,e],[b,y,e]],color,material);
      face([[a,t,c],[a,t,e],[b,t,e],[b,t,c]],color,material);
      if(material===4)face([[a,y,c],[b,y,c],[b,y,e],[a,y,e]],color,material);
    }
    function tube(x,y,z,r,h,color,n=12,tip=r,material=0){
      const cap=[];
      for(let i=0;i<n;i++){
        let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
        const p=[x+r*Math.cos(a),y,z+r*Math.sin(a)],q=[x+r*Math.cos(b),y,z+r*Math.sin(b)];
        const s=[x+tip*Math.cos(a),y+h,z+tip*Math.sin(a)],t=[x+tip*Math.cos(b),y+h,z+tip*Math.sin(b)];
        face([p,s,t,q],color,material);cap.push(s);
      }
      if(tip>0)face(cap.reverse(),color,material);
    }
    return {batches,faces,box,tube,face};
  }
  function fitouts(mesh,slot,level,posters){
    const {x,z,dir,id}=slot;
    const box=(dx,y,dz,w,h,d,c,m)=>mesh.box(x+dx,y,z+dz*dir,w,h,d,c,m);
    const tube=(dx,y,dz,r,h,c,n,tip,m)=>mesh.tube(x+dx,y,z+dz*dir,r,h,c,n,tip,m);
    const bench=(w=3,c=timber,h=1.05)=>{
      box(0,h,-.05,w,.13,1.15,c);for(const dx of [-w/2+.13,w/2-.13])for(const dz of [-.49,.41])box(dx,0,dz,.13,h,.13,steel);
      box(0,.27,-.1,w-.15,.08,.9,dark);
    };
    const crate=(dx,y,dz,w=1,c=timber)=>{
      box(dx,y,dz,w,.72*w,.72*w,'#5e4c3b');
      for(let j=0;j<4;j++){
        box(dx,y+(.025+j*.173)*w,dz+.35*w,.98*w,.161*w,.033*w,c);
        box(dx,y+.72*w,dz+(-.27+j*.18)*w,.98*w,.035*w,.165*w,c);
      }
      for(const n of [-.36,.36])box(dx+n*w,y+.015,dz,.055*w,.75*w,.77*w,'#777363');
      box(dx-.11*w,y+.25*w,dz+.382*w,.28*w,.18*w,.012*w,'#c6b991');
      for(const n of [0,1,2])box(dx+.04*w+n*.052*w,y+.44*w,dz+.382*w,.021*w,.09*w,.012*w,'#403e35');
    };
    const cabinet=(dx,w=1,h=1.7,c=shell)=>{
      box(dx,0,-.35,w,h,.9,c);
      for(let n=0;n<3;n++){box(dx,.12+n*(h-.2)/3,.112,w-.11,(h-.3)/3,.04,dark);box(dx,.22+n*(h-.2)/3,.146,.23,.055,.04,brass);}
    };
    const screen=(dx,y,dz,w=1,h=.65)=>{
      box(dx,y,dz,.15,.25,.14,steel);box(dx,y+.23,dz,w,h,.13,dark);box(dx,y+.3,dz+.07,w-.13,h-.14,.024,'#5d9d86',5);
    };
    // A stripped bay remains identifiable by its plinth and utility connections.
    box(0,-.01,0,5.4,.09,2.7,'#474b43',1);
    box(-2.08,.2,-1.12,.36,.51,.24,shell);
    for(let j=0;j<3;j++)box(-2.16+j*.09,0,-1.12,.035,.22,.04,brass);
    if(!level){
      for(let j=0;j<3;j++)box(-1.1+j*.3,.085,.18-j*.11,.45-j*.07,.055,.16,'#68665a');
      box(1.8,.09,-.65,.56,.25,.44,'#423e34');
    }else{
      switch(id){
      case 'security':box(0,0,-.62,2.5,2.6,.28,steel);box(0,.1,-.43,2.15,2.35,.13,'#546b62');box(.64,1,-.31,.28,.1,.13,brass);box(0,1.63,-.35,.9,.32,.04,dark);break;
      case 'vents':case 'air-filtering-unit':
        box(0,.1,-.04,3.5,1.28,1.22,steel);for(const dx of [-1,.25,1]){box(dx,.3,.6,.8,.86,.06,dark);for(let j=0;j<6;j++)box(dx,.36+j*.12,.65,.69,.04,.04,steel);}
        tube(-1.04,1.38,0,.34,.88,shell);tube(.95,1.38,0,.39,.52,shell);break;
      case 'generator':box(0,.12,0,3.65,.24,1.55,dark);box(-.65,.36,0,1.85,1.23,1.18,'#a9884f');for(let j=0;j<7;j++)box(-1.36+j*.21,.6,.62,.1,.59,.04,dark);box(1.05,.36,0,1.12,.98,1.1,steel);tube(1.28,1.34,0,.12,.73,dark);break;
      case 'solar-power':for(const dx of [-1,1]){box(dx,0,0,.16,1.06,.2,steel);box(dx,1,0,1.9,.1,1.97,'#456077');for(let j=0;j<4;j++)box(dx-.75+j*.5,1.105,0,.025,.015,1.93,steel);}break;
      case 'illumination':box(0,0,-.35,2.8,1.7,.48,shell);for(const dx of [-.8,0,.8]){box(dx,.5,-.06,.45,.8,.1,dark);box(dx,.72,.015,.28,.13,.08,brass);}box(0,2,-.2,2.1,.09,.14,'#eadba9',5);break;
      case 'heating':tube(0,0,0,.65,1.24,'#664b37');tube(0,1.2,0,.23,1.45,steel);box(0,.3,.58,.64,.42,.08,'#e7a05e',5);crate(1.4,.08,0,.85);break;
      case 'water-collector':case 'booze-generator':for(const dx of [-.95,.95]){tube(dx,.06,0,.6,1.46,id==='booze-generator'?'#997250':'#657d80');tube(dx,1.52,0,.61,.24,brass,12,.23);tube(dx,1.76,0,.12,.32,steel);}box(0,1.98,0,1.95,.1,.1,steel);break;
      case 'workbench':bench(3.8);box(0,1.2,-.5,3.45,1.12,.12,'#606957');
        for(let j=0;j<6;j++){
          const pos=-1.22+j*.48;
          box(pos,1.45,-.41,.075,.32+(j%3)*.08,.07,steel);
          box(pos,1.42,-.41,.11,.16,.085,j%2?'#75604b':'#56645e');
          box(pos,1.81+(j%3)*.08,-.41,.16,.11,.075,steel);
        }
        box(.9,1.18,.23,.52,.19,.35,steel);box(.7,1.36,.23,.13,.15,.33,'#363c39');
        box(1.08,1.36,.23,.14,.15,.33,'#363c39');box(.95,1.33,.23,.53,.057,.055,brass);
        crate(-.73,.36,-.07,.6);break;
      case 'weapon-rack':case 'gear-rack':box(0,.1,-.45,3.7,2,.17,shell);for(let j=0;j<6;j++){box(-1.45+j*.58,.55,-.29,.09,1.35,.12,steel);box(-1.45+j*.58,.94,-.17,.29,.18,.21,brass);}break;
      case 'shooting-range':bench(2.6);for(const dx of [-1.3,0,1.3]){box(dx,.06,-.98,.1,1.85,.1,timber);box(dx,1.38,-1,.68,.94,.07,'#ccbfa2');box(dx,1.61,-.95,.34,.45,.04,'#46463a');}break;
      case 'stash':case 'scav-case':case 'hall-of-fame':for(let j=0;j<3;j++)crate(-1.34+j*1.34,.08,0,1.25,id==='hall-of-fame'?'#866e4b':timber);crate(-.8,.99,-.04,.94);if(id==='hall-of-fame')tube(.5,1,0,.23,.69,brass,8,.34);break;
      case 'intelligence-center':bench();screen(-.62,1.18,0);screen(.65,1.18,0);box(0,1.18,.4,.8,.04,.25,steel);break;
      case 'bitcoin-farm':for(const dx of [-1,0,1]){cabinet(dx,.91,2,dark);for(let j=0;j<5;j++)box(dx-.23,.35+j*.31,.155,.15,.045,.035,'#7cba9a',5);}break;
      case 'defective-wall':for(let j=0;j<4;j++)box(-1.35+j*.85,0,-.8,.82,1.48+j*.22,.4,'#7f7765');break;
      case 'medstation':bench(3.5,'#9daca5');cabinet(-1.7,.7,1.86,'#849d93');box(.55,1.19,0,.79,.52,.39,'#b8b9a1');box(.55,1.37,.21,.33,.09,.04,'#a45e4b');box(.55,1.25,.21,.09,.33,.04,'#a45e4b');break;
      case 'lavatory':cabinet(-.78,1.5,.91,'#91a39c');tube(-.78,.91,0,.45,.18,'#b2b9a7',12,.56);tube(.95,0,0,.28,.55,'#9aa292',12,.5);box(.95,.43,-.37,.78,.66,.3,'#a7aca0');break;
      case 'nutrition-unit':bench(3.5,steel);for(const dx of [-.92,.1]){tube(dx,1.18,0,.27,.32,steel);tube(dx,1.5,0,.29,.06,dark);}cabinet(1.74,.78,1.89,'#657e75');break;
      case 'rest-space':box(0,.21,0,3.24,.39,1.4,timber);box(0,.6,0,3.12,.28,1.31,'#687a68');box(-1.06,.89,0,.66,.19,1.13,'#ada38c');box(.82,.89,0,1.44,.1,1.33,'#6a6256');break;
      case 'library':for(let j=0;j<4;j++)box(0,.13+j*.55,-.1,3.4,.1,.74,timber);for(const dx of [-1.67,1.67])box(dx,0,-.1,.14,1.99,.76,timber);for(let j=0;j<11;j++)box(-1.38+j*.26,.24+(j%3)*.55,-.12,.18,.39,.48,['#78806a','#786456','#595f66'][j%3]);break;
      case 'gym':bench(2.3,'#574f46',.6);for(const dx of [-1.6,1.6]){box(dx,.06,-.25,.12,1.5,.15,steel);box(dx,1.17,-.25,.31,.55,.56,dark);}box(0,1.39,-.25,3.57,.1,.1,steel);break;
      case 'christmas-tree':tube(0,0,0,.15,.52,timber);for(let j=0;j<3;j++)tube(0,.31+j*.62,0,1.12-j*.25,1.06,'#496b56',9,.04);break;
      case 'cultist-circle':for(let j=0;j<9;j++){const a=j*2*Math.PI/9;tube(1.35*Math.cos(a),.08,.78*Math.sin(a),.12,.27+(j%2)*.09,'#c8b192');tube(1.35*Math.cos(a),.35+(j%2)*.09,.78*Math.sin(a),.045,.09,'#ffc77a',6,0,5);}break;
      }
      // Additional levels expand the physical bay with storage and wired equipment.
      if(level>=2){cabinet(2.08,.65,1.42);box(0,2.27,-1.08,3.5,.09,.48,steel);crate(.92,2.36,-1.06,.4);}
      if(level>=3){screen(-2.02,1.66,-.88,.86,.48);box(-2.03,.05,-.88,.12,1.69,.12,steel);box(0,2.79,-1.02,3.8,.08,.16,'#ece6c6',5);}
      for(let n=3;n<level;n++)crate(-2.12,.09+.39*(n-3),.55,.52);
    }
    if(level>0)(posters||[]).slice(0,5).forEach((src,j)=>{
      if(typeof src!=='string'||!/^assets\/story\/[\w-]+\/poster\.webp$/.test(src))return;
      const dx=id==='shooting-range' ? (j===0?-2.04:2.04) : (j-(posters.length-1)/2)*1.28;
      const wall=z-1.35*dir, cx=x+dx, back=wall+.044*dir;
      box(dx,1.33,-1.35,.88,1.27,.065,'#302f29');
      const left=cx-.41*dir,r=cx+.41*dir;
      // The square reward images contain transparent side margins around a portrait print.
      mesh.face([[left,1.35,back],[r,1.35,back],[r,2.574,back],[left,2.574,back]],
        {kind:'poster',src,fallback:'#c6baa4'},7,[[.178,.9803],[.822,.9803],[.822,.0197],[.178,.0197]]);
    });
  }
  const slots = wings.flatMap((ids,row) => ids.map((id,column) => ({
    id,x:column<5 ? -14+7*column : -10.5+7*(column-5),
    z:(row-1)*12+(column<5?-2.93:2.93),dir:column<5?1:-1
  })));
  const roomColors = ['#a88b5f','#828f82','#87879c'];
  function environment(mesh,state,materials) {
    const {box,tube}=mesh;
    const colors={walls:'#666761',floor:'#454744',ceiling:'#484c4b'};
    for(const kind of Object.keys(colors)){
      const defaultSrc='assets/hideout-finishes/'+(kind==='walls'?'wall':kind)+'_default.webp';
      const src=state.finishes?.[kind] || (materials.has(defaultSrc)?defaultSrc:null);
      if(typeof src==='string'&&/^assets\/hideout-finishes\/[\w./-]+\.(png|webp|jpg|jpeg)$/i.test(src))
        colors[kind]={kind,src,fallback:colors[kind]};
      else if(/^#[\da-f]{6}$/i.test(src||'')) colors[kind]=src;
    }
    function decor(kind,wing){
      const accent=materials.get(colors[kind]?.src)?.accent;
      if(!accent?.src || !/^assets\/hideout-finishes\/[\w./-]+\.(png|webp)$/i.test(accent.src))return;
      const [originalW,originalH]=accent.meters||[2,2];
      const mount=['walls','floor','ceiling'].includes(accent.surface)?accent.surface:kind;
      const limit=mount==='walls' ? Math.min(1,2.4/originalH,6/originalW) : Math.min(1,6/originalW,3.8/originalH);
      const w=originalW*limit/2,h=originalH*limit/2,x=[-8.4,-13.6,6.5][wing]+(mount===kind?0:6),z=(wing-1)*12;
      const image={kind:'decal',src:accent.src,fallback:'#74796c'};
      let points;
      if(mount==='walls'){
        const cy=1.42,cz=z-4.374;
        points=[[x-w,cy-h,cz],[x+w,cy-h,cz],[x+w,cy+h,cz],[x-w,cy+h,cz]];
      }else{
        const y=mount==='floor'?.056:2.913,sign=mount==='floor'?1:-1;
        points=[[x-w,y,z+h*sign],[x+w,y,z+h*sign],[x+w,y,z-h*sign],[x-w,y,z-h*sign]];
      }
      mesh.face(points,image,mount==='ceiling'?9:8,[[0,1],[1,1],[1,0],[0,0]]);
    }
    for(let i=0;i<3;i++){
      const z=(i-1)*12;
      box(0,-.82,z,37.1,.82,9.7,shell);
      box(0,-.04,z,36.8,.07,9.42,colors.floor,1);
      for(const side of [-1,1]){
        // End walls keep first-person sightlines inside the bunker.
        box(side*18.45,0,z,.24,side<0?2.92:.72,9.39,colors.walls,2);
        if(side>0)box(side*18.45,.72,z,.24,2.2,9.39,colors.walls,4);
        for(const gap of [-5.25,5.25]){
          if(Math.abs(z+gap)>16.8)continue;
          box(side*18.45,0,z+gap,.24,.75,1.3,colors.walls,2);
          box(side*18.45,.75,z+gap,.24,2.2,1.3,colors.walls,4);
        }
        const back=z+side*4.53;
        // Service bays face the clear central aisle. Low outer walls give the overview a cutaway.
        box(0,0,back,32.75,side<0?2.65:.51,.28,colors.walls,2);
        if(side>0)box(0,.51,back,32.75,2.14,.28,colors.walls,4);
        box(0,2.65,back,32.75,.28,.29,colors.walls,4);
        box(0,.32,back-side*.16,32.9,.08,.055,roomColors[i]);
        box(0,2.48,back-side*.18,32.8,.11,.11,'#796a57',side>0?4:0);
        for(let j=0;j<6;j++){
          const x=-16.3+j*6.52;
          box(x,0,back,.27,side<0?2.81:.66,.48,steel);
          if(side>0)box(x,.66,back,.27,2.15,.48,steel,4);
        }
      }
      box(0,2.92,z,36.8,.19,9.4,colors.ceiling,4);
      for(let j=0;j<5;j++){
        const x=-14+j*7;
        box(x,2.68,z,.19,.26,9.08,shell,4);
        box(x,2.62,z-.9,1.21,.07,.28,'#b0aa91',4);
        if((state.built?.illumination||0)>=2){
          tube(x,2.53,z-.9,.13,.11,shell,8);
          tube(x,2.38,z-.9,.12,.16,'#ded3aa',8,.10,10);
        }
        if((state.built?.illumination||0)>=3){
          box(x,2.59,z+.7,1.42,.11,.32,shell,4);
          box(x,2.54,z+.64,1.31,.055,.052,'#d5e6e4',11);
          box(x,2.54,z+.77,1.31,.055,.052,'#d5e6e4',11);
        }
        if((state.built?.['christmas-tree']||0)>0){
          box(x,2.46,z-4.25,6.96,.035,.035,dark);
          for(let k=0;k<6;k++)tube(x-2.9+k*1.13,2.32+(k%2)*.04,z-4.25,.07,.15,['#d3ae6b','#89a68b','#bc7e70'][k%3],8,.025,12);
        }
        box(x,.038,z,.12,.012,3,'#6b6857');
        for(const sign of [-1,1]){
          box(x+.55,.043,z+sign*1.28,.87,.01,.06,roomColors[i]);
          box(x-1.62,.043,z+sign*1.28,.64,.01,.06,roomColors[i]);
        }
      }
      // Painted bay numbers and service hardware give the aisle a readable rhythm.
      for(let j=0;j<5;j++){
        const x=-14+j*7;
        box(x-2.17,1.28,z-4.34,.9,.45,.06,'#333c37');
        for(let n=0;n<=i;n++)box(x-2.46+n*.13,1.38,z-4.29,.066,.25,.04,roomColors[i]);
        box(x+1.85,.1,z-4.17,.36,1.98,.14,'#565e59');
        for(let n=0;n<3;n++)box(x+1.73,.42+n*.62,z-4.075,.6,.055,.055,brass);
      }
      for(const x of [-11.8,0,11.8]){
        box(x,0,z-4.15,.56,.72,.28,dark);
        box(x,.46,z-3.97,.39,.17,.09,brass);
        tube(x,.03,z-3.82,.12,.29,'#a79a77',10);
        tube(x,.32,z-3.82,.074,.13,'#e9bb79',8,.02,6);
      }
      for(const kind of ['walls','floor','ceiling'])decor(kind,i);
    }
    for(const x of [-17.35,17.35]){
      box(x,-.64,0,2.31,.67,25,colors.floor,1);
      box(x+Math.sign(x)*1.08,.03,0,.18,.68,25,colors.walls,2);
      for(const z of [-6,6]){box(x,2.91,z,2.24,.14,3.2,colors.ceiling,4);box(x,-.05,z,2.12,.1,2.8,steel,1);}
    }
    for(const slot of slots)fitouts(mesh,slot,state.built?.[slot.id]||0,state.posters?.[slot.id]);
  }
  function makeGPU(canvas,redraw){
    const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'low-power'});
    if(!gl)return null;
    const vs=`
      precision highp float;
      attribute vec3 aP,aN,aC; attribute float aM; attribute vec2 aUV;
      uniform vec3 eye,right,up,forward; uniform vec4 lens; uniform float walk;
      varying vec3 P,N,C; varying float M,depth; varying vec2 UV;
      void main(){
        P=aP;N=aN;C=aC;M=aM;UV=aUV;vec3 d=aP-eye;
        depth=dot(d,forward);vec2 xy=vec2(dot(d,right),dot(d,up))*lens.xy;
        float w=mix(1.,depth,walk);
        float z=mix((depth-.1)/145.*2.-1.,depth*1.00138-.20014,walk);
        gl_Position=vec4(xy.x+lens.z*w,xy.y,z,w);
      }`;
    const fs=`
      precision highp float;
      varying vec3 P,N,C; varying float M,depth; varying vec2 UV;
      uniform float walk,roof,lightMode,night,hasMap,alphaMap;
      uniform sampler2D diffuseMap; uniform vec4 tiling;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float edge(float v){return 1.-smoothstep(0.,.027,min(fract(v),1.-fract(v)));}
      void main(){
        if(((M>3.5&&M<4.5)||(M>8.5&&M<9.5)||M>9.5&&M<11.5)&&roof<.5)discard;
        vec3 base=C;
        float opacity=1.;
        if(M>7.5&&M<9.5&&hasMap<.5)discard;
        if(hasMap>.5){
          vec2 st=UV*tiling.xy+tiling.zw;
          if(M>7.5)st=clamp(st,.0005,.9995);
          vec4 texel=texture2D(diffuseMap,st);
          if(M>7.5){opacity=texel.a;if(opacity<.01)discard;}
          base=mix(base,texel.rgb,alphaMap>.5?texel.a:1.);
        }
        vec2 coord=abs(N.y)>.5?P.xz:(abs(N.x)>.5?P.zy:P.xy);
        float grain=hash(floor(coord*65.));
        base*=.93+grain*.09;
        if(hasMap<.5&&M>.5&&M<1.5){
          vec2 t=P.xz/1.62;t.x+=mod(floor(t.y),2.)*.5;
          base*=1.-.25*max(edge(t.x),edge(t.y));
          base*=.95+.09*hash(floor(t));
        }
        if(hasMap<.5&&((M>1.5&&M<2.5)||(M>3.5&&M<4.5))){
          base*=1.-.14*max(edge(coord.x/3.),edge(coord.y/.82));
          base*=.90+.13*hash(floor(coord*2.));
        }
        float wing=clamp(floor(P.z/12.+.5),-1.,1.)*12.;
        vec2 p=P.xz;
        vec2 candle=vec2(clamp(floor(p.x/11.8+.5),-1.,1.)*11.8,wing-3.82);
        float d=length(p-candle);
        float pool=exp(-.48*d);
        vec2 lamp=vec2(clamp(floor(p.x/7.+.5),-2.,2.)*7.,wing-.9);
        float diffuse=clamp(.60+.30*N.y+.15*N.z-.1*N.x,.32,1.1);
        vec3 lit=vec3(.28,.32,.33)*diffuse;
        if(lightMode>.5 && lightMode<1.5)lit+=vec3(.28,.22,.13)*diffuse+pool*vec3(1.78,1.08,.38);
        if(lightMode>1.5 && lightMode<2.5)lit+=vec3(.57,.46,.30)*diffuse+exp(-.36*length(p-lamp))*vec3(1.1,.76,.40);
        if(lightMode>2.5 && lightMode<3.5)lit+=vec3(.53,.63,.64)*diffuse+exp(-.24*length(p-lamp))*vec3(.77,.98,1.07);
        if(lightMode>3.5)lit+=vec3(.41,.40,.34)*diffuse+exp(-.30*length(p-lamp))*mix(vec3(.43,.89,.69),vec3(1.17,.54,.32),mod(floor(lamp.x/7.+3.),2.));
        if(M>4.5&&M<5.5)lit+=vec3(.48);
        if(M>5.5&&M<6.5)lit+=lightMode>.5?vec3(1.8,1.45,.88):vec3(.03);
        if(M>9.5&&M<10.5&&abs(lightMode-2.)<.2)lit+=vec3(1.6,1.12,.53);
        if(M>10.5&&M<11.5&&abs(lightMode-3.)<.2)lit+=vec3(.93,1.45,1.5);
        if(M>11.5&&abs(lightMode-4.)<.2)lit+=vec3(1.2,1.2,1.);
        vec3 color=base*lit;
        color=mix(color,vec3(.05,.065,.065),clamp((depth-8.)*.012,0.,.32)*walk);
        if(night>.5){
          float l=dot(base*(.50+diffuse*.66+pool*.8),vec3(.25,.56,.19));
          color=vec3(.27,.87,.33)*smoothstep(.0,1.02,l)*1.10;
        }
        gl_FragColor=vec4(color,opacity);
      }`;
    function compile(type,src){
      const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;
    }
    const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,vs));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [name,size,offset] of [['aP',3,0],['aN',3,3],['aC',3,6],['aM',1,9],['aUV',2,10]]){
      const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,48,offset*4);
    }
    const u=Object.fromEntries(['eye','up','right','forward','lens','walk','roof','lightMode','night','tiling','hasMap','diffuseMap','alphaMap'].map(k=>[k,gl.getUniformLocation(prog,k)]));
    gl.enable(gl.DEPTH_TEST);
    const pending=new Map(),white=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,white);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    let ranges=[],disposed=false;
    function load(src){
      if(!src||pending.has(src))return;
      const entry={texture:null};pending.set(src,entry);
      const img=new Image();img.onload=()=>{
        if(disposed||pending.get(src)!==entry)return;
        // Resizing to powers of two permits repeat wrapping and mipmaps in WebGL 1.
        const bitmap=document.createElement('canvas');
        const pot=n=>Math.min(2048,2**Math.ceil(Math.log2(Math.max(1,n))));
        bitmap.width=pot(img.naturalWidth);bitmap.height=pot(img.naturalHeight);
        bitmap.getContext('2d').drawImage(img,0,0,bitmap.width,bitmap.height);
        const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
        const wrap=src.startsWith('assets/story/')?gl.CLAMP_TO_EDGE:gl.REPEAT;
        for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,wrap);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        entry.texture=tex;redraw();
      };img.src=src;
    }
    return {
      set(mesh){
        let offset=0;
        // Release replaced finishes; browsing the entire catalog should not retain every GPU image.
        for(const [src,item] of pending)if(!mesh.batches.has(src)){if(item.texture)gl.deleteTexture(item.texture);pending.delete(src);}
        ranges=[];
        const floats=new Float32Array([...mesh.batches.values()].reduce((sum,list)=>sum+list.length,0));
        for(const [src,batch] of mesh.batches){
          ranges.push({src,first:offset/12,count:batch.length/12,decal:batch[9]>7.5&&batch[9]<9.5});floats.set(batch,offset);offset+=batch.length;load(src);
        }
        ranges.sort((a,b)=>Number(a.decal)-Number(b.decal));
        gl.bufferData(gl.ARRAY_BUFFER,floats,gl.STATIC_DRAW);
      },
      draw(camera,state){
        gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.037,.048,.048,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        for(const k of ['eye','right','up','forward'])gl.uniform3fv(u[k],camera[k]);gl.uniform4f(u.lens,camera.sx,camera.sy,camera.shift||0,0);
        gl.uniform1f(u.roof,camera.showRoof?1:0);
        gl.uniform1f(u.walk,camera.walk?1:0);gl.uniform1f(u.night,state.night?1:0);
        gl.uniform1f(u.lightMode,Math.max(0,['off','candles','bulbs','tubes','decor'].indexOf(state.lighting)));
        gl.uniform1i(u.diffuseMap,0);
        for(const {src,first,count,decal} of ranges){
          if(decal){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
          const tex=pending.get(src)?.texture;
          gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex||white);
          gl.uniform1f(u.hasMap,tex?1:0);gl.uniform1f(u.alphaMap,src?.startsWith('assets/story/')?1:0);
          gl.uniform4f(u.tiling,1,1,0,0);
          gl.drawArrays(gl.TRIANGLES,first,count);
        }
        gl.disable(gl.BLEND);gl.depthMask(true);
      },
      dispose(){disposed=true;for(const entry of pending.values())if(entry.texture)gl.deleteTexture(entry.texture);gl.deleteTexture(white);gl.deleteBuffer(buffer);gl.deleteProgram(prog);}
    };
  }
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function viewPoint(p,c){const v=p.map((n,i)=>n-c.eye[i]);return [dot(v,c.right),dot(v,c.up),dot(v,c.forward)];}
  function screenPoint(p,c){
    const w=c.walk?p[2]:1;
    return [(1+(c.shift||0)+p[0]*c.sx/w)*c.width/2,(1-p[1]*c.sy/w)*c.height/2];
  }
  // The canvas renderer also works on machines with GPU acceleration disabled.
  function makeSoftware(canvas,redraw){
    const ctx=canvas.getContext('2d',{alpha:false});let faces=[];
    const patterns=new Map();let disposed=false;
    function load(src){
      if(!src||patterns.has(src))return;
      const entry={};patterns.set(src,entry);const img=new Image();
      img.onload=()=>{
        if(disposed||patterns.get(src)!==entry)return;
        entry.img=img;entry.pattern=ctx.createPattern(img,src.startsWith('assets/story/')?'no-repeat':'repeat');redraw();
      };img.src=src;
    }
    function texturedTriangle(xy,uv,entry,shade,night,decal){
      const [a,b,c]=uv.map(([u,v])=>[u*entry.img.naturalWidth,v*entry.img.naturalHeight]);
      const [p,q,r]=xy;
      const u=b[0]-a[0],v=b[1]-a[1],w=c[0]-a[0],h=c[1]-a[1],det=u*h-v*w;
      if(Math.abs(det)<.0001)return;
      const xx=((q[0]-p[0])*h-(r[0]-p[0])*v)/det,xz=((r[0]-p[0])*u-(q[0]-p[0])*w)/det;
      const yx=((q[1]-p[1])*h-(r[1]-p[1])*v)/det,yz=((r[1]-p[1])*u-(q[1]-p[1])*w)/det;
      ctx.save();ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.closePath();ctx.clip();
      ctx.transform(xx,yx,xz,yz,p[0]-xx*a[0]-xz*a[1],p[1]-yx*a[0]-yz*a[1]);
      const left=Math.min(a[0],b[0],c[0]),top=Math.min(a[1],b[1],c[1]);
      const width=Math.max(a[0],b[0],c[0])-left,height=Math.max(a[1],b[1],c[1])-top;
      if(decal)ctx.filter='brightness('+Math.max(.25,shade)+')'+(night?' grayscale(1) sepia(1) hue-rotate(64deg)':'');
      ctx.fillStyle=entry.pattern;ctx.fillRect(left,top,width,height);
      if(!decal&&shade<1){ctx.fillStyle='rgba(0,0,0,'+clamp(1-shade,0,.75)+')';ctx.fillRect(left,top,width,height);}
      if(!decal&&night){ctx.globalCompositeOperation='multiply';ctx.fillStyle='#66ff76';ctx.fillRect(left,top,width,height);}
      ctx.restore();
    }
    function subdivide(f){
      if(f.points.length!==4)return [f];
      const [a,b,,d]=f.points;
      const length=(p,q)=>Math.hypot(...p.map((n,k)=>q[k]-n));
      const nx=Math.ceil(length(a,b)/2.4),ny=Math.ceil(length(a,d)/2.4);
      if(nx*ny<=1)return [f];
      const bilinear=(values,u,v)=>values[0].map((n,k)=>n+(values[1][k]-n)*u+(values[3][k]-n)*v);
      const patches=[];
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const corners=[[i/nx,j/ny],[(i+1)/nx,j/ny],[(i+1)/nx,(j+1)/ny],[i/nx,(j+1)/ny]];
        patches.push({...f,points:corners.map(([u,v])=>bilinear(f.points,u,v)),uv:corners.map(([u,v])=>bilinear(f.uv,u,v))});
      }
      return patches;
    }
    return {set(mesh){
      faces=mesh.faces.flatMap(subdivide);
      for(const src of patterns.keys())if(!mesh.batches.has(src))patterns.delete(src);
      for(const src of mesh.batches.keys())load(src);
    },draw(c,s){
      const dpr=canvas.width/c.width;ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.fillStyle='#0b1010';ctx.fillRect(0,0,c.width,c.height);
      const visible=[];
      for(const f of faces){
        if(!c.showRoof&&[4,9,10,11].includes(f.material))continue;
        if((f.material===8||f.material===9)&&!patterns.get(f.src)?.pattern)continue;
        const toEye=c.walk?c.eye.map((n,i)=>n-f.points[0][i]):c.forward.map(n=>-n);
        if(dot(f.normal,toEye)<0)continue;
        let points=f.points.map((p,i)=>[...viewPoint(p,c),...f.uv[i]]);
        if(points.every(p=>p[2]<.14))continue;
        if(c.walk&&points.some(p=>p[2]<.14)){
          const clipped=[];
          points.forEach((a,i)=>{const b=points[(i+1)%points.length];if(a[2]>=.14)clipped.push(a);if((a[2]>=.14)!==(b[2]>=.14)){const t=(.14-a[2])/(b[2]-a[2]);clipped.push(a.map((v,k)=>v+t*(b[k]-v)));}});
          points=clipped;
        }
        if(points.length<3)continue;
        const xy=points.map(p=>screenPoint(p,c));
        if(xy.every(p=>p[0]<0)||xy.every(p=>p[0]>c.width)||xy.every(p=>p[1]<0)||xy.every(p=>p[1]>c.height))continue;
        visible.push({f,xy,uv:points.map(v=>v.slice(3)),z:points.reduce((a,p)=>a+p[2],0)/points.length});
      }
      visible.sort((a,b)=>b.z-a.z);
      const strength={off:.43,candles:.85,bulbs:1.13,tubes:1.35,decor:1.03}[s.lighting]||.78;
      for(const {f,xy,uv} of visible){
        const brightness=(.69+f.normal[1]*.2+f.normal[2]*.12)*strength;
        const colors=s.night?[.3,1,.43].map(t=>Math.max(...f.color)*t*1.5):f.color.map(v=>v*(f.material>=5?1.5:brightness));
        ctx.fillStyle='rgb('+colors.map(v=>Math.round(clamp(v,0,1)*255)).join(',')+')';
        if(f.material!==8&&f.material!==9){ctx.beginPath();ctx.moveTo(...xy[0]);for(let i=1;i<xy.length;i++)ctx.lineTo(...xy[i]);ctx.closePath();ctx.fill();}
        const entry=patterns.get(f.src);
        if(entry?.pattern)for(let i=1;i<xy.length-1;i++)texturedTriangle([xy[0],xy[i],xy[i+1]],[uv[0],uv[i],uv[i+1]],entry,brightness,s.night,f.material>=8);
      }
    },dispose(){disposed=true;patterns.clear();}};
  }
  function installStyles(){
    if(document.getElementById('bunker-scene-styles'))return;
    const s=document.createElement('style');s.id='bunker-scene-styles';
    s.textContent=`
    .bunker-viewport{position:absolute;inset:0;overflow:hidden;isolation:isolate;outline:none;touch-action:none;background:#0a1010;color:#edf3ec;font:12px/1.3 system-ui,sans-serif}
    .bunker-build-flash{position:absolute;pointer-events:none;width:72px;height:48px;border-radius:50%;background:radial-gradient(ellipse,#e8dbc766,transparent 69%);animation:bunker-dust 1s ease-out forwards;z-index:1}
    @keyframes bunker-dust{from{opacity:.2;transform:translate(-50%,-25%) scale(.4)}35%{opacity:.85}to{opacity:0;transform:translate(-50%,-100%) scale(2.3)}}
    @media(prefers-reduced-motion:reduce){.bunker-build-flash{display:none}}
    .bunker-viewport canvas,.bunker-pins{position:absolute;inset:0;width:100%;height:100%;display:block}
    .bunker-pins{pointer-events:none}
    .bunker-pin{--tone:#bb936c;position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;margin:0;width:clamp(26px,3.35vw,38px);height:clamp(26px,3.35vw,38px);padding:5px;border:1px solid var(--tone);border-radius:36% 36% 36% 8%;background:#161d1de6;color:var(--tone);box-shadow:0 2px 9px #0009;pointer-events:auto;cursor:pointer;line-height:1}
    .bunker-pin svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
    .bunker-pin[data-status=ready]{--tone:#b6db94;box-shadow:0 0 9px #92c86a66}
    .bunker-pin[data-status=building]{--tone:#e7bc66}.bunker-pin[data-status=install]{--tone:#9cdec6;box-shadow:0 0 10px #92cba788}.bunker-pin[data-status=built]{--tone:#dce8e0}
    .bunker-pin em{position:absolute;right:-3px;bottom:-4px;background:#131a19;color:var(--tone);border:1px solid #65716c;border-radius:2px;font:600 9px/12px system-ui;min-width:12px;height:13px;padding:0 2px;display:grid;place-items:center}
    .bunker-pin em svg{width:9px;height:10px;stroke-width:2.5}
    .bunker-pin:hover,.bunker-pin:focus-visible{z-index:3;outline:2px solid #e8dfb1;outline-offset:2px}
    .bunker-pin::after{content:attr(data-label);position:absolute;left:50%;bottom:calc(100% + 7px);transform:translateX(-50%);width:max-content;max-width:190px;text-align:center;background:#152021;color:#f0f1e7;border:1px solid #70817a;padding:5px 9px;border-radius:3px;font:600 12px/1.2 system-ui;pointer-events:none;opacity:0}
    .bunker-pin:hover::after,.bunker-pin:focus-visible::after{opacity:1}
    .bunker-nav{position:absolute;bottom:12px;right:12px;display:flex;gap:4px;z-index:1}.bunker-nav button,.bunker-interact,.bunker-pad button{cursor:pointer;margin:0;border:1px solid #63736c;border-radius:4px;background:#151e1eee;color:#eee;padding:0;box-shadow:0 2px 8px #0004;font:600 15px/1 system-ui;min-width:31px;height:31px}
    .bunker-nav button:hover,.bunker-pad button:active{background:#3d4b46}
    .bunker-pad{position:absolute;left:12px;bottom:12px;display:none;grid-template-columns:repeat(3,32px);gap:3px;z-index:2}.bunker-pad button:first-child{grid-column:2}.bunker-pad button:nth-child(2){grid-column:1}.bunker-viewport[data-walk=true] .bunker-nav{display:none}
    @media(pointer:coarse){.bunker-pad{display:grid}.bunker-pin{width:25px;height:25px;padding:4px}}
    .bunker-interact{position:absolute;left:50%;bottom:32px;transform:translateX(-50%);padding:6px 12px;height:auto;max-width:70%;font-size:13px;color:#e5efd8}
    .bunker-viewport [hidden]{display:none!important}.bunker-viewport[data-walk=true]{cursor:grab}
    .bunker-viewport:active{cursor:grabbing}
    `;
    document.head.append(s);
  }
  function svg(path){
    const el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.setAttribute('viewBox','0 0 24 24');el.setAttribute('aria-hidden','true');
    const p=document.createElementNS(el.namespaceURI,'path');p.setAttribute('d',path);el.append(p);return el;
  }
  function createHideoutScene(container,stations,callbacks={}){
    installStyles();
    if(getComputedStyle(container).position==='static')container.style.position='relative';
    const viewport=document.createElement('div');viewport.className='bunker-viewport';viewport.tabIndex=0;
    viewport.setAttribute('aria-label','Interactive hideout. Move with WASD. Drag to pan or look. In walk mode, E opens a nearby station.');
    let canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');viewport.append(canvas);
    let renderer;
    try{renderer=makeGPU(canvas,requestDraw);}catch(error){console.warn('Hideout graphics fallback:',error);}
    if(!renderer){const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;renderer=makeSoftware(canvas,requestDraw);}
    const overlay=document.createElement('div');overlay.className='bunker-pins';viewport.append(overlay);
    const nav=document.createElement('div');nav.className='bunker-nav';viewport.append(nav);
    const pad=document.createElement('div');pad.className='bunker-pad';viewport.append(pad);
    const interact=document.createElement('button');interact.type='button';interact.className='bunker-interact';interact.hidden=true;viewport.append(interact);
    container.append(viewport);
    let state={built:{},status:{},lighting:'candles',night:false,finishes:{},posters:{}},mode='overview';
    let zoom=1,panX=0,panZ=0,px=-14,pz=0,yaw=0,pitch=-.08,width=1,height=1;
    let meshKey='',camera,nearby,raf=0,previous=0,drawNeeded=true,destroyed=false;
    const materials=new Map();
    let inspection=null,flight=null;
    let touches=new Map(),pinchDistance=0,moved=false,dragStart=null;
    const keys=new Set(), byId=new Map(stations.map(s=>[s.id,s])),markers=new Map();
    const controller=new AbortController(), signal=controller.signal;
    const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal});
    const button=(parent,label,title,fn)=>{
      const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);parent.append(b);on(b,'click',fn);return b;
    };
    function focus(){viewport.focus({preventScroll:true});}
    function open(id){keys.clear();callbacks.open?.(id);}
    for(const slot of slots){
      const station=byId.get(slot.id);if(!station)continue;
      const b=document.createElement('button');b.type='button';b.className='bunker-pin';b.dataset.station=slot.id;
      const badge=document.createElement('em');badge.setAttribute('aria-hidden','true');
      b.append(svg(icons[slot.id]),badge);overlay.append(b);
      on(b,'click',()=>open(slot.id));markers.set(slot.id,{b,badge,slot,station});
    }
    function requestDraw(){drawNeeded=true;if(!raf&&!destroyed)raf=requestAnimationFrame(tick);}
    function setZoom(z){zoom=clamp(z,.56,5);requestDraw();}
    button(nav,'−','Zoom out',()=>setZoom(zoom/1.24));
    button(nav,'⌖','Fit entire hideout',()=>{zoom=1;panX=0;panZ=0;requestDraw();});
    button(nav,'+','Zoom in',()=>setZoom(zoom*1.24));
    for(const [key,label,title] of [['w','↑','Forward'],['a','←','Left'],['s','↓','Back'],['d','→','Right']]){
      const b=button(pad,label,title,()=>{});
      on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);focus();keys.add(key);requestDraw();});
      on(b,'lostpointercapture',()=>keys.delete(key));on(b,'pointerup',()=>keys.delete(key));
    }
    on(interact,'click',()=>{if(nearby)open(nearby.id);});
    function resize(){
      const r=viewport.getBoundingClientRect();width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));
      const ratio=Math.min(window.devicePixelRatio||1,1.8);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      requestDraw();
    }
    const observer=new ResizeObserver(resize);observer.observe(viewport);
    function update(next){
      const before=state.built || {};
      state={...state,...next,built:{...(next.built||state.built)}};
      if(camera && meshKey){
        for(const slot of slots){
          if((state.built?.[slot.id]||0)<=(before[slot.id]||0))continue;
          const p=viewPoint([slot.x,1.05,slot.z],camera);
          if(camera.walk&&p[2]<.2)continue;
          const xy=screenPoint(p,camera);
          const puff=document.createElement('div');puff.className='bunker-build-flash';
          puff.style.left=xy[0]+'px';puff.style.top=xy[1]+'px';
          viewport.append(puff);setTimeout(()=>puff.remove(),1100);
        }
      }
      const signature=JSON.stringify([state.built,state.finishes,state.posters]);
      if(signature!==meshKey){const mesh=meshBuilder(materials);environment(mesh,state,materials);renderer.set(mesh);meshKey=signature;}
      for(const {b,badge,station} of markers.values()){
        const level=state.built?.[station.id]||0;
        const job=state.jobs?.[station.id];
        const status=job ? (job.end<=Date.now()?'install':'building') : state.status?.[station.id] || (level?'built':'locked');
        const label=station.name+' · '+(level?'Level '+level+' · ':'')+({ready:'Ready to build',locked:'Locked',built:'Installed',building:'Under construction',install:'Ready to install'}[status]||status);
        b.dataset.status=status;b.dataset.label=label;b.setAttribute('aria-label',label);badge.replaceChildren();
        if(status==='locked'&&!level)badge.append(svg('M6 10h12v10H6z M8 10V7a4 4 0 018 0v3'));
        else if(status==='building')badge.textContent='…';
        else if(status==='install')badge.textContent='✓';
        else badge.textContent=level?String(level).padStart(2,'0'):'+';
      }
      requestDraw();
    }
    function setMode(value){
      const newMode=value==='walk'?'walk':'overview';
      if(mode!==newMode){keys.clear();touches.clear();dragStart=null;}
      mode=newMode;viewport.dataset.walk=mode==='walk';overlay.hidden=mode==='walk';nearby=mode==='walk'?locateStation():null;focus();requestDraw();
    }
    function currentCamera(){
      const walk=mode==='walk',a=walk?yaw:.37,e=walk?pitch:-.93;
      const sa=Math.sin(a),ca=Math.cos(a),se=Math.sin(e),ce=Math.cos(e);
      const forward=[sa*ce,se,-ca*ce],right=[ca,0,sa],up=[-sa*se,ce,ca*se];
      const eye=walk?[px,1.55,pz]:[panX-52*forward[0],.26-52*forward[1],panZ-52*forward[2]];
      const sy=walk?1.46:2*zoom/Math.max(43,50*height/width);
      return {eye,right,up,forward,walk,showRoof:walk,sx:sy*height/width,sy,width,height};
    }
    function shot(c){
      const a=Math.atan2(c.forward[0],-c.forward[2]),e=Math.asin(c.forward[1]);
      // Match the overview's scale at its centre before switching to a perspective lens.
      const offset=c.walk?0:52-1.46/c.sy;
      return {eye:c.eye.map((n,i)=>n+offset*c.forward[i]),a,e,shift:c.shift||0};
    }
    function stationShot(slot){
      const side=slot.dir;
      return {eye:[slot.x+side*.28,1.7,slot.z+side*3.25],a:side>0?-.085:Math.PI-.085,e:-.16,shift:width>=720?-.40:0};
    }
    function makeShotCamera(s){
      const ca=Math.cos(s.a),sa=Math.sin(s.a),ce=Math.cos(s.e),se=Math.sin(s.e),sy=1.46;
      return {eye:s.eye,right:[ca,0,sa],forward:[sa*ce,se,-ca*ce],up:[-sa*se,ce,ca*se],
        width,height,sy,sx:sy*height/width,walk:true,showRoof:s.eye[1]<2.8,shift:s.shift};
    }
    function visibleCamera(now){
      if(!flight)return inspection?makeShotCamera(stationShot(inspection)):currentCamera();
      const t=clamp((now-flight.time)/flight.duration,0,1),u=t*t*(3-2*t);
      const to=inspection?stationShot(inspection):shot(currentCamera()),from=flight.from;
      const delta=Math.atan2(Math.sin(to.a-from.a),Math.cos(to.a-from.a));
      const eye=from.eye.map((v,i)=>v+(to.eye[i]-v)*u);
      if(t>=1){flight=null;return inspection?makeShotCamera(to):currentCamera();}
      return makeShotCamera({eye,a:from.a+delta*u,e:from.e+(to.e-from.e)*u,shift:from.shift+(to.shift-from.shift)*u});
    }
    function travel(slot){
      if(inspection===slot)return;
      const now=performance.now(),from=shot(visibleCamera(now));
      inspection=slot;flight={time:now,from,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:520};
      keys.clear();touches.clear();overlay.hidden=!!slot||mode==='walk';nav.hidden=!!slot;pad.hidden=!!slot;
      requestDraw();
    }
    function inspectStation(id){const slot=slots.find(s=>s.id===id);if(slot)travel(slot);}
    function releaseInspection(){travel(null);}
    function locateStation(){
      let candidate=null,best=Infinity;
      for(const slot of slots){
        if(!byId.has(slot.id))continue;
        const dx=slot.x-px,dz=slot.z-pz,dist=Math.hypot(dx,dz);
        if(dist>5.15||dist<.01)continue;
        const aim=(dx*Math.sin(yaw)-dz*Math.cos(yaw))/dist;
        if(aim<.52)continue;
        const score=dist+(1-aim)*5;if(score<best){best=score;candidate=slot;}
      }
      return candidate;
    }
    function canWalk(x,z){
      if(Math.abs(x)>18.15||Math.abs(z)>16.7)return false;
      const wing=clamp(Math.round(z/12),-1,1)*12,offset=Math.abs(z-wing);
      if(offset>4.2&&!(Math.abs(x)>16.55&&Math.abs(z)<12.5))return false;
      for(const slot of slots){
        if(Math.abs(x-slot.x)>2.5||Math.abs(z-slot.z)>1.38)continue;
        if((state.built?.[slot.id]||0)>0 || Math.abs(z-slot.z)<.67)return false;
      }
      return true;
    }
    function move(dt){
      const x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
      const z=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
      if(!x&&!z)return false;
      const c=currentCamera(),a=mode==='walk'?yaw:.37;
      const v=(mode==='walk'?4.4:12/zoom)*dt/Math.hypot(x,z);
      const dx=(x*c.right[0]+z*Math.sin(a))*v,dz=(x*c.right[2]-z*Math.cos(a))*v;
      if(mode==='walk'){if(canWalk(px+dx,pz))px+=dx;if(canWalk(px,pz+dz))pz+=dz;}
      else{panX=clamp(panX+dx,-22,22);panZ=clamp(panZ+dz,-20,20);}
      return true;
    }
    function render(){
      camera=visibleCamera(performance.now());renderer.draw(camera,state);
      if(inspection){interact.hidden=true;return;}
      if(mode==='overview'){
        interact.hidden=true;
        for(const {b,slot} of markers.values()){
          const p=screenPoint(viewPoint([slot.x,2.65,slot.z],camera),camera);
          b.hidden=p[0]<-10||p[1]<-10||p[0]>width+10||p[1]>height+10;
          b.style.left=p[0].toFixed(1)+'px';b.style.top=p[1].toFixed(1)+'px';
        }
      }else{
        nearby=locateStation();
        interact.hidden=!nearby;
        if(nearby)interact.textContent=byId.get(nearby.id).name+' · Interact [E]';
      }
    }
    function tick(now){
      raf=0;const dt=Math.min(.05,Math.max(.001,(now-previous)/1000));previous=now;
      if(document.querySelector('dialog[open]'))keys.clear();
      const moved=move(dt);if(drawNeeded||moved||flight){render();drawNeeded=false;}
      if((keys.size||flight)&&!destroyed)raf=requestAnimationFrame(tick);
    }
    on(canvas,'pointerdown',e=>{
      if(e.button!==0&&e.pointerType!=='touch')return;
      focus();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
      moved=false;dragStart=[e.clientX,e.clientY];
      if(touches.size===2){const [a,b]=[...touches.values()];pinchDistance=Math.hypot(a[0]-b[0],a[1]-b[1]);}
    });
    on(canvas,'pointermove',e=>{
      const last=touches.get(e.pointerId);if(!last)return;
      const dx=e.clientX-last[0],dy=e.clientY-last[1];touches.set(e.pointerId,[e.clientX,e.clientY]);
      if(dragStart&&Math.hypot(e.clientX-dragStart[0],e.clientY-dragStart[1])>4)moved=true;
      if(touches.size===2&&mode==='overview'){
        const [a,b]=[...touches.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinchDistance>1)setZoom(zoom*dist/pinchDistance);pinchDistance=dist;moved=true;return;
      }
      if(mode==='walk'){yaw+=dx*.005;pitch=clamp(pitch-dy*.004,-1.15,1.15);}
      else{
        const c=currentCamera(),factor=2/(height*c.sy),horiz=dy*factor/Math.sin(.93);
        panX=clamp(panX-dx*factor*c.right[0]+horiz*Math.sin(.37),-22,22);
        panZ=clamp(panZ-dx*factor*c.right[2]-horiz*Math.cos(.37),-20,20);
      }
      requestDraw();
    });
    on(canvas,'pointerup',e=>{touches.delete(e.pointerId);if(!moved&&mode==='walk'&&nearby)open(nearby.id);dragStart=null;});
    on(canvas,'pointercancel',e=>{touches.delete(e.pointerId);dragStart=null;});
    on(viewport,'wheel',e=>{if(mode!=='overview')return;e.preventDefault();setZoom(zoom*Math.exp(-clamp(e.deltaY,-200,200)*.002));},{passive:false});
    on(window,'keydown',e=>{
      if(document.querySelector('dialog[open]')||viewport.offsetParent===null||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
      const k=e.key.toLowerCase();
      if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
        if(!viewport.contains(document.activeElement)&&document.activeElement!==document.body)return;
        e.preventDefault();keys.add(k);requestDraw();
      }else if(mode==='walk'&&k==='e'&&!e.repeat&&nearby){e.preventDefault();open(nearby.id);}
      else if(mode==='walk'&&k==='escape'){e.preventDefault();setMode('overview');callbacks.exit?.();}
    });
    on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
    on(window,'blur',()=>keys.clear());
    update(state);resize();
    fetch('assets/hideout-finishes.json',{signal}).then(r=>r.ok?r.json():null).then(catalog=>{
      if(!catalog||destroyed)return;
      for(const list of Object.values(catalog))if(Array.isArray(list))for(const material of list){
        if(material.src)materials.set(material.src,material);
      }
      meshKey='';update(state);
    }).catch(()=>{});
    return {update,setMode,resize,inspectStation,releaseInspection,destroy(){destroyed=true;cancelAnimationFrame(raf);controller.abort();observer.disconnect();renderer.dispose?.();viewport.remove();}};
  }
  window.createHideoutScene=createHideoutScene;
})();
