/* Le voyage : orbite → nuages → Barcelone de nuit → fenêtre → studio. Utilisé par monde.js.
   creerLieu(outils) renvoie {scene, cam, tailler(aspect), maj(etat)}. Unité : le mètre, sauf dans l'espace. */
// Barcelone est toujours de nuit
const villeDeJour=false;
function creerLieu({T,env,petit,BRUIT,temps}){
  const IM=typeof IMAGES==="undefined"?{}:IMAGES;
  // le logo CPdiv6 (IMAGES.tag) sert à l'enseigne du toit, au tag de la façade et au vinyle : chargé une fois, puis donné à chacun
  const avecLogo=[];if(IM.tag){const i=new Image();i.crossOrigin="anonymous";i.onload=()=>avecLogo.forEach(f=>f(i));i.src=IM.tag}
  // repeint un dessin selon sa clarté : R = [clarté, r, v, b] du plus sombre au plus clair ; si le navigateur refuse la lecture, couleur unie
  const repeindre=(g,l,h,R,uni)=>{try{const D=g.getImageData(0,0,l,h),d=D.data;
      for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const v=d[i]*.3+d[i+1]*.59+d[i+2]*.11;let n=1;while(v>R[n][0])n++;const A=R[n-1],B=R[n],f=(v-A[0])/(B[0]-A[0]);for(let c=0;c<3;c++)d[i+c]=A[c+1]+(B[c+1]-A[c+1])*f}
      g.putImageData(D,0,0)}catch{g.globalCompositeOperation="source-in";g.fillStyle=uni;g.fillRect(0,0,l,h);g.globalCompositeOperation="source-over"}};
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.15,900);
  scene.environment=env;
  const brume={value:new T.Color()},dens={value:.01};
  scene.fog=new T.FogExp2(0,0);
  let g0=11;const al=()=>{g0=(g0*16807)%2147483647;return g0/2147483647};
  // courbe douce qui ne dépasse jamais ses points : idéale pour une caméra
  const courbe=pts=>{const n=pts.length,x=pts.map(p=>p[0]),D=pts[0].length-1,m=[];
    for(let k=1;k<=D;k++){const d=[],t=[];for(let i=0;i<n-1;i++)d.push((pts[i+1][k]-pts[i][k])/(x[i+1]-x[i]));
      for(let i=0;i<n;i++)t.push(i===0||i===n-1?0:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));m.push(t)}
    return q=>{if(q<=x[0])return pts[0].slice(1);if(q>=x[n-1])return pts[n-1].slice(1);
      let i=0;while(q>x[i+1])i++;const h=x[i+1]-x[i],s=(q-x[i])/h,s2=s*s,s3=s2*s;
      return m.map((t,k)=>(2*s3-3*s2+1)*pts[i][k+1]+(s3-2*s2+s)*h*t[i]+(3*s2-2*s3)*pts[i+1][k+1]+(s3-s2)*h*t[i+1])}};

  /* ================= ESPACE ================= */
  const espace=new T.Group();scene.add(espace);
  const fondu={value:0},CT=new T.Vector3(0,-26,-12),RT=22;
  const melange={transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,fog:false};
  const terre=new T.Mesh(new T.SphereGeometry(RT,96,72),new T.ShaderMaterial({...melange,uniforms:{uT:temps,uF:fondu},
    vertexShader:"varying vec3 n,w;void main(){n=normalize(position);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`varying vec3 n,w;uniform float uT,uF;${BRUIT}
    float f(vec3 p){return bruit(p)*.5+bruit(p*2.03)*.25+bruit(p*4.1)*.13+bruit(p*8.3)*.075+bruit(p*17.)*.045;}
    void main(){vec3 N=normalize(w-vec3(0.,-26.,-12.)),V=normalize(cameraPosition-w),S=normalize(vec3(-.75,.28,-.62));
      float a=uT*.006;vec3 q=n;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
      float c=f(q*3.1+4.),terre=smoothstep(.5,.535,c),jour=smoothstep(-.12,.45,dot(N,S));
      vec3 col=mix(vec3(0,.027,.0218),vec3(.001,.0266,.0214),terre);
      col+=jour*mix(vec3(0,.223,.1803),vec3(.0304,.2447,.2004),terre)*1.2;
      float ville=smoothstep(.6,.85,bruit(q*13.))*(.25+.75*smoothstep(.45,.7,bruit(q*5.+9.)))*terre;                 // villes allumées côté nuit
      float grain=pow(bruit(q*120.),5.)*2.+pow(bruit(q*260.),6.)*3.;
      col+=vec3(1.,.72,.45)*ville*grain*(1.-jour)*2.;
      float n1=f(q*5.+vec3(uT*.008,0.,f(q*9.)*.9)),nu=smoothstep(.5,.78,n1);
      col=mix(col,vec3(.0003,.058,.0464)+jour*vec3(.1278,.7213,.5965),nu*.75);
      float r=pow(1.-max(dot(N,V),0.),3.2);col+=vec3(0,.9156,.7395)*r*(.55+jour*1.6);
      float A=1.-uF;gl_FragColor=vec4(col*A,A);}`}));
  terre.position.copy(CT);espace.add(terre);
  const air=new T.Mesh(new T.SphereGeometry(RT*1.09,64,48),new T.ShaderMaterial({...melange,side:T.BackSide,depthWrite:false,uniforms:{uF:fondu},
    vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`varying vec3 w;uniform float uF;void main(){vec3 C=vec3(0.,-26.,-12.),d=normalize(w-cameraPosition),o=cameraPosition-C;
      float b=length(o-d*dot(o,d)),h=clamp((b-22.)/2.,0.,1.);vec3 N=normalize(w-C);float j=smoothstep(-.35,.6,dot(N,normalize(vec3(-.75,.28,-.62))));
      float a=pow(1.-h,3.5)*step(21.8,b);gl_FragColor=vec4(mix(vec3(0,.6963,.5625),vec3(0,1.5051,1.2109),j)*a*(.5+j*1.5)*(1.-uF),0.);}`}));
  air.position.copy(CT);espace.add(air);
  {const n=petit?2200:4200,p=new Float32Array(n*3),s=new Float32Array(n*2);
    for(let i=0;i<n;i++){const z=al()*2-1,a=al()*6.283,r=Math.sqrt(1-z*z);p.set([r*Math.cos(a)*400,z*400,r*Math.sin(a)*400],i*3);s[i*2]=al()**7*3.2+.8;s[i*2+1]=al()}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("s",new T.BufferAttribute(s,2));
    const e=new T.Points(g,new T.ShaderMaterial({...melange,depthWrite:false,uniforms:{uT:temps,uF:fondu,uR:{value:1}},
      vertexShader:"attribute vec2 s;uniform float uT,uR;varying vec3 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s.x*uR*1.3;c=mix(vec3(.1206,.747,.6159),vec3(1.,.93,.85),s.y)*(.5+s.x*.35)*(.8+.2*sin(uT*(1.+s.y*3.)+s.y*90.));}",
      fragmentShader:"varying vec3 c;uniform float uF;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.1,d)*(1.-uF),0.);}"}));
    e.frustumCulled=false;espace.add(e);espace.userData.e=e}

  /* ================= NUAGES : ils viennent vers nous ================= */
  // le bruit des nuages est calculé une seule fois, dans une texture qui se répète
  const texB=(()=>{const n=256,d=new Uint8Array(n*n*4),a2=(q=>()=>(q=q*16807%2147483647)/2147483647)(77),h=new Float32Array(n*n);
    for(const[k,f]of[[8,.5],[16,.28],[32,.15],[64,.07]]){const g=Float32Array.from({length:k*k},a2);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x/n*k,Y=y/n*k,i=X|0,j=Y|0,l=t=>t*t*(3-2*t),u=l(X-i),v=l(Y-j),q=(a,b)=>g[(b%k)*k+a%k];
        h[y*n+x]+=f*((q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v)}}
    for(let i=0;i<n*n;i++){d[i*4]=d[i*4+1]=d[i*4+2]=h[i]*255;d[i*4+3]=255}
    const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const nue={uJc:{value:0},uA:{value:0},uP:{value:0},uT:temps,uK:{value:1},uB:{value:texB}};
  const NN=petit?22:32,nuages=new T.Mesh((()=>{const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.uv=b.attributes.uv;
      const a=new Float32Array(NN*4);for(let i=0;i<NN;i++)a.set([al()*6.283,3+al()*13,i/NN,al()],i*4);g.setAttribute("a",new T.InstancedBufferAttribute(a,4));g.instanceCount=NN;return g})(),
    new T.ShaderMaterial({...melange,depthWrite:false,depthTest:false,uniforms:nue,
      vertexShader:`attribute vec4 a;uniform float uP,uT,uK;varying vec2 v,ec;varying float f,s;void main(){v=uv;s=a.w;
        float z=fract(a.z+uP+uT*.008);f=smoothstep(0.,.3,z)*smoothstep(1.,.86,z);
        vec3 c=vec3(cos(a.x)*a.y*uK,sin(a.x)*a.y,-52.*(1.-z));float t=12.+a.w*12.;gl_Position=projectionMatrix*vec4(c+vec3(position.x*t*1.5,position.y*t,0.),1.);ec=gl_Position.xy/max(gl_Position.w,.01);}`,
      fragmentShader:`varying vec2 v,ec;varying float f,s;uniform float uA,uJc;uniform sampler2D uB;
        void main(){vec2 p=v-.5;float r=length(p)*2.;if(r>1.)discard;float n=texture2D(uB,p*.43+vec2(s*7.3,s*3.1)).r;float d=smoothstep(.3,1.,n+(1.-r)*.42-.14)*smoothstep(1.,.35,r);
        float l=.35+.65*smoothstep(-.4,.45,p.y+n*.3);d*=smoothstep(-.35,1.05,length(ec));float A=d*f*uA*.62;gl_FragColor=vec4(mix(mix(vec3(.0005,.0038,.0031),vec3(.0054,.0199,.0171),l),mix(vec3(.45,.5,.55),vec3(.9,.92,.92),l),uJc)*A,A);}`}));
  nuages.frustumCulled=false;nuages.renderOrder=50;scene.add(nuages);

  /* ================= VILLE ================= */
  const ville=new T.Group();scene.add(ville);
  // la bombe : uO = rayon de l'onde de choc autour de l'épicentre uE ; derrière elle, tout est en ruine
  const EP=new T.Vector2(24,-150),souffle={value:0},bordOnde={value:new T.Vector3()};
  const brulure={value:0};
  const J=villeDeJour?1:0,uv={uCr:brulure,uJ:{value:J},uT:temps,uBr:brume,uD:dens,uO:souffle,uE:{value:EP},uOn:bordOnde};
  const SOLEIL=`float soleil(vec3 n){return .46+.86*max(dot(normalize(n),normalize(vec3(-.5,.72,.62))),0.);}`;
  const RUINE=`${SOLEIL}uniform float uJ;uniform float uO;uniform vec2 uE;uniform vec3 uOn;
    float ruine(vec3 w){return smoothstep(0.,22.,uO-length(w.xz-uE));}
    vec3 onde(vec3 w){float q=(uO-length(w.xz-uE))/5.;return uOn*exp(-q*q);}`;
  const lueur=(r,g,b,reste=0)=>new T.ShaderMaterial({uniforms:{...uv,c:{value:new T.Vector3(r,g,b)},re:{value:reste}},
    vertexShader:`varying vec3 w;void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=m*instanceMatrix;
      #endif
      vec4 p=m*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 w;uniform vec3 c;uniform float re;${RUINE}${BRUIT}void main(){float R=ruine(w);if(R>.35&&re<.5)discard;
      gl_FragColor=vec4(mix(c*mix(1.,re>.5?1.7:.42,uJ),(vec3(dot(c,vec3(.06)))+vec3(.07,.047,.033))*(.3+1.1*bruit(w*.8)),R)+onde(w),1.);}`});
  const immeuble=new T.ShaderMaterial({uniforms:uv,side:T.DoubleSide,
    vertexShader:"attribute vec2 k;varying vec3 w,n;flat varying vec2 K;void main(){K=k;n=normal;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:`varying vec3 w,n;flat varying vec2 K;uniform float uT,uD,uCr;uniform vec3 uBr;${RUINE}${BRUIT}float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1))+K.x*7.)*43758.5);}
      void main(){float R=ruine(w),trou=0.;bool nous=abs(w.x)<7.7&&w.z<.3&&w.z>-22.3;vec3 c=vec3(.0011,.0052,.0044);float d=length(cameraPosition-w);
        if(abs(n.y)<.5){float u=abs(n.x)>.5?w.z:w.x;vec2 g=vec2(u/1.7,w.y/3.1),i=floor(g),f=fract(g);
          vec2 e=fwidth(g)*.7;float m=smoothstep(.16-e.x,.16+e.x,f.x)*smoothstep(.84+e.x,.84-e.x,f.x)*smoothstep(.24-e.y,.24+e.y,f.y)*smoothstep(.8+e.y,.8-e.y,f.y);
          if(nous&&abs(n.z)>.5)m*=step(abs(w.x),6.8);trou=m*step(.2,h(i+5.));float r=h(i),on=step(K.y,r)*(.35+.65*h(i+9.));on*=1.-.5*step(.985,h(i+floor(uT*.4+r*9.)));
          vec3 t=mix(vec3(1.25,.72,.34),vec3(.0602,.7724,.6368),step(.62,h(i+3.)));
          c+=vec3(.0013,.0067,.0057)*(abs(n.x)>.5?.6:1.5)*(.8+.2*step(.06,fract(w.y/3.1)))+m*(t*on*1.15+vec3(.0016,.0069,.0059));
          c+=vec3(.0044,.1218,.0995)*exp(-w.y*.2)*.35+vec3(.62,.32,.12)*exp(-w.y*.3)*(.45+.55*cos((u-3.5)*.4488));      // les réverbères éclairent le bas des façades
          if(uJ>.5){float ki=fract(K.x*3.17);vec3 mu=ki<.3?vec3(.60,.47,.32):ki<.55?vec3(.62,.54,.43):ki<.78?vec3(.56,.36,.24):vec3(.52,.50,.45);
            mu*=soleil(n)*(.93+.07*step(.06,fract(w.y/3.1)))*(.94+.06*h(i+2.));c=mix(mu,mix(vec3(.05,.085,.1),vec3(.20,.31,.36),h(i+4.)*.6+.4*f.y)*(.7+.3*soleil(n)),m);}}
        else{float q=h(floor(w.xz*.45));c+=vec3(.075,.03,.016)*(.55+.6*q)*(.75+.25*step(.12,fract(w.x*.45)))+step(.985,q)*vec3(.5,.3,.12);if(uJ>.5)c=mix(vec3(.46,.21,.12),vec3(.50,.36,.25),q)*(.8+.2*step(.12,fract(w.x*.45)))*soleil(vec3(0.,1.,0.));}
        if(R>0.){float nz=bruit(vec3(w.xz*.12,K.x))*.62+bruit(vec3(floor(w.xz/1.6)*.8,3.))*.38,
            cut=nous?(w.z<-16.?26.+13.*nz:99.):1.5+17.*smoothstep(.22,.82,nz);
          if(w.y>mix(nous?60.:50.,cut,sqrt(R)))discard;
          if(trou>.5&&R>.6&&!nous)discard;
          float su=bruit(w*.35)*.6+bruit(w*1.7)*.4,fa=abs(n.y)>.5?1.:(abs(n.x)>.5?.55:.8);
          vec3 a=vec3(.125,.082,.056)*fa*(.25+1.2*su)*(.45+.55*smoothstep(0.,12.,w.y));
          if(nous)a*=1.-.8*trou;
          if(!gl_FrontFacing)a=a*.45+vec3(1.1,.3,.05)*exp(-w.y*.4)*smoothstep(.55,.75,bruit(vec3(w.xz*.09,uT*.15)));
          a+=vec3(.16,.1,.06)*smoothstep(.8,0.,cut-w.y);
          vec3 en=w-vec3(0.,40.,0.);a+=vec3(.0083,.2193,.1791)*exp(-length(en)*.075)*(nous?1.5:1.);   // l'enseigne éclaire ce qui reste
          c=mix(c,a,R);}
        if(nous&&uCr>0.){float ec=length(w-vec3(6.,38.2,-4.5))+3.5*(bruit(w*.7)-.5);c=mix(c,vec3(.012,.01,.009)+vec3(1.9,.5,.08)*pow(bruit(w*1.6+vec3(0.,-uT*.5,0.)),4.),smoothstep(7.5,3.,ec)*uCr*.92);}      // l'impact de l'avion
        c+=onde(w);
        gl_FragColor=vec4(mix(uBr,c,exp(-d*d*uD*uD)),1.);}`});
  const blocs=[],bloc=(x,y,z,l,h,p,k)=>blocs.push([x,y,z,l,h,p,k]);
  // l'Eixample : îlots carrés aux coins coupés, cour au milieu, tous à peu près de la même hauteur
  const PAS=40,cote=(x,z)=>x*.95+z*.22-84,diag=(x,z)=>(z+.5*x+70)/1.118;   // cote>0 : la mer ; diag=0 : l'avenue Diagonal
  const LIEUX=["-1,-1","1,-2","-2,0","0,1","0,2"],ilots=[];                 // Sagrada, stade, tour Glòries, Arc de Triomf et sa promenade
  for(let i=-6;i<=6;i++)for(let j=-6;j<=4;j++){
    const x=i*PAS,z=j*PAS-11;if(LIEUX.includes(i+","+j)||cote(x,z)>-22||Math.abs(diag(x,z))<13||z<-175&&x<60)continue;
    const h=11+al()*4.5;ilots.push([x,z,h,.5+al()*.24]);
    for(let q=0;q<9;q++){if(!i&&!j)break;const a=Math.floor(al()*4),u=(al()-.5)*20,v=12.2,r=1.6+al()*1.8;      // édicules et citernes sur les toits
      bloc(x+(a<2?u:(a-2.5)*2*v),h+r*.5,z+(a<2?(a-.5)*2*v:u),r*1.3,r,r*1.5,.8)}
  }
  for(const[x,z]of[[70,-108],[80,-98]])bloc(x,24,z,7.5,48,7.5,.5);          // les tours jumelles du port olympique
  // notre immeuble, creusé autour du studio
  const YE=20,HE=4.2;                       // sol et hauteur du studio
  bloc(0,YE/2-.1,-11,15,YE-.2,22,.68);bloc(0,YE+HE+7.1,-11,15,14,22,.7);
  bloc(-6.6,YE+HE/2,-11,1.8,HE+.4,22,2);bloc(6.6,YE+HE/2,-11,1.8,HE+.4,22,2);bloc(0,YE+HE/2,-16,11.4,HE+.4,12,2);
  // la baie vitrée suit la trame des fenêtres (1,7 m × 3,1 m) : 6 fenêtres de large, 2 de haut
  const BX=4.828,BB=-.656,BT=4.18;          // demi-largeur, bas et haut, comptés depuis le sol du studio
  for(const s of[-1,1])bloc(s*(BX+7.5)/2,21.7,-.15,7.5-BX,6.2,.34,.35);
  bloc(0,YE+(BT+4.8)/2,-.15,2*BX,4.8-BT,.34,2);
  const boiteU=new T.BoxGeometry(1,1,1),M=new T.Matrix4();
  {const im=new T.InstancedMesh(boiteU.clone(),immeuble,blocs.length),k=new Float32Array(blocs.length*2);
    blocs.forEach((b,i)=>{M.makeScale(b[3],b[4],b[5]).setPosition(b[0],b[1],b[2]);im.setMatrixAt(i,M);k[i*2]=i*.37;k[i*2+1]=b[6]});
    im.geometry.setAttribute("k",new T.InstancedBufferAttribute(k,2));im.frustumCulled=false;ville.add(im)}
  {const s=new T.Shape(),t=new T.Path(),o=(p,a,c)=>{[[-a+c,-a],[a-c,-a],[a,-a+c],[a,a-c],[a-c,a],[-a+c,a],[-a,a-c],[-a,-a+c]].forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath()};
    o(s,15.8,5.4);o(t,8.2,1.6);s.holes.push(t);
    const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.rotateX(-Math.PI/2);
    const im=new T.InstancedMesh(g,immeuble,ilots.length),k=new Float32Array(ilots.length*2);
    ilots.forEach((b,i)=>{M.makeScale(1,b[2],1).setPosition(b[0],0,b[1]);im.setMatrixAt(i,M);k[i*2]=i*.53+3;k[i*2+1]=b[3]});
    g.setAttribute("k",new T.InstancedBufferAttribute(k,2));im.frustumCulled=false;ville.add(im)}
  const rue=new T.Mesh(new T.PlaneGeometry(900,900),new T.ShaderMaterial({uniforms:uv,vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`varying vec3 w;uniform float uT,uD;uniform vec3 uBr;${BRUIT}${RUINE}float h(float p){return fract(sin(p*91.7)*4375.5);}
      vec3 trafic(float a,float y,float id){vec3 c=vec3(0.);for(int s=0;s<2;s++){float d=s==0?1.:-1.,j=id+float(s)*31.;
        float v=a*d+uT*(7.+h(j)*6.),k=floor(v/9.),f=fract(v/9.)-.5;float on=step(.35,h(k+j*3.));
        float p=exp(-pow((y-d*1.3)*1.9,2.))*exp(-pow(f*9./1.1,2.));c+=on*p*(s==0?vec3(2.6,2.3,1.8):vec3(2.6,.18,.2));}return c;}
      float lampes(float a,float y,float e){float f=(fract(a/7.)-.5)*7.,q=f*f+pow(abs(y)-e,2.);return exp(-q*1.1)+.35*exp(-q*.22);}
      vec3 voie(float a,float l){float id=floor(l/40.+.5),y=l-id*40.;
        return trafic(a,y,id)+vec3(.13,.07,.03)*exp(-pow(y*.24,2.))+vec3(1.5,.8,.34)*lampes(a,y,3.6);}
      void main(){vec3 c=vec3(.008,.014,.014);float d=length(cameraPosition-w),m=w.x*.95+w.z*.22-84.+2.*sin(w.z*.05);
        if(m>0.){                                               // la Méditerranée
          float o=bruit(vec3(w.xz*vec2(.35,.16),uT*.5)),e=bruit(vec3(w.xz*vec2(1.1,.5),uT*.8));
          c=vec3(.0,.02,.02)+vec3(0,.184,.1738)*pow(o,3.)+vec3(.357,.828,.7887)*pow(o*e,5.)*9.;
          c+=vec3(.2576,.552,.5069)*smoothstep(.62,1.,sin(m*1.1-uT*.9+o*3.))*exp(-m*.28);
        }else if(m>-9.)c=vec3(.17,.115,.06)*(.7+.5*bruit(vec3(w.xz*.7,1.)))+vec3(1.4,.8,.35)*lampes(w.z,m+8.6,0.);   // la plage et sa promenade
        else{
          float g=(w.z+.5*w.x+70.)/1.118,a=(w.x-.5*w.z)/1.118;
          bool pl=abs(w.x)<16.&&w.z>12.&&w.z<90.;
          if(pl){vec2 q=abs(fract(w.xz/1.6)-.5);float f=smoothstep(.05,0.,abs(length(q-vec2(.17,0.))-.13))+smoothstep(.05,0.,abs(length(q-vec2(0.,.17))-.13));   // panots
            c=vec3(.10,.065,.045)*(1.+f*.8*exp(-d*.012))+vec3(1.5,.8,.34)*lampes(w.z,w.x,11.);}
          else{c+=voie(w.z,w.x-20.);c+=voie(w.x,w.z-9.);}
          if(abs(g)<13.&&!pl)c+=trafic(a,g-3.,77.)+trafic(a,g+3.,78.)+vec3(.3,.15,.055)*exp(-pow(g*.17,2.))+vec3(1.7,.9,.38)*(lampes(a,g,6.)+lampes(a+3.5,g,.0));
        }
        if(m<=0.)c*=smoothstep(-235.,-200.,w.z);      // pas de rues derrière les collines
        if(uJ>.5){float so=soleil(vec3(0.,1.,0.));
          if(m>0.){float o=bruit(vec3(w.xz*vec2(.35,.16),uT*.5)),e=bruit(vec3(w.xz*vec2(1.1,.5),uT*.8));
            c=mix(vec3(.06,.36,.40),vec3(.02,.15,.25),smoothstep(0.,60.,m))*(.8+.4*o)+vec3(.8)*pow(o*e,4.)*4.+vec3(.55)*smoothstep(.62,1.,sin(m*1.1-uT*.9+o*3.))*exp(-m*.28);}
          else if(m>-9.)c=vec3(.66,.52,.34)*(.85+.25*bruit(vec3(w.xz*.7,1.)))*so;
          else{float g=(w.z+.5*w.x+70.)/1.118,a=(w.x-.5*w.z)/1.118,x1=w.x-20.-floor((w.x-20.)/40.+.5)*40.,z1=w.z-9.-floor((w.z-9.)/40.+.5)*40.;
            bool pl=abs(w.x)<16.&&w.z>12.&&w.z<90.;float r=max(step(abs(x1),3.),step(abs(z1),3.));if(abs(g)<13.)r=max(r,step(abs(g),8.));if(pl)r=0.;
            c=mix(vec3(.40,.36,.31)*(.92+.08*bruit(vec3(w.xz*3.,1.))),vec3(.135,.14,.15),r);
            float li=abs(x1)<3.?step(abs(x1),.09)*step(.5,fract(w.z/4.)):step(abs(z1),.09)*step(.5,fract(w.x/4.));c+=vec3(.4)*li*r*step(13.,abs(g));
            if(pl){vec2 q=abs(fract(w.xz/1.6)-.5);float f=smoothstep(.05,0.,abs(length(q-vec2(.17,0.))-.13))+smoothstep(.05,0.,abs(length(q-vec2(0.,.17))-.13));c=vec3(.50,.41,.30)*(1.-f*.16*exp(-d*.012));}
                        c*=so;}}
        float R=ruine(w);if(R>0.){float s1=bruit(vec3(w.xz*.09,5.)),s2=bruit(vec3(w.xz*.6,9.)),s3=bruit(vec3(w.xz*2.3,2.)),br=bruit(vec3(w.xz*.045,uT*.06));
          vec3 z=vec3(.105,.07,.048)*(.2+.7*s1+.5*s2*s3);
          z+=vec3(1.5,.36,.05)*pow(1.-abs(s2*.75+s3*.25-.5)*2.,20.)*smoothstep(.58,.8,br)*(.3+s1);                     // braises dans les fissures
          float cr=length(w.xz-uE);z=mix(z,vec3(.02,.013,.01)+vec3(1.8,.45,.06)*pow(s2,4.)*2.,smoothstep(46.,20.,cr));
          if(m>0.)z=vec3(.05,.026,.016)+vec3(.55,.24,.09)*pow(bruit(vec3(w.xz*vec2(.5,.2),uT*.5)),4.);
          z+=vec3(.0024,.1211,.0985)*exp(-length(w.xz-vec2(0.,8.))*.07);
          c=mix(c,z,R);}
        c+=onde(w);
        gl_FragColor=vec4(mix(uBr,c,exp(-d*d*uD*uD*.8)),1.);}`}));
  rue.rotation.x=-Math.PI/2;ville.add(rue);
  // arêtes lumineuses de notre immeuble, enseigne sur le toit
  const ARETE=[0,1.1397,.9226],arete=lueur(...ARETE);
  for(const s of[-1,1]){const a=new T.Mesh(new T.BoxGeometry(.14,YE+HE+14,.14),arete);a.position.set(s*7.5,(YE+HE+14)/2,.02);ville.add(a)}
  {const a=new T.Mesh(new T.BoxGeometry(15,.14,.14),arete);a.position.set(0,YE+HE+14,.02);ville.add(a)}
  const NEON=[0,1.15,.9317],ETEINT=[.26,.36,.3467];      // de jour le néon est éteint (verre grisé), il ne s'allume que sous le ciel de la bombe
  // une matière par morceau : après le crash, chacun clignote à sa façon
  // le logo CPdiv6 (IMAGES.tag) en néon turquoise, en trois morceaux : C, P et 6. Mesures en pixels de images/cpdiv6.png
  const enseigne=new T.Group(),HL=8.6,EL=HL/700,flanc=new T.MeshBasicMaterial({color:0x00201c,fog:false,transparent:true,alphaTest:.5});enseigne.position.set(0,YE+HE+14.1+HL/2,-.6);ville.add(enseigne);
  const MORCEAUX=[[[-24,36,418,608],[[0,0],[362,0],[362,91],[326,116],[316,281],[317,700],[0,700]]],
    [[286,-24,414,558],[[362,0],[676,0],[676,241],[611,311],[574,356],[536,396],[506,426],[446,491],[396,521],[317,521],[316,281],[326,116],[362,91]]],
    [[356,266,344,458],[[676,241],[611,311],[574,356],[536,396],[506,426],[446,491],[396,521],[376,700],[676,700]]]];
  MORCEAUX.forEach(([[x,y,l,h]])=>{const c=document.createElement("canvas");c.width=l;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    const g=new T.PlaneGeometry(l*EL,h*EL);g.translate((x+l/2-338)*EL,(350-y-h/2)*EL,0);g.computeBoundingBox();
    const m=new T.MeshBasicMaterial({fog:false,map:t,transparent:true,alphaTest:.5});m.color.setRGB(...NEON);const o=new T.Mesh(g,m);
    const f=flanc.clone();f.map=t;for(let k=1;k<6;k++){const d=new T.Mesh(g,f);d.position.z=-.07*k;o.add(d)}enseigne.add(o)});      // quelques couches sombres derrière : l'épaisseur
  avecLogo.push(i=>MORCEAUX.forEach(([[x,y,l,h],P],n)=>{const t=enseigne.children[n].material.map,toi=()=>{const c=document.createElement("canvas");c.width=l;c.height=h;return[c,c.getContext("2d",{willReadFrequently:true})]},g=t.image.getContext("2d");
      const[a,q]=toi();q.save();q.beginPath();P.forEach(([a,b],k)=>q[k?"lineTo":"moveTo"](a-x,b-y));q.clip();q.drawImage(i,-x,-y,676,700);q.restore();
      const[b,u]=toi();u.drawImage(a,0,0);u.globalCompositeOperation="source-in";
      for(const[r,c]of[[22,"#030f0d"],[11,"#fff"]]){u.fillStyle=c;u.fillRect(0,0,l,h);for(let m=r;m>0;m-=6)for(let k=0;k<32;k++)g.drawImage(b,Math.cos(k*Math.PI/16)*m,Math.sin(k*Math.PI/16)*m)}      // cerné de noir, puis épaissi : lisible de loin
      repeindre(q,l,h,[[0,70,70,70],[45,70,70,70],[88,255,255,255],[256,255,255,255]],"#fff");g.drawImage(a,0,0);t.needsUpdate=true}));

  /* ----- les emblèmes, éclairés par le bas ; la brume les mange moins que le reste ----- */
  const pierre=(c,o={})=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uv,c:{value:new T.Vector3(...c)},b:{value:new T.Vector2(o.y??0,o.h??40)},f:{value:o.fente??0},l:{value:o.led??0}},
    vertexShader:`varying vec3 w,n,q;void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=m*instanceMatrix;
      #endif
      q=position;n=normalize(mat3(m)*normal);vec4 p=m*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 w,n,q;uniform float uT,uD,f,l;uniform vec2 b;uniform vec3 uBr,c;${RUINE}${BRUIT}float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec3 N=normalize(n);float y=(w.y-b.x)/b.y,s=.3+.7*max(dot(N,normalize(vec3(-.35,.35,.85))),0.);
        vec3 o=c*s*(.32+1.05*exp(-max(y,0.)*2.1));
        if(f>0.){float a=atan(q.x,q.z)*8./6.283;float t=step(.3,fract(a))*step(fract(a),.7)*step(.45,fract(w.y*f));o*=1.-.72*t;o+=vec3(1.1,.5,.16)*t*.22;}
        if(l>0.){vec2 g=vec2(atan(q.x,q.z)*6.,w.y*.8),i=floor(g),e=abs(fract(g)-.5);float r=h(i),v=.5+.5*sin(uT*.8+r*6.+w.y*.12);
          vec3 k=mix(vec3(.42,.13,1.25),vec3(1.7,.14,.35),smoothstep(.35,.75,h(i+7.)*.6+(1.-y)*.45));o=vec3(.01,.03,.03)+k*step(max(e.x,e.y),.4)*(.25+.9*r*v);}
        if(uJ>.5){vec3 cj=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.72)*.62;float tt=0.;if(f>0.){float a=atan(q.x,q.z)*8./6.283;tt=step(.3,fract(a))*step(fract(a),.7)*step(.45,fract(w.y*f));}
          o=l>0.?mix(vec3(.30,.36,.42),o,.32)*soleil(N):cj*soleil(N)*(1.-.5*tt)*(.94+.06*h(floor(w.xy*2.)));}
        float R=ruine(w);
        if(R>0.){float nr=bruit(vec3(w.x*.17,w.y*.03,w.z*.17)+b.y)*.8+bruit(w*.8)*.2;
          if(b.y<100.&&y>mix(1.9,.2+.72*smoothstep(.2,.8,nr),sqrt(R)))discard;
          if(l>0.&&R>.5){vec2 g=vec2(atan(q.x,q.z)*6.,w.y*.8);if(max(abs(fract(g.x)-.5),abs(fract(g.y)-.5))<.36&&h(floor(g)+3.)>.25)discard;}
          vec3 z=vec3(.17,.11,.074)*(.3+.7*s)*(.3+1.1*bruit(w*.5))+vec3(.9,.25,.04)*exp(-max(w.y,0.)*.3)*.25;
          if(b.y>=100.)z=c*vec3(.34,.29,.25)*(.3+.8*s)*(.45+.9*bruit(w*.9));
          if(f>0.){float a=atan(q.x,q.z)*8./6.283;z*=1.-.75*step(.3,fract(a))*step(fract(a),.7)*step(.45,fract(w.y*f));}
          o=mix(o,z,R);}
        o+=onde(w);
        float d=length(cameraPosition-w)*uD;gl_FragColor=vec4(mix(uBr,o,exp(-d*d*.42)),1.);}`});
  const pose=(g,m,x,y,z,p=ville)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const semis=(g,m,l,p=ville)=>{const im=new T.InstancedMesh(g,m,l.length);l.forEach((e,i)=>{M.makeScale(e[3],e[4],e[5]??e[3]).setPosition(e[0],e[1],e[2]);im.setMatrixAt(i,M)});im.frustumCulled=false;p.add(im);return im};
  const boule=new T.SphereGeometry(1,14,10);

  { // Sagrada Família
    const g=new T.Group();g.position.set(-40,0,-51);ville.add(g);
    const roche=pierre([1.25,.74,.36],{h:58,fente:.62}),nef=pierre([1.05,.6,.3],{h:40}),or=lueur(3,1.9,.8),etoile=lueur(3.2,3.2,2.8);
    const pr=[];for(let i=0;i<=18;i++){const u=i/18;pr.push(new T.Vector2(Math.max(.02,(1-u**2.3)*.94+.06*(1-u)),u))}
    const fl=new T.LatheGeometry(pr,18),T1=[[0,0,3.7,62],[0,-8.2,2.9,49]];
    for(const a of[-1,1])for(const b of[-1,1])T1.push([a*4.9,b*4.6,2.3,46]);
    for(const s of[-1,1])for(const[z,h]of[[-5.6,29],[-1.9,35],[1.9,35],[5.6,29]])T1.push([s*12.4,z,1.5,h]);                // façades Nativité et Passion
    for(const[x,h]of[[-5.4,31],[-1.8,37],[1.8,37],[5.4,31]])T1.push([x,14,1.5,h]);                                         // façade de la Gloire
    semis(fl,roche,T1.map(([x,z,r,h])=>[x,0,z,r,h]),g);
    pose(new T.BoxGeometry(9,17,27),nef,0,8.5,.5,g);pose(new T.BoxGeometry(24,15,9),nef,0,7.5,0,g);pose(new T.CylinderGeometry(6,6.6,14,20),nef,0,7,-11,g);
    const pi=[];for(let i=0;i<9;i++)for(const s of[-1,1])pi.push([s*4.6,17,-9+i*2.7,.75,4.2]);semis(new T.ConeGeometry(1,1,6),nef,pi.map(e=>[e[0],e[1]+1.5,e[2],e[3],e[4]]),g);
    const vit=[lueur(0,1.472,1.2267),lueur(2.2,.7,.15),lueur(1.9,.2,.25)];                                                       // vitraux
    for(let i=0;i<8;i++)for(const s of[-1,1])pose(new T.BoxGeometry(.2,4.6,1.1),vit[i%3],s*4.62,11,-9+i*2.7+1.3,g);
    semis(boule,or,T1.slice(6).map(([x,z,r,h])=>[x,h+.2,z,.4,.8]),g);
    pose(new T.BoxGeometry(.7,5.4,.7),etoile,0,64.4,0,g);pose(new T.BoxGeometry(3.6,.7,.7),etoile,0,65,0,g);pose(new T.BoxGeometry(.7,.7,3.6),etoile,0,65,0,g);
    pose(new T.OctahedronGeometry(1.6,0),etoile,0,50.4,-8.2,g);
  }
  { // tour Glòries
    const pr=[];for(let i=0;i<=26;i++){const u=i/26;pr.push(new T.Vector2(Math.max(.01,7.4*(u<.45?.94+.06*Math.sin(u/.45*1.571):Math.sqrt(Math.max(0,1-((u-.45)/.55)**2.3)))),u*52))}
    pose(new T.LatheGeometry(pr,40),pierre([1,1,1],{h:52,led:1}),40,0,-91);
  }
  { // le stade, en blaugrana
    const g=new T.Group();g.position.set(-80,0,-11);g.scale.set(1,1.25,.92);ville.add(g);
    const an=(a,m)=>pose(new T.LatheGeometry(a.map(q=>new T.Vector2(...q)),56),m,0,0,0,g);
    an([[16.6,0],[17.2,9.5],[16.2,10.2]],pierre([.95,.8,.6],{h:14,fente:.4}));
    an([[16.2,10.2],[13.4,6.6]],lueur(.02,.09,.42,1));an([[13.4,6.6],[11.4,4.2]],lueur(.42,.015,.07,1));an([[11.4,4.2],[9,1.6]],lueur(.02,.09,.42,1));
    const p=pose(new T.CircleGeometry(9.2,48),lueur(.05,.42,.1,1),0,1.3,0,g);p.rotation.x=-Math.PI/2;
    for(const[l,h,x]of[[.16,8,0],[.16,8,-7],[.16,8,7],[14,.16,0]]){for(const z of l>1?[-4,4]:[0])pose(new T.BoxGeometry(l,.05,h),lueur(.9,1.2,.95),x,1.4,z,g)}
    const c=pose(new T.TorusGeometry(1.5,.09,6,32),lueur(.9,1.2,.95),0,1.42,0,g);c.rotation.x=Math.PI/2;
    semis(boule,lueur(4,4,3.6),[...Array(28)].map((_,i)=>[Math.cos(i/28*6.283)*16.4,10.8,Math.sin(i/28*6.283)*16.4,.3,.3]),g);
  }
  { // Arc de Triomf et sa promenade de palmiers
    const g=new T.Group();g.position.set(0,0,34);ville.add(g);
    const br=pierre([1.35,.42,.17],{h:20}),cl=pierre([1.2,.85,.5],{h:22}),s=new T.Shape(),t=new T.Path();
    s.moveTo(-7,0);s.lineTo(7,0);s.lineTo(7,14);s.lineTo(-7,14);s.closePath();t.moveTo(-3.1,0);t.lineTo(3.1,0);t.lineTo(3.1,7.4);t.absarc(0,7.4,3.1,0,Math.PI,false);t.lineTo(-3.1,0);s.holes.push(t);
    const a=new T.ExtrudeGeometry(s,{depth:4,bevelEnabled:false,curveSegments:20});a.translate(0,0,-2);pose(a,br,0,0,0,g);
    pose(new T.BoxGeometry(15,.7,5),cl,0,11.3,0,g);pose(new T.BoxGeometry(15.2,.8,5.2),cl,0,14.3,0,g);pose(new T.BoxGeometry(10,1.6,3.4),br,0,15.4,0,g);
    const co=[];for(const x of[-6.6,-4,4,6.6])for(const z of[-2.3,2.3])co.push([x,8,z,.75,16]);
    semis(new T.CylinderGeometry(1,1,1,10),br,co,g);semis(boule,cl,co.map(e=>[e[0],16.5,e[2],.8,1.3]),g);
    const pa=[],fe=[];for(let i=0;i<7;i++)for(const s of[-1,1]){const x=s*11,z=16+i*9.5,h=7+al()*2;pa.push([x,h/2,z,.24,h]);fe.push([x,h,z,2.1,1])}
    semis(new T.CylinderGeometry(.8,1.1,1,7),pierre([.5,.3,.16],{h:12}),pa);
    const po=[];for(let i=0;i<11;i++){const a=i/11*6.283,c=Math.cos(a),d=Math.sin(a),n=.13;const q=[[0,.15,0],[c*.55-d*n,.42,d*.55+c*n],[c*.55+d*n,.42,d*.55-c*n],[c*1.05,-.35,d*1.05]];po.push(...q[0],...q[1],...q[2],...q[1],...q[3],...q[2])}
    const pg=new T.BufferGeometry();pg.setAttribute("position",new T.Float32BufferAttribute(po,3));pg.computeVertexNormals();semis(pg,pierre([.16,.62,.3],{h:26}),fe);
  }
  { // les réverbères : le long des rues et de la promenade ; la nuit, chacun pose sa flaque de lumière (voir lampes(), dans la rue)
    const l=[],ok=(x,z)=>cote(x,z)<-13&&Math.abs(diag(x,z))>14&&!(Math.abs(x)<17&&z>10&&z<92),croise=(v,o)=>Math.abs(((v-o)%40+60)%40-20)<5.5;
    for(let k=-3;k<=2;k++)for(let n=-11;n<=8;n++)for(const s of[-1,1]){const v=20+k*40,z=3.5+n*14+(s>0?7:0),x=v+s*3.6;if(!croise(z,9)&&ok(x,z))l.push([x,z,s,0])}
    for(let k=-4;k<=2;k++)for(let n=-8;n<=5;n++)for(const s of[-1,1]){const v=9+k*40,x=3.5+n*14+(s>0?7:0),z=v+s*3.6;if(!croise(x,20)&&ok(x,z))l.push([x,z,0,s])}
    for(let n=2;n<=12;n++)for(const s of[-1,1]){const z=3.5+n*7;if(Math.min(...[...Array(7)].map((_,i)=>Math.abs(z-16-i*9.5)))>1.6&&Math.abs(z-34)>4)l.push([s*11,z,s,0])}
    const fer=pierre([.10,.13,.12],{h:30}),lampe=lueur(4.6,2.7,1.15);
    semis(new T.CylinderGeometry(.6,1,1,7),fer,l.map(([x,z])=>[x,2.4,z,.085,4.8]));semis(new T.CylinderGeometry(1,1.15,1,8),fer,l.map(([x,z])=>[x,.3,z,.17,.6]));
    semis(boiteU,fer,l.map(([x,z,a,b])=>[x-a*.45,4.8,z-b*.45,a?1:.07,.07,b?1:.07]));
    semis(new T.CylinderGeometry(.35,1,1,8),fer,l.map(([x,z,a,b])=>[x-a*.9,4.78,z-b*.9,.27,.16]));
    semis(boule,lampe,l.map(([x,z,a,b])=>[x-a*.9,4.58,z-b*.9,.21,.17]));
  }
  { // Christophe Colomb, qui montre la mer
    const g=new T.Group();g.position.set(60,0,-31);ville.add(g);const m=pierre([1.1,.72,.38],{h:36}),b=pierre([.8,.62,.4],{h:60});
    pose(new T.CylinderGeometry(3.6,4.4,3,8),m,0,1.5,0,g);pose(new T.CylinderGeometry(.85,1.05,24,14),m,0,15,0,g);pose(new T.CylinderGeometry(2,1.1,2,12),m,0,28,0,g);pose(boule,b,0,29.6,0,g).scale.setScalar(.75);
    pose(new T.CylinderGeometry(.5,.95,4.2,8),b,0,32.3,0,g);const br=pose(new T.BoxGeometry(3.2,.42,.42),b,1.7,33.8,0,g);br.rotation.z=.12;pose(boule,b,0,35,0,g).scale.setScalar(.62);
  }
  { // l'hôtel en forme de voile, au bord de l'eau
    const s=new T.Shape();s.moveTo(-8,0);s.lineTo(8,0);s.quadraticCurveTo(7.6,24,-5.5,38);s.lineTo(-8,38);s.closePath();
    const a=new T.ExtrudeGeometry(s,{depth:5,bevelEnabled:false,curveSegments:18}),o=pose(a,pierre([.35,1.15,.95],{h:60,fente:.5}),101,0,-66);o.rotation.y=-.35;
    pose(new T.BoxGeometry(30,1.6,20),pierre([.5,.36,.2],{h:20}),98,.5,-64);
  }
  { // Collserola : le Tibidabo, son église et la tour de télécoms
    const v=pierre([.13,.4,.28],{y:-40,h:400});for(const[x,z,l,h]of[[-60,-232,120,62],[40,-250,130,44],[-170,-215,90,46]])pose(new T.SphereGeometry(1,40,20),v,x,-4,z).scale.set(l,h,46);
    const lu=[];for(const[x,z,l,h]of[[-60,-232,120,62],[40,-250,130,44],[-170,-215,90,46]])for(let i=0;i<60;i++){const a=(al()-.5)*1.7,b=.15+al()*.75,r=Math.sqrt(1-b*b);lu.push([x+Math.sin(a)*r*l,-4+b*h+.3,z+Math.cos(a)*r*46,.45,.45])}
    for(let i=0;i<22;i++){const u=i/21,b=.98-u*.8,a=Math.sin(u*9)*.35*(1-u*.4),r=Math.sqrt(1-b*b);lu.push([-60+Math.sin(a)*r*120,-4+b*62+.4,-232+Math.cos(a)*r*46,.6,.6])}      // la route qui monte
    if(!J)semis(boule,lueur(1.5,.9,.45),lu);
    const p=pierre([1.7,1.1,.55],{y:50,h:42});pose(new T.BoxGeometry(24,12,16),p,-60,53,-226);
    pose(new T.BoxGeometry(16,9,12),p,-60,61,-226);pose(new T.BoxGeometry(9,9,9),p,-60,69,-226);semis(new T.ConeGeometry(1,1,8),p,[[-60,80,-226,3.2,16],[-66,70,-222,1.6,11],[-54,70,-222,1.6,11],[-66,70,-230,1.6,11],[-54,70,-230,1.6,11]]);
    pose(boule,lueur(3,2,.9),-60,89,-226);
    pose(new T.CylinderGeometry(.5,1,60,8),p,20,66,-236);pose(new T.CylinderGeometry(4,4,7,3),pierre([.4,1.4,1.1],{y:60,h:90}),20,68,-236);pose(boule,lueur(5,.3,.3),20,97,-236);
  }

  const toile=(l,h,f)=>{const c=document.createElement("canvas");c.width=l;c.height=h;f(c.getContext("2d"),l,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  /* ----- la vie dans la rue : riverains, Bicing rouges, taxis noir et jaune. Tout bouge dans la carte graphique, rien à calculer par image ----- */
  {
    let g2=41;const al3=()=>{g2=(g2*16807)%2147483647;return g2/2147483647},V3=(...q)=>new T.Vector3(...q);
    // pièce : [forme, couleur, balancement, hauteur du pivot, teinte (0 fixe, 1 haut, 2 bas, 3 peau, 9 lumière)]
    const fond=l=>{const P=[],N=[],C=[],G=[];for(const[g0,c,sw=0,pv=0,te=0]of l){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position,n=g.attributes.normal;
        for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...c);G.push(sw,pv,te)}}
      const g=new T.InstancedBufferGeometry();for(const[k,v]of[["position",P],["normal",N],["co",C],["g",G]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));return g};
    const bo=(l,h,p,x,y,z)=>new T.BoxGeometry(l,h,p).translate(x,y,z),
      tu=(a,b,e,n=5)=>{const A=V3(...a),B=V3(...b),d=B.clone().sub(A);return new T.CylinderGeometry(e,e,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(V3(0,1,0),d.normalize())).translate(...A.add(B).multiplyScalar(.5).toArray())};
    /* a, b par personnage. Boucle : a = centre x, z, rayons x, z ; b = vitesse (m/s), départ, taille, hasard.
       Ligne : a = voie, début, longueur, axe (0 : le long de x, 1 : le long de z) ; b pareil. */
    const troupe=(g,liste,ligne)=>{for(const k of["a","b"])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(liste.flatMap(e=>e[k])),4));g.instanceCount=liste.length;
      const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:uv,defines:ligne?{LIGNE:1}:{},
        vertexShader:`attribute vec3 co,g;attribute vec4 a,b;varying vec3 w,n,c;varying float e;uniform float uT;${RUINE}
          vec3 choix(float h){return h<.2?vec3(.9,.86,.78):h<.36?vec3(.1,.13,.2):h<.5?vec3(.75,.12,.1):h<.64?vec3(.12,.42,.62):h<.78?vec3(.85,.55,.12):h<.9?vec3(0,.46,.3757):vec3(.5,.22,.6);}
          void main(){vec2 o,f;float k=b.z,v=b.x;
            #ifdef LIGNE
              float s=fract(b.y+uT*v/a.z),q=a.y+s*a.z,d=v==0.?1.:sign(v);o=a.w>.5?vec2(a.x,q):vec2(q,a.x);f=a.w>.5?vec2(0.,d):vec2(d,0.);
              if(v!=0.)k*=smoothstep(0.,.03,s)*smoothstep(1.,.97,s);
            #else
              float t=b.y*6.283+uT*v/max(1.,(a.z+a.w)*.5);o=a.xy+a.zw*vec2(cos(t),sin(t));f=v==0.?vec2(cos(t),sin(t)):normalize(vec2(-a.z*sin(t),a.w*cos(t)))*sign(v);
            #endif
            k*=1.-smoothstep(.15,.4,ruine(vec3(o.x,0.,o.y)));
            vec3 p=position;float pas=uT*abs(v)*4.2+b.w*40.;
            if(abs(g.x)>1.5){float u=clamp((g.y-p.y)/.6,0.,1.),z=uT*6.5+b.w*40.+(g.x>0.?0.:3.1416);p.y+=cos(z)*.13*u;p.z+=sin(z)*.15*u;}      // il pédale
            else if(g.x!=0.)p.z+=(v==0.?.05*sin(uT*.8+b.w*30.):.55*sin(pas))*g.x*(g.y-p.y);                                            // il marche
            #ifndef LIGNE
              if(abs(g.x)<1.5&&v!=0.)p.y+=.03*abs(cos(pas));
            #endif
            c=co;if(g.z==1.)c=choix(fract(b.w*7.3));else if(g.z==2.)c=mix(vec3(.05,.07,.13),vec3(.3,.25,.2),step(.6,fract(b.w*13.7)));else if(g.z==3.)c=mix(vec3(.85,.52,.36),vec3(.28,.15,.1),fract(b.w*5.1));
            e=step(8.,g.z);vec3 X=vec3(f.y,0.,-f.x),Z=vec3(f.x,0.,f.y);n=X*normal.x+vec3(0.,normal.y,0.)+Z*normal.z;
            w=vec3(o.x,0.,o.y)+(X*p.x+vec3(0.,p.y,0.)+Z*p.z)*k;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader:`varying vec3 w,n,c;varying float e;uniform float uD;uniform vec3 uBr;${RUINE}void main(){float l=.3+.75*max(dot(normalize(n),normalize(vec3(-.3,.7,.65))),0.);
          vec3 o=mix(c*l*vec3(1.05,.92,.78),c,e);float d=length(cameraPosition-w)*uD;gl_FragColor=vec4(mix(uBr,o+onde(w),exp(-d*d*.6)),1.);}`}));
      m.frustumCulled=false;ville.add(m)};

    const tete=(y,z)=>[[new T.SphereGeometry(.135,8,6).translate(0,y,z),[1,1,1],0,0,3],[new T.SphereGeometry(.15,8,4,0,6.3,0,1.5).translate(0,y+.02,z-.03),[.05,.035,.03]]];
    const pieton=fond([[bo(.17,.86,.2,-.11,.43,0),[1,1,1],1,.86,2],[bo(.17,.86,.2,.11,.43,0),[1,1,1],-1,.86,2],[bo(.42,.62,.25,0,1.15,0),[1,1,1],0,0,1],
      [bo(.11,.6,.13,-.27,1.14,0),[1,1,1],-.8,1.42,1],[bo(.11,.6,.13,.27,1.14,0),[1,1,1],.8,1.42,1],...tete(1.62,0)]);
    const gens=[],N=petit?.6:1,boucle=(n,cz,x0,x1,z0,z1,t=1.3)=>{for(let i=0;i<n*N;i++)gens.push({a:[0,cz,x0+al3()*(x1-x0),z0+al3()*(z1-z0)],b:[(al3()<.5?-1:1)*(.9+al3()*.7),al3(),t*(.88+al3()*.2),al3()]})};
    boucle(34,34,9.8,14.5,6,13.5);boucle(9,34,1.1,2.3,12,17);boucle(24,68,2.5,9.6,14,21);                  // autour de l'arc, dessous, sur la promenade
    for(let i=0;i<9*N;i++){const x=(al3()-.5)*22,z=i%3?43+al3()*8:21+al3()*5,q=2+Math.floor(al3()*2);        // petits groupes qui discutent
      for(let j=0;j<q;j++)gens.push({a:[x,z,-.75,-.75],b:[0,j/q+al3()*.06,1.3*(.88+al3()*.2),al3()]})}
    troupe(pieton,gens);

    const RO=[1.5,.05,.06],GR=[.06,.06,.07],roue=z=>[[new T.TorusGeometry(.33,.04,5,14).rotateY(Math.PI/2).translate(0,.35,z),GR],[new T.CylinderGeometry(.2,.2,.02,10).rotateZ(Math.PI/2).translate(0,.35,z),[.5,.5,.5]]];
    const velo=fond([...roue(-.55),...roue(.55),[tu([0,.35,-.55],[0,.42,0],.045),RO],[tu([0,.42,0],[0,.62,.42],.065),RO],[tu([0,.42,0],[0,.9,-.2],.045),RO],[tu([0,.35,.55],[0,1.05,.4],.05),RO],[tu([0,.35,-.55],[0,.7,-.14],.035),RO],
      [bo(.1,.04,.5,0,.73,-.58),RO],[bo(.1,.04,.42,0,.73,.58),RO],[bo(.3,.2,.24,0,.95,.62),RO],[tu([-.27,1.06,.36],[.27,1.06,.36],.025),GR],[bo(.16,.06,.26,0,.93,-.22),GR],
      [bo(.07,.05,.03,0,.82,.76),[4,3.8,3],0,0,9],[bo(.07,.05,.03,0,.7,-.84),[4,.1,.1],0,0,9],
      [tu([-.11,.98,-.18],[-.12,.4,.05],.085),[1,1,1],2,1,2],[tu([.11,.98,-.18],[.12,.4,.05],.085),[1,1,1],-2,1,2],
      [tu([0,.98,-.2],[0,1.5,.02],.2,7),[1,1,1],0,0,1],[tu([-.2,1.42,0],[-.24,1.08,.36],.05),[1,1,1],0,0,1],[tu([.2,1.42,0],[.24,1.08,.36],.05),[1,1,1],0,0,1],...tete(1.72,.08)]);
    const cy=[];for(let i=0;i<18*N;i++){const p=i%2===0;cy.push({a:[0,p?34:52,p?12.6:13.2+al3()*1.6,p?15.5:28+al3()*6],b:[(i%4<2?-1:1)*(3.6+al3()*1.6),i/(18*N)+al3()*.03,1.5,al3()]})}
    troupe(velo,cy);

    const NO=[.035,.035,.042],JA=[1.6,.95,.03],VI=[.05,.1,.12],RU=[.02,.02,.02],LB=[4,3.7,3],LR=[4,.12,.1],ta=[];
    for(const x of[-.8,.8])for(const z of[-1.35,1.4])ta.push([new T.CylinderGeometry(.34,.34,.24,12).rotateZ(Math.PI/2).translate(x,.34,z),RU]);
    const caisse=new T.Shape();[[-2.2,.35],[2.15,.35],[2.2,.8],[1.25,1],[.55,1.48],[-1.15,1.5],[-1.75,1.06],[-2.2,1]].forEach((q,i)=>caisse[i?"lineTo":"moveTo"](...q));caisse.closePath();
    const vitre=new T.Shape();[[1.12,1],[.52,1.42],[-1.1,1.43],[-1.6,1.05]].forEach((q,i)=>vitre[i?"lineTo":"moveTo"](...q));vitre.closePath();
    const prof=(s,l)=>new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false}).translate(0,0,-l/2).rotateY(-Math.PI/2);
    ta.push([prof(caisse,1.72),NO],[prof(vitre,1.75),VI],[bo(1.8,.58,1.95,0,.71,-.2),JA],[bo(1.45,.05,.55,0,1.07,-1.93),JA],[bo(1.45,.36,.05,0,.84,-2.21),JA],
      [bo(.62,.17,.2,0,1.6,-.1),[.1,2.6,.7],0,0,9],[bo(.36,.13,.06,-.62,.74,2.19),LB,0,0,9],[bo(.36,.13,.06,.62,.74,2.19),LB,0,0,9],[bo(.22,.16,.06,-.72,.84,-2.21),LR,0,0,9],[bo(.22,.16,.06,.72,.84,-2.21),LR,0,0,9]);
    // un taxi tous les 80 m et la même vitesse partout : ceux des deux rues se croisent toujours à 20 m l'un de l'autre
    const tx=[],file=(voie,de,L,axe,x0)=>{for(const s of[-1,1])for(let i=0;i<L/80;i++)tx.push({a:[voie-s*1.3,de,L,axe],b:[s*8,((x0+(s>0?40:0)-de)/L+i*80/L+4)%1,1.3,al3()]})};
    file(9,-96,160,0,20);file(20,-60,160,1,29);file(-20,-140,240,1,69);
    for(let i=0;i<3;i++)tx.push({a:[16.7,25,18,1],b:[0,i/3+.05,1.3,al3()]});                                // la station, à côté de l'arc
    troupe(fond(ta),tx,true);
  }
  { // le Shôko, au pied de l'hôtel en forme de voile
    const g=new T.Group();g.position.set(86,0,-32);g.rotation.y=-.6;ville.add(g);
    pose(new T.BoxGeometry(17,4.6,9),pierre([.75,.42,.24],{h:14}),0,2.3,0,g);pose(new T.BoxGeometry(18.4,.5,10.6),pierre([.5,.2,.12],{h:14}),0,4.8,0,g);
    pose(new T.BoxGeometry(15,2.6,.1),lueur(1.5,.42,.16),0,2,4.56,g);for(let i=-3;i<=3;i++)pose(new T.BoxGeometry(.35,4.4,.5),pierre([.3,.14,.08],{h:14}),i*2.4,2.2,4.7,g);
    for(const x of[-5,5])pose(new T.BoxGeometry(.3,3,.3),pierre([.4,.3,.25],{h:14}),x,6.4,0,g);
    const logo=toile(1024,448,(c,W,H)=>{c.lineWidth=27;c.lineCap="butt";c.lineJoin="round";c.strokeStyle=c.fillStyle="#fff";const X=x=>30+x*1.734,Y=y=>16+(y-600)*1.734,tr=(...q)=>{c.beginPath();q.forEach(([x,y],i)=>c[i?"lineTo":"moveTo"](X(x),Y(y)));c.stroke()};
      c.beginPath();c.moveTo(X(60),Y(654));c.bezierCurveTo(X(38),Y(646),X(16),Y(658),X(29),Y(686));c.bezierCurveTo(X(40),Y(712),X(54),Y(728),X(52),Y(750));c.bezierCurveTo(X(48),Y(782),X(22),Y(778),X(3),Y(772));c.stroke();        // S
      tr([109,645],[91,782]);tr([150,645],[166,782]);tr([71,745],[170,745]);                                                             // H
      c.beginPath();c.moveTo(X(224),Y(627));c.lineTo(X(251),Y(610));c.lineTo(X(278),Y(627));c.stroke();c.fillStyle="#e0301f";c.beginPath();c.arc(X(251),Y(712),68*1.734,0,7);c.fill();c.fillStyle="#fff";            // Ô, le disque rouge
      tr([348,645],[348,782]);c.beginPath();c.moveTo(X(407),Y(645));c.bezierCurveTo(X(406),Y(712),X(372),Y(734),X(322),Y(748));c.stroke();c.beginPath();c.moveTo(X(360),Y(734));c.bezierCurveTo(X(384),Y(760),X(402),Y(774),X(428),Y(777));c.stroke();        // K
      c.beginPath();c.arc(X(488),Y(712),61*1.734,0,7);c.stroke();c.textAlign="center";c.font="700 62px 'Albert Sans',Arial,sans-serif";c.fillText("BARCELONA",X(279),Y(833))});
    const e=pose(new T.PlaneGeometry(19,8.3),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...uv,m:{value:logo}},vertexShader:"varying vec3 w;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader:`varying vec3 w;varying vec2 v;uniform sampler2D m;${RUINE}void main(){vec4 t=texture2D(m,v);float a=t.a*(1.-smoothstep(.2,.5,ruine(w)));if(a<.01)discard;gl_FragColor=vec4(t.rgb*t.rgb*1.7,a);}`}),0,11.8,.3,g);e.renderOrder=2;
  }


  /* ================= LA BOMBE : gravats, incendies, champignon, mur de poussière ================= */
  let g1=77;const al2=()=>{g1=(g1*16807)%2147483647;return g1/2147483647};      // hasard à part, pour ne pas changer le reste du décor
  const apres=new T.Group();apres.visible=false;ville.add(apres);
  { const n=petit?1300:3000,o=new T.Object3D(),im=new T.InstancedMesh(boiteU,new T.ShaderMaterial({uniforms:uv,
      vertexShader:`varying vec3 w,n;varying float k;${RUINE}void main(){vec3 c=instanceMatrix[3].xyz;float R=ruine(c);k=fract(c.x*3.7+c.z*1.3);
        n=normalize(mat3(instanceMatrix)*normal);vec4 p=instanceMatrix*vec4(position*R,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 w,n;varying float k;uniform float uD;uniform vec3 uBr;${RUINE}void main(){vec3 N=normalize(n);
        vec3 c=mix(vec3(.10,.068,.048),vec3(.2,.085,.045),step(.72,k))*(.25+.75*max(dot(N,normalize(vec3(.2,.9,-.35))),0.))*(.6+.8*k);
        c+=vec3(.0039,.1456,.1186)*exp(-length(w-vec3(0.,30.,4.))*.07);float d=length(cameraPosition-w)*uD;gl_FragColor=vec4(mix(uBr,c+onde(w),exp(-d*d)),1.);}`}),n);
    for(let i=0;i<n;i++){const b=ilots[Math.floor(al2()*ilots.length)],auto=al2()<.05,r=al2()**2.2;let x=b[0]+(al2()-.5)*38,z=b[1]+(al2()-.5)*38;
      if(auto){o.position.set(b[0]+20+(al2()-.5)*6,.7,z);o.scale.set(1.9,1.3,4.2);o.rotation.set((al2()-.5)*.4,(al2()-.5)*1.6,al2()<.3?3.1:(al2()-.5)*.5)}
      else{const pres=Math.max(0,1-Math.hypot(x-b[0],z-b[1])/19);o.position.set(x,.2+pres*3.2*al2(),z);o.scale.set(.5+r*4.2,.3+al2()*1.1,.5+al2()*2.2);o.rotation.set((al2()-.5)*1.3,al2()*6.3,(al2()-.5)*1.3)}
      if(Math.abs(x)<9&&z>-24&&z<2)o.position.x+=20;
      o.updateMatrix();im.setMatrixAt(i,o.matrix)}
    im.frustumCulled=false;apres.add(im)}
  // panneaux toujours face à la caméra
  const panneaux=(n,remplir,uniforms,vs,fs,ordre)=>{const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.attributes.position=b.attributes.position;
    const l=[...Array(n)].map((_,i)=>remplir(i)).sort((a,b)=>a.z-b.z),a=new Float32Array(n*4);l.forEach((e,i)=>a.set(e.a,i*4));g.setAttribute("a",new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
    const m=new T.Mesh(g,new T.ShaderMaterial({...melange,depthWrite:false,uniforms:{...uv,...uniforms},vertexShader:"attribute vec4 a;varying vec2 q;varying vec4 k;uniform float uT;"+RUINE+vs,fragmentShader:"varying vec2 q;varying vec4 k;uniform float uT;uniform vec3 uBr;"+BRUIT+fs}));
    m.frustumCulled=false;m.renderOrder=ordre;apres.add(m);return m};
  // incendies
  panneaux(petit?26:46,()=>{const b=ilots[Math.floor(al2()*ilots.length)],z=b[1]+(al2()-.5)*30;return{z,a:[b[0]+(al2()-.5)*30,z,2.5+al2()**2*7,al2()]}},{},
    `void main(){vec3 c=vec3(a.x,a.z*.42,a.y);float R=ruine(c);q=position.xy;k=vec4(a.w,R,a.z,0.);vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*vec2(a.z*.8,a.z*1.15)*R;gl_Position=projectionMatrix*v;}`,
    `void main(){vec2 p=q*2.;float y=p.y*.5+.5,n=bruit(vec3(p.x*2.2,p.y*1.7-uT*2.4,k.x*40.+uT*.5))*.65+bruit(vec3(p.x*5.,p.y*3.4-uT*4.,k.x*70.))*.35;
      float d=(1.-abs(p.x)*(1.1+y*1.5))-y*.75+(n-.5)*1.25,f=smoothstep(.0,.55,d)*smoothstep(0.,.12,y)*smoothstep(1.,.7,y);
      gl_FragColor=vec4(mix(vec3(1.5,.28,.03),vec3(3.2,1.7,.55),smoothstep(.35,.9,d))*f*k.y*.8,0.);}`,12);
  // le champignon : k.x = type (0 chapeau, 1 pied, 2 base, 3 boule de feu)
  const nuke={uS:{value:-1},uAl:{value:1}},NC=petit?140:270;
  panneaux(NC+1,i=>{if(i===NC)return{z:9,a:[0,0,3,0]};const t=i%20<10?0:i%20<17?1:2,an=al2()*6.283;return{z:Math.sin(an),a:[an,al2(),t,al2()]}},nuke,
    `uniform float uS;void main(){float s=max(uS,0.),Y=58.+82.*(1.-exp(-s*.36)),R=9.+34.*(1.-exp(-s*.38)),r=9.+13.*(1.-exp(-s*.5)),t=a.z,S;vec3 c;
      if(t<.5){float f=a.y*6.283-s*.55,e=.3+.7*sqrt(a.w);c=vec3(cos(a.x)*(R*e+cos(f)*r*.85),Y+sin(f)*r*.72+(1.-e*e)*20.,sin(a.x)*(R*e+cos(f)*r*.85));S=r*2.05*(.7+.5*fract(a.w*7.));}
      else if(t<1.5){float y=fract(a.y+s*.045),e=7.+17.*pow(1.-y,4.)+13.*pow(y,4.),m=smoothstep(.5,2.2,s-y*.9);e*=.45+.55*m;c=vec3(cos(a.x+s*.2)*e,y*(Y-4.),sin(a.x+s*.2)*e);S=(21.+12.*a.w)*m;}
      else if(t<2.5){float e=16.+74.*(1.-exp(-s*.45));e*=.5+.5*a.y;c=vec3(cos(a.x)*e,6.+8.*a.w,sin(a.x)*e);S=(18.+16.*a.w)*smoothstep(.4,2.,s);}
      else{c=vec3(0.,Y,0.);S=110.+230.*(1.-exp(-s*2.));}
      c.xz+=uE;k=vec4(t,a.w,s,c.y/Y);q=position.xy;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*S*step(0.,uS);gl_Position=projectionMatrix*v;}`,
    `uniform float uS,uAl;void main(){vec2 p=q*2.;float r=length(p),s=k.z;
      if(k.x>2.5){float g=pow(max(0.,1.-r),2.2)*exp(-s*.55);gl_FragColor=vec4(vec3(5.,2.4,.8)*g*uAl,0.);return;}
      vec3 e=vec3(p*1.5+k.y*30.,k.y*9.+s*.12);float n=bruit(e)*.5+bruit(e*2.1)*.27+bruit(e*4.4)*.15+bruit(e*9.)*.08;
      float d=smoothstep(.3,.62,n+(1.-r)*.6-.2)*smoothstep(1.,.6,r);
      float lu=clamp(.45+p.y*.45-p.x*.2+(n-.5)*1.3,0.,1.3),ch=exp(-s*.2);
      vec3 fumee=mix(vec3(.03,.017,.012),vec3(.52,.33,.21),lu*lu*.6+lu*.4);
      vec3 feu=mix(vec3(.75,.11,.015),vec3(2.1,.95,.28),smoothstep(.42,.68,n))*(.55+ch);
      vec3 c=mix(fumee,feu,clamp(ch*1.5*smoothstep(.36,.62,n+ch*.22-p.y*.12),0.,1.));
      c=mix(c,uBr,.22*(1.-ch));float A=d*.9*uAl;gl_FragColor=vec4(c*A,A);}`,5);
  // la boule de feu : une vraie sphère qui bout, puis le nuage la recouvre
  const sphere=new T.SphereGeometry(1,petit?40:64,petit?28:44),VSB="varying vec3 n,w,o;uniform float uS;void main(){o=position;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}";
  const boum=new T.Mesh(sphere,new T.ShaderMaterial({...melange,depthWrite:false,uniforms:{uT:temps,uS:nuke.uS},vertexShader:VSB,
    fragmentShader:`varying vec3 n,w,o;uniform float uS,uT;${BRUIT}void main(){float f=max(dot(normalize(n),normalize(cameraPosition-w)),0.),s=max(uS,0.);vec3 e=o*3.2+vec3(0.,-s*.7,s*.25);float b=bruit(e)*.5+bruit(e*2.3+4.)*.3+bruit(e*5.1)*.2,c=smoothstep(.35,.68,b+.35*exp(-s*1.1));
      vec3 k=mix(vec3(.75,.1,.012),vec3(2.9,1.5,.5),c)*(.7+2.6*exp(-s*1.5));float A=smoothstep(.02,.5,f+(b-.5)*.75)*smoothstep(3.1,1.1,s+(b-.5)*1.6);gl_FragColor=vec4(k*A,A);}`}));
  boum.renderOrder=6;boum.frustumCulled=false;apres.add(boum);
  const dome=new T.Mesh(sphere,new T.ShaderMaterial({...melange,depthWrite:false,uniforms:{uA:{value:0}},vertexShader:VSB.replace("uniform float uS;",""),
    fragmentShader:"varying vec3 n,w,o;uniform float uA;void main(){float f=1.-abs(dot(normalize(n),normalize(cameraPosition-w)));float a=(pow(f,7.)*.85+pow(f,2.)*.07)*uA*smoothstep(-.02,.1,o.y);gl_FragColor=vec4(vec3(1.25,1.05,.85)*a,a*.35);}"}));
  dome.renderOrder=7;dome.frustumCulled=false;apres.add(dome);
  const anneaux=[[84,1.1,62,.55],[118,2.,88,.4]].map(([y,d,r,f])=>{const o=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({...melange,depthWrite:false,side:T.DoubleSide,uniforms:{uA:{value:0},uT:temps},
    vertexShader:"varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 q;uniform float uA,uT;${BRUIT}void main(){float r=length(q),n=bruit(vec3(q*7.,uT*.3))*.6+bruit(vec3(q*17.,uT*.4))*.4,a=smoothstep(.6,.86,r)*smoothstep(1.,.9,r)*(.35+1.1*n)*uA;gl_FragColor=vec4(vec3(1.25,1.1,.98)*a,a);}`}));
    o.position.set(EP.x,y,EP.y);o.renderOrder=8;o.userData={d,r,f};apres.add(o);return o});
  const majBoum=nk=>{const s=nk.s,ici=s>=0&&s<14;boum.visible=ici&&s<3.6;
    if(boum.visible){const r=6+30*(1-Math.exp(-s*3.2))+5*s;boum.scale.set(r,r*.94,r);boum.position.set(EP.x,58+82*(1-Math.exp(-s*.36)),EP.y)}
    const R=Math.max(0,s-.25)*88;dome.visible=ici&&R>1&&R<225;if(dome.visible){dome.scale.setScalar(R);dome.position.set(EP.x,Math.max(4,58-R*.5),EP.y);dome.material.uniforms.uA.value=Math.min(1,R/25)*Math.max(0,1-R/225)**.7}
    for(const o of anneaux){const u=s-o.userData.d;o.visible=ici&&u>0&&u<5;if(o.visible){o.scale.setScalar(18+o.userData.r*(1-Math.exp(-u*.9)));o.material.uniforms.uA.value=o.userData.f*Math.min(1,u*2.5)*Math.max(0,1-u/5)**1.5}}};
  // le mur de poussière qui court devant l'onde
  panneaux(petit?70:130,()=>{const an=.35+al2()*2.45;return{z:Math.sin(an),a:[an,al2(),al2(),al2()]}},{uAl:nuke.uAl,uPo:{value:0}},
    `void main(){float r=max(0.,uO-6.-a.y*34.),S=(12.+22.*a.z)*smoothstep(0.,50.,uO);vec3 c=vec3(cos(a.x)*r+uE.x,S*.3,sin(a.x)*r+uE.y);
      k=vec4(a.w,smoothstep(330.,170.,uO)*smoothstep(12.,50.,length(cameraPosition-c)),0.,0.);q=position.xy;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*vec2(S*1.7,S);gl_Position=projectionMatrix*v;}`,
    `uniform float uPo;void main(){vec2 p=q*2.;float r=length(p);vec3 e=vec3(p*1.7+k.x*40.,uT*.9+k.x*7.);float n=bruit(e)*.55+bruit(e*2.3)*.3+bruit(e*5.)*.15;
      float A=smoothstep(.32,.7,n+(1.-r)*.55-.2)*smoothstep(1.,.55,r)*k.y*uPo*.75;gl_FragColor=vec4(mix(vec3(.09,.05,.03),vec3(.8,.42,.2),clamp(n+p.y*.3,0.,1.))*A,A);}`,14).name="poussiere";
  const poussiere=apres.children[apres.children.length-1].material.uniforms.uPo;
  // la bombe : gros corps d'acier vert-de-gris, bandes jaunes et noires, trèfle radioactif, empennage en caisson. Le nez est vers -y
  const ogive=new T.Group();ogive.visible=false;ville.add(ogive);
  {const peau=toile(2048,1024,(g,l,h)=>{const q=(a,b)=>a+(b-a)*al2();      // haut de l'image : la queue ; bas : le nez
      g.fillStyle="#59624f";g.fillRect(0,0,l,h);
      for(let i=0;i<2600;i++){g.globalAlpha=q(.02,.11);g.fillStyle=al2()<.5?"#23281f":"#98a08a";g.fillRect(q(0,l),q(0,h),q(1,60),q(1,5))}g.globalAlpha=1;
      g.strokeStyle="#1d211a";g.lineWidth=5;for(const y of[190,430,660]){g.beginPath();g.moveTo(0,y);g.lineTo(l,y);g.stroke();g.fillStyle="#22261e";for(let x=10;x<l;x+=32)for(const d of[-15,15]){g.beginPath();g.arc(x,y+d,4,0,7);g.fill()}}
      for(let x=0;x<l;x+=l/4){g.beginPath();g.moveTo(x,190);g.lineTo(x,660);g.stroke()}
      g.fillStyle="#e2ad12";g.fillRect(0,690,l,84);g.fillStyle="#15150f";for(let x=-90;x<l;x+=l/16){g.beginPath();g.moveTo(x,774);g.lineTo(x+64,774);g.lineTo(x+148,690);g.lineTo(x+84,690);g.fill()}
      g.fillStyle="#a3231a";g.fillRect(0,905,l,119);
      for(let k=0;k<4;k++){const x=l*(k+.5)/4,y=310;g.fillStyle="#e2ad12";g.beginPath();g.arc(x,y,92,0,7);g.fill();g.fillStyle="#15150f";g.beginPath();g.arc(x,y,17,0,7);g.fill();
        for(let i=0;i<3;i++){const a=i*2.0944-Math.PI/2-.5236;g.beginPath();g.arc(x,y,78,a,a+1.0472);g.arc(x,y,28,a+1.0472,a,true);g.fill()}
        g.fillStyle="#e9e6d8";g.textAlign="center";g.font="800 104px Archivo,Arial,sans-serif";g.fillText("CPDIV6",x,560);g.font="700 40px Arial,sans-serif";g.fillText("20 KILOTONS",x,618)}
      for(let i=0;i<90;i++){g.globalAlpha=q(.05,.2);g.fillStyle="#17130e";const x=q(0,l),y=q(150,900);g.fillRect(x,y-q(20,150),q(2,7),q(20,150))}g.globalAlpha=1});
    peau.anisotropy=8;
    const acier=(o={})=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uJ:{value:J},m:{value:o.m||null},c:{value:new T.Vector3(...(o.c||[0,0,0]))},av:{value:o.m?1:0}},
      vertexShader:"varying vec3 w,n;varying vec2 v;void main(){v=uv;n=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader:`varying vec3 w,n;varying vec2 v;uniform float uJ,av;uniform vec3 c;uniform sampler2D m;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);if(dot(N,V)<0.)N=-N;vec3 b=c;if(av>.5){b=texture2D(m,v).rgb;}
        vec3 L=normalize(vec3(-.5,.72,.62));float d=max(dot(N,L),0.),sp=pow(max(dot(N,normalize(L+V)),0.),46.),f=pow(1.-max(dot(N,V),0.),3.);
        vec3 ciel=mix(vec3(.16,.13,.1),vec3(.42,.55,.66),N.y*.5+.5);
        vec3 j=b*(ciel*.85+vec3(1.75,1.6,1.35)*d)+vec3(1.6,1.5,1.3)*sp*.55+vec3(.45,.6,.7)*f*.35;
        vec3 u=b*(vec3(.2,.25,.3)+vec3(.8,.95,1.15)*d)+vec3(.5,.65,.9)*sp*.5+vec3(.02,.42,.35)*f*.5+b*vec3(.5,.28,.12)*max(-N.y,0.)*.7;
        gl_FragColor=vec4(mix(u,j,uJ),1.);}`});
    const corps=acier({m:peau}),nu=acier({c:[.075,.092,.062]}),noirA=acier({c:[.02,.022,.02]});
    pose(new T.LatheGeometry([[0,-4.6],[.5,-4.52],[1.05,-4.2],[1.55,-3.6],[1.9,-2.7],[2.05,-1.6],[2.05,.2],[1.92,1.5],[1.6,2.7],[1.2,3.7],[.95,4.4]].map(q=>new T.Vector2(...q)),48),corps,0,0,0,ogive);
    for(const y of[-1.75,.9]){const a=pose(new T.TorusGeometry(2.05,.07,8,48),nu,0,y,0,ogive);a.rotation.x=Math.PI/2}
    for(let i=0;i<4;i++){const f=pose(new T.BoxGeometry(.09,2.5,2),nu,0,4.3,0,ogive);f.rotation.y=i*Math.PI/2+Math.PI/4;f.translateZ(1.15)}
    for(let i=0;i<4;i++){const f=pose(new T.BoxGeometry(3.05,1.6,.1),i%2?nu:noirA,0,4.75,0,ogive);f.rotation.y=i*Math.PI/2;f.translateZ(1.5)}
    pose(new T.CylinderGeometry(.95,.95,.3,24),noirA,0,4.5,0,ogive);
    for(const y of[-.5,.5])pose(new T.TorusGeometry(.24,.06,8,16),noirA,0,y,2.2,ogive).rotation.y=Math.PI/2;      // anneaux d'accroche
    const fe=pose(new T.SphereGeometry(.16,10,8),new T.MeshBasicMaterial({color:new T.Color(6,.3,.15),fog:false}),0,4.75,0,ogive);ogive.userData.feu=fe}
  // toute la chute, en trois morceaux : sous l'avion, en altitude au-dessus de la ville, puis le dernier plongeon. ALT : hauteur de l'explosion
  const DEP=new T.Vector3(-20,93,-95),ALT=58,AXE=new T.Vector3(),BAS=new T.Vector3(0,-1,0),DUREE_CHUTE=5.2;
  const YC=152,ZC=168;
  const chute=(b,o)=>{if(b<1)return o.set(-20+28.5*b,94.6-1.5*b-7.5*b*b,-95-23*b);
    if(b<4.1){const u=(b-1)/3.1,q=u*u*(1.6-.6*u);y=YC+(large<1?36:0)-10,z=ZC+(large<1?64:0)-25;return o.set(12+9*q,y+(88-y)*q,z+(12-z)*q)}
    const u=(b-4.1)/1.1;return o.set(EP.x-5*(1-u),196-(196-ALT)*u**1.15,EP.y+5*(1-u))};
  const majOgive=nk=>{ogive.visible=nk.chute>=0;if(!ogive.visible)return;const b=nk.chute*DUREE_CHUTE;chute(b,ogive.position);
    const k=Math.min(1,b<1?b*b*.5:.5+(b-1)*.32);AXE.set(28.5,-1.5,-23).normalize().lerp(BAS,k);AXE.x+=.045*Math.sin(b*5.2)*k;AXE.z+=.04*Math.cos(b*4.3)*k;AXE.normalize();      // à plat dans la soute, puis elle pique du nez en se dandinant
    ogive.quaternion.setFromUnitVectors(BAS,AXE);ogive.rotateY(b*.75+.6);ogive.scale.setScalar(b<1?.62:b<4.1?1+.9*Math.max(0,(b-1)/3.1):1.9);ogive.userData.feu.visible=b%.5<.25};

  // plusieurs formes fondues en une seule : [forme, x, y, z, rx, ry, rz, sx, sy, sz, couleur]
  const fondre=(liste,ech=0)=>{const P=[],N=[],U=[],C=[],o=new T.Object3D(),k=new T.Color(),v=new T.Vector3();
    for(const[g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx,c]of liste){o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);o.updateMatrix();const q=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(o.matrix),a=q.attributes.position,n=q.attributes.normal;if(c!==undefined)k.set(c);
      for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);P.push(v.x,v.y,v.z);N.push(n.getX(i),n.getY(i),n.getZ(i));U.push((v.x+v.y*.8)*ech,(v.z+v.y*.3)*ech);C.push(k.r,k.g,k.b)}}
    const g=new T.BufferGeometry();for(const[m,t,n]of[["position",P,3],["normal",N,3],["uv",U,2],["color",C,3]])g.setAttribute(m,new T.Float32BufferAttribute(t,n));return g};
  // le planeur en mousse rouge : ailes arrondies, cockpit ouvert, grande dérive ronde. Le nez vers +z, 25 de large
  const planeur=(()=>{const L=q=>new T.LatheGeometry(q.map(a=>new T.Vector2(...a)),20).rotateX(Math.PI/2),B=(f,d,b)=>new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:14}).translate(0,0,-d/2),bo=new T.SphereGeometry(1,20,14);
    const lame=(l,a,r,f)=>{const q=new T.Shape();q.moveTo(0,a);q.bezierCurveTo(l*.45,a,l*.86,a*.72,l*.985,-f);q.bezierCurveTo(l*1.02,-f-.9,l*.8,-r*.72,l*.3,-r);q.lineTo(-l*.3,-r);q.bezierCurveTo(-l*.8,-r*.72,-l*1.02,-f-.9,-l*.985,-f);q.bezierCurveTo(-l*.86,a*.72,-l*.45,a,0,a);return q};
    const ailes=B(lame(12.4,2.7,2.5,.1),.3,.16).rotateX(Math.PI/2),pA=ailes.attributes.position;for(let i=0;i<pA.count;i++)pA.setY(i,pA.getY(i)+.0085*pA.getX(i)**2);ailes.computeVertexNormals();
    const d=new T.Shape();d.moveTo(4.2,.1);d.bezierCurveTo(2.6,.5,2.4,2.2,1.7,4.2);d.bezierCurveTo(1.2,5.9,-1.4,6.1,-2.3,4.6);d.bezierCurveTo(-2.9,3.2,-2.2,1.4,-2,-.5);d.lineTo(4.2,-.5);
    const fente=new T.Path();fente.moveTo(2.5,.55);fente.bezierCurveTo(1.5,1.25,-.1,1.35,-.9,.95);fente.bezierCurveTo(-.4,.55,1.2,.45,2.5,.55);d.holes.push(fente);
    const l=[[L([[0,-10],[.42,-9.9],[.55,-7.5],[.8,-3.5],[1.1,0],[1.3,3],[1.24,4.5],[.95,5],[0,5]])],[bo,0,-.42,6,0,0,0,1,.72,2.9],[bo,0,.72,2.4,0,0,0,.86,.95,2.9],[ailes,0,.1,1.9],[B(lame(5,1.35,1.5,.1),.26,.14).rotateX(Math.PI/2),0,.25,-8],[B(d,.3,.14).rotateY(-Math.PI/2),0,.35,-8.1]];
    for(const q of[-1,1]){l.push([new T.CylinderGeometry(.42,.42,.14,20),q*.56,.02,-5.4,0,0,Math.PI/2]);for(const[x,z,a,b]of[[q*6.2,-.35,4.4,.07],[q*4,-1.05,.07,1.4],[q*8.4,-.95,.07,1.2]])l.push([new T.BoxGeometry(a,.1,b),x,.37+.0085*x*x,z+1.9])}
    return fondre(l,.05)})();
  // sa peau dans la ville : rouge tacheté de bleu
  const rougeP=(c,t)=>{const m=pierre(c,{y:-200,h:9999});m.uniforms.c0=m.uniforms.c;delete m.uniforms.c;m.uniforms.ta={value:new T.Vector3(...t)};m.fragmentShader=m.fragmentShader.replace("uniform vec3 uBr,c;","uniform vec3 uBr,c0,ta;").replace("void main(){vec3 N","void main(){vec3 c=mix(c0,ta,smoothstep(.69,.72,bruit(q*vec3(2.3,2.3,1.8)+7.)));vec3 N");return m};

  /* ----- trois avions passent au-dessus de la ville. Le troisième, le planeur rouge du studio, prend feu, s'écrase sur le toit du studio, derrière l'enseigne, et y reste ; le premier lâche la bombe ----- */
  const CRASH=3.6,LACHE=4.6,DECRO=1.5,TOIT=new T.Vector3(-5,43.4,-8.6),VOL=new T.Vector3(28.5,-1.5,-23),avions=[];
  {const tole=pierre([.62,.68,.68],{y:-200,h:9999}),bande=pierre([.1,.62,.45],{y:-200,h:9999}),sombreA=pierre([.07,.08,.09],{y:-200,h:9999}),rg=lueur(4,.25,.2,1),vt=lueur(0,3.312,1.9158,1),feuA=lueur(4.5,1.9,.4,1);
    const helice=new T.MeshBasicMaterial({color:0x8a9491,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false,fog:false});
    const aile=(l,a,b,f,e)=>{const s=new T.Shape();s.moveTo(-l,-f);s.lineTo(0,0);s.lineTo(l,-f);s.lineTo(l,-f-b);s.lineTo(0,-a);s.lineTo(-l,-f-b);s.closePath();return new T.ExtrudeGeometry(s,{depth:e,bevelEnabled:false}).rotateX(Math.PI/2)};       // vue de dessus, le nez vers +z
    const fus=new T.LatheGeometry([[0,-9.5],[.35,-9.3],[.8,-6],[1.25,-1],[1.3,4],[1.1,6.6],[.6,8],[0,8.5]].map(q=>new T.Vector2(...q)),18).rotateX(Math.PI/2);
    for(let i=0;i<3;i++){const g=new T.Group();g.visible=false;g.rotation.order="YXZ";ville.add(g);
      if(i<2){pose(fus,tole,0,0,0,g);pose(aile(12.5,3.8,1.7,1.4,.3),tole,0,.3,3,g);pose(aile(4.6,2.1,1.2,.9,.2),tole,0,.5,-6.6,g);
      const de=new T.Shape();[[0,0],[2.6,0],[.9,3.6],[-.4,3.6]].forEach((q,k)=>de[k?"lineTo":"moveTo"](...q));de.closePath();pose(new T.ExtrudeGeometry(de,{depth:.22,bevelEnabled:false}).translate(0,0,-.11).rotateY(-Math.PI/2),bande,0,.5,-9.2,g);
      pose(new T.SphereGeometry(.85,12,8),sombreA,0,.75,5.6,g).scale.set(1,.7,1.5);
      for(const x of[-8,-4.3,4.3,8]){const z=3.1-Math.abs(x)*.11;pose(new T.CylinderGeometry(.5,.36,2.8,12).rotateX(Math.PI/2),bande,x,.05,z-.6,g);pose(new T.CircleGeometry(1.45,20),helice,x,.05,z+.95,g).userData.enVol=true}}
      else pose(planeur,rougeP([1.95,.09,.03],[.07,.2,.62]),0,0,0,g);      // celui qui s'écrase : le planeur rouge du studio
      for(const[m,x]of[[rg,-12.4],[vt,12.4]]){const f=pose(boule,m,x,.1,.6,g);f.scale.setScalar(.24);f.userData.enVol=true}
      let feu=null;if(i===2){feu=new T.Group();feu.position.set(4.3,.5,1.4);g.add(feu);pose(boule,feuA,0,0,0,feu).scale.set(.75,.75,1.5);
        const q=pose(new T.CylinderGeometry(2.4,.45,34,14,1,true).rotateX(-Math.PI/2),new T.ShaderMaterial({...melange,depthWrite:false,side:T.DoubleSide,uniforms:{uT:temps},vertexShader:"varying vec3 q;varying vec2 v;void main(){v=uv;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:`varying vec3 q;varying vec2 v;uniform float uT;${BRUIT}void main(){float y=v.y,n=bruit(vec3(q.xy*.9,q.z*.3+uT*9.))*.6+bruit(vec3(q.xy*2.,q.z*.8+uT*16.))*.4,a=smoothstep(.2,.65,n+.25-y*.35)*pow(clamp(1.-y,0.,1.),.8)*smoothstep(1.,.75,y);
            vec3 c=mix(vec3(3.4,1.5,.3),vec3(.05,.045,.045),smoothstep(.0,.3,y+n*.12));gl_FragColor=vec4(c*a*.8,a*.8);}`}),0,0,-17,feu);q.renderOrder=7}
      avions.push({g,feu,dec:new T.Vector3(...[[0,0,0],[-27,6,-7],[13,-7,17]][i])})}}
  // l'épave : le même planeur, le nez planté dans le toit du studio
  const epave=new T.Group();epave.rotation.order="YXZ";epave.visible=false;ville.add(epave);let tCrash=null;const brulee=rougeP([.62,.075,.05],[.05,.09,.22]);      // mousse roussie : l'enseigne reste lisible devant
  avions[2].g.children.forEach(o=>{if(o===avions[2].feu||o.userData.enVol)return;const c=o.clone();if(o.material===avions[2].g.children[0].material)c.material=brulee;epave.add(c)});
  // l'enseigne après le crash : le C tient, le P a des faux contacts, le 6, à moitié décroché, bascule dans le vide
  const hasT=(n,k)=>{const v=Math.sin(n*127.1+k*311.7)*43758.5453;return v-Math.floor(v)},pivot=new T.Vector3(),attache=new T.Vector3();
  const majEnseigne=(q,t,neon,allume)=>enseigne.children.forEach((o,i)=>{
    let l=1;
    if(q>=0){const c=hasT(Math.floor(t*11),i),lent=hasT(Math.floor(t*1.1),i+5);
      if(q<1.3)l=c>.5?1.5:.08;                                   // le choc : tout saute
      else if(i===0)l=lent>.8&&c>.45?.3:1;
      else if(i===1)l=lent>.45?(c>.5?.95:.1):.8;
      else l=lent>.62?(c>.6?1.1:.07):.42+.08*Math.sin(t*9)}
    o.material.color.setRGB(...NEON.map((c,k)=>c*neon*l*allume+ETEINT[k]*(1-allume)));
    if(q<0){o.position.set(0,0,0);o.rotation.set(0,0,0);return}
    const b=o.geometry.boundingBox,k=1-Math.exp(-q*2.4)*Math.cos(q*6.5),h=i===2;
    o.rotation.z=h?-.44*k+.02*Math.sin(t*1.3):(i?-.09:.05)*k;
    attache.set(h?b.min.x:(b.min.x+b.max.x)/2,b.min.y,0);pivot.copy(attache).applyAxisAngle(AXEZ,o.rotation.z);
    const av=Math.min(1,q*3);o.position.copy(attache).sub(pivot);if(h){o.position.y-=.7*av;o.position.x+=.45*av;o.position.z=.8*av}});
  const AXEZ=new T.Vector3(0,0,1);
  const poserEpave=q=>{const k=1-(1-Math.min(1,q/.75))**3;epave.position.set(-5+5.2*k,43.4-1.2*k,-8.6+1.4*k);epave.rotation.set(.5-.17*k+.05*Math.sin(q*22)*Math.exp(-q*4),1.27,-.2-.04*Math.sin(q*17)*Math.exp(-q*4))};
  // l'explosion sur le toit, puis un filet de fumée qui reste
  const choc={uK:{value:-1}},fumeeT=panneaux(petit?46:84,i=>{const t=i%5<2?0:1;return{z:al2(),a:[al2()*6.283,al2(),t,al2()]}},choc,
    `uniform float uK;void main(){float s=max(uK,0.),S,v;vec3 c=vec3(5.,40.,-6.);float calme=smoothstep(3.5,8.,s);
      if(a.z<.5){float e=a.y*2.-.6,r=sqrt(max(0.,1.-e*e));c+=vec3(cos(a.x)*r,e,sin(a.x)*r)*(2.+9.*a.w)*(1.-exp(-s*3.))+vec3(0.,s*2.2,0.);S=(5.+7.*a.w)*(1.-exp(-s*7.));v=exp(-s*(.7+a.w*.6));}
      else{float f=s*.2-a.y*1.1,y=fract(f);v=step(0.,f)*smoothstep(0.,.08,y)*pow(1.-y,.7);c+=vec3(y*y*20.+cos(a.x)*(.6+3.*y),y*mix(38.,24.,calme),sin(a.x)*(.6+3.*y));S=(3.+13.*y)*mix(1.,.5,calme);v*=mix(1.,.55,calme);}
      k=vec4(a.z,a.w,s,v);q=position.xy;vec4 p=viewMatrix*vec4(c,1.);p.xy+=position.xy*S*step(0.,uK);gl_Position=projectionMatrix*p;}`,
    `uniform float uK;void main(){vec2 p=q*2.;float r=length(p);if(r>1.||k.w<.01)discard;vec3 e=vec3(p*1.6+k.y*30.,k.y*9.+k.z*.6);float n=bruit(e)*.55+bruit(e*2.2)*.3+bruit(e*4.6)*.15,d=smoothstep(.3,.62,n+(1.-r)*.6-.2)*smoothstep(1.,.6,r);
      vec3 fu=mix(vec3(.022,.02,.02),vec3(.17,.15,.14),clamp(.45+p.y*.45+(n-.5)*1.2,0.,1.)),fe=mix(vec3(1.4,.25,.03),vec3(4.2,2.3,.7),smoothstep(.4,.75,n+(1.-r)*.2));
      float ch=k.x<.5?smoothstep(.12,.6,k.w):0.;float A=d*(k.x<.5?smoothstep(0.,.3,k.w):k.w*.85);gl_FragColor=vec4(mix(fu,fe,ch)*A,A*(1.-ch*.35));}`,8);
  ville.add(fumeeT);fumeeT.visible=false;
  const posA=new T.Vector3(),posB=new T.Vector3();
  const surRoute=(a,i,s,o)=>{                       // où est l'avion i, s secondes après le clic
    o.copy(VOL).multiplyScalar(s-LACHE).add(DEP).add(a.dec);if(i===0)o.y+=3.5;
    if(i===2&&s>DECRO){const D=CRASH-DECRO,u=(s-DECRO)/D,u2=u*u,u3=u2*u;posB.copy(VOL).multiplyScalar(DECRO-LACHE).add(DEP).add(a.dec);
      o.set(0,0,0).addScaledVector(posB,2*u3-3*u2+1).addScaledVector(VOL,(u3-2*u2+u)*D).addScaledVector(TOIT,3*u2-2*u3);o.x+=(u3-u2)*105;o.y+=(u3-u2)*-62;o.z+=(u3-u2)*30}      // il arrive par la gauche et pique sur notre toit
    return o};
  const vole=(nk,t)=>{const s=nk.vol,ici=s>=0&&s<13;
    avions.forEach((a,i)=>{a.g.visible=ici&&nk.plan!==2&&nk.s<.3&&(i<2||s<CRASH);if(!a.g.visible)return;surRoute(a,i,s,posA);a.g.position.copy(posA);surRoute(a,i,Math.min(s+.05,i===2?CRASH+.05:99),dec);ville.localToWorld(dec);a.g.lookAt(dec);
      const u=i===2?Math.max(0,s-DECRO):0;a.g.rotateZ(.05*Math.sin(s*1.7+i*2)-(i===2?.5*Math.sin(Math.min(1,u/(CRASH-DECRO))*Math.PI)+u*u*.045:0));if(a.feu)a.feu.visible=s>.9});
    if(s>=CRASH)tCrash=t-(s-CRASH);      // une fois tombé, il ne bouge plus : ni la bombe ni la reconstruction ne l'enlèvent
    const q=tCrash===null?-1:t-tCrash;choc.uK.value=q;fumeeT.visible=epave.visible=q>=0;brulure.value=q<0?0:1;if(q>=0)poserEpave(q);const al=J?nk.ciel:1;majEnseigne(q,t,nk.neon,al);arete.uniforms.c.value.set(...ARETE.map((c,k)=>c*al+ETEINT[k]*.7*(1-al)));
    if(s>=CRASH&&s<CRASH+1.6)nk.secousse+=.55*Math.exp(-(s-CRASH)*2.6)};

  /* ================= STUDIO ================= */
  const st=new T.Group();st.position.y=YE;scene.add(st);
  const mat=(c,r=.6,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:.55,fog:false,...o});
  const noir=mat(0x191e1e,.55,.2),metal=mat(0xc2c9c7,.26,1,{envMapIntensity:1.5}),sombre=mat(0x0c1110,.4,.5),bois=mat(0x6b4a35,.55),lum=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b),fog:false});
  const bleu=lum(0,.1288,.1073),plafond=lum(.16,.12,.08),blanc=lum(2.6,2.6,3),chaud=lum(4.2,2,.75);
  const mets=(g,m,x,y,z,p=st)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const bx=(l,h,p,m,x,y,z,q)=>mets(new T.BoxGeometry(l,h,p),m,x,y,z,q),cy=(r,h,m,x,y,z,q,r2=r,n=40)=>mets(new T.CylinderGeometry(r,r2,h,n),m,x,y,z,q);
  const serie=(g,m,liste,p=st)=>{const im=new T.InstancedMesh(g,m,liste.length),o=new T.Object3D(),c=new T.Color();
    liste.forEach((e,i)=>{o.position.set(...e.p);o.scale.set(...(e.s||[1,1,1]));o.rotation.set(...(e.r||[0,0,0]));o.updateMatrix();im.setMatrixAt(i,o.matrix);if(e.c)im.setColorAt(i,c.set(e.c))});im.frustumCulled=false;p.add(im);return im};
  // coque : la vraie pièce. Mur en vieilles pierres, carreaux bleus et blancs, sol beige, poutres et voûtains en brique
  const image=(src,c,m=T.RepeatWrapping)=>{const t=toile(2,2,g=>{g.fillStyle=c;g.fillRect(0,0,2,2)}),i=new Image();t.wrapS=t.wrapT=m;i.onload=()=>{t.dispose();t.image=i;t.needsUpdate=true};i.src=src;return t};
  let g3=77;const al3=()=>{g3=(g3*16807)%2147483647;return g3/2147483647};
  const HT=1.62,CR=.34,tPi=image("images/pierre.webp","#8a7354",T.MirroredRepeatWrapping),tCa=image("images/carreaux.webp","#dcd6d2");
  const mPi=mat(0xffffff,.95,0,{map:tPi,envMapIntensity:.3,emissive:0xffffff,emissiveMap:tPi,emissiveIntensity:.3}),mCa=mat(0xf4f4f6,.28,0,{map:tCa,envMapIntensity:.6,emissive:0xdfe6ff,emissiveMap:tCa,emissiveIntensity:.16}),mBl=mat(0x22366b,.25,.05,{envMapIntensity:.8});
  const tSol=toile(1024,1024,g=>{g.fillStyle="#7d6655";g.fillRect(0,0,1024,1024);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=al3()*20;g.fillStyle=`rgb(${176+v},${150+v},${126+v})`;g.fillRect(i*256+3,j*256+3,250,250);for(let k=0;k<34;k++){g.fillStyle=k%3?"rgba(110,80,60,.06)":"rgba(255,240,220,.06)";g.beginPath();g.arc(i*256+3+al3()*250,j*256+3+al3()*250,al3()*30,0,7);g.fill()}}});tSol.wrapS=tSol.wrapT=T.RepeatWrapping;tSol.repeat.set(11.4/1.76,10/1.76);
  mets(new T.PlaneGeometry(11.4,10),mat(0xffffff,.3,0,{map:tSol,envMapIntensity:.6}),0,.01,-5).rotation.x=-Math.PI/2;
  const mur=mat(0x2a2119,.95);
  bx(.1,HE,10,mur,-5.65,HE/2,-5);bx(.1,HE,10,mur,5.65,HE/2,-5);bx(11.4,HE,.1,mur,0,HE/2,-9.95);bx(11.4,.1,10,mat(0x1c120c,.95),0,HE,-5);
  for(const s of[-1,1])bx(.8,HE,.06,mur,s*5.23,HE/2,-.35);
  const pan2=(l,x,z,r,d=0)=>{const G=new T.Group();G.position.set(x,0,z);G.rotation.y=r;st.add(G);const H=HE-HT,uv=(g,a,b,o,d)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*a+d,u.getY(i)*b+o);return g};
    mets(uv(new T.PlaneGeometry(l,H),l/8,H/2.17,.02,d),mPi,0,HT+H/2,0,G);mets(uv(new T.PlaneGeometry(l,HT-.24),l/(2*CR),(HT-.24)/(2*CR),.5,0),mCa,0,.12+(HT-.24)/2,.01,G);
    const n=Math.round(l/CR),e=l/n,b=[];for(let i=0;i<n;i++)for(const[y,h]of[[HT-.06,.11],[.06,.12]])b.push({p:[-l/2+e*(i+.5),y,.015],s:[e-.008,h,.04]});serie(boiteU,mBl,b,G)};
  pan2(11.3,0,-9.74,0,-.231);pan2(9.6,-5.595,-5,Math.PI/2,.37);pan2(9.6,5.595,-5,-Math.PI/2,.71);pan2(.8,-5.23,-.385,Math.PI);pan2(.8,5.23,-.385,Math.PI);
  {const tBo=toile(256,1024,(g,W,H)=>{g.fillStyle="#6d4122";g.fillRect(0,0,W,H);for(let i=0;i<240;i++){g.strokeStyle=al3()>.5?"rgba(30,14,5,.3)":"rgba(170,105,58,.22)";g.lineWidth=1+al3()*4;const x=al3()*W;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+14*(al3()-.5),H*.3,x+30*(al3()-.5),H*.7,x+8,H);g.stroke()}});
    const tBr=toile(512,1024,(g,W,H)=>{g.fillStyle="#b98a69";g.fillRect(0,0,W,H);for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const v=al3()*34;g.fillStyle=`rgb(${158+v|0},${80+v*.7|0},${48+v*.5|0})`;g.fillRect(i*128+(j%2)*64+3,j*128+3,122,122)}});tBr.wrapS=tBr.wrapT=T.RepeatWrapping;tBr.repeat.set(1,7);
    const N=13,E=11.3/N,Y=HE-.23,po=[],vo=[];for(let i=0;i<=N;i++)po.push({p:[-5.65+i*E,Y,-5]});for(let i=0;i<N;i++)vo.push({p:[-5.65+(i+.5)*E,Y+.03,-5]});
    const gP=new T.CylinderGeometry(.1,.112,9.5,14,1).rotateX(Math.PI/2),gV=new T.PlaneGeometry(E-.1,9.5,12,1),a=gV.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,-.13*(1-(a.getX(i)/((E-.1)/2))**2));gV.rotateX(Math.PI/2);gV.computeVertexNormals();
    serie(gP,mat(0xffffff,.85,0,{map:tBo,emissive:0xffffff,emissiveMap:tBo,emissiveIntensity:.06}),po);serie(gV,mat(0xffffff,.92,0,{map:tBr,side:T.DoubleSide,emissive:0xffffff,emissiveMap:tBr,emissiveIntensity:.1}),vo)}
  // lueurs (ajoutées) et ombres de contact (assombries), sans lumière en plus à calculer
  const tRond=toile(128,128,g=>{const d=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=8;i++)d.addColorStop(i/8,`rgba(255,255,255,${(1-i/8)**2})`);g.fillStyle=d;g.fillRect(0,0,128,128)});
  const tache=(c,o,l,h,x,y,z,rx=0,ry=0,q=st)=>{const m=mets(new T.PlaneGeometry(l,h),new T.MeshBasicMaterial({map:tRond,color:c,opacity:o,transparent:true,depthWrite:false,fog:false,blending:c?T.AdditiveBlending:T.NormalBlending}),x,y,z,q);m.rotation.set(rx,ry,0);m.renderOrder=1;return m},ombre=(l,p,x,z,o=.6)=>tache(0,o,l,p,x,.016,z,-Math.PI/2);
  // les meubles de la vraie pièce : tout ce qui est uni est fondu en un seul objet par meuble
  const vrai=(f,x,y,z,k=1,ry=0,parent=st)=>{const R=new T.Group(),tas=[[],[]],uni=(c,m)=>({uni:new T.Color(c),m:m>.5?1:0});
    const matV=(c,r=.6,m=0,o={})=>Object.keys(o).some(k=>k!=="envMapIntensity")?mat(c,r,m,o):uni(c,m);
    const metsV=(g,m,a=0,b=0,c=0,p=R)=>{const o=m.isMaterial?new T.Mesh(g,m):new T.Object3D();o.position.set(a,b,c);p.add(o);if(!m.isMaterial)tas[m.m].push([o,g,m.uni]);return o};
    const groupe=(a,b,c,r=0,p=R)=>{const g=new T.Group();g.position.set(a,b,c);g.rotation.y=r;p.add(g);return g},V=a=>new T.Vector3(...a);
    const cyV=(r,h,m,a,b,c,p,r2=r,n=24)=>metsV(new T.CylinderGeometry(r,r2,h,n),m,a,b,c,p),bxV=(l,h,e,m,a,b,c,p)=>metsV(new T.BoxGeometry(l,h,e),m,a,b,c,p);
    const tige=(a,b,r,m,p=R,r2=r)=>{const A=V(a),B=V(b),d=B.clone().sub(A),o=metsV(new T.CylinderGeometry(r2,r,d.length(),12),m,0,0,0,p);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
    const cable=(l,r,m,p=R)=>metsV(new T.TubeGeometry(new T.CatmullRomCurve3(l.map(V)),36,r,5),m,0,0,0,p);
    const rondB=(l,h,r)=>{const s=new T.Shape(),x=l/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s};
    const plaque=(l,p,h,r,m,a,b,c,w)=>{const g=new T.ExtrudeGeometry(rondB(l,p,r),{depth:h,bevelEnabled:false,curveSegments:8});g.rotateX(-Math.PI/2);return metsV(g,m,a,b,c,w)};
    f({mat:matV,mets:metsV,bx:bxV,cy:cyV,groupe,tige,cable,rondB,plaque,noir:uni(0x141516,.2),metal:uni(0xb9bfbe,1),blancL:uni(0xe0dcd2,0),laiton:uni(0xb8893a,.9)});
    R.updateMatrixWorld(true);tas.forEach((l,k)=>{if(!l.length)return;const P=[],N=[],C=[],v=new T.Vector3(),n3=new T.Matrix3();for(const[o,g,c]of l){const q=g.index?g.toNonIndexed():g,a=q.attributes.position,b=q.attributes.normal;n3.getNormalMatrix(o.matrixWorld);
        for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);P.push(v.x,v.y,v.z);v.fromBufferAttribute(b,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);const e=.82+.18*v.y;C.push(c.r*e,c.g*e,c.b*e)}o.removeFromParent()}
      const g=new T.BufferGeometry();for(const[m,t]of[["position",P],["normal",N],["color",C]])g.setAttribute(m,new T.Float32BufferAttribute(t,3));R.add(new T.Mesh(g,mat(0xffffff,k?.3:.5,k?.95:.04,{vertexColors:true,envMapIntensity:k?1.3:.7})))});
    R.position.set(x,y,z);R.scale.setScalar(k);R.rotation.y=ry;parent.add(R);return R};
  // l'armoire blanche, ses peluches et le sac nounours, contre le mur de gauche
  vrai(({mat,mets,bx,cy,groupe,tige,cable,noir,metal,blancL,laiton})=>{const al2=al3;
{const g=groupe(-1.3,0,.08),w=1.5,h=2.0;bx(.56,h,w,blancL,-.29,h/2,w/2,g);bx(.62,.035,w+.05,blancL,-.29,h+.01,w/2,g);bx(.02,.09,w,mat(0xd8d4cb,.6),.002,.05,w/2,g);
  const f=mat(0xeeebe3,.42),s=mat(0xc9c5bb,.7);for(let i=0;i<3;i++){const z=w*(i+.5)/3;bx(.022,h-.16,w/3-.008,f,.004,h/2+.03,z,g);for(const[y,k]of[[1.38,1.02],[.46,.66]]){bx(.004,k,w/3-.13,s,.016,y,z,g);bx(.006,k-.012,w/3-.142,f,.0165,y,z,g)}cy(.006,.13,metal,.03,1.0,z+(i%2?-1:1)*.2,g)}
  // dessus : lampe, peluches, bouteille
  const d=groupe(-.28,h+.03,0,0,g);cy(.085,.02,metal,0,.01,.22,d);cy(.011,.3,metal,0,.16,.22,d);mets(new T.CylinderGeometry(.075,.12,.2,32,1,true),mat(0xf0e4d4,.9,0,{side:T.DoubleSide,emissive:0xffd9a8,emissiveIntensity:.12}),0,.4,.22,d);
  const pel=(x,z,e,c,c2)=>{const p=groupe(x,0,z,1.4,d),m=mat(c,1),n=mat(c2,1),S=(r,X,Y,Z,q=m,a=1,b=1,k=1)=>{const o=mets(new T.SphereGeometry(r*e,16,12),q,X*e,Y*e,Z*e,p);o.scale.set(a,b,k)};S(.13,0,.12,0,m,1,1.05,.9);S(.115,0,.31,.01);S(.055,0,.28,.1,n,1.1,.8,.8);for(const q of[-1,1]){S(.042,q*.085,.41,0);S(.05,q*.12,.17,.05,m,.8,1.5,.8);S(.055,q*.09,.04,.11,m,.9,.8,1.5);S(.012,q*.04,.335,.11,noir)}S(.016,0,.3,.15,noir)};
  pel(-.02,.95,1.05,0x6d4222,0x3b2314);pel(.1,.72,.55,0x8a5526,0xd8a868);pel(.12,.97,.6,0xd9c5cb,0xe9b9c4);mets(new T.SphereGeometry(.07,20,14),mat(0x1f5a35,.8),.08,.07,1.16,d);
  cy(.035,.2,blancL,.05,.1,1.34,d);cy(.018,.07,mat(0x8a5a30),.05,.235,1.34,d);mets(new T.SphereGeometry(.03,16,12),mat(0xc22a1c,.5),.1,.03,1.27,d);mets(new T.SphereGeometry(.028,16,12),mat(0xe0a020,.5),.1,.028,.42,d);
  // le sac nounours sombre à carreaux, ventre vert et dessin rouge
  const tis=toile(256,256,k=>{k.fillStyle='#1c2024';k.fillRect(0,0,256,256);k.strokeStyle='rgba(120,130,140,.35)';k.lineWidth=2;for(let i=0;i<9;i++){k.beginPath();k.moveTo(i*32,0);k.lineTo(i*32,256);k.moveTo(0,i*32);k.lineTo(256,i*32);k.stroke()}});
  const o=groupe(.13,1.36,.27,Math.PI/2-.35,g),m=mat(0xffffff,.95,0,{map:tis}),v=mat(0x2f5a4c,.9),r=mat(0xd0341f,.8),S=(q,X,Y,Z,M,a=1,b=1,k=1)=>{const e=mets(new T.SphereGeometry(q,24,18),M,X,Y,Z,o);e.scale.set(a,b,k);return e};
  S(.115,0,.13,0,m,1,1,.85);S(.11,0,-.1,0,m,1,1.25,.75);for(const q of[-1,1]){S(.042,q*.09,.235,-.01,m);S(.028,q*.09,.235,.022,v);S(.045,q*.12,-.05,.03,m,.8,1.7,.8);S(.055,q*.075,-.26,.05,m,1,1,1.1);const y=S(.018,q*.042,.165,.092,mat(0xe8e8e2,.6),1,.6,.4);y.rotation.z=q*-.25}
  S(.05,.0,.1,.09,v,1.15,.85,.7);S(.014,0,.125,.126,noir);bx(.055,.01,.008,r,0,.072,.122,o);S(.078,.02,-.11,.055,v,1,1.1,.5);const sg=mets(new T.TorusGeometry(.028,.011,8,24,4.4),r,.02,-.085,.098,o);sg.rotation.z=.6;mets(new T.TorusGeometry(.024,.011,8,24,4.2),r,.022,-.135,.098,o).rotation.z=3.6;
  for(const q of[-1,1])tige([q*.05,.2,-.05],[0,.62,-.09],.009,noir,o);tige([.1,1.98,.27],[.03,1.98,.27],.006,laiton,g);cable([[.03,1.7,.25],[.05,1.2,.28],[.04,.75,.3],[.05,.72,.33],[.05,1.1,.34]],.004,noir,g)}
  },-2.4,0,-9.74,1.66);
  // les lampadaires noirs à tête de laiton, qui lèchent la pierre
  vrai(({mat,mets,cy,noir})=>{for(const[x,z]of[[-4.02,-9.4],[5.2,-8.3]]){cy(.17,.03,noir,x,.015,z);cy(.018,2.9,noir,x,1.45,z);mets(new T.CylinderGeometry(.125,.035,.1,28,1,true),mat(0xc49a45,.35,.8,{side:T.DoubleSide,emissive:0xffa030,emissiveIntensity:.6}),x,2.95,z);mets(new T.CircleGeometry(.115,24),lum(4,2.3,.95),x,2.985,z).rotation.x=-Math.PI/2}},0,0,0);
  tache(0xffa04a,.5,3.6,2.9,-4.02,3.3,-9.7);tache(0xffa04a,.5,3.8,2.9,5.56,3.3,-8.3,0,-Math.PI/2);
  // la chaise pliante blanche
  vrai(({mat,mets,bx,cy,groupe,tige,plaque})=>{
{const g=groupe(0,0,0),b=mat(0xe8e2d4,.5);plaque(.36,.33,.018,.07,b,0,.63,0,g);const t=(a,c)=>tige(a,c,.011,b,g);for(const q of[-1,1]){t([q*.16,0,.2],[q*.16,.98,-.2]);t([q*.145,0,-.22],[q*.145,.63,.12])}t([-.16,.24,.1],[.16,.24,.1]);t([-.145,.2,-.11],[.145,.2,-.11]);plaque(.33,.012,.12,.004,b,0,.86,-.19,g)}

  },-2.35,0,-6.35,1.36,.75);
  for(const[l,p,x,z,o]of[[6.4,2.2,0,-7.5,.75],[1.6,3.6,-4.75,-8.2,.7],[1.7,1.7,-3.02,-7.8,.7],[1.7,1.7,3.02,-7.8,.7],[1.5,1.5,0,-5.95,.6],[1.1,1.1,-2.35,-6.35,.5],[3,1.7,-3.75,-4.9,.6],[.9,.9,3.1,-4.1,.45]])ombre(l,p,x,z,o);
  for(const[x,z,r,l]of[[0,-9.69,0,12.6],[-5.55,-5,Math.PI/2,11],[5.55,-5,-Math.PI/2,11]])tache(0,.55,l,1.5,x,HE-.05,z,0,r);

  // l'enseigne du mur : le nom du studio en néon
  const neonT=new T.MeshBasicMaterial({fog:false,transparent:true,depthWrite:false}),tN=toile(2048,700,()=>{});neonT.map=tN;
  mets(new T.PlaneGeometry(4.7,4.7*700/2048),neonT,0,3.42,-9.66);
  const ecrire=()=>{
    const g=tN.image.getContext("2d");g.clearRect(0,0,2048,700);g.textBaseline="alphabetic";g.textAlign="center";g.lineJoin=g.lineCap="round";const V="#36ceb9";
    // un tube : support sombre, halo doux, verre coloré, cœur clair
    const tube=(f,c,l=7)=>{const q=(s,w,b=0)=>{g.strokeStyle=s;g.lineWidth=w;g.shadowColor=c;g.shadowBlur=b;f()};q("#060908",l*2.6);q(c,l,34);q(c,l,12);g.shadowBlur=0;q("#ffffffa8",l*.3)};
    // STUDIO ASH en lettres western, face noire et double tube
    let z=100;g.font=z+"px Rye,serif";z=1700*100/g.measureText("STUDIO ASH").width;g.font=z+"px Rye,serif";const X=1024,Y=560;
    g.fillStyle="#0a1614";g.strokeStyle="#060908";g.lineWidth=34;g.strokeText("STUDIO ASH",X,Y);g.fillText("STUDIO ASH",X,Y);
    tube(()=>g.strokeText("STUDIO ASH",X,Y),V,7);
    // MIZAY, en petit, centré au-dessus
    const y=Y-z*.78-56;g.font="158px Rye,serif";if("letterSpacing"in g)g.letterSpacing="14px";// même lettrage que STUDIO ASH : face noire, double tube turquoise, et un cerne noir fin
    const M=()=>g.strokeText("MIZAY",X+7,y);g.strokeStyle="#060908";g.lineWidth=24;M();g.fillStyle="#0a1614";g.fillText("MIZAY",X+7,y);tube(M,V,5);if("letterSpacing"in g)g.letterSpacing="0px";
    tN.needsUpdate=true;
  };
  ecrire();document.fonts?.load?.("100px Rye","STUDIO ASH MIZAY").then(ecrire,()=>{});
  // tapis en trencadís, la mosaïque d'éclats de Gaudí
  const trencadis=toile(1024,1024,(g,W)=>{g.fillStyle="#e8e2d2";g.fillRect(0,0,W,W);const n=17,P=[],C=["#03846e","#00caa8","#47d5bd","#f4ead2","#e8833a","#d64b3a","#1f5fa8","#f2c14b"];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push([(i+(al()-.5)*.75)*W/n,(j+(al()-.5)*.75)*W/n]);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=[P[j*(n+1)+i],P[j*(n+1)+i+1],P[(j+1)*(n+1)+i+1],P[(j+1)*(n+1)+i]];
      for(const t of al()>.45?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]]){const m=[0,1].map(k=>(q[t[0]][k]+q[t[1]][k]+q[t[2]][k])/3),r=Math.hypot(m[0]-W/2,m[1]-W/2)/W;
        g.fillStyle=C[r<.12?4+Math.floor(al()*2)*3:r<.2?3:r<.36?Math.floor(al()*3):r<.41?3:Math.floor(al()*8)];g.beginPath();t.forEach((k,z)=>g[z?"lineTo":"moveTo"](m[0]+(q[k][0]-m[0])*.86,m[1]+(q[k][1]-m[1])*.86));g.fill()}}});
  mets(new T.CircleGeometry(1.35,64),mat(0xffffff,.8,0,{map:trencadis}),3.1,.02,-4.1).rotation.x=-Math.PI/2;

  // baie vitrée : quatre vitres fixes, et au milieu deux panneaux qui coulissent. Les montants tombent entre les fenêtres des autres étages
  const verre=new T.MeshStandardMaterial({color:0x315e56,roughness:.04,metalness:.9,transparent:true,opacity:.13,envMapIntensity:1.6,fog:false,side:T.DoubleSide,depthWrite:false});
  const vitre=(l,x,z,q)=>{const v=mets(new T.PlaneGeometry(l,BT-.1),verre,x,BT/2,z,q);v.renderOrder=20};
  for(const s of[-1,1]){vitre(1.66,s*2.55,-.02);vitre(BX-3.44,s*(BX+3.4)/2,-.02);for(const x of[1.7,3.4])bx(.06,BT,.12,noir,s*x,BT/2,-.02);
    bx(.09,BT-BB,.2,noir,s*(BX-.045),(BT+BB)/2,.0);bx(.05,BT-BB+.05,.05,bleu,s*(BX+.025),(BT+BB)/2,.07)}
  bx(2*BX,-BB,.2,noir,0,BB/2,-.02);bx(2*BX,.05,.3,metal,0,.0,-.02);bx(2*BX,.09,.2,noir,0,BT-.045,0);
  for(const y of[BB,BT])bx(2*BX+.1,.05,.05,bleu,0,y,.09);
  const battants=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.85,0,-.16);st.add(g);
    for(const x of[-.82,.82])bx(.05,BT-.1,.05,metal,x,BT/2,0,g);for(const y of[.06,BT-.12])bx(1.69,.05,.05,metal,0,y,0,g);
    vitre(1.6,0,0,g);bx(.03,.7,.04,metal,-s*.74,1.15,.05,g);return{g,s}});

  // bureau, console, écrans, enceintes
  const reg=new T.Group();reg.position.set(0,0,-7.5);st.add(reg);
  // un bureau noir tout simple : plateau satiné, deux pieds pleins, clavier, souris
  const con=new T.Group();con.position.set(0,.85,.12);reg.add(con);
  {const lisse=mat(0xffffff,.4,.12,{envMapIntensity:.8,map:(()=>{const t=toile(256,256,g=>{g.fillStyle='#0e0f11';g.fillRect(0,0,256,256);g.fillStyle='#1d1f23';for(let i=0;i<16;i++)for(let j=0;j<16;j++)if((i+j)%2)g.fillRect(i*16,j*16,16,16)});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);return t})()}),mate=mat(0x0e0f11,.7,.1,{envMapIntensity:.8}),touche=mat(0x24272b,.6,.1);
    const f=new T.Shape(),L=2.5,P=.66,r=.07;f.moveTo(-L+r,-P);f.lineTo(L-r,-P);f.quadraticCurveTo(L,-P,L,-P+r);f.lineTo(L,P-r);f.quadraticCurveTo(L,P,L-r,P);f.lineTo(-L+r,P);f.quadraticCurveTo(-L,P,-L,P-r);f.lineTo(-L,-P+r);f.quadraticCurveTo(-L,-P,-L+r,-P);
    const g=new T.ExtrudeGeometry(f,{depth:.055,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2});g.rotateX(-Math.PI/2);mets(g,lisse,0,.056,-.08,con);
    for(const q of[-1,1])bx(.07,.89,1.14,mate,q*2.3,-.395,-.08,con);bx(4.5,.32,.04,mate,0,-.13,-.56,con);
    bx(1.5,.006,.44,mat(0x17191c,.95),.0,.122,.3,con);bx(.74,.018,.2,mate,-.12,.134,.27,con);const t=[];for(let j=0;j<4;j++)for(let i=0;i<14;i++)t.push({p:[-.12-.325+i*.05,.146,.2+j*.046],s:[.041,.01,.037]});serie(boiteU,touche,t,con);
    const so=mets(new T.SphereGeometry(.05,20,12),mate,.4,.13,.3,con);so.scale.set(.72,.5,1.2);
    bx(4.5,.035,.4,lisse,0,.34,-.52,con);for(const x of[-2.1,-.7,.7,2.1])for(const z of[-.36,-.68])bx(.04,.2,.04,mate,x,.225,z,con);      // la tablette surélevée
    bx(4.3,.012,.014,lum(1.9,.75,4.2),0,.312,-.335,con);bx(4.3,.012,.014,lum(1.9,.75,4.2),0,.05,-.79,con);                                      // les rubans lumineux violets
    tache(0x5a24ff,.75,5.6,1.5,0,.13,-.1,-Math.PI/2,0,con);tache(0x5a24ff,.85,7,2.6,0,.1,-2.29,0,0,con);tache(0x4a1cff,.35,5.6,2.4,0,-.955+.12,.7,-Math.PI/2,0,con)
    vrai(({mat,mets,bx,cy,groupe,tige,noir,metal})=>{
{const g=groupe(0,0,0);cy(.085,.018,mat(0xd8c9a8,.2,.5),0,.01,0,g);mets(new T.SphereGeometry(.05,24,12,0,6.3,0,1.57),mat(0xe8dcc8,.1,.2,{transparent:true,opacity:.7}),0,.018,0,g);cy(.022,.03,mat(0xc0281c,.4),0,.075,0,g);cy(.007,.34,metal,0,.22,0,g);
  const pl=new T.CylinderGeometry(.07,.135,.27,64,1,true),p=pl.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.02*Math.cos(a*32);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}pl.computeVertexNormals();const o=mets(pl,new T.MeshStandardMaterial({color:0xfff0d8,emissive:0xffd59a,emissiveIntensity:1.15,side:T.DoubleSide,roughness:.9}),0,.48,0,g);o.castShadow=false;
  const ro=mat(0x4a1230,.75),fe=mat(0x24503a,.8);for(let i=0;i<8;i++){const a=i*2.4,r=.02+.02*(i%3);const q=mets(new T.IcosahedronGeometry(.032,1),i%3?ro:mat(0x6d1f3e,.7),Math.cos(a)*r+.05,.67+.035*(i%4),Math.sin(a)*r-.03,g);q.scale.y=.85}for(const q of[0,1,2])tige([.06,.5,-.08],[.03+q*.03,.66,-.04],.004,fe,g);}
    },-1.72,.36,-.52,1.5,0,con);tache(0xffb566,.6,2.6,2.4,-1.72,1.08,-2.27,0,0,con);tache(0xffb566,.3,2,1,-1.72,.37,-.4,-Math.PI/2,0,con);
    // le casque, les magazines, le petit canard, les boîtes
    vrai(({mat,mets,bx,cy,groupe,noir,metal})=>{const c=groupe(-1.72,.2,.28,.5),b=mat(0xa9a8a4,.95);for(const q of[-1,1]){cy(.075,.05,noir,q*.075,0,0,c).rotation.z=Math.PI/2;mets(new T.TorusGeometry(.055,.025,12,28),b,q*.043,0,0,c).rotation.y=Math.PI/2}const a=mets(new T.TorusGeometry(.14,.015,10,40,Math.PI),noir,0,0,-.03,c);a.rotation.x=-1.35;a.scale.x=.62;
      const m=(x,z,l,p,c,r,h=0)=>bx(l,.006,p,mat(c,.5),x,.362+h,z).rotation.y=r;m(1.2,-.5,.36,.25,0x3a3230,.1);m(1.1,-.53,.25,.1,0xe8dcc0,.12,.007);m(1.15,-.48,.21,.09,0xb8472e,.12,.012);m(1.28,-.44,.15,.1,0xd59a78,.1,.007);
      bx(.22,.02,.19,mat(0x5a1722,.6),1.62,.37,-.48);mets(new T.SphereGeometry(.034,18,14),mat(0xe8577a),1.6,.41,-.46);mets(new T.SphereGeometry(.025,18,14),mat(0xe8577a),1.6,.455,-.46);bx(.095,.053,.006,mat(0xf0cf2a),1.6,.495,-.475);bx(.24,.09,.13,noir,1.98,.402,-.5).rotation.y=.3;bx(.28,.052,.085,mat(0xb5182a),1.85,.145,.3).rotation.y=-.12;cy(.085,.09,noir,1.95,.165,.02)},0,0,0,1,0,con)}
  const ecranM=(m)=>new T.ShaderMaterial({uniforms:{uT:temps},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v;uniform float uT;${BRUIT}void main(){vec3 c=vec3(.0026,.0178,.0149);${m?`
      float k=floor(v.y*9.),y=fract(v.y*9.)-.5,x=v.x*1.+uT*.012;float b=step(.3,bruit(vec3(floor(x*7.)*3.1,k*7.,1.)));
      float a=(.12+.34*bruit(vec3(x*150.,k*5.,0.)))*(.4+.6*bruit(vec3(x*14.,k*3.,4.)))*b;vec3 t=k<3.?vec3(.005,.5128,.4161):k<6.?vec3(.2876,.6107,.5491):vec3(.0902,.5123,.4319);
      c+=t*.09*b*step(abs(y),.42);c+=t*.8*step(abs(y),a);c+=vec3(2.6)*step(abs(v.x-.42),.0012);c*=step(.03,v.x)*step(v.x,.985);`:`
      float i=floor(v.x*30.),f=fract(v.x*30.);float h=.1+.75*pow(bruit(vec3(i*.35,uT*2.6,0.)),1.5)*(1.-v.x*.45);
      c+=mix(vec3(0,1.5287,1.2339),vec3(1.7),v.y)*step(v.y,h)*step(.18,f)*step(.25,fract(v.y*26.));`}
      gl_FragColor=vec4(c,1.);}`});
  // l'écran du bas : le logo et le nom de Logic Pro
  const tL=toile(1660,660,()=>{}),logic=new T.MeshBasicMaterial({map:tL,fog:false});
  {const i=new Image(),d=()=>{const g=tL.image.getContext("2d");g.fillStyle="#0b0b0e";g.fillRect(0,0,1660,660);const f="600 176px -apple-system,'SF Pro Display','Helvetica Neue',Arial,sans-serif";g.font=f;g.textBaseline="middle";const c=380,e=56,l=g.measureText("Logic Pro").width,x=(1660-c-e-l)/2;
      if(i.naturalWidth)g.drawImage(i,x,140,c,c);g.fillStyle="#f5f5f7";g.fillText("Logic Pro",x+c+e,336);tL.needsUpdate=true};i.onload=d;d();i.src="images/logic-pro.png"}
  const ecran=(l,h,m,x,y,z,r)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=r;reg.add(g);bx(l+.06,h+.06,.05,sombre,0,0,-.03,g);mets(new T.PlaneGeometry(l,h),m?ecranM(m):logic,0,0,.001,g);bx(.2,.2,.08,noir,0,0,-.09,g)};
  cy(.034,1.6,noir,0,1.78,-.66,reg);cy(.09,.04,noir,0,1.2,-.66,reg);ecran(1.66,.66,false,0,1.47,-.5,0);ecran(1.66,.66,true,0,2.29,-.5,0);for(const y of[1.47,2.29]){for(const q of[-1,1]){bx(1.74,.014,.02,metal,0,y+q*.363,-.51,reg);bx(.014,.74,.02,metal,q*.863,y,-.51,reg)}}            // un écran en bas, un en haut
  // le bouton de rendez-vous, affiché sur l'écran du haut ; un clic nous aspire dedans (e.asp, de 0 à 1)
  const tC=toile(1660,660,()=>{}),aspire={value:0},cta=new T.Mesh(new T.PlaneGeometry(1.66,.66),new T.ShaderMaterial({transparent:true,uniforms:{uT:temps,m:{value:tC},a:aspire},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v;uniform sampler2D m;uniform float uT,a;${BRUIT}void main(){vec4 t=texture2D(m,v);float bat=.5+.5*sin(uT*2.6);vec3 c=t.rgb*t.rgb*(.82+.22*bat);float al=t.a;
      vec2 q=(v-.5)*vec2(2.515,1.);float r=length(q)+.0008,g=atan(q.y,q.x),l=log(r);                 // le tunnel : anneaux et filaments qui filent vers le centre
      float an=pow(.5+.5*sin(l*9.+uT*17.),3.),fi=bruit(vec3(cos(g)*3.+l*.6,sin(g)*3.,l*2.2+uT*5.));vec3 tu=mix(vec3(0,.1781,.1442),vec3(.1204,1.5449,1.2735),an*fi*1.5)+vec3(1.0446,2.1657,1.9521)*smoothstep(.72,.9,fi)*an+vec3(1.5135,2.5686,2.3677)*exp(-r*r*900.);
      float k=smoothstep(.02,.4,a)*smoothstep(-.1,.0,a*1.6-r);gl_FragColor=vec4(mix(c,tu,k),mix(al,1.,k));}`}));
  cta.position.set(0,2.29,-.496);cta.renderOrder=3;reg.add(cta);
  const ecrireCta=()=>{const g=tC.image.getContext("2d"),t=typeof dit==="function"?[dit("reserverSession"),dit("ouvrirCal")]:["Book a session","Open the calendar"];g.clearRect(0,0,1660,660);g.fillStyle="rgba(0,15,12,.86)";g.fillRect(0,0,1660,660);
    g.textAlign="center";g.textBaseline="middle";let f=128;do{g.font=`700 ${f}px "Albert Sans",Arial,sans-serif`;f-=4}while(g.measureText(t[0]).width>1080);const L=g.measureText(t[0]).width+190;
    g.shadowColor="#009b86";g.shadowBlur=50;g.fillStyle="#36ceb9";g.beginPath();g.roundRect(830-L/2,150,L,232,116);g.fill();g.shadowBlur=0;g.fillStyle="#00201c";g.fillText(t[0],830,272);
    g.font='600 74px "Albert Sans",Arial,sans-serif';g.fillStyle="#e6fbf8";g.fillText(t[1],830,492);tC.needsUpdate=true};
  ecrireCta();document.fonts?.load?.('700 100px "Albert Sans"').then(ecrireCta,()=>{});addEventListener("langue",ecrireCta);
  // où tombe l'écran sur la page, en pixels ; null s'il n'est pas bien en vue
  const coin=new T.Vector3(),zoneCta=(p,L,H)=>{if(p<.562||p>.9)return null;let a=1e9,b=1e9,c=-1e9,d=-1e9;
    for(const x of[-.83,.83])for(const y of[-.33,.33]){coin.set(x,y,0);cta.localToWorld(coin);coin.project(cam);if(coin.z>1)return null;const X=(coin.x+1)/2*L,Y=(1-coin.y)/2*H;a=Math.min(a,X);b=Math.min(b,Y);c=Math.max(c,X);d=Math.max(d,Y)}
    return a>-20&&c<L+20&&b>40&&d<H&&c-a>90?[a,b,c-a,d-b]:null};
  // posés sur le bureau : MacBook, carte son Focusrite rouge, cendrier
  const aluM=mat(0xaeb4b8,.34,.85,{envMapIntensity:1.25}),plume=new T.Group();
  {const m=new T.Group();m.position.set(-1.02,.128,.1);m.rotation.y=.16;m.scale.setScalar(1.55);con.add(m);
    const coin=(l,h,q,e)=>{const s=new T.Shape(),x=l/2,y=h/2;s.moveTo(-x+q,-y);s.lineTo(x-q,-y);s.quadraticCurveTo(x,-y,x,-y+q);s.lineTo(x,y-q);s.quadraticCurveTo(x,y,x-q,y);s.lineTo(-x+q,y);s.quadraticCurveTo(-x,y,-x,y-q);s.lineTo(-x,-y+q);s.quadraticCurveTo(-x,-y,-x+q,-y);return new T.ExtrudeGeometry(s,{depth:e,bevelEnabled:false})};
    const b=mets(coin(.36,.25,.014,.013),aluM,0,0,0,m);b.rotation.x=-Math.PI/2;
    const cl=toile(1024,712,(g,W,H)=>{g.fillStyle="#aeb4b8";g.fillRect(0,0,W,H);g.fillStyle="#0c0d0e";g.fillRect(92,52,840,350);g.fillStyle="#24272a";for(let j=0;j<6;j++){let n=j===5?8:14,x=100;const h=j?54:34,y=j?98+(j-1)*60:58;for(let i=0;i<n;i++){const l=j===5&&i===3?296:j===5?66:51;g.fillRect(x,y,l,h);x+=l+8.4}}
      g.strokeStyle="#8d9499";g.lineWidth=3;g.strokeRect(330,436,364,236);g.fillStyle="#7d8387";for(let y=60;y<400;y+=12)for(const x of[34,48,62,962,976,990]){g.fillRect(x,y,4,4)}});
    mets(new T.PlaneGeometry(.35,.243),mat(0xffffff,.45,.3,{map:cl}),0,.0136,0,m).rotation.x=-Math.PI/2;
    const c=new T.Group();c.position.set(0,.013,-.122);c.rotation.x=-.32;m.add(c);mets(coin(.36,.245,.014,.007),aluM,0,.1225,-.007,c);bx(.352,.237,.001,sombre,0,.1225,.0006,c);
    mets(new T.PlaneGeometry(.338,.215),ecranM(true),0,.126,.0016,c);bx(.03,.006,.001,sombre,0,.231,.0017,c)}
  {const f=new T.Group();f.position.set(1.16,.122,.16);f.rotation.y=-.14;f.scale.setScalar(1.35);con.add(f);
    const ro=mat(0xc3121c,.36,.45,{envMapIntensity:1.2,emissive:0x3a0205,emissiveIntensity:.7});bx(.4,.11,.24,ro,0,.055,0,f);
    const av=toile(1024,256,(g,W,H)=>{g.fillStyle="#0b0c0d";g.fillRect(0,0,W,H);g.fillStyle="#f2f2f2";g.font="700 44px Albert Sans,Arial,sans-serif";g.fillText("Focusrite",34,58);g.font="500 30px Albert Sans,Arial,sans-serif";g.fillStyle="#d8222c";g.fillText("SCARLETT 2i2",34,236);g.fillStyle="#cfd5d8";g.font="500 24px Albert Sans,Arial,sans-serif";g.fillText("48V",432,60);g.fillText("INST",432,120);g.fillText("AIR",432,180);g.fillText("MONITOR",672,236)});
    mets(new T.PlaneGeometry(.384,.096),mat(0xffffff,.5,.1,{map:av,emissive:0xffffff,emissiveMap:av,emissiveIntensity:.35}),0,.055,.1212,f);
    const rond=(x,q,e,m)=>{const c=cy(q,e,m,x,.055,.121+e/2,f);c.rotation.x=Math.PI/2;return c};
    for(const x of[-.115,.0]){rond(x-.022,.021,.006,metal);rond(x-.022,.013,.0075,sombre);rond(x+.026,.012,.02,noir);const h=mets(new T.TorusGeometry(.0165,.0026,8,32),lum(0,1.4389,1.1648),x+.026,.055,.1225,f)}
    rond(.1,.024,.026,noir);mets(new T.TorusGeometry(.028,.002,8,32),metal,.1,.055,.1225,f);rond(.158,.013,.006,metal);rond(.158,.007,.0075,sombre);bx(.004,.016,.002,blanc,.1,.066,.148,f)}
  const braise=lum(3,.7,.12),joint=new T.Group();
  {const c=new T.Group();c.position.set(.67,.122,.3);con.add(c);
    const pr=[[0,.0],[.115,.0],[.135,.02],[.142,.058],[.132,.062],[.112,.03],[.09,.02],[0,.018]].map(q=>new T.Vector2(...q));mets(new T.LatheGeometry(pr,56),mat(0x252c2b,.12,.1,{envMapIntensity:1.8,side:T.DoubleSide}),0,0,0,c);
    const fe=toile(256,256,g=>{g.clearRect(0,0,256,256);g.translate(128,168);g.fillStyle="#4fae4a";for(const[a,l]of[[0,120],[.62,104],[-.62,104],[1.22,78],[-1.22,78],[1.85,46],[-1.85,46]]){g.save();g.rotate(a);g.beginPath();g.moveTo(0,0);for(let i=1;i<=6;i++)g.lineTo(l*.13*Math.sin(i/6*2.6)+(i%2?3:0),-l*i/6.5);g.lineTo(0,-l);for(let i=6;i>0;i--)g.lineTo(-l*.13*Math.sin(i/6*2.6)-(i%2?3:0),-l*i/6.5);g.fill();g.restore()}g.fillRect(-2,0,4,44)});
    mets(new T.PlaneGeometry(.15,.15),mat(0xffffff,.6,0,{map:fe,transparent:true,depthWrite:false}),0,.0215,0,c).rotation.x=-Math.PI/2;
    const ce=mat(0x8b8a86,1);for(let i=0;i<16;i++){const a=al2()*6.3,q=.03+al2()*.055,o=mets(new T.IcosahedronGeometry(.005+al2()*.007,0),ce,Math.cos(a)*q,.026,Math.sin(a)*q,c);o.scale.y=.5}
    // le joint, dans la main de l'ingé son, au-dessus du cendrier : filtre, papier, cendre et braise
    const j=joint;const t=(r1,r2,h,m,x)=>{const o=mets(new T.CylinderGeometry(r1,r2,h,18),m,x,0,0,j);o.rotation.z=Math.PI/2;return o};
    t(.0085,.0095,.045,mat(0xd9b98a,.9),.128);t(.0095,.0155,.15,mat(0xf1ead9,.95,0,{emissive:0x3a362e}),.031);t(.0155,.015,.012,braise,-.049);t(.015,.009,.02,ce,-.064);
    // la fumée
    st.add(plume);const fu=new T.Mesh(new T.PlaneGeometry(.24,.62),new T.ShaderMaterial({...melange,depthWrite:false,side:T.DoubleSide,uniforms:{uT:temps},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`varying vec2 v;uniform float uT;${BRUIT}void main(){float y=clamp(v.y,0.,1.),x=(v.x-.5)+(bruit(vec3(y*3.-uT*.35,2.,uT*.12))-.5)*.75*y;float l=.018+.1*y,a=exp(-x*x/(l*l))*smoothstep(0.,.04,y)*pow(1.-y,1.4);
        a*=.35+.9*bruit(vec3(x*9.,y*6.-uT*.6,uT*.15));gl_FragColor=vec4(vec3(.66,.64,.7)*a*.5,a*.3);}`}));fu.position.y=.31;fu.renderOrder=9;plume.add(fu)}

  // Focal Alpha 80 Evo : tweeter alu à dôme inversé, cône Slatefiber gris-bleu, grand évent en bas
  const arrondi=(l,h,r)=>{const s=new T.Shape(),x=l/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s};
  const extr=(f,p)=>new T.ExtrudeGeometry(f,{depth:p,bevelEnabled:false,curveSegments:10});
  const fNoir=mat(0x2b2e30,.62,.15,{envMapIntensity:.9}),fMat=mat(0x101213,.5,.2,{envMapIntensity:.8}),fCaou=mat(0x1b1d1f,.38,.05,{envMapIntensity:1}),alu=mat(0xdfe6e8,.22,.95,{envMapIntensity:1.8});
  const ardoise=toile(512,512,(g,W)=>{g.fillStyle="#7f95a3";g.fillRect(0,0,W,W);for(let i=0;i<5200;i++){const x=al2()*W,y=al2()*W,a=al2()*6.3,l=6+al2()*22;g.strokeStyle=al2()>.5?"rgba(205,222,232,.22)":"rgba(34,52,66,.24)";g.lineWidth=1+al2()*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}});
  const cone=mat(0x8b9298,.5,.15,{map:ardoise,side:T.DoubleSide,envMapIntensity:1.1,emissive:0xffffff,emissiveMap:ardoise,emissiveIntensity:.12});
  const focal=toile(512,128,g=>{g.clearRect(0,0,512,128);g.fillStyle="#fff";g.font="600 92px Albert Sans,Arial,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("FOCAL",256,68)});
  const lettres=(o,c)=>new T.MeshBasicMaterial({map:focal,transparent:true,opacity:o,color:c,depthWrite:false,fog:false});
  // les vrais stickers, découpés dans les photos : 3 colonnes, 2 lignes. [case, x, y, taille, inclinaison]
  const tSt=new T.Texture(),mSt=mat(0xcccccc,.6,0,{map:tSt,transparent:true,depthWrite:false,emissive:0xffffff,emissiveMap:tSt,emissiveIntensity:.08,envMapIntensity:.4});tSt.colorSpace=T.SRGBColorSpace;tSt.anisotropy=8;const aColler=[];
  {const i=new Image();i.onload=()=>{tSt.image=i;tSt.needsUpdate=true;aColler.forEach(o=>o.visible=true)};i.src="images/stickers.webp"}
  const coller=(g,F,l)=>{const o=new T.Group();o.visible=false;aColler.push(o);g.add(o);for(const[k,x,y,t,r=0]of l){const q=new T.PlaneGeometry(t,t),u=q.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(k%3+u.getX(i))/3,(1-(k/3|0)+u.getY(i))/2);const m=mets(q,mSt,x,y,F+.0145,o);m.rotation.z=r}};
  const mTas=mat(0xc4c4c4,.5,.05,{vertexColors:true,envMapIntensity:.7}),mOr=mat(0xe0a92c,.25,.9,{envMapIntensity:1.8,emissive:0x5a3a05,emissiveIntensity:.5});
  const fleches=toile(512,512,(g,W)=>{g.fillStyle="#dc2f22";g.fillRect(0,0,W,W);for(let i=0;i<2600;i++){g.fillStyle=al2()>.5?"rgba(255,120,90,.10)":"rgba(90,5,5,.10)";g.beginPath();g.arc(al2()*W,al2()*W,3+al2()*5,0,7);g.fill()}
    for(let i=0;i<300;i++){g.save();g.translate(12+al2()*(W-24),12+al2()*(W-24));g.scale(.62,.62);g.rotate(al2()*6.3);g.fillStyle="#2b5c9c";g.beginPath();g.moveTo(-9,-3-al2()*4);g.lineTo(6+al2()*4,-4);g.lineTo(8,3+al2()*4);g.lineTo(-5,5);g.fill();g.restore()}});fleches.wrapS=fleches.wrapT=T.RepeatWrapping;
  const BILLE=new T.SphereGeometry(1,18,12),TIGE=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n),CUBE=new T.BoxGeometry(1,1,1);
  // à gauche : le planeur rouge et le petit ventilateur rose
  const dessusG=(g,H)=>{const a=mets(planeur,mat(0xcfcfcf,.8,0,{map:fleches,envMapIntensity:.9,emissive:0xffffff,emissiveMap:fleches,emissiveIntensity:.05}),-.03,H+.135,-.07,g);a.scale.setScalar(.054);a.rotation.set(.3,Math.PI+.72,.12,"XYZ");
    const f=new T.Group();f.position.set(.13,H,.235);f.rotation.y=.35;g.add(f);const r=0xe9b3ae;
    mets(fondre([[new T.LatheGeometry([[0,0],[.047,0],[.05,.012],[.046,.12],[.036,.2],[.04,.235],[0,.24]].map(q=>new T.Vector2(...q)),24),0,0,0,0,0,0,1,1,1,r],[BILLE,0,.262,0,0,0,0,.058,.056,.062,r],[BILLE,0,.262,.066,0,0,0,.034,.034,.03,0xf1c4c0],[new T.TorusGeometry(.03,.004,8,24),.07,.03,.03,.5,0,.3,1,1,1,0xf0cfd2],[new T.TorusGeometry(.022,.004,8,24),.1,.012,.05,1.3,0,0,1,1,1,0xf0cfd2],[TIGE(.004,.004,.07,8),.075,.006,.075,1.57,0,.6,1,1,1,0xf0cfd2]]),mTas,0,0,0,f);
    const h=new T.Group();h.position.set(0,.262,.085);f.add(h);const pa=new T.Shape();pa.moveTo(-.008,.02);pa.bezierCurveTo(-.05,.05,-.05,.13,.005,.135);pa.bezierCurveTo(.045,.12,.03,.05,.008,.02);const pg=new T.ShapeGeometry(pa,10),pm=mat(0xf6dcd8,.3,0,{side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false}),bm=mat(0xc79a3a,.3,.7,{side:T.DoubleSide});
    for(let i=0;i<3;i++){const b=new T.Group();b.rotation.z=i*2.094;h.add(b);const o=mets(pg,pm,0,0,0,b);o.rotation.y=.4;const q=mets(CUBE,bm,-.004,.082,.002,b);q.scale.set(.016,.075,.0015);q.rotation.y=.4}
    f.children[0].onBeforeRender=()=>{h.rotation.z=-temps.value*7}};
  // à droite : l'orchidée en briques, le feu tricolore, le Tabasco, la figurine dorée, les boîtes, le petit sorcier à lunettes
  const dessusD=(g,H)=>{const l=[],a=(o,x,y,z,c,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>l.push([o,x,y,z,rx,ry,rz,sx,sy,sz,c]);
    a(TIGE(.082,.078,.13,32),-.15,.085,.13,0xe9e7e0);a(TIGE(.086,.086,.03,32),-.15,.155,.13,0xf4f2ec);a(CUBE,-.135,.016,.285,0xe8e8e6,.19,.032,.08);a(CUBE,-.135,.044,.285,0x1c56a8,.185,.024,.076);a(CUBE,-.135,.044,.324,0xf0f4fa,.11,.006,.001);
    a(TIGE(.024,.024,.085),-.022,.043,.25,0xb01a14);a(TIGE(.009,.023,.03),-.022,.1,.25,0xb01a14);a(TIGE(.0125,.0125,.045),-.022,.137,.25,0x1c7a45);a(TIGE(.0245,.0245,.045,24),-.022,.04,.25,0xf3efe4);a(CUBE,-.022,.04,.2748,0xc22a1c,.026,.026,.001,0,0,.785);
    a(CUBE,.17,.035,-.12,0xe58f92,.34,.07,.24);
    a(new T.LatheGeometry([[0,0],[.075,0],[.1,.035],[.105,.075],[.09,.12],[0,.12]].map(q=>new T.Vector2(...q)),28),.15,.07,-.1,0xc9743c);a(TIGE(.108,.108,.022,28),.15,.155,-.1,0xd9a63a);
    for(const[r,t]of[[.25,.2],[2.9,.22],[1.5,.16],[4.4,.14]])a(BILLE,.15+Math.cos(r)*t*.8,.215,-.1+Math.sin(r)*t*.8,0x1f7a55,t*.8,.011,.045,0,-r,.12);
    a(TIGE(.009,.011,.42,10),.15,.4,-.1,0x1f6a4c,1,1,1,0,0,-.03);a(TIGE(.008,.008,.44,10),.135,.42,-.115,0x6b3a22);a(TIGE(.006,.006,.2,8),.215,.625,-.08,0x2f8a58,1,1,1,0,0,-1.1);a(TIGE(.006,.006,.14,8),.33,.62,-.06,0x35a062,1,1,1,0,0,-2.2);a(BILLE,.385,.585,-.05,0x9ad24a,.016);
    for(const[x,y,z,e]of[[.12,.5,0,1],[.215,.475,.03,.95],[.2,.665,-.02,1.1],[.285,.6,.02,.95],[.345,.68,-.04,.85]]){for(let i=0;i<5;i++){const r=i*1.2566+1.57;a(BILLE,x+Math.cos(r)*.045*e,y+Math.sin(r)*.045*e,z,i%2?0xf3d3b4:0xeec39c,.036*e,.023*e,.008,0,0,r)}a(BILLE,x,y,z+.014,0xc65fa8,.017*e);a(BILLE,x,y-.014*e,z+.024,0xe5521f,.013*e,.017*e,.013*e)}
    a(CUBE,.27,.02,.21,0x121314,.15,.04,.13);a(TIGE(.009,.009,.18,12),.27,.12,.21,0x1a1b1c);a(TIGE(.042,.042,.05,28),.27,.385,.21,0x151617,1,1,1,1.5708);a(CUBE,.27,.31,.21,0x151617,.084,.15,.05);a(TIGE(.042,.042,.05,28),.27,.235,.21,0x151617,1,1,1,1.5708);
    a(CUBE,.135,.014,.27,0x2a4fb0,.04,.028,.03,0,.5);a(TIGE(.017,.017,.02,14),.15,.04,.27,0xe58a1c,1,1,1,0,0,1.2);a(CUBE,.105,.02,.265,0x6d7478,.022,.03,.022,0,.3);
    a(BILLE,-.115,.225,-.03,0xf0c8a4,.075,.07,.066);a(BILLE,-.115,.25,-.045,0x4a2a18,.083,.066,.07);a(TIGE(.04,.05,.16,18),-.115,.08,-.03,0x23252b);for(const q of[-1,1]){a(new T.TorusGeometry(.021,.0035,8,24),-.115+q*.027,.222,.036,0x15110f);a(BILLE,-.115+q*.027,.22,.034,0x120d0a,.008)}
    a(new T.TorusGeometry(.03,.007,8,24),-.19,.29,-.03,0xe2571e,1,1.5,1,0,.3,.6);a(TIGE(.03,.042,.2,18),-.02,.12,-.06,0x8a5a78);a(TIGE(.004,.004,.12,8),-.02,.27,-.06,0x9a6a3a);
    const m=mets(fondre(l),mTas,0,H,0,g);
    mets(fondre([[BILLE,.052,.072,.27,0,0,0,.026,.025,.025],[TIGE(.036,.036,.005,24),.052,.087,.27],[TIGE(.02,.024,.02,24),.052,.098,.27],[TIGE(.013,.018,.036,14),.052,.034,.27],[BILLE,.043,.01,.272,0,0,0,.008,.012,.01],[BILLE,.061,.01,.272,0,0,0,.008,.012,.01],[BILLE,.033,.036,.275,0,0,0,.007,.014,.007],[BILLE,.071,.036,.275,0,0,0,.007,.014,.007]]),mOr,0,H,0,g);
    const feux=[[.385,[3.2,.12,.06]],[.31,[3,1.35,.08]],[.235,[.1,2.6,.6]]].map(([y,c])=>{const q=mets(new T.CircleGeometry(.024,24),lum(...c),.27,H+y,.2365,g);return{m:q.material,c}});
    m.onBeforeRender=()=>{const t=temps.value%9,q=t<4?2:t<5.2?1:0;feux.forEach((f,i)=>f.m.color.setRGB(...f.c.map(v=>v*(i===q?1:.07))))}};
  const enceinte=(x,z,r,e)=>{const g=new T.Group();g.position.set(x,1.62,z);g.rotation.y=r;g.scale.setScalar(e);reg.add(g);const L=.8,P=.74,F=P/2;
    const plan=(h,y,m,l=L,p=P)=>{const o=extr(arrondi(l,p,.055),h);o.rotateX(-Math.PI/2);return mets(o,m,0,y,0,g)};
    plan(.875,-.35,fNoir);plan(.095,-.525,fNoir);plan(.09,-.435,lum(.003,.002,.003),L-.1,P-.12);for(const q of[-1,1])bx(.06,.09,P-.12,fNoir,q*(L/2-.03),-.39,0,g);
    bx(L-.12,.006,.004,fMat,0,-.275,F,g);
    const pose=(o,m,x,y,z)=>mets(o,m,x,y,F+z,g);
    pose(extr(arrondi(.35,.2,.075),.012),fMat,0,.39,0);
    const gu=pose(new T.TorusGeometry(.066,.02,12,48),fCaou,0,.39,.012);gu.scale.z=.6;pose(new T.CircleGeometry(.05,40),fMat,0,.39,.014);
    const to=pose(new T.SphereGeometry(.043,28,14,0,6.283,0,1.2),alu,0,.39,-.004);to.rotation.x=Math.PI/2;to.scale.y=.75;
    for(const q of[-1,1])pose(new T.CylinderGeometry(.009,.009,.008,12),fCaou,q*.13,.39,.014).rotation.x=Math.PI/2;
    const n0=g.children.length;pose(new T.RingGeometry(.262,.325,72),fMat,0,.015,.004);pose(new T.TorusGeometry(.322,.008,8,80),fCaou,0,.015,.004);
    for(let i=0;i<10;i++){const a=i/10*6.283+.31;pose(new T.CylinderGeometry(.009,.009,.01,10),fCaou,Math.cos(a)*.3,.015+Math.sin(a)*.3,.006).rotation.x=Math.PI/2}
    const su=pose(new T.TorusGeometry(.237,.029,14,72),fCaou,0,.015,.05);{const f=pose(new T.CylinderGeometry(.262,.27,.05,72,1,true),fMat,0,.015,.025);f.rotation.x=Math.PI/2}
    const m=new T.Group();m.position.set(0,.015,F+.012);g.add(m);
    {const q=[];for(let i=0;i<=18;i++){const u=i/18;q.push(new T.Vector2(.06+.155*u,-.0+.062*Math.pow(u,1.25)))}
      const l=new T.LatheGeometry(q,72),uvs=l.attributes.uv,ps=l.attributes.position;for(let i=0;i<uvs.count;i++)uvs.setXY(i,.5+ps.getX(i)/.45,.5+ps.getZ(i)/.45);l.rotateX(Math.PI/2);mets(l,cone,0,0,-.006,m);
      const c=mets(new T.SphereGeometry(.066,28,12,0,6.283,0,1.3),fCaou,0,0,-.006,m);c.rotation.x=Math.PI/2;c.scale.y=.55}
    g.children.slice(n0).forEach(o=>{o.position.x*=.85;o.position.y=.015+(o.position.y-.015)*.85;o.scale.multiplyScalar(.85)});
    pose(new T.PlaneGeometry(.15,.0375),lettres(.95,0xffffff),0,-.312,.006);pose(new T.CircleGeometry(.006,12),lum(.0355,1.8161,1.4769),.33,-.25,.003);
    for(const q of[-1,1]){const t=mets(new T.PlaneGeometry(.52,.13),lettres(.2,0xaebcc0),q*(L/2+.003),.05,0,g);t.rotation.y=q*Math.PI/2}
    {const c=mat(0xcfccc6,.88,0,{envMapIntensity:.5}),d=mat(0xaaa59b,.9),H=(1.62-.02)/e-.525;bx(.9,.52,.84,c,0,-.525-.26,0,g);bx(.94,H-.52,.88,c,0,-1.045-(H-.52)/2,0,g);bx(.12,.522,.842,d,0,-.785,0,g);bx(.942,.01,.882,d,0,-1.05,0,g)}
    if(x>0){coller(g,F,[[0,-.268,.408,.18],[1,-.252,.262,.236],[2,.287,.428,.186],[3,.285,.262,.185,-.05],[4,-.255,-.2,.21]]);dessusG(g,.525)}else{coller(g,F,[[3,-.275,.3,.17],[5,.287,.285,.178]]);dessusD(g,.525)}
    return m};
  enceinte(-3.02,-.34,.36,.94);enceinte(3.02,-.34,-.36,.94);

  // l'ingé son, de dos, à la console : longues locks brunes aux pointes plus claires, écouteurs blancs
  const ing=new T.Group();ing.position.set(0,0,-6.02);ing.scale.setScalar(1.12);st.add(ing);
  const peau=mat(0xb77f58,.6,0,{envMapIntensity:.6}),tee=mat(0xe9e2d2,.95,0,{envMapIntensity:.45}),jean=mat(0x26303a,.9),blancB=mat(0xffffff,.35,0,{emissive:0xffffff,emissiveIntensity:.35});
  const os=(A,B,r,R,m,q=ing)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),c=mets(new T.CylinderGeometry(R,r,d.length(),20),m,0,0,0,q);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    for(const[k,l]of[[A,r],[B,R]])mets(new T.SphereGeometry(l,18,12),m,...k,q);return c};
  {const pr=[[.0,.47],[.155,.47],[.185,.52],[.18,.65],[.19,.8],[.208,.94],[.212,1.03],[.19,1.085],[.13,1.125],[.07,1.15],[0,1.155]].map(q=>new T.Vector2(...q)),l=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(48),40);l.scale(1,1,.58);mets(l,tee,0,0,0,ing);
    // le fauteuil de la vraie pièce, le dossier derrière les locks
    vrai(({mat,mets,cy,groupe,tige,plaque,rondB,noir})=>{
{const g=groupe(0,0,0),cu=mat(0x121418,.5,.05,{envMapIntensity:.8}),li=mat(0xc9ccd0,.6);   // le devant du siège vers +z
  const as=new T.ExtrudeGeometry(rondB(.52,.5,.13),{depth:.07,bevelEnabled:true,bevelSize:.02,bevelThickness:.025,bevelSegments:5,curveSegments:12});as.rotateX(-Math.PI/2);mets(as,cu,0,.44,.03,g);
  const lis=(f,y,z,p,r)=>{const q=f.getPoints(14).map(v=>new T.Vector3(v.x,r?0:v.y,r?-v.y:0));const o=mets(new T.TubeGeometry(new T.CatmullRomCurve3(q,true),160,.0045,6,true),li,0,y,z,p);return o};lis(rondB(.565,.545,.14),.5,.03,g,true);
  const b=groupe(0,.52,-.2,0,g);b.rotation.x=-.2;const s=new T.Shape();s.moveTo(-.2,0);s.bezierCurveTo(-.28,.16,-.2,.3,-.27,.44);s.bezierCurveTo(-.29,.54,-.17,.6,-.16,.72);s.bezierCurveTo(-.14,.82,.14,.82,.16,.72);s.bezierCurveTo(.17,.6,.29,.54,.27,.44);s.bezierCurveTo(.2,.3,.28,.16,.2,0);s.lineTo(-.2,0);
  for(const q of[-1,1]){const h=new T.Path();h.moveTo(q*.05,.55);h.lineTo(q*.115,.53);h.lineTo(q*.125,.61);h.lineTo(q*.065,.63);h.closePath();s.holes.push(h)}
  mets(new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSize:.018,bevelThickness:.022,bevelSegments:4,curveSegments:16}),cu,0,0,-.05,b);lis(s,0,.02,b,false);for(const q of[-1,1]){const w=mets(new T.SphereGeometry(.05,18,12),cu,q*.2,.22,.03,b);w.scale.set(.9,3,.8)}
  for(const q of[-1,1]){const a=plaque(.075,.3,.03,.035,cu,q*.33,.69,.02,g);tige([q*.33,.69,-.02],[q*.3,.5,-.05],.022,noir,g);tige([q*.3,.5,-.05],[q*.2,.46,0],.02,noir,g)}cy(.03,.28,noir,0,.3,.02,g);for(let i=0;i<5;i++){const a=i*1.2566;tige([0,.13,.02],[Math.cos(a)*.3,.08,.02+Math.sin(a)*.3],.022,noir,g,.015);const r=cy(.03,.045,noir,Math.cos(a)*.3,.032,.02+Math.sin(a)*.3,g);r.rotation.set(Math.PI/2,0,a)}}
    },0,-.06,.05,.95,Math.PI,ing);
    for(const q of[-1,1]){os([q*.1,.53,-.02],[q*.15,.53,-.43],.085,.068,jean);os([q*.15,.53,-.43],[q*.16,.1,-.4],.066,.05,jean);const c=mets(new T.SphereGeometry(.06,16,10),blancB,q*.16,.045,-.46,ing);c.scale.set(.85,.7,1.9)}
    cy(.052,.14,peau,0,1.18,-.01,ing,.06)}
  // les bras : l'épaule reste en place, le reste bouge avec les faders
  const brasI=[-1,1].map(q=>{const g=new T.Group();g.position.set(q*.19,1.05,0);ing.add(g);os([0,0,0],[q*.11,-.2,-.2],.068,.074,tee,g);os([q*.11,-.2,-.2],[q*.115,-.215,-.24],.046,.046,peau,g);os([q*.115,-.215,-.24],[q*.05,-.12,-.55],.043,.03,peau,g);
    const m=mets(new T.SphereGeometry(.045,16,12),peau,q*.045,-.115,-.6,g);m.scale.set(.95,.5,1.25);for(let i=0;i<4;i++)os([q*.045+(i-1.5)*.021,-.115,-.64],[q*.045+(i-1.5)*.024,-.142,-.7],.0095,.008,peau,g);
    if(q>0){const a=mets(new T.TorusGeometry(.0115,.004,8,20),alu,q*.045+.0105,-.127,-.665,g)}return g});
  const teteI=new T.Group();teteI.position.set(0,1.2,-.01);ing.add(teteI);
  /* ils se passent le joint, en boucle de 20 s : Mizay tire (0-4), le tend (4,5-6), Lucas tire (7-10) et le rend (11-12,4), puis Lyon marque (14) */
  const nuage=()=>{const N=petit?14:22,geo=new T.InstancedBufferGeometry(),pl=new T.PlaneGeometry(1,1),al=new Float32Array(N*4);for(let i=0;i<N;i++){al[i*4]=i/N;al[i*4+1]=Math.random()*2-1;al[i*4+2]=Math.random()*2-1;al[i*4+3]=Math.random()}
    geo.index=pl.index;geo.attributes.position=pl.attributes.position;geo.setAttribute("s",new T.InstancedBufferAttribute(al,4));geo.instanceCount=N;
    const u={uK:{value:-1},o:{value:new T.Vector3()},v:{value:new T.Vector3()}},m=new T.Mesh(geo,new T.ShaderMaterial({...melange,depthWrite:false,uniforms:u,
      vertexShader:`attribute vec4 s;uniform float uK;uniform vec3 o,v;varying vec2 c;varying float a,h;void main(){float t=uK-s.x*1.25;c=position.xy*2.;h=s.w;a=t<0.?0.:smoothstep(0.,.18,t)*pow(max(0.,1.-t/3.6),1.6);
        float e=1.-exp(-max(t,0.)*1.7);vec3 m=o+v*e*(.62+.2*s.w)+vec3(s.y,s.z*.7,s.y*s.z)*(.02+.15*e)+vec3(0.,.085*max(t,0.)*t*.5+.05*e,0.);vec4 q=viewMatrix*vec4(m,1.);q.xy+=position.xy*(.06+.42*e+.05*max(t,0.));gl_Position=t<0.||a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*q;}`,
      fragmentShader:`varying vec2 c;varying float a,h;uniform float uK;${BRUIT}void main(){float r=length(c);if(r>1.)discard;float k=pow(1.-r,1.5)*(.25+1.2*bruit(vec3(c*2.2+h*9.,uK*.5+h*5.)))*a;gl_FragColor=vec4(vec3(.62,.61,.64)*k*.36,k*.27);}`}));
    m.frustumCulled=false;m.renderOrder=10;m.visible=false;scene.add(m);return{go:(o,v)=>{u.o.value.copy(o);u.v.value.copy(v)},maj:k=>{u.uK.value=k;m.visible=k>=0&&k<5}}};
  const CO=new T.Vector3(.11,-.2,-.2),BO=new T.Vector3(.056,-.142,-.7),fumeur=(()=>{
    const g=brasI[1],haut=new T.Group(),avant=new T.Group(),tous=[...g.children],V3=(...a)=>new T.Vector3(...a);g.add(haut,avant);
    tous.forEach((o,i)=>{if(i<3)haut.add(o);else{avant.add(o);o.position.sub(CO)}});joint.scale.setScalar(.92);st.add(joint);
    const l1=CO.length(),av=BO.clone().sub(CO),l2=av.length(),r1=CO.clone().normalize(),r2=av.clone().normalize(),REPOS=V3(.36,-.09,-.66),FADER=V3(.1,-.135,-.68),BOUCHE=V3(-.185,.225,-.155),PASSAGE=V3(.16,.12,-.52),pole=V3(.85,-.5,.05).normalize(),poleP=V3(.15,-.75,.65).normalize(),pl=V3(),
      D0=V3(.3,.34,-.9).normalize(),D1=V3(.3,-.12,-.94).normalize(),but=V3(),d=V3(),n=V3(),c=V3(),f=V3(),D=V3(),w=V3(),bout=V3(),nu=nuage();let parti=false;
    const S=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
    const bouger=(t,r)=>{const k=r.k,main=S(0,1.15,k)*(1-S(2.45,3.6,k)),tire=S(1.1,1.4,k)*(1-S(2.2,2.5,k)),tourne=S(2.5,3.1,k)*(1-S(4,4.7,k)),passe=(S(4.3,5.5,k)*(1-S(6,7,k))+S(10.9,11.9,k)*(1-S(12.4,13.5,k)))*(1-r.ru),vide=S(6.1,7,k)*(1-S(10.9,11.8,k))*(1-r.ru);
      but.copy(REPOS).lerp(FADER,vide).multiplyScalar((1-main)*(1-main)).addScaledVector(PASSAGE,2*main*(1-main)).addScaledVector(BOUCHE,main*main);but.y+=(1-main)*(.008+.012*vide)*Math.sin(t*(.9+vide));but.x+=(1-main)*(.012+.05*vide)*Math.sin(t*.45*(1+vide));
      g.updateWorldMatrix(true,false);if(passe>0){w.copy(r.contact);g.worldToLocal(w);but.lerp(w,passe)}
      const L=Math.min(but.length(),(l1+l2)*.995);d.copy(but).normalize();but.copy(d).multiplyScalar(L);const a=(l1*l1+L*L-l2*l2)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a));
      pl.copy(pole).lerp(poleP,Math.min(1,passe*1.6));n.copy(pl).addScaledVector(d,-pl.dot(d)).normalize();c.copy(d).multiplyScalar(a).addScaledVector(n,h);f.copy(but).sub(c).normalize();
      haut.quaternion.setFromUnitVectors(r1,d.copy(c).normalize());avant.position.copy(c);avant.quaternion.setFromUnitVectors(r2,f);avant.updateWorldMatrix(true,false);bout.copy(av).applyMatrix4(avant.matrixWorld);D.copy(D0).lerp(D1,main).normalize();
      if(k<3.1)parti=false;if(k>=3.1&&!parti){parti=true;teteI.updateWorldMatrix(true,false);w.set(0,.07,-.15).applyMatrix4(teteI.matrixWorld);d.set(0,.42,-1).transformDirection(teteI.matrixWorld);nu.go(w,d)}nu.maj(parti?k-3.1:-1);
      return{main,tire,tourne,passe,bout,dir:D}};
    return{bouger,epaule:v=>g.getWorldPosition(v)}})();
  const duo=(()=>{const X=new T.Vector3(-1,0,0),A=new T.Vector3(),C=new T.Vector3(),pos=new T.Vector3(),dir=new T.Vector3(),S=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};let t0=null,tp=0,part=1,pa=0,no=0;
    return(t,p,ru=0)=>{if(p<.555)t0=null;else if(t0===null)t0=t;const dt=Math.min(.06,Math.max(0,t-tp)),ruine=ru>.5,lova=!!window.lova?.calme;tp=t;
      // ville rasée : Lucas panique et ne fume plus, jusqu'à ce qu'on mette Barcelona Lova. On attend que le joint soit chez Mizay pour changer
      {const k=t0===null?18.8:(t-t0+18.8)%20;if(k>=13.6||k<4.2)part=!ruine||lova?1:0;else if(!part&&lova)t0-=dt*2.5;
        const v=ruine&&!lova&&!part?1:0,w=ruine&&lova?1:0;if(t0===null){pa=v;no=w}else{pa+=(v-pa)*(1-Math.exp(-dt*3.2));no+=(w-no)*(1-Math.exp(-dt*1.6))}}
      const T0=t0===null?18.8:t-t0+18.8,k=T0%20,n=Math.floor((T0+6)/20)-1+(k>=14?0:0),h=S(5.6,5.95,k)*(1-S(11.95,12.3,k))*part;      // ville rasée : Lucas panique, le joint reste chez Mizay
      // le point où les mains se rejoignent, entre les deux épaules
      fumeur.epaule(A);lucas.epaule(C);const r={k,n,ru:1-part,pa,tv:ru,hoche:no,contact:A.lerp(C,.585)};r.contact.y-=.02;
      const m=fumeur.bouger(t,r),l=lucas.bouger(t,r);pos.copy(m.bout).lerp(l.main,h);dir.copy(m.dir).lerp(l.dir,h).normalize();
      joint.quaternion.setFromUnitVectors(X,dir);joint.position.copy(pos).addScaledVector(dir,.125);st.worldToLocal(joint.position);
      return{main:Math.max(m.main,l.tire),tire:Math.max(m.tire,l.tire),tourne:m.tourne,passe:m.passe,moi:m.main}}})();
  {const c=mets(new T.SphereGeometry(.1,32,24),peau,0,.13,-.01,teteI);c.scale.set(.88,1.24,1.06);
    const br=mets(new T.SphereGeometry(.05,16,12),mat(0x120c09,.95),0,.035,-.085,teteI);br.scale.set(1,.7,.7);const nz=mets(new T.ConeGeometry(.018,.05,10),peau,0,.125,-.118,teteI);nz.rotation.x=.25;
    for(const q of[-1,1]){const o=mets(new T.SphereGeometry(.026,14,10),peau,q*.09,.12,-.012,teteI);o.scale.set(.4,1.1,.75);mets(new T.SphereGeometry(.011,10,8),blancB,q*.1,.112,-.022,teteI);
      const f=new T.CatmullRomCurve3([[q*.1,.105,-.025],[q*.108,.0,-.06],[q*.1,-.1,-.13],[q*.03,-.22,-.155]].map(k=>new T.Vector3(...k)));mets(new T.TubeGeometry(f,20,.0032,6),blancB,0,0,0,teteI)}
    // les locks : des tubes un peu bosselés, réunis en une seule géométrie
    const po=[],no=[],co=[],ix=[],NS=petit?20:30,NR=7,sombreC=new T.Color(0x3a2217),clair=new T.Color(0xb9713f),k=new T.Color(),v=new T.Vector3(),n=new T.Vector3();
    const lock=(pts,r)=>{const c=new T.CatmullRomCurve3(pts),fr=c.computeFrenetFrames(NS,false),b0=po.length/3,ph=al2()*9,te=.75+al2()*.5;
      for(let i=0;i<=NS;i++){const u=i/NS,q=c.getPointAt(u),R=r*(.8+.35*Math.sin(Math.min(1,u*4)*1.57)-.42*u*u)*(1+.13*Math.sin(u*46+ph)+.07*Math.sin(u*23+ph*2));
        for(let j=0;j<=NR;j++){const a=j/NR*6.283;n.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));v.copy(q).addScaledVector(n,i===NS?0:R);po.push(v.x,v.y,v.z);no.push(n.x,n.y,n.z);
          k.copy(sombreC).lerp(clair,Math.pow(u,2.2)*te).multiplyScalar(.85+.3*Math.sin(u*46+ph)**2);co.push(k.r,k.g,k.b)}}
      for(let i=0;i<NS;i++)for(let j=0;j<NR;j++){const a=b0+i*(NR+1)+j,b=a+NR+1;ix.push(a,b,a+1,b,b+1,a+1)}};
    const NL=petit?90:150;
    for(let i=0;i<NL;i++){const u=(i+.5)/NL,haut=1-u*.95,az0=(i*2.39996)%6.2832-Math.PI,az=az0*(.62+.12*u),h=Math.sqrt(1-haut*haut),sx=Math.sin(az0*.9),cz=Math.cos(az0*.9),X=Math.sin(az),Z=Math.cos(az),g=(q=.02)=>(al2()-.5)*q;
      const e=1+al2()*.45,bas=-.12-al2()*.2-.05*Math.abs(X),ep=1.1+al2()*.4,z0=-.012,y0=.13;
      const P=[[sx*h*.09,y0+haut*.128,z0+cz*h*.108],[sx*h*.075+X*.05,y0+haut*.13+.012,z0+cz*h*.06+Z*.055],[X*.118*e,y0-.005+haut*.02,z0+Z*.125*e],[X*.15*e+g(.03),y0-.13+g(.03),.005+Z*.15*e+g(.03)],[X*.19*ep+g(.04),(y0-.13+bas)/2-.02,.01+Z*.155*ep+g(.03)],[X*.2*ep+g(.05),bas,.012+Z*.165*ep+g(.02)],[X*.2*ep+g(.07),bas-.045,.012+Z*.18*ep+g(.05)],[X*.2*ep+g(.08),bas-.03+g(.03),.012+Z*.2*ep+g(.04)]];
      lock(P.map(q=>new T.Vector3(...q)),.0098+al2()*.005)}
    const o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(po,3));o.setAttribute("normal",new T.Float32BufferAttribute(no,3));o.setAttribute("color",new T.Float32BufferAttribute(co,3));o.setIndex(ix);
    mets(o,new T.MeshStandardMaterial({vertexColors:true,color:0xd2b795,emissive:0x140b05,roughness:.9,metalness:0,envMapIntensity:.3,fog:false,side:T.DoubleSide}),0,0,0,teteI);
    // fond sombre sous les locks, pour que le t-shirt ne perce pas entre elles
    {const f=mets(new T.CylinderGeometry(.115,.192,.37,28,1,true,-1.25,2.5),mat(0x170d08,.95,0,{side:T.DoubleSide,envMapIntensity:.2}),0,-.065,.004,teteI);f.scale.z=.84}
    const ca=mets(new T.SphereGeometry(.1,28,20,0,6.283,0,1.75),mat(0x1a100b,.95),0,.135,.002,teteI);ca.scale.set(.93,1.26,1.08);ca.rotation.x=.42}

  /* ----- Lucas, sur son pouf, regarde Lyon à la télé : cheveux courts, barbe, lunettes fines, maillot blanc de Lyon floqué CHERKI 18, bas noir, en tailleur sur un bean bag géant aux couleurs de CPdiv6. Son corps est construit face à +z ----- */
  const coinL=new T.Group();coinL.position.set(1.6,0,-5.5);st.add(coinL);
  const lucas=(()=>{
    const G=new T.Group(),B=new T.Group(),H=new T.Group(),V3=(...a)=>new T.Vector3(...a);G.scale.setScalar(1.12);coinL.add(G);
    const pe=mat(0xd9a284,.6,0,{envMapIntensity:.6}),poil=mat(0x20140e,.95,0,{envMapIntensity:.25}),jog=mat(0x17181a,.9,0,{envMapIntensity:.75}),or=mat(0xd8b36a,.25,.9,{envMapIntensity:1.6}),casque=mat(0x141617,.45,.2,{envMapIntensity:1}),blc=mat(0xcfcfcb,.5,0,{envMapIntensity:.5});
    // le bean bag CPdiv6 : gros sac mou en toile noire, dessus turquoise, coutures, dossier affaissé, le logo sur chaque pan
    {let logoB=null;const sac=toile(petit?1536:3072,petit?512:1024,()=>{}),coudre=()=>{const g=sac.image.getContext("2d");g.save();const k=sac.image.width/3072;g.scale(k,k);g.fillStyle="#101013";g.fillRect(0,0,3072,1024);g.fillStyle="#1fa391";g.fillRect(0,0,3072,250);g.fillStyle="#efece4";g.fillRect(0,250,3072,9);
        for(let i=0;i<=6;i++){const x=i*512;g.fillStyle="#0006";g.fillRect(x-7,0,14,1024);g.strokeStyle=i%2?"#36ceb9":"#e9e6de";g.lineWidth=3;g.setLineDash([16,11]);for(const d of[-13,13]){g.beginPath();g.moveTo(x+d,262);g.lineTo(x+d,1024);g.stroke()}g.setLineDash([])}
        if(logoB)for(let i=0;i<6;i++)g.drawImage(logoB,(i+.5)*512-130,270,260,262);g.restore();sac.needsUpdate=true};coudre();
      avecLogo.push(i=>{logoB=document.createElement("canvas");logoB.width=676;logoB.height=700;const q=logoB.getContext("2d",{willReadFrequently:true});q.drawImage(i,0,0,676,700);
        repeindre(q,676,700,[[0,0,60,50],[45,0,60,50],[88,30,190,170],[128,54,206,185],[168,190,245,235],[205,215,250,243],[245,255,255,255],[256,255,255,255]],"#36ceb9");coudre()});
      const geo=new T.SphereGeometry(1,petit?60:108,petit?36:60),po=geo.attributes.position,li=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
      for(let i=0;i<po.count;i++){const x=po.getX(i),y=po.getY(i),z=po.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),ar=li(.15,1,-z/(r||1))*li(.2,.75,r),cote=Math.pow(r,.78),bord=li(.3,.9,r),
          couture=Math.pow(Math.abs(Math.cos(a*3)),14)*bord,pli=(Math.sin(a*11+y*5)*.5+Math.sin(a*17-y*9)*.3+Math.sin(a*6+y*13)*.5)*bord,R=.7*cote*(1+.05*Math.max(0,-y)*(y>-.6?1:.5)-.03*couture+.026*pli)/(r||1);
        const haut=y>0?.235+y*(.205+.33*ar*(1-.25*y))+.035*li(.35,.7,r)*(1-li(.7,1,r)):.235*(1-Math.pow(-y,.75));
        po.setXYZ(i,x*R,Math.max(.004,haut+.017*pli*(y>-.5?1:0)-.012*couture),z*R-.11*ar*Math.max(0,y))}
      geo.computeVertexNormals();mets(geo,mat(0xcfcfcf,.88,0,{map:sac,envMapIntensity:.5}),0,0,0,G);}
    // assis en tailleur : bas noir, baskets blanches
    for(const q of[-1,1]){const z=q>0?.03:-.03;os([q*.08,.52,.0],[q*.315,.555,.2],.112,.088,jog,G);os([q*.315,.555,.2],[-q*.1,.505,.33+z],.086,.062,jog,G);const c=mets(new T.SphereGeometry(.055,18,12),blc,-q*.165,.5,.345+z,G);c.scale.set(1.75,.85,.9);c.rotation.y=q*.25}
    // le maillot : blanc, bandes rouge et bleue, nom et numéro dans le dos
    B.position.set(0,.475,-.03);G.add(B);
    const BL="#16265c",BV="#1d49b8",RO="#d9202e",W=2048,Q=1024,tissu=toile(W,Q,()=>{}),relief=toile(1024,512,(g,w,h)=>{g.fillStyle="#808080";g.fillRect(0,0,w,h);g.filter="blur(5px)";g.lineCap="round";
        for(let i=0;i<64;i++){const x=Math.random()*w,y=h*(.25+Math.random()*.8),l=30+Math.random()*95,a=(Math.random()-.5)*1.1+(y>h*.7?0:1.2*(Math.random()>.5?1:-1));for(const[d,c]of[[0,"#b4b4b4"],[7,"#4e4e4e"]]){g.strokeStyle=c;g.globalAlpha=.5;g.lineWidth=5+Math.random()*4;g.beginPath();g.moveTo(x,y+d);g.quadraticCurveTo(x+l*.5*Math.cos(a),y+d+l*.5*Math.sin(a)+12,x+l*Math.cos(a),y+d+l*Math.sin(a));g.stroke()}}
        g.filter="none";g.globalAlpha=.13;g.fillStyle="#000";for(let y=0;y<h;y+=4)for(let x=y%8?0:2;x<w;x+=4)g.fillRect(x,y,2,2);g.globalAlpha=1});
    const floquer=()=>{const g=tissu.image.getContext("2d");g.globalAlpha=1;g.fillStyle="#f7f7f5";g.fillRect(0,0,W,Q);g.fillStyle="#e4e6ea";for(let x=0;x<W;x+=8)g.fillRect(x,0,1,Q);      // maille
      // devant : la bande rouge et bleue du centre, qui se fond dans le blanc vers le bas
      for(const[x,l,c]of[[W-74,74,"217,32,46"],[0,74,"29,73,184"]]){const d=g.createLinearGradient(0,150,0,900);d.addColorStop(0,`rgba(${c},1)`);d.addColorStop(.45,`rgba(${c},.9)`);d.addColorStop(1,`rgba(${c},0)`);g.fillStyle=d;g.fillRect(x,0,l,Q)}
      for(const x of[W*.25,W*.75]){g.fillStyle=RO;g.fillRect(x-16,430,13,Q);g.fillStyle=BV;g.fillRect(x+3,430,13,Q)}      // liserés sur les côtés
      g.fillStyle=BL;g.fillRect(0,Q-22,W,22);
      // dos : flocage bleu nuit, filet blanc puis contour rouge
      const floc=(m,x,y,f,l,e1,e2)=>{g.save();g.translate(x,y);g.font=f;const k=Math.min(1.12,l/g.measureText(m).width);g.scale(k,1);g.textAlign="center";g.textBaseline="alphabetic";g.lineJoin="round";g.fillStyle=g.strokeStyle="#0003";g.fillText(m,3,5);if(e2){g.strokeStyle=RO;g.lineWidth=e2;g.strokeText(m,0,0)}if(e1){g.strokeStyle="#fff";g.lineWidth=e1;g.strokeText(m,0,0)}g.fillStyle=BL;g.fillText(m,0,0);g.restore()};
      if("letterSpacing"in g)g.letterSpacing="7px";floc("CHERKI",W/2,322,"800 112px Archivo,Arial,sans-serif",500,0,0);if("letterSpacing"in g)g.letterSpacing="-6px";
      floc("18",W/2,792,"800 600px Archivo,Arial,sans-serif",520,16,34);if("letterSpacing"in g)g.letterSpacing="0px";
      g.fillStyle="#fff";g.font="700 24px Archivo,Arial,sans-serif";g.textAlign="center";g.fillText("LYON",W/2+88,770);      // la petite marque au bas du numéro
      // écusson simple sur le cœur
      g.save();g.translate(205,330);g.beginPath();g.moveTo(-44,-52);g.lineTo(44,-52);g.lineTo(44,14);g.quadraticCurveTo(40,46,0,66);g.quadraticCurveTo(-40,46,-44,14);g.closePath();g.fillStyle=BV;g.fill();g.clip();g.fillStyle=RO;g.fillRect(-50,-60,50,140);g.restore();g.fillStyle="#fff";g.font="800 26px Archivo,Arial,sans-serif";g.fillText("LYON",205,336);tissu.needsUpdate=true};
    floquer();if(document.fonts?.load)Promise.all(["800 112px Archivo","800 600px Archivo"].map(f=>document.fonts.load(f,"CHERKI18LYON"))).then(floquer,()=>{});
    const ma=new T.MeshStandardMaterial({color:0xc9c9c6,map:tissu,bumpMap:relief,bumpScale:1.6,roughness:.82,metalness:0,envMapIntensity:.35,fog:false,side:T.DoubleSide});
    {const pr=[[.196,-.035],[.194,.02],[.186,.1],[.184,.2],[.194,.32],[.203,.42],[.196,.485],[.165,.545],[.115,.588],[.07,.612]].map(q=>new T.Vector2(...q)),l=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(64),petit?72:128);
      const po=l.attributes.position,uv2=l.attributes.uv;for(let i=0;i<uv2.count;i++){const x=po.getX(i),y=po.getY(i),z=po.getZ(i),a=Math.atan2(x,z),bas=Math.max(0,1-(y+.035)/.3),k=1+.022*bas*Math.sin(a*9+y*16)+.013*bas*Math.sin(a*17-y*30)+.010*Math.sin(a*2)*Math.sin(y*28+Math.cos(a)*3);
        const co=Math.min(1,Math.max(0,(y-.5)/.09)),la=1.2-.2*co*co*(3-2*co),ve=Math.exp(-Math.pow((y-.16)/.17,2));po.setXYZ(i,x*k*(la+.07*ve),y-.012*bas*Math.sin(a*5),z*k*(.64+.03*Math.max(0,Math.sin(y*7)))*(la+.06+(z>0?.24:.1)*ve));uv2.setY(i,Math.min(1,Math.max(0,(y+.035)/.647)))}
      // recoudre la couture de l'habillage pour des ombres continues
      l.computeVertexNormals();const no=l.attributes.normal,rg=65;for(let i=0;i<rg;i++){const f=no.count-rg+i,x=no.getX(i)+no.getX(f),y=no.getY(i)+no.getY(f),z=no.getZ(i)+no.getZ(f),n=Math.hypot(x,y,z)||1;no.setXYZ(i,x/n,y/n,z/n);no.setXYZ(f,x/n,y/n,z/n)}mets(l,ma,0,0,0,B);
      for(const[r,h,c]of[[.071,.614,0x16265c],[.066,.625,0xd9202e]]){const c2=mets(new T.TorusGeometry(r,.0085,10,48),mat(c,.8),0,h,.002,B);c2.rotation.x=Math.PI/2+.2;c2.scale.set(1,.82,1)}cy(.056,.16,pe,0,.645,.002,B,.062)}
    // les bras : manches larges, vrai coude ; la main va où on lui dit
    const manche=[0,1].map(i=>toile(256,256,(g,w,h)=>{g.fillStyle="#f7f7f5";g.fillRect(0,0,w,h);for(const x of[0,w]){g.fillStyle=RO;g.fillRect(x-15,0,11,h);g.fillStyle=BV;g.fillRect(x+4,0,11,h)}g.fillStyle=i?BV:RO;g.fillRect(0,0,w,30);g.fillStyle="#fff";g.fillRect(0,30,w,5)}));
    const poleL=V3(),dL=V3(),nL=V3(),cL=V3(),fL=V3();
    const bras2=[-1,1].map(q=>{const g=new T.Group(),h=new T.Group(),a=new T.Group();g.position.set(q*.203,.492,0);B.add(g);g.add(h,a);const l1=.285,l2=.285,Y=V3(0,-1,0);
      const l=new T.LatheGeometry([[.001,.066],[.034,.06],[.058,.036],[.069,-.005],[.074,-.07],[.081,-.15],[.085,-.2]].reverse().map(k=>new T.Vector2(...k)),40),u=l.attributes.uv,po=l.attributes.position;for(let i=0;i<u.count;i++){const y=po.getY(i),b=Math.max(0,-y-.03);u.setY(i,(y+.2)/.266);const an=Math.atan2(po.getX(i),po.getZ(i)),k=1+.35*b*Math.sin(an*5+y*30);po.setX(i,po.getX(i)*k*1.2);po.setZ(i,po.getZ(i)*k*1.2)}l.rotateY(q>0?Math.PI/2:-Math.PI/2);l.computeVertexNormals();
      mets(l,new T.MeshStandardMaterial({color:0xc9c9c6,map:manche[q>0?1:0],bumpMap:relief,bumpScale:1,roughness:.82,envMapIntensity:.35,fog:false,side:T.DoubleSide}),0,0,0,h);
      os([0,-.12,0],[0,-l1,0],.06,.052,pe,h);os([0,0,0],[0,-l2+.03,0],.052,.034,pe,a);const m=mets(new T.SphereGeometry(.04,16,12),pe,0,-l2,0,a);m.scale.set(.72,1.15,.95);for(let i=0;i<4;i++)os([(i-1.5)*.004,-l2-.02,(i-1.5)*.017],[.012,-l2-.075,(i-1.5)*.016],.0095,.0075,pe,a);os([0,-l2,.03],[.004,-l2-.045,.05],.011,.008,pe,a);
      const viser=(c,px,py,pz)=>{const L=Math.min(Math.max(c.length(),.06),(l1+l2)*.997);dL.copy(c).normalize();const k=(l1*l1+L*L-l2*l2)/(2*L),e=Math.sqrt(Math.max(0,l1*l1-k*k));poleL.set(px,py,pz);nL.copy(poleL).addScaledVector(dL,-poleL.dot(dL)).normalize();cL.copy(dL).multiplyScalar(k).addScaledVector(nL,e);fL.copy(dL).multiplyScalar(L).sub(cL).normalize();
        h.quaternion.setFromUnitVectors(Y,poleL.copy(cL).normalize());a.position.copy(cL);a.quaternion.setFromUnitVectors(Y,fL)};
      return{q,g,a,viser,l2}});
    // la tête
    H.position.set(0,.68,.012);H.scale.set(1.09,1.02,1.05);B.add(H);
    {const t=mets(new T.SphereGeometry(.1,36,28),pe,0,.12,0,H);t.scale.set(.88,1.22,1.02);
      const dg=new T.SphereGeometry(.1,40,24,0,6.283,0,1.75);dg.rotateX(-.8);mets(dg,mat(0x6b4a38,.95,0,{envMapIntensity:.3}),0,.122,-.002,H).scale.set(.905,1.265,1.045);const cg=new T.SphereGeometry(.1,40,22,0,6.283,0,1.36);cg.rotateX(-.42);const ch=mets(cg,poil,0,.122,-.002,H);ch.scale.set(.93,1.31,1.08);      // cheveux courts, plus longs dessus
      const ba=mets(new T.SphereGeometry(.103,36,18,-.25,3.64,1.86,1.28),poil,0,.121,.001,H);ba.scale.set(.9,1.24,1.06);      // barbe
      for(const q of[-1,1]){const mo=os([q*.004,.082,.106],[q*.032,.07,.098],.0085,.006,poil,H);const so=os([q*.016,.158,.0985],[q*.056,.162,.083],.0075,.005,poil,H);
        const oe=mets(new T.SphereGeometry(.0125,16,12),blc,q*.034,.135,.088,H);oe.scale.set(1.15,.72,.6);mets(new T.SphereGeometry(.0062,12,10),mat(0x2a1a10,.3),q*.034,.135,.0945,H);
        const pa=mets(new T.SphereGeometry(.0138,16,8,0,6.283,0,1.35),pe,q*.034,.1365,.088,H);pa.scale.set(1.15,.76,.66);pa.rotation.x=.35;
        const v=mets(new T.TorusGeometry(.0265,.0015,8,36),or,q*.036,.13,.105,H);v.rotation.y=q*.16;os([q*.062,.138,.1],[q*.09,.138,.0],.0016,.0016,or,H);
        const o2=mets(new T.SphereGeometry(.025,16,12),pe,q*.09,.115,-.004,H);o2.scale.set(.42,1.15,.75);o2.rotation.y=-q*.3}
      os([-.011,.136,.109],[.011,.136,.109],.0015,.0015,or,H);
      const nz=mets(new T.ConeGeometry(.0165,.052,14),pe,0,.117,.107,H);nz.rotation.x=-.28;mets(new T.SphereGeometry(.0125,14,10),pe,0,.097,.113,H);
      const le=mets(new T.SphereGeometry(.02,16,10),mat(0xb5655a,.6),0,.062,.102,H);le.scale.set(1,.32,.4);}
    // la nouvelle télé, au mur du fond, en face de lui
    const ecranL=toile(640,360,()=>{});ecranL.generateMipmaps=false;ecranL.minFilter=T.LinearFilter;const tele=new T.Group();st.add(tele);bx(1.9,1.09,.05,noir,0,0,0,tele);bx(1.86,.012,.056,mat(0xb3211a,.5),0,-.535,.002,tele);mets(new T.PlaneGeometry(1.83,1.03),new T.MeshBasicMaterial({map:ecranL,color:0xb9b9b9,fog:false}),0,.004,.0265,tele);
    /* le match : Lyon en blanc contre Barcelone, vu de la tribune. k = le moment de la boucle (but à 14), n = le nombre de buts */
    const foule=document.createElement("canvas");foule.width=1100;foule.height=74;{const g=foule.getContext("2d");g.fillStyle="#10131c";g.fillRect(0,0,1100,74);for(let i=0;i<2600;i++){g.fillStyle=["#c9ccd2","#d9202e","#1d49b8","#5b6070","#8d7060","#f2f2f0"][i%6];g.globalAlpha=.35+Math.random()*.5;g.fillRect(Math.random()*1100,Math.random()*56,3,4)}g.globalAlpha=1;g.fillStyle="#0a1430";g.fillRect(0,58,1100,16);g.fillStyle="#fff";g.font="800 12px Archivo,Arial,sans-serif";for(let x=20;x<1100;x+=170)g.fillText("STUDIO ASH",x,71);}
    const equipe=[[-.92,.5],[-.55,.16],[-.6,.4],[-.6,.64],[-.52,.88],[-.2,.3],[-.25,.56],[-.15,.8],[.2,.2],[.28,.52],[.2,.84]];let dernier=-1;
    const petite=document.createElement("canvas");petite.width=214;petite.height=120;const gN=petite.getContext("2d"),grain=gN.createImageData(214,120),pt=new Uint32Array(grain.data.buffer);
    const neige=(g,t,force)=>{const b0=(t*.23%1.4-.2)*120;for(let y=0,i=0;y<120;y++){const barre=Math.abs(y-b0)<11?70:0,li=(y&1?-14:0)+(Math.random()<.04?60:0)+barre;for(let x=0;x<214;x++,i++){const v=Math.max(0,Math.min(255,Math.random()*Math.random()*250+li))|0;pt[i]=0xff000000|v<<16|v<<8|v}}
      gN.putImageData(grain,0,0);g.save();g.globalAlpha=force;g.imageSmoothingEnabled=false;g.drawImage(petite,0,0,640,360);g.restore();ecranL.needsUpdate=true};
    const match=(t,k,n,ru=0)=>{if(t-dernier<1/18&&t>=dernier)return;dernier=t;const g=ecranL.image.getContext("2d");if(ru>.02){const f=Math.sin(t*1.7)+Math.sin(t*4.3)>1.75;if(ru>=.98&&!f)return neige(g,t,1);jouer(g,t,k,n);g.drawImage(ecranL.image,18*Math.sin(t*40),0);return neige(g,t,Math.max(.72*ru,ru>=.98?.72:ru))}jouer(g,t,k,n)};
    const jouer=(g,t,k,n)=>{const bt=k>=14&&k<18.6,x01=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
      let bx0=.62*Math.sin(t*.42)+.2*Math.sin(t*1.13),by=.5+.32*Math.sin(t*.61+1);const att=x01(11.2,13.3,k),tir=x01(13.45,14,k);if(k>=11.2&&k<18.6){bx0+=(.7-bx0)*att;by+=(.42-by)*att;bx0+=(1.015-bx0)*tir;by+=(.53-by)*tir}
      const cx=Math.max(-.62,Math.min(.62,bx0*.75)),P=(X,Y)=>{const s=.66+.5*Y;return[320+(X-cx)*420*s,92+Y*236,s]};
      g.drawImage(foule,-230-cx*200,18);g.fillStyle="#2c8a3d";g.fillRect(0,90,640,270);for(let i=-10;i<10;i+=2){const a=P(i*.11,0),b=P((i+1)*.11,0),c=P((i+1)*.11,1.12),d=P(i*.11,1.12);g.fillStyle="#349a47";g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.fill()}
      g.strokeStyle="#ffffffd0";g.lineWidth=2;const li=(...q)=>{g.beginPath();q.forEach(([a,b],i)=>{const c=P(a,b);g[i?"lineTo":"moveTo"](c[0],c[1])});g.stroke()};li([-1,.03],[1,.03],[1,1],[-1,1],[-1,.03]);li([0,.03],[0,1]);for(const s of[-1,1]){li([s,.22],[s*.7,.22],[s*.7,.82],[s,.82]);li([s,.38],[s*.88,.38],[s*.88,.66],[s,.66])}{const c=P(0,.5);g.beginPath();g.ellipse(c[0],c[1],62,29,0,0,7);g.stroke()}
      for(const s of[-1,1]){const a=P(s,.43),b=P(s,.61),e=s*20;g.lineWidth=1;g.strokeStyle="#ffffff70";for(let i=0;i<=5;i++){const u=i/5,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-34);g.lineTo(x+e,y-26);g.lineTo(x+e,y);g.stroke()}g.strokeStyle="#fff";g.lineWidth=3.5;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[0],a[1]-34);g.lineTo(b[0],b[1]-38);g.lineTo(b[0],b[1]);g.stroke()}
      // les joueurs, du plus loin au plus près
      const J=[];for(const e of[0,1])equipe.forEach(([x,y],i)=>{const s=e?-1:1;let X=x*s*.92+bx0*.32+.05*Math.sin(t*.9+i*2+e*3),Y=y+.05*Math.sin(t*.7+i*1.7+e);if(i){const d=Math.hypot(X-bx0,(Y-by)*.6),a=Math.max(0,1-d/.45)*.62;X+=(bx0-X)*a+(e?.035:-.03)*a;Y+=(by-Y)*a+(e?.03:-.02)*a}else X=s*-.96;
        if(!e&&i===9&&k>=11.2&&k<14){X=bx0-.03-.24*tir;Y=by+.01}if(bt&&!e&&i){const a=x01(14.1,15.6,k);X+=(.78+.045*((i%4)-1.5)-X)*a;Y+=(.86+.03*(i%3)-Y)*a}J.push([X,Y,e,i])});J.sort((a,b)=>a[1]-b[1]);
      for(const[X,Y,e,i]of J){const[x,y,s]=P(X,Y);if(x<-20||x>660)continue;const r=Math.sin(t*11+i*1.9+e)*5*s,saut=bt&&!e&&i?Math.abs(Math.sin(t*8+i))*7:0,u=y-saut;g.fillStyle="#0004";g.beginPath();g.ellipse(x+5,y,9*s,3*s,0,0,7);g.fill();g.lineCap="round";g.strokeStyle=e?"#14204a":"#f4f4f2";g.lineWidth=3.4*s;g.beginPath();g.moveTo(x-1,u-11*s);g.lineTo(x-2+r,u);g.moveTo(x+1,u-11*s);g.lineTo(x+2-r,u);g.stroke();
        const c=i?e?"#7a1238":"#f7f7f5":e?"#e8d23a":"#2ab36a";g.fillStyle=c;g.fillRect(x-4.4*s,u-23*s,8.8*s,13*s);if(i){if(e){g.fillStyle="#1d3f9c";g.fillRect(x-1.6*s,u-23*s,3.2*s,13*s)}else{g.fillStyle="#d9202e";g.fillRect(x-1.4*s,u-23*s,1.4*s,10*s);g.fillStyle="#1d49b8";g.fillRect(x,u-23*s,1.4*s,10*s)}}
        g.strokeStyle=c;g.lineWidth=2.8*s;g.beginPath();const h=bt&&!e&&i?-33:-14;g.moveTo(x-4*s,u-21*s);g.lineTo(x-8*s,u+h*s);g.moveTo(x+4*s,u-21*s);g.lineTo(x+8*s,u+h*s);g.stroke();g.fillStyle=i%3?"#d9a284":"#7a4f36";g.beginPath();g.arc(x,u-27*s,3.7*s,0,7);g.fill();g.fillStyle="#20140e";g.beginPath();g.arc(x,u-28.2*s,3.7*s,3.3,6.1);g.fill()}
      {const[x,y,s]=P(bx0,by),h=tir>0&&tir<1?26*Math.sin(tir*3.14):Math.abs(Math.sin(t*3.1))*5;g.fillStyle="#0005";g.beginPath();g.ellipse(x+3,y,4*s,1.6*s,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(x,y-3-h,3.6*s,0,7);g.fill()}
      // le bandeau : équipes, score et temps
      const buts=n<1?1:1+(k>=14?n:n-1)%4+(0),mn=61+Math.floor(t/4)%29,ss=String(Math.floor(t*3)%60).padStart(2,"0");g.textBaseline="middle";g.textAlign="center";g.fillStyle="#0b1230ee";g.fillRect(20,28,250,34);g.fillStyle="#f7f7f5";g.fillRect(20,28,66,34);g.fillStyle="#7a1238";g.fillRect(150,28,64,34);g.fillStyle="#16265c";g.font="800 19px Archivo,Arial,sans-serif";g.fillText("LYON",53,46);g.fillStyle="#fff";g.fillText("BCN",182,46);g.font="800 22px Archivo,Arial,sans-serif";g.fillText(buts+" - 1",118,46);g.font="700 15px Archivo,Arial,sans-serif";g.fillText(mn+":"+ss,242,46);
      if(k>=14.2&&k<18.6){const a=x01(14.2,14.6,k)*(1-x01(18.1,18.6,k));g.globalAlpha=a;g.fillStyle="#d9202e";g.fillRect(0,262,640,62);g.fillStyle="#1d49b8";g.fillRect(0,318,640,6);g.fillStyle="#fff";g.textAlign="left";g.font="800 expanded 38px Archivo,Arial,sans-serif";g.fillText("BUT !",40,293);g.textAlign="right";g.font="800 32px Archivo,Arial,sans-serif";g.fillText("18  CHERKI",600,293);g.globalAlpha=1}
      ecranL.needsUpdate=true};
    const w1=V3(),w2=V3(),dO=V3(),S=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},REL=V3(),MAIN=V3(),nuageL=nuage();let parti=false;
    /* r : k (0-20), n, contact (point du passage), aToi (0-1 : Lucas tient le joint) */
    const epaule=v=>{G.updateWorldMatrix(true,true);return bras2[1].g.getWorldPosition(v)};
    const bouger=(t,r)=>{const k=r.k,l2=Math.min(1,Math.max(0,(large-.5)/.85));coinL.position.x=.9+.68*l2;coinL.position.z=-5.72+.3*l2;G.scale.setScalar(.9+.22*l2);tele.position.set(1.6+.57*l2,1.93+.02*l2,-9.62);tele.scale.setScalar(.6+.4*l2);
      const ru=r.ru,va=1-ru,bouche=va*S(7.1,8.1,k)*(1-S(9.4,10.4,k)),tire=va*S(8,8.3,k)*(1-S(9.1,9.4,k)),passe=va*(S(4.5,5.5,k)*(1-S(6,7,k))+S(11,11.9,k)*(1-S(12.3,13.2,k))),souffle2=va*S(9.5,10,k)*(1-S(10.9,11.6,k)),regard=va*Math.max(S(4.2,4.9,k)*(1-S(6.3,7.1,k)),S(10.8,11.4,k)*(1-S(12.4,13.1,k)));
      // la panique, en boucle de 9 s : mains sur la tête en regardant partout, puis « mais qu'est-ce qui se passe ? » vers la télé
      const c9=(t%9+9)%9,tete9=r.pa*S(.1,.7,c9)*(1-S(4.7,5.4,c9)),quoi=r.pa*S(5.6,6.1,c9)*(1-S(8.1,8.8,c9));
      G.rotation.y=3;G.position.y=.016*tete9*Math.abs(Math.sin(t*8));
      const ph=((window.lova?.pos()||0)-.67)*86.25/60*6.2832,fr=r.hoche*(1-.7*bouche)*(1-.5*passe),bt=fr*Math.pow(.5+.5*Math.cos(ph),1.6),bal=fr*Math.cos(ph/2);
      B.rotation.set(.06*bt+(.07+.012*Math.sin(t*1.7))+.07*S(11.2,13.8,k)*va+.13*quoi,.03*Math.sin(t*.9)+.12*passe+.2*tete9*Math.sin(t*2.3),.02*Math.sin(t*1.3)-.09*passe+.06*tete9*Math.sin(t*5.2)+.055*bal);H.position.y=.68-.014*bt;
      H.rotation.set(-.1-.05*r.hoche+.42*bt+.05*tire+.02*Math.sin(t*2.1),(.1*Math.sin(t*.5))*(1-regard)*(1-bouche)+1.05*regard+.75*souffle2*(1-regard)+.95*tete9*Math.sin(t*2.3+.4)+r.pa*.025*Math.sin(t*21),.03*Math.sin(t*1.1)+.12*quoi*Math.sin(t*3)+.17*bal);
      G.updateWorldMatrix(true,true);
      bras2.forEach(b=>{MAIN.set(b.q*.1,-.315,.27);MAIN.y+=.004*Math.sin(t*2+b.q);
        if(b.q>0){H.updateWorldMatrix(true,false);REL.set(.035,.045,.165).applyMatrix4(H.matrixWorld);b.g.worldToLocal(REL);const m=bouche;MAIN.multiplyScalar((1-m)*(1-m));w1.set(.12,-.08,.4);MAIN.addScaledVector(w1,2*m*(1-m)).addScaledVector(REL,m*m);if(passe>0){w1.copy(r.contact);b.g.worldToLocal(w1);w1.multiplyScalar(Math.max(.1,1-.04/w1.length()));MAIN.lerp(w1,passe)}}
        if(tete9>0){H.updateWorldMatrix(true,false);w1.set(b.q*.125,.19,.0).applyMatrix4(H.matrixWorld);b.g.worldToLocal(w1);MAIN.lerp(w1,tete9)}
        if(quoi>0){w1.set(b.q*.3,-.12+.05*Math.sin(t*7+b.q),.32);MAIN.lerp(w1,quoi)}b.viser(MAIN,b.q*(.75+.5*tete9),-.6+.5*tete9,-.45+.3*tete9)});
      if(k<9.5)parti=false;if(k>=9.5&&!parti){parti=true;H.updateWorldMatrix(true,false);w1.set(0,.062,.14).applyMatrix4(H.matrixWorld);w2.set(0,.38,1).transformDirection(H.matrixWorld);nuageL.go(w1,w2)}nuageL.maj(parti?k-9.5:-1);
      // le joint dans sa main : position et direction
      const a=bras2[1];a.a.updateWorldMatrix(true,false);w1.set(.012,-a.l2-.06,.012).applyMatrix4(a.a.matrixWorld);dO.set(0,.1,1).transformDirection(H.matrixWorld);w2.set(-.35,.75,-.55).normalize().lerp(dO,bouche).normalize();match(t,k,r.n,r.tv);
      return{main:w1,dir:w2,tire}};
    return{bouger,epaule}})();

  // le cadre : Yamal 19 et Ronaldinho à Paris, Ronaldinho à Barcelone. Les photos se règlent dans index.html (IMAGES)
  const photo=(tex,src,x,y,l,h)=>{if(!src)return;const i=new Image();i.crossOrigin="anonymous";
    i.onload=()=>{const g=tex.image.getContext("2d"),k=Math.max(l/i.width,h/i.height),a=l/k,b=h/k;g.drawImage(i,(i.width-a)/2,(i.height-b)*.3,a,b,x,y,l,h);tex.needsUpdate=true};i.src=src};
  const cadre=toile(2260,1024,(g,W,H)=>{
    g.fillStyle="#efe9dc";g.fillRect(0,0,W,H);
    const maillot=(x,fond,bandes,col,num,nom,sous,dos="RONALDINHO")=>{const L=640,A=800,y=64;g.save();g.beginPath();g.rect(x,y,L,A);g.clip();
      const d=g.createRadialGradient(x+L/2,y+A*.42,40,x+L/2,y+A/2,A*.7);d.addColorStop(0,fond[0]);d.addColorStop(1,fond[1]);g.fillStyle=d;g.fillRect(x,y,L,A);
      g.translate(x+L/2,y+90);g.beginPath();g.moveTo(-88,0);g.quadraticCurveTo(0,70,88,0);g.lineTo(190,38);g.lineTo(292,232);g.lineTo(196,284);g.lineTo(166,228);g.lineTo(172,640);g.lineTo(-172,640);g.lineTo(-166,228);g.lineTo(-196,284);g.lineTo(-292,232);g.lineTo(-190,38);g.closePath();
      g.save();g.clip();bandes(g);const o=g.createLinearGradient(-200,0,220,0);o.addColorStop(0,"#0006");o.addColorStop(.35,"#0000");o.addColorStop(.7,"#0000");o.addColorStop(1,"#0007");g.fillStyle=o;g.fillRect(-300,0,600,660);g.restore();
      g.lineWidth=13;g.strokeStyle=col;g.beginPath();g.moveTo(-88,0);g.quadraticCurveTo(0,70,88,0);g.stroke();
      g.textAlign="center";g.fillStyle=col;g.font="700 44px Albert Sans,Arial,sans-serif";g.fillText(dos,0,170);g.font="700 270px Albert Sans,Arial,sans-serif";g.fillText(num,0,420);g.restore();
      g.fillStyle="#1c2321";g.textAlign="center";g.font="700 34px Albert Sans,Arial,sans-serif";g.fillText(nom,x+L/2,922);g.font="400 26px Albert Sans,Arial,sans-serif";g.fillText(sous,x+L/2,962)};
    maillot(86,["#35506f","#0b1420"],c=>{c.fillStyle="#14224f";c.fillRect(-300,0,600,660);c.fillStyle="#fff";c.fillRect(-62,0,124,660);c.fillStyle="#c8102e";c.fillRect(-46,0,92,660)},"#ffffff","19","PARIS","Mercato de rêve","YAMAL");maillot(810,["#35506f","#0b1420"],c=>{c.fillStyle="#14224f";c.fillRect(-300,0,600,660);c.fillStyle="#fff";c.fillRect(-62,0,124,660);c.fillStyle="#c8102e";c.fillRect(-46,0,92,660)},"#ffffff","10","PARIS","2001 – 2003");
    maillot(1534,["#7a5a35","#1d120b"],c=>{for(let i=-5;i<5;i++){c.fillStyle=i%2?"#a50044":"#0b3a8f";c.fillRect(i*62,0,62,660)}},"#f6c21c","10","BARCELONA","2003 – 2008")});
  photo(cadre,IM.ronaldinhoPSG,810,64,640,800);photo(cadre,IM.ronaldinhoBarca,1534,64,640,800);
  {const c=new T.Group();c.position.set(4.24,2.98,-9.66);st.add(c);const l=2.45,h=1.11;
    mets(new T.PlaneGeometry(l,h),new T.MeshBasicMaterial({map:cadre,color:new T.Color(.62,.62,.6),fog:false}),0,0,.03,c);
    for(const s of[-1,1]){bx(l+.12,.06,.07,noir,0,s*(h/2+.03),.02,c);bx(.06,h,.07,noir,s*(l/2+.03),0,.02,c)}
    bx(.9,.035,.05,metal,0,h/2+.17,.16,c);bx(.84,.012,.03,lum(3,2.4,1.7),0,h/2+.148,.16,c)}

  // LEWITT LCT 440 PURE : corps noir à pans coupés, grille ajourée, capsule dorée cerclée de vert
  const mi=new T.Group();mi.position.set(3.1,1.62,-4.1);st.add(mi);
  const tete=new T.Group();mi.add(tete);
  const corps=mat(0x23282b,.42,.55,{envMapIntensity:1.25}),arme=mat(0x15181a,.5,.35,{envMapIntensity:1});
  const pan=(l,p,c,h,m,y,q=tete,b=.006)=>{const s=new T.Shape(),X=l/2,Z=p/2;[[-X+c,-Z],[X-c,-Z],[X,-Z+c],[X,Z-c],[X-c,Z],[-X+c,Z],[-X,Z-c],[-X,-Z+c]].forEach((a,i)=>i?s.lineTo(...a):s.moveTo(...a));s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2});g.translate(0,0,b);g.rotateX(-Math.PI/2);return mets(g,m,0,y,0,q)};
  pan(.35,.24,.05,.36,corps,-.36);pan(.375,.265,.055,.025,corps,-.012);pan(.35,.24,.05,.03,corps,.445);pan(.29,.18,.04,.03,corps,.472);
  for(const a of[-1,1])for(const b of[-1,1])bx(.034,.45,.03,corps,a*.15,.225,b*.095,tete);
  const maille=toile(256,256,g=>{g.fillStyle="#fff";for(let j=0;j<9;j++)for(let i=-1;i<9;i++){g.lineWidth=8;g.strokeStyle="#fff";g.beginPath();for(let k=0;k<=6;k++){const a=k/6*6.283+.5236;g.lineTo(i*32+(j%2?16:0)+Math.cos(a)*18.5,j*28.44+Math.sin(a)*18.5)}g.stroke()}});
  maille.wrapS=maille.wrapT=T.RepeatWrapping;const treillis=(u,v)=>{const t=maille.clone();t.repeat.set(u,v);t.needsUpdate=true;return new T.MeshStandardMaterial({color:0x6d7675,map:t,transparent:true,roughness:.35,metalness:.8,envMapIntensity:1.5,side:T.DoubleSide,depthWrite:false,fog:false})};
  const tf=treillis(2.1,3),tc=treillis(1.2,3);
  for(const s of[-1,1]){const a=mets(new T.PlaneGeometry(.275,.44),tf,0,.227,s*.118,tete);a.renderOrder=s>0?8:3;const b=mets(new T.PlaneGeometry(.17,.44),tc,s*.171,.227,0,tete);b.rotation.y=Math.PI/2;b.renderOrder=6}
  const doree=mat(0xe0a860,.3,.75,{envMapIntensity:1.6,emissive:0x6b4318,emissiveIntensity:.8}),verte=mat(0x63c132,.45,.1,{emissive:0x3f9a1c,emissiveIntensity:1.1});
  for(const s of[-1,1]){const c=mets(new T.CylinderGeometry(.088,.088,.012,48),doree,0,.265,s*.03,tete);c.rotation.x=Math.PI/2;const r=mets(new T.TorusGeometry(.099,.013,10,56),verte,0,.265,s*.028,tete);r.scale.z=.8;
    mets(new T.SphereGeometry(.01,10,8),arme,0,.265,s*.037,tete);for(let i=0;i<16;i++){const a=i/16*6.283;mets(new T.SphereGeometry(.006,8,6),arme,Math.cos(a)*.099,.265+Math.sin(a)*.099,s*.041,tete)}}
  {const c=cy(.108,.045,arme,0,.265,0,tete,.108,48);c.rotation.x=Math.PI/2;cy(.03,.12,arme,0,.1,0,tete,.075,20)}
  const plaque=toile(512,512,g=>{g.clearRect(0,0,512,512);g.fillStyle=g.strokeStyle="#c9d6d4";g.textAlign="center";g.font="500 38px Michroma,Arial,sans-serif";g.fillText("LCT 440 PURE",256,70);g.font="700 58px Michroma,Arial,sans-serif";g.fillText("LEWITT",256,470);
    g.translate(256,268);g.lineJoin="round";for(let k=0;k<3;k++){g.save();g.rotate(k*2.0944);g.lineWidth=13;g.beginPath();g.moveTo(-84,58);g.quadraticCurveTo(-78,-34,0,-104);g.quadraticCurveTo(26,-92,44,-62);g.stroke();g.beginPath();g.moveTo(-46,34);g.quadraticCurveTo(-34,-22,8,-56);g.stroke();g.restore()}});
  mets(new T.PlaneGeometry(.225,.29),new T.MeshStandardMaterial({map:plaque,transparent:true,roughness:.4,metalness:.4,emissive:0x8fb5af,emissiveMap:plaque,emissiveIntensity:.45,fog:false}),0,-.19,.1285,tete);
  // suspension : deux arceaux, leurs colonnettes et les élastiques
  pan(.43,.32,.08,.03,arme,-.045);pan(.43,.32,.1,.03,arme,-.43);cy(.085,.1,arme,0,-.47,0,tete,.085,32);cy(.07,.09,metal,0,-.39,0,tete,.07,32);
  const arc=(()=>{const s=new T.Shape();s.absarc(0,0,.335,-.95,.95,false);s.absarc(0,0,.28,.95,-.95,true);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.022,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:24});g.rotateX(-Math.PI/2);return g})();
  const fil=(A,B)=>{const d=B.clone().sub(A),c=mets(new T.CylinderGeometry(.0055,.0055,d.length(),6),arme,0,0,0,tete);c.position.copy(A).add(B).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())};
  for(const s of[0,Math.PI]){for(const y of[-.13,-.32])mets(arc,arme,0,y,0,tete).rotation.y=s;
    for(const a of[-.8,-.27,.27,.8]){const x=Math.cos(a+s),z=Math.sin(a+s);cy(.012,.19,arme,x*.307,-.215,z*.307,tete,.012,12);
      fil(new T.Vector3(x*.29,-.12,z*.29),new T.Vector3(x*.2,-.035,z*.15));fil(new T.Vector3(x*.29,-.31,z*.29),new T.Vector3(x*.2,-.42,z*.15))}}
  cy(.018,1.12,metal,0,-1.06,0,mi);cy(.24,.03,sombre,0,-1.6,0,mi);

  // platine vinyle, lampe et bac à disques
  const pl=new T.Group();pl.position.set(-3.75,0,-4.9);pl.rotation.y=.5;st.add(pl);
  bx(2.3,.06,.82,bois,0,.86,0,pl);bx(2.3,.05,.82,bois,0,.08,0,pl);for(const x of[-1.12,0,1.12])bx(.05,.8,.8,bois,x,.46,0,pl);
  const dis=[],DC=["#03846e","#effcf8","#191e1e","#1ed0b3","#3b2a22","#b34a2a","#0b5649"];for(let i=0;i<120;i++){const c=i%60,s=i<60?-1:1;dis.push({p:[s*.56-.5+c*.0168,.29+al()*.012,.02+al()*.04],s:[.0125,.36,.64],c:DC[Math.floor(al()*7)]})}
  serie(boiteU,mat(0xffffff,.7),dis,pl);
  bx(1.06,.11,.74,sombre,-.3,.945,0,pl);
  const pla=new T.Group();pla.position.set(-.42,1.02,0);pl.add(pla);cy(.335,.03,metal,0,0,0,pla,.335,72);
  // la pochette du medley : le logo CPdiv6, turquoise sur noir. Il sert aussi d'étiquette au disque
  let logoP=null;
  const pochette=(g,x,y,c,texte=true)=>{const K="#060d0b";g.save();g.translate(x,y);g.scale(c/512,c/512);g.beginPath();g.rect(0,0,512,512);g.clip();g.fillStyle=K;g.fillRect(0,0,512,512);
    const d=g.createRadialGradient(256,230,20,256,230,330);d.addColorStop(0,"#02594b");d.addColorStop(1,K);g.fillStyle=d;g.fillRect(0,0,512,512);
    if(logoP){const h=texte?372:352,w=h*676/700;g.drawImage(logoP,256-w/2,(texte?222:256)-h/2,w,h)}
    for(let i=0;i<2600;i++){const q=(i*7919%5120)/10,w=(i*104729%5120)/10;g.fillStyle=i%2?"rgba(0,0,0,.28)":"rgba(170,240,229,.13)";g.fillRect(q,w,1.6,1.6)}      // grain d'impression
    g.textAlign="center";g.fillStyle="#fff";g.strokeStyle=K;g.lineWidth=12;g.font="800 expanded 62px Archivo,Arial,sans-serif";if(texte){g.strokeText("STUDIO ASH",256,488,470);g.fillText("STUDIO ASH",256,488,470)}g.restore()};
  const sillon=toile(1024,1024,(g)=>{g.fillStyle="#08080c";g.fillRect(0,0,1024,1024);for(let r=205;r<500;r+=3){g.strokeStyle=r%57<4?"#000":`rgba(${90+r%31},${112+r%31},${106+r%31},.5)`;g.lineWidth=1.1;g.beginPath();g.arc(512,512,r,0,7);g.stroke()}
    g.save();g.beginPath();g.arc(512,512,196,0,7);g.clip();pochette(g,316,316,392,false);g.restore();g.fillStyle="#08080c";g.beginPath();g.arc(512,512,12,0,7);g.fill()});
  const devant=toile(512,512,g=>pochette(g,0,0,512));photo(devant,IM.vinyle,0,0,512,512);
  if(!IM.vinyle){const refaire=()=>{pochette(devant.image.getContext("2d"),0,0,512);devant.needsUpdate=true;
      const g=sillon.image.getContext("2d");g.save();g.beginPath();g.arc(512,512,196,0,7);g.clip();pochette(g,316,316,392,false);g.restore();g.fillStyle="#08080c";g.beginPath();g.arc(512,512,12,0,7);g.fill();sillon.needsUpdate=true};
    document.fonts?.load?.("800 expanded 62px Archivo","STUDIO ASH").then(refaire,()=>{});
    avecLogo.push(i=>{logoP=document.createElement("canvas");logoP.width=676;logoP.height=700;const q=logoP.getContext("2d",{willReadFrequently:true});q.drawImage(i,0,0,676,700);
      repeindre(q,676,700,[[0,0,22,18],[45,0,22,18],[88,1,203,170],[128,1,203,170],[168,190,245,235],[205,190,245,235],[245,255,255,255],[256,255,255,255]],"#01cbaa");refaire()})}
  if(IM.vinyle){const i=new Image();i.crossOrigin="anonymous";i.onload=()=>{const g=sillon.image.getContext("2d"),c=Math.min(i.width,i.height);g.save();g.beginPath();g.arc(512,512,196,0,7);g.clip();g.drawImage(i,(i.width-c)/2,(i.height-c)/2,c,c,316,316,392,392);g.restore();g.fillStyle="#08080c";g.beginPath();g.arc(512,512,12,0,7);g.fill();sillon.needsUpdate=true};i.src=IM.vinyle}
  {const c=new T.Group();c.position.set(.49,1.12,-.24);c.rotation.set(-.2,-.12,0);pl.add(c);bx(.47,.47,.014,sombre,0,0,0,c);mets(new T.PlaneGeometry(.46,.46),mat(0xffffff,.55,0,{map:devant,emissive:0xffffff,emissiveMap:devant,emissiveIntensity:.16}),0,0,.009,c)}
  const vin=mets(new T.CircleGeometry(.325,96),mat(0xffffff,.3,.35,{map:sillon,envMapIntensity:1.2}),0,.02,0,pla);vin.rotation.x=-Math.PI/2;cy(.007,.06,metal,0,.04,0,pla);
  const bras=new T.Group();bras.position.set(.09,1.07,-.24);pl.add(bras);cy(.045,.07,metal,0,-.02,0,bras);
  {const b=cy(.009,.46,metal,0,.02,.23,bras);b.rotation.x=Math.PI/2;bx(.032,.022,.075,noir,0,.008,.47,bras);cy(.03,.06,noir,0,.02,-.05,bras).rotation.x=Math.PI/2}
  cy(.09,.02,sombre,.78,.9,-.1,pl);cy(.01,.5,metal,.78,1.15,-.1,pl);mets(new T.SphereGeometry(.1,24,16),chaud,.78,1.45,-.1,pl);

  // le tag bombé sur la devanture, sous la baie : le logo CPdiv6 (IMAGES.tag dans index.html, PNG à fond transparent) puis MIZAY, à la bombe crème, noire et turquoise
  const dessinerTag=(g,W,H,logo)=>{g.clearRect(0,0,W,H);
    const L={M:[.94,[[.02,1.04],[.14,.02],[.46,.66],[.82,-.05],[.88,1.02]]],I:[.3,[[.16,0],[.1,1.04]]],Z:[.76,[[0,.1],[.72,.0],[.02,.98],[.78,.92]]],A:[.8,[[0,1.03],[.38,-.02],[.74,1.05]],[[.1,.7],[.72,.6]]],Y:[.78,[[.02,0],[.4,.5],[.8,-.06]],[[.4,.5],[.32,1.08]]]};
    const traits=[],h=300;let x=655;[..."MIZAY"].forEach((c,i)=>{const[l,...q]=L[c],d=(i%2?-1:1)*h*.045;for(const k of q)traits.push(k.map(([a,b])=>[x+a*h-b*h*.1,205+b*h+d]));x+=(l+.17)*h});
    const passe=(w,c,dx=0,dy=0)=>{g.lineWidth=w;g.strokeStyle=c;g.lineJoin=g.lineCap="round";for(const t of traits){g.beginPath();t.forEach(([x,y],i)=>g[i?"lineTo":"moveTo"](x+dx,y+dy));g.stroke()}};
    // le logo : sa silhouette épaissie en noir puis en turquoise, et par-dessus le dessin repeint aux couleurs du tag
    let bord=()=>{},peint=()=>{};
    if(logo){const k=Math.min(520/logo.width,540/logo.height),w=Math.round(logo.width*k),e=Math.round(logo.height*k),X=305-w/2,Y=352-e/2,toi=()=>{const c=document.createElement("canvas");c.width=w;c.height=e;const q=c.getContext("2d",{willReadFrequently:true});q.drawImage(logo,0,0,w,e);return[c,q]};
      bord=(r,c,dx=0,dy=0)=>{const[a,q]=toi();q.globalCompositeOperation="source-in";q.fillStyle=c;q.fillRect(0,0,w,e);for(let m=r;m>0;m-=9)for(let n=0;n<40;n++)g.drawImage(a,X+dx+Math.cos(n*Math.PI/20)*m,Y+dy+Math.sin(n*Math.PI/20)*m)};
      peint=()=>{const[a,q]=toi();repeindre(q,w,e,[[0,2,11,10],[45,2,11,10],[88,255,243,220],[128,255,243,220],[168,0,170,148],[205,0,170,148],[245,255,255,255],[256,255,255,255]],"#fff3dc");g.drawImage(a,X,Y)}}
    bord(34,"#000707",8,10);passe(118,"#000707",10,12);
    bord(21,"#00aa94",3,4);passe(90,"#00aa94",5,6);bord(8,"#00100e");passe(60,"#00100e");passe(45,"#fff3dc");passe(7,"#ffffff",-9,-10);peint();
    // coulures et nuage de bombe
    g.lineCap="round";traits.forEach((t,i)=>{const[x,y]=t[t.length-1];if(y<440)return;const h=48+i*29%60,c=i%2?"#00aa94":"#fff3dc";g.strokeStyle=c;g.lineWidth=9;g.beginPath();g.moveTo(x,y+12);g.lineTo(x,y+h);g.stroke();g.fillStyle=c;g.beginPath();g.arc(x,y+h,7,0,7);g.fill()});
    for(let i=0;i<260;i++){const a=i*2.4,q=(i*37%100)/100;g.globalAlpha=.55;g.fillStyle=i%3?"#00aa94":"#fff3dc";g.beginPath();g.arc(W/2+Math.cos(a)*(780+q*240),H/2+Math.sin(a)*(240+q*110),1.5+(i*13%5),0,7);g.fill()}g.globalAlpha=1};
  const tag=toile(2048,704,(g,W,H)=>dessinerTag(g,W,H));
  avecLogo.push(i=>{dessinerTag(tag.image.getContext("2d"),2048,704,i);tag.needsUpdate=true});
  const mTag=new T.Mesh(new T.PlaneGeometry(11,3.78),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...uv,m:{value:tag}},
    vertexShader:"varying vec3 w;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:`varying vec3 w;varying vec2 v;uniform sampler2D m;uniform float uD;uniform vec3 uBr;${RUINE}${BRUIT}void main(){vec4 t=texture2D(m,v);if(t.a<.01)discard;
      float R=ruine(w),n=bruit(w*vec3(1.6,1.6,1.))*.6+bruit(w*6.)*.4;vec3 c=t.rgb*(.62+.35*n);c=mix(c,c*vec3(.42,.34,.27),R);
      t.a*=mix(1.,smoothstep(.3,.46,n),R*.85);float d=length(cameraPosition-w);gl_FragColor=vec4(mix(uBr,c+onde(w),exp(-d*d*uD*uD)),t.a);}`}));
  mTag.position.set(0,17.25,.08);mTag.renderOrder=2;ville.add(mTag);

  /* ----- le dirigeable : il tourne au-dessus de la ville, une citation sur chaque flanc ----- */
  const dir=new T.Group(),helices=[],DL=17,DR=5;ville.add(dir);
  {const r=x=>DR*Math.pow(Math.max(0,1-Math.pow(Math.abs(x>0?x/15:x/19),2.35)),.62),pr=[];for(let i=0;i<=48;i++){const x=-19+34*i/48;pr.push(new T.Vector2(Math.max(.001,r(x)),x))}
    const g=new T.LatheGeometry(pr,56);g.rotateZ(-Math.PI/2);
    const flancs=[0,1].map(()=>toile(1536,480,()=>{})),PO='"Albert Sans",Arial,sans-serif';let nq=0;
    // une citation : l'originale en grand, son auteur dessous (un clic ouvre l'Instagram)
    const ecrire=(i,n)=>{const L=typeof CITATIONS==="undefined"?[]:CITATIONS,g=flancs[i].image.getContext("2d");g.clearRect(0,0,1536,480);g.textAlign="center";g.textBaseline="middle";
      if(!L.length)return flancs[i].needsUpdate=true;const[en,,ou,,qui="Kanye West"]=L[n%L.length];
      let z=176,l;do{z-=4;g.font=`800 ${z}px ${PO}`;l=[];let c="";for(const m of("“"+en+"”").split(" ")){const e=c?c+" "+m:m;if(c&&g.measureText(e).width>1230){l.push(c);c=m}else c=e}l.push(c)}while((l.length*z*1.02>286||l.some(k=>g.measureText(k).width>1250))&&z>40);
      g.fillStyle="#fff";l.forEach((k,j)=>g.fillText(k,768,208+(j-(l.length-1)/2)*z*1.02));g.fillStyle="#7ff0e0";g.font=`700 54px ${PO}`;g.fillText(qui+", "+ou,768,404);flancs[i].needsUpdate=true};
    const vus=[0,1];dir.userData.suivante=i=>{vus[i]=++nq+1;ecrire(i,vus[i])};const tout=()=>[0,1].forEach(i=>ecrire(i,vus[i]));tout();
    if(document.fonts?.load)Promise.all([`800 100px ${PO}`,`700 46px ${PO}`].map(f=>document.fonts.load(f,"“Aa”"))).then(tout,()=>{});
    // habillage Barcelone : trencadís de Gaudí autour de la coque, panots des trottoirs sur les ailerons
    const GAUDI=`vec2 al(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      vec3 eclat(float h){return h<.2?vec3(.01,.30,.24):h<.40?vec3(.03,.60,.50):h<.60?vec3(.90,.80,.62):h<.72?vec3(.82,.23,.05):h<.82?vec3(.68,.08,.05):h<.92?vec3(.03,.13,.42):vec3(.90,.52,.06);}
      vec4 mosaique(vec2 p,float N){vec2 i=floor(p),f=fract(p),id=vec2(0.);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),k=i+g;k.y=mod(k.y,N);vec2 o=g+.12+.76*al(k)-f;float d=dot(o,o);if(d<a){b=a;a=d;id=k;}else if(d<b)b=d;}
        float h=al(id+7.3).x;return vec4(mix(vec3(.62,.58,.48),eclat(h)*(.78+.44*al(id+2.1).y),smoothstep(.03,.12,sqrt(b)-sqrt(a))),al(id+4.7).x);}`;
    const peau=new T.ShaderMaterial({uniforms:{...uv,m:{value:flancs[0]},m2:{value:flancs[1]}},vertexShader:"varying vec3 w,n,q;void main(){q=position;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader:`varying vec3 w,n,q;uniform sampler2D m,m2;uniform float uT,uD;uniform vec3 uBr;${RUINE}${GAUDI}void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);
        vec3 b=vec3(.05,.075,.072);float ha=.5+.5*N.y;vec3 c=b*(.35+.75*ha)+vec3(.30,.16,.06)*pow(1.-ha,2.)*.55+vec3(.02,.42,.36)*pow(1.-max(dot(N,V),0.),3.)*.45;      // la lune dessus, les réverbères dessous
        if(uJ>.5)c=vec3(.62,.66,.66)*soleil(N);
        float a=atan(q.z,q.y)*16./6.2832,l=min(fract(a),1.-fract(a));c*=1.-.35*smoothstep(.035,.0,l);
        // le bord ondule comme le banc du parc Güell : liseré crème, puis les éclats de céramique
        float an=atan(q.z,q.y),h=abs(abs(an)-1.5708),bo=max(abs(q.x-.2)-10.9+.55*sin(an*8.),(h-1.03+.07*sin(q.x*1.35))*5.);
        vec4 ec=mosaique(vec2(q.x*1.12,(an/6.2832+.5)*30.),30.);float jo=uJ>.5?1.:0.,br=pow(max(0.,sin(uT*1.3+ec.a*40.)),24.)*.5*(1.-jo);
        vec3 ce=ec.rgb*mix(vec3(.30+.42*ha)+vec3(.10,.05,.01)*(1.-ha),vec3(1.)*soleil(N),jo)*(.85+.3*ec.a)+br*ec.rgb;
        c=mix(c,vec3(.86,.78,.62)*mix(.32+.35*ha,.95,jo),smoothstep(-.34,-.26,bo));c=mix(c,ce,smoothstep(-.04,.04,bo));
        vec2 t=vec2((q.z>0.?1.:-1.)*(q.x-.2)/24.+.5,atan(q.y,abs(q.z))*.52+.5);
        if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){vec4 k=texture2D(m,t),k2=texture2D(m2,t);if(q.z<0.)k=k2;float p=.92+.08*sin(uT*2.2-t.x*9.);c=mix(c,k.rgb*k.rgb*(uJ>.5?.8:1.35)*p*(uJ>.5?vec3(.05,.35,.3):vec3(1.)),k.a);}
        c+=onde(w);float d=length(cameraPosition-w)*uD;gl_FragColor=vec4(mix(uBr,c,exp(-d*d*.07)),1.);}`});
    pose(g,peau,0,0,0,dir);
    const gris=pierre([.24,.31,.30],{y:20,h:90}),turq=new T.ShaderMaterial({side:T.DoubleSide,uniforms:uv,vertexShader:"varying vec3 w,n,q;void main(){q=position;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader:`varying vec3 w,n,q;uniform float uD;uniform vec3 uBr;${RUINE}void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec2 p=q.xy/2.3,f=fract(p)-.5,a=abs(f);
        float r=length(f),pe=min(length(f-vec2(sign(f.x)*.19,0.)),length(f-vec2(0.,sign(f.y)*.19))),l=smoothstep(.035,.012,abs(pe-.15))+smoothstep(.07,.045,r)+smoothstep(.035,.012,abs(r-.42))+smoothstep(.465,.49,max(a.x,a.y));      // la fleur du panot
        vec3 c=mix(vec3(.02,.42,.35),vec3(.88,.80,.64),mix(min(l,1.),.38,smoothstep(.035,.11,max(fwidth(p.x),fwidth(p.y)))));c*=uJ>.5?vec3(1.)*soleil(N):vec3(.42+.28*N.y);c+=onde(w);float d=length(cameraPosition-w)*uD;gl_FragColor=vec4(mix(uBr,c,exp(-d*d*.07)),1.);}`}),f=new T.Shape();f.moveTo(0,0);f.lineTo(5.2,0);f.lineTo(3.6,0);f.lineTo(1.2,4.6);f.lineTo(-2.4,4.6);f.lineTo(-2,0);f.closePath();const fg=new T.ExtrudeGeometry(f,{depth:.28,bevelEnabled:false});fg.translate(-15.6,2.1,-.14);
    for(let i=0;i<4;i++){const o=pose(fg,turq,0,0,0,dir);o.rotation.x=i*Math.PI/2+Math.PI/4}
    pose(new T.BoxGeometry(7,1.7,2),gris,1.2,-5.6,0,dir);{const o=pose(new T.CylinderGeometry(1,1,1.7,20),gris,4.7,-5.6,0,dir);o.scale.z=1}
    pose(new T.BoxGeometry(6.2,.62,2.06),lueur(2.6,1.7,.8),1.2,-5.4,0,dir);for(let i=0;i<6;i++)pose(new T.BoxGeometry(.16,.7,2.1),gris,-1.4+i*1.04,-5.4,0,dir);
    for(const q of[-1,1]){const o=pose(new T.CylinderGeometry(.42,.3,1.7,14),gris,-.8,-5.5,q*2.1,dir);o.rotation.z=Math.PI/2;pose(new T.BoxGeometry(.3,.16,1.3),gris,-.8,-5.5,q*1.4,dir);const h=new T.Group();h.position.set(-1.75,-5.5,q*2.1);dir.add(h);pose(new T.BoxGeometry(.06,2.3,.2),gris,0,0,0,h);helices.push(h)}
    dir.userData.feu=[[15.05,0,0],[-18.6,0,0],[1.2,-6.65,0]].map(a=>pose(boule,lueur(5,.35,.3),...a,dir));dir.userData.feu.forEach(o=>o.scale.setScalar(.24))}
  dir.rotation.order="YXZ";let dirT=null,dirF=0;
  const majDir=(e,p,nk)=>{const o=Math.max(0,Math.min(1,(1.35-large)/.9)),t=e.t;      // téléphone : tour plus serré, dirigeable plus petit
    dir.visible=p>.335&&p<.52;if(!dir.visible){dirT=null;return}
    if(dirT===null){dirT=t;dirF=0}
    // un tour en 50 s, autour du studio : il ralentit quand un flanc nous fait face et file dans les virages
    const u=(t-dirT)*.1257-.55,a=u-.36*Math.sin(2*u),c=Math.cos(a),s=Math.sin(a),rx=46-o*30,rz=29,f=Math.floor(u/Math.PI);
    if(f>dirF){dirF=f;dir.userData.suivante(f%2?0:1)}else if(f<0)dirF=0;      // la citation change sur le flanc caché
    dir.position.set(-10+o*1.5+rx*s-nk.cam*90,53.5-c*3+Math.sin(t*.45)*.6+o*1,21+rz*c);dir.scale.setScalar(1.28-.38*o);
    dir.rotation.set(-.05*c-.10*s*s,Math.atan2(rz*s,rx*c),Math.sin(t*.31)*.015);
    helices.forEach(h=>h.rotation.x=t*19);dir.userData.feu.forEach((f,i)=>f.visible=(t*.8+i*.33)%1<.5)};
  const zoneDir=(L,H)=>{if(!dir.visible)return null;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const x of[-17,15])for(const y of[-5,5]){dec.set(x,y,3);dir.localToWorld(dec);dec.project(cam);if(dec.z>1)return null;const X=(dec.x+1)/2*L,Y=(1-dec.y)/2*H;a=Math.min(a,X);b=Math.min(b,Y);c=Math.max(c,X);d=Math.max(d,Y)}
    a=Math.max(0,a);c=Math.min(L,c);return c-a>40&&d-b>30&&d>70&&b<H*.8?[a,b,c-a,d-b]:null};

  // lumières
  const lp=(c,i,d,x,y,z)=>{const l=new T.PointLight(c,i,d,2);l.position.set(x,y,z);st.add(l);return l};
  if(J){lp(0xffedd0,72,16,-2.9,2.8,-.7);lp(0xe2eeff,85,16,2.9,3,-.7);lp(0xffffff,30,13,0,3.7,-4.6)}else{lp(0xffc48c,17,12,-2.9,2.7,-.7);lp(0xc4d6e4,11,12,2.9,3,-.7);lp(0xfff1e0,18,13,0,3.35,-3.9)}      // les réverbères et le ciel de la ville par la baie, puis un plafonnier neutre
  for(const x of[-3.7,3.7])lp(0xffb877,11,8,x,3.5,-7.8);     // les lampadaires sur la pierre
  lp(0xffd9b4,6,3.4,.5,2.75,-4.7);                                     // lumière chaude sur l'ingé son
  

  /* ================= CAMÉRA ================= */
  // p, position (3), point regardé (3)
  const O=courbe([[0,0,0,30, 0,2.6,-12],[.03,0,-.4,28.5, 0,1.4,-12],[.1,0,-4,14, 0,-17,-11],[.19,1.4,-8.6,-1.5, 0,-26,-12]]);
  const V=courbe([[.33,-78,128,124, -8,4,-48],[.385,-44,88,120, -4,8,-42],[.425,-19,60,115, 0,14,-30],[.455,-9.5,38,96, 0,11,0],[.48,-2.8,18.5,75, 0,8.6,14],[.5,-.4,7.6,53, 0,8,12],[.515,0,4.5,36.5, 0,9.6,5],[.528,0,5.4,25.5, 0,14.5,0],[.541,0,10.6,16.2, 0,19.6,-4],[.554,0,17.2,9.4, 0,21.6,-8],[.567,0,21.1,4.2, 0,21.65,-8.4],[.585,0,21.97,-.75, 0,21.5,-8.4],[.615,.2,21.9,-1.7, .5,21.45,-8],
    [.655,1.6,21.72,-2.2, 2.85,21.42,-4.2],[.72,2.05,21.76,-2.05, 2.92,21.42,-4.2],[.775,.95,22.25,-3.7, .05,21.38,-7.4],[.85,-.85,22.2,-3.7, -.05,21.38,-7.4],[.905,-2.98,21.98,-3.95, -3.9,20.86,-5.0],[1,-3.15,21.82,-3.95, -3.9,20.88,-4.97]]);
  const cible=new T.Vector3(),dec=new T.Vector3(),objet=new T.Object3D(),teinte=new T.Color();
  let large=1,range=false;
  function tailler(a,r){cam.aspect=a;large=a;cam.updateProjectionMatrix();espace.userData.e.material.uniforms.uR.value=r;nue.uK.value=Math.max(.45,Math.min(1.5,a))}

  /* e : t, p, fin, arrivee (0-1), sx, sy (souris), fond (couleur affichée), eteint (0-1 : extinction vers la réservation) */
  function maj(e){
    const enBas=e.fin>0,p=enBas?.012*(1-e.fin):e.p,sol=!enBas&&p>.3;
    fondu.value=enBas?1-e.fin:Math.min(1,Math.max(0,(p-.125)/.055));
    espace.visible=enBas||p<.182;ville.visible=sol&&p<.6;st.visible=sol&&p>.4;
    nue.uA.value=enBas?0:Math.min(1,Math.max(0,(p-.11)/.06))*Math.min(1,Math.max(0,(.42-p)/.08))*(1-.68*Math.min(1,Math.max(0,(p-.165)/.03))*Math.min(1,Math.max(0,(.35-p)/.03)));nuages.visible=nue.uA.value>0;nue.uP.value=p*9;
    nue.uJc.value=enBas?0:e.jour||0;
    const k=(sol?V:O)(p);
    cam.position.set(k[0],k[1],k[2]);cible.set(k[3],k[4],k[5]);
    const pose1=(a,b)=>{const o=Math.min(1,Math.max(0,(p-a)/(b-a)));return sol?o*o*(3-2*o):0};      // passage doux, sans saut
    const fov=(45+2*pose1(.45,.57))*(large<1?1.28:1);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
    if(!sol)cam.position.z+=(1-e.arrivee)*12;
    cam.lookAt(cible);
    // la bombe : e.nk = {chute 0-1 ou -1, s : secondes depuis l'explosion, onde (m), bord, voile, poussiere, cam 0-1, secousse, neon}
    const nk=e.nk;vole(nk,e.t);souffle.value=nk.onde;bordOnde.value.set(...nk.bord);apres.visible=nk.onde>0||nk.s>=0;nuke.uS.value=nk.s;nuke.uAl.value=nk.voile;majBoum(nk);poussiere.value=nk.poussiere;
    majDir(e,p,nk);majOgive(nk);
    neonT.color.setScalar(1.25*nk.neon);
    if(nk.cam>0){const s=Math.max(0,nk.s),m=1-Math.exp(-s*.42),haut=nk.chute>.7||nk.s>=0?1:0;dec.set(-22-4*m,46-4*m,112+34*m);cam.position.lerp(dec,nk.cam);dec.set(4,54+8*haut+15*m,-60);cible.lerp(dec,nk.cam);cam.lookAt(cible)}      // on recule et on lève les yeux avec le champignon
    if(nk.plan){const b=Math.max(0,nk.chute)*DUREE_CHUTE,u=Math.max(0,(b-1)/3.1),z=large<1?1.35:1;
      if(nk.plan===1){surRoute(avions[0],0,nk.vol,dec);cam.position.set(dec.x+19*z,dec.y-9,dec.z+17*z);cible.set(dec.x+1.5,dec.y-2.2-3.4*b*b,dec.z)}
      else{const f=large<1;cam.position.set(12,YC+(f?36:0)-10*u,ZC+(f?64:0)-14*u);cible.set(12,f?10:20,-62);if(f){cam.fov=fov*1.22;cam.updateProjectionMatrix()}}      // vue plongeante depuis le sud : la mer à droite, les collines au fond
      if(nk.plan===2)dir.visible=false;ville.localToWorld(cam.position);ville.localToWorld(cible);cam.lookAt(cible)}
    if(nk.secousse>0){const q=nk.secousse,t=e.t;cible.x+=(Math.sin(t*47)+Math.sin(t*31+1))*q;cible.y+=(Math.sin(t*53+2)+Math.sin(t*37))*q}
    const d=nk.plan?.4:sol?3-2.84*pose1(.41,.55):.6;       // la souris déplace un peu la tête
    dec.set(e.sx*d,e.sy*d*.5,0).applyQuaternion(cam.quaternion);cam.position.add(dec);cam.lookAt(cible);
    if(!sol)cam.rotateZ((1-e.arrivee)*.06+Math.max(0,p-.03)*3);else if(p<.55)cam.rotateZ(.187*((.55-p)/.22)**2);
    // aspiré dans l'écran du haut
    aspire.value=e.asp||0;
    if(e.asp>0){const q=e.asp,a=q**2.8,s=Math.min(1,q*1.7),o=s*s*(3-2*s);cta.getWorldPosition(dec);cible.lerp(dec,o);dec.z+=.17;cam.position.lerp(dec,a);cam.lookAt(cible);cam.rotateZ(a*1.5);cam.fov=fov+Math.sin(Math.PI*Math.min(1,q*1.02))*42;cam.updateProjectionMatrix()}
    // la brume prend la couleur du ciel affiché (inverse du réglage final de l'image)
    if(sol){const inv=v=>-Math.log(1-Math.min(.985,Math.pow(v,2.05)))/1.15;brume.value.setRGB(inv(e.fond.r),inv(e.fond.g),inv(e.fond.b));
      dens.value=p<.4?.0052+.03*((.4-Math.max(.33,p))/.07)**2:.0052;if(J)dens.value*=.5;dens.value+=nk.poussiere*.004;if(nk.plan===2)dens.value*=.36;
      const o=Math.min(1,Math.max(0,(p-.505)/.035)),q=o*o*(3-2*o);battants.forEach(b=>b.g.position.x=b.s*(.85+1.66*q))}
    if(st.visible){      const fm=duo(e.t,p,Math.min(1,Math.max(0,nk.ciel)));joint.updateWorldMatrix(true,false);plume.position.set(-.066,0,0).applyMatrix4(joint.matrixWorld);st.worldToLocal(plume.position);plume.scale.setScalar(1-.55*fm.main);plume.lookAt(cam.position.x,plume.getWorldPosition(dec).y,cam.position.z);braise.color.setRGB(2.2+Math.sin(e.t*1.3)*.9+fm.tire*7,.5+Math.sin(e.t*1.3)*.22+fm.tire*2,.09+fm.tire*.2);
      // il hoche la tête en rythme
      const cal=1-Math.max(fm.moi,fm.tourne,fm.passe);teteI.rotation.set((.05+.055*Math.sin(e.t*6.6-1.2))*cal+.2*fm.tourne+.07*fm.tire,.16*Math.sin(e.t*.37)*cal-.95*Math.max(fm.tourne,fm.passe*.8),.03*Math.sin(e.t*.8)*cal);brasI[0].rotation.set(.03*Math.sin(e.t*.9),.09*Math.sin(e.t*.45),0);
      pla.rotation.y=-(window.platine?window.platine.tour(e.t):e.t*3.5);bras.rotation.y=-.5-.02*Math.sin(e.t*.4);tete.rotation.y=-.5+Math.sin(e.t*.35)*.2;
      }
  }
  const zoneDisque=(L,H)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;      // où le disque se trouve à l'écran, pour poser la zone à toucher
    for(let k=0;k<12;k++){const q=k*Math.PI/6;coin.set(-.42+Math.cos(q)*.335,1.04,Math.sin(q)*.335);pl.localToWorld(coin);coin.project(cam);if(coin.z>1)return null;const X=(coin.x+1)/2*L,Y=(1-coin.y)/2*H;a=Math.min(a,X);b=Math.min(b,Y);c=Math.max(c,X);d=Math.max(d,Y)}
    return c-a>60?[a,b,c-a,d-b]:null};
  return{scene,cam,tailler,maj,zoneCta,zoneDisque,zoneDir};
}
