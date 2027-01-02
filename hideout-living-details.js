/* Living wing repair supplies. Measurements are metres in the room's local space.
   Ticking weave uses Poly Haven's rough_linen CC0 scan with authored wear and dye. */
(() => {
  'use strict';
  const fabric={kind:'prop',src:'assets/hideout-materials/repair-ticking.webp',fallback:'#a79b81'};
  const metal={kind:'prop',src:'assets/hideout-materials/iron.webp',fallback:'#817965'};
  const label={kind:'prop',src:'assets/hideout-materials/repair-tin.webp',fallback:'#a79b76'};


  function mattress(mesh,x,z){
    const steps=52,across=32;
    // Run continuously from the loose lower lip, around the compressed bend, and back over the top.
    function center(t){
      if(t<.44)return [.133+.023*Math.cos(t*7),.44-.84*t/.44];
      if(t<.62){
        const a=(t-.44)/.18*Math.PI;
        return [.111+.101*(1-Math.cos(a)),-.40-.10*Math.sin(a)];
      }
      const k=(t-.62)/.38;
      return [.313+.079*Math.sin(k*Math.PI)-.019*k,-.40+.63*k];
    }
    function sample(t,s,side){
      const [cy,cz]=center(t),[ay,az]=center(Math.max(0,t-.0001)),[by,bz]=center(Math.min(1,t+.0001));
      const len=Math.hypot(by-ay,bz-az)||1;
      const edge=Math.pow(Math.abs(s),7);
      const loose=t>.62?(t-.62)/.38:0;
      const transverse=.035*Math.sin(s*7.3+t*2)+.022*Math.cos(s*13-t*8);
      const turn=t>.44&&t<.62?Math.sin((t-.44)/.18*Math.PI):0;
      const tuft=.046*Math.pow(Math.max(0,Math.cos(s*11.7+1.2)),3)*Math.pow(Math.max(0,Math.cos(t*35+.7)),3);
      const binding=Math.exp(-((s+.43)**2)/.0023)*.024;
      const tip=Math.min(1,Math.min(t,1-t)*29);
      const loft=(.067+.026*(1-edge)-.009*turn-.030*edge-tuft-binding)*(.54+.46*tip);
      const py=cy+.035*(1-s*s)+transverse*(.16+t*.86)-loose*loose*.049*(.5+.5*Math.sin(s*3.5))-.021*binding-side*(bz-az)/len*loft;
      const pz=cz+side*(by-ay)/len*loft+.024*Math.sin(s*4.1+t*8.4)-edge*.019*Math.cos(t*7);
      return [x+s*(.76+.017*Math.sin(t*14))+.052*t,py,z+pz+.058*s+loose*loose*(.049*Math.sin(s*5.7)-edge*.075)];
    }
    const layers=[-1,1].map(side=>Array.from({length:steps+1},(_,j)=>
      Array.from({length:across+1},(_,i)=>sample(j/steps,i/across*2-1,side))));
    function normal(p,iy,ix,reverse){
      const a=p[iy][Math.max(0,ix-1)],b=p[iy][Math.min(across,ix+1)];
      const c=p[Math.max(0,iy-1)][ix],d=p[Math.min(steps,iy+1)][ix];
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];
      const v=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...v)*(reverse?-1:1);
      return v.map(k=>k/l);
    }
    for(let side=0;side<2;side++){
      const p=layers[side],n=p.map((row,j)=>row.map((_,i)=>normal(p,j,i,side===0)));
      for(let j=0;j<steps;j++)for(let i=0;i<across;i++){
        const ids=side?[[j,i],[j,i+1],[j+1,i+1],[j+1,i]]:[[j,i],[j+1,i],[j+1,i+1],[j,i+1]];
        mesh.face(ids.map(([k,q])=>p[k][q]),fabric,0,ids.map(([k,q])=>[q/across,k/steps]),ids.map(([k,q])=>n[k][q]));
      }
    }
    // A narrow woven packing tie follows and compresses the exposed top of the folded mattress.
    const tie={kind:'prop',src:'assets/hideout-materials/repair-webbing.webp',fallback:'#76634e'};
    const strip=(t,s,side)=>{
      const p=sample(t,s,side),[cy,cz]=center(t);
      const h=p[1]-cy,v=p[2]-z-.058*s-cz,len=Math.hypot(h,v)||1;
      p[1]+=.0035*h/len;p[2]+=.0035*v/len;
      return p;
    };
    for(let j=0;j<steps;j++){
      const a=j/steps,b=(j+1)/steps;
      const pts=[strip(a,-.443,-1),strip(b,-.443,-1),strip(b,-.414,-1),strip(a,-.414,-1)];
      mesh.face(pts,tie,0,[[.05,a],[.05,b],[.066,b],[.066,a]]);
    }
    // End boxing and corded welts leave a visible seam around both sides of the bend.
    for(const i of [0,across]){
      for(let j=0;j<steps;j++){
        const a=layers[0][j][i],b=layers[1][j][i],c=layers[1][j+1][i],d=layers[0][j+1][i];
        mesh.face([a,b,c,d],fabric,0,[[.14,j/steps],[.21,j/steps],[.21,(j+1)/steps],[.14,(j+1)/steps]]);
        mesh.conduit(b,c,.0054,'#74684c',5);
      }
    }
    for(const j of [0,steps])for(let i=0;i<across;i++){
      const a=layers[0][j][i],b=layers[0][j][i+1],c=layers[1][j][i+1],d=layers[1][j][i];
      mesh.face([a,b,c,d],fabric,0,[[i/across,.92],[(i+1)/across,.92],[(i+1)/across,1],[i/across,1]]);
      mesh.conduit(d,c,.005,'#74684c',5);
    }
  }

  function paintCan(mesh,x,z,r,h,open){
    const y=.034,n=32;
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n,b=2*Math.PI*(j+1)/n;
      const radial=(angle,hi)=>[x+r*Math.cos(angle),y+hi,z+r*Math.sin(angle)];
      mesh.face([radial(a,0),radial(a,h),radial(b,h),radial(b,0)],label,0,
        [[j/n,1],[j/n,0],[(j+1)/n,0],[(j+1)/n,1]],
        [a,a,b,b].map(t=>[Math.cos(t),0,Math.sin(t)]));
    }
    const ring=(cx,cy,cz,radius,thickness)=>{
      for(let j=0;j<n;j++){
        const point=k=>[cx+radius*Math.cos(2*Math.PI*k/n),cy,cz+radius*Math.sin(2*Math.PI*k/n)];
        mesh.conduit(point(j),point(j+1),thickness,metal,5);
      }
    };
    ring(x,y+.008,z,r,.006);ring(x,y+h,z,r,.008);
    mesh.tube(x,y+h-(open?.045:.008),z,r*.95,.003,open?'#8c8a69':metal,n);
    if(open){
      ring(x+r*1.62,.046,z+r*.62,r*.94,.006);
      mesh.tube(x+r*1.62,.035,z+r*.62,r*.93,.011,metal,n);
    }
    const handle=t=>[x+r*Math.cos(t),y+h*.77+r*Math.sin(t)*.48,z+r*Math.sin(t)*.85];
    for(let k=0;k<12;k++)mesh.conduit(handle(Math.PI*k/12),handle(Math.PI*(k+1)/12),.004,metal,5);
  }

  window.drawHideoutRepairCorner=(mesh,contact)=>{
    const x=-4.76,z=-3.47;
    contact(x,z,1.94,1.22);
    mattress(mesh,x,z);
    for(const [dx,dz,r,h,open] of [[-1.12,.18,.131,.255,true],[-.95,-.15,.149,.295,false]]){
      contact(x+dx,z+dz,r*2.8,r*2.6);
      paintCan(mesh,x+dx,z+dz,r,h,open);
    }
  };
})();
