'use strict';
const T=THREE, V=T.Vector3, tau=2*Math.PI, {sin,cos,pow}=Math;
const random=()=>T.MathUtils.seededRandom();
T.MathUtils.seededRandom(392);
function surface(cols,rows,sample){
  const pos=[],uv=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,k=j*(cols+1)+i;
    pos.push(...sample(u,v));uv.push(u,v);
    if(i<cols&&j<rows)idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}
function mesh(group,g,m){
  const item=new T.Mesh(g,m);group.add(item);return item;
}
function ball(group,m,x,y,z,a,b,c){
  const piece=mesh(group,new T.SphereGeometry(1,10,6),m);
  piece.position.set(x,y,z);piece.scale.set(a,b,c);return piece;
}
function tube(group,points,r,m){
  const line=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
  return mesh(group,new T.TubeGeometry(line,r<.03?7:12,r,5,false),m);
}
const silk=color=>new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:25,specular:0x331421});
function petalSilk(){
  const tile=document.createElement('canvas');tile.width=384;tile.height=768;
  const ctx=tile.getContext('2d'),image=ctx.createImageData(384,768);
  for(let j=0;j<768;j++)for(let i=0;i<384;i++){
    const x=i/192-1,t=1-j/768,k=(j*384+i)*4;
    const vein=sin(x*112+sin(t*7+x)*1.8)*0.028+sin(33*x+3*t)*0.016+random()*0.026;
    const pink=T.MathUtils.smoothstep(1-Math.abs(x)+vein,0.087,0.60)*
      (1-T.MathUtils.smoothstep(t+vein,0.61,0.935))*(0.75+0.25*sin(t*3.14));
    const rib=Math.exp(-Math.abs(x)*45)*(1-t);
    const base=Math.exp(-t*6.7);
    image.data[k]=255-28*pink+vein*240-53*base;
    image.data[k+1]=249-224*pink+rib*96+base*135+vein*430;
    image.data[k+2]=251-126*pink+rib*39-base*151+vein*305;
    image.data[k+3]=255;
  }
  ctx.putImageData(image,0,0);
  for(let i=0;i<112;i++){
    let x=(random()-0.5)*264,t=random()*0.55+0.08;
    if(Math.abs(x)<14)continue;
    const size=random()**2*5+1.5;
    ctx.fillStyle='rgba(142,0,48,'+(0.28+random()*0.65)+')';
    ctx.beginPath();ctx.ellipse(192+x,(1-t)*768,size,size*1.68,x*-0.003,0,tau);ctx.fill();
  }
  const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshPhongMaterial({map:tex,side:T.DoubleSide,shininess:25,specular:0x3d1c24});
}
const petal=petalSilk(),filament=silk(0xffeb94),pollen=silk(0xd95108),pistil=silk(0xcade57);
function lily(parent,tilt,azimuth,radius,scale=1){
  const head=new T.Group();parent.add(head);
  const axis=new V(sin(tilt)*cos(azimuth),cos(tilt),sin(tilt)*sin(azimuth));
  head.position.copy(axis).multiplyScalar(radius);
  head.position.y+=0.27;
  const base=head.position;
  tube(parent,[[0,-2.05,0],[base.x*.43,-.88,base.z*.43],
    [base.x*.79,base.y-.44,base.z*.79],[base.x,base.y,base.z]],0.045,stemGreen);
  ball(head,stemGreen,0,-.04,0,.124,.16,.124);
  for(let j=0;j<3;j++){
    const sepal=surface(4,6,(u,v)=>[
      (u-.5)*sin(Math.PI*v)*.245,.31*v-.092-.14*v*v,.08+.5*v
    ]);
    mesh(head,sepal,stemGreen).rotation.y=j*tau/3;
  }
  head.quaternion.setFromUnitVectors(new V(0,1,0),axis);
  head.rotateY(random()*tau);
  head.scale.setScalar(scale*(0.93+random()*0.104));
  for(let i=0;i<6;i++){
    const wide=i%2, length=0.96+random()*0.15;
    const fold=random()*0.11,twist=random()*0.4-0.2;
    const g=surface(scale<1?9:14,scale<1?15:23,(u,v)=>{
      const q=u*2-1,s=sin(v*Math.PI);
      const width=(wide?0.38:0.312)*pow(s,0.76)*(0.8+v*0.54);
      const ripple=sin(22*v+2*i+q)*0.016+sin(44*v+q)*0.006;
      const x=q*width*(1+ripple*2.2)+0.023*v*v*sin(3*i+v*4);
      const y=0.58*sin(v*2.24)+(wide?0.07:0)*v-0.25*pow(v,5)+fold*v+
        q*q*(0.114+ripple*2)*s+twist*x*v-0.027*Math.exp(-q*q*48)*s;
      return [x,y,length*(v-0.044*pow(v,5))-0.08*q*q*s];
    });
    const blade=mesh(head,g,petal);
    blade.rotation.y=i*tau/6+random()*0.11;
    blade.userData.openAt=2.68+0.41*cos(tilt)+wide*0.32+0.13*sin(azimuth*3+i);
    blade.userData.phase=azimuth*2.6+tilt+i*0.83;
  }
  for(let i=0;i<6;i++){
    const a=i*tau/6,x=cos(a)*0.34,z=sin(a)*0.34,h=0.61+random()*0.11;
    tube(head,[[0,0,0],[x*0.36,0.38,z*0.36],[x,h,z]],0.012,filament);
    const tip=ball(head,pollen,x,h,z,0.088,0.031,0.039);
    tip.rotation.y=-a+0.95;tip.rotation.z=0.37;
  }
  tube(head,[[0,0,0],[0,0.47,0],[0.04,0.74,0]],0.017,pistil);
  ball(head,pistil,0.04,0.74,0,0.045,0.035,0.04);
}
const foliage=silk(0x245438),stemGreen=silk(0x426436);
function leaves(group){
  for(let i=0;i<10;i++){
    const angle=Math.PI/2-(i+0.5)*tau/10-0.51;
    const leaf=mesh(group,surface(10,18,(u,v)=>{
      const q=u*2-1;
      const w=pow(sin(v*Math.PI),0.88);
      return [q*w*0.24+0.12*v*v*sin(i),v*(1.36+0.16*cos(i*7))-0.12*v*v,
        v*1.16+0.05*w*(1-Math.abs(q))+0.09*w*q*q];
    }),foliage);
    leaf.rotation.y=angle;
    leaf.position.set(1.19*sin(angle),-0.43,1.19*cos(angle));
    leaf.userData.openAt=2.41+0.1*cos(i*1.6);
    leaf.userData.phase=i*tau/16;
  }
}
function wrapping(group){
  const pink=silk(0xf59ab9),pale=silk(0xffc2d7),deep=silk(0xe47da7);
  const rim=silk(0xffdfdf),ribbon=silk(0xffeadc);
  for(let i=0;i<12;i++){
    const ang=i*tau/12;
    const tip=0.48+random()*0.38;
    function sheet(u,v){
      const q=2*u-1;
      const a=ang+q*0.41+v*0.11;
      const r=0.34+2.18*pow(v,1.44)+0.11*q*v+0.025*sin(8*q+ang)*v;
      return [r*cos(a),-2.18+(2.28+tip-0.39*Math.abs(q-0.17))*v,r*sin(a)];
    }
    mesh(group,surface(22,20,sheet),[pink,pale,pink,deep][i%4]);
    tube(group,Array.from({length:23},(_,j)=>sheet(j/22,1)),0.008,rim);
  }
  mesh(group,surface(140,14,(u,v)=>{
    const a=tau*u,r=0.295+(0.39+0.09*cos(15*a))*v;
    return [r*cos(a),-2.19-v*(0.74+0.056*sin(7*a)),r*sin(a)];
  }),pink);
  for(let i=0;i<5;i++){
    const hoop=mesh(group,new T.TorusGeometry(0.39-i*0.007,0.061,10,60),ribbon);
    hoop.rotation.x=1.57+0.13*sin(i);hoop.position.y=-2.06-i*0.055;
  }
  for(const side of [-1,1]){
    tube(group,[[0,-2.18,0.41],[0.44*side,-1.99,0.49],[0.56*side,-2.14,0.52],[0.31*side,-2.25,0.49],[0,-2.18,0.44]],0.066,ribbon);
    mesh(group,surface(5,26,(u,v)=>[side*(0.36*v+0.08*sin(v*8))+(u-0.5)*0.16,
      -2.19-v*(side===1?0.74:0.61),0.44+0.32*v+sin(v*5)*0.06]),ribbon);
  }
  ball(group,ribbon,0,-2.18,0.51,0.135,0.12,0.11);
}
// Bake the static geometry into a single draw call per material.
function batch(root){
  root.updateMatrixWorld(true);
  const lists=new Map();
  root.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry;
    // Store the base of each blade and the transverse axis of its hinge.
    // The material batches retain an independent opening time for every petal.
    if(m.material===petal || m.material===foliage){
      const axis=new V(1,0,0).transformDirection(m.matrixWorld);
      const center=new V().setFromMatrixPosition(m.matrixWorld);
      const hinge=[],origin=[];
      for(let i=0;i<g.attributes.position.count;i++){
        hinge.push(axis.x,axis.y,axis.z,m.userData.openAt??0);
        origin.push(center.x,center.y,center.z,m.userData.phase??0);
      }
      g.setAttribute('hinge',new T.Float32BufferAttribute(hinge,4));
      g.setAttribute('origin',new T.Float32BufferAttribute(origin,4));
    }
    g.applyMatrix4(m.matrixWorld);
    if(!lists.has(m.material))lists.set(m.material,[]);
    lists.get(m.material).push(g);
  });
  const out=new T.Group();
  for(const [mat,list] of lists){
    const merged=new T.BufferGeometry(),indices=[];
    for(const key of Object.keys(list[0].attributes)){
      const size=list[0].attributes[key].itemSize;
      const data=new Float32Array(list.reduce((n,g)=>n+g.attributes[key].array.length,0));
      let pos=0;
      for(const g of list){data.set(g.attributes[key].array,pos);pos+=g.attributes[key].array.length;}
      merged.setAttribute(key,new T.BufferAttribute(data,size));
    }
    let offset=0;
    for(const g of list){
      for(const i of g.index.array)indices.push(offset+i);
      offset+=g.attributes.position.count;g.dispose();
    }
    merged.setIndex(indices);mesh(out,merged,mat);
  }
  return out;
}
function bouquet(){
  const group=new T.Group();
  wrapping(group);
  leaves(group);

  lily(group,0,0,1.81);
  for(let j=0;j<7;j++)lily(group,0.66,j*tau/7+0.2,1.78);
  for(let j=0;j<10;j++)lily(group,1.26,j*tau/10+0.51,1.72);
  for(let j=0;j<9;j++)lily(group,0.96,j*tau/9+0.13,1.53,0.64);
  // Inner leaves form a low canopy between the individual stems.
  for(let j=0;j<14;j++){
    const a=tau*j/14;
    const inner=mesh(group,surface(8,11,(u,v)=>{
      const q=u*2-1, arch=sin(v*Math.PI);
      return [q*.33*pow(arch,.7),-.67+v*(2.27+.25*sin(5*a)),
        .57+v*.62+.38*arch+.09*arch*q*q];
    }),foliage);
    inner.rotation.y=a;
    inner.userData.openAt=2.5+.1*sin(a*5);
    inner.userData.phase=a*4;
  }
  return batch(group);
}
