/* Original bunker geometry. Coordinates are metres; the Y axis points up. */
(() => {
  'use strict';
  const shell = '#434a47', steel = '#657275', dark = '#242c2b', timber = '#826549', brass = '#aa8357';
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const rgb = hex => {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) hex = '#62665f';
    const n = parseInt(hex.slice(1),16); return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];
  };
  const propMaterials = new Map();
  for (const [material, colors] of Object.entries({
    steel:[shell,steel,dark,'#58665f','#67756a','#464f49','#55665f','#58605a','#57665f','#41473f','#262c29','#4e5650','#576d68','#798780'],
    iron:[brass,'#666351','#7c664f','#766e5e','#79634e','#766c5b','#756650','#87745f'],
    wood:[timber]
  })) for(const color of colors) propMaterials.set(color,{kind:'prop',src:'assets/hideout-materials/'+material+'.webp',fallback:color});
  function surfaceImage(src){
    return src==='assets/hideout-finishes/wall_default.webp'?'assets/hideout-materials/aged-wall.webp':src;
  }
  function meshBuilder(materials){
    const batches = new Map(), faces = [];
    let transform=null;
    function space(x,z,angle,draw){
      const previous=transform,cs=Math.cos(angle),sn=Math.sin(angle);
      transform=([u,y,v])=>{
        const wz=z+u*sn+v*cs;
        return [x+u*cs-v*sn,y+deckHeight(wz),wz];
      };
      try{draw();}finally{transform=previous;}
    }
    function face(points,color,material=0,portraitUV){
      if(transform)points=points.map(transform);
      const [a,b,c]=points, u=b.map((n,i)=>n-a[i]), v=c.map((n,i)=>n-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const len=Math.hypot(...normal)||1; for(let i=0;i<3;i++)normal[i]/=len;
      const surface=typeof color==='object'?color:((material===0||material===4)?propMaterials.get(color):null);
      const horizontal=Math.abs(normal[1])>.5;
      const src=surface && (surface.kind==='prop' || portraitUV || (surface.kind==='walls'?!horizontal:horizontal)) ? surface.src : '';
      const tint=rgb(surface?.fallback||color);
      const meta=materials.get(src);
      const [tileU,tileV]=surface?.tile || meta?.metersPerTile || (surface?.kind==='prop'?[1.2,1.2]:[2,2]);
      const [offsetU,offsetV]=meta?.uvOffset || [0,0];
      const uv=portraitUV || points.map(([x,y,z])=>{
        const [u,v]=horizontal ? [x,-z] : [x*normal[2]-z*normal[0],-y];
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
    function conduit(from,to,r,color,steps=8){
      const vector=to.map((n,i)=>n-from[i]),len=Math.hypot(...vector);
      if(len<.001)return;
      const d=vector.map(n=>n/len);
      const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      let u=cross3(d,Math.abs(d[1])<.85?[0,1,0]:[1,0,0]);const n=Math.hypot(...u);
      u=u.map(v=>v/n);const v=cross3(d,u);
      const ring=Array.from({length:steps+1},(_,i)=>u.map((x,k)=>r*(x*Math.cos(i/steps*Math.PI*2)+v[k]*Math.sin(i/steps*Math.PI*2))));
      for(let i=0;i<steps;i++){
        const point=(base,j)=>base.map((x,k)=>x+ring[j][k]);
        face([point(from,i),point(from,i+1),point(to,i+1),point(to,i)],color);
      }
    }
    function mound(x,z,width,depth,height,seed){
      const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const gravel={kind:'prop',src:'assets/hideout-materials/loose-aggregate.webp',tile:[.52,.52],fallback:'#736b5f'};
      const spokes=Array.from({length:21},(_,i)=>({angle:(i+random()*.45)*2*Math.PI/21,r:.89+random()*.22}));
      const center=[x,.026+height,z];
      let previous;
      for(let ring=1;ring<=5;ring++){
        const t=ring/5;
        const points=spokes.map(({angle,r})=>{
          const reach=t*r*(.96+random()*.08);
          return [x+width*reach*Math.cos(angle),.026+height*Math.pow(1-t,1.55)*(.85+random()*.29),z+depth*reach*Math.sin(angle)];
        });
        for(let i=0;i<points.length;i++){
          const j=(i+1)%points.length;
          if(previous){
            face([previous[i],points[j],points[i]],gravel);
            face([previous[i],previous[j],points[j]],gravel);
          }else face([center,points[j],points[i]],gravel);
        }
        previous=points;
      }
      // Loose grit continues beyond the packed core and breaks up its outline.
      for(let i=0;i<85;i++){
        const angle=random()*2*Math.PI,reach=.58+random()*.68;
        const cx=x+Math.cos(angle)*width*reach,cz=z+Math.sin(angle)*depth*reach;
        const y=.027+height*Math.pow(Math.max(0,1-reach),1.55);
        const size=.009+random()*.026;
        const ridge=[cx,y+size*.65,cz];
        const vertices=Array.from({length:4},(_,k)=>{
          const bearing=angle+k*1.57;
          return [cx+Math.cos(bearing)*size,y,cz+Math.sin(bearing)*size*.71];
        });
        for(let k=0;k<4;k++)face([ridge,vertices[(k+1)%4],vertices[k]],gravel);
      }
    }
    return {batches,faces,box,tube,face,space,conduit,mound,materials};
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
      for(let n=0;n<3;n++){
        const y=.12+n*(h-.2)/3;
        box(dx,y,.112,w-.11,(h-.3)/3,.04,dark);
        const pull=[[-.115,.14],[-.115,.19],[.115,.19],[.115,.14]].map(([u,v])=>[x+dx+u,y+.12,z+v*dir]);
        for(let j=1;j<pull.length;j++)mesh.conduit(pull[j-1],pull[j],.015,steel,8);
      }
    };
    const screen=(dx,y,dz,w=1,h=.65)=>{
      box(dx,y,dz,.15,.25,.14,steel);box(dx,y+.23,dz,w,h,.13,dark);box(dx,y+.3,dz+.07,w-.13,h-.14,.024,'#5d9d86',5);
    };
    const heavy=['generator','air-filtering-unit','water-collector','booze-generator','bitcoin-farm','heating'].includes(id);
    if(heavy)box(0,-.01,-.22,3.86,.09,1.72,'#474b43',1);
    box(-2.08,.23,-1.12,.26,.39,.18,shell);
    for(let j=0;j<2;j++)mesh.conduit([-2.16+j*.095,.05,-1.12],[-2.16+j*.095,.37,-1.12],.026,brass);
    if(!level){
      let seed=Array.from(id).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),7)>>>0;
      const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
      mesh.mound(-.2,-.78,1.82,.53,.085,seed);
      // Pieces are hand-sized and concentrated along the back edge. The walk lane stays open.
      for(let j=0;j<10;j++){
        const x=-1.9+3.6*random(),z=-1.12+random()*.95,r=.04+.16*random(),h=.025+r*random();
        const base=Array.from({length:5},(_,k)=>[x+Math.cos(k*1.256+.13)*r,.045,z+Math.sin(k*1.256+.13)*r*.71]);
        const top=[x+r*.21,h+.05,z],color={kind:'prop',src:'assets/hideout-materials/fracture-face.webp',tile:[.32,.32],fallback:'#746e63'};
        base.forEach((v,k)=>mesh.face([v,top,base[(k+1)%base.length]],color));
      }
      for(let i=0;i<3;i++){
        const px=-1.75+random()*3.5,pz=-.75+random()*1.55,a=random()*2.9;
        mesh.face([[0,0],[.24,0],[.24,.33],[0,.3]].map(([x,z])=>[px+Math.cos(a)*x-Math.sin(a)*z,.047,pz+Math.sin(a)*x+Math.cos(a)*z]).reverse(),
          i===0?'#a39b7d':'#656455');
      }
      const cable=[[-2.07,.23,-1.05],[-1.98,.06,-.89],[-1.71,.065,-.82],[-1.32,.06,-.95],[-.94,.058,-.8],[-.66,.061,-.66]];
      for(let j=0;j<cable.length-1;j++)mesh.conduit(cable[j],cable[j+1],.021,'#332f28',5);
      if(['workbench','defective-wall','gym'].includes(id)){
        crate(1.65,.035,-.8,.64,'#736957');crate(1.72,.52,-.8,.39,'#70604a');
      }else if(['water-collector','generator','air-filtering-unit'].includes(id)){
        tube(1.5,.04,-.84,.31,.75,'#695e4a',12);tube(1.5,.18,-.84,.33,.033,dark);tube(1.5,.66,-.84,.33,.04,dark);
      }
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
  // The service and living wings fan out from a transfer hall. Short connecting
  // rooms have their own ceiling heights and floor levels.
  const zones = [
    // name, centre X/Z, internal width/depth, bearing, ceiling
    ['hall',0,0,10.6,9.4,.035,4.5],
    ['fabrication',-13,-5.65,25.6,8.0,.40,3.68],
    ['range',-23.8,-16.2,8.5,14.8,-.11,4.05],
    ['living',13.2,-7.35,25.4,8.2,-.55,3.32],
    ['plant',21.1,-18.9,11.1,9.6,.08,4.4],
    ['gate',1.25,6.3,5.7,6,.055,2.88],
    ['ramp',1.15,12.15,3.5,7.5,0,2.95],
    ['vault',-.4,20.85,19.2,11.2,.065,3.9]
  ].map(([id,x,z,w,d,a,h])=>({id,x,z,w,d,a,h,cs:Math.cos(a),sn:Math.sin(a)}));
  const area=Object.fromEntries(zones.map(zone=>[zone.id,zone]));
  const deckHeight=z=>-1.18*clamp((z-9)/6.1,0,1);
  const world=(zone,u,v)=>({x:zone.x+u*zone.cs-v*zone.sn,z:zone.z+u*zone.sn+v*zone.cs});
  const local=(zone,x,z)=>[(x-zone.x)*zone.cs+(z-zone.z)*zone.sn,-(x-zone.x)*zone.sn+(z-zone.z)*zone.cs];
  function inside(zone,x,z,margin=0){
    const [u,v]=local(zone,x,z);return Math.abs(u)<zone.w/2+margin&&Math.abs(v)<zone.d/2+margin;
  }
  // Slots face into their own room. The long walls, end walls and alcoves are
  // chosen independently so each station has a clear approach to its equipment.
  const layout=[
    ['fabrication','workbench',4.9,'back'],['fabrication','gear-rack',-1.65,'back'],['fabrication','weapon-rack',-8.35,'back'],
    ['fabrication','intelligence-center',5.8,'front'],['fabrication','scav-case',-.95,'front'],['fabrication','stash',-8.4,'front'],
    ['range','shooting-range',0,'back'],
    ['living','heating',-7.7,'back'],['living','medstation',-1.5,'back'],['living','lavatory',5.0,'back'],
    ['living','nutrition-unit',-6.8,'front'],['living','rest-space',-.2,'front'],['living','library',6.6,'front'],
    ['living','christmas-tree',0,'right'],
    ['plant','generator',-2.9,'back'],['plant','vents',3.0,'back'],['plant','water-collector',1.1,'right'],['plant','booze-generator',-.5,'left'],
    ['hall','illumination',.10,'back'],['hall','defective-wall',1.6,'left'],
    ['gate','security',.65,'left'],
    ['vault','solar-power',-6.2,'back'],['vault','air-filtering-unit',6.25,'back'],
    ['vault','gym',-6.3,'front'],['vault','cultist-circle',0,'front'],['vault','bitcoin-farm',6.25,'front'],['vault','hall-of-fame',.1,'left']
  ];
  const slots=layout.map(([room,id,at,edge])=>{
    const r=area[room],side=edge==='left'||edge==='right';
    const u=side?(edge==='left'?-1:1)*(r.w/2-1.58):at;
    const v=side?at:(edge==='back'?-1:1)*(r.d/2-1.58);
    const angle=r.a+({back:0,front:Math.PI,left:-Math.PI/2,right:Math.PI/2}[edge]);
    return {id,...world(r,u,v),a:angle,cs:Math.cos(angle),sn:Math.sin(angle)};
  });
  const footprints=zones.map(r=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>world(r,u*r.w/2,v*r.d/2)));
  const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
  // Keep only outside edges of the union. Overlapping rooms join through real
  // doorways without hidden walls cutting across a passage.
  function enclosure(){
    const edges=[];
    footprints.forEach((poly,i)=>poly.forEach((p,n)=>{
      const q=poly[(n+1)%4],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz),ts=[0,1];
      footprints.forEach((other,j)=>{if(i===j)return;other.forEach((a,k)=>{
        const b=other[(k+1)%4],ex=b.x-a.x,ez=b.z-a.z,div=cross(dx,dz,ex,ez);
        if(Math.abs(div)<.00001)return;
        const u=cross(a.x-p.x,a.z-p.z,ex,ez)/div,v=cross(a.x-p.x,a.z-p.z,dx,dz)/div;
        if(u>.00001&&u<.99999&&v>=0&&v<=1)ts.push(u);
      });});
      ts.sort((a,b)=>a-b);
      for(let j=0;j<ts.length-1;j++){
        const t=(ts[j]+ts[j+1])/2,x=p.x+dx*t,z=p.z+dz*t;
        if(zones.some((r,h)=>h!==i&&inside(r,x+dz/len*.045,z-dx/len*.045)))continue;
        if((ts[j+1]-ts[j])*len<.04)continue;
        edges.push({x,z,a:Math.atan2(dz,dx),w:(ts[j+1]-ts[j])*len,zone:zones[i]});
      }
    }));
    return edges;
  }
  const boundary=enclosure();
  const lightSpecs=[['hall',-2,-2.7],['fabrication',-8,-2.15],['fabrication',3.2,1.95],
    ['range',2,-3.8],['living',-4,-2.7],['living',6.6,2.8],['plant',-.8,-2.9],
    ['gate',1.55,1.8],['ramp',1.35,.8],['vault',-4.6,-3.45],['vault',5.8,3.7]];
  const fixtures=lightSpecs.map(([id,u,v])=>({...world(area[id],u,v),room:id}));
  // Floor-mounted service floods, one battery marker, and independent candle cups.
  // Each flood aims across its own bay; the lamp does not floodlight the entire wing.
  const workLights=new Set([0,1,3,7,9]);
  const standHeight=i=>i===0?.10:i%3===0?.82:.32;
  function fixtureAim(i){
    if(i===0)return [-.10,.14,-.985];
    const [id,,v]=lightSpecs[i],r=area[id],s=Math.sign(v);
    const u=i%2?.57:-.57,across=s*.80;
    return [u*r.cs-across*r.sn,.38,u*r.sn+across*r.cs];
  }
  function environment(mesh,state,materials){
    mesh.occlusionKey=JSON.stringify(state.built||{});
    const {box,tube,space}=mesh;
    const colors={walls:'#666761',floor:'#454744',ceiling:'#484c4b'};
    for(const kind of Object.keys(colors)){
      const def='assets/hideout-finishes/'+(kind==='walls'?'wall':kind)+'_default.webp';
      const src=state.finishes?.[kind]||(materials.has(def)?def:null);
      if(typeof src==='string'&&/^assets\/hideout-finishes\/[\w./-]+\.(png|webp|jpg|jpeg)$/i.test(src))colors[kind]={kind,src,fallback:colors[kind]};
      else if(/^#[\da-f]{6}$/i.test(src||''))colors[kind]=src;
    }
    function plaques(u,z,h,zoneNum){
      box(u,h,z,.82,.35,.035,'#3d514e');
      for(let k=0;k<zoneNum;k++)box(u-.28+k*.12,h+.07,z+.022,.045,.19,.02,'#c7bd97');
    }
    function arch(span,height,at,shade){
      const half=span/2;
      for(const s of [-1,1]){
        box(at,.02,s*(half-.20),.27,height-.49,.23,shade);
        // Chamfer the top corners of each supporting frame.
        const x=at-.14,z=s*(half-.15),inner=s*(half-.86);
        mesh.face([[x,height-.74,z],[x,height-.27,inner],[x,height-.02,inner],[x,height-.02,z]],shade);
        mesh.face([[x+.28,height-.74,z],[x+.28,height-.02,z],[x+.28,height-.02,inner],[x+.28,height-.27,inner]],shade);
      }
      box(at,height-.22,0,.3,.20,span-.48,shade,4);
    }
    function wallDecor(r,kind,index){
      const decal=materials.get(colors[kind]?.src)?.accent;if(!decal)return;
      const mount=decal.surface||kind,[ow,oh]=decal.meters||[2,2];
      const limit=mount==='walls'?Math.min(1,(r.h-.48)/oh,5.7/ow):Math.min(1,5.9/ow,3.7/oh);
      const w=ow*limit/2,h=oh*limit/2;
      const skin={kind:'decal',src:decal.src,fallback:'#717769'};
      if(mount==='walls'){
        const edges=boundary.filter(e=>e.zone===r&&e.w>2*w+.35).sort((a,b)=>b.w-a.w);
        if(!edges.length)return;
        const e=edges[(mount===kind?0:1)%edges.length],cz=.139,cy=r.h*.52;
        space(e.x,e.z,e.a,()=>mesh.face([[-w,cy-h,cz],[w,cy-h,cz],[w,cy+h,cz],[-w,cy+h,cz]],skin,8,[[0,1],[1,1],[1,0],[0,0]]));
      }else{
        const y=mount==='floor'?.064:r.h-.018,sign=mount==='floor'?1:-1;
        const dx=index%2?1.5:-1.3;
        space(r.x,r.z,r.a,()=>mesh.face([[dx-w,y,h*sign],[dx+w,y,h*sign],[dx+w,y,-h*sign],[dx-w,y,-h*sign]],skin,mount==='ceiling'?9:8,[[0,1],[1,1],[1,0],[0,0]]));
      }
    }
    zones.forEach((r,index)=>{
      space(r.x,r.z,r.a,()=>{
        box(0,-.57,0,r.w,.59,r.d,colors.floor,1);
        box(0,r.h,0,r.w,.18,r.d,colors.ceiling,4);
        const span=r.w*.77,zRun=r.d*(index%2?.21:-.26);
        for(let section=0;section<3;section++){
          const start=-span/2+span*section/3;
          const point=t=>[start+span*t/3,r.h-.09-.19*4*t*(1-t),zRun+.035*Math.sin(Math.PI*t)];
          for(let seg=0;seg<6;seg++)mesh.conduit(point(seg/6),point((seg+1)/6),.021,dark,6);
          box(start,r.h-.13,zRun,.07,.13,.09,steel);
        }
        if(['fabrication','living','plant','vault','range'].includes(r.id)){
          const count=Math.ceil(r.w/6.2);
          for(let n=0;n<count;n++)arch(r.d,r.h,(-.5+(n+.5)/count)*r.w,index%2?'#58605a':'#666351');
          for(const side of [-1,1]){
            const z=side*(r.d/2-.44),start=-r.w/2+.35,end=r.w/2-.35;
            // Parallel rusted service runs, bolted expansion collars, and bent downpipes.
            mesh.conduit([start,r.h-.56,z],[end,r.h-.56,z],.112,'#7c664f');
            mesh.conduit([start,r.h-.36,z-side*.29],[end,r.h-.36,z-side*.29],.074,'#57665f');
            for(let u=start+1.12;u<end;u+=3.5)mesh.conduit([u,r.h-.56,z],[u+.09,r.h-.56,z],.147,'#766e5e');
            const tap=start+1.5+(side>0?2.05:0);
            mesh.conduit([tap,r.h-.55,z],[tap,r.h-1.05,z],.09,'#79634e');
            mesh.conduit([tap,r.h-1.05,z],[tap,.40,z],.068,'#766c5b');
            mesh.conduit([tap,.39,z],[tap+.52,.39,z],.07,'#766c5b');
          }
        }
        if(r.id==='fabrication'){
          for(const dx of [-9.1,-1.6,5.2]){box(dx,.035,.5,2.2,.02,.51,'#41473f');for(let j=0;j<9;j++)box(dx-.93+j*.23,.058,.5,.07,.015,.43,'#262c29');}
          // A trolley rail and suspended hook break the industrial wing's skyline.
          box(-1,r.h-.56,0,18,.17,.2,'#756650',4);box(2,r.h-.76,0,.5,.23,.35,steel);
          box(2,1.98,0,.035,.98,.035,dark);box(2.07,1.92,0,.18,.06,.06,brass);
        }else if(r.id==='range'){
          const near=-r.d/2+.9;
          for(const dx of [-2.55,0,2.55]){
            box(dx,.028,-.75,.11,.01,r.d-3.2,'#887751');
            for(let j=0;j<3;j++)box(dx,.029,near+3+j*2.5,.72,.012,.07,'#887751');
          }
          // Baffles and hanging paper carrier create depth while the range is unbuilt.
          for(let j=0;j<4;j++)box(0,r.h-.63,near+j*2,6.7,.51,.12,'#4e5650',4);
          for(const dx of [-2.9,2.9])box(dx,.1,near+.4,.5,1.1,.74,'#575743');
        }else if(r.id==='plant'){
          for(let j=0;j<2;j++){tube(-3+j*1.25,.04,2.2,.45,1.53,'#576d68',14);tube(-3+j*1.25,1.57,2.2,.45,.24,'#798780',14,.24);}
          box(-2.4,1.85,2.2,1.53,.1,.1,'#87745f');
        }else if(r.id==='hall'){
          for(const dx of [-2.75,2.75]){box(dx,3.55,0,.32,.25,7.4,steel,4);box(dx,3.79,0,.62,.07,7.45,dark,4);}
          box(0,.026,1.15,3.2,.028,1.22,'#393f3b');
          for(let j=0;j<12;j++)box(-1.45+j*.26,.06,1.15,.068,.02,1.12,'#242a28');
          // A slatted inspection hatch at the junction is visible from the entrance.
          plaques(-.75,-4.4,2.15,1);
          // An emergency wall cabinet and striped indicator below the exposed headers.
          box(2.55,.63,-4.45,.61,.96,.24,'#755247');
          box(2.55,.69,-4.30,.51,.83,.075,'#956856');
          box(2.35,1.01,-4.24,.045,.19,.049,steel);
          box(2.56,1.28,-4.245,.34,.089,.035,'#bfb18e');
          mesh.conduit([2.41,1.59,-4.45],[2.41,3.61,-4.45],.045,steel);
        }else if(r.id==='gate'){
          const z=-1.91, clear=1.04, doorTop=2.27;
          const raw={kind:'prop',src:'assets/hideout-finishes/ceiling_wallpaper.webp',fallback:'#696860'};
          const aged=window.hideoutCasingSteel?.()||'#43463f';
          // A twenty-centimetre partition carries a recessed, folded-steel frame.
          // The opening is dimensioned from the same centreline as the walk collision.
          const reach=r.w*.5-.04;
          for(const s of [-1,1]){
            const inner=clear+.11, width=reach-inner, cx=s*(inner+width*.5);
            box(cx,.006,z,width,r.h-.026,.21,colors.walls);
            box(s*(clear+.052),.012,z,.104,doorTop,.218,raw);
            box(s*(clear+.018),.012,z,.038,doorTop,.226,aged);
            box(s*(clear+.074),.012,z+.115,.118,doorTop,.018,aged);
            box(s*(clear+.075),.012,z-.115,.113,doorTop,.018,aged);
            box(s*(clear-.003),.012,z-.015,.027,doorTop,.052,'#373c38');
          }
          box(0,doorTop+.10,z,2*(clear+.11),r.h-doorTop-.12,.21,colors.walls);
          box(0,doorTop+.025,z,2*(clear+.11),.08,.211,raw);
          box(0,doorTop-.010,z,2*clear+.04,.042,.228,aged);
          box(0,doorTop+.008,z+.115,2*clear+.267,.095,.018,aged);
          box(0,doorTop+.008,z-.115,2*clear+.26,.085,.018,aged);
          // Old lever plate faces across the reveal; daylight shows through the keep.
          box(clear+.002,.914,z+.056,.015,.167,.076,'#72695c');
          box(clear-.008,.963,z+.057,.006,.064,.038,'#161c19');
          for(const h of [.935,1.064])
            mesh.conduit([clear-.006,h,z+.056],[clear-.016,h,z+.056],.007,aged,8);
          for(const h of [.27,1.75]){
            box(-clear-.04,h,z-.118,.086,.142,.015,aged);
            tube(-clear+.001,h+.008,z-.118,.020,.122,aged,10);
          }
        }else if(r.id==='ramp'){
          // The floor slopes continuously under the transverse anti-slip strips.
          for(let j=0;j<15;j++)box(0,.025,-3.45+j*.49,r.w-.47,.045,.085,'#776f59');
          for(const side of [-1,1]){
            box(side*1.49,.91,0,.08,.08,r.d,'#827257');
            for(const vz of [-3.1,-.5,2.6])box(side*1.49,.02,vz,.08,.9,.08,steel);
          }
        }else if(r.id==='vault'){
          for(const dx of [-5,5])for(const vz of [-1.9,1.9]){
            box(dx,0,vz,.51,.22,.54,'#79796a');box(dx,.22,vz,.28,3.39,.3,'#68736b');
            box(dx,1.05,vz,.30,.16,.32,'#ac965e');box(dx,3.61,vz,.59,.28,.6,steel);
          }
          box(0,3.62,0,14.2,.2,.3,'#55665f',4);
        }
      });
      if(['fabrication','living','vault','range','plant'].includes(r.id))for(const kind of ['walls','floor','ceiling'])wallDecor(r,kind,index);
    });
    // Local wear stays on exposed construction. Applied cosmetic finishes keep
    // their catalogue appearance, while chips and loose rubble remain on the floor.
    const wornSurface=name=>({kind:'decal',src:'assets/hideout-materials/'+name+'.webp',fallback:'#72695a'});
    const wet=wornSurface('damp-seam'),plaster=wornSurface('spalled-plaster'),silt=wornSurface('silt');
    const bareWall=!state.finishes?.walls || String(state.finishes.walls).endsWith('/wall_default.webp');
    const bareFloor=!state.finishes?.floor || String(state.finishes.floor).endsWith('/floor_default.webp');
    function edgesOfRoom(e,index){
      if(e.w<1.2)return;
      let seed=6701+index*179;
      const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const uv=[[0,1],[1,1],[1,0],[0,0]];
      const wallPatch=(x,y,w,h,z,skin)=>mesh.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],skin,8,uv);
      const groups=Math.max(1,Math.floor(e.w/3.4));
      for(let k=0;k<groups;k++){
        const cell=e.w/groups, x=(k+.3+random()*.4)*cell-e.w/2;
        const w=Math.min(cell*.72,1.4+random()*1.6);
        if(bareWall){
          wallPatch(x,.03,w,.45+random()*.96,.129,wet);
          const style=(index*7+k*3)%11;
          const leakHeight=.55+random()*.95;
          if(style%3!==1)wallPatch(x,e.zone.h-leakHeight,Math.min(cell*.91,w*1.2),leakHeight,.132,wornSurface('drip'));
          if(style%3===0)wallPatch(x,.08,w,.6+random()*.5,.133,wornSurface('mineral-leak'));
          if(style%2===0)wallPatch(x,.32+random()*.48,w*.84,1.15,.135,wornSurface('base-paint-crack'));
          if(style===1||style===5)wallPatch(x,.55+random()*.68,w*.72,.65,.134,wornSurface('broken-render'));
          if(style===0)wallPatch(x,.48,w*.54,.62,.136,wornSurface('exposed-masonry'));
          if(style===4||style===8)wallPatch(x,.71,w*.65,.99,.136,wornSurface(style===4?'service-mark-7':'service-mark-1'));
        }
        if(bareFloor)mesh.face([[x-w/2,.037,.16],[x+w/2,.037,.16],[x+w/2,.037,1.25],[x-w/2,.037,1.25]],silt,8,uv);
        if((index+k)%3===1)continue;
        // Jagged masonry fragments with separate fractured top and side planes.
        for(let j=0;j<12;j++){
          const cx=x+(random()-.5)*w, cz=.22+random()**2*.91;
          const r=.017+random()**2*.095, h=r*(.25+random()*.65), a=random()*6.28;
          const ring=[],top=[];
          for(let q=0;q<5;q++){
            const angle=a+q*1.257,rad=r*(.7+random()*.48);
            const dx=Math.cos(angle)*rad,dz=Math.sin(angle)*rad;
            ring.push([cx+dx,.026,cz+dz]);top.push([cx+dx*.72,.032+h*(.58+random()*.42),cz+dz*.68]);
          }
          const brokenStone={kind:'prop',src:'assets/hideout-materials/fracture-face.webp',tile:[.27,.27],fallback:'#726f67'};
          for(let q=0;q<5;q++)mesh.face([ring[q],top[q],top[(q+1)%5],ring[(q+1)%5]],brokenStone);
          mesh.face(top.reverse(),brokenStone);
        }
      }
    }
    // A collapsed strip of plaster and masonry at the hall worklight. Large tilted
    // pieces cast silhouettes across the fine aggregate and expose broken edges.
    function rubblePile(room,x,z,width,depth,seed){
      const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const concrete={kind:'prop',src:'assets/hideout-finishes/ceiling_concrete.webp',fallback:'#989082'};
      const stone={kind:'prop',src:'assets/hideout-materials/fracture-face.webp',fallback:'#686155'};
      const paint={kind:'prop',src:'assets/hideout-finishes/wall_default.webp',fallback:'#849282'};
      const at=world(room,x,z);
      space(at.x,at.z,room.a,()=>{
        mesh.mound(0,0,width*1.08,depth*1.1,.32,seed);
        for(let i=0;i<194;i++){
          const angle=rand()*Math.PI*2,dist=Math.sqrt(rand());
          const cx=Math.cos(angle)*dist*width,cz=Math.sin(angle)*dist*depth;
          const radius=(i<14?.115+rand()*.18:.018+rand()**2*.12)*(1.06-dist*.38);
          const height=radius*(.2+rand()*.62),baseY=.028+Math.pow(1-dist,1.8)*.29;
          const tiltX=(rand()-.5)*.9,tiltZ=(rand()-.5)*1.0;
          const bottom=[],lip=[],face=[],count=5+Math.floor(rand()*3),rotation=rand()*6.28;
          for(let v=0;v<count;v++){
            const a=rotation+(v+rand()*.32)*Math.PI*2/count,r=radius*(.73+rand()*.49);
            const dx=Math.cos(a)*r,dz=Math.sin(a)*r*.73;
            const y=Math.max(.036,baseY+height+dx*tiltX+dz*tiltZ);
            bottom.push([cx+dx*.90,Math.max(.022,y-height-.035),cz+dz*.89]);
            lip.push([cx+dx,y,cz+dz]);face.push([cx+dx*.89,y+.014,cz+dz*.92]);
          }
          for(let v=0;v<count;v++){
            const k=(v+1)%count;
            mesh.face([bottom[v],lip[v],lip[k],bottom[k]],stone);
            mesh.face([lip[v],face[v],face[k],lip[k]],concrete);
          }
          mesh.face(face.reverse(),i%7===0?paint:i%3===0?concrete:stone);
        }
        for(let i=0;i<3;i++){
          const u=(rand()-.5)*width,v=(rand()-.45)*depth;
          mesh.conduit([u,.07,v],[u+.41,.21+i*.05,v+.09],.012,'#79634e');
          mesh.conduit([u+.41,.21+i*.05,v+.09],[u+.56,.18+i*.05,v+.21],.012,'#79634e');
        }
      });
    }
    rubblePile(area.hall,-2.05,-3.85,1.65,.74,713);
    rubblePile(area.fabrication,-3.75,-3.48,1.28,.49,9821);
    rubblePile(area.plant,3.27,-3.49,1.18,.64,629);
    boundary.forEach((e,index)=>{
      space(e.x,e.z,e.a,()=>{
        const h=e.zone.h;
        edgesOfRoom(e,index);
        box(0,-.02,0,e.w+.025,h+.04,.25,colors.walls,2);
        box(0,.06,.14,e.w,.18,.105,'#5a6259');
        if(e.zone.id==='plant')mesh.conduit([-e.w*.49,.92,.17],[e.w*.49,.92,.17],.029,steel);
        box(0,h-.13,.12,e.w,.14,.12,'#464f49',4);
        if(e.w>4.3 && index%3===1){
          const n=1;
          for(let j=0;j<n;j++){
            const u=e.w*((j+.42)/n-.5);
            box(u,.11,.17,.12,h-.39,.1,'#71786c');
            box(u,1.2,.25,.28,.46,.12,'#626f67');
            box(u,1.47,.325,.2,.09,.035,'#2b3936');
            if(index%3===0)plaques(u+.55,.14,1.75,1+index%3);
          }
        }
      });
    });
    for(const [index,f] of fixtures.entries()){
      const r=area[f.room];
      space(f.x,f.z,r.a,()=>{
        // Permanent bulkhead lanterns provide navigation even before Illumination is built.
        const support=standHeight(index);
        if(workLights.has(index)){
          for(const x of [-.17,.17]){
            box(x,0,0,.037,.038,.33,'#4f4d3f');
            box(x,.025,0,.028,support+.14,.035,'#706b52');
            box(x,support+.12,0,.058,.056,.067,'#817858');
          }
          box(0,.025,-.12,.34,.035,.035,'#313637');
          box(0,support+.035,0,.31,.19,.10,'#353936');
          const direction=Math.sign(lightSpecs[index][2]);
          box(0,support+.063,direction*.056,.255,.143,.016,'#ced6cc',6);
          for(const x of [-.08,0,.08])box(x,support+.054,direction*.073,.009,.16,.012,'#535854');
          if(index===0){
            // Frosted wraparound lens and two end caps on the portable inspection light.
            box(0,support+.219,0,.27,.029,.102,'#ecf8ec',6);
            for(const x of [-.143,.143])box(x,support+.192,0,.024,.065,.117,'#514d3d');
            const lead=[[.15,.06,.04],[.27,.036,.22],[.56,.034,.33],[.83,.034,.22],[1.05,.034,-.10],[1.31,.034,-.31],[1.64,.034,-.32]];
            for(let j=1;j<lead.length;j++)mesh.conduit(lead[j-1],lead[j],.017,'#302c26',6);
            // A battery-backed amber telltale marks the opening past the portable lamp.
            const wire=[[-2.5,r.h-.10,.80],[-1.80,r.h-.24,.82],[-1.25,r.h-.26,.84],[-.5,r.h-.13,.86]];
            for(let j=1;j<wire.length;j++)mesh.conduit(wire[j-1],wire[j],.011,'#272824',5);
            tube(-1.25,r.h-.42,.84,.037,.16,'#3a372c');
            tube(-1.25,r.h-.49,.84,.042,.07,'#f2a04d',8,.046,5);
          }
        }else if(index===6){
          tube(0,0,0,.09,.13,'#393e37');
          tube(0,.13,0,.046,.25,'#8ae67c',10,.042,5);
        }else{
          box(0,0,0,.28,support,.26,'#443c32');
          tube(0,support,0,.10,.035,'#453e35');
          tube(0,support+.035,0,.051,.125,'#c8af84',10,.045);
          tube(0,support+.16,0,.014,.063,'#ffd882',8,.002,6);
        }
        if((state.built?.illumination||0)>=2){
          box(0,r.h-.62,0,.035,.62,.035,dark);tube(0,r.h-.71,0,.3,.14,'#697067',12,.11);
          tube(0,r.h-.83,0,.105,.12,'#e0c18d',9,.065,10);
        }
        if((state.built?.illumination||0)>=3){
          box(.65,r.h-.14,0,1.15,.1,.26,steel,4);
          for(const vz of [-.065,.065])box(.65,r.h-.19,vz,1.04,.056,.04,'#dce8de',11);
        }
        if((state.built?.['christmas-tree']||0)>0){
          box(0,r.h-.42,.3,3.4,.035,.035,dark);
          for(let j=0;j<6;j++)tube(-1.45+j*.58,r.h-.58,.3,.06,.15,['#d3ae6b','#89a68b','#bc7e70'][j%3],8,.03,12);
        }
      });
    }
    for(const slot of slots)space(slot.x,slot.z,slot.a,()=>fitouts(mesh,{id:slot.id,x:0,z:0,dir:1},state.built?.[slot.id]||0,state.posters?.[slot.id]));
    window.dressHideoutEnvironment?.(mesh,area,slots,state);
  }
  // A compact world-space distance field describes actual solid geometry. It is
  // rebuilt when stations change, so contact and light occlusion follow installs.
  // Thirty-two horizontal slices fit into a single WebGL 1 luminance texture.
  const fieldSize=[256,32,248],fieldOrigin=[-32,-2.6,-29],cell=.245,fieldRange=3.2;
  function distanceField(faces){
    const [nx,ny,nz]=fieldSize,plane=nx*nz;
    const field=new Float32Array(plane*ny);field.fill(1e7);
    const index=(p)=>p[0]+p[2]*nx+p[1]*plane;
    for(const f of faces){
      if(f.material>=5)continue;
      const pts=f.points.map(p=>p.map((v,i)=>(v-fieldOrigin[i])/cell-.5));
      const abs=f.normal.map(Math.abs),k=abs.indexOf(Math.max(...abs)),u=(k+1)%3,v=(k+2)%3;
      if(abs[k]<.4)continue;
      for(let i=1;i<pts.length-1;i++){
        const a=pts[0],b=pts[i],c=pts[i+1];
        const du1=b[u]-a[u],dv1=b[v]-a[v],du2=c[u]-a[u],dv2=c[v]-a[v],det=du1*dv2-dv1*du2;
        if(Math.abs(det)<.17)continue;
        const minU=clamp(Math.floor(Math.min(a[u],b[u],c[u])),0,fieldSize[u]-1),maxU=clamp(Math.ceil(Math.max(a[u],b[u],c[u])),0,fieldSize[u]-1);
        const minV=clamp(Math.floor(Math.min(a[v],b[v],c[v])),0,fieldSize[v]-1),maxV=clamp(Math.ceil(Math.max(a[v],b[v],c[v])),0,fieldSize[v]-1);
        const p=[0,0,0];
        for(let z=minV;z<=maxV;z++)for(let x=minU;x<=maxU;x++){
          const l=((x-a[u])*dv2-(z-a[v])*du2)/det,m=(du1*(z-a[v])-dv1*(x-a[u]))/det;
          if(l<-.035||m<-.035||l+m>1.035)continue;
          const j=Math.round(a[k]+l*(b[k]-a[k])+m*(c[k]-a[k]));if(j<0||j>=fieldSize[k])continue;
          p[u]=x;p[v]=z;p[k]=j;field[index(p)]=0;
        }
      }
    }
    // Exact separable squared-Euclidean distance transform on each grid line.
    const max=Math.max(nx,ny,nz),input=new Float32Array(max),sites=new Int32Array(max),boundary=new Float32Array(max+1);
    function line(first,stride,n){
      for(let q=0;q<n;q++)input[q]=field[first+q*stride];
      let k=0;sites[0]=0;boundary[0]=-Infinity;boundary[1]=Infinity;
      for(let q=1;q<n;q++){
        let j=sites[k],s=((input[q]+q*q)-(input[j]+j*j))/(2*(q-j));
        while(s<=boundary[k]){j=sites[--k];s=((input[q]+q*q)-(input[j]+j*j))/(2*(q-j));}
        sites[++k]=q;boundary[k]=s;boundary[k+1]=Infinity;
      }
      k=0;
      for(let q=0;q<n;q++){while(boundary[k+1]<q)k++;const d=q-sites[k];field[first+q*stride]=input[sites[k]]+d*d;}
    }
    for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)line(y*plane+z*nx,1,nx);
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)line(y*plane+x,nx,nz);
    for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)line(z*nx+x,plane,ny);
    const pixels=new Uint8Array(field.length),w=8*nx;
    for(let y=0;y<ny;y++){
      const base=Math.floor(y/8)*nz*w+(y%8)*nx;
      for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)pixels[base+z*w+x]=Math.min(255,Math.round(Math.sqrt(field[y*plane+z*nx+x])*cell*255/fieldRange));
    }
    return {pixels,w,h:nz*Math.ceil(ny/8)};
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
      precision highp sampler2D;
      varying vec3 P,N,C; varying float M,depth; varying vec2 UV;
      uniform float walk,roof,lightMode,night,hasMap,alphaMap,shadowPass,shadowReady,surfaceMetal,hasRelief,defaultFloor;
      uniform vec3 eye;
      uniform vec4 lamps[${fixtures.length}];
      uniform sampler2D diffuseMap,occlusionMap,shadowMap,reliefMap; uniform vec4 tiling;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      float fieldSlice(vec2 xz,float y){
        vec2 tile=vec2(mod(y,8.),floor(y*.125));
        return texture2D(occlusionMap,(tile*vec2(256.,248.)+xz+.5)/vec2(2048.,992.)).r*3.2;
      }
      float clearance(vec3 pos){
        vec3 grid=(pos-vec3(-32.,-2.6,-29.))/.245-.5;
        grid=clamp(grid,vec3(0.),vec3(255.,31.,247.));
        float iy=floor(grid.y);
        return mix(fieldSlice(grid.xz,iy),fieldSlice(grid.xz,min(31.,iy+1.)),fract(grid.y));
      }
      float contact(vec3 p,vec3 n){
        float near=1.-clamp((clearance(p+n*.31)+.058)/.31,0.,1.);
        float mid=1.-clamp((clearance(p+n*.69)+.07)/.69,0.,1.);
        float far=1.-clamp((clearance(p+n*1.28)+.08)/1.28,0.,1.);
        return clamp(1.-(.46*near+.41*mid+.34*far),.22,1.);
      }
      vec2 pack16(float d){
        vec2 p=fract(min(d,.99998)*vec2(1.,255.));p.x-=p.y/255.;return p;
      }
      vec2 moments(vec2 uv){
        vec4 raw=texture2D(shadowMap,uv);return vec2(raw.r+raw.g/255.,raw.b+raw.a/255.);
      }
      float visibility(vec4 light,vec3 n,float ndl){
        if(shadowReady<.5)return 1.;
        vec3 d=P+n*.025-light.xyz;
        vec3 a=abs(d);vec2 p;float face;
        if(a.x>=a.y&&a.x>=a.z){
          if(d.x>=0.){p=vec2(-d.z,d.y)/a.x;face=0.;}
          else{p=vec2(d.z,d.y)/a.x;face=1.;}
        }else if(a.y>=a.z){
          if(d.y>=0.){p=vec2(d.x,-d.z)/a.y;face=2.;}
          else{p=vec2(d.x,d.z)/a.y;face=3.;}
        }else{
          if(d.z>=0.){p=d.xy/a.z;face=4.;}
          else{p=vec2(-d.x,d.y)/a.z;face=5.;}
        }
        vec2 pixel=1./vec2(960.,${(fixtures.length*160).toFixed(1)});
        vec2 uv=(vec2(face,floor(light.w))*160.+clamp((p*.5+.5)*160.,vec2(2.5),vec2(157.5)))*pixel;
        vec2 m=(moments(uv)*2.+moments(uv+pixel*vec2(1.2,.6))+moments(uv+pixel*vec2(-1.2,-.6))+
          moments(uv+pixel*vec2(-.6,1.2))+moments(uv+pixel*vec2(.6,-1.2)))/6.;
        float t=max(0.,length(d)-.035-.06*(1.-ndl))/28.;
        float delta=max(t-m.x,0.);
        float variance=max(m.y-m.x*m.x,.0000035);
        float probability=variance/(variance+delta*delta);
        return mix(.10,1.,smoothstep(.17,.94,probability));
      }
      bool flood(float id){return id==0.||id==1.||id==3.||id==7.||id==9.;}
      vec3 aim(float id){
        ${fixtures.map((_,i)=>'if(id=='+i+'.)return vec3('+fixtureAim(i).map(v=>v.toFixed(5)).join(',')+');').join('\n')}
        return vec3(0.,1.,0.);
      }
      vec3 lampTint(float id,float seed){
        if(lightMode<1.5){
          if(id==6.)return vec3(.14,1.,.065);
          if(id==0.)return vec3(.91,1.,.94);
          if(flood(id))return mix(vec3(.79,.86,.69),vec3(1.,.79,.53),seed);
          return mix(vec3(1.,.28,.055),vec3(1.,.52,.16),seed);
        }
        if(lightMode<2.5)return mix(vec3(1.,.68,.35),vec3(1.,.84,.60),seed);
        if(lightMode<3.5)return mix(vec3(.63,.90,.92),vec3(.91,.97,.82),seed);
        return mix(vec3(.36,.89,.65),vec3(1.,.50,.24),step(.47,seed));
      }
      float lampEnergy(float id,float seed){
        if(lightMode<1.5){
          if(id==6.)return 2.75;
          if(id==0.)return 27.;
          if(flood(id))return 15.+8.*seed;
          return lightMode<.5?.075:2.85+seed*1.3;
        }
        float power=lightMode<2.5?12.:lightMode<3.5?18.:7.;
        return power*(.70+.65*seed);
      }
      vec3 illuminate(vec4 lamp,vec3 n,vec3 v,vec3 albedo,float metal,float rough){
        vec3 delta=lamp.xyz-P;float d=max(length(delta),.065);vec3 l=delta/d;
        float ndl=max(0.,dot(n,l));
        float seed=fract(lamp.w),id=floor(lamp.w);
        float falloff=lampEnergy(id,seed)/(.36+d*d);
        if(lightMode<1.5&&flood(id)){
          float beam=dot(-l,normalize(aim(id)));
          falloff*=.022+.978*smoothstep(id==0.?.58:.41,.94,beam);
        }else if(lightMode>=1.5){
          falloff*=.18+.82*smoothstep(-.25,.88,l.y);
        }
        if(falloff<.018)return vec3(0.);
        float transmit=visibility(lamp,n,ndl);
        float broad=max(0.,dot(n,l)*.45+.55);
        vec3 h=normalize(l+v);float ndh=max(0.,dot(n,h)),vdh=max(0.,dot(v,h));
        float shine=mix(144.,6.,rough*rough);
        vec3 fresnel=mix(vec3(.035),albedo*.49+.12,metal);
        fresnel+=(1.-fresnel)*pow(1.-vdh,5.);
        vec3 glossy=fresnel*pow(ndh,shine)*(shine*.105+.32)*ndl;
        vec3 bounce=albedo*(.011+.022*broad)*mix(.22,1.,transmit);
        return lampTint(id,seed)*falloff*((albedo*ndl*(1.-metal*.35)+glossy)*transmit+bounce);
      }
      vec3 glow(vec4 lamp,vec3 v){
        vec3 e=lamp.xyz-eye;float ray=dot(e,-v);
        if(ray<=.03||ray>length(P-eye)+.12)return vec3(0.);
        float r2=dot(e+v*ray,e+v*ray);
        float seed=fract(lamp.w);
        float id=floor(lamp.w),strength=min(1.,lampEnergy(id,seed)*.15);
        if(lightMode<1.5&&flood(id))strength*=.08+.92*smoothstep(-.1,.85,dot(normalize(-e),normalize(aim(id))));
        float veil=0.;
        if(lightMode<1.5&&flood(id)&&r2<8.){
          // Approximate a short dusty shaft. Integrate only the part before the
          // first visible solid surface so a closed doorway occludes the beam.
          vec3 axis=normalize(aim(id));
          float start=max(.05,ray-2.8),end=min(length(P-eye),ray+2.8);
          for(int k=0;k<4;k++){
            vec3 samplePos=eye-v*mix(start,end,(float(k)+.5)*.25)-lamp.xyz;
            float along=dot(samplePos,axis);
            float radial=length(samplePos-axis*along);
            veil+=smoothstep(.12,.44,along)*(1.-smoothstep(1.,3.,along))*
              (1.-smoothstep(.08,.19+max(along,0.)*.28,radial));
          }
          veil*=max(0.,end-start)*.0015;
        }
        float lensEdge=id==0.?exp(-r2*105.)*.09:0.;
        return lampTint(id,seed)*((exp(-r2*28.)*.07+exp(-r2*220.)*.43)*strength+veil+lensEdge);
      }
      void main(){
        if(shadowPass>.5){
          float dist=length(P-eye);
          if(dist<.38||M>=4.5)discard;
          float z=clamp(dist/28.,0.,.99997);
          gl_FragColor=vec4(pack16(z),pack16(z*z));return;
        }
        if(((M>3.5&&M<4.5)||(M>8.5&&M<9.5)||M>9.5&&M<11.5)&&roof<.5)discard;
        vec3 base=C;
        float opacity=1.;
        if(M>7.5&&M<9.5&&hasMap<.5)discard;
        if(hasMap>.5){
          vec2 st=UV*tiling.xy+tiling.zw;
          if(M>7.5)st=clamp(st,.0005,.9995);
          vec4 texel=texture2D(diffuseMap,st);
          if(M>7.5){opacity=texel.a;if(opacity<.01)discard;}
          base=mix(base,texel.rgb,alphaMap>.5?texel.a:(surfaceMetal>.0?.68:1.));
        }
        vec3 n=normalize(N),view=normalize(eye-P);
        vec2 surface=abs(n.y)>.6?P.xz:vec2(dot(P.xz,vec2(n.z,-n.x)),P.y);
        // Existing finishes retain their authored markings. Wear is confined to bare pieces.
        float neutral=1.-smoothstep(.06,.145,max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b)));
        float metal=surfaceMetal>0.?surfaceMetal:(M<.5&&hasMap<.5?neutral*smoothstep(.08,.32,base.g)*.78:0.);
        float patina=noise(surface*1.65+vec2(2.3,5.4))*.68+noise(surface*6.6)*.32;
        if(hasMap<.5&&M<4.5){
          base*=.92+.12*patina;
          vec2 scratches=vec2(surface.x*45.,surface.y*1.8);
          base+=vec3(.035,.030,.022)*metal*smoothstep(.87,.98,noise(scratches))*(1.-smoothstep(4.,12.,depth));
          base=mix(base,vec3(.30,.226,.156),metal*.22*smoothstep(.62,.82,patina));
        }
        float rough=clamp(.78-metal*.47+(patina-.5)*.12,.22,.92);
        float ao=contact(P,n);
        if(hasRelief>.5){
          // The Unity normal X and Y channels have been unpacked offline.
          vec3 detail=texture2D(reliefMap,UV).rgb;
          vec2 xy=detail.rg*2.-1.;
          vec3 tangent=abs(n.y)>.5?normalize(vec3(1.,0.,0.)-n*n.x):normalize(vec3(n.z,0.,-n.x));
          vec3 bitangent=abs(n.y)>.5?normalize(cross(n,tangent))*sign(n.y):normalize(cross(n,tangent));
          n=normalize(n*sqrt(max(.025,1.-dot(xy,xy)))+tangent*xy.x+bitangent*xy.y);
          rough=clamp(mix(rough,1.-detail.b,.65),.17,.96);
        }
        if(defaultFloor>.5){
          float damp=smoothstep(.49,.72,noise(P.xz*.38)*.66+noise(P.xz*1.9)*.28+noise(P.xz*12.)*.06);
          rough=mix(rough,.26,damp*.72);
          base*=1.-.2*damp;
        }
        vec3 albedo=pow(clamp(base,0.,1.),vec3(2.05));
        vec3 top=mix(vec3(.013,.018,.017),vec3(.059,.064,.057),smoothstep(1.,3.,lightMode));
        vec3 hem=mix(vec3(.0034,.0037,.0028),top,n.y*.42+.51);
        vec3 radiance=albedo*hem*ao*mix(.65,1.,smoothstep(.1,1.,lightMode));
        for(int i=0;i<${fixtures.length};i++){
          vec4 lamp=lamps[i];vec3 delta=lamp.xyz-P;float d2=dot(delta,delta);
          float weight=1.-smoothstep(44.,144.,d2);
          if(weight>0.)radiance+=weight*illuminate(lamp,n,view,albedo,metal,rough);
          if(walk>.5&&d2<81.)radiance+=glow(lamp,view);
        }
        // The emergency indicators have their own low-power circuit.
        if(M>4.5&&M<5.5)radiance+=albedo*.64;
        if(M>5.5&&M<6.5){
          bool lens=base.b>.57;
          radiance+=lens?vec3(1.3,1.33,1.02):vec3(2.5,1.28,.29)*step(.5,lightMode);
        }
        if(M>9.5&&M<10.5&&abs(lightMode-2.)<.2)radiance+=vec3(2.45,1.72,.82);
        if(M>10.5&&M<11.5&&abs(lightMode-3.)<.2)radiance+=vec3(1.55,2.05,1.80);
        if(M>11.5&&abs(lightMode-4.)<.2)radiance+=albedo*2.6;
        // A gentle shoulder preserves the colour in fixtures and lit metal.
        vec3 mapped=radiance/(.96+radiance);
        mapped*=mix(.78,1.,smoothstep(.0,.075,dot(mapped,vec3(.21,.72,.07))));
        vec3 color=pow(clamp(mapped,0.,1.),vec3(1./2.16));
        float haze=(1.-exp(-max(depth-5.,0.)*.014))*walk;
        color=mix(color,vec3(.07,.078,.064),haze*.33);
        if(night>.5){
          float l=dot(albedo*(.37+.58*ao)+radiance,vec3(.23,.58,.19));
          float response=sqrt(l/(l+.27));
          color=vec3(.22,.85,.34)*response*(.95+.05*patina);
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
    const u=Object.fromEntries(['eye','up','right','forward','lens','walk','roof','lightMode','night','tiling','hasMap','diffuseMap','occlusionMap','alphaMap','shadowPass','shadowMap','shadowReady','surfaceMetal','defaultFloor','hasRelief','reliefMap','lamps[0]'].map(k=>[k,gl.getUniformLocation(prog,k)]));
    gl.enable(gl.DEPTH_TEST);
    const pending=new Map(),white=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,white);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    const occlusionTex=gl.createTexture();
    const shadowTex=gl.createTexture(),depthAttachment=gl.createRenderbuffer(),shadowTarget=gl.createFramebuffer();
    const tileSize=160,atlasWidth=tileSize*6,atlasHeight=tileSize*fixtures.length;
    gl.bindTexture(gl.TEXTURE_2D,shadowTex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,atlasWidth,atlasHeight,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depthAttachment);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,atlasWidth,atlasHeight);
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTex,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthAttachment);
    const shadowSupported=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    let ranges=[],disposed=false,fieldKey=null,shadowKey=null,vertexCount=0;
    const cubeAxes=[
      [[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],
      [[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],
      [[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]
    ];
    const lightsByMode=Array.from({length:5},(_,mode)=>new Float32Array(fixtures.flatMap((f,i)=>{
      const r=area[f.room],low=standHeight(i)+(workLights.has(i)?.13:.22);
      const y=deckHeight(f.z)+(mode>=2?r.h-.80:low)+(mode===3?.60:0);
      const seed=Math.min(.99,(i*37+17)%101/100);
      return [f.x+(mode===3?.65*r.cs:0),y,f.z+(mode===3?.65*r.sn:0),i+seed];
    })));
    function bakeShadows(mode){
      const key=fieldKey+'|'+mode;
      if(!shadowSupported||key===shadowKey)return;
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,white);gl.uniform1i(u.shadowMap,2);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,white);
      gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget);gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.depthMask(true);
      gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.shadowPass,1);gl.uniform1f(u.walk,1);gl.uniform4f(u.lens,1,1,0,0);
      fixtures.forEach((_,i)=>{
        const lamps=lightsByMode[mode];gl.uniform3f(u.eye,lamps[i*4],lamps[i*4+1],lamps[i*4+2]);
        cubeAxes.forEach(([forward,right,up],face)=>{
          gl.viewport(face*tileSize,i*tileSize,tileSize,tileSize);
          gl.uniform3fv(u.forward,forward);gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);
          gl.drawArrays(gl.TRIANGLES,0,vertexCount);
        });
      });
      gl.uniform1f(u.shadowPass,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DITHER);
      shadowKey=key;
    }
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
      };img.src=surfaceImage(src);
    }
    return {
      set(mesh){
        let offset=0;
        if(fieldKey!==mesh.occlusionKey){
          const atlas=distanceField(mesh.faces);
          gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,occlusionTex);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,atlas.w,atlas.h,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,atlas.pixels);
          for(const filter of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
          for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
          gl.activeTexture(gl.TEXTURE0);fieldKey=mesh.occlusionKey;
        }
        // Release replaced finishes; browsing the entire catalog should not retain every GPU image.
        for(const [src,item] of pending)if(!mesh.batches.has(src)){if(item.texture)gl.deleteTexture(item.texture);pending.delete(src);}
        ranges=[];
        const floats=new Float32Array([...mesh.batches.values()].reduce((sum,list)=>sum+list.length,0));
        for(const [src,batch] of mesh.batches){
          const material=mesh.materials.get(src);
          const normalChannel=material?.property==='_MainTex0'?'_BumpMap0':'_BumpMap';
          const propRelief={'assets/hideout-materials/loose-aggregate.webp':'loose-aggregate','assets/hideout-materials/steel.webp':'ceiling_story_01_and_survived','assets/hideout-materials/iron.webp':'ceiling_story_01_and_survived','assets/hideout-materials/wood.webp':'floor_woodplane'};
          const reliefId=material?.channels?.[normalChannel]?material.id:propRelief[src];
          const relief=reliefId?'assets/hideout-relief/'+reliefId+'.webp':null;
          load(relief);
          ranges.push({src,relief,first:offset/12,count:batch.length/12,decal:batch[9]>7.5&&batch[9]<9.5});floats.set(batch,offset);offset+=batch.length;load(src);
        }
        ranges.sort((a,b)=>Number(a.decal)-Number(b.decal));
        gl.bufferData(gl.ARRAY_BUFFER,floats,gl.STATIC_DRAW);vertexCount=floats.length/12;
      },
      draw(camera,state){
        const mode=Math.max(0,['off','candles','bulbs','tubes','decor'].indexOf(state.lighting));
        bakeShadows(mode);
        gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.037,.048,.048,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        for(const k of ['eye','right','up','forward'])gl.uniform3fv(u[k],camera[k]);gl.uniform4f(u.lens,camera.sx,camera.sy,camera.shift||0,0);
        gl.uniform1f(u.roof,camera.showRoof?1:0);
        gl.uniform1f(u.walk,camera.walk?1:0);gl.uniform1f(u.night,state.night?1:0);
        gl.uniform1f(u.lightMode,mode);
        gl.uniform4fv(u['lamps[0]'],lightsByMode[mode]);
        gl.uniform1i(u.diffuseMap,0);
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,occlusionTex);gl.uniform1i(u.occlusionMap,1);gl.activeTexture(gl.TEXTURE0);
        gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadowSupported?shadowTex:white);gl.uniform1i(u.shadowMap,2);gl.uniform1f(u.shadowReady,shadowSupported?1:0);gl.activeTexture(gl.TEXTURE0);
        for(const {src,relief,first,count,decal} of ranges){
          if(decal){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
          const tex=pending.get(src)?.texture;
          gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex||white);
          gl.uniform1f(u.hasMap,tex?1:0);gl.uniform1f(u.alphaMap,src?.startsWith('assets/story/')?1:0);
          const normalTexture=relief&&pending.get(relief)?.texture;
          gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,normalTexture||white);
          gl.uniform1i(u.reliefMap,3);gl.uniform1f(u.hasRelief,normalTexture?1:0);gl.activeTexture(gl.TEXTURE0);
          gl.uniform1f(u.defaultFloor,src==='assets/hideout-finishes/floor_default.webp'?1:0);
          gl.uniform1f(u.surfaceMetal,src==='assets/hideout-materials/steel.webp'?.69:src==='assets/hideout-materials/iron.webp'?.45:0);
          gl.uniform4f(u.tiling,1,1,0,0);
          gl.drawArrays(gl.TRIANGLES,first,count);
        }
        gl.disable(gl.BLEND);gl.depthMask(true);
      },
      dispose(){disposed=true;for(const entry of pending.values())if(entry.texture)gl.deleteTexture(entry.texture);gl.deleteTexture(shadowTex);gl.deleteRenderbuffer(depthAttachment);gl.deleteFramebuffer(shadowTarget);gl.deleteTexture(occlusionTex);gl.deleteTexture(white);gl.deleteBuffer(buffer);gl.deleteProgram(prog);}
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
      };img.src=surfaceImage(src);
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
    // Icon centers on the user-supplied stitched hideout view, normalized to image dimensions.
    const overviewPositions = {
      'shooting-range':[.296,.249],workbench:[.428,.274],lavatory:[.311,.421],
      stash:[.445,.552],vents:[.596,.532],security:[.532,.658],
      'rest-space':[.803,.088],medstation:[.728,.191],heating:[.885,.178],
      'water-collector':[.642,.323],illumination:[.594,.403],'cultist-circle':[.732,.831]
    };
    // Additional planner stations occupy the unused bays in the captured overview.
    const plannerPins={
      'weapon-rack':[.180,.139],'gear-rack':[.239,.195],'scav-case':[.341,.327],
      'intelligence-center':[.424,.391],'defective-wall':[.515,.457],
      library:[.777,.205],'nutrition-unit':[.729,.28],'christmas-tree':[.698,.361],
      generator:[.69,.424],'booze-generator':[.648,.497],
      'solar-power':[.651,.73],'air-filtering-unit':[.735,.71],
      gym:[.675,.885],'bitcoin-farm':[.786,.886],'hall-of-fame':[.614,.812]
    };
    const photo=document.createElement('div');
    photo.setAttribute('role','img');
    photo.setAttribute('aria-label','Hideout overview with angled room wings, connecting hallway and lower chamber');
    // Cover the baked-in badges with feathered samples from the adjoining wall or
    // floor. Live, zoom-independent markers are drawn over this background.
    const bakedMarkers=[
      [456,252,381,299],[659,277,734,322],[478,433,415,383],
      [683,568,749,553],[916,547,996,521],[817,678,750,676],
      [1236,91,1181,147],[1118,193,1165,132],[1358,182,1308,248],
      [987,329,1041,263],[913,414,990,421],[1126,855,1206,848]
    ];
    for(const [x,y,sampleX,sampleY] of bakedMarkers){
      const patch=document.createElement('span'), size=76;
      patch.style.left=((x-size/2)/1536*100)+'%';
      patch.style.top=((y-size/2)/1024*100)+'%';
      patch.style.width=(size/1536*100)+'%';
      patch.style.height=(size/1024*100)+'%';
      patch.style.backgroundSize=(1536/size*100)+'% '+(1024/size*100)+'%';
      patch.style.backgroundPosition=((sampleX-size/2)/(1536-size)*100)+'% '+((sampleY-size/2)/(1024-size)*100)+'%';
      photo.append(patch);
    }
    photo.className='hideout-panorama';
    viewport.append(photo);
    const overlay=document.createElement('div');overlay.className='bunker-pins';viewport.append(overlay);
    const nav=document.createElement('div');nav.className='bunker-nav';viewport.append(nav);
    const pad=document.createElement('div');pad.className='bunker-pad';viewport.append(pad);
    const interact=document.createElement('button');interact.type='button';interact.className='bunker-interact';interact.hidden=true;viewport.append(interact);
    container.append(viewport);
    let state={built:{},status:{},lighting:'candles',night:false,finishes:{},posters:{}},mode='overview';
    let pictureX=0,pictureY=0;
    let zoom=1,panX=0,panZ=0,px=1.85,pz=1.8,yaw=-.79,pitch=-.115,width=1,height=1;
    let meshKey='',camera,nearby,raf=0,previous=0,drawNeeded=true,destroyed=false;
    const materials=new Map();
    let inspection=null,flight=null,finishShot=null;
    let touches=new Map(),pinchDistance=0,moved=false,dragStart=null;
    const keys=new Set(), byId=new Map(stations.map(s=>[s.id,s])),markers=new Map();
    const controller=new AbortController(), signal=controller.signal;
    const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal});
    const button=(parent,label,title,fn)=>{
      const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);parent.append(b);on(b,'click',fn);return b;
    };
    function focus(){viewport.focus({preventScroll:true});}
    function open(id){if(!state.visibleStations?.[id])return;keys.clear();callbacks.open?.(id);}
    for(const slot of slots){
      const station=byId.get(slot.id);if(!station)continue;
      const b=document.createElement('button');b.type='button';b.className='bunker-pin';b.dataset.station=slot.id;
      const badge=document.createElement('em');badge.setAttribute('aria-hidden','true');
      const img=document.createElement('img');img.alt='';img.draggable=false;
      img.src='assets/station-icons/'+slot.id+'-icon.png';
      b.hidden=true;b.append(img,badge);overlay.append(b);
      on(b,'click',()=>open(slot.id));markers.set(slot.id,{b,badge,slot,station});
    }
    function requestDraw(){drawNeeded=true;if(!raf&&!destroyed)raf=requestAnimationFrame(tick);}
    function setZoom(z){zoom=clamp(z,.56,5);requestDraw();}
    button(nav,'−','Zoom out',()=>setZoom(zoom/1.24));
    button(nav,'⌖','Fit entire hideout',()=>{zoom=1;panX=0;panZ=0;pictureX=0;pictureY=0;requestDraw();});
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
          const p=viewPoint([slot.x,deckHeight(slot.z)+1.05,slot.z],camera);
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
    let hadMouseLock=false;
    function turn(dx,dy){
      yaw+=dx*.0028;
      pitch=clamp(pitch-dy*.0028,-1.30,1.30);
      requestDraw();
    }
    function captureMouse(){
      if(!matchMedia('(pointer:fine)').matches || !canvas.requestPointerLock)return;
      try{const pending=canvas.requestPointerLock();pending?.catch(()=>{});}catch{}
    }
    on(document,'mousemove',e=>{
      if(mode!=='walk'||inspection||document.querySelector('dialog[open]'))return;
      if(document.pointerLockElement===canvas || (!touches.size && canvas.contains(e.target)))turn(e.movementX,e.movementY);
    });
    on(document,'pointerlockchange',()=>{
      const captured=document.pointerLockElement===canvas;
      if(hadMouseLock&&!captured&&mode==='walk'&&!inspection&&!document.querySelector('dialog[open]')){
        setMode('overview');callbacks.exit?.();
      }
      hadMouseLock=captured;
    });
    function setMode(value){
      const newMode=value==='walk'?'walk':'overview';
      if(mode!==newMode){keys.clear();touches.clear();dragStart=null;}
      const enteringWalk=newMode==='walk'&&mode!=='walk';
      mode=newMode;
      if(enteringWalk)captureMouse();
      if(mode==='overview'&&document.pointerLockElement===canvas)document.exitPointerLock();
      viewport.dataset.walk=mode==='walk';overlay.hidden=mode==='walk';nearby=mode==='walk'?locateStation():null;focus();requestDraw();
    }
    function currentCamera(){
      const walk=mode==='walk',a=walk?yaw:.37,e=walk?pitch:-.93;
      const sa=Math.sin(a),ca=Math.cos(a),se=Math.sin(e),ce=Math.cos(e);
      const forward=[sa*ce,se,-ca*ce],right=[ca,0,sa],up=[-sa*se,ce,ca*se];
      const eye=walk?[px,1.58+deckHeight(pz),pz]:[panX-52*forward[0],.26-52*forward[1],panZ-52*forward[2]];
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
      const x=slot.x+slot.cs*.28-slot.sn*3.25,z=slot.z+slot.sn*.28+slot.cs*3.25;
      return {eye:[x,1.70+deckHeight(z),z],a:slot.a-.085,e:-.16,shift:width>=720?-.40:0};
    }
    function makeShotCamera(s){
      const ca=Math.cos(s.a),sa=Math.sin(s.a),ce=Math.cos(s.e),se=Math.sin(s.e),sy=1.46;
      return {eye:s.eye,right:[ca,0,sa],forward:[sa*ce,se,-ca*ce],up:[-sa*se,ce,ca*se],
        width,height,sy,sx:sy*height/width,walk:true,showRoof:s.eye[1]<2.8,shift:s.shift};
    }
    function visibleCamera(now){
      if(finishShot)return makeShotCamera(finishShot);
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
    function previewFinish(surface,stationId){
      const slot=slots.find(s=>s.id===stationId);
      const room=area.fabrication,pos=world(room,4,.75);
      finishShot=slot?stationShot(slot):{eye:[pos.x,1.67,pos.z],a:room.a+.17,e:surface==='ceiling'?.85:surface==='floor'?-.81:.04,shift:0};
      keys.clear();overlay.hidden=true;nav.hidden=true;pad.hidden=true;requestDraw();
    }
    function endFinishPreview(){
      finishShot=null;overlay.hidden=mode==='walk'||!!inspection;nav.hidden=!!inspection;pad.hidden=!!inspection;requestDraw();
    }
    function locateStation(){
      let candidate=null,best=Infinity;
      for(const slot of slots){
        if(!state.visibleStations?.[slot.id])continue;
        const dx=slot.x-px,dz=slot.z-pz,dist=Math.hypot(dx,dz);
        if(dist>5.15||dist<.01)continue;
        // A station in the adjacent wing may be nearby but on the other side of concrete.
        if([.25,.5,.75].some(t=>!zones.some(r=>inside(r,px+dx*t,pz+dz*t,.01))))continue;
        const aim=(dx*Math.sin(yaw)-dz*Math.cos(yaw))/dist;
        if(aim<.52)continue;
        const score=dist+(1-aim)*5;if(score<best){best=score;candidate=slot;}
      }
      return candidate;
    }
    function canWalk(x,z){
      if([[.28,0],[-.28,0],[0,.28],[0,-.28]].some(([dx,dz])=>!zones.some(r=>inside(r,x+dx,z+dz))))return false;
      if(inside(area.gate,x,z)){
        const [u,v]=local(area.gate,x,z);
        if(Math.abs(u)>.83&&Math.abs(v+1.91)<.31)return false;
      }
      if(inside(area.vault,x,z)){
        const [u,v]=local(area.vault,x,z);
        if(Math.abs(Math.abs(u)-5)<.44&&Math.abs(Math.abs(v)-1.9)<.44)return false;
      }
      if(inside(area.plant,x,z)){
        const [u,v]=local(area.plant,x,z);
        if([-3,-1.75].some(tx=>Math.hypot(u-tx,v-2.2)<.68))return false;
      }
      for(const slot of slots){
        const [u,v]=local(slot,x,z);
        if(Math.abs(u)>2.16||Math.abs(v)>1.08)continue;
        if((state.built?.[slot.id]||0)>0)return false;
        if(['workbench','defective-wall','gym','water-collector','generator','air-filtering-unit'].includes(slot.id)
          &&Math.abs(u-1.6)<.49&&Math.abs(v+.82)<.48)return false;
      }
      return true;
    }
    function move(dt){
      const turning=mode==='walk'?(Number(keys.has('arrowright'))-Number(keys.has('arrowleft'))):0;
      if(turning)yaw+=turning*dt*1.65;
      const x=Number(keys.has('d')||(mode==='overview'&&keys.has('arrowright')))-Number(keys.has('a')||(mode==='overview'&&keys.has('arrowleft')));
      const z=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
      if(!x&&!z)return !!turning;
      const c=currentCamera(),a=mode==='walk'?yaw:.37;
      const v=(mode==='walk'?4.4:12/zoom)*dt/Math.hypot(x,z);
      const dx=(x*c.right[0]+z*Math.sin(a))*v,dz=(x*c.right[2]-z*Math.cos(a))*v;
      if(mode==='walk'){if(canWalk(px+dx,pz))px+=dx;if(canWalk(px,pz+dz))pz+=dz;}
      else{pictureX-=x*dt*width*.55;pictureY+=z*dt*height*.55;}
      return true;
    }
    function render(){
      const overhead=mode==='overview'&&!inspection&&!finishShot;
      photo.hidden=!overhead;
      viewport.dataset.panorama=String(overhead);
      camera=visibleCamera(performance.now());
      if(overhead){
        const scale=Math.min(width/1536,height/1024)*zoom;
        const w=1536*scale,h=1024*scale;
        pictureX=clamp(pictureX,-w*.48,w*.48);pictureY=clamp(pictureY,-h*.48,h*.48);
        const left=(width-w)/2+pictureX,top=(height-h)/2+pictureY;
        Object.assign(photo.style,{width:w+'px',height:h+'px',left:left+'px',top:top+'px',
          filter:state.night?'grayscale(1) sepia(1) saturate(4) hue-rotate(55deg) brightness(1.55)':({bulbs:'brightness(1.38)',tubes:'brightness(1.60)',decor:'brightness(1.24) saturate(1.2)',candles:'brightness(1.12)'}[state.lighting]||'none')});
        interact.hidden=true;
        for(const {b,slot} of markers.values()){
          const anchor=overviewPositions[slot.id]||plannerPins[slot.id];
          if(!anchor || !state.visibleStations?.[slot.id]){b.hidden=true;continue;}
          const x=left+anchor[0]*w,y=top+anchor[1]*h;
          b.hidden=x<0||y<0||x>width||y>height;
          b.style.left=x+'px';b.style.top=y+'px';
        }
      }else{
        renderer.draw(camera,state);
        if(inspection||finishShot){interact.hidden=true;return;}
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
      if(mode==='walk'){if(document.pointerLockElement!==canvas)turn(dx*1.6,dy*1.6);}
      else{
        pictureX+=dx;pictureY+=dy;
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
    return {update,setMode,resize,previewFinish,endFinishPreview,inspectStation,releaseInspection,destroy(){destroyed=true;cancelAnimationFrame(raf);controller.abort();observer.disconnect();renderer.dispose?.();viewport.remove();}};
  }
  window.createHideoutScene=createHideoutScene;
})();
