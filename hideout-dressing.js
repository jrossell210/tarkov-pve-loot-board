/* Original small props and surface details, authored in metres in room coordinates. */
(() => {
  'use strict';

  // All prop finishes share one atlas. Small labels, galvanised patches and the grain
  // follow the prop UVs, so the detail stays attached when the camera moves.
  const tiles = {
    ply:0, green:1, iron:2, bench:3, freight:4, warning:5, direction:6, breakers:7,
    paperwork:8, canvas:9, rubber:10, red:11, crateMark:12, toolCase:13, dial:14, gate:15
  };
  const cols = 4, rows = 4, cw = 256, ch = 128;
  let atlas;
  function surfaces() {
    if (atlas) return atlas;
    const c = document.createElement('canvas');
    c.width = cols*cw; c.height = rows*ch;
    const g = c.getContext('2d');
    let seed = 349120;
    const rand = () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    const tone = [[130,103,71],[70,84,74],[107,103,86],[111,88,60],[168,156,122],[171,142,72],[89,108,99],[72,80,75],
                  [164,165,132],[112,112,83],[66,69,64],[128,69,54],[127,101,69],[72,88,76],[150,140,108],[102,113,96]];
    for (let i=0;i<16;i++) {
      g.save();
      g.translate((i%cols)*cw,Math.floor(i/cols)*ch);
      g.beginPath();g.rect(0,0,cw,ch);g.clip();
      const img=g.createImageData(cw,ch),data=img.data,base=tone[i];
      const wood=i===0||i===3||i===12,cloth=i===9;
      for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
        const grain=wood?(Math.sin(y*3.1+1.4*Math.sin(x*.013)+.011*x)*4+
          Math.sin(y*.61+.014*x+.9*Math.sin(x*.023+y*.02))*5):0;
        const weave=cloth?((x%3===0?4:-2)+(y%3===0?5:-2)):0;
        const variation=grain+weave+(rand()-.5)*18+3*Math.sin(x*.043+y*.016)+3*Math.sin(y*.083-x*.012);
        const k=4*(y*cw+x);for(let j=0;j<3;j++)data[k+j]=base[j]+variation;data[k+3]=255;
      }
      g.putImageData(img,(i%cols)*cw,Math.floor(i/cols)*ch);
      if(wood){
        for(let j=0;j<33;j++){
          const y=rand()*ch,x=rand()*cw;
          g.strokeStyle=j%3?'rgba(59,44,27,.28)':'rgba(213,187,142,.28)';
          g.lineWidth=rand()+.35;g.beginPath();g.moveTo(x,y);
          g.bezierCurveTo(x+18,y-1.5,x+27,y+.6,x+rand()*85+11,y+rand()*2-1);g.stroke();
        }
        for(let j=0;j<3;j++){
          const x=rand()*cw,y=rand()*ch;
          for(let k=0;k<4;k++){g.strokeStyle='rgba(56,41,26,.36)';g.lineWidth=.8;
            g.beginPath();g.ellipse(x,y,2+k*3.3,.7+k*.9,.05,-.2,5.8);g.stroke();}
        }
      }else{
        for(let j=0;j<12;j++){
          const x=rand()*cw,y=rand()*ch,r=5+rand()*18;
          const s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,'rgba(59,42,25,.24)');s.addColorStop(1,'rgba(59,42,25,0)');
          g.fillStyle=s;g.fillRect(x-r,y-r,r*2,r*2);
        }
      }
      function text(value,x,y,size,color='#202923',weight='bold'){
        g.font=weight+' '+size+'px Consolas,monospace';g.fillStyle=color;g.fillText(value,x,y);
      }
      function line(x,y,x2,y2,color,width=1){
        g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
      }
      const ink='#32392e',pale='#c8c7a9';
      if(i===tiles.freight){
        g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(6,6,244,116);text('STORES / 08',15,39,24,ink);
        line(13,49,241,49,ink,2);text('NET  18.4 KG',15,70,14,ink);
        for(let j=0;j<46;j++){g.fillStyle=ink;g.fillRect(15+j*3,82,1+Math.floor(rand()*2.7),24);}
        text('LOT 0294',161,101,13,ink);
      }else if(i===tiles.warning){
        g.fillStyle='#4f4934';for(let j=-1;j<9;j++){g.beginPath();g.moveTo(j*34,0);g.lineTo(j*34+15,0);g.lineTo(j*34+2,16);g.lineTo(j*34-13,16);g.fill();}
        text('ISOLATE',11,64,44,ink);text('BEFORE SERVICE',13,104,28,ink);
      }else if(i===tiles.direction){
        g.strokeStyle='#b3b5a0';g.lineWidth=2;g.strokeRect(4,4,248,120);
        text('←  WORKSHOP',14,52,33,pale);line(12,66,244,66,'#a1a58f');text('SERVICES  →',18,104,30,pale);
      }else if(i===tiles.breakers){
        text('DISTRIBUTION',10,23,18,pale);line(9,30,247,30,'#acaf96');
        for(let j=0;j<5;j++){const y=37+j*17;text('0'+(j+1),13,y+9,10,pale);
          g.fillStyle='#343c35';g.fillRect(43,y,81,10);g.fillStyle=j===2?'#b89c52':'#918f78';g.fillRect(47,y+2,40+j*4,6);
          text(['LIGHTING','VENTILATION','AUXILIARY','WORKSHOP','SPARE'][j],135,y+9,10,pale);}
      }else if(i===tiles.paperwork){
        text('INSPECTION LOG',11,24,19,ink);line(9,31,245,31,ink,2);
        for(let j=0;j<6;j++){line(10,43+j*13,245,43+j*13,'#797c66');text('0'+(j+1),13,41+j*13,8,ink);}
        for(const x of [40,120,172])line(x,33,x,117,'#777b6a');
        for(let j=0;j<4;j++){let x=44,y=38+j*13;for(let k=0;k<9;k++){let xx=x+3+rand()*6,yy=y-3+rand()*6;line(x,y,xx,yy,'#4f584e');x=xx;y=yy;}}
      }else if(i===tiles.crateMark){text('↑ ↑',14,58,48,ink);text('KEEP DRY',18,93,27,ink);}
      else if(i===tiles.toolCase){text('SERVICE  12',18,85,31,'#c0b891');}
      else if(i===tiles.dial){
        g.fillStyle='#7b7d6c';g.fillRect(4,1,248,126);g.fillStyle='#d2c9a7';g.fillRect(10,8,236,111);
        for(let t=0;t<17;t++){const a=Math.PI*(1.17+t*.65/16);line(128+96*Math.cos(a),122+96*Math.sin(a),128+82*Math.cos(a),122+82*Math.sin(a),'#33372e',t%4===0?3:1);}
        line(126,105,164,38,'#8d3f2b',3);text('VOLTS',101,91,14,ink);
      }else if(i===tiles.gate){text('04',14,102,100,'#d2c8a0');text('GATE',150,59,24,pale);text('SERVICE',150,82,17,pale);}
      for(let j=0;j<110;j++){
        const x=rand()*cw,y=rand()*ch;g.fillStyle=j%3?'rgba(53,45,32,.28)':'rgba(206,196,167,.42)';
        g.fillRect(x,y,.5+rand()*(wood?7:3.8),.5+rand()*1.5);
      }
      g.restore();
    }
    const a=document.createElement('canvas');a.width=a.height=64;const ag=a.getContext('2d');
    const shadow=ag.createRadialGradient(32,32,5,32,32,32);
    shadow.addColorStop(0,'rgba(12,13,10,.65)');shadow.addColorStop(.53,'rgba(15,15,12,.43)');shadow.addColorStop(1,'rgba(12,13,10,0)');
    ag.fillStyle=shadow;ag.fillRect(0,0,64,64);
    atlas={paint:{kind:'dressing',src:c.toDataURL('image/webp',.86),fallback:'#7e7964'},
           shadow:{kind:'decal',src:a.toDataURL(),fallback:'#34362d'}};
    return atlas;
  }
  const tileUV = tile => {
    const index=tiles[tile],x=(index%cols*cw+2)/(cw*cols),y=(Math.floor(index/cols)*ch+2)/(ch*rows);
    const w=(cw-4)/(cw*cols),h=(ch-4)/(ch*rows);
    return [[x,y+h],[x+w,y+h],[x+w,y],[x,y]];
  };

  let linenMaterial;
  function linen(){
    if(linenMaterial)return linenMaterial;
    const c=document.createElement('canvas');c.width=c.height=384;
    const ctx=c.getContext('2d'),img=ctx.createImageData(384,384);
    let seed=6703;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const warp=Array.from({length:384},rand),weft=Array.from({length:384},rand);
    for(let y=0;y<384;y++)for(let x=0;x<384;x++){
      const i=(y*384+x)*4,thread=(y%4<2)===(x%4<2)?warp[x]*12:weft[y]*13;
      const grain=thread+Math.sin(x*1.59)*2+Math.cos(y*1.6)*2+rand()*5;
      const hem=Math.min(x,383-x,y,383-y);
      const seam=(hem===4||hem===8)&&(x+y)%7<4?15:0;
      const stripe=(x>28&&x<32)||(x>37&&x<39)?15:0;
      const damp=15*Math.exp(-((x-252)**2/4200+(y-135)**2/1300))+8*Math.exp(-((x-97)**2/340+(y-278)**2/6800));
      img.data[i]=103+grain+seam-stripe-damp;img.data[i+1]=104+grain+seam-stripe-damp;
      img.data[i+2]=88+grain+seam-stripe-damp;img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    linenMaterial={kind:'dressing',src:c.toDataURL('image/webp',.94),fallback:'#8a8874'};
    return linenMaterial;
  }
  let casingMaterial;
  window.hideoutCasingSteel=()=>{
    if(casingMaterial)return casingMaterial;
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d'),im=ctx.createImageData(256,256);
    let seed=83;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const broad=Array.from({length:16*16},rand);
    function mottling(x,y){
      const x0=x>>4,y0=y>>4,u=(x&15)/16,v=(y&15)/16;
      const sample=(a,b)=>broad[(a&15)+(b&15)*16];
      return (sample(x0,y0)*(1-u)+sample(x0+1,y0)*u)*(1-v)+(sample(x0,y0+1)*(1-u)+sample(x0+1,y0+1)*u)*v;
    }
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const t=mottling(x,y),rust=Math.max(0,(t-.64)*3.3);
      const noise=(rand()-.5)*12+(t-.5)*29;
      const i=4*(256*y+x);
      im.data[i]=61+noise+rust*33;im.data[i+1]=65+noise+rust*4;im.data[i+2]=57+noise-rust*8;im.data[i+3]=255;
    }
    ctx.putImageData(im,0,0);
    for(let i=0;i<240;i++){
      const x=rand()*256,y=rand()*256;
      ctx.strokeStyle=i%5?'rgba(26,29,25,.30)':'rgba(175,166,144,.37)';
      ctx.lineWidth=.4+rand()*.6;ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(x+rand()*6-2,y-rand()*12);ctx.stroke();
    }
    return casingMaterial={kind:'prop',src:c.toDataURL('image/webp',.9),fallback:'#41443a'};
  };
  window.dressHideoutEnvironment = (mesh,areas,slots,state) => {
    const {box,tube,face,space,conduit}=mesh,{paint,shadow}=surfaces();
    const steel='#747a70',dark='#323a34',rubber='#302f2b',zinc='#aba697',oak='#8c7353',rust='#885b40',brass='#b39b63';
    function panel(points,tile){face(points,paint,0,tileUV(tile));}
    function sign(x,y,z,w,h,tile){
      panel([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],tile);
    }
    function plank(x,y,z,w,h,d,tile,edge){
      box(x,y,z,w,h,d,edge);
      const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,t=y+h;
      if(tile==='ply'||tile==='bench'){
        const mat={kind:'prop',src:'assets/hideout-materials/wood.webp',fallback:'#79664e'};
        const index=Math.abs(Math.round((x+11*z+17*y)*29))%11;
        const u=index*.09+.009,lo=(Math.sin(x+y)*.5+.5)*.15;
        const uv=(width,run)=>[[u,lo],[u,lo+run],[u+width,lo+run],[u+width,lo]];
        const across=Math.min(.079,h*.38),along=Math.min(.83,w*.46);
        face([[l,y,f+.001],[r,y,f+.001],[r,t,f+.001],[l,t,f+.001]],mat,0,uv(across,along));
        face([[l,t+.001,f],[r,t+.001,f],[r,t+.001,b],[l,t+.001,b]],mat,0,uv(Math.min(.079,d*.41),along));
        for(const xx of [l-.001,r+.001])face([[xx,y,b],[xx,y,f],[xx,t,f],[xx,t,b]],mat,0,uv(across,Math.min(.9,d*.55)));
        return;
      }
      sign(x,y,f+.001,w,h,tile);
      panel([[r,y,b-.001],[l,y,b-.001],[l,t,b-.001],[r,t,b-.001]],tile);
      panel([[l,y,b],[l,y,f],[l,t,f],[l,t,b]].map(([xx,yy,zz])=>[xx-.001,yy,zz]),tile);
      panel([[r+.001,y,f],[r+.001,y,b],[r+.001,t,b],[r+.001,t,f]],tile);
      panel([[l,t+.001,f],[r,t+.001,f],[r,t+.001,b],[l,t+.001,b]],tile);
    }
    function contact(x,z,w,d){
      const y=.046;
      face([[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],shadow,8,[[0,1],[1,1],[1,0],[0,0]]);
    }
    function wire(points,r,c,segments=6){
      for(let j=1;j<points.length;j++)conduit(points[j-1],points[j],r,c,segments);
    }
    function frontBolts(x,y,z,w,h){
      for(const a of [-1,1])for(const b of [-1,1])box(x+a*w/2,y+b*h/2,z,.028,.028,.012,zinc);
    }
    function wheel(x,y,z,r,width){
      const ring=[];for(let j=0;j<12;j++){const a=j*Math.PI/6;ring.push([x+width/2,y+Math.cos(a)*r,z+Math.sin(a)*r]);}
      conduit([x-width/2,y,z],[x+width/2,y,z],r,rubber,12);
      face(ring,rubber);face(ring.map(p=>[p[0]-width,p[1],p[2]]).reverse(),rubber);
      conduit([x-width*.62,y,z],[x+width*.62,y,z],r*.41,steel,10);
    }
    function crate(x,y,z,w,h,d,marked=false){
      const f=z+d/2,metal='#787b68',slats=4;
      if(y<.1)contact(x,z,w*1.45,d*1.55);
      for(const a of [-1,1])plank(x+a*w*.34,y+.001,z,.085,.055,d*.91,'bench',oak);
      box(x,y+.05,z,w-.035,h-.065,d-.032,'#514938');
      for(let j=0;j<slats;j++){
        const yy=y+.05+j*(h-.06)/slats;
        plank(x,yy,z,w,(h-.06)/slats-.013,d,marked&&j===2?'crateMark':'ply',oak);
      }
      for(let j=0;j<5;j++)plank(x,y+h+.001,z-d*.4+j*d*.2,w,.038,d*.2-.009,'bench',oak);
      for(const a of [-1,1]){
        const u=x+a*(w/2-.075);
        plank(u,y+.035,f+.02,.11,h-.02,.046,'bench',oak);
        box(u,y+.012,z,.108,.048,d+.08,metal);
        box(u,y+h+.04,z,.084,.013,d+.082,metal);
        // Sheet metal straps fold over the lid. Pressed rivets sit flush with the plate.
        const plate=(v,height)=>{
          const p=f+.064,half=.040,cut=.012;
          face([[u-half,v,p],[u+half,v,p],[u+half,v+height-cut,p],
            [u+half-cut,v+height,p],[u-half+cut,v+height,p],[u-half,v+height-cut,p]],window.hideoutCasingSteel());
          for(const delta of [-.021,.021]){
            const ring=[],ry=v+height*.38;
            for(let j=0;j<8;j++){const a=j*Math.PI/4;ring.push([u+delta+.009*Math.cos(a),ry+.009*Math.sin(a),p+.002]);}
            face(ring,'#9b9684');
          }
        };
        plate(y+.04,.087);plate(y+h-.055,.09);
      }
      if(w<.72){
        // A leather lift handle fastens to two recessed stamped eyes.
        for(const side of [-1,1]){
          box(x+side*.09,y+h*.64,f+.034,.052,.055,.02,'#524c40');
          conduit([x+side*.091,y+h*.66,f+.05],[x+side*.073,y+h*.62,f+.082],.011,patina.iron,8);
        }
        wire([[x-.073,y+h*.62,f+.083],[x-.051,y+h*.58,f+.105],
          [x+.048,y+h*.58,f+.108],[x+.073,y+h*.62,f+.082]],.013,'#403a2c',8);
      }
      // A flat diagonal cleat on the front face, with bevelled ends.
      panel([[x-w*.33,y+.085,f+.043],[x-w*.24,y+.078,f+.043],
        [x+w*.33,y+h-.079,f+.043],[x+w*.22,y+h-.072,f+.043]],'bench');
      if(marked)sign(x+.16*w,y+.24*h,f+.061,.27*w,.24*h,'freight');
    }
    const patina = {
      iron:{kind:'prop',src:'assets/hideout-materials/iron.webp',fallback:'#625449'},
      steel:{kind:'prop',src:'assets/hideout-materials/steel.webp',fallback:'#556361'}
    };
    // Revolved castings with domed ends. Axis runs along X, which keeps the tank,
    // its rolling hoops and the offset drive motor on the same service frame.
    function casting(x,y,z,sections,material,n=24){
      for(let k=1;k<sections.length;k++){
        const [p,r]=sections[k-1],[q,s]=sections[k];
        const point=(xx,rad,i)=>[x+xx,y+rad*Math.cos(i*2*Math.PI/n),z+rad*Math.sin(i*2*Math.PI/n)];
        for(let i=0;i<n;i++){
          face([point(p,r,i),point(p,r,i+1),point(q,s,i+1),point(q,s,i)],material);
        }
      }
    }
    function compressor(x,z){
      contact(x,z,1.64,1.05);
      for(const u of [-.37,.37]){
        box(x+u,.054,z,.13,.045,.57,rubber);
        plank(x+u,.099,z,.088,.11,.49,'iron',dark);
      }
      casting(x,.43,z,[[-.67,.004],[-.65,.10],[-.61,.19],[-.55,.246],[-.47,.275],[-.41,.28],[.41,.28],[.47,.275],[.55,.246],[.61,.19],[.65,.10],[.67,.004]],window.hideoutCasingSteel(),32);
      for(const u of [-.408,.406])casting(x+u,.43,z,[[-.014,.278],[-.008,.287],[.008,.287],[.014,.278]],patina.iron,32);
      plank(x,.694,z,.76,.045,.35,'iron',dark);
      casting(x-.24,.855,z,[[-.26,.035],[-.22,.108],[-.17,.125],[.16,.125],[.20,.095],[.22,.058]],patina.iron);
      for(let n=0;n<5;n++)casting(x-.32+n*.049,.855,z,[[-.008,.123],[-.005,.14],[.005,.14],[.008,.123]],patina.steel);
      tube(x+.16,.74,z,.095,.245,patina.iron,14,.075);
      for(let i=0;i<6;i++)tube(x+.16,.81+i*.035,z,.112,.013,patina.steel,16,.109);
      tube(x+.16,1.007,z,.077,.038,patina.iron,11);
      wire([[x+.16,1.045,z],[x+.16,1.08,z+.08],[x+.29,1.08,z+.13],[x+.33,1.04,z+.13],[x+.33,.70,z+.13]],.017,'#857153',8);
      // Cast flywheel, belt and a pipe grab-handle give readable open silhouettes.
      const hub=[x+.15,.84,z+.167], ring=[];
      for(let n=0;n<=18;n++){const a=2*Math.PI*n/18;ring.push([hub[0]+.183*Math.cos(a),hub[1]+.183*Math.sin(a),hub[2]]);}
      wire(ring,.021,patina.iron,7);
      for(let n=0;n<18;n+=3)wire([hub,ring[n]],.013,patina.steel,6);
      wire([[x-.35,.934,z+.17],[x+.12,1.024,z+.17]],.014,rubber,6);
      wire([[x-.35,.79,z+.17],[x+.12,.657,z+.17]],.014,rubber,6);
      wire([[x+.52,.45,z-.15],[x+.65,.66,z-.15],[x+.70,.93,z-.15],[x+.70,.96,z-.10],[x+.70,.96,z+.14],[x+.70,.91,z+.16],[x+.53,.46,z+.16]],.023,patina.steel,8);
    }
    function switchgear(x,y,z){
      // Open-backed service panel. Leads enter porcelain bushings from below.
      const f=z+.08;
      plank(x,y,z,.62,.81,.074,'iron',dark);
      for(const u of [-.22,-.04,.17]){
        const center=x+u;
        for(let j=0;j<2;j++){
          const h=y+.26+j*.29;
          box(center,h,f,.082,.079,.06,'#433f36');
          for(let k=0;k<3;k++)tube(center,h+.035+k*.022,f+.034,.05,.016,'#b1a68b',10,.044);
        }
        wire([[center,y+.36,f+.04],[center-.016,y+.49,f+.106],[center,y+.59,f+.04]],.018,patina.iron);
        const slack=.035+Math.abs(u)*.20;
        wire([[center,y+.29,f],[center-slack,y+.22,f+.04],[center-.01,y+.1,f+.08],[center+.04,y-.07,f+.05],[center+.03,y-.34,f-.05]],.014,rubber);
      }
      for(const h of [.07,.72])frontBolts(x,y+h,f-.027,.55,.04);
      // Half-open cover, turned to the side so the internal fasteners remain visible.
      const a=x-.33,b=x-.68;
      face([[a,y,z+.035],[a,y+.81,z+.035],[b,y+.795,z+.31],[b,y+.01,z+.31]],patina.steel);
      wire([[b,y+.009,z+.31],[b,y+.795,z+.31],[a,y+.81,z+.035]],.015,patina.iron);
      for(const h of [.12,.57])tube(a,y+h,z+.035,.023,.107,patina.iron,8);
    }
    function rubble(x,z,seed,count){
      mesh.mound(x,z,.84,.31,.052,seed);
      const next=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
      for(let i=0;i<count;i++){
        const cx=x+(next()-.5)*1.5,cz=z+(next()-.5)*.45;
        const w=.032+next()*.11,d=w*(.32+next()*.48),h=.016+next()*.06,angle=next()*6.28;
        const foot=[],shoulder=[],crown=[],n=7+Math.floor(next()*3);
        const coarse=next()>.77;
        for(let j=0;j<n;j++){
          const a=angle+(j+.28*next())*Math.PI*2/n;
          const r=.7+next()*.3,dx=Math.cos(a)*r*w,dz=Math.sin(a)*r*d;
          const bevel=.75+next()*.17,cap=.44+next()*.22;
          foot.push([cx+dx*.92,.034,cz+dz*.92]);
          shoulder.push([cx+dx*bevel,.041+h*(.24+next()*.23),cz+dz*bevel]);
          crown.push([cx+dx*cap+.07*w,.041+h*(.59+next()*.24),cz+dz*cap]);
        }
        const apex=[cx+w*(next()-.5)*.15,.039+h*(.84+.14*next()),cz+d*.1];
        const mat={kind:'prop',src:'assets/hideout-finishes/ceiling_wallpaper.webp',fallback:'#817b6c'};
        const offset=next()*.7,shade=coarse?'#625e55':'#8a8579';
        function chip(poly){
          // Millimetre-scale exposed aggregate, using a local continuous sample per chip.
          const uv=poly.map(([x,y,z])=>[offset+(x-cx)*1.7,.13+((z-cz)*1.6+y*.55)]);
          face(poly,mat,0,uv);
        }
        for(let j=0;j<n;j++){
          const k=(j+1)%n;
          chip([foot[j],shoulder[j],shoulder[k],foot[k]]);
          chip([shoulder[j],crown[j],crown[k],shoulder[k]]);
          chip([crown[j],apex,crown[k]]);
          if(coarse&&j%3===0){
            const [a,b,c]=[crown[j],shoulder[j],crown[k]];
            const p=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3+.001,(a[2]+b[2]+c[2])/3];
            face([p,[p[0]+.004,p[1]+.001,p[2]+.002],[p[0]+.002,p[1],p[2]-.003]],shade);
          }
        }
      }
    }
    function fixture(x,y,z){
      box(x,y+.24,z-.10,.34,.095,.29,'#555c51');
      tube(x,y,z,.13,.21,'#d4c295',10,.11,6);tube(x,y-.047,z,.145,.05,dark,10,.142);
      for(let j=0;j<6;j++){const a=j*Math.PI/3;wire([[x+.14*Math.cos(a),y-.014,z+.14*Math.sin(a)],[x+.145*Math.cos(a),y+.16,z+.145*Math.sin(a)],[x+.10*Math.cos(a),y+.237,z+.10*Math.sin(a)]],.011,'#55574c',4);}
    }
    function coil(x,z,r,turns){
      contact(x,z,r*2.8,r*1.8);
      const pts=[];
      for(let j=0;j<=turns*14;j++){const a=j*Math.PI/7;pts.push([x+Math.cos(a)*r+.024*j/14,.065+.006*j/14,z+Math.sin(a)*r*.68]);}
      wire(pts,.025,rubber,5);
      const last=pts[pts.length-1];
      wire([last,[x+r+.22,.063,z+.12],[x+r+.36,.064,z+.04],[x+r+.45,.064,z+.09]],.025,rubber,5);
      box(x+r+.46,.049,z+.09,.09,.047,.052,'#716859');
    }
    function cloth(x,y,z,w,d,drop){
      // Parameterise the tabletop, rolled edge and hanging portion as one sheet.
      // Transverse ripples gather under gravity and taper out over the flat top.
      const edge=.029,radius=.042,arc=Math.PI*radius/2;
      const full=d+arc+drop,cols=28;
      const stations=[0,.18*d,.46*d,.72*d,.90*d,d];
      for(let j=1;j<=7;j++)stations.push(d+arc*j/7);
      for(let j=1;j<=8;j++)stations.push(d+arc+drop*j/8);
      function pos(u,t){
        const width=u-.5,flat=Math.min(1,t/d);
        const curl=Math.max(0,Math.min(1,(t-d)/arc));
        const fall=Math.max(0,(t-d-arc)/drop);
        const wrinkle=Math.sin(13*u+.45*flat)+.37*Math.sin(22*u-1.2);
        const skew=.025*width+.015*Math.sin(6*u);
        let py=y+.005+(flat*flat)*(.005+.004*wrinkle);
        let pz=z-d+t+skew;
        if(t>d){
          const angle=curl*Math.PI/2;
          py=y+.01-radius*(1-Math.cos(angle))-fall*drop*(.88+.14*u+.04*Math.sin(6*u));
          pz=z+skew+radius*Math.sin(angle)+fall*(edge+.017*wrinkle)+fall*fall*.015*Math.sin(11*u);
        }
        return [x+width*w+.012*flat+.012*fall*Math.sin(8*u),py,pz];
      }
      const mat=linen();
      for(let j=1;j<stations.length;j++)for(let k=0;k<cols;k++){
        const u=k/cols,v=(k+1)/cols,t=stations[j-1],n=stations[j];
        const sample=(a,b)=>[a,b/full];
        face([pos(u,n),pos(v,n),pos(v,t),pos(u,t)],mat,0,[sample(u,n),sample(v,n),sample(v,t),sample(u,t)]);
      }
    }
    function ragTable(x,z){
      contact(x,z,2.6,1.35);
      for(const a of [-1,1])for(const b of [-1,1])box(x+a*.91,.035,z+b*.29,.049,.86,.05,dark);
      box(x,.22,z-.29,1.86,.055,.07,steel);box(x,.85,z,2,.08,.72,dark);
      for(let j=0;j<3;j++)plank(x,.93,z-.24+j*.24,2.06,.061,.234,'bench',oak);
      cloth(x-.47,1.015,z+.37,.78,.66,.27);
      // A squat oil tin with a folded handle and angled brass spout.
      const tin=window.hideoutCasingSteel(),cx=x+.70,cz=z-.04;
      for(const [base,rad,height,tip] of [[1,.084,.009,.088],[1.009,.088,.012,.085],
        [1.021,.085,.085,.082],[1.106,.082,.035,.059],[1.141,.059,.020,.035]]){
        tube(cx,base,cz,rad,height,tin,22,tip);
      }
      tube(cx,1.161,cz,.032,.021,'#8b7759',16,.032);
      for(const yy of [1.161,1.172])tube(cx,yy,cz,.033,.003,patina.iron,16);
      wire([[cx+.013,1.179,cz],[cx+.043,1.195,cz+.006],[cx+.090,1.214,cz+.009],
        [cx+.139,1.235,cz+.007]],.008,'#867452',9);
      wire([[cx+.139,1.235,cz+.007],[cx+.173,1.248,cz+.006]],.0045,'#736a56',8);
      wire([[cx-.059,1.12,cz],[cx-.097,1.128,cz],[cx-.115,1.115,cz],[cx-.112,1.071,cz],
        [cx-.099,1.052,cz],[cx-.077,1.050,cz]],.005,patina.iron,7);
      panel([[x+.045,1.002,z+.245],[x+.43,1.002,z+.21],[x+.403,1.002,z-.075],[x+.015,1.002,z-.04]],'paperwork');
      conduit([x+.14,1.018,z+.23],[x+.39,1.018,z+.105],.009,'#a68947',5);
      crate(x+.31,.038,z,.65,.40,.48);
    }
    function trolley(x,z){
      contact(x,z,1.72,1.23);
      for(const u of [-.43,.43])for(const v of [-.23,.23]){
        box(x+u,.10,z+v,.10,.12,.09,steel);wheel(x+u+.045,.14,z+v,.103,.063);
      }
      plank(x,.23,z,1.07,.62,.64,'red',dark);
      for(let j=0;j<3;j++){
        box(x,.31+j*.158,z+.337,.88,.14,.032,'#774c39');
        const handleY=.395+j*.158;
        wire([[x-.23,handleY,z+.354],[x-.23,handleY,z+.375],[x-.214,handleY+.007,z+.403],
          [x-.19,handleY+.01,z+.408],[x+.19,handleY+.01,z+.408],[x+.214,handleY+.007,z+.403],
          [x+.23,handleY,z+.375],[x+.23,handleY,z+.354]],.012,zinc,10);
      }
      box(x,.86,z,1.12,.041,.69,rubber);
      for(const u of [-.54,.54])box(x+u,.89,z,.037,.082,.68,steel);
      for(const v of [-.33,.33])box(x,.89,z+v,1.10,.082,.033,steel);
      wire([[x+.54,.76,z-.23],[x+.69,.80,z-.23],[x+.69,.80,z+.23],[x+.54,.76,z+.23]],.027,steel,7);
      plank(x-.16,.91,z-.03,.47,.16,.27,'green','#5e6e61');
      sign(x-.16,.93,z+.112,.40,.10,'toolCase');
      wire([[x-.28,1.075,z-.04],[x-.28,1.14,z-.04],[x-.045,1.14,z-.04],[x-.045,1.075,z-.04]],.015,rubber,5);
      tube(x+.33,.91,z+.02,.044,.17,'#ae9572',8);tube(x+.33,1.08,z+.02,.04,.028,dark,8);
    }
    function inRoom(room,draw){
      const r=areas[room];space(r.x,r.z,r.a,draw);
    }
    inRoom('gate',()=>{
      // Instruments face the approach from the sloping service entrance.
      compressor(-2.06,-1.50);
      rubble(-2.05,-1.02,21391,28);
      switchgear(1.91,.78,-1.758);
      const front=-1.803;
      const mortar={kind:'prop',src:'assets/hideout-finishes/ceiling_wallpaper.webp',fallback:'#858078'};
      const brick={kind:'prop',src:'assets/hideout-materials/iron.webp',fallback:'#665248'};
      // A stepped run of delaminated plaster at the lower corner of the reveal.
      // Each face follows the same fracture back to the backing and sheds towards the floor.
      const fractured=[[1.18,.79],[1.22,.754],[1.215,.69],[1.28,.68],[1.267,.559],
        [1.35,.53],[1.394,.37],[1.47,.413],[1.51,.30],[1.57,.32],[1.59,.20],
        [1.71,.185],[1.75,.097],[1.88,.112],[2.01,.038],[2.12,.048]];
      for(let i=0;i<fractured.length-1;i++){
        const [x,h]=fractured[i],[xx,hh]=fractured[i+1];
        face([[x,.025,front],[xx,.025,front],[xx,hh,front],[x,h,front]],mortar);
        face([[x,h,front],[xx,hh,front],[xx,hh+.014,front+.007],[x,h+.015,front+.006]],'#aaa493');
      }
      // Thin sections of old render have broken away beside the door threshold.
      for(const [x,y,w,h] of [[1.25,.18,.13,.061],[1.375,.241,.085,.041],[1.26,.31,.12,.04],[1.57,.073,.11,.028]]){
        face([[x-w*.5,y,front+.002],[x+w*.33,y-.004,front+.0025],[x+w*.5,y+h*.7,front+.003],
              [x+w*.38,y+h,front+.002],[x-w*.48,y+h*.9,front+.002]],brick);
      }
      // Chipped paint on the steel lip. The damage concentrates at sill and latch.
      for(let i=0;i<12;i++){
        const x=1.08+Math.sin(i*7.89)*.035,h=.10+i*.042+Math.sin(i*3.4)*.025,w=.005+(i%4)*.007;
        face([[x,h,-1.783],[x+w*.3,h+.035,-1.783],[x+w,h+.046,-1.783],[x+w*.65,h+.013,-1.783]],'#8d816c');
      }
      // A stripped conduit sleeve trails down the right-hand wall into the fallen render.
      wire([[2.47,1.69,front+.034],[2.46,1.25,front+.031],[2.47,.65,front+.038],
            [2.47,.42,front+.09],[2.43,.31,front+.19]],.021,patina.steel,7);
      wire([[2.43,.31,front+.19],[2.4,.24,front+.20],[2.39,.15,front+.19],[2.40,.082,front+.14]],
           .009,rubber,5);
      for(const h of [.68,1.42])box(2.47,h,front+.044,.07,.023,.041,patina.iron);
      rubble(1.63,-1.50,6273,34);
      for(let j=0;j<2;j++)wire([[1.72+j*.15,1.59,front+.037],[1.72+j*.15,2.08,front+.037],
        [1.79+j*.15,2.16,front+.038],[2.27+j*.15,2.16,front+.038],[2.36+j*.15,2.26,front+.038],
        [2.36+j*.15,2.55,front+.037]],.019,patina.iron,8);
      fixture(1.91,2.12,-1.60);
      coil(2.01,-.58,.335,2);
    });
    inRoom('hall',()=>{
      ragTable(-2.95,-3.91);
      rubble(-3.30,-3.49,876123,37);
      fixture(-3.88,1.92,-4.23);
      // Surface-mounted joint box and a sagging textile-insulated feed.
      box(-3.98,2.67,-4.41,.25,.25,.19,steel);
      wire([[-3.99,2.72,-4.30],[-3.35,2.62,-4.29],[-2.78,2.63,-4.29],
        [-2.25,2.70,-4.29],[-1.66,2.86,-4.28],[-1.66,3.52,-4.28]],.028,rubber,6);
      crate(3.83,.044,-3.46,.95,.60,.66);
    });
    inRoom('fabrication',()=>{
      trolley(8.35,-2.63);
      coil(9.52,-3.05,.38,3);
      // A folded hand truck rests against the bulkhead, away from the station footprint.
      for(const x of [-11.73,-11.11]){
        wire([[x,.19,2.64],[x,1.10,2.86],[x,1.43,2.90],[x,1.52,2.83]],.035,'#8d6e46',7);
        wheel(x,.19,2.70,.165,.087);
      }
      wire([[-11.73,1.45,2.88],[-11.73,1.54,2.84],[-11.11,1.54,2.84],[-11.11,1.45,2.88]],.033,rubber,7);
      box(-11.42,.19,2.47,.68,.043,.41,'#746e5b');box(-11.42,.83,2.79,.64,.07,.05,steel);
    });
    inRoom('plant',()=>{
      // Accessible pump isolation handwheel, above the pipes at the rear of the skid.
      const x=-1.94,y=1.05,z=2.93;wire([[x,y,2.47],[x,y,z]],.065,brass,9);
      const ring=[];
      for(let i=0;i<=12;i++){const a=i*Math.PI/6;ring.push([x+Math.cos(a)*.245,y+Math.sin(a)*.245,z]);}
      wire(ring,.025,'#995f49',6);
      for(const k of [0,4,8])wire([[x,y,z],ring[k]],.022,'#9d6651',6);
    });
    inRoom('living',()=>{
      crate(9.07,.04,-3.21,.83,.55,.61,true);
      cloth(9.16,.65,-2.88,.57,.49,.25);
      tube(8.64,.05,-2.54,.107,.31,'#8d9790',11);
      tube(8.64,.36,-2.54,.104,.045,dark,11);
    });
    if(state.built?.security){
      const station=slots.find(s=>s.id==='security');
      if(station)space(station.x,station.z,station.a,()=>{
        const f=-.359;
        sign(0,.12,f,2.105,2.3,'green');
        for(const h of [.32,1.89]){
          plank(-.01,h,f+.017,1.89,.084,.039,'iron',steel);
          for(const x of [-.82,.78])box(x,h+.021,f+.045,.039,.037,.014,zinc);
        }
        for(const h of [.39,1.98]){tube(-1.042,h,-.347,.050,.193,'#8d8976',9);tube(-1.042,h+.077,-.347,.055,.033,dark,9);}
        box(.70,.81,-.334,.27,.36,.064,dark);
        sign(.70,.836,-.299,.216,.29,'iron');
        wire([[.62,1.03,-.292],[.62,1.03,-.207],[.88,1.03,-.207],[.88,1.03,-.285]],.022,zinc,8);

      });
    }
    if(state.built?.workbench){
      const station=slots.find(s=>s.id==='workbench');
      if(station)space(station.x,station.z,station.a,()=>{
        cloth(-1.37,1.197,.51,.62,.55,.18);
        panel([[-.94,1.19,.43],[-.39,1.19,.37],[-.42,1.19,.05],[-.98,1.19,.11]],'paperwork');
        conduit([-.71,1.205,.36],[-.43,1.205,.25],.013,'#a18a59',5);
        tube(.16,1.185,.07,.083,.125,steel,9);tube(.16,1.31,.07,.086,.018,zinc,9);
        // A compact drill press, with a separate motor, chuck, feed wheel and work table.
        plank(-1.38,1.18,-.12,.49,.077,.48,'iron',dark);
        tube(-1.38,1.25,-.266,.038,.73,zinc,10);
        tube(-1.38,1.45,-.266,.065,.085,'#52635a',9);
        plank(-1.38,1.50,-.077,.39,.034,.36,'iron',steel);
        for(const u of [-1.49,-1.38,-1.27])box(u,1.535,-.065,.012,.004,.20,dark);
        plank(-1.38,1.90,-.081,.27,.155,.54,'green',dark);
        tube(-1.38,1.75,-.289,.095,.19,'#5c665b',10);
        tube(-1.38,1.808,.115,.039,.10,zinc,10);
        tube(-1.38,1.745,.115,.030,.068,dark,10,.043);
        tube(-1.38,1.66,.115,.009,.085,zinc,6);
        for(const a of [-.74,1.31,3.39]){
          const py=1.915+.12*Math.sin(a),pz=.038+.12*Math.cos(a);
          wire([[-1.217,1.915,.038],[-1.201,py,pz]],.009,zinc,5);
          tube(-1.201,py-.012,pz,.018,.026,rubber,7,.017);
        }
      });
    }
  };
})();
