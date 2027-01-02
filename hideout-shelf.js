/* Original vault arrangement. Scanned object meshes and their photographic colours
   come from Poly Haven (CC0). Coordinates are metres above the vault's floor. */
(() => {
  'use strict';
  const lamp={x:4.02,y:1.88,z:-3.84};
  window.hideoutShelfLamp=lamp;
  const decoded=new Map();
  function unpack(text,Type){
    const bytes=Uint8Array.from(atob(text),char=>char.charCodeAt(0));
    return new Type(bytes.buffer);
  }
  function model(name){
    if(decoded.has(name))return decoded.get(name);
    const source=window.hideoutShelfModels?.[name];
    if(!source)return null;
    const parts=source.parts.map(part=>{
      const p=unpack(part.p,Uint16Array),n=unpack(part.n,Int8Array),t=unpack(part.t,Uint16Array);
      const pos=[],normal=[],uv=[];
      for(let i=0;i<p.length/3;i++){
        pos.push(Array.from(p.subarray(3*i,3*i+3),(v,k)=>(v/65535-(k===1?0:.5))*source.size[k]));
        normal.push(Array.from(n.subarray(3*i,3*i+3),v=>v/127));
        uv.push([0,1].map(k=>part.uv[k]+part.uv[k+2]*t[i*2+k]/65535));
      }
      return {pos,normal,uv,index:unpack(part.i,Uint16Array),skin:{kind:'prop',src:'assets/hideout-shelf/'+part.file,fallback:'#776954'}};
    });
    decoded.set(name,parts);return parts;
  }
  function place(mesh,name,x,y,z,scale=1,yaw=0,flat=false){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const size=window.hideoutShelfModels[name].size;
    for(const part of model(name)||[]){
      const p=part.pos.map(([a,b,d])=>{
        if(flat)[a,b]=[size[1]*.5-b,a+size[0]*.5];
        return [x+scale*(c*a-s*d),y+scale*b,z+scale*(s*a+c*d)];
      });
      const normals=part.normal.map(([a,b,d])=>{
        if(flat)[a,b]=[-b,a];
        return [c*a-s*d,b,s*a+c*d];
      });
      for(let j=0;j<part.index.length;j+=3){
        const a=part.index[j],b=part.index[j+1],d=part.index[j+2];
        mesh.face([p[a],p[b],p[d]],part.skin,0,[part.uv[a],part.uv[b],part.uv[d]],[normals[a],normals[b],normals[d]]);
      }
    }
  }
  window.dressStashCargo=(mesh,level)=>{
    if(!model('books'))return;
    place(mesh,'books',-.99,1.284,-.64,.94,.07);
    place(mesh,'volume',-.29,1.284,-.47,1.02,-.18,true);
    place(mesh,'carton',-.85,.194,-.66,1.07,.08);
    if(level>=2)place(mesh,'radio',1.19,.733,-.72,.84,-.12);
    if(level>=3)place(mesh,'carton',.58,1.834,-.58,.75,-.13);
    if(level>=4)place(mesh,'clock',-.29,1.834,-.58,.97,.16);
    if(level>=2)canvasBag(mesh,-.95,1.834,-.59,.72,.37,.32);
  };
  function canvasBag(mesh,x,y,z,width,height,depth){
    const fabric={kind:'prop',src:'assets/hideout-materials/repair-ticking.webp',fallback:'#635a49'};
    const webbing={kind:'prop',src:'assets/hideout-materials/repair-webbing.webp',fallback:'#5b5244'};
    const profile=[[0,.78],[.12,.98],[.54,1],[.83,.88],[1,.61]];
    const points=profile.map(([h,r],row)=>Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
      const fold=1+.047*Math.sin(5*a+.8*row)+.023*Math.cos(9*a-row);
      return [x+.5*width*Math.sign(c)*Math.pow(Math.abs(c),.56)*r*fold,
        y+height*h*(1+.034*Math.sin(3*a)),z+.5*depth*Math.sign(s)*Math.pow(Math.abs(s),.72)*r*fold];
    }));
    for(let row=1;row<points.length;row++)for(let i=0;i<24;i++){
      const j=(i+1)%24;
      const normal=(r,k)=>{
        const p=points[r][k],v=[(p[0]-x)/(width*width),(profile[r][0]-.45)/height,(p[2]-z)/(depth*depth)];
        return v.map(c=>c/Math.hypot(...v));
      };
      mesh.face([points[row-1][i],points[row][i],points[row][j],points[row-1][j]],fabric,0,
        [[i/24,profile[row-1][0]],[i/24,profile[row][0]],[(i+1)/24,profile[row][0]],[(i+1)/24,profile[row-1][0]]],
        [normal(row-1,i),normal(row,i),normal(row,j),normal(row-1,j)]);
    }
    mesh.face(points[4].slice().reverse(),fabric);
    for(let i=0;i<24;i++)mesh.conduit(points[3][i],points[3][(i+1)%24],.004,webbing,6);
    mesh.conduit([x-width*.19,y+height+.002,z],[x+width*.20,y+height+.002,z],.005,'#555653',8);
    mesh.conduit([x+width*.16,y+height+.004,z],[x+width*.20,y+height+.006,z+.022],.006,'#aa8357',8);
    for(const side of [-1,1]){
      const path=[[-.26,.68],[-.23,1.06],[-.13,1.21],[.13,1.21],[.21,1.05],[.24,.68]];
      for(let i=1;i<path.length;i++){
        const pt=(p,k)=>[x+p[0]*width+k*.013,y+p[1]*height,z+side*depth*(.74-.34*p[1])];
        mesh.face([pt(path[i-1],-1),pt(path[i-1],1),pt(path[i],1),pt(path[i],-1)],webbing);
      }
    }
  }
  window.dressServiceShelf=(mesh,room,x,y,wall)=>{
    if(!model('radio'))return;
    const wood={kind:'prop',src:'assets/hideout-materials/wood.webp',fallback:'#76634c'};
    const iron={kind:'prop',src:'assets/hideout-materials/iron.webp',fallback:'#595950'};
    const depth=.42,front=wall+depth;
    for(const offset of [-.59,.59]){
      const u=x+offset;
      mesh.box(u,y-.33,wall+.035,.054,.37,.042,iron);
      mesh.box(u,y-.034,wall+.222,.054,.034,.40,iron);
      mesh.conduit([u,y-.30,wall+.058],[u,y-.04,front-.05],.017,iron,8);
    }
    mesh.box(x,y,wall+.22,1.53,.042,depth,wood);
    const top=y+.042;
    if(room==='hall'){
      place(mesh,'radio',x-.32,top,wall+.22,1.02,-.075);
      place(mesh,'volume',x+.40,top,wall+.25,.90,.14,true);
      const cable=[[x-.52,top+.10,wall+.18],[x-.78,y+.02,wall+.20],[x-.81,y-.36,wall+.16],
        [x-.74,y-.62,wall+.12],[x-.53,y-.70,wall+.08],[x-.32,y-.65,wall+.08],[x-.21,y-.52,wall+.09]];
      for(let j=1;j<cable.length;j++)mesh.conduit(cable[j-1],cable[j],.009,'#242c2b',7);
      mesh.box(x-.21,y-.53,wall+.06,.089,.134,.072,iron);
    }else if(room==='living'){
      place(mesh,'books',x-.28,top,wall+.20,.77,.02);
      place(mesh,'clock',x+.38,top,wall+.29,.93,-.20);
    }else{
      place(mesh,'carton',x-.26,top,wall+.20,.79,.046);
      place(mesh,'volume',x+.38,top,wall+.24,.84,-.18,true);
      // Spare belts hang over two return hooks under the stock shelf.
      mesh.conduit([x-.48,y-.12,wall+.16],[x+.49,y-.12,wall+.16],.017,iron,12);
      for(const [dx,drop,radius] of [[-.31,.36,.069],[-.25,.32,.064],[.18,.41,.081]]){
        const cx=x+dx,cz=wall+.19;
        mesh.conduit([cx,y-.12,wall+.15],[cx,y-.12,cz+.045],.012,iron,10);
        const rim=(i,side)=>{
          const a=i*Math.PI/16;
          return [cx+radius*Math.sin(a)+.025*(1-Math.cos(a)),y-.12-drop*(1-Math.cos(a))*.50,cz+side*.013+.014*Math.sin(2*a)];
        };
        for(let i=0;i<32;i++)mesh.face([rim(i,-1),rim(i+1,-1),rim(i+1,1),rim(i,1)],'#332f28');
      }
    }
  };
  window.dressVaultShelf=(mesh,room)=>{
    if(!room||!model('shelf'))return;
    mesh.space(room.x,room.z,room.a,()=>{
      const x=3.50,z=-4.50,base=.024;
      place(mesh,'shelf',x,base,z);
      // Deck heights follow the upper faces measured on the scanned shelf boards.
      place(mesh,'carton',x-.33,base+.108,z+.03,.75,-.095);
      place(mesh,'carton',x+.25,base+.108,z+.01,.68,.075);
      place(mesh,'books',x-.36,base+.385,z+.025,.99,-.055);
      canvasBag(mesh,x+.13,base+.385,z+.085,.54,.21,.26);
      place(mesh,'books',x-.32,base+.669,z-.055,.78,.045);
      place(mesh,'radio',x+.19,base+.669,z+.025,.98,.12);
      place(mesh,'clock',x-.33,base+.959,z+.117,1.08,-.16);
      const thickness=window.hideoutShelfModels.volume.size[0];
      for(let i=0;i<3;i++)place(mesh,'volume',x+.31-i*.010,base+.959+i*thickness,z+.071+i*.006,1,[.15,.08,.19][i],true);
      place(mesh,'carton',x+.28,base+1.280,z+.012,.82,-.08);
      canvasBag(mesh,x-.28,base+1.280,z+.075,.51,.26,.28);
      place(mesh,'carton',x-.30,base+window.hideoutShelfModels.shelf.size[1],z-.02,.96,.10);
      place(mesh,'books',x+.12,base+1.659,z+.013,1.06,.06);
      place(mesh,'volume',x-.361,base+1.659,z+.08,1,-.305,true);
      const metal={kind:'prop',src:'assets/hideout-materials/steel.webp',fallback:'#7c817c',tile:[.47,.47]};
      // Spring clip on the frame, twin pivoting arms and a hooded service lamp.
      mesh.box(x+.635,base+1.738,z+.19,.075,.134,.078,metal);
      const a=[x+.67,base+1.834,z+.22],b=[x+.69,base+2.105,z+.40],c=[lamp.x,lamp.y+.082,lamp.z];
      for(const side of [-.014,.014]){
        const shift=p=>[p[0]+side,p[1],p[2]];
        mesh.conduit(shift(a),shift(b),.008,metal);mesh.conduit(shift(b),shift(c),.008,metal);
      }
      for(const joint of [a,b,c])mesh.conduit([joint[0]-.031,joint[1],joint[2]],[joint[0]+.031,joint[1],joint[2]],.017,metal);
      mesh.tube(lamp.x,lamp.y+.013,lamp.z,.069,.069,metal,18,.038);
      mesh.tube(lamp.x,lamp.y+.078,lamp.z,.039,.026,metal,14,.028);
      mesh.tube(lamp.x,lamp.y-.008,lamp.z,.022,.024,'#e3d7b2',12,.025,6);
      const paper={kind:'prop',src:'assets/hideout-shelf/folded-note.webp',fallback:'#afa58d'};
      // Two leaves from a folded supply slip curl over the shelf edge.
      const u=x-.19,v=z+.258,h=base+.965;
      mesh.face([[u,h,v],[u+.132,h+.004,v+.012],[u+.14,h+.026,v-.092],[u+.008,h+.023,v-.099]],paper,0,[[0,1],[1,1],[1,.5],[0,.5]]);
      mesh.face([[u+.008,h+.023,v-.099],[u+.14,h+.026,v-.092],[u+.148,h+.003,v-.177],[u+.016,h,v-.184]],paper,0,[[0,.5],[1,.5],[1,0],[0,0]]);
    });
  };
})();
