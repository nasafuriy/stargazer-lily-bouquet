'use strict';
(function(){
  const canvas=document.getElementById('view'),music=document.getElementById('music');
  const sound=document.getElementById('sound'),replay=document.getElementById('replay');
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});}
  catch{document.getElementById('notice').hidden=false;return;}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,0.1,80);
  const root=bouquet();scene.add(root);
  const hemisphere=new T.HemisphereLight(0xfff5fa,0xffd2df,1.51);scene.add(hemisphere);
  function light(color,x,y,z,power){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l;
  }
  const key=light(0xfff4ea,-4,6,6,2.08);
  light(0xffcbe1,5,3,-5,2.52);
  light(0xfff3ee,3,1,6,.42);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:2,far:16});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.017;
  key.shadow.bias=-.00028;
  const phase={value:0},pixel={value:1};
  const build=assemble(root,phase,pixel);
  const fly=morpho();
  scene.add(fly.insect,fly.trail);
  let height,unit,dpr,quality=1;
  function resize(){
    dpr=Math.min(devicePixelRatio,1.65)*Math.max(quality,Math.min(1,640/Math.max(innerWidth,innerHeight)));
    renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight);
    const viewport=Math.min(innerWidth/412,innerHeight/432);
    unit=6.94/432;
    height=unit*innerHeight/viewport;
    camera.aspect=innerWidth/innerHeight;
    pixel.value=dpr*Math.min(1.45,Math.max(0.82,viewport));

  }
  addEventListener('resize',resize);resize();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start=performance.now(),spin=0,lastX=null,muted=false;
  music.volume=0.48;
  function play(){if(!muted && music.paused)music.play().catch(()=>{});}
  function indicate(){sound.setAttribute('aria-pressed',String(!music.paused));}
  music.onplaying=music.onpause=indicate;
  sound.onclick=()=>{muted=!music.paused;if(muted)music.pause();else play();};
  replay.onclick=()=>{start=performance.now();spin=0;music.currentTime=0;play();};
  canvas.onpointerdown=e=>{lastX=e.clientX;canvas.setPointerCapture(e.pointerId);play();};
  canvas.onpointermove=e=>{if(lastX!==null){spin+=(e.clientX-lastX)*0.008;lastX=e.clientX;}};
  canvas.onlostpointercapture=()=>{lastX=null;};
  // Prepare the shaders before the first frame.
  renderer.compile(scene,camera);

  start=performance.now();
  play();
  let sampleStart=start,frames=0;
  function tune(now){
    if(document.hidden){sampleStart=now;frames=0;return;}
    frames++;
    if(now-sampleStart<1100)return;
    const fps=frames*1000/(now-sampleStart);
    if((fps<35 && quality===1) || (fps<27 && quality===0.8)){
      // Keep the motion and all six petals. Reduce the fill cost first.
      quality=fps<22 || quality===0.8?0.68:0.8;
      if(fps<28){
        renderer.shadowMap.enabled=false;
        key.castShadow=false;
        key.intensity=1.42;
        hemisphere.intensity=1.31;
      }else if(quality===0.8 && renderer.shadowMap.enabled){
        key.shadow.mapSize.set(512,512);
        if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null;}
      }
      resize();
    }
    sampleStart=now;frames=0;
  }
  function animate(now){
    if(!reduced)tune(now);
    const t=reduced?5.15:Math.max(0,(now-start)/1000);
    build(t);
    const ease=T.MathUtils.smoothstep;
    const zoom=ease(t,5.95,8.72)*(1-ease(t,10.53,13.62));
    const scale=0.967+0.98*zoom;
    // Match the top edge of the bouquet at the start, close-up and pullback.
    const top=0.116+0.281*ease(t,5.87,8.31)-0.07*ease(t,8.31,10.68)-0.2*ease(t,10.68,12.72);
    const center=2.765-(0.5-top)*6.94/scale-0.055*zoom;
    const x=zoom*(-0.16-0.62*ease(t,8.7,10.6));
    const pitch=0.36-0.11*zoom;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(height/(30*scale)));
    camera.position.set(x,center/cos(pitch)+15*sin(pitch),15*cos(pitch));
    camera.lookAt(x,center/cos(pitch),0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    root.rotation.y=spin+0.43*t-0.82;
    root.rotation.z=.018*sin(t*1.72)*ease(t,2.5,4.5);
    root.position.x=-2.17*sin(root.rotation.z);
    fly.update(t,unit,dpr,camera,scale);

    renderer.render(scene,camera);

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
