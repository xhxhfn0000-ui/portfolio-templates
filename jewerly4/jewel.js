// Procedural fine jewelry. All four poses share a spine and a single stone setting.
// No external textures or models, so this also works when opened from disk.
function makeJewel(canvas, portrait=false) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:true})
  if (!gl) return null
  const vertex = `
    attribute vec3 position, normal, local;
    uniform vec3 lift;
    attribute float material;
    uniform mat3 pose;
    uniform vec2 scale, offset;
    varying vec3 N,P,L;
    varying float M;
    void main() {
      P = pose * (position + lift);
      N = pose * normal;
      L = local;
      M = material;
      gl_Position = vec4(P.xy * scale + offset, -P.z * 0.27, 1.);
    }`
  const fragment = `
    precision highp float;
    varying vec3 N,P,L;
    varying float M;
    uniform mat3 gemPose;
    uniform vec3 eye;
    uniform float time;
    uniform vec3 stoneTint, metalLight, metalDark, metalEdge;
    const float TAU=6.283185307;

    // A virtual studio of strip lights, dark flags and warm bounce cards.
    float strip(float u,float c,float radius,float blur) {
      return 1.-smoothstep(radius-blur,radius+blur,abs(u-c));
    }
    float studio(vec3 r) {
      float y=r.y+.18*r.z+.12*r.x;
      float x=r.x+.23*r.y;
      float light=.49+.22*r.y+.16*r.x;
      light+=.38*smoothstep(-.1,.67,y);
      light+=.45*strip(y,-.74,.23,.13);
      light*=1.-.93*strip(y,-.12,.105,.035);
      light*=1.-.76*strip(x,-.42,.10,.06);
      light+=.84*strip(x,-.63,.072,.03);
      light+=.98*strip(y,.68,.12,.05);
      light+=.62*strip(y,-.31,.035,.012);
      light+=.83*strip(x,.61,.138,.065);
      light+=.5*strip(x,.84,.018,.012);
      light*=1.-.83*strip(r.z-.25*r.y,.26,.085,.025);
      light+=.68*strip(r.z+.06*x,-.96,.06,.03);
      return light;
    }
    // Trace the ray inside a 16-sided crown and pavilion. The oval cut is
    // evaluated in stone space so reflections move with the facets.
    vec3 emerald(vec3 v,vec3 n,vec3 r) {
      vec3 proportions=vec3(1.,1.24,1.);
      vec3 p=L*proportions;
      vec3 d=refract(-v,n,1./1.58);
      d=normalize(vec3(dot(d,gemPose[0]),dot(d,gemPose[1]),dot(d,gemPose[2])));
      float depth=0.;
      float brightness=.14;
      for(int bounce=0;bounce<5;bounce++){
        float t=100.;
        vec3 hit=vec3(0.,0.,1.);
        if(d.z>.0001) t=(.36-p.z)/d.z;
        for(int i=0;i<16;i++){
          float a=(float(i)+.5)*TAU/16.;
          vec2 h=vec2(cos(a),sin(a)/1.24);
          float u=dot(h,d.xy), s=dot(h,p.xy);
          float t1=(.980785-s+1.10*(p.z+.04))/(u-1.10*d.z);
          if(t1>.0005 && t1<t && u>1.10*d.z) { t=t1; hit=vec3(h,-1.1); }
          float t2=(.980785-s-1.22*(p.z-.04))/(u+1.22*d.z);
          if(t2>.0005 && t2<t && u> -1.22*d.z) { t=t2; hit=vec3(h,1.22); }
          float t3=(.980785-s)/u;
          if(t3>.0005 && t3<t && u>0.) { t=t3; hit=vec3(h,0.); }
          // Offset the lower pavilion cuts by half a facet.
          vec2 g=vec2(cos(a+.19635),sin(a+.19635)/1.24);
          float k=dot(g,d.xy)-1.63*d.z;
          float t4=(1.16-dot(g,p.xy)+1.63*(p.z+.04))/k;
          if(t4>.0005 && t4<t && k>0.) { t=t4; hit=vec3(g,-1.63); }
        }
        p+=d*t;
        depth+=t;
        hit=normalize(hit);
        vec3 outRay=refract(d,-hit,1.58);
        if(dot(outRay,outRay)>.1) {
          vec3 ray=gemPose*outRay;
          brightness=pow(studio(ray),1.6)*(.94+.23*sin(ray.x*21.+ray.z*32.));
          break;
        }
        d=reflect(d,hit);
      }
      vec3 c=stoneTint*.096+stoneTint*brightness*exp(-depth*.27);
      c+=stoneTint*.166*max(0.,d.y);
      float fres=pow(1.-max(dot(v,n),0.),3.);
      float spec=studio(r);
      return c+vec3(.86,.92,1.)*((.052+fres*.56)*spec+.37*smoothstep(1.65,2.3,spec));
    }
    void main() {
      vec3 n=normalize(N);
      vec3 v=normalize(eye-P*.065);
      vec3 r=reflect(-v,n);
      float s=studio(r);
      vec3 c;
      if (M>3.5) {
        // Pearl: soft diffuse body, pink-tinted rim and a broad lustre highlight.
        float d=max(dot(n,normalize(vec3(-.4,.6,.7))),0.);
        float fres=pow(1.-max(dot(v,n),0.),2.);
        vec3 base=vec3(.94,.9,.85)*(.38+.55*d)+vec3(.05,.035,.05);
        c=mix(base,vec3(.98,.88,.9),fres*.5);
        c+=vec3(1.,.98,.95)*.42*pow(max(dot(r,normalize(vec3(-.35,.55,.75))),0.),14.);
        c+=vec3(.88,.92,1.)*.1*s;
      } else if (M>2.5) {
        c=emerald(v,n,r);
      } else if(M>1.5) {
        float flash=studio(reflect(-v,normalize(n+vec3(.21,-.28,.08))));
        float angle=atan(L.y,L.x);
        float fire=cos(8.*angle+4.*r.x)*sin(8.*length(L.xy));
        float value=.36+.31*s+.26*flash+.43*fire;
        c=vec3(value)*vec3(1.,.99,.96)+vec3(.045,.07,.1);
      } else {
        float fres=pow(1.-max(dot(v,n),0.),3.);
        vec3 base=mix(metalDark,metalLight,smoothstep(.05,.95,s));
        c=base*(.31+.68*s)+vec3(.08,.2,.4)*smoothstep(.84,1.68,s);
        c*=M*(.92+.09*n.y+.08*clamp(P.z,-1.,1.));
        c=mix(c,metalEdge,fres*.6);
      }
      float glint=pow(max(dot(r,normalize(vec3(-.5+.34*sin(time),.6,.64))),0.),240.);
      gl_FragColor=vec4(c+vec3(.85,.8,.71)*glint,1.);
    }`
  const program = gl.createProgram()
  function attach(type,src) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  attach(gl.VERTEX_SHADER,vertex)
  attach(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const uniform = name => gl.getUniformLocation(program,name)
  const uniforms = Object.fromEntries(['pose','scale','offset','gemPose','time','eye','stoneTint','metalLight','metalDark','metalEdge','lift'].map(k=>[k,uniform(k)]))
  const vertices = new Float32Array(65535*10), indices = new Uint16Array(420000)
  const vbo = gl.createBuffer(), ibo = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
  gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,gl.DYNAMIC_DRAW)
  for (const [name,size,start] of [['position',3,0],['normal',3,3],['local',3,6],['material',1,9]]) {
    const id=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(id)
    gl.vertexAttribPointer(id,size,gl.FLOAT,false,40,start*4)
  }
  gl.enable(gl.DEPTH_TEST)

  const {PI,sin,cos,sqrt,hypot,abs,max,min,pow}=Math, TAU=2*PI
  const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], O=[0,0,0]
  const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
  const mix=(a,b,t)=>a+(b-a)*t
  const norm=a=>mul(a,1/(hypot(...a)||1))
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const rotX=t=>[X,[0,cos(t),sin(t)],[0,-sin(t),cos(t)]]
  const rotY=t=>[[cos(t),0,-sin(t)],Y,[sin(t),0,cos(t)]]
  const rotZ=t=>[[cos(t),sin(t),0],[-sin(t),cos(t),0],Z]
  const apply=(m,v)=>add(add(mul(m[0],v[0]),m[1],v[1]),m[2],v[2])
  const compose=(a,b)=>b.map(col=>apply(a,col))
  let nv=0, ni=0
  function vert(p,n,mat,l=O) {
    let j=nv*10
    vertices[j++]=p[0]; vertices[j++]=p[1]; vertices[j++]=p[2]
    vertices[j++]=n[0]; vertices[j++]=n[1]; vertices[j++]=n[2]
    vertices[j++]=l[0]; vertices[j++]=l[1]; vertices[j++]=l[2]
    vertices[j]=mat
    return nv++
  }
  function tri(a,b,c) { indices[ni++]=a; indices[ni++]=b; indices[ni++]=c }
  function strip(count) {
    const base=nv-count*2
    for(let i=0;i<count;i++) {
      const j=base+i,k=base+(i+1)%count
      tri(j,k,j+count); tri(j+count,k,k+count)
    }
  }
  // Sweep a section along a curve in its local moving frame.
  function tube(steps,sides,path) {
    for(let i=0;i<=steps;i++) {
      const [center,u,v,w,h=w,light=1]=path(i/steps)
      for(let j=0;j<sides;j++) {
        const a=TAU*j/sides,c=cos(a),s=sin(a)
        vert(add(add(center,u,w*c),v,h*s),add(mul(u,c*h),v,s*w),light)
      }
      if(i)strip(sides)
    }
  }
  function bead(center,r,light=1,detail=7) {
    tube(detail,detail*2,t=>{
      const a=PI*(t-.5), h=r*cos(a)
      return [add(center,Z,r*sin(a)),X,Y,h,h,light]
    })
    for(let i=nv-(detail+1)*detail*2;i<nv;i++) {
      for(let j=0;j<3;j++)vertices[10*i+3+j]=vertices[10*i+j]-center[j]
    }
  }
  function bezel(center,axes,w,h,wire,depth=wire,light=1,steps=64,sides=12) {
    tube(steps,sides,t=>{
      const a=TAU*t,x=cos(a),y=sin(a)
      return [add(add(center,axes[0],x*w),axes[1],y*h),
        norm(add(mul(axes[0],x*h),axes[1],y*w)),axes[2],wire,depth,light]
    })
  }
  function cut(center,axes,r,main=false) {
    const count=main?16:8,aspect=main?1.24:1
    function facet(a,b,c) {
      const convert=v=>apply(axes,[v[0],v[1]*aspect,v[2]])
      const A=convert(a), B=convert(b), C=convert(c)
      const n=norm(cross(add(B,A,-1),add(C,A,-1)))
      const m=main?3:2
      tri(vert(add(center,A,r),n,m,a),vert(add(center,B,r),n,m,b),vert(add(center,C,r),n,m,c))
    }
    const point=(i,r,z)=>[r*cos(i*TAU/count),r*sin(i*TAU/count),z]
    for(let i=0;i<count;i++) {
      const a=point(i,.602,.36), b=point(i+1,.602,.36)
      const c=point(i,1,.04), d=point(i+1,1,.04)
      const e=point(i+.5,.842,.21)
      facet([0,0,.36],a,b)
      facet(a,e,b); facet(a,c,e); facet(e,c,d); facet(e,d,b)
      facet(c,point(i,1,-.07),d)
      facet(d,point(i,1,-.07),point(i+1,1,-.07))
    }
  }
  let localGem, pose, size, centerY
  // 인덱스 구간 표시: [0,band)=밴드, [band,rim)=받침, [rim,stone)=원석, [stone,setting)=헤일로·발, [setting,ni)=고리. 분해 연출에서 구간별로 따로 그린다.
  const marks={band:0,rim:0,stone:0,setting:0}
  // Bespoke style knobs: rope=0 turns the twisted bangle into a smooth band, pave=1 sets diamonds around it.
  let rope=1, pave=0, pearl=0
  function build(weights,twist,wear,track,fit) {
    nv=0; ni=0
    const [bracelet,ring,hoop,chain]=weights
    const blend=(b,r,h,c)=>b*bracelet+r*ring+h*hoop+c*chain
    const radius=blend(1.59,.805,.33,.25)*(1+(fit-1)*(1-chain))
    const incline=blend(.36,.94,1.25,1.5)
    const drop=blend(0,0,.58,.68)
    const jewel=blend(.176,.272,.255,.29)
    const axis=[0,cos(incline),sin(incline)]
    const anchor=[0,-radius*sin(incline)+.5*drop,radius*cos(incline)]
    const width=blend(.068,.10,.045,.0002)
    const thickness=blend(.062,.066,.04,.0002)
    const pitch=blend(.035,.53,.08,.02)
    localGem=rotX(pitch)
    const [gx,gy,gz]=localGem
    const stone=add(add(anchor,Y,-drop),gz,blend(.082,.112,.035,.015))
    // The two halves of the same loop rise into a chain as the back moves
    // past the top of the viewing area. Its ends remain linked to the bail.
    function spine(t) {
      const u=abs(t)/PI,side=Math.sign(t)
      let worn
      if (wear) {
        // Cubic path from the bail to the two sides of the neck in portrait coordinates.
        const v=1-u
        const path=(a,b,c)=>3*v*v*u*a+3*v*u*u*b+u*u*u*c
        const dx=side<0?path(-29,-78,-83):path(40,101,106)
        if (track) {
          const reach=((side<0?track.lx:track.rx)-track.x)/track.unit
          const rise=(track.y-(side<0?track.ly:track.ry))/track.unit-.68
          worn=add(anchor,[reach*path(.34,.94,1),rise*path(.30,.64,1),-.25*u*u])
        } else worn=add(anchor,[dx/70,path(20,44,side<0?77:66)/70,-.25*u*u])
      }
      const a=t*(1-.047*hoop*hoop*hoop)
      const rise=radius*(1-cos(a))
      let x=radius*sin(a)
      let y=rise*sin(incline)
      const z=-rise*cos(incline)
      const opening=min(1,max(0,(chain-.18)*3))
      x=mix(x,side*(1.76*u-.54*u*u)*(1-pow(u,8)*(1-opening)),chain)
      y=mix(y,(1.94*u+.66*u*u)*fit,chain)
      const free=add(anchor,[x,y,z])
      return wear ? add(mul(free,1-wear),worn,wear) : free
    }
    function frame(t) {
      const p=spine(t)
      const tangent=norm(add(spine(t+.0005),spine(t-.0005),-1))
      const normal=norm(cross(tangent,axis))
      const across=cross(normal,tangent)
      return [p,across,normal,tangent]
    }
    if (chain<.999) {
      tube(256,24,u=>{
        const t=TAU*(u-.5),[p,a,n]=frame(t)
        const shoulder=ring*pow(.5+.5*cos(t),6)
        const smooth=1+.85*bracelet*(1-rope)
        return [p,a,n,width*smooth*(1+.49*shoulder-.32*bracelet*bracelet),thickness*smooth*(1+.24*shoulder-.34*bracelet),1-.24*bracelet]
      })
    }
    // Gold strands merge into the shank. Use an integer turn count for a
    // closed seam at the back of the bangle.
    if (bracelet>.001 && rope>.5) {
      const strand=(t,j)=>{
        const [p,a,n]=frame(t)
        const phase=j*TAU/3+14*t+twist
        const radial=add(mul(a,cos(phase)),n,sin(phase))
        return [add(p,radial,.045*sqrt(bracelet)),radial]
      }
      for(let j=0;j<3;j++){
        const path=Array.from({length:449},(_,i)=>strand(TAU*(i/448-.5),j))
        tube(448,12,u=>{
          const i=Math.round(u*448),[p,radial]=path[i]
          const tangent=norm(add(path[min(i+1,448)][0],path[max(0,i-1)][0],-1))
          const binormal=norm(cross(radial,tangent))
          return [p,radial,binormal,.043*sqrt(bracelet)]
        })
      }
    }
    if (chain>.006) {
      for (const sign of [-1,1]) {
        const links=portrait?28:48
        for(let i=0;i<links;i++){
          const t=(i+.45)*PI/links*sign
          const [p,a,n,tangent]=frame(t)
          const step=hypot(...add(spine(t+PI/links*sign),p,-1))
          const angle=(i%2===0?.58:-.86)+.17*sin(i*1.55)
          const side=add(mul(a,cos(angle)),n,sin(angle))
          bezel(p,[tangent,side,cross(tangent,side)],step*.762,.021*chain,.0078*chain,.0078*chain,1,16,8)
        }
      }
    }
    // Pavé shoulders and a hinged post on the hoop.
    for (const sign of [-1,1]) {
      if (hoop>.01) {
        const [tip]=frame(PI*sign)
        bead(tip,.046*hoop)
        if(sign>0 && chain===0)tube(6,10,u=>[add(tip,X,-tip[0]*2*u),Y,Z,.011*hoop])
      }
      const lux=pave*bracelet>.5
      const setting=blend(.018,.042,.025,0)+(lux?.014:0)
      if(setting>.002){
        const count=lux?46:8
        for(let i=0;i<count;i++) {
          const t=sign*(blend(.188,.48,.17,0)+i*(lux?.06:blend(.034,.117,.158,0)))
          const [p,a,n,tangent]=frame(t)
          const q=add(p,n,thickness*blend(1.28,1.16,1.,0))
          const r=setting*(1-.25*i/count)
          const axes=[tangent,a,n]
          bezel(q,axes,r,r,.005,.008,1,10,6)
          cut(add(q,n,.004),axes,r)
        }
      }
    }
    marks.band=ni
    // Basket, diamond halo, and four claws stay attached to the same oval.
    const at=(x,y,z)=>add(add(add(stone,gx,x*jewel),gy,y*jewel),gz,z*jewel)
    const rim=(distance,z,w,d,light=1)=>bezel(at(0,0,z),localGem,
      distance*jewel,(distance+.24)*jewel,w*jewel,d*jewel,light)
    rim(1.08,-.25,.19,.27,.83)
    rim(1.31,-.14,.085,.15)
    rim(1.02,.015,.055,.08)
    rim(1.363,-.025,.038,.054)
    marks.rim=ni
    if (pearl) bead(stone,jewel*1.02,4,14)
    else cut(stone,localGem,jewel,true)
    marks.stone=ni
    for(let i=0;i<26;i++){
      const a=i*TAU/26, x=cos(a),y=sin(a)
      const center=at(1.201*x,1.441*y,.03)
      cut(center,localGem,jewel*.136)
      const b=a+PI/26
      bead(at(1.295*cos(b),1.535*sin(b),.067),jewel*.047,1,4)
    }
    for(let i=0;i<4;i++){
      const a=TAU*(i+.5)/4
      const head=at(.94*cos(a),1.18*sin(a),.129)
      tube(5,12,u=>[add(head,gz,-.26*u*jewel),gx,gy,.068*jewel])
      bead(head,.069*jewel)
    }
    marks.setting=ni
    const bail=hoop+chain
    if(bail>.001){
      const h=(drop-1.48*jewel)*.5
      const middle=add(anchor,Y,-h)
      bezel(middle,[X,Y,Z],.07*bail,max(.02,h+.04*bail),.027*bail)
      bead(add(anchor,Y,-h*2),.046*bail)
    }
    pose=compose(rotZ(blend(-.14,2.63,-.13,.025)),rotY(blend(-.09,-.36,.55,.03)))
    size=blend(3.95,2.54,1.87,2.31)
    centerY=blend(.035,-.072,.06,.16)+.36*chain*bracelet
    if(nv>65535||ni>indices.length)throw Error('Jewelry mesh capacity exceeded')
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices.subarray(0,nv*10))
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices.subarray(0,ni))
  }

  const jewel_gap=.82
  let lastShape=''
  return function render(weights,time,position,tiltX=0,tiltY=0,wear=portrait?1:0,track=null,detailView=null,custom=null) {
    const fit=custom?.fit ?? 1
    const nextRope=custom?.rope ?? 1, nextPave=custom?.pave ?? 0, nextPearl=custom?.pearl ? 1 : 0
    const key=weights.join('/')+':'+wear+':'+fit+':'+nextRope+':'+nextPave+':'+nextPearl+(wear && track?JSON.stringify(track):'')
    if(lastShape!==key) {
      rope=nextRope
      pave=nextPave
      pearl=nextPearl
      build(weights,weights[1]*PI*1.9,wear,track,fit)
      lastShape=key
    }
    const ratio=canvas.width/canvas.height
    const sway=tiltX+.095*sin(time*.94)+.044*cos(time*.61)
    const rock=tiltY+.055*sin(time*1.2)
    let view=portrait?compose(rotY(.10*sin(time)),rotX(.06*cos(time))):
      wear?compose(rotY((sway+.03)*(1-wear)),compose(rotX(rock*(1-wear)),rotZ(.025*(1-wear)))):compose(rotY(sway),compose(rotX(rock),pose))
    if (detailView) {
      // Face the flat plane of the band toward the viewer, with the setting above it.
      const upright = detailView.upright
      const roll = mix(2.63,PI,upright)
      const lean = mix(0,.94-PI/2,upright)
      const squareUp = compose(rotX(lean),compose(rotZ(roll),rotY(-.36*(1-upright))))
      view = compose(rotY(detailView.azimuth ?? 0),compose(rotX(detailView.turn*TAU),squareUp))
      // 분해할 때는 위에서 내려다보듯 기울여 원석·헤일로의 윗면이 보이게 한다.
      if (detailView.explode) view = compose(rotX(detailView.tilt ?? .8*detailView.explode),view)
    }
    const [b,r,h,c]=weights
    // A longer chain needs more room in frame. Hoops and rings keep the frame so their size change stays visible.
    const height=2.7+3.55*b*r+.18*h+.46*c*b-.56*h*r+max(0,fit-1)*2.6*c
    const scale=(portrait && track?2*track.unit/202.5:portrait?140/506.25:min(2*ratio/size,2/height))/(1+.4*(detailView?.explode ?? 0))
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT)
    gl.uniformMatrix3fv(uniforms.pose,false,view.flat())
    gl.uniformMatrix3fv(uniforms.gemPose,false,compose(view,localGem).flat())
    gl.uniform3f(uniforms.eye,0,0,1)
    gl.uniform1f(uniforms.time,time)
    gl.uniform3fv(uniforms.stoneTint,custom?.stone ?? [.045,.21,.90])
    gl.uniform3fv(uniforms.metalDark,custom?.metal?.[0] ?? [.32,.132,.025])
    gl.uniform3fv(uniforms.metalLight,custom?.metal?.[1] ?? [1,.76,.35])
    gl.uniform3fv(uniforms.metalEdge,custom?.metal?.[2] ?? [.99,.87,.61])
    gl.uniform2f(uniforms.scale,scale/ratio,scale)
    gl.uniform2f(uniforms.offset,0,centerY+.11+.022*sin(time*1.35)-.2*(detailView?.explode ?? 0))
    if(portrait && track)gl.uniform2f(uniforms.offset,track.x/180-1,1-2*(track.y-.59*track.unit)/202.5)
    else if(portrait)gl.uniform2f(uniforms.offset,438/450-1,1-2*339/506.25)
    const apart=detailView?.explode ?? 0
    if (apart>0.001) {
      // 분해: 밴드는 그대로, 받침·헤일로는 한 칸, 원석은 두 칸 위로(원석 면의 수직 방향).
      // 화면의 위쪽(세계 Y)을 모델 좌표로 되돌린 방향. 어떤 각도에서 봐도 부품이 화면 위로 벌어진다.
      const up=[view[0][1],view[1][1],view[2][1]]
      const step=jewel_gap
      const draw=(from,to,k)=>{
        // 떠 있는 느낌: 부품마다 위상이 다르게 아주 조금 오르내린다.
        const h=(k+(k?.045*sin(time*1.25+k*2.1):0))*step*apart
        gl.uniform3f(uniforms.lift,up[0]*h,up[1]*h,up[2]*h)
        gl.drawElements(gl.TRIANGLES,to-from,gl.UNSIGNED_SHORT,from*2)
      }
      draw(0,marks.band,0)
      draw(marks.setting,ni,0)
      draw(marks.band,marks.rim,1)
      draw(marks.stone,marks.setting,1)
      draw(marks.rim,marks.stone,2)
      gl.uniform3f(uniforms.lift,0,0,0)
    } else {
      gl.uniform3f(uniforms.lift,0,0,0)
      gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_SHORT,0)
    }
  }
}
