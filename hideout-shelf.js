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
      place(mesh,'radio',x+.19,base+.669,z+.025,.98,.12);
      place(mesh,'clock',x-.33,base+.959,z+.117,1.08,-.16);
      const thickness=window.hideoutShelfModels.volume.size[0];
      for(let i=0;i<3;i++)place(mesh,'volume',x+.31-i*.010,base+.959+i*thickness,z+.071+i*.006,1,[.15,.08,.19][i],true);
      place(mesh,'carton',x+.28,base+1.280,z+.012,.82,-.08);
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
