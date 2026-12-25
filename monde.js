/* Scène 3D de Studio ASH. Les mots STUDIO et ASH sont faits de cendres ;
   elles nous suivent pendant le voyage (lieu.js : orbite, nuages, ville, studio) et reforment STUDIO ASH en bas de page, comme au début.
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

  const LARGE=8.6*.78;      // largeur du titre

  // reflets : un petit studio photo avec des néons
  const boite=new T.Scene();boite.background=new T.Color(0x010606);
  const neon=(c,i,x,y,z,l,h)=>{const m=new T.Mesh(new T.PlaneGeometry(l,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);boite.add(m)};
  neon(0xffffff,9,0,7,3,9,.7);neon(0x00ba9e,14,-8,1,2,1.6,8);neon(0x00ba9e,10,8,-2,1,1,7);neon(0xffffff,5,5,3,7,.5,6);neon(0x36ceb9,4,-3,-6,5,8,.6);neon(0xffffff,3,-5,2,8,.3,7);neon(0xb8fff4,.85,-1.5,2.2,9,9,1.6);neon(0x00c5a7,1.5,2,-1.6,9,10,1.8);neon(0xffffff,3.5,3.4,.6,9,.7,7);
  const pm=new T.PMREMGenerator(rendu);
  // les mêmes reflets, couleur réverbère, pour le studio
  boite.traverse(o=>{if(o.isMesh){const c=o.material.color;if(c.g>c.r*1.05)villeDeJour?c.setRGB(c.g*.42,c.g*.43,c.g*.43):c.setRGB(c.g*.33,c.g*.27,c.g*.2)}});
  const envStudio=pm.fromScene(boite,.015).texture;pm.dispose();

  const BRUIT=`
  float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float bruit(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const temps={value:0},souris={value:new T.Vector3(99,99,0)};
  /* ---- cendres : une position par forme, pour chaque grain ---- */
  let graine=7;const al=()=>{graine=(graine*16807)%2147483647;return graine/2147483647};
  const TAU=Math.PI*2,LIBRE=Math.floor(N*.86);
  const forme=f=>{const a=new Float32Array(N*4);
    for(let i=0;i<N;i++){const q=i<LIBRE?f(i,i/LIBRE):[(al()-.5)*16,(al()-.5)*9,(al()-.5)*12,.5];a[i*4]=q[0];a[i*4+1]=q[1];a[i*4+2]=q[2];a[i*4+3]=q[3]??1}
    return new T.BufferAttribute(a,4)};
  const air=forme(()=>[(al()-.5)*17,(al()-.5)*10,(al()-.5)*9,.7]),nommeR=forme(()=>[(al()-.5)*6,(al()-.5)*1.6,0,1]);      // nommeR : le ASH de l'ouverture, recalé dès que la police est là
  const FORMES=[nommeR,forme(()=>[al()*TAU,1.7+al()*al()*4.5,al(),1]),air,air,air,air,nommeR],SORTE=[0,1,5,5,5,5,6];

  const geo=new T.BufferGeometry(),hasard=new Float32Array(N*4);
  for(let i=0;i<N*4;i++)hasard[i]=al();
  for(let i=0;i<N;i++)hasard[i*4+3]=i<LIBRE?0:1;
  geo.setAttribute("position",new T.BufferAttribute(new Float32Array(N*3),3));
  geo.setAttribute("aA",FORMES[0]);geo.setAttribute("aB",FORMES[1]);geo.setAttribute("aR",new T.BufferAttribute(hasard,4));
  const u={uT:temps,uS:souris,uM:{value:0},uIA:{value:0},uIB:{value:1},uCz:{value:10},uSA:{value:1},uSB:{value:1},uOA:{value:0},uOB:{value:0},uRot:{value:new T.Vector2()},uPx:{value:1},uLum:{value:1},uChoc:{value:new T.Vector3(0,0,-9)},uSurface:{value:1},uRu:{value:0},uGr:{value:1},uVie:{value:0}};
  const matCendre={uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`attribute vec4 aA,aB,aR;uniform float uT,uM,uIA,uIB,uCz,uSA,uSB,uOA,uOB,uPx,uLum,uSurface,uRu,uGr,uVie;uniform vec2 uRot;uniform vec3 uS,uChoc;varying vec3 vC;varying float vF;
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
      float ord=uIA==0.?clamp(aA.x/mix(8.6,1.,uVie)+.5,0.,1.)*.75+aR.x*.25:aR.x;
      float m=clamp(uM*1.7-ord*.7,0.,1.),e=m*m*(3.-2.*m),vol=sin(3.14159*m);
      vec3 p=mix(A,B,e);
      float colle=(uIA==0.?1.-e:0.)+(uIB==6.?e:0.);p.xy+=uVie*colle*min(uIA==0.?uSA:uSB,2.6)*(.0025+.014*step(.88,aR.z))*vec2(sin(uT*(.5+aR.x)+aR.y*40.),cos(uT*(.4+aR.y)+aR.x*40.));
      vec3 g=p*.55+vec3(0.,0.,uT*.12);                        // la fumée enroule les grains en vol
      p+=(vec3(bruit(g),bruit(g+17.3),bruit(g+41.7))-.5)*vol*(3.2+aR.y*2.6)+vec3(0.,vol*.9*aR.z,vol*1.6*(aR.y-.2));
      vec2 d=p.xy-uS.xy;float w=exp(-dot(d,d)*1.5);p.xy+=normalize(d+.001)*w*.55;p.z+=w*.7*(aR.z-.2);
      float tc=uT-uChoc.z,dc=length(p.xy-uChoc.xy),an=exp(-pow((dc-tc*6.)*1.3,2.))*exp(-tc*1.3);
      p.z+=an*1.8;p.xy+=normalize(p.xy-uChoc.xy+.001)*an*.6;
      vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      float gros=step(.985,aR.y);
      gl_PointSize=clamp(uPx*mix(1.,uGr,colle)*(.019+aR.z*.026+gros*.05+vol*.012)/max(.05,-mv.z),1.,46.);
      float lum=mix(lA,lB,e);
      vec3 cendre=mix(vec3(.62,.62,.78),vec3(0,.6046,.4852),step(.62,aR.x));
      cendre=mix(cendre,mix(vec3(.1788,.7912,.6577),vec3(0,.6624,.5244),step(.62,aR.x)),uVie);      // les deux mots, en turquoise
      vec3 braise=mix(vec3(0,1.4058,1.1352),vec3(.2014,1.9725,1.6082),aR.y);
      vC=mix(cendre,braise,clamp(vol*.75+w*.9+an,0.,1.))*lum*uLum*(1.-.72*vol);
      float pose0=(uIA==0.?1.-e:0.)+(uIB==6.?e:0.);           // collés aux lettres : presque éteints
      if(aR.w<.5)vC*=mix(1.,uSurface,pose0*pose0);
      vC=mix(vC,dot(vC,vec3(.5))*mix(vec3(1.,.8,.66),vec3(3.4,1.,.2),step(.8,aR.x))*step(aR.y,.45+.55*step(.8,aR.x))*.55,uRu);     // cendres et braises
      vC*=.75+.5*sin(uT*(1.+aR.y*4.)+aR.x*60.);
      vF=smoothstep(.15,1.4,-mv.z)*smoothstep(34.,12.,-mv.z);
    }`,
    fragmentShader:`varying vec3 vC;varying float vF;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.08,d)*vF;gl_FragColor=vec4(max(vC,0.)*a*.8,1.);}`};
  const cendres=new T.Points(geo,new T.ShaderMaterial(matCendre));
  cendres.frustumCulled=false;scene.add(cendres);

  /* ---- les mots « Studio » et « ASH » de l'ouverture, faits des mêmes cendres : ils se rassemblent à l'arrivée, puis partent ensemble dans la fumée ---- */
  let motNe=null;const mots=[];
  const uniMot=()=>({...u,uM:{value:0},uIA:{value:5},uIB:{value:6},uSA:{value:1},uSB:{value:1},uOA:{value:0},uOB:{value:0},uSurface:{value:1},uLum:{value:0},uGr:{value:.62},uVie:{value:1}});
  const faireMot=(txt,NM,halo)=>{
    const c=document.createElement("canvas"),g=c.getContext("2d",{willReadFrequently:true}),PO="800 expanded 150px Archivo,Arial,sans-serif",ESP=17;
    g.font=PO;const l=[...txt].map(x=>g.measureText(x).width),W=Math.ceil(l.reduce((a,b)=>a+b+ESP,-ESP));c.width=W;c.height=170;g.font=PO;g.fillStyle="#fff";g.textBaseline="alphabetic";
    let x=0;[...txt].forEach((k,i)=>{g.fillText(k,x,140);x+=l[i]+ESP});
    const px=g.getImageData(0,0,W,170).data,plein=[];let y0=140;for(let j=0;j<170;j++)for(let i=0;i<W;i++)if(px[(j*W+i)*4+3]>128){plein.push([i,j]);y0=Math.min(y0,j)}
    if(!plein.length)return null;
    // unité : la largeur du mot vaut 1, le bas des lettres est à 0
    const pris=(n,f)=>{const a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set(f(i),i*4);return new T.BufferAttribute(a,4)},gau=()=>(al()+al()+al()-1.5)*.7;
    const point=()=>{const q=plein[Math.floor(al()*plein.length)],s=al()<.16?halo:.0012;return[(q[0]+al())/W-.5+gau()*s,(140-q[1]-al())/W+gau()*s,gau()*halo*1.2,s>.0012?.6:1.05]},A=pris(NM,point);
    const ge=new T.BufferGeometry();ge.setAttribute("position",new T.BufferAttribute(new Float32Array(NM*3),3));
    const F={mot:A,air:pris(NM,()=>[(al()-.5)*17,(al()-.5)*10,(al()-.5)*9,.7]),fumee:pris(NM,()=>[al()*TAU,1.7+al()*al()*4.5,al(),1])},uM=uniMot();
    ge.setAttribute("aR",pris(NM,()=>[al(),al(),al(),0]));ge.setAttribute("aA",F.air);ge.setAttribute("aB",F.mot);
    const o=new T.Points(ge,new T.ShaderMaterial({...matCendre,uniforms:uM}));o.frustumCulled=false;scene.add(o);
    const m={o,F,u:uM,etat:0,h:(140-y0)/W,point};mots.push(m);return m};
  const LASH=6.5;let mStudio=null,mAsh=null,demi=.85;      // LASH : largeur du mot ASH ; demi : sa demi-hauteur
  (document.fonts?.load?document.fonts.load("800 expanded 150px Archivo","STUDIO ASH"):Promise.resolve()).catch(()=>{}).then(()=>{
    mStudio=faireMot((document.querySelector("#nom .m")?.textContent||"Studio").toUpperCase(),petit?5200:9500,.024);mAsh=faireMot("ASH",petit?17000:40000,.009);
    if(mAsh){demi=mAsh.h*LASH/2;for(let i=0;i<LIBRE;i++){const q=mAsh.point();nommeR.array.set([q[0]*LASH,q[1]*LASH-demi,q[2]*LASH,1],i*4)}nommeR.needsUpdate=true}});
  const majMots=(t,p,sl,ly,autre,fin)=>{      // fin : en bas de page, les mêmes mots se rassemblent au fil du défilement
    if(!mots.length)return;motNe??=t;const bas=fin>0,n=bas?borne(fin*1.08):borne((t-motNe)/2.8),part=bas?0:borne((p-.008)/.085),nait=bas||n<1&&part<=0,e=nait?0:1;
    for(const m of mots){
      m.o.visible=bas||!autre&&p<.17;if(!m.o.visible)continue;const w=m.u,ash=m===mAsh;
      if(m.etat!==e){m.etat=e;m.o.geometry.setAttribute("aA",e?m.F.mot:m.F.air);m.o.geometry.setAttribute("aB",e?m.F.fumee:m.F.mot)}
      const L=ash?LASH*sl:LARGE*sl*(cam.aspect<1?.52:.36),o=ash?ly-demi*sl:ly+sl*(demi+.1)+.16;
      if(nait){w.uIA.value=5;w.uIB.value=6;w.uM.value=doux(n)}else{w.uIA.value=0;w.uIB.value=1;w.uM.value=part}
      w.uSA.value=w.uSB.value=L;w.uOA.value=w.uOB.value=o;w.uGr.value=ash?.8*borne(sl,.55,1):.62*borne(L/2.4,.5,1);
      w.uLum.value=(.25+.75*n)*(bas?borne(fin*4):1-borne((p-.12)/.05))*(ash?1-.55*borne(part*2):1)}};
  const lieu=creerLieu({T,env:envStudio,petit,BRUIT,temps});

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
  const finale=passe({t:{value:null},h1:{value:null},h2:{value:null},f:{value:null},fond:{value:new T.Color()},uT:temps,uV:{value:0},uH:{value:1},uF:{value:1},uN:{value:1},uG:{value:0},uRu:{value:0},uFl:{value:0},uJc:{value:0}},`uniform float uG,uRu,uFl,uJc;uniform sampler2D t,h1,h2,f;uniform vec3 fond;uniform float uT,uV,uH,uF;
    void main(){vec2 c=v-.5;float r=dot(c,c);vec2 k=c*(.0025+uV*.012)*r*4.;
      vec4 m=texture2D(t,v);vec3 s=vec3(texture2D(t,v+k).r,m.g,texture2D(t,v-k).b);
      s=mix(s,vec3(dot(s,vec3(.3,.45,.25)))*vec3(.95,.96,1.12),uG*.85);vec3 h=texture2D(h1,v).rgb*.75+texture2D(h2,v).rgb*1.15;
      float fu=texture2D(f,v).r*uF*(1.-m.a);
      vec3 l=s+h*uH;l=1.-exp(-l*1.15);l=pow(l,vec3(1./2.05));
      vec3 b=fond*(1.-m.a)+mix(mix(mix(vec3(0,.3864,.3107),vec3(.62,.58,.52),uJc),vec3(.42,.2,.08),uRu),mix(vec3(.13,.04,.30),vec3(.30,.08,.13),smoothstep(-.4,.4,c.x+c.y))*fu,uG)*fu*(1.-r*.8);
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
  const NUIT=new T.Color(6/255,13/255,12/255),GALAXIE=new T.Color(4/255,5/255,11/255),AZUR=new T.Color(.46,.71,.86),BRULE=new T.Color(.31,.165,.09);
  const vise=new T.Vector2(),main=new T.Vector2();let present=0,paire=0,debut=null,choc=null;
  const VH=2*10*Math.tan(Math.PI/9);         // hauteur visible à 10 unités
  const tailleLettres=()=>Math.min(1.1,VH*cam.aspect*.84/LARGE);
  addEventListener("pointermove",ev=>{vise.set(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2);present=ev.pointerType==="touch"?0:1},{passive:true});
  addEventListener("pointerdown",ev=>choc=[ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2],{passive:true});
  addEventListener("touchmove",()=>present=0,{passive:true});
  /* ---- la bombe : « nuke » détruit la ville, « renaissance » la reconstruit ; « nuke-fin » prévient la page quand c'est fini ---- */
  let nk=null,ruine=false;const LACHER=4.6,CHUTE=LACHER+5.2,FIN=CHUTE+12.6;window.CHUTE_BOMBE=CHUTE;      // les avions, la bombe (5,2 s de chute), la suite
  addEventListener("nuke",()=>nk={d:null,bombe:true});addEventListener("renaissance",()=>nk={d:null,bombe:false});
  const etatBombe=t=>{
    const r={chute:-1,s:ruine?60:-1,onde:ruine?340:0,bord:[0,0,0],voile:ruine?.6:1,poussiere:0,cam:0,secousse:0,neon:ruine?1.5:1,ciel:ruine?1:0,flash:0,vol:-1,plan:0};
    if(!nk)return r;
    if(nk.d===null)nk.d=t;const s=t-nk.d;if(nk.bombe)r.vol=s;
    if(nk.bombe){const d=s-CHUTE;
      r.cam=doux(borne(s/1.7))*(1-doux(borne((s-CHUTE-9.2)/3.2)));
      r.plan=s<LACHER-.1||s>=LACHER+4.1?0:s<LACHER+1?1:2;      // plan 1 : sous l'avion ; plan 2 : la bombe et toute la ville, d'en haut et de biais ; ensuite, la ville
      if(d<0){r.chute=s<LACHER?-1:(s-LACHER)/(CHUTE-LACHER);r.s=-1;r.onde=0}
      else{r.s=d;r.onde=Math.min(340,Math.max(0,d-.25)*88);const k=1-borne((r.onde-200)/140);r.bord=[3.4*k,1.7*k,.6*k];
        r.flash=Math.max(Math.exp(-d*7),borne((d-.12)/.2)*(d<.75?1:Math.exp(-(d-.75)*1.5)));      // le double éclair d'une vraie bombe atomique
        r.ciel=doux(borne(d/1.6));r.voile=1-.4*borne((d-8.6)/4);
        r.poussiere=borne(d/.6)*(1-doux(borne((d-4.5)/4)));r.secousse=(d<2.4?1.7*Math.exp(-(2.4-d)*5):1.7*Math.exp(-(d-2.4)*1.15))+.35*Math.exp(-d*1.4)+.12*Math.exp(-d*.3);
        const h=d-2.4;r.neon=h<0?1:h<2.6?(Math.sin(t*71)*Math.sin(t*23)>.72-h*.12?.9:.04):1.5+1.3*Math.exp(-(h-2.6)*1.2)}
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
    if(paire!==a){paire=a;geo.setAttribute("aA",FORMES[a]);geo.setAttribute("aB",FORMES[b===6?0:b])}
    u.uM.value=m;u.uIA.value=SORTE[a];u.uIB.value=SORTE[b];
    const sl=tailleLettres();
    const taille=i=>i===0||i===6?sl:1,posY=i=>i===0||i===6?.62:0;
    u.uSA.value=taille(a);u.uSB.value=taille(b);u.uOA.value=posY(a);u.uOB.value=posY(b);
    const ly=.62;
    const rx=-main.y*.05+Math.sin(t*.3)*.01,ry=main.x*.1+Math.sin(t*.22)*.03;
    u.uRot.value.set(-rx,-ry);
    u.uSurface.value=feu<=0?.05:.05+.95*borne(feu*2.2);
    majMots(t,p,sl,ly,e.apres>0,e.fin);
    // caméra : elle plonge à travers les lettres, puis recule
    const cz=e.fin>0||e.apres>0?10:cles(p,[[.01,10],[.09,1.2],[.14,1.2],[.36,10]]);
    u.uCz.value=cz;const lib=borne((cz-1)/9);
    cam.position.set(main.x*.3*lib,main.y*.2*lib,cz+(naissance<1?(1-doux(naissance))*.6:0));
    cam.lookAt(0,0,cz-10);cam.rotation.z=cles(p,[[.05,0],[.2,.35],[.36,0]]);
    const vh=VH*cz/10;
    souris.value.set(present?main.x*vh*cam.aspect/2:99,present?main.y*vh/2:99,0);
    if(choc){u.uChoc.value.set(choc[0]*vh*cam.aspect/2,choc[1]*vh/2,t);choc=null}
    u.uLum.value=e.fin>0?.14+.16*e.fin:e.apres>0?.05*borne(e.apres*3):cles(p,[[.015,.3],[.08,1],[.32,1],[.42,.32],[.48,.32],[.54,0]]);cendres.visible=u.uLum.value>0;      // pas de poussière dans le studio
    
    const bl=e.apres>0||e.fin>0?0:cles(p,[[.09,0],[.17,1],[.335,1],[.4,0]]);u.uLum.value*=1-bl*.5;finale.uniforms.uG.value=bl;
    finale.uniforms.fond.value.copy(NUIT).lerp(GALAXIE,bl);
    const bombe=etatBombe(t),ci=e.fin>0?0:bombe.ciel*borne((p-.365)/.035)*(1-borne(e.apres*2));
    const enVille=e.fin>0||!villeDeJour?0:doux(borne((p-.325)/.055))*(1-borne(e.apres*2)),jour=enVille*(1-ci);      // le ciel bleu, sous les nuages
    finale.uniforms.fond.value.lerp(AZUR,enVille);finale.uniforms.uJc.value=jour;u.uLum.value*=1-.93*enVille;if(u.uLum.value<.03&&enVille)cendres.visible=false;
    finale.uniforms.fond.value.lerp(BRULE,ci);finale.uniforms.uRu.value=u.uRu.value=ci;finale.uniforms.uFl.value=bombe.flash;
    finale.uniforms.uV.value=Math.max(borne(e.v),(e.asp||0)*2.5);finale.uniforms.uH.value=(1-bl*.88)*(1-jour*(.82-.2*borne((p-.55)/.03)));
    finale.uniforms.uF.value=(1-bl*.45)*(e.fin>0?.35+.05*e.fin:e.apres>0?.35-.2*borne(e.apres*2):cles(p,[[.01,.4],[.1,.7],[.36,.7],[.5,.25]]));
    fumee.uniforms.uA.value=cam.aspect;fumee.uniforms.uS.value.copy(main);fumee.uniforms.uD.value=p*3+e.apres-e.fin;
    // rendu
    const noirci=e.fin>0?0:e.apres;          // le studio s'éteint quand la réservation arrive
    finale.uniforms.uN.value=noirci<1?1-doux(borne(noirci*1.25)):0;
    rendu.setRenderTarget(rS);rendu.setClearColor(0,0);rendu.clear();
    if(e.fin>0||noirci<.8){lieu.maj({t,p,jour,asp:e.asp,nk:bombe,fin:e.fin,arrivee:doux(borne((t-debut)/3.4)),sx:main.x,sy:main.y,fond:finale.uniforms.fond.value});
      rendu.render(lieu.scene,lieu.cam);
      if(finale.uniforms.uN.value<1&&e.fin<=0)passer(assombrir,rS);rendu.clearDepth()}
    rendu.render(scene,cam);
    passer(fumee,rF);
    clair.uniforms.t.value=rS.texture;passer(clair,r1);
    const fl=(de,vers,x,y)=>{flou.uniforms.t.value=de.texture;flou.uniforms.d.value.set(x/de.width,y/de.height);passer(flou,vers)};
    fl(r1,r2,1,0);fl(r2,r1,0,1);fl(r1,r3,1,0);fl(r3,r4,0,1.6);fl(r4,r3,1.8,0);fl(r3,r4,0,1.8);fl(r4,r3,2.6,0);
    const q=finale.uniforms;q.t.value=rS.texture;q.h1.value=r1.texture;q.h2.value=r3.texture;q.f.value=rF.texture;
    passer(finale,null);
    return e.fin>0||e.apres>.05||e.asp>0||nk||p<.56?null:lieu.zoneCta(p,L,H);      // où poser le vrai bouton, par-dessus l'écran du haut
  }
  // hauteur, en part d'écran, du haut des lettres à l'ouverture
  const haut=()=>{tailler();return .5-(.62+tailleLettres()*(demi+.1))/VH};
  if(!tailler())throw Error("canvas vide");
  rendu.compile(scene,cam);rendu.compile(lieu.scene,lieu.cam);
  return{image,haut,disque:()=>lieu.zoneDisque(L,H),dirigeable:()=>lieu.zoneDir(L,H)};
}
