/* Scène 3D de Studio ASH. Les lettres A S H sont de vrais volumes qui brûlent et partent en cendres ;
   elles nous suivent pendant le voyage (lieu.js : orbite, nuages, ville, studio) et reforment ASH en bas de page.
   creerMonde(canvas) renvoie {image(etat), haut()} ou lève une erreur si la 3D n'est pas disponible. */
function creerMonde(cv){
  const borne=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),doux=x=>x*x*(3-2*x);
  const cles=(p,k)=>{if(p<=k[0][0])return k[0][1];
    for(let i=1;i<k.length;i++)if(p<=k[i][0]){const[a,u]=k[i-1],[b,v]=k[i];return u+(v-u)*doux((p-a)/(b-a))}
    return k[k.length-1][1]};
  const T=THREE,petit=Math.min(innerWidth,innerHeight)<600||matchMedia("(pointer:coarse)").matches;
  const N=petit?22000:42000;
  const rendu=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:"high-performance"});
  if(!rendu.capabilities.isWebGL2)throw Error("WebGL2 absent");
  rendu.autoClear=false;rendu.toneMapping=T.NoToneMapping;rendu.outputColorSpace=T.LinearSRGBColorSpace;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.05,80);

  /* ---- lettres (contours de la police Michroma, licence OFL) ---- */
  const GLYPHES=[
    [2176,"M64 0 960 1536H1216L2112 0H1888L1696 352H480L288 0ZM576 512H1600L1088 1408Z"],
    [2142,"M1827 444Q1827 533 1813 584Q1799 635 1750 659.5Q1701 684 1598 691.5Q1495 699 1316 702L760 710Q554 713 429 735Q304 757 240 804.5Q176 852 154.5 932Q133 1012 133 1132Q133 1263 162.5 1348Q192 1433 269.5 1481Q347 1529 489 1548.5Q631 1568 856 1568H1284Q1488 1568 1624 1555Q1760 1542 1840 1495Q1920 1448 1954.5 1349Q1989 1250 1989 1077H1797Q1797 1211 1771.5 1279.5Q1746 1348 1687.5 1373Q1629 1398 1530 1400Q1431 1402 1284 1402H866Q687 1402 579.5 1395Q472 1388 417 1363Q362 1338 343.5 1283Q325 1228 325 1132Q325 1051 338 1002Q351 953 396.5 927.5Q442 902 537 892.5Q632 883 796 881L1392 873Q1602 870 1727.5 848.5Q1853 827 1915.5 779Q1978 731 1998.5 649.5Q2019 568 2019 444Q2019 309 1993.5 217.5Q1968 126 1895 71Q1822 16 1684 -8Q1546 -32 1321 -32H853Q648 -32 509 -14Q370 4 287.5 58.5Q205 113 169 221Q133 329 133 509H325Q325 368 348 291Q371 214 428.5 180.5Q486 147 589.5 140.5Q693 134 853 134H1311Q1490 134 1594 145.5Q1698 157 1748 189.5Q1798 222 1812.5 283Q1827 344 1827 444Z"],
    [2184,"M196 0V1536H388V864H1796V1536H1988V0H1796V704H388V0Z"]];
  const U=8.6/6502,SERRE=.78,LARGE=8.6*SERRE;      // SERRE : lettres resserrées, sinon la police est trop étirée en largeur
  function contour(d,dx){
    const s=new T.ShapePath(),j=d.match(/[MLHVQZ]|-?[\d.]+/g);let i=0,c="",x=0,y=0;
    const n=()=>+j[i++],X=v=>(v+dx-3251)*U*SERRE,Y=v=>(v-768)*U;
    while(i<j.length){if(/[A-Z]/.test(j[i]))c=j[i++];
      if(c==="Z")continue;
      if(c==="M"){x=n();y=n();s.moveTo(X(x),Y(y));c="L"}
      else if(c==="L"){x=n();y=n();s.lineTo(X(x),Y(y))}
      else if(c==="H"){x=n();s.lineTo(X(x),Y(y))}
      else if(c==="V"){y=n();s.lineTo(X(x),Y(y))}
      else if(c==="Q"){const a=n(),b=n();x=n();y=n();s.quadraticCurveTo(X(a),Y(b),X(x),Y(y))}}
    return s.toShapes(false);
  }
  let avance=0;
  const volumes=GLYPHES.map(([w,d])=>{const g=new T.ExtrudeGeometry(contour(d,avance),{depth:.34,bevelEnabled:true,bevelThickness:.07,bevelSize:.055,bevelSegments:5,curveSegments:14});avance+=w;g.translate(0,0,-.17);return g});

  // reflets : un petit studio photo avec des néons
  const boite=new T.Scene();boite.background=new T.Color(0x020706);
  const neon=(c,i,x,y,z,l,h)=>{const m=new T.Mesh(new T.PlaneGeometry(l,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);boite.add(m)};
  neon(0xffffff,9,0,7,3,9,.7);neon(0x10ca95,14,-8,1,2,1.6,8);neon(0x10ca95,10,8,-2,1,1,7);neon(0xffffff,5,5,3,7,.5,6);neon(0x5fe0bd,4,-3,-6,5,8,.6);neon(0xffffff,3,-5,2,8,.3,7);neon(0xb8ffeb,.85,-1.5,2.2,9,9,1.6);neon(0x11d69e,1.5,2,-1.6,9,10,1.8);neon(0xffffff,3.5,3.4,.6,9,.7,7);
  const pm=new T.PMREMGenerator(rendu);scene.environment=pm.fromScene(boite,.015).texture;
  // les mêmes reflets en violet, pour le studio
  boite.traverse(o=>{if(o.isMesh){const c=o.material.color;if(c.g>c.r*1.05)c.setRGB(c.g*.24,c.g*.17,c.g*.42)}});
  const envStudio=pm.fromScene(boite,.015).texture;pm.dispose();

  const BRUIT=`
  float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float bruit(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const brule={value:1},temps={value:0},souris={value:new T.Vector3(99,99,0)};
  const matiere=new T.MeshStandardMaterial({color:0xc9dcd7,metalness:1,roughness:.24,envMapIntensity:1.5,side:T.DoubleSide});
  matiere.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uB:brule,uT:temps,uS:souris});
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>","#include <begin_vertex>\nvL=position;");
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vL;uniform float uB,uT;uniform vec3 uS;"+BRUIT)
      .replace("#include <map_fragment>",`#include <map_fragment>
        float nB=bruit(vL*2.6)*.55+bruit(vL*7.)*.3+bruit(vL*19.)*.15;
        float seuil=uB*1.75-.22-(vL.x/8.6+.5)*.6;
        float bord=nB-seuil;if(bord<0.)discard;
        diffuseColor.rgb*=smoothstep(0.,.22,bord)*.9+.1;`)
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        float veine=1.-smoothstep(0.,.03,abs(bruit(vL*1.9+vec3(0.,0.,uT*.015))-.5));
        float pres=exp(-dot(vL.xy-uS.xy,vL.xy-uS.xy)*.9);
        float souffle=.5+.5*sin(uT*.5+vL.x*.6);
        totalEmissiveRadiance+=vec3(0.036,1.4884,0.9684)*veine*(.1+souffle*.12+pres*.35);
        totalEmissiveRadiance+=mix(vec3(0.04,2.836,1.836),vec3(1.2,4.44,3.24),smoothstep(.05,0.,bord))*smoothstep(.1,0.,bord)*step(.001,uB);`);
  };
  const lettres=new T.Group();volumes.forEach(g=>lettres.add(new T.Mesh(g,matiere)));scene.add(lettres);
  const phare=new T.PointLight(0x13ebae,8,16);phare.position.set(0,0,3);scene.add(phare);

  /* ---- cendres : une position par forme, pour chaque grain ---- */
  let graine=7;const al=()=>{graine=(graine*16807)%2147483647;return graine/2147483647};
  const TAU=Math.PI*2,LIBRE=Math.floor(N*.86);
  const forme=f=>{const a=new Float32Array(N*4);
    for(let i=0;i<N;i++){const q=i<LIBRE?f(i,i/LIBRE):[(al()-.5)*16,(al()-.5)*9,(al()-.5)*12,.5];a[i*4]=q[0];a[i*4+1]=q[1];a[i*4+2]=q[2];a[i*4+3]=q[3]??1}
    return new T.BufferAttribute(a,4)};
  const surLettres=(()=>{                   // tirage régulier sur la surface des volumes
    const tri=[],cum=[];let S=0;const a=new T.Vector3,b=new T.Vector3,c=new T.Vector3;
    volumes.forEach(g=>{const p=(g.index?g.toNonIndexed():g).attributes.position;for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
      S+=b.clone().sub(a).cross(c.clone().sub(a)).length();tri.push([a.toArray(),b.toArray(),c.toArray()]);cum.push(S)}});
    return ()=>{const v=al()*S;let l=0,h=cum.length-1;while(l<h){const m=l+h>>1;cum[m]<v?l=m+1:h=m}
      let u=al(),w=al();if(u+w>1){u=1-u;w=1-w}const[A,B,C]=tri[l];return[0,1,2].map(k=>A[k]+(B[k]-A[k])*u+(C[k]-A[k])*w)}})();
  const air=forme(()=>[(al()-.5)*17,(al()-.5)*10,(al()-.5)*9,.7]),nomme=forme(()=>[...surLettres(),1]);
  const FORMES=[nomme,forme(()=>[al()*TAU,1.7+al()*al()*4.5,al(),1]),air,air,air,air,nomme],SORTE=[0,1,5,5,5,5,6];

  const geo=new T.BufferGeometry(),hasard=new Float32Array(N*4);
  for(let i=0;i<N*4;i++)hasard[i]=al();
  for(let i=0;i<N;i++)hasard[i*4+3]=i<LIBRE?0:1;
  geo.setAttribute("position",new T.BufferAttribute(new Float32Array(N*3),3));
  geo.setAttribute("aA",FORMES[0]);geo.setAttribute("aB",FORMES[1]);geo.setAttribute("aR",new T.BufferAttribute(hasard,4));
  const u={uT:temps,uS:souris,uM:{value:0},uIA:{value:0},uIB:{value:1},uCz:{value:10},uSA:{value:1},uSB:{value:1},uOA:{value:0},uOB:{value:0},uRot:{value:new T.Vector2()},uPx:{value:1},uLum:{value:1},uChoc:{value:new T.Vector3(0,0,-9)},uSurface:{value:1},uRu:{value:0}};
  const cendres=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`attribute vec4 aA,aB,aR;uniform float uT,uM,uIA,uIB,uCz,uSA,uSB,uOA,uOB,uPx,uLum,uSurface,uRu;uniform vec2 uRot;uniform vec3 uS,uChoc;varying vec3 vC;varying float vF;
    ${BRUIT}
    mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
    vec3 pose(vec4 q,float id,float s,float o,out float lum){
      vec3 p=q.xyz;lum=q.w;
      if(aR.w>.5&&id!=1.){                                   // grains libres dans l'air
        p.y=mod(p.y+uT*(.12+aR.x*.25)+4.5,9.)-4.5;p.x+=sin(uT*.3+aR.y*20.)*.4;return p;}
      if(id==0.||id==6.){p.yz=R(uRot.x)*p.yz;p.xz=R(uRot.y)*p.xz;}
      else if(id==1.){                                       // tunnel de fumée
        if(aR.w>.5)p=vec3(aR.x*6.283,2.+aR.y*4.,aR.z);
        float z=fract(p.z-uT*.045),a=p.x+uT*.12+z*5.,r=p.y*(1.+.28*sin(z*26.-uT*2.2)*sin(p.x*3.));
        lum=.42;return vec3(cos(a)*r,sin(a)*r,uCz+1.-z*30.);}
      else if(id==5.){p.y=mod(p.y+uT*(.05+aR.x*.12)+5.,10.)-5.;p.x+=sin(uT*.2+aR.y*12.)*.5;return p;}
      return p*s+vec3(0.,o,0.);}
    void main(){
      float lA,lB;vec3 A=pose(aA,uIA,uSA,uOA,lA),B=pose(aB,uIB,uSB,uOB,lB);
      float ord=uIA==0.?clamp(aA.x/8.6+.5,0.,1.)*.75+aR.x*.25:aR.x;
      float m=clamp(uM*1.7-ord*.7,0.,1.),e=m*m*(3.-2.*m),vol=sin(3.14159*m);
      vec3 p=mix(A,B,e);
      vec3 g=p*.55+vec3(0.,0.,uT*.12);                        // la fumée enroule les grains en vol
      p+=(vec3(bruit(g),bruit(g+17.3),bruit(g+41.7))-.5)*vol*(3.2+aR.y*2.6)+vec3(0.,vol*.9*aR.z,vol*1.6*(aR.y-.2));
      vec2 d=p.xy-uS.xy;float w=exp(-dot(d,d)*1.5);p.xy+=normalize(d+.001)*w*.55;p.z+=w*.7*(aR.z-.2);
      float tc=uT-uChoc.z,dc=length(p.xy-uChoc.xy),an=exp(-pow((dc-tc*6.)*1.3,2.))*exp(-tc*1.3);
      p.z+=an*1.8;p.xy+=normalize(p.xy-uChoc.xy+.001)*an*.6;
      vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      float gros=step(.985,aR.y);
      gl_PointSize=clamp(uPx*(.019+aR.z*.026+gros*.05+vol*.012)/max(.05,-mv.z),1.,46.);
      float lum=mix(lA,lB,e);
      vec3 cendre=mix(vec3(.62,.62,.78),vec3(0.108,0.6572,0.4572),step(.62,aR.x));
      vec3 braise=mix(vec3(0.08,1.528,1.008),vec3(0.64,2.144,1.584),aR.y);
      vC=mix(cendre,braise,clamp(vol*.75+w*.9+an,0.,1.))*lum*uLum*(1.-.72*vol);
      float pose0=(uIA==0.?1.-e:0.)+(uIB==6.?e:0.);           // collés aux lettres : presque éteints
      if(aR.w<.5)vC*=mix(1.,uSurface,pose0*pose0);
      vC=mix(vC,dot(vC,vec3(.5))*mix(vec3(1.,.8,.66),vec3(3.4,1.,.2),step(.8,aR.x))*step(aR.y,.45+.55*step(.8,aR.x))*.55,uRu);     // cendres et braises
      vC*=.75+.5*sin(uT*(1.+aR.y*4.)+aR.x*60.);
      vF=smoothstep(.15,1.4,-mv.z)*smoothstep(34.,12.,-mv.z);
    }`,
    fragmentShader:`varying vec3 vC;varying float vF;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.08,d)*vF;gl_FragColor=vec4(max(vC,0.)*a*.8,1.);}`}));
  cendres.frustumCulled=false;scene.add(cendres);

  const lieu=creerLieu({T,volumes,env:envStudio,petit,BRUIT,temps});

  /* ---- image finale : fumée, halo lumineux, grain ---- */
  const plan=new T.Mesh(new T.PlaneGeometry(2,2)),scP=new T.Scene().add(plan),camP=new T.Camera();
  const cible=(s=0)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:s,depthBuffer:s>0||false});
  const rS=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:2}),r1=cible(),r2=cible(),r3=cible(),r4=cible(),rF=cible();
  const VS="varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const passe=(uniforms,f)=>new T.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader:"varying vec2 v;"+f,depthTest:false,depthWrite:false});
  const clair=passe({t:{value:null}},`uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.45,1.3,l),1.);}`);
  const flou=passe({t:{value:null},d:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.196;
    c+=(texture2D(t,v+d*1.41).rgb+texture2D(t,v-d*1.41).rgb)*.297;c+=(texture2D(t,v+d*3.29).rgb+texture2D(t,v-d*3.29).rgb)*.0945;c+=(texture2D(t,v+d*5.2).rgb+texture2D(t,v-d*5.2).rgb)*.0105;gl_FragColor=vec4(c,1.);}`);
  const fumee=passe({uT:temps,uS:{value:new T.Vector2()},uA:{value:1},uD:{value:0}},`uniform float uT,uA,uD;uniform vec2 uS;${BRUIT}
    float f(vec3 p){return bruit(p)*.53+bruit(p*2.1)*.27+bruit(p*4.3)*.14+bruit(p*8.7)*.06;}
    void main(){vec2 p=(v-.5)*vec2(uA,1.)*2.6;p.y-=uD;vec2 q=p-uS*vec2(uA,1.)*1.3;p+=q*exp(-dot(q,q)*2.5)*.35;
    vec3 a=vec3(p*vec2(1.25,.8)-vec2(0.,uT*.035),uT*.02);float w=f(a+3.);float n=f(a+vec3(w*2.4,w*1.6,0.));
    float s=smoothstep(.42,.86,n)*.9+pow(max(0.,1.-abs(n-.5)*9.),2.)*.13;gl_FragColor=vec4(vec3(s),1.);}`);
  const finale=passe({t:{value:null},h1:{value:null},h2:{value:null},f:{value:null},fond:{value:new T.Color()},uT:temps,uV:{value:0},uH:{value:1},uF:{value:1},uN:{value:1},uG:{value:0},uRu:{value:0},uFl:{value:0}},`uniform float uG,uRu,uFl;uniform sampler2D t,h1,h2,f;uniform vec3 fond;uniform float uT,uV,uH,uF;
    void main(){vec2 c=v-.5;float r=dot(c,c);vec2 k=c*(.0025+uV*.012)*r*4.;
      vec4 m=texture2D(t,v);vec3 s=vec3(texture2D(t,v+k).r,m.g,texture2D(t,v-k).b);
      s=mix(s,vec3(dot(s,vec3(.3,.45,.25)))*vec3(.95,.96,1.12),uG*.85);vec3 h=texture2D(h1,v).rgb*.75+texture2D(h2,v).rgb*1.15;
      float fu=texture2D(f,v).r*uF*(1.-m.a);
      vec3 l=s+h*uH;l=1.-exp(-l*1.15);l=pow(l,vec3(1./2.05));
      vec3 b=fond*(1.-m.a)+mix(mix(vec3(0.056,0.42,0.288),vec3(.42,.2,.08),uRu),mix(vec3(.13,.04,.30),vec3(.30,.08,.13),smoothstep(-.4,.4,c.x+c.y))*fu,uG)*fu*(1.-r*.8);
      vec3 o=b+l*(1.-b*.75);o*=1.-r*.55*(1.-step(.16,fond.b)*.7);
      o+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
      o=mix(o,vec3(1.,.96,.88),uFl);gl_FragColor=vec4(o,1.);}`);
  const assombrir=new T.ShaderMaterial({uniforms:{uN:finale.uniforms.uN},vertexShader:VS,fragmentShader:"uniform float uN;void main(){gl_FragColor=vec4(0.,0.,0.,uN);}",depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcAlphaFactor});
  const passer=(m,r)=>{plan.material=m;rendu.setRenderTarget(r);rendu.render(scP,camP)};

  let L=0,H=0,ratio=Math.min(petit?1.5:1.35,devicePixelRatio||1),lent=0,images=0,avantR=null,cale=false;
  const tailler=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;if(w===L&&h===H)return true;
    L=w;H=h;rendu.setPixelRatio(ratio);rendu.setSize(w,h,false);
    const W=Math.round(w*ratio),Y=Math.round(h*ratio),q=(r,d)=>r.setSize(Math.max(2,W/d|0),Math.max(2,Y/d|0));
    q(rS,1);q(r1,4);q(r2,4);q(r3,10);q(r4,10);q(rF,7);
    cam.aspect=w/h;cam.updateProjectionMatrix();lieu.tailler(w/h,ratio);u.uPx.value=Y/2/Math.tan(cam.fov*Math.PI/360);return true};
  const NUIT=new T.Color(6/255,13/255,12/255),GALAXIE=new T.Color(4/255,5/255,11/255),BRULE=new T.Color(.31,.165,.09);
  const vise=new T.Vector2(),main=new T.Vector2();let present=0,paire=0,debut=null,choc=null;
  const VH=2*10*Math.tan(Math.PI/9);         // hauteur visible à 10 unités
  const tailleLettres=()=>Math.min(1.1,VH*cam.aspect*.84/LARGE);
  addEventListener("pointermove",ev=>{vise.set(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2);present=ev.pointerType==="touch"?0:1},{passive:true});
  addEventListener("pointerdown",ev=>choc=[ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2],{passive:true});
  addEventListener("touchmove",()=>present=0,{passive:true});
  /* ---- la bombe : « nuke » détruit la ville, « renaissance » la reconstruit ; « nuke-fin » prévient la page quand c'est fini ---- */
  let nk=null,ruine=false;const CHUTE=2.6,FIN=13.8;
  addEventListener("nuke",()=>nk={d:null,bombe:true});addEventListener("renaissance",()=>nk={d:null,bombe:false});
  const etatBombe=t=>{
    const r={chute:-1,s:ruine?60:-1,onde:ruine?340:0,bord:[0,0,0],voile:ruine?.6:1,poussiere:0,cam:0,secousse:0,neon:ruine?1.5:1,ciel:ruine?1:0,flash:0};
    if(!nk)return r;
    if(nk.d===null)nk.d=t;const s=t-nk.d;
    if(nk.bombe){const d=s-CHUTE;
      r.cam=doux(borne(s/1.7))*(1-doux(borne((s-10.4)/3.2)));
      if(d<0){r.chute=s/CHUTE;r.s=-1;r.onde=0}
      else{r.s=d;r.onde=Math.min(340,Math.max(0,d-.25)*88);const k=1-borne((r.onde-200)/140);r.bord=[3.4*k,1.7*k,.6*k];
        r.flash=d<.14?1:Math.exp(-(d-.14)*1.7);r.ciel=doux(borne(d/1.6));r.voile=1-.4*borne((d-7)/4);
        r.poussiere=borne(d/.6)*(1-doux(borne((d-4.5)/4)));r.secousse=1.1*Math.exp(-Math.abs(d-1.9)*1.1)+.5*Math.exp(-d*1.4);
        const h=d-2;r.neon=h<0?1:h<2.6?(Math.sin(t*71)*Math.sin(t*23)>.72-h*.12?.9:.04):1.5+1.3*Math.exp(-(h-2.6)*1.2)}
      if(s>FIN){ruine=true;nk=null;dispatchEvent(new Event("nuke-fin"))}
    }else{const q=doux(borne(s/3.2));r.onde=340*(1-q);r.s=60;r.voile=.6*(1-borne(s/1.4));r.ciel=1-q;r.neon=1.5-.5*q;const k=1-q;r.bord=[.1*k,2.6*k,1.8*k];
      if(s>3.4){ruine=false;nk=null;dispatchEvent(new Event("nuke-fin"))}}
    return r};

  /* e : t (s), dt (ms), p (0-1 dans l'ouverture), apres (0-1 vers la réservation), fin (0-1 en bas de page), v (vitesse) */
  function image(e){
    if(!tailler())return;
    if(debut===null)debut=e.t;
    const t=e.t;temps.value=t;
    if(++images>20){lent=lent*.95+e.dt*.05;if(images%60===0&&!cale){
      // image trop lente : on baisse la finesse. Si ça ne change rien (mode économie d'énergie, écran bridé à 30), on la rend et on n'y touche plus
      if(avantR&&lent>avantR[1]*.93){ratio=avantR[0];avantR=null;cale=true;L=0}
      else if(lent>21&&ratio>.8){avantR=[ratio,lent];ratio=Math.max(.8,ratio*.8);L=0}else avantR=null}}
    main.lerp(vise,1-Math.exp(-e.dt/130));
    const p=e.p,naissance=borne((t-debut)/2.6);
    // quelle forme, et où en est-on entre deux formes ?
    let f=cles(p,[[.018,0],[.1,1],[.32,1],[.42,2]]);
    if(e.apres>0||e.fin>0)f=5+e.fin;
    let a=Math.min(5,Math.floor(f)),b=a+1,m=f-a,feu=f<1?borne(m*1.55):f>5?1-doux(borne((m-.62)/.36)):1;
    if(naissance<1&&f<.02){a=5;b=6;m=doux(naissance)*.999;feu=1-doux(borne((naissance-.5)/.5))}
    if(paire!==a){paire=a;geo.setAttribute("aA",FORMES[a]);geo.setAttribute("aB",FORMES[b])}
    u.uM.value=m;u.uIA.value=SORTE[a];u.uIB.value=SORTE[b];brule.value=feu;
    const sl=tailleLettres();
    const taille=i=>i===0||i===6?sl:1,posY=i=>i===0?.62:i===6?.45:0;
    u.uSA.value=taille(a);u.uSB.value=taille(b);u.uOA.value=posY(a);u.uOB.value=posY(b);
    const bas=f>5,ly=bas||b===6&&e.fin>0?.45:.62;
    const rx=-main.y*.05+Math.sin(t*.3)*.01,ry=main.x*.1+Math.sin(t*.22)*.03;
    u.uRot.value.set(-rx,-ry);
    lettres.visible=feu<1;lettres.rotation.set(rx,ry,0,"YXZ");lettres.scale.setScalar(sl);lettres.position.y=ly;
    u.uSurface.value=feu<=0?.05:.05+.95*borne(feu*2.2);
    // caméra : elle plonge à travers les lettres, puis recule
    const cz=e.fin>0||e.apres>0?10:cles(p,[[.01,10],[.09,1.2],[.14,1.2],[.36,10]]);
    u.uCz.value=cz;const lib=borne((cz-1)/9);
    cam.position.set(main.x*.3*lib,main.y*.2*lib,cz+(naissance<1?(1-doux(naissance))*.6:0));
    cam.lookAt(0,0,cz-10);cam.rotation.z=cles(p,[[.05,0],[.2,.35],[.36,0]]);
    const vh=VH*cz/10;
    souris.value.set(present?main.x*vh*cam.aspect/2:99,present?main.y*vh/2:99,0);
    phare.position.set(main.x*5,main.y*3+ly+1.4,3.4);
    if(choc){u.uChoc.value.set(choc[0]*vh*cam.aspect/2,choc[1]*vh/2,t);choc=null}
    u.uLum.value=e.fin>0?.14+.86*e.fin:e.apres>0?.15*borne(e.apres*3):cles(p,[[.015,.3],[.08,1],[.32,1],[.42,.32],[.48,.32],[.54,0]]);cendres.visible=u.uLum.value>0;      // pas de poussière dans le studio
    
    const bl=e.apres>0||e.fin>0?0:cles(p,[[.09,0],[.17,1],[.335,1],[.4,0]]);u.uLum.value*=1-bl*.5;finale.uniforms.uG.value=bl;
    finale.uniforms.fond.value.copy(NUIT).lerp(GALAXIE,bl);
    const bombe=etatBombe(t),ci=e.fin>0?0:bombe.ciel*borne((p-.365)/.035)*(1-borne(e.apres*2));
    finale.uniforms.fond.value.lerp(BRULE,ci);finale.uniforms.uRu.value=u.uRu.value=ci;finale.uniforms.uFl.value=bombe.flash;
    finale.uniforms.uV.value=borne(e.v);finale.uniforms.uH.value=1-bl*.88;
    finale.uniforms.uF.value=(1-bl*.45)*(e.fin>0?.35+.35*e.fin:e.apres>0?.35:cles(p,[[.01,.4],[.1,.7],[.36,.7],[.5,.25]]));
    fumee.uniforms.uA.value=cam.aspect;fumee.uniforms.uS.value.copy(main);fumee.uniforms.uD.value=p*3+e.apres-e.fin;
    // rendu
    const noirci=e.fin>0?0:e.apres;          // le studio s'éteint quand la réservation arrive
    finale.uniforms.uN.value=noirci<1?1-doux(borne(noirci*1.25)):0;
    rendu.setRenderTarget(rS);rendu.setClearColor(0,0);rendu.clear();
    if(e.fin>0||noirci<.8){lieu.maj({t,p,nk:bombe,fin:e.fin,arrivee:doux(borne((t-debut)/3.4)),sx:main.x,sy:main.y,fond:finale.uniforms.fond.value});
      rendu.render(lieu.scene,lieu.cam);
      if(finale.uniforms.uN.value<1&&e.fin<=0)passer(assombrir,rS);rendu.clearDepth()}
    rendu.render(scene,cam);
    passer(fumee,rF);
    clair.uniforms.t.value=rS.texture;passer(clair,r1);
    const fl=(de,vers,x,y)=>{flou.uniforms.t.value=de.texture;flou.uniforms.d.value.set(x/de.width,y/de.height);passer(flou,vers)};
    fl(r1,r2,1,0);fl(r2,r1,0,1);fl(r1,r3,1,0);fl(r3,r4,0,1.6);fl(r4,r3,1.8,0);fl(r3,r4,0,1.8);fl(r4,r3,2.6,0);
    const q=finale.uniforms;q.t.value=rS.texture;q.h1.value=r1.texture;q.h2.value=r3.texture;q.f.value=rF.texture;
    passer(finale,null);
  }
  // hauteur, en part d'écran, du haut des lettres à l'ouverture
  const haut=()=>{tailler();return .5-(.62+tailleLettres()*1.08)/VH};
  if(!tailler())throw Error("canvas vide");
  rendu.compile(scene,cam);rendu.compile(lieu.scene,lieu.cam);
  return{image,haut};
}
