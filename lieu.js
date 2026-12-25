/* Le voyage : orbite → nuages → Barcelone de nuit → fenêtre → studio. Utilisé par monde.js.
   creerLieu(outils) renvoie {scene, cam, tailler(aspect), maj(etat)}. Unité : le mètre, sauf dans l'espace. */
function creerLieu({T,volumes,env,petit,BRUIT,temps}){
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
      vec3 col=mix(vec3(0.0016,0.0294,0.0194),vec3(0.0072,0.0289,0.0209),terre);
      col+=jour*mix(vec3(0.008,0.2424,0.1584),vec3(0.084,0.266,0.198),terre)*1.2;
      float ville=smoothstep(.6,.85,bruit(q*13.))*(.25+.75*smoothstep(.45,.7,bruit(q*5.+9.)))*terre;                 // villes allumées côté nuit
      float grain=pow(bruit(q*120.),5.)*2.+pow(bruit(q*260.),6.)*3.;
      col+=vec3(1.,.72,.45)*ville*grain*(1.-jour)*2.;
      float n1=f(q*5.+vec3(uT*.008,0.,f(q*9.)*.9)),nu=smoothstep(.5,.78,n1);
      col=mix(col,vec3(0.014,0.063,0.045)+jour*vec3(0.28,0.784,0.594),nu*.75);
      float r=pow(1.-max(dot(N,V),0.),3.2);col+=vec3(0.048,0.9952,0.6552)*r*(.55+jour*1.6);
      float A=1.-uF;gl_FragColor=vec4(col*A,A);}`}));
  terre.position.copy(CT);espace.add(terre);
  const air=new T.Mesh(new T.SphereGeometry(RT*1.09,64,48),new T.ShaderMaterial({...melange,side:T.BackSide,depthWrite:false,uniforms:{uF:fondu},
    vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`varying vec3 w;uniform float uF;void main(){vec3 C=vec3(0.,-26.,-12.),d=normalize(w-cameraPosition),o=cameraPosition-C;
      float b=length(o-d*dot(o,d)),h=clamp((b-22.)/2.,0.,1.);vec3 N=normalize(w-C);float j=smoothstep(-.35,.6,dot(N,normalize(vec3(-.75,.28,-.62))));
      float a=pow(1.-h,3.5)*step(21.8,b);gl_FragColor=vec4(mix(vec3(0.032,0.7568,0.4968),vec3(0.2,1.636,1.116),j)*a*(.5+j*1.5)*(1.-uF),0.);}`}));
  air.position.copy(CT);espace.add(air);
  {const n=petit?2200:4200,p=new Float32Array(n*3),s=new Float32Array(n*2);
    for(let i=0;i<n;i++){const z=al()*2-1,a=al()*6.283,r=Math.sqrt(1-z*z);p.set([r*Math.cos(a)*400,z*400,r*Math.sin(a)*400],i*3);s[i*2]=al()**7*3.2+.8;s[i*2+1]=al()}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("s",new T.BufferAttribute(s,2));
    const e=new T.Points(g,new T.ShaderMaterial({...melange,depthWrite:false,uniforms:{uT:temps,uF:fondu,uR:{value:1}},
      vertexShader:"attribute vec2 s;uniform float uT,uR;varying vec3 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s.x*uR*1.3;c=mix(vec3(0.28,0.812,0.612),vec3(1.,.93,.85),s.y)*(.5+s.x*.35)*(.8+.2*sin(uT*(1.+s.y*3.)+s.y*90.));}",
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
  const nue={uA:{value:0},uP:{value:0},uT:temps,uK:{value:1},uB:{value:texB}};
  const NN=petit?22:32,nuages=new T.Mesh((()=>{const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.uv=b.attributes.uv;
      const a=new Float32Array(NN*4);for(let i=0;i<NN;i++)a.set([al()*6.283,3+al()*13,i/NN,al()],i*4);g.setAttribute("a",new T.InstancedBufferAttribute(a,4));g.instanceCount=NN;return g})(),
    new T.ShaderMaterial({...melange,depthWrite:false,depthTest:false,uniforms:nue,
      vertexShader:`attribute vec4 a;uniform float uP,uT,uK;varying vec2 v,ec;varying float f,s;void main(){v=uv;s=a.w;
        float z=fract(a.z+uP+uT*.008);f=smoothstep(0.,.3,z)*smoothstep(1.,.86,z);
        vec3 c=vec3(cos(a.x)*a.y*uK,sin(a.x)*a.y,-52.*(1.-z));float t=12.+a.w*12.;gl_Position=projectionMatrix*vec4(c+vec3(position.x*t*1.5,position.y*t,0.),1.);ec=gl_Position.xy/max(gl_Position.w,.01);}`,
      fragmentShader:`varying vec2 v,ec;varying float f,s;uniform float uA;uniform sampler2D uB;
        void main(){vec2 p=v-.5;float r=length(p)*2.;if(r>1.)discard;float n=texture2D(uB,p*.43+vec2(s*7.3,s*3.1)).r;float d=smoothstep(.3,1.,n+(1.-r)*.42-.14)*smoothstep(1.,.35,r);
        float l=.35+.65*smoothstep(-.4,.45,p.y+n*.3);d*=smoothstep(-.35,1.05,length(ec));float A=d*f*uA*.62;gl_FragColor=vec4(mix(vec3(.002,.001,.006),vec3(.014,.008,.03),l)*A,A);}`}));
  nuages.frustumCulled=false;nuages.renderOrder=50;scene.add(nuages);

  /* ================= VILLE ================= */
  const ville=new T.Group();scene.add(ville);
  // la bombe : uO = rayon de l'onde de choc autour de l'épicentre uE ; derrière elle, tout est en ruine
  const EP=new T.Vector2(24,-150),souffle={value:0},bordOnde={value:new T.Vector3()};
  const uv={uT:temps,uBr:brume,uD:dens,uO:souffle,uE:{value:EP},uOn:bordOnde};
  const RUINE=`uniform float uO;uniform vec2 uE;uniform vec3 uOn;
    float ruine(vec3 w){return smoothstep(0.,22.,uO-length(w.xz-uE));}
    vec3 onde(vec3 w){float q=(uO-length(w.xz-uE))/5.;return uOn*exp(-q*q);}`;
  const lueur=(r,g,b,reste=0)=>new T.ShaderMaterial({uniforms:{...uv,c:{value:new T.Vector3(r,g,b)},re:{value:reste}},
    vertexShader:`varying vec3 w;void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=m*instanceMatrix;
      #endif
      vec4 p=m*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 w;uniform vec3 c;uniform float re;${RUINE}${BRUIT}void main(){float R=ruine(w);if(R>.35&&re<.5)discard;
      gl_FragColor=vec4(mix(c,(vec3(dot(c,vec3(.06)))+vec3(.07,.047,.033))*(.3+1.1*bruit(w*.8)),R)+onde(w),1.);}`});
  const immeuble=new T.ShaderMaterial({uniforms:uv,side:T.DoubleSide,
    vertexShader:"attribute vec2 k;varying vec3 w,n;flat varying vec2 K;void main(){K=k;n=normal;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:`varying vec3 w,n;flat varying vec2 K;uniform float uT,uD;uniform vec3 uBr;${RUINE}${BRUIT}float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1))+K.x*7.)*43758.5);}
      void main(){float R=ruine(w),trou=0.;bool nous=abs(w.x)<7.7&&w.z<.3&&w.z>-22.3;vec3 c=vec3(0.0012,0.0067,0.0047);float d=length(cameraPosition-w);
        if(abs(n.y)<.5){float u=abs(n.x)>.5?w.z:w.x;vec2 g=vec2(u/1.7,w.y/3.1),i=floor(g),f=fract(g);
          vec2 e=fwidth(g)*.7;float m=smoothstep(.16-e.x,.16+e.x,f.x)*smoothstep(.84+e.x,.84-e.x,f.x)*smoothstep(.24-e.y,.24+e.y,f.y)*smoothstep(.8+e.y,.8-e.y,f.y);
          if(nous&&abs(n.z)>.5)m*=step(abs(w.x),6.8);trou=m*step(.2,h(i+5.));float r=h(i),on=step(K.y,r)*(.35+.65*h(i+9.));on*=1.-.5*step(.985,h(i+floor(uT*.4+r*9.)));
          vec3 t=mix(vec3(1.25,.72,.34),vec3(0.16,1.096,0.756),step(.62,h(i+3.)));
          c+=vec3(0.0014,0.0085,0.0059)*(abs(n.x)>.5?.6:1.5)*(.8+.2*step(.06,fract(w.y/3.1)))+m*(t*on*1.15+vec3(0.0012,0.0089,0.0061));
          c+=vec3(0.01,0.177,0.117)*exp(-w.y*.2);}
        else{float q=h(floor(w.xz*.45));c+=vec3(.075,.03,.016)*(.55+.6*q)*(.75+.25*step(.12,fract(w.x*.45)))+step(.985,q)*vec3(.5,.3,.12);}
        if(R>0.){float nz=bruit(vec3(w.xz*.12,K.x))*.62+bruit(vec3(floor(w.xz/1.6)*.8,3.))*.38,
            cut=nous?(w.z<-6.?26.+13.*nz:99.):1.5+17.*smoothstep(.22,.82,nz);
          if(w.y>mix(nous?60.:50.,cut,sqrt(R)))discard;
          if(trou>.5&&R>.6&&!nous)discard;
          float su=bruit(w*.35)*.6+bruit(w*1.7)*.4,fa=abs(n.y)>.5?1.:(abs(n.x)>.5?.55:.8);
          vec3 a=vec3(.125,.082,.056)*fa*(.25+1.2*su)*(.45+.55*smoothstep(0.,12.,w.y));
          if(nous)a*=1.-.8*trou;
          if(!gl_FrontFacing)a=a*.45+vec3(1.1,.3,.05)*exp(-w.y*.4)*smoothstep(.55,.75,bruit(vec3(w.xz*.09,uT*.15)));
          a+=vec3(.16,.1,.06)*smoothstep(.8,0.,cut-w.y);
          vec3 en=w-vec3(0.,40.,0.);a+=vec3(.01,.30,.20)*exp(-length(en)*.075)*(nous?1.5:1.);   // l'enseigne éclaire ce qui reste
          c=mix(c,a,R);}
        c+=onde(w);
        gl_FragColor=vec4(mix(uBr,c,exp(-d*d*uD*uD)),1.);}`});
  const blocs=[],bloc=(x,y,z,l,h,p,k)=>blocs.push([x,y,z,l,h,p,k]);
  // l'Eixample : îlots carrés aux coins coupés, cour au milieu, tous à peu près de la même hauteur
  const PAS=40,cote=(x,z)=>x*.95+z*.22-84,diag=(x,z)=>(z+.5*x+70)/1.118;   // cote>0 : la mer ; diag=0 : l'avenue Diagonal
  const LIEUX=["-1,-1","1,-2","-2,0","0,1","0,2"],ilots=[];                 // Sagrada, tour Glòries, stade, Arc de Triomf et sa promenade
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
      float lampes(float a,float y,float e){float f=(fract(a/7.)-.5)*7.;return exp(-(f*f+pow(abs(y)-e,2.))*1.5);}
      vec3 voie(float a,float l){float id=floor(l/40.+.5),y=l-id*40.;
        return trafic(a,y,id)+vec3(.13,.07,.03)*exp(-pow(y*.24,2.))+vec3(1.5,.8,.34)*lampes(a,y,3.6);}
      void main(){vec3 c=vec3(.008,.014,.014);float d=length(cameraPosition-w),m=w.x*.95+w.z*.22-84.+2.*sin(w.z*.05);
        if(m>0.){                                               // la Méditerranée
          float o=bruit(vec3(w.xz*vec2(.35,.16),uT*.5)),e=bruit(vec3(w.xz*vec2(1.1,.5),uT*.8));
          c=vec3(.0,.02,.02)+vec3(.02,.2,.16)*pow(o,3.)+vec3(.5,.9,.8)*pow(o*e,5.)*9.;
          c+=vec3(.35,.6,.52)*smoothstep(.62,1.,sin(m*1.1-uT*.9+o*3.))*exp(-m*.28);
        }else if(m>-9.)c=vec3(.17,.115,.06)*(.7+.5*bruit(vec3(w.xz*.7,1.)))+vec3(1.4,.8,.35)*lampes(w.z,m+8.6,0.);   // la plage et sa promenade
        else{
          float g=(w.z+.5*w.x+70.)/1.118,a=(w.x-.5*w.z)/1.118;
          bool pl=abs(w.x)<16.&&w.z>12.&&w.z<90.;
          if(pl){vec2 q=abs(fract(w.xz/1.6)-.5);float f=smoothstep(.05,0.,abs(length(q-vec2(.17,0.))-.13))+smoothstep(.05,0.,abs(length(q-vec2(0.,.17))-.13));   // panots
            c=vec3(.10,.065,.045)*(1.+f*.8*exp(-d*.012))+vec3(1.5,.8,.34)*lampes(w.z,w.x,11.);}
          else{c+=voie(w.z,w.x-20.);c+=voie(w.x,w.z-9.);}
          if(abs(g)<13.&&!pl)c+=trafic(a,g-3.,77.)+trafic(a,g+3.,78.)+vec3(.3,.15,.055)*exp(-pow(g*.17,2.))+vec3(1.7,.9,.38)*(lampes(a,g,6.)+lampes(a+3.5,g,.0));
        }
        float R=ruine(w);if(R>0.){float s1=bruit(vec3(w.xz*.09,5.)),s2=bruit(vec3(w.xz*.6,9.)),s3=bruit(vec3(w.xz*2.3,2.)),br=bruit(vec3(w.xz*.045,uT*.06));
          vec3 z=vec3(.105,.07,.048)*(.2+.7*s1+.5*s2*s3);
          z+=vec3(1.5,.36,.05)*pow(1.-abs(s2*.75+s3*.25-.5)*2.,20.)*smoothstep(.58,.8,br)*(.3+s1);                     // braises dans les fissures
          float cr=length(w.xz-uE);z=mix(z,vec3(.02,.013,.01)+vec3(1.8,.45,.06)*pow(s2,4.)*2.,smoothstep(46.,20.,cr));
          if(m>0.)z=vec3(.05,.026,.016)+vec3(.55,.24,.09)*pow(bruit(vec3(w.xz*vec2(.5,.2),uT*.5)),4.);
          z+=vec3(.01,.16,.11)*exp(-length(w.xz-vec2(0.,8.))*.07);
          c=mix(c,z,R);}
        c+=onde(w);
        gl_FragColor=vec4(mix(uBr,c,exp(-d*d*uD*uD*.8)),1.);}`}));
  rue.rotation.x=-Math.PI/2;ville.add(rue);
  // arêtes lumineuses de notre immeuble, enseigne sur le toit
  const arete=lueur(0.104,1.5496,1.0296);
  for(const s of[-1,1]){const a=new T.Mesh(new T.BoxGeometry(.14,YE+HE+14,.14),arete);a.position.set(s*7.5,(YE+HE+14)/2,.02);ville.add(a)}
  {const a=new T.Mesh(new T.BoxGeometry(15,.14,.14),arete);a.position.set(0,YE+HE+14,.02);ville.add(a)}
  const neonA=new T.MeshBasicMaterial({fog:false}),NEON=[.15,1.45,.98];neonA.color.setRGB(...NEON);
  const enseigne=new T.Group();volumes.forEach(g=>enseigne.add(new T.Mesh(g,neonA)));enseigne.scale.set(1.35,1.35,.5);enseigne.position.set(0,YE+HE+15.6,-.6);ville.add(enseigne);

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
          vec3 k=mix(vec3(.05,1.1,.8),vec3(1.7,.14,.2),smoothstep(.35,.75,h(i+7.)*.6+(1.-y)*.45));o=vec3(.01,.03,.03)+k*step(max(e.x,e.y),.4)*(.25+.9*r*v);}
        float R=ruine(w);
        if(R>0.){float nr=bruit(vec3(w.x*.17,w.y*.03,w.z*.17)+b.y)*.8+bruit(w*.8)*.2;
          if(b.y<100.&&y>mix(1.9,.2+.72*smoothstep(.2,.8,nr),sqrt(R)))discard;
          if(l>0.&&R>.5){vec2 g=vec2(atan(q.x,q.z)*6.,w.y*.8);if(max(abs(fract(g.x)-.5),abs(fract(g.y)-.5))<.36&&h(floor(g)+3.)>.25)discard;}
          vec3 z=vec3(.17,.11,.074)*(.3+.7*s)*(.3+1.1*bruit(w*.5))+vec3(.9,.25,.04)*exp(-max(w.y,0.)*.3)*.25;
          if(b.y>=100.)z=vec3(.06,.036,.024)*(.6+.6*bruit(w*.08));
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
    const vit=[lueur(.1,1.6,1.1),lueur(2.2,.7,.15),lueur(1.9,.2,.25)];                                                       // vitraux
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
    const g=new T.Group();g.position.set(-80,0,-11);g.scale.set(1.12,1,.92);ville.add(g);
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
    semis(boule,lueur(1.5,.9,.45),lu);
    const p=pierre([1.7,1.1,.55],{y:50,h:42});pose(new T.BoxGeometry(24,12,16),p,-60,53,-226);
    pose(new T.BoxGeometry(16,9,12),p,-60,61,-226);pose(new T.BoxGeometry(9,9,9),p,-60,69,-226);semis(new T.ConeGeometry(1,1,8),p,[[-60,80,-226,3.2,16],[-66,70,-222,1.6,11],[-54,70,-222,1.6,11],[-66,70,-230,1.6,11],[-54,70,-230,1.6,11]]);
    pose(boule,lueur(3,2,.9),-60,89,-226);
    pose(new T.CylinderGeometry(.5,1,60,8),p,20,66,-236);pose(new T.CylinderGeometry(4,4,7,3),pierre([.4,1.4,1.1],{y:60,h:90}),20,68,-236);pose(boule,lueur(5,.3,.3),20,97,-236);
  }


  /* ================= LA BOMBE : gravats, incendies, champignon, mur de poussière ================= */
  let g1=77;const al2=()=>{g1=(g1*16807)%2147483647;return g1/2147483647};      // hasard à part, pour ne pas changer le reste du décor
  const apres=new T.Group();apres.visible=false;ville.add(apres);
  { const n=petit?1300:3000,o=new T.Object3D(),im=new T.InstancedMesh(boiteU,new T.ShaderMaterial({uniforms:uv,
      vertexShader:`varying vec3 w,n;varying float k;${RUINE}void main(){vec3 c=instanceMatrix[3].xyz;float R=ruine(c);k=fract(c.x*3.7+c.z*1.3);
        n=normalize(mat3(instanceMatrix)*normal);vec4 p=instanceMatrix*vec4(position*R,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 w,n;varying float k;uniform float uD;uniform vec3 uBr;${RUINE}void main(){vec3 N=normalize(n);
        vec3 c=mix(vec3(.10,.068,.048),vec3(.2,.085,.045),step(.72,k))*(.25+.75*max(dot(N,normalize(vec3(.2,.9,-.35))),0.))*(.6+.8*k);
        c+=vec3(.01,.2,.14)*exp(-length(w-vec3(0.,30.,4.))*.07);float d=length(cameraPosition-w)*uD;gl_FragColor=vec4(mix(uBr,c+onde(w),exp(-d*d)),1.);}`}),n);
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
  const nuke={uS:{value:-1},uAl:{value:1}},NC=petit?90:170;
  panneaux(NC+1,i=>{if(i===NC)return{z:9,a:[0,0,3,0]};const t=i%10<6?0:i%10<9?1:2,an=al2()*6.283;return{z:Math.sin(an),a:[an,al2(),t,al2()]}},nuke,
    `uniform float uS;void main(){float s=max(uS,0.),Y=16.+84.*(1.-exp(-s*.34)),R=6.+33.*(1.-exp(-s*.4)),r=7.+15.*(1.-exp(-s*.5)),t=a.z,S;vec3 c;
      if(t<.5){float f=a.y*6.283+s*.42,e=.35+.65*a.w;c=vec3(cos(a.x)*(R*e+cos(f)*r*.8),Y+sin(f)*r*.75+(1.-e)*9.,sin(a.x)*(R*e+cos(f)*r*.8));S=r*2.3*(.75+.5*a.w);}
      else if(t<1.5){float y=fract(a.y+s*.02),e=5.+7.*pow(1.-y,3.)+5.*pow(y,4.);e*=min(1.,.3+s*.3);c=vec3(cos(a.x+s*.15)*e,y*Y,sin(a.x+s*.15)*e);S=(12.+8.*a.w)*min(1.,.4+s*.3);}
      else if(t<2.5){float e=14.+48.*(1.-exp(-s*.5));e*=.5+.5*a.y;c=vec3(cos(a.x)*e,4.+5.*a.w,sin(a.x)*e);S=(14.+12.*a.w)*min(1.,s);}
      else{c=vec3(0.,Y,0.);S=60.+150.*(1.-exp(-s*2.));}
      c.xz+=uE;k=vec4(t,a.w,s,c.y/Y);q=position.xy;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*S*step(0.,uS);gl_Position=projectionMatrix*v;}`,
    `uniform float uS,uAl;void main(){vec2 p=q*2.;float r=length(p),s=k.z;
      if(k.x>2.5){float g=pow(max(0.,1.-r),2.2)*exp(-s*.55);gl_FragColor=vec4(vec3(5.,2.4,.8)*g*uAl,0.);return;}
      vec3 e=vec3(p*1.5+k.y*30.,k.y*9.+s*.12);float n=bruit(e)*.5+bruit(e*2.1)*.27+bruit(e*4.4)*.15+bruit(e*9.)*.08;
      float d=smoothstep(.3,.62,n+(1.-r)*.6-.2)*smoothstep(1.,.6,r);
      float lu=clamp(.45+p.y*.45-p.x*.2+(n-.5)*1.3,0.,1.3),ch=exp(-s*.3);
      vec3 fumee=mix(vec3(.035,.02,.014),vec3(.42,.25,.15),lu);
      vec3 feu=mix(vec3(.75,.11,.015),vec3(2.1,.95,.28),smoothstep(.42,.68,n))*(.55+ch);
      vec3 c=mix(fumee,feu,clamp(ch*1.5*smoothstep(.36,.62,n+ch*.22-p.y*.12),0.,1.));
      c=mix(c,uBr,.42*(1.-ch));float A=d*.9*uAl;gl_FragColor=vec4(c*A,A);}`,5);
  // le mur de poussière qui court devant l'onde
  panneaux(petit?70:130,()=>{const an=.35+al2()*2.45;return{z:Math.sin(an),a:[an,al2(),al2(),al2()]}},{uAl:nuke.uAl,uPo:{value:0}},
    `void main(){float r=max(0.,uO-6.-a.y*34.),S=(12.+22.*a.z)*smoothstep(0.,50.,uO);vec3 c=vec3(cos(a.x)*r+uE.x,S*.3,sin(a.x)*r+uE.y);
      k=vec4(a.w,smoothstep(330.,170.,uO)*smoothstep(12.,50.,length(cameraPosition-c)),0.,0.);q=position.xy;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*vec2(S*1.7,S);gl_Position=projectionMatrix*v;}`,
    `uniform float uPo;void main(){vec2 p=q*2.;float r=length(p);vec3 e=vec3(p*1.7+k.x*40.,uT*.9+k.x*7.);float n=bruit(e)*.55+bruit(e*2.3)*.3+bruit(e*5.)*.15;
      float A=smoothstep(.32,.7,n+(1.-r)*.55-.2)*smoothstep(1.,.55,r)*k.y*uPo*.75;gl_FragColor=vec4(mix(vec3(.09,.05,.03),vec3(.8,.42,.2),clamp(n+p.y*.3,0.,1.))*A,A);}`,14).name="poussiere";
  const poussiere=apres.children[apres.children.length-1].material.uniforms.uPo;
  // la bombe qui tombe, et sa traînée
  const ogive=new T.Group();ogive.visible=false;ville.add(ogive);
  {const ac=pierre([.9,.95,.9],{y:-200,h:9999}),fe=new T.MeshBasicMaterial({color:new T.Color(6,3.4,1.4)});
    pose(new T.CylinderGeometry(1.1,1.1,6,16),ac,0,0,0,ogive);const nz=pose(new T.ConeGeometry(1.1,3,16),ac,0,-4.5,0,ogive);nz.rotation.x=Math.PI;
    for(let i=0;i<4;i++){const f=pose(new T.BoxGeometry(3.6,1.8,.16),ac,0,3,0,ogive);f.rotation.y=i*Math.PI/4}
    pose(new T.SphereGeometry(.9,12,8),fe,0,3.9,0,ogive);
    const tr=pose(new T.CylinderGeometry(1.5,.5,70,12,1,true),new T.ShaderMaterial({...melange,depthWrite:false,side:T.DoubleSide,vertexShader:"varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying float y;void main(){float a=pow(1.-y,2.);gl_FragColor=vec4(vec3(1.6,1.1,.75)*a*.6,a*.25);}"}),0,39,0,ogive);tr.renderOrder=6}
  const DEP=new T.Vector3(-46,150,-70),ARR=new T.Vector3(EP.x,22,EP.y),AXE=new T.Vector3().subVectors(DEP,ARR).normalize();
  ogive.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),AXE);

  /* ================= STUDIO ================= */
  const st=new T.Group();st.position.y=YE;scene.add(st);
  const mat=(c,r=.6,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:.55,fog:false,...o});
  const noir=mat(0x1a1720,.55,.2),metal=mat(0xc3bfcc,.26,1,{envMapIntensity:1.5}),sombre=mat(0x0d0b12,.4,.5),bois=mat(0x6b4a35,.55),lum=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b),fog:false});
  const bleu=lum(.075,.018,.21),blanc=lum(2.6,2.6,3),chaud=lum(4.2,2,.75);
  const mets=(g,m,x,y,z,p=st)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const bx=(l,h,p,m,x,y,z,q)=>mets(new T.BoxGeometry(l,h,p),m,x,y,z,q),cy=(r,h,m,x,y,z,q,r2=r,n=40)=>mets(new T.CylinderGeometry(r,r2,h,n),m,x,y,z,q);
  const toile=(l,h,f)=>{const c=document.createElement("canvas");c.width=l;c.height=h;f(c.getContext("2d"),l,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const serie=(g,m,liste,p=st)=>{const im=new T.InstancedMesh(g,m,liste.length),o=new T.Object3D(),c=new T.Color();
    liste.forEach((e,i)=>{o.position.set(...e.p);o.scale.set(...(e.s||[1,1,1]));o.rotation.set(...(e.r||[0,0,0]));o.updateMatrix();im.setMatrixAt(i,o.matrix);if(e.c)im.setColorAt(i,c.set(e.c))});im.frustumCulled=false;p.add(im);return im};
  // coque : sol en lames, murs, plafond
  const sol=toile(1024,1024,(g,l,h)=>{for(let i=0;i<16;i++){let y=-((i*271)%400);while(y<h){const k=260+((i*97+y*3)%200+200)%200,v=34+((i*37+y)%23+23)%23;g.fillStyle=`rgb(${v+16},${v+4},${v})`;g.fillRect(i*64,y,63,k-2);
      g.globalAlpha=.16;for(let q=0;q<7;q++){g.fillStyle=q%2?"#000":"#a8825f";g.fillRect(i*64+5+q*8,y,1.5,k-2)}g.globalAlpha=1;y+=k}}});
  mets(new T.PlaneGeometry(11.4,10),mat(0xffffff,.34,0,{map:sol,envMapIntensity:.7}),0,.01,-5).rotation.x=-Math.PI/2;
  const mur=mat(0x231b30,.9);
  bx(.1,HE,10,mur,-5.65,HE/2,-5);bx(.1,HE,10,mur,5.65,HE/2,-5);bx(11.4,HE,.1,mur,0,HE/2,-9.95);bx(11.4,.1,10,mat(0x110d18,.95),0,HE,-5);
  for(const s of[-1,1])bx(.8,HE,.06,mur,s*5.23,HE/2,-.35);
  // vieille brique rouge : une image de couleur et une de relief, dessinées ensemble, qui se raccordent tous les 2 m
  const BQ=petit?1024:2048,relief=document.createElement("canvas");relief.width=relief.height=BQ;
  const brique=toile(BQ,BQ,(g,W)=>{const r=relief.getContext("2d"),e=W/1024,NL=22,NB=8,H=W/NL,L=W/NB,un=(f,...a)=>{for(const d of[0,-W]){g.save();r.save();g.translate(d,0);r.translate(d,0);f(...a);g.restore();r.restore()}};
    g.fillStyle="#a08d7a";g.fillRect(0,0,W,W);r.fillStyle="#3a3a3a";r.fillRect(0,0,W,W);
    for(let i=0;i<9000;i++){const x=al()*W,y=al()*W,q=al();g.fillStyle=q>.5?"rgba(225,208,184,.35)":"rgba(60,45,36,.3)";g.fillRect(x,y,2.4*e,2*e);r.fillStyle=q>.5?"#4c4c4c":"#2a2a2a";r.fillRect(x,y,2.4*e,2*e)}
    for(let j=0;j<NL;j++){let x=(j%2)*L*.5+al()*L*.12,fin=x+W;while(x<fin-1){
        let l=al()>.72?L*.52:L*(.92+al()*.14);if(fin-x-l<L*.4)l=fin-x;
        const k=al(),creux=k<.035,h=9+al()*9,s=52+al()*20,v=creux?13:28+al()*15,pale=k>.93,m=(2.6+al()*2.2)*e,Y=j*H+m*.7,X=x+m,A=l-2*m,B=H-1.5*m,pts=[],hz=creux?25:120+al()*70;
        const nb=9;for(let i=0;i<=nb;i++)pts.push([X+A*i/nb,Y+(al()**2.4)*7*e]);for(let i=1;i<4;i++)pts.push([X+A-(al()**2)*6*e,Y+B*i/4]);for(let i=nb;i>=0;i--)pts.push([X+A*i/nb,Y+B-(al()**2.4)*7*e]);for(let i=3;i>0;i--)pts.push([X+(al()**2)*6*e,Y+B*i/4]);
        const taches=[];for(let i=0;i<46;i++)taches.push([X+al()*A,Y+al()*B,(1+al()*al()*9)*e,al()]);
        const eclat=al()>.6?[X+al()*A,Y+(al()>.5?0:B),(9+al()*15)*e]:null;
        un(()=>{for(const c of[g,r]){c.beginPath();pts.forEach((q,i)=>c[i?"lineTo":"moveTo"](q[0],q[1]));c.closePath();c.fillStyle=c===g?(pale?`hsl(${17+al()*8},32%,46%)`:`hsl(${h},${s}%,${v}%)`):`rgb(${hz|0},${hz|0},${hz|0})`;c.fill();c.save();c.clip()}
          for(const[a,b,q,z]of taches){g.fillStyle=z>.55?`rgba(226,120,72,${.10+z*.14})`:`rgba(48,14,8,${.12+z*.3})`;r.fillStyle=z>.55?"rgba(230,230,230,.16)":"rgba(20,20,20,.28)";for(const c of[g,r]){c.beginPath();c.ellipse(a,b,q*1.7,q,z*3,0,7);c.fill()}}
          if(eclat){g.fillStyle="rgba(70,24,14,.6)";r.fillStyle="rgba(30,30,30,.7)";for(const c of[g,r]){c.beginPath();c.ellipse(...eclat.slice(0,3),eclat[2]*.6,.3,0,7);c.fill()}}
          g.fillStyle="rgba(255,196,150,.13)";g.fillRect(X,Y,A,2.5*e);g.fillStyle="rgba(20,5,2,.4)";g.fillRect(X,Y+B-4*e,A,5*e);g.restore();r.restore()});
        x+=l}}
    for(let i=0;i<14;i++){const x=al()*W,y=al()*W,q=(60+al()*130)*e;un(()=>{const d=g.createRadialGradient(x,y,0,x,y,q);d.addColorStop(0,i%3?"rgba(20,8,6,.3)":"rgba(235,215,195,.16)");d.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=d;g.fillRect(x-q,y-q,2*q,2*q)})}});
  const bosse=new T.CanvasTexture(relief);for(const t of[brique,bosse])t.wrapS=t.wrapT=T.RepeatWrapping;bosse.anisotropy=8;
  const murB=mat(0xffffff,.93,0,{map:brique,bumpMap:bosse,bumpScale:.035,envMapIntensity:.25,emissive:0xffffff,emissiveMap:brique,emissiveIntensity:.13});
  const pan2=(l,x,z,r)=>{const g=new T.PlaneGeometry(l,HE),a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*l/2,a.getY(i)*HE/2);const o=mets(g,murB,x,HE/2,z);o.rotation.y=r};
  pan2(11.3,0,-9.74,0);pan2(9.6,-5.595,-5,Math.PI/2);pan2(9.6,5.595,-5,-Math.PI/2);pan2(.8,-5.23,-.385,Math.PI);pan2(.8,5.23,-.385,Math.PI);
  // mousses acoustiques en pyramides
  const mousse=[],pyr=new T.ConeGeometry(.2,.2,4,1);pyr.rotateY(Math.PI/4);
  for(const s of[-1,1])for(const z0 of[-2.2,-4.4,-6.6])for(let i=0;i<6;i++)for(let j=0;j<8;j++)mousse.push({p:[s*5.5,1.05+j*.285,z0-.71+i*.285],r:[0,0,s*Math.PI/2]});
  serie(pyr,mat(0x2b1c46,1,0,{envMapIntensity:.2}),mousse);
  // néons
  for(const s of[-1,1]){bx(.035,.035,9.4,bleu,s*5.52,HE-.12,-5);bx(.03,.03,9.4,bleu,s*5.55,.08,-5)}
  bx(11,.035,.035,bleu,0,HE-.12,-9.7);
  for(const s of[-1,1])bx(.05,.05,5.6,lum(.34,.3,.4),s*1.7,HE-.08,-5);
  // l'enseigne du mur : un néon de saloon, avec son lasso, façon vieux clip MTV
  const neonT=new T.MeshBasicMaterial({fog:false,transparent:true,depthWrite:false}),tN=toile(2048,700,()=>{});neonT.map=tN;
  mets(new T.PlaneGeometry(4.7,4.7*700/2048),neonT,0,3.3,-9.66);
  const ecrire=()=>{
    const g=tN.image.getContext("2d");g.clearRect(0,0,2048,700);g.textBaseline="alphabetic";g.textAlign="center";g.lineJoin=g.lineCap="round";const V="#9a4dff",A="#ff9a3d",R="#ff4f86";
    // un tube : support sombre, halo doux, verre coloré, cœur clair
    const tube=(f,c,l=7)=>{const q=(s,w,b=0)=>{g.strokeStyle=s;g.lineWidth=w;g.shadowColor=c;g.shadowBlur=b;f()};q("#08060b",l*2.6);q(c,l,34);q(c,l,12);g.shadowBlur=0;q("#ffffffa8",l*.3)};
    const trace=d=>{const p=new Path2D(d);return()=>g.stroke(p)};
    // STUDIO ASH en lettres western, face noire et double tube
    let z=100;g.font=z+"px Rye,serif";z=1700*100/g.measureText("STUDIO ASH").width;g.font=z+"px Rye,serif";const X=960,Y=560;
    g.fillStyle="#120b1b";g.strokeStyle="#08060b";g.lineWidth=34;g.strokeText("STUDIO ASH",X,Y);g.fillText("STUDIO ASH",X,Y);
    tube(()=>g.strokeText("STUDIO ASH",X,Y),V,7);
    // le lasso, qui part du H et s'enroule
    tube(trace(`M1700 ${Y+42}C1850 ${Y+60} 1960 ${Y-30} 1950 ${Y-190}C1945 ${Y-300} 1760 ${Y-330} 1745 ${Y-262}C1735 ${Y-205} 1925 ${Y-190} 1962 ${Y-262}C1985 ${Y-310} 1940 ${Y-350} 1890 ${Y-352}`),A,6);
    // MIZAY, en petit entre deux filets et deux étoiles
    const y=Y-z*.78-52;g.font="84px Rye,serif";const m=g.measureText("MIZAY").width/2;g.fillStyle="#fff1e2";g.shadowColor=R;g.shadowBlur=26;g.fillText("MIZAY",X,y);g.shadowBlur=0;
    const et=(x,r)=>{let d="";for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;d+=(i?"L":"M")+(x+Math.cos(a)*q)+" "+(y-30+Math.sin(a)*q)}return d+"Z"};
    for(const s of[-1,1]){tube(trace(`M${X+s*(m+45)} ${y-30}H${X+s*(m+210)}`),R,5);tube(trace(et(X+s*(m+265),30)),A,5)}
    tN.needsUpdate=true;
  };
  ecrire();document.fonts?.load?.("100px Rye","STUDIO ASH MIZAY").then(ecrire,()=>{});
  // tapis en trencadís, la mosaïque d'éclats de Gaudí
  const trencadis=toile(1024,1024,(g,W)=>{g.fillStyle="#e8e2d2";g.fillRect(0,0,W,W);const n=17,P=[],C=["#5a10c8","#8a3cff","#c7a3ff","#f4ead2","#e8833a","#d64b3a","#1f5fa8","#f2c14b"];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push([(i+(al()-.5)*.75)*W/n,(j+(al()-.5)*.75)*W/n]);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=[P[j*(n+1)+i],P[j*(n+1)+i+1],P[(j+1)*(n+1)+i+1],P[(j+1)*(n+1)+i]];
      for(const t of al()>.45?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]]){const m=[0,1].map(k=>(q[t[0]][k]+q[t[1]][k]+q[t[2]][k])/3),r=Math.hypot(m[0]-W/2,m[1]-W/2)/W;
        g.fillStyle=C[r<.12?4+Math.floor(al()*2)*3:r<.2?3:r<.36?Math.floor(al()*3):r<.41?3:Math.floor(al()*8)];g.beginPath();t.forEach((k,z)=>g[z?"lineTo":"moveTo"](m[0]+(q[k][0]-m[0])*.86,m[1]+(q[k][1]-m[1])*.86));g.fill()}}});
  mets(new T.CircleGeometry(1.35,64),mat(0xffffff,.8,0,{map:trencadis}),3.1,.02,-4.1).rotation.x=-Math.PI/2;

  // baie vitrée : quatre vitres fixes, et au milieu deux panneaux qui coulissent. Les montants tombent entre les fenêtres des autres étages
  const verre=new T.MeshStandardMaterial({color:0x4a3472,roughness:.04,metalness:.9,transparent:true,opacity:.13,envMapIntensity:1.6,fog:false,side:T.DoubleSide,depthWrite:false});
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
  bx(5,.09,1.5,bois,0,.78,0,reg);for(const x of[-2.35,2.35])bx(.09,.78,1.3,noir,x,.39,0,reg);
  const con=new T.Group();con.position.set(0,.9,.12);con.rotation.x=.2;reg.add(con);
  bx(3.7,.13,1.05,noir,0,0,0,con);bx(.07,.24,1.12,bois,-1.88,.03,0,con);bx(.07,.24,1.12,bois,1.88,.03,0,con);
  const VO=28,rainures=[],curs=[],pots=[],led=[],PC=["#a970ff","#f8f4ff","#7a1fff","#ffb072"];
  for(let i=0;i<VO;i++){const x=-1.72+i*3.44/(VO-1);rainures.push({p:[x,.067,.24],s:[.012,.004,.42]});curs.push({p:[x,.095,.24],s:[.06,.05,.085]});
    for(let j=0;j<5;j++)pots.push({p:[x,.09,-.06-j*.085],c:PC[j%4]});led.push({p:[x,.075,-.47],s:[.035,.02,.05]})}
  serie(boiteU,lum(.018,.008,.036),rainures,con);
  const faders=serie(boiteU,mat(0xf0ecf6,.35,.3),curs,con);serie(new T.CylinderGeometry(.021,.026,.05,14),mat(0xffffff,.4,.2),pots,con);
  const leds=serie(boiteU,new T.MeshBasicMaterial({fog:false}),led.map(e=>({...e,c:"#fff"})),con);
  const ecranM=(m)=>new T.ShaderMaterial({uniforms:{uT:temps},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v;uniform float uT;${BRUIT}void main(){vec3 c=vec3(.012,.005,.028);${m?`
      float k=floor(v.y*9.),y=fract(v.y*9.)-.5,x=v.x*1.+uT*.012;float b=step(.3,bruit(vec3(floor(x*7.)*3.1,k*7.,1.)));
      float a=(.12+.34*bruit(vec3(x*150.,k*5.,0.)))*(.4+.6*bruit(vec3(x*14.,k*3.,4.)))*b;vec3 t=k<3.?vec3(.3,.08,.85):k<6.?vec3(.5,.36,.85):vec3(.45,.16,.8);
      c+=t*.09*b*step(abs(y),.42);c+=t*.8*step(abs(y),a);c+=vec3(2.6)*step(abs(v.x-.42),.0012);c*=step(.03,v.x)*step(v.x,.985);`:`
      float i=floor(v.x*30.),f=fract(v.x*30.);float h=.1+.75*pow(bruit(vec3(i*.35,uT*2.6,0.)),1.5)*(1.-v.x*.45);
      c+=mix(vec3(0.104,1.6616,1.1016),vec3(1.7),v.y)*step(v.y,h)*step(.18,f)*step(.25,fract(v.y*26.));`}
      gl_FragColor=vec4(c,1.);}`});
  // l'écran du bas : le logo et le nom de Logic Pro
  const tL=toile(1660,660,()=>{}),logic=new T.MeshBasicMaterial({map:tL,fog:false});
  {const i=new Image(),d=()=>{const g=tL.image.getContext("2d");g.fillStyle="#0b0b0e";g.fillRect(0,0,1660,660);const f="600 176px -apple-system,'SF Pro Display','Helvetica Neue',Arial,sans-serif";g.font=f;g.textBaseline="middle";const c=380,e=56,l=g.measureText("Logic Pro").width,x=(1660-l)/2-c-e;
      if(i.naturalWidth)g.drawImage(i,x,140,c,c);g.fillStyle="#f5f5f7";g.fillText("Logic Pro",x+c+e,336);tL.needsUpdate=true};i.onload=d;d();}
  const ecran=(l,h,m,x,y,z,r)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=r;reg.add(g);bx(l+.06,h+.06,.05,sombre,0,0,-.03,g);mets(new T.PlaneGeometry(l,h),m?ecranM(m):logic,0,0,.001,g);cy(.03,.3,metal,0,-h/2-.15,-.05,g)};
  ecran(1.66,.66,false,0,1.47,-.5,0);ecran(1.66,.66,true,0,2.29,-.5,0);for(const y of[1.47,2.29]){for(const q of[-1,1]){bx(1.74,.014,.02,metal,0,y+q*.363,-.51,reg);bx(.014,.74,.02,metal,q*.863,y,-.51,reg)}}            // un écran en bas, un en haut
  // posés sur la console : MacBook, carte son Focusrite rouge, cendrier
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
    for(const x of[-.115,.0]){rond(x-.022,.021,.006,metal);rond(x-.022,.013,.0075,sombre);rond(x+.026,.012,.02,noir);const h=mets(new T.TorusGeometry(.0165,.0026,8,32),lum(.8,.2,2.4),x+.026,.055,.1225,f)}
    rond(.1,.024,.026,noir);mets(new T.TorusGeometry(.028,.002,8,32),metal,.1,.055,.1225,f);rond(.158,.013,.006,metal);rond(.158,.007,.0075,sombre);bx(.004,.016,.002,blanc,.1,.066,.148,f)}
  const braise=lum(3,.7,.12);
  {const c=new T.Group();c.position.set(.67,.122,.3);con.add(c);
    const pr=[[0,.0],[.115,.0],[.135,.02],[.142,.058],[.132,.062],[.112,.03],[.09,.02],[0,.018]].map(q=>new T.Vector2(...q));mets(new T.LatheGeometry(pr,56),mat(0x28222f,.12,.1,{envMapIntensity:1.8,side:T.DoubleSide}),0,0,0,c);
    const fe=toile(256,256,g=>{g.clearRect(0,0,256,256);g.translate(128,168);g.fillStyle="#4fae4a";for(const[a,l]of[[0,120],[.62,104],[-.62,104],[1.22,78],[-1.22,78],[1.85,46],[-1.85,46]]){g.save();g.rotate(a);g.beginPath();g.moveTo(0,0);for(let i=1;i<=6;i++)g.lineTo(l*.13*Math.sin(i/6*2.6)+(i%2?3:0),-l*i/6.5);g.lineTo(0,-l);for(let i=6;i>0;i--)g.lineTo(-l*.13*Math.sin(i/6*2.6)-(i%2?3:0),-l*i/6.5);g.fill();g.restore()}g.fillRect(-2,0,4,44)});
    mets(new T.PlaneGeometry(.15,.15),mat(0xffffff,.6,0,{map:fe,transparent:true,depthWrite:false}),0,.0215,0,c).rotation.x=-Math.PI/2;
    const ce=mat(0x8b8a86,1);for(let i=0;i<16;i++){const a=al2()*6.3,q=.03+al2()*.055,o=mets(new T.IcosahedronGeometry(.005+al2()*.007,0),ce,Math.cos(a)*q,.026,Math.sin(a)*q,c);o.scale.y=.5}
    // le joint, posé sur le bord : filtre, papier, cendre et braise
    const j=new T.Group();j.position.set(.035,.052,.02);j.rotation.set(0,-.55,.2);c.add(j);const t=(r1,r2,h,m,x)=>{const o=mets(new T.CylinderGeometry(r1,r2,h,18),m,x,0,0,j);o.rotation.z=Math.PI/2;return o};
    t(.0085,.0095,.045,mat(0xd9b98a,.9),.128);t(.0095,.0155,.15,mat(0xf1ead9,.95,0,{emissive:0x3a362e}),.031);t(.0155,.015,.012,braise,-.049);t(.015,.009,.02,ce,-.064);
    // la fumée
    plume.position.set(.035-.05,.05,.05);c.add(plume);const fu=new T.Mesh(new T.PlaneGeometry(.24,.62),new T.ShaderMaterial({...melange,depthWrite:false,side:T.DoubleSide,uniforms:{uT:temps},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`varying vec2 v;uniform float uT;${BRUIT}void main(){float y=clamp(v.y,0.,1.),x=(v.x-.5)+(bruit(vec3(y*3.-uT*.35,2.,uT*.12))-.5)*.75*y;float l=.018+.1*y,a=exp(-x*x/(l*l))*smoothstep(0.,.04,y)*pow(1.-y,1.4);
        a*=.35+.9*bruit(vec3(x*9.,y*6.-uT*.6,uT*.15));gl_FragColor=vec4(vec3(.66,.64,.7)*a*.5,a*.3);}`}));fu.position.y=.31;fu.renderOrder=9;plume.add(fu)}

  // Focal Alpha 80 Evo : tweeter alu à dôme inversé, cône Slatefiber gris-bleu, grand évent en bas
  const arrondi=(l,h,r)=>{const s=new T.Shape(),x=l/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s};
  const extr=(f,p)=>new T.ExtrudeGeometry(f,{depth:p,bevelEnabled:false,curveSegments:10});
  const fNoir=mat(0x2b2e30,.62,.15,{envMapIntensity:.9}),fMat=mat(0x101213,.5,.2,{envMapIntensity:.8}),fCaou=mat(0x1b1d1f,.38,.05,{envMapIntensity:1}),alu=mat(0xdfe6e8,.22,.95,{envMapIntensity:1.8});
  const ardoise=toile(512,512,(g,W)=>{g.fillStyle="#7f95a3";g.fillRect(0,0,W,W);for(let i=0;i<5200;i++){const x=al2()*W,y=al2()*W,a=al2()*6.3,l=6+al2()*22;g.strokeStyle=al2()>.5?"rgba(205,222,232,.22)":"rgba(34,52,66,.24)";g.lineWidth=1+al2()*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}});
  const cone=mat(0xffffff,.5,.15,{map:ardoise,side:T.DoubleSide,envMapIntensity:1.1,emissive:0xffffff,emissiveMap:ardoise,emissiveIntensity:.12});
  const focal=toile(512,128,g=>{g.clearRect(0,0,512,128);g.fillStyle="#fff";g.font="600 92px Albert Sans,Arial,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("FOCAL",256,68)});
  const lettres=(o,c)=>new T.MeshBasicMaterial({map:focal,transparent:true,opacity:o,color:c,depthWrite:false,fog:false});
  const enceinte=(x,z,r,e)=>{const g=new T.Group();g.position.set(x,1.62,z);g.rotation.y=r;g.scale.setScalar(e);reg.add(g);const L=.8,P=.74,F=P/2;
    const plan=(h,y,m,l=L,p=P)=>{const o=extr(arrondi(l,p,.055),h);o.rotateX(-Math.PI/2);return mets(o,m,0,y,0,g)};
    plan(.875,-.35,fNoir);plan(.095,-.525,fNoir);plan(.09,-.435,lum(.003,.002,.003),L-.1,P-.12);for(const q of[-1,1])bx(.06,.09,P-.12,fNoir,q*(L/2-.03),-.39,0,g);
    bx(L-.12,.006,.004,fMat,0,-.275,F,g);
    const pose=(o,m,x,y,z)=>mets(o,m,x,y,F+z,g);
    pose(extr(arrondi(.35,.2,.075),.012),fMat,0,.39,0);
    const gu=pose(new T.TorusGeometry(.066,.02,12,48),fCaou,0,.39,.012);gu.scale.z=.6;pose(new T.CircleGeometry(.05,40),fMat,0,.39,.014);
    const to=pose(new T.SphereGeometry(.043,28,14,0,6.283,0,1.2),alu,0,.39,-.004);to.rotation.x=Math.PI/2;to.scale.y=.75;
    for(const q of[-1,1])pose(new T.CylinderGeometry(.009,.009,.008,12),fCaou,q*.13,.39,.014).rotation.x=Math.PI/2;
    pose(new T.RingGeometry(.262,.325,72),fMat,0,.015,.004);pose(new T.TorusGeometry(.322,.008,8,80),fCaou,0,.015,.004);
    for(let i=0;i<10;i++){const a=i/10*6.283+.31;pose(new T.CylinderGeometry(.009,.009,.01,10),alu,Math.cos(a)*.3,.015+Math.sin(a)*.3,.006).rotation.x=Math.PI/2}
    const su=pose(new T.TorusGeometry(.237,.029,14,72),fCaou,0,.015,.05);{const f=pose(new T.CylinderGeometry(.262,.27,.05,72,1,true),fMat,0,.015,.025);f.rotation.x=Math.PI/2}
    const m=new T.Group();m.position.set(0,.015,F+.012);g.add(m);
    {const q=[];for(let i=0;i<=18;i++){const u=i/18;q.push(new T.Vector2(.06+.155*u,-.0+.062*Math.pow(u,1.25)))}
      const l=new T.LatheGeometry(q,72),uvs=l.attributes.uv,ps=l.attributes.position;for(let i=0;i<uvs.count;i++)uvs.setXY(i,.5+ps.getX(i)/.45,.5+ps.getZ(i)/.45);l.rotateX(Math.PI/2);mets(l,cone,0,0,-.006,m);
      const c=mets(new T.SphereGeometry(.066,28,12,0,6.283,0,1.3),fCaou,0,0,-.006,m);c.rotation.x=Math.PI/2;c.scale.y=.55}
    pose(new T.PlaneGeometry(.15,.0375),lettres(.95,0xffffff),0,-.312,.004);pose(new T.CircleGeometry(.006,12),lum(1.2,.3,3.),.33,-.25,.003);
    for(const q of[-1,1]){const t=mets(new T.PlaneGeometry(.52,.13),lettres(.2,0xaebcc0),q*(L/2+.003),.05,0,g);t.rotation.y=q*Math.PI/2}
    cy(.045,.98,metal,0,-1.03,0,g);bx(.5,.03,.5,noir,0,-.54,0,g);bx(.56,.03,.5,noir,0,-1.5,0,g);return m};
  enceinte(-2.95,-.3,.42,1.05);enceinte(2.95,-.3,-.42,1.05);

  // l'ingé son, de dos, à la console : longues locks brunes aux pointes plus claires, écouteurs blancs
  const ing=new T.Group();ing.position.set(0,0,-6.02);ing.scale.setScalar(1.12);st.add(ing);
  const peau=mat(0xb77f58,.6,0,{envMapIntensity:.6}),tee=mat(0xe9e2d2,.95,0,{envMapIntensity:.45}),jean=mat(0x26303a,.9),blancB=mat(0xffffff,.35,0,{emissive:0xffffff,emissiveIntensity:.35});
  const os=(A,B,r,R,m,q=ing)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),c=mets(new T.CylinderGeometry(R,r,d.length(),20),m,0,0,0,q);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    for(const[k,l]of[[A,r],[B,R]])mets(new T.SphereGeometry(l,18,12),m,...k,q);return c};
  {const pr=[[.0,.47],[.155,.47],[.185,.52],[.18,.65],[.19,.8],[.208,.94],[.212,1.03],[.19,1.085],[.13,1.125],[.07,1.15],[0,1.155]].map(q=>new T.Vector2(...q)),l=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(48),40);l.scale(1,1,.58);mets(l,tee,0,0,0,ing);
    // le fauteuil
    const cu=mat(0x161419,.5,.1,{envMapIntensity:.9}),as=extr(arrondi(.52,.5,.12),.09);as.rotateX(-Math.PI/2);mets(as,cu,0,.38,-.03,ing);
    const ds=extr(arrondi(.44,.32,.1),.05),dd=mets(ds,cu,0,.7,.17,ing);dd.rotation.x=-.08;bx(.07,.34,.03,metal,0,.52,.24,ing);cy(.03,.3,metal,0,.24,0,ing);
    for(let i=0;i<5;i++){const a=i/5*6.283+.3;os([0,.1,0],[Math.cos(a)*.3,.06,Math.sin(a)*.3],.022,.016,metal);mets(new T.SphereGeometry(.03,12,8),noir,Math.cos(a)*.3,.03,Math.sin(a)*.3,ing)}
    for(const q of[-1,1]){os([q*.1,.53,-.02],[q*.15,.53,-.43],.085,.068,jean);os([q*.15,.53,-.43],[q*.16,.1,-.4],.066,.05,jean);const c=mets(new T.SphereGeometry(.06,16,10),blancB,q*.16,.045,-.46,ing);c.scale.set(.85,.7,1.9)}
    cy(.052,.14,peau,0,1.18,-.01,ing,.06)}
  // les bras : l'épaule reste en place, le reste bouge avec les faders
  const brasI=[-1,1].map(q=>{const g=new T.Group();g.position.set(q*.19,1.05,0);ing.add(g);os([0,0,0],[q*.11,-.2,-.2],.068,.074,tee,g);os([q*.11,-.2,-.2],[q*.115,-.215,-.24],.046,.046,peau,g);os([q*.115,-.215,-.24],[q*.05,-.12,-.55],.043,.03,peau,g);
    const m=mets(new T.SphereGeometry(.045,16,12),peau,q*.045,-.115,-.6,g);m.scale.set(.95,.5,1.25);for(let i=0;i<4;i++)os([q*.045+(i-1.5)*.021,-.115,-.64],[q*.045+(i-1.5)*.024,-.142,-.7],.0095,.008,peau,g);
    if(q>0){const a=mets(new T.TorusGeometry(.0115,.004,8,20),alu,q*.045+.0105,-.127,-.665,g)}return g});
  const teteI=new T.Group();teteI.position.set(0,1.2,-.01);ing.add(teteI);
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

  // le cadre : Ronaldinho à Paris et à Barcelone. Les photos se règlent dans index.html (IMAGES)
  const IM=typeof IMAGES==="undefined"?{}:IMAGES;
  const photo=(tex,src,x,y,l,h)=>{if(!src)return;const i=new Image();i.crossOrigin="anonymous";
    i.onload=()=>{const g=tex.image.getContext("2d"),k=Math.max(l/i.width,h/i.height),a=l/k,b=h/k;g.drawImage(i,(i.width-a)/2,(i.height-b)*.3,a,b,x,y,l,h);tex.needsUpdate=true};i.src=src};
  const cadre=toile(1536,1024,(g,W,H)=>{
    g.fillStyle="#efe9dc";g.fillRect(0,0,W,H);
    const maillot=(x,fond,bandes,col,num,nom,sous)=>{const L=640,A=800,y=64;g.save();g.beginPath();g.rect(x,y,L,A);g.clip();
      const d=g.createRadialGradient(x+L/2,y+A*.42,40,x+L/2,y+A/2,A*.7);d.addColorStop(0,fond[0]);d.addColorStop(1,fond[1]);g.fillStyle=d;g.fillRect(x,y,L,A);
      g.translate(x+L/2,y+90);g.beginPath();g.moveTo(-88,0);g.quadraticCurveTo(0,70,88,0);g.lineTo(190,38);g.lineTo(292,232);g.lineTo(196,284);g.lineTo(166,228);g.lineTo(172,640);g.lineTo(-172,640);g.lineTo(-166,228);g.lineTo(-196,284);g.lineTo(-292,232);g.lineTo(-190,38);g.closePath();
      g.save();g.clip();bandes(g);const o=g.createLinearGradient(-200,0,220,0);o.addColorStop(0,"#0006");o.addColorStop(.35,"#0000");o.addColorStop(.7,"#0000");o.addColorStop(1,"#0007");g.fillStyle=o;g.fillRect(-300,0,600,660);g.restore();
      g.lineWidth=13;g.strokeStyle=col;g.beginPath();g.moveTo(-88,0);g.quadraticCurveTo(0,70,88,0);g.stroke();
      g.textAlign="center";g.fillStyle=col;g.font="700 44px Albert Sans,Arial,sans-serif";g.fillText("RONALDINHO",0,170);g.font="700 270px Albert Sans,Arial,sans-serif";g.fillText(num,0,420);g.restore();
      g.fillStyle="#1c2320";g.textAlign="center";g.font="700 34px Albert Sans,Arial,sans-serif";g.fillText(nom,x+L/2,922);g.font="400 26px Albert Sans,Arial,sans-serif";g.fillText(sous,x+L/2,962)};
    maillot(86,["#35506f","#0b1420"],c=>{c.fillStyle="#14224f";c.fillRect(-300,0,600,660);c.fillStyle="#fff";c.fillRect(-62,0,124,660);c.fillStyle="#c8102e";c.fillRect(-46,0,92,660)},"#ffffff","10","PARIS","2001 – 2003");
    maillot(810,["#7a5a35","#1d120b"],c=>{for(let i=-5;i<5;i++){c.fillStyle=i%2?"#a50044":"#0b3a8f";c.fillRect(i*62,0,62,660)}},"#f6c21c","10","BARCELONA","2003 – 2008")});
  photo(cadre,IM.ronaldinhoPSG,86,64,640,800);photo(cadre,IM.ronaldinhoBarca,810,64,640,800);
  {const c=new T.Group();c.position.set(4.58,2.42,-9.66);st.add(c);const l=1.74,h=1.16;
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
  maille.wrapS=maille.wrapT=T.RepeatWrapping;const treillis=(u,v)=>{const t=maille.clone();t.repeat.set(u,v);t.needsUpdate=true;return new T.MeshStandardMaterial({color:0x6d7674,map:t,transparent:true,roughness:.35,metalness:.8,envMapIntensity:1.5,side:T.DoubleSide,depthWrite:false,fog:false})};
  const tf=treillis(2.1,3),tc=treillis(1.2,3);
  for(const s of[-1,1]){const a=mets(new T.PlaneGeometry(.275,.44),tf,0,.227,s*.118,tete);a.renderOrder=s>0?8:3;const b=mets(new T.PlaneGeometry(.17,.44),tc,s*.171,.227,0,tete);b.rotation.y=Math.PI/2;b.renderOrder=6}
  const doree=mat(0xe0a860,.3,.75,{envMapIntensity:1.6,emissive:0x6b4318,emissiveIntensity:.8}),verte=mat(0x63c132,.45,.1,{emissive:0x3f9a1c,emissiveIntensity:1.1});
  for(const s of[-1,1]){const c=mets(new T.CylinderGeometry(.088,.088,.012,48),doree,0,.265,s*.03,tete);c.rotation.x=Math.PI/2;const r=mets(new T.TorusGeometry(.099,.013,10,56),verte,0,.265,s*.028,tete);r.scale.z=.8;
    mets(new T.SphereGeometry(.01,10,8),arme,0,.265,s*.037,tete);for(let i=0;i<16;i++){const a=i/16*6.283;mets(new T.SphereGeometry(.006,8,6),arme,Math.cos(a)*.099,.265+Math.sin(a)*.099,s*.041,tete)}}
  {const c=cy(.108,.045,arme,0,.265,0,tete,.108,48);c.rotation.x=Math.PI/2;cy(.03,.12,arme,0,.1,0,tete,.075,20)}
  const plaque=toile(512,512,g=>{g.clearRect(0,0,512,512);g.fillStyle=g.strokeStyle="#c9d6d2";g.textAlign="center";g.font="500 38px Michroma,Arial,sans-serif";g.fillText("LCT 440 PURE",256,70);g.font="700 58px Michroma,Arial,sans-serif";g.fillText("LEWITT",256,470);
    g.translate(256,268);g.lineJoin="round";for(let k=0;k<3;k++){g.save();g.rotate(k*2.0944);g.lineWidth=13;g.beginPath();g.moveTo(-84,58);g.quadraticCurveTo(-78,-34,0,-104);g.quadraticCurveTo(26,-92,44,-62);g.stroke();g.beginPath();g.moveTo(-46,34);g.quadraticCurveTo(-34,-22,8,-56);g.stroke();g.restore()}});
  mets(new T.PlaneGeometry(.225,.29),new T.MeshStandardMaterial({map:plaque,transparent:true,roughness:.4,metalness:.4,emissive:0x8fb5aa,emissiveMap:plaque,emissiveIntensity:.45,fog:false}),0,-.19,.1285,tete);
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
  const dis=[],DC=["#5a10c8","#f3ecff","#1a1720","#a970ff","#3b2a22","#b34a2a","#3b1580"];for(let i=0;i<120;i++){const c=i%60,s=i<60?-1:1;dis.push({p:[s*.56-.5+c*.0168,.29+al()*.012,.02+al()*.04],s:[.0125,.36,.64],c:DC[Math.floor(al()*7)]})}
  serie(boiteU,mat(0xffffff,.7),dis,pl);
  bx(1.06,.11,.74,sombre,-.3,.945,0,pl);
  const pla=new T.Group();pla.position.set(-.42,1.02,0);pl.add(pla);cy(.335,.03,metal,0,0,0,pla,.335,72);
  // l'étiquette du disque et la pochette posée à côté
  const pochette=(g,x,y,c)=>{g.save();g.translate(x,y);g.scale(c/512,c/512);const d=g.createLinearGradient(0,0,0,512);d.addColorStop(0,"#5b1f3c");d.addColorStop(.55,"#c4552b");d.addColorStop(1,"#f0b04a");g.fillStyle=d;g.fillRect(0,0,512,512);
    g.fillStyle="#ffe2a0";g.beginPath();g.arc(256,300,104,0,7);g.fill();g.fillStyle="#2a0f1f";for(let i=0;i<7;i++)g.fillRect(140,300+i*16,232,3+i*1.7);g.fillRect(0,408,512,104);
    g.textAlign="center";g.fillStyle="#fff3d6";g.font="700 54px Michroma,Arial,sans-serif";g.fillText("STUDIO",256,86);g.fillText("ASH",256,150);g.font="500 27px Michroma,Arial,sans-serif";g.fillText("MIZAY",256,470);g.restore()};
  const sillon=toile(1024,1024,(g)=>{g.fillStyle="#08080c";g.fillRect(0,0,1024,1024);for(let r=205;r<500;r+=3){g.strokeStyle=r%57<4?"#000":`rgba(${90+r%31},${112+r%31},${106+r%31},.5)`;g.lineWidth=1.1;g.beginPath();g.arc(512,512,r,0,7);g.stroke()}
    g.save();g.beginPath();g.arc(512,512,196,0,7);g.clip();pochette(g,316,316,392);g.restore();g.fillStyle="#08080c";g.beginPath();g.arc(512,512,12,0,7);g.fill()});
  const devant=toile(512,512,g=>pochette(g,0,0,512));photo(devant,IM.vinyle,0,0,512,512);
  if(IM.vinyle){const i=new Image();i.crossOrigin="anonymous";i.onload=()=>{const g=sillon.image.getContext("2d"),c=Math.min(i.width,i.height);g.save();g.beginPath();g.arc(512,512,196,0,7);g.clip();g.drawImage(i,(i.width-c)/2,(i.height-c)/2,c,c,316,316,392,392);g.restore();g.fillStyle="#08080c";g.beginPath();g.arc(512,512,12,0,7);g.fill();sillon.needsUpdate=true};i.src=IM.vinyle}
  {const c=new T.Group();c.position.set(.49,1.12,-.24);c.rotation.set(-.2,-.12,0);pl.add(c);bx(.47,.47,.014,sombre,0,0,0,c);mets(new T.PlaneGeometry(.46,.46),mat(0xffffff,.55,0,{map:devant,emissive:0xffffff,emissiveMap:devant,emissiveIntensity:.16}),0,0,.009,c)}
  const vin=mets(new T.CircleGeometry(.325,96),mat(0xffffff,.3,.35,{map:sillon,envMapIntensity:1.2}),0,.02,0,pla);vin.rotation.x=-Math.PI/2;cy(.007,.06,metal,0,.04,0,pla);
  const bras=new T.Group();bras.position.set(.09,1.07,-.24);pl.add(bras);cy(.045,.07,metal,0,-.02,0,bras);
  {const b=cy(.009,.46,metal,0,.02,.23,bras);b.rotation.x=Math.PI/2;bx(.032,.022,.075,noir,0,.008,.47,bras);cy(.03,.06,noir,0,.02,-.05,bras).rotation.x=Math.PI/2}
  cy(.09,.02,sombre,.78,.9,-.1,pl);cy(.01,.5,metal,.78,1.15,-.1,pl);mets(new T.SphereGeometry(.1,24,16),chaud,.78,1.45,-.1,pl);

  // le tag bombé sur la devanture, sous la baie. IMAGES.tag (index.html) le remplace par un vrai logo, PNG à fond transparent
  const tag=toile(2048,704,(g,W,H)=>{
    const L={P:[.72,[[.12,1.04],[.16,.02]],[[-.04,.1],[.5,-.03],[.72,.2],[.62,.46],[.14,.6]]],A:[.8,[[0,1.03],[.38,-.02],[.74,1.05]],[[.1,.7],[.72,.6]]],
      N:[.8,[[.06,1.04],[.1,.02],[.68,.97],[.74,-.06]]],T:[.78,[[-.02,.1],[.8,-.02]],[[.4,.06],[.34,1.06]]],H:[.78,[[.08,0],[.04,1.04]],[[.72,-.05],[.68,1]],[[.06,.55],[.7,.46]]],I:[.3,[[.16,0],[.1,1.04]]]};
    const traits=[],mot=(t,x,y,h)=>{for(const[i,c]of[...t].entries()){const[l,...q]=L[c],d=(i%2?-1:1)*h*.045;for(const k of q)traits.push(k.map(([a,b])=>[x+a*h-b*h*.1,y+b*h+d]));x+=(l+.17)*h}};
    mot("PANTHA",505,62,262);mot("PIT",890,378,262);
    const passe=(w,c,dx=0,dy=0)=>{g.lineWidth=w;g.strokeStyle=c;g.lineJoin=g.lineCap="round";for(const t of traits){g.beginPath();t.forEach(([x,y],i)=>g[i?"lineTo":"moveTo"](x+dx,y+dy));g.stroke()}};
    // la tête de panthère
    const tete=()=>{g.beginPath();[[-150,-150],[-82,-118],[0,-132],[82,-118],[150,-150],[172,-30],[132,70],[70,140],[0,164],[-70,140],[-132,70],[-172,-30]].forEach((q,i)=>g[i?"lineTo":"moveTo"](...q));g.closePath()};
    const pose=f=>{g.save();g.translate(238,350);g.rotate(-.07);g.scale(1.12,1.12);f();g.restore()};
    g.lineJoin="round";pose(()=>{tete();g.lineWidth=92;g.strokeStyle="#020807";g.stroke()});passe(112,"#020807",10,12);
    pose(()=>{tete();g.lineWidth=54;g.strokeStyle="#0fb98c";g.stroke()});passe(84,"#0fb98c",5,6);passe(56,"#02110d");passe(42,"#fff3dc");passe(7,"#ffffff",-8,-9);
    pose(()=>{tete();g.fillStyle="#050908";g.fill();g.lineWidth=12;g.strokeStyle="#fff3dc";g.stroke();
      for(const s of[-1,1]){g.fillStyle="#ffc83d";g.beginPath();g.moveTo(s*30,8);g.lineTo(s*118,-40);g.quadraticCurveTo(s*98,24,s*44,24);g.fill();g.fillStyle="#050908";g.fillRect(s*76-5,-24,10,46);
        g.strokeStyle="#fff3dc";g.lineWidth=6;g.beginPath();for(const k of[0,1,2]){g.moveTo(s*58,82+k*12);g.lineTo(s*(150-k*18),66+k*28)}g.stroke();
        g.fillStyle="#fff3dc";g.beginPath();g.moveTo(s*14,108);g.lineTo(s*40,106);g.lineTo(s*27,142);g.fill()}
      g.fillStyle="#0fb98c";g.beginPath();g.moveTo(-26,56);g.lineTo(26,56);g.lineTo(0,82);g.fill()});
    // coulures et nuage de bombe
    g.lineCap="round";traits.forEach((t,i)=>{const[x,y]=t[t.length-1];if(t.length>3||i%3==1||y<250||y>330&&y<600)return;const h=45+i*29%55,c=i%2?"#0fb98c":"#fff3dc";g.strokeStyle=c;g.lineWidth=9;g.beginPath();g.moveTo(x,y+12);g.lineTo(x,y+h);g.stroke();g.fillStyle=c;g.beginPath();g.arc(x,y+h,7,0,7);g.fill()});
    for(let i=0;i<260;i++){const a=i*2.4,q=(i*37%100)/100;g.globalAlpha=.55;g.fillStyle=i%3?"#0fb98c":"#fff3dc";g.beginPath();g.arc(W/2+Math.cos(a)*(780+q*240),H/2+Math.sin(a)*(240+q*110),1.5+(i*13%5),0,7);g.fill()}g.globalAlpha=1});
  if(IM.tag){const i=new Image();i.crossOrigin="anonymous";i.onload=()=>{const g=tag.image.getContext("2d"),k=Math.min(2048/i.width,704/i.height);g.clearRect(0,0,2048,704);g.drawImage(i,1024-i.width*k/2,352-i.height*k/2,i.width*k,i.height*k);tag.needsUpdate=true};i.src=IM.tag}
  const mTag=new T.Mesh(new T.PlaneGeometry(11,3.78),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...uv,m:{value:tag}},
    vertexShader:"varying vec3 w;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:`varying vec3 w;varying vec2 v;uniform sampler2D m;uniform float uD;uniform vec3 uBr;${RUINE}${BRUIT}void main(){vec4 t=texture2D(m,v);if(t.a<.01)discard;
      float R=ruine(w),n=bruit(w*vec3(1.6,1.6,1.))*.6+bruit(w*6.)*.4;vec3 c=t.rgb*(.62+.35*n);c=mix(c,c*vec3(.42,.34,.27),R);
      t.a*=mix(1.,smoothstep(.3,.46,n),R*.85);float d=length(cameraPosition-w);gl_FragColor=vec4(mix(uBr,c+onde(w),exp(-d*d*uD*uD)),t.a);}`}));
  mTag.position.set(0,17.25,.08);mTag.renderOrder=2;ville.add(mTag);

  // lumières
  const lp=(c,i,d,x,y,z)=>{const l=new T.PointLight(c,i,d,2);l.position.set(x,y,z);st.add(l);return l};
  lp(0x5a2ab0,11,13,-4.6,3.5,-7.2);lp(0x5a2ab0,8,13,4.8,3.4,-6);lp(0xffeede,19,13,0,3.7,-4.4);
  for(const x of[-3.7,3.7])lp(0xffa066,13,8,x,3.7,-7.6);     // lumière chaude qui rase la brique
  lp(0xffb27a,7,3.4,.5,2.75,-4.7);                                     // lumière chaude sur l'ingé son
  

  /* ================= CAMÉRA ================= */
  // p, position (3), point regardé (3)
  const O=courbe([[0,0,0,30, 0,2.6,-12],[.03,0,-.4,28.5, 0,1.4,-12],[.1,0,-4,14, 0,-17,-11],[.19,1.4,-8.6,-1.5, 0,-26,-12]]);
  const V=courbe([[.33,-78,128,122, -8,4,-48],[.385,-46,92,84, -4,10,-52],[.43,-15,60,100, 0,20,-34],[.468,-3,35,82, 0,22,-8],[.505,0,25.5,24, 0,22.4,-5],[.545,0,22.05,5, 0,21.8,-8],[.58,0,21.95,-.9, 0,21.5,-8.4],[.615,.2,21.9,-1.7, .5,21.45,-8],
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
    const k=(sol?V:O)(p);
    cam.position.set(k[0],k[1],k[2]);cible.set(k[3],k[4],k[5]);
    const fov=(sol&&p>.5?47:45)*(large<1?1.28:1);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
    if(!sol)cam.position.z+=(1-e.arrivee)*12;
    cam.lookAt(cible);
    // la bombe : e.nk = {chute 0-1 ou -1, s : secondes depuis l'explosion, onde (m), bord, voile, poussiere, cam 0-1, secousse, neon}
    const nk=e.nk;souffle.value=nk.onde;bordOnde.value.set(...nk.bord);apres.visible=nk.onde>0||nk.s>=0;nuke.uS.value=nk.s;nuke.uAl.value=nk.voile;poussiere.value=nk.poussiere;
    ogive.visible=nk.chute>=0;if(ogive.visible)ogive.position.lerpVectors(DEP,ARR,nk.chute**1.35);
    neonA.color.setRGB(NEON[0]*nk.neon,NEON[1]*nk.neon,NEON[2]*nk.neon);neonT.color.setScalar(1.25*nk.neon);
    if(nk.cam>0){const av=Math.max(0,nk.s)*.5;dec.set(-20+av*.6,44+av*.4,112-av);cam.position.lerp(dec,nk.cam);dec.set(4,54,-60);cible.lerp(dec,nk.cam);cam.lookAt(cible)}
    if(nk.secousse>0){const q=nk.secousse,t=e.t;cible.x+=(Math.sin(t*47)+Math.sin(t*31+1))*q;cible.y+=(Math.sin(t*53+2)+Math.sin(t*37))*q}
    const d=sol?(p>.52?.16:p>.46?.5:3):.6;       // la souris déplace un peu la tête
    dec.set(e.sx*d,e.sy*d*.5,0).applyQuaternion(cam.quaternion);cam.position.add(dec);cam.lookAt(cible);
    if(!sol)cam.rotateZ((1-e.arrivee)*.06+Math.max(0,p-.03)*3);else if(p<.5)cam.rotateZ((.5-p)*1.1);
    // la brume prend la couleur du ciel affiché (inverse du réglage final de l'image)
    if(sol){const inv=v=>-Math.log(1-Math.min(.985,Math.pow(v,2.05)))/1.15;brume.value.setRGB(inv(e.fond.r),inv(e.fond.g),inv(e.fond.b));
      dens.value=p<.4?.0052+.03*((.4-Math.max(.33,p))/.07)**2:.0052;dens.value+=nk.poussiere*.004;
      const o=Math.min(1,Math.max(0,(p-.505)/.035)),q=o*o*(3-2*o);battants.forEach(b=>b.g.position.x=b.s*(.85+1.66*q))}
    if(st.visible){      plume.lookAt(cam.position.x,plume.getWorldPosition(dec).y,cam.position.z);braise.color.setRGB(2.2+Math.sin(e.t*1.3)*.9,.5+Math.sin(e.t*1.3)*.22,.09);
      // il hoche la tête et suit les faders
      teteI.rotation.set(.05+.055*Math.sin(e.t*6.6-1.2),.16*Math.sin(e.t*.37),.03*Math.sin(e.t*.8));brasI.forEach((b,i)=>b.rotation.set(.03*Math.sin(e.t*.9+i*2),.09*Math.sin(e.t*.45+i*2.4),0));
      pla.rotation.y=-e.t*3.5;bras.rotation.y=-.5-.02*Math.sin(e.t*.4);tete.rotation.y=-.5+Math.sin(e.t*.35)*.2;
      if(!range){range=true;for(let i=0;i<VO;i++){const x=-1.72+i*3.44/(VO-1),v=Math.sin(e.t*.7+i*.55)*.5+Math.sin(e.t*.31+i*1.7)*.5;
        objet.position.set(x,.095,.24+v*.15);objet.scale.set(.06,.05,.085);objet.updateMatrix();faders.setMatrixAt(i,objet.matrix);
        const n=.5+.5*Math.sin(e.t*5+i*2.1)*Math.sin(e.t*3.1+i);teinte.setRGB(.2+n*.4,.08+n*.15,.3+n*.7);leds.setColorAt(i,teinte)}
      faders.instanceMatrix.needsUpdate=true;leds.instanceColor.needsUpdate=true}}
  }
  return{scene,cam,tailler,maj};
}
