'use strict';
// Both lobes flex around a shared hinge. The hindwings lag the forewings.
function morpho(){
  const insect=new T.Group(),hinges=[];
  function scales(front){
    const tile=document.createElement('canvas');
    tile.width=tile.height=512;
    const c=tile.getContext('2d');
    const stroke=front?
      'M-36 536 C68 314 144 20 393 34 C483 35 507 149 480 257 Q473 303 449 350 Q438 404 390 449 Q329 536 265 549 L-36 536Z':
      'M-40 -80 C158 -84 405 -55 440 146 Q481 198 439 304 Q434 360 378 384 Q347 426 261 432 Q203 450 106 369 Q12 310 -40 -80Z';
    const path=new Path2D(stroke);
    c.clip(path);
    const x=front?30:20,y=front?475:24;
    const glow=c.createRadialGradient(x,y,3,x,y,front?578:482);
    ['#c5fff8','#64f7ff','#1bd5ff','#099dff','#125de5','#081e7d'].forEach((col,i)=>glow.addColorStop(i/5,col));
    c.fillStyle=glow;c.fillRect(0,0,512,512);
    for(let i=0;i<80;i++){
      const v=i/80;
      c.strokeStyle=i%11?'#d0ffff12':'#123fa245';
      c.lineWidth=i%11?1:2.1;
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(205,front?370-v*175:68+v*176,690-480*v,front?492-665*v:23+550*v);
      c.stroke();
    }
    c.lineWidth=front?79:75;c.strokeStyle='#061249';c.stroke(path);
    const marks=front?[[349,62],[414,51],[459,93],[476,161],[469,232],[444,296],[400,366],[349,397]]:
      [[410,150],[441,227],[423,304],[388,348],[344,393],[279,415],[207,412],[151,386]];
    for(const [u,v] of marks){
      c.fillStyle='#defaff';c.beginPath();c.ellipse(u,v,8,12,-0.6,0,tau);c.fill();
    }
    const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,alphaTest:0.4,shininess:34,specular:0x33667a});
    // Iridescent dorsal scales, violet underside with bronze eyespots.
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float tilt=abs(dot(normal,normalize(vViewPosition)));
        vec3 base=diffuseColor.rgb;
        if(gl_FrontFacing){
          vec3 flash=mix(vec3(.045,.06,.61),vec3(.02,.86,.98),pow(tilt,2.0));
          outgoingLight=.38*outgoingLight+.54*base+.48*flash*base.b;
        }else{
          vec2 spot=vMapUv-vec2(.62,.49);
          float r=length(spot*vec2(1.,1.12));
          float ring=1.-smoothstep(.012,.028,abs(r-.104));
          vec3 underside=mix(vec3(.046,.016,.105),vec3(.115,.13,.54),base.g);
          outgoingLight=mix(underside,vec3(.9,.52,.17),ring)*(.48+.52*tilt)+.24*base;
        }
        #include <opaque_fragment>
      `);
    };
    return mat;
  }
  const dark=silk(0x503b3b),hair=silk(0x674646),eyes=silk(0x0c091e);
  const blue=[scales(true),scales(false)];
  ball(insect,dark,0,-0.134,0,0.039,0.204,0.046);
  ball(insect,dark,0,0.065,0,0.066,0.17,0.063);
  ball(insect,dark,0,0.213,0,0.058,0.064,0.054);
  for(const s of [-1,1]){
    ball(insect,eyes,s*0.041,0.23,0.018,0.023,0.03,0.023);
    tube(insect,[[s*0.019,0.243,0],[s*0.066,0.33,0.012],[s*0.15,0.43,0.025]],0.007,hair);
    ball(insect,hair,s*0.15,0.43,0.025,0.009,0.023,0.009).rotation.z=-s*0.65;
    for(let leg=0;leg<3;leg++){
      const y=0.11-leg*.08;
      tube(insect,[[s*.026,y,0],[s*.084,y-.032,-.058],[s*.094,y-.14,-.085]],.0045,dark);
    }
    for(let j=0;j<2;j++){
      const joint=new T.Group();insect.add(joint);
      joint.position.set(s*0.023,0.038-j*0.008,-j*0.029);
      const g=surface(20,16,(u,v)=>[s*u*(j?0.54:0.584),
        j?(v-0.89)*0.61:(v-0.105)*0.563,
        0.057*sin(u*Math.PI)+0.061*u*(v-0.46)]);
      // Keep the dorsal face outward on both mirrored wings.
      if(s<0){
        const idx=g.index.array;
        for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];
        g.computeVertexNormals();
      }
      const wing=mesh(joint,g,blue[j]);
      wing.castShadow=true;
      hinges.push({joint,s,j,g,rest:g.attributes.position.array.slice()});
    }
  }
  // Each key records time, heading, roll and wingspan in the reference viewport.
  const keys=[
    [0,-0.25,0.95,61],[0.25,-0.5,0.55,62],[0.54,-1.98,0.92,57],
    [0.76,-3.37,1.08,55],[1,-4.51,0.62,61],[1.39,-5.19,-0.14,67],
    [1.73,-6.14,-0.77,64],[2.06,-7.14,-0.43,59],[2.51,-7.96,0.59,47],
    [2.92,-9.41,0.7,43],[3.25,-10.74,0.33,53],[3.7,-11.21,0.16,68],
    [4.42,-11.04,0.09,70],[4.85,-10.9,0.27,68],[5.5,-11.55,0.82,67],
    [6.3,-12.58,1.15,69],[7.18,-13.82,0.73,104],[8.52,-14.04,0.23,139],
    [9.2,-14.18,0.02,142],[10.5,-14.1,-0.21,136],[11.05,-14.6,-0.29,133],
    [11.62,-15.23,-0.54,119],[12.3,-15.66,-0.91,94],[12.9,-16.26,-0.82,74],
    [13.35,-16.91,-0.49,71],[14.1,-17.25,-0.19,72],[15,-17.32,0,70]
  ];
  function pose(t){
    let n=1;
    while(n<keys.length-1 && t>keys[n][0])n++;
    const a=keys[n-1],b=keys[n];
    const f=T.MathUtils.smoothstep(t,a[0],b[0]);
    return [1,2,3].map(k=>T.MathUtils.lerp(a[k],b[k],f));
  }
  function center(t){
    const index=T.MathUtils.clamp(t*10,0,149.999);
    const i=Math.floor(index),u=index-i;
    const a=flightGuide[Math.max(i-1,0)],b=flightGuide[i],c=flightGuide[i+1],d=flightGuide[Math.min(i+2,150)];
    function sample(j){
      return b[j]+0.5*u*((c[j]-a[j])+u*(2*a[j]-5*b[j]+4*c[j]-d[j]+u*(3*(b[j]-c[j])+d[j]-a[j])));
    }
    return [sample(0)-206,216-sample(1)];
  }
  const count=3700,positions=new T.BufferAttribute(new Float32Array(count*3),3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',positions);
  const origins=Array.from({length:count},()=>[(random()+random()-1)*77,(random()+random()-1)*70,random()]);
  const trail=new T.Points(geo,new T.PointsMaterial({color:0xf4f6ff,transparent:true,depthWrite:false,
    sizeAttenuation:false,blending:T.AdditiveBlending}));
  trail.frustumCulled=false;
  const up=new V(0,1,0),frame=new T.Matrix4();
  function orbit(u){
    const a=u*.93+.11*sin(u*1.6);
    const radius=3.05+0.18*sin(u*2.1);
    return new V(radius*sin(a),1.3+.82*sin(2*a+.36)+.23*sin(4.3*u),radius*cos(a));
  }
  function update(t,unit,dpr,camera,zoom){
    const ease=T.MathUtils.smoothstep;
    const [x,y]=center(t),[heading,roll,span]=pose(t);
    const phase=t*tau*2.825-1.36;
    // Use the recorded screen path for the first flyby. Depth is in camera
    // space, so the petals occlude the insect on the far side of the turn.
    const back=ease(t,1.78,2.55)*(1-ease(t,2.97,3.52));
    const loop=ease(t,5.35,6.5)*(1-ease(t,7.6,8.98));
    const depth=3.38-6.4*back-5.72*loop+0.28*sin(t*3.7);
    const distance=15-depth;
    const unitAtDepth=unit*distance/15/zoom;
    insect.position.set(x*unitAtDepth,y*unitAtDepth,-distance).applyMatrix4(camera.matrixWorld);
    const bank=.34*sin(3.25*t)+1.8*loop-1.52*back;
    insect.rotation.set(roll,bank,-heading+.09*sin(t*3.3),'ZXY');
    insect.quaternion.premultiply(camera.quaternion);
    const size=span*unitAtDepth/1.13;
    insect.scale.setScalar(size);
    if(t>14.5){
      const u=t-14.5,f=ease(u,0,1.25);
      const pos=orbit(u),forward=orbit(u+.035).sub(orbit(u-.035)).normalize();
      const side=new V().crossVectors(forward,up).normalize();
      const normal=new V().crossVectors(side,forward);
      const target=new T.Quaternion().setFromRotationMatrix(frame.makeBasis(side,forward,normal));
      target.multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),.48+.63*sin(u*1.63)));
      insect.position.lerp(pos,f);
      insect.quaternion.slerp(target,f);
      insect.scale.setScalar(T.MathUtils.lerp(size,1.03,f));
    }
    for(const {joint,s,j,g,rest} of hinges){
      const beat=phase-0.19*j+.18*sin(t*4);
      joint.rotation.y=-s*(.43+.85*cos(beat)+.11*cos(2*beat));
      joint.rotation.z=s*(.042*sin(beat)-.014*j);
      // The flexible trailing edge follows the leading edge on the downstroke.
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const reach=g.attributes.uv.getX(i),chord=g.attributes.uv.getY(i);
        p.setZ(i,rest[i*3+2]+.103*reach*reach*(1-chord)*sin(beat-.63*reach));
      }
      p.needsUpdate=true;
      g.computeVertexNormals();
    }
    trail.visible=t<3.55;
    if(trail.visible){
      trail.material.size=1.34*dpr;
      trail.material.opacity=0.54*T.MathUtils.smoothstep(t,0,0.26)*(1-T.MathUtils.smoothstep(t,2.47,3.55));
      const samples=Array.from({length:80},(_,i)=>center(t-i*0.0062));
      for(let i=0;i<count;i++){
        const [dx,dy,f]=origins[i],[px,py]=samples[Math.floor(f*80)];
        positions.setXYZ(i,(px+dx*f)*unitAtDepth,(py+dy*f-30*f)*unitAtDepth,-distance-.05);
      }
      trail.matrixAutoUpdate=false;
      trail.matrix.copy(camera.matrixWorld);
      trail.matrixWorldNeedsUpdate=true;
      positions.needsUpdate=true;
    }
  }
  return {insect,trail,update};
}
