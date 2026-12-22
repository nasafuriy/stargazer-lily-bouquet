'use strict';
// Uniformly sample the true surface area of each triangle, including the UVs
// that supply the pink markings on the petals.
function arrival(flowers){
  return flowers?
    '2.65+0.46*(1.-smoothstep(0.2,2.42,length(position.xz)))+0.08*smoothstep(0.3,2.7,position.y)':
    '0.82+(position.y+3.0)*0.397';
}
function dustField(parts,count,age,density,flowers){
  const vertices=[],uvs=[],seeds=[],colors=[],triangles=[];
  let area=0;
  for(const part of parts){
    const {position,uv}=part.geometry.attributes,indices=part.geometry.index.array;
    const a=new V(),b=new V(),c=new V();
    const tone=part.material.color.clone().convertLinearToSRGB();
    for(let j=0;j<indices.length;j+=3){
      const i=indices[j],k=indices[j+1],l=indices[j+2];
      a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,k);c.fromBufferAttribute(position,l);
      area+=b.sub(a).cross(c.sub(a)).length();
      triangles.push({area,i,k,l,position,uv,tone,printed:part.material===petal});
    }
  }
  let index=0;
  for(let n=0;n<count;n++){
    const target=(n+random())*area/count;
    while(index<triangles.length-1 && triangles[index].area<target)index++;
    const {i,k,l,position,uv,tone,printed}=triangles[index];
    const b=Math.sqrt(random()),c=b*random();
    const interpolate=(attr,axis)=>attr.array[i*attr.itemSize+axis]*(1-b)+
      attr.array[k*attr.itemSize+axis]*(b-c)+attr.array[l*attr.itemSize+axis]*c;
    vertices.push(interpolate(position,0),interpolate(position,1),interpolate(position,2));
    uvs.push(printed?interpolate(uv,0):-1,interpolate(uv,1));
    seeds.push(random(),random(),random());colors.push(tone.r,tone.g,tone.b);
  }
  const g=new T.BufferGeometry();
  for(const [name,array,size] of [['position',vertices,3],['uv',uvs,2],['seed',seeds,3],['tint',colors,3]]){
    g.setAttribute(name,new T.Float32BufferAttribute(array,size));
  }
  const material=new T.ShaderMaterial({
    uniforms:{age,density,pattern:{value:petal.map}},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float age,density;
      uniform sampler2D pattern;
      attribute vec3 seed,tint;
      varying vec4 colorOut;
      void main(){
        float time=${arrival(flowers)};
        float f=age-time-(seed.x-.5)*${flowers?'0.3':'0.14'};
        float settle=smoothstep(${flowers?'-0.54':'-0.28'},0.29,f);
        float swirl=1.-settle;
        vec3 p=position;
        ${flowers?`
          p.y=mix(0.69+0.38*position.y,position.y,settle);
          p.xz*=1.-0.18*swirl;
        `:`
          p.xz*=1.-0.1*swirl;
          p.y-=swirl*0.33;
        `}
        float a=swirl*(seed.y*2.+0.68);
        p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
        p+=vec3(seed.y-.5,seed.z-.5,seed.x-.5)*swirl*${flowers?'1.14':'0.62'};
        float alpha=smoothstep(${flowers?'-.49,-.17':'-.195,-.072'},f)*(1.-smoothstep(.08,.32,f));
        vec3 col=uv.x<0.?tint:pow(texture2D(pattern,uv).rgb,vec3(.4545));
        colorOut=vec4(mix(col,vec3(1.,.9,.96),swirl*.58+seed.z*.18),alpha*.87);
        gl_Position=alpha<0.01?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=density*(.84+seed.z*1.24);
      }`,
    fragmentShader:`varying vec4 colorOut;void main(){
      float a=1.-smoothstep(.29,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(colorOut.rgb,colorOut.a*a);
    }`
  });
  const cloud=new T.Points(g,material);
  cloud.frustumCulled=false;
  return cloud;
}
// A petal first pivots at the flower throat, then uncurls along its midrib.
// The shadow pass uses exactly the same displacement as the visible pass.
function bladeShader(shader,clock,leaf){
  shader.uniforms.clock=clock;
  shader.vertexShader=`
    uniform float clock;
    attribute vec4 hinge,origin;
    vec3 bend(vec3 p,float a){
      return p*cos(a)+cross(hinge.xyz,p)*sin(a)+hinge.xyz*dot(hinge.xyz,p)*(1.-cos(a));
    }
    float growth(){
      if(hinge.w==0.)return 0.;
      float t=clock-hinge.w;
      float v=uv.y;
      float ripple=sin(clock*2.4+origin.w+v*1.7);
      float wind=sin(clock*1.65+origin.x+origin.z+origin.w*.22);
      float bloom=smoothstep(.02,1.71,t-.29*v);
      float bounce=exp(-2.4*max(0.,t-1.34))*sin(6.*max(0.,t-1.34));
      float closed=${leaf?'0.48':'0.32+0.7*v*v'};
      return -(1.-bloom)*closed+bloom*(bounce*.128+wind*.045+ripple*.055)*v;
    }
  `+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      objectNormal=bend(objectNormal,growth()*(1.+.35*uv.y));
    `)
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 blade=position-origin.xyz;
      float angle=growth();
      blade-=hinge.xyz*dot(blade,hinge.xyz)*.22*clamp(-angle*1.8,0.,1.);
      transformed=origin.xyz+bend(blade,angle);
    `);
}
function assemble(root,age,density){
  const groups=[[],[]];
  for(const m of root.children){
    const flowers=[petal,filament,pollen,pistil,foliage,stemGreen].includes(m.material);
    const blade=m.material===petal || m.material===foliage;
    const leaf=m.material===foliage;
    m.receiveShadow=true;
    m.castShadow=flowers;
    if(blade){
      m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
      m.customDepthMaterial.customProgramCacheKey=()=>leaf?'leafDepth':'petalDepth';
      m.customDepthMaterial.onBeforeCompile=shader=>bladeShader(shader,age,leaf);
    }
    groups[+flowers].push(m);
    m.material.customProgramCacheKey=()=>blade?(leaf?'leaf':'petal'):flowers?'flowers':'wrapper';
    m.material.onBeforeCompile=shader=>{
      shader.uniforms.age=age;
      if(blade){
        if(leaf){
          shader.vertexShader='varying vec2 uvVein;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nuvVein=uv;');
          shader.fragmentShader='varying vec2 uvVein;\n'+shader.fragmentShader;
        }
        // Soft backlighting and a deeper color at the nectar guides.
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          ${leaf?'outgoingLight*=.86+.16*cos(60.0*uvVein.y-14.0*abs(uvVein.x-.5))+.45*exp(-100.*abs(uvVein.x-.5));':`
            outgoingLight*=.74+.33*smoothstep(.0,.59,vMapUv.y);
            outgoingLight+=diffuseColor.rgb*vec3(.17,.083,.094)*(1.-abs(normal.z));
          `}
          #include <opaque_fragment>
        `);
      }
      shader.vertexShader='varying float reveal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        reveal=${arrival(flowers)};
      `);
      shader.fragmentShader='uniform float age; varying float reveal;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(age<3.7){
          float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(41.7,13.64)))*4832.14);
          if(age-reveal<grain*0.245)discard;
        }
      `);
      if(blade)bladeShader(shader,age,leaf);
    };
  }
  const wrapper=dustField(groups[0],79000,age,density,false);
  const buds=dustField(groups[1],120000,age,density,true);
  root.add(wrapper,buds);
  return t=>{
    age.value=t;
    wrapper.visible=t>0.72 && t<3.42;
    buds.visible=t>1.96 && t<3.86;
    for(const m of groups[0])m.visible=t>=0.76;
    for(const m of groups[1])m.visible=t>=2.6;
  };
}
