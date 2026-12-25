/* KI-LO 3D: presentador de Synthos. Requiere three r128, GLTFLoader y MeshoptDecoder.
   const k = await KILO3D.crear(elemento, {base:'kilo/recursos/'});
   k.pose('hola') · k.cara('chulo') · k.decir('texto') · k.ejercicio('sentadilla') · k.mirar(x,y) · k.destruir() */
(function(W){
'use strict';
const T=W.THREE,V=(x,y,z)=>new T.Vector3(x,y,z),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=x=>x*x*(3-2*x),mez=(a,b,t)=>a+(b-a)*t;
/* medidas del esqueleto en reposo (lado izquierdo del personaje, x>0) */
const n3=(x,y,z)=>V(x,y,z).normalize();
const R={D:n3(.66,-.75,0),FD:n3(.64,-.76,.10),A:V(.55,1.32,-.02)};
R.E=R.A.clone().addScaledVector(R.D,.37);R.W=R.E.clone().addScaledVector(R.FD,.32);
R.FO=V(0,0,1).cross(R.FD).normalize();if(R.FO.x<0)R.FO.negate();R.FZ=R.FD.clone().cross(R.FO).normalize();if(R.FZ.z<0)R.FZ.negate();
const CAD=V(.215,.76,0),ROD=V(.227,.445,0),TOB=V(.215,.12,-.03);
const base=(d,s)=>{const a=d.clone().normalize(),b=s.clone().addScaledVector(a,-s.dot(a)).normalize();return new T.Matrix4().makeBasis(a,b,a.clone().cross(b))};
const giro=(d0,s0,d1,s1)=>new T.Quaternion().setFromRotationMatrix(base(d1,s1).multiply(base(d0,s0).transpose()));
const eul=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x||0,y||0,z||0,'YXZ'));

/* mano: flexión por dedo [indice,medio,anular,meñique,pulgar] de 0 (recta) a 1 (cerrada) */
const MANO={puno:[1,1,1,1,1],abierta:[.02,.0,.02,.04,-.25],relajada:[.40,.48,.55,.60,.34],senala:[.0,1,1,1,.95],pulgar:[1,1,1,1,-.55],agarre:[.86,.88,.9,.92,.95],palma:[.08,.08,.10,.12,-.1],charla:[.10,.20,.30,.38,-.06]};
/* brazo: [dirección brazo, dirección antebrazo, hacia dónde va el pulgar, mano]. Se escribe para el lado izquierdo (x>0 = fuera). */
const B={
 listo:  [[.60,-.79,.05],[.10,-.90,.44],[-.35,.2,1],'puno'],
 suelto: [[.54,-.83,.03],[.13,-.93,.34],[-.30,.2,1],'relajada'],
 caido:  [[.46,-.88,.06],[.16,-.92,.36],[-.25,.2,1],'relajada'],
 puno:   [[.50,-.86,.04],[.10,-.90,.42],[-.35,.2,1],'puno'],
 saluda: [[.90,-.30,.22],[.62,.76,.18],[-1,.1,.1],'abierta'],
 saluda2:[[.84,-.40,.24],[-.12,.97,.20],[-1,.1,.1],'abierta'],
 doble:  [[.98,.02,.06],[-.30,.94,-.06],[0,-.25,-1],'puno'],
 arriba: [[.72,-.22,.52],[.16,.96,.24],[-1,.1,.2],'senala'],
 cintura:[[.80,-.60,-.12],[-.72,-.62,.30],[-.3,.5,1],'puno'],
 nuca:   [[.80,.60,.06],[-.62,.62,-.48],[0,-.8,-.6],'puno'],
 most:   [[.80,-.50,.34],[-.66,-.55,.52],[-.2,.8,.6],'puno'],
 pulgar: [[.62,-.62,.48],[.05,.36,.93],[-.1,1,-.2],'pulgar'],
 muestra:[[.66,-.70,.28],[.78,.10,.62],[-.2,.5,.9],'palma'],
 apunta: [[.86,-.40,.32],[.93,-.12,.36],[-.1,1,.2],'senala'],
 guardia:[[.62,-.76,.20],[.30,.10,.95],[-.12,1,.10],'agarre'],
 pecho:  [[.60,-.76,.28],[-.74,.10,.66],[0,1,.2],'puno'],
 menton: [[.44,-.72,.54],[-.42,.86,.28],[-.8,.2,-.6],'senala'],
 abre:   [[.82,-.52,.26],[.62,.38,.68],[.5,.7,-.3],'palma'],
 abre2:  [[.64,-.73,.24],[.50,.16,.84],[.35,.85,-.30],'charla'],
 cuenta: [[.62,-.68,.38],[.06,.80,.60],[-.9,.25,.25],'senala'],
 corta:  [[.60,-.75,.30],[.02,.10,.99],[.10,1,0],'charla'],
 mira:   [[.62,-.75,.22],[.02,.42,.90],[-.55,.55,-.5],'puno'],
 toalla: [[.90,-.42,.10],[.30,.90,.34],[-.9,0,.5],'abierta'],
};
/* pose: L = brazo izquierdo del personaje, R = derecho; c = cadera/columna [incl, giro, lado]; h = cabeza */
const POSES={
 espera:   {L:'caido',R:'caido',c:[0,0,0],h:[0,0,0],cara:'chulo'},
 hola:     {L:'saluda',L2:'saluda2',v:2.1,R:'puno',c:[-.02,-.12,.10],h:[-.03,.08,-.12],cara:'feliz'},
 orgullo:  {L:'doble',R:'doble',c:[-.07,0,0],h:[-.04,.30,.06],cara:'chulo',tension:1,dorsal:.8},
 dorsales: {L:'cintura',R:'cintura',c:[-.06,0,0],h:[.05,0,0],cara:'serio',tension:.7,dorsal:1},
 explica:  {L:'arriba',R:'cintura',c:[0,.14,.09],h:[0,-.05,.12],cara:'picaro'},
 abdominal:{L:'nuca',R:'nuca',c:[.05,0,0],h:[.06,0,0],cara:'serio',tension:.6},
 titan:    {L:'most',R:'most',c:[.22,0,0],h:[-.10,0,0],cara:'bestia',tension:1,dorsal:.7},
 verguenza:{L:'nuca',R:'puno',c:[0,.10,-.06],h:[.10,-.18,-.12],cara:'nervioso'},
 bien:     {L:'pulgar',R:'cintura',c:[-.02,-.12,.07],h:[-.04,.08,-.11],cara:'feliz'},
 muestra:  {L:'muestra',R:'cintura',c:[0,.16,-.07],h:[0,.22,.06],cara:'feliz'},
 senala:   {L:'apunta',R:'cintura',c:[0,.20,-.08],h:[.02,.30,.06],cara:'picaro'},
 piensa:   {L:'menton',R:'pecho',c:[.02,-.10,.06],h:[-.05,.10,.13],cara:'picaro'},
 habla:    {L:'abre',L2:'muestra',R:'caido',R2:'abre',v:.42,c:[0,0,0],h:[0,0,0],cara:'habla'},
};
const CARAS={
 chulo:{media:.80,afilar:.40,cejaPicara:.35},feliz:{sonrisa:.95,boca:.10,afilar:.10,cejasArriba:.35},picaro:{media:.75,afilar:.25,cejaPicara:.85},serio:{afilar:.5,ceno:.55,aprieta:.2},
 bestia:{ceno:1,afilar:.45,boca:.16,dientes:.75,nariz:.8,aletas:.8,cuello:.8},nervioso:{sonrisa:.6,estira:.35,separa:.3,cejaInt:.9,cejaExt:.35},sorpresa:{cejasArriba:1,abre:.8,boca:.45,o:.35},habla:{media:.35,afilar:.12,cejasArriba:.15},zen:{parpadeo:1,media:.4},
 esfuerzo:{ceno:1,entorna:.65,dientes:.62,estira:.20,nariz:.7,aletas:.6,cuello:.7},concentrado:{ceno:.42,entorna:.26,aprieta:.34,lid:.05},sopla:{o:.62,boca:.06,separa:.25,cejaInt:.18,cejaExt:.10,lid:.10}};

/* ejercicios: f(t) con t de 0 (inicio) a 1 (contracción) devuelve brazos, cadera y tronco */
const mezB=(a,b,t)=>{const m=mix(a,b,t);m[3]=t>.4?b[3]:a[3];return m};
const mix=(a,b,t)=>a.map((x,i)=>Array.isArray(x)?mix(x,b[i],t):typeof x=='number'?mez(x,b[i],t):x);
const EJ={
 sentadilla:{n:'Sentadilla',m:'Cuádriceps y glúteo',tempo:[2.6,.4,1.1,.4],desde:0,vista:.62,mus:[],
  f:t=>({b:mix([[.42,-.88,.22],[-.30,.55,.78],[0,1,-.2],'puno'],[[.52,-.60,.60],[-.42,.50,.76],[0,1,-.2],'puno'],t),y:-.205*t,z:-.115*t,c:[.40*t,0,0],h:[-.30*t,0,0],rod:.24+.50*t,pie:.06}),
  pasos:['Pies al ancho de los hombros, puntas un poco hacia fuera.','Baja en 3 segundos: cadera atrás y rodillas siguiendo la punta del pie.','Sube empujando todo el pie, sin despegar el talón.']},
 curl:{n:'Curl de bíceps',m:'Bíceps',tempo:[2.4,.2,1.0,.7],desde:0,vista:.45,peso:1,bic:1,
  f:t=>({b:mix([[.44,-.89,.06],[.24,-.95,.16],[1,.2,.3],'agarre'],[[.44,-.88,.14],[.10,.80,.60],[1,0,0],'agarre'],t),c:[-.03*t,0,0],h:[.04,0,0]}),
  pasos:['Codos pegados al cuerpo. Solo se mueve el antebrazo.','Sube apretando el bíceps y aguanta arriba un instante.','Baja lento, 2 o 3 segundos, hasta estirar del todo.']},
 press:{n:'Press de hombro',m:'Deltoides y tríceps',tempo:[2.4,.3,1.0,.4],desde:0,vista:.3,zoom:1.08,peso:1,
  f:t=>({b:mix([[.90,-.34,.18],[.16,.98,.05],[-1,0,.1],'agarre'],[[.62,.78,.06],[.12,.99,.02],[-1,0,.1],'agarre'],t),c:[-.04,0,0],h:[-.02,0,0]}),
  pasos:['Mancuernas a la altura de las orejas, abdomen firme.','Empuja hacia arriba sin arquear la espalda baja.','Baja controlado hasta que el codo pase la línea del hombro.']},
 laterales:{n:'Elevación lateral',m:'Deltoides lateral',tempo:[2.4,.2,1.0,.5],desde:0,vista:.2,zoom:1.30,peso:1,
  f:t=>({b:mix([[.42,-.90,.08],[.26,-.93,.24],[.1,.2,1],'agarre'],[[.98,.02,.18],[.95,-.03,.32],[.1,.1,1],'agarre'],t),c:[.05,0,0],h:[0,0,0]}),
  pasos:['Codos un poco doblados y pecho alto.','Sube hacia los lados hasta la altura del hombro, no más.','Baja despacio: si balanceas el cuerpo, quita peso.']},
 rumano:{n:'Peso muerto rumano',m:'Isquios y glúteo',tempo:[2.8,.4,1.1,.4],desde:0,vista:1.05,peso:1,
  f:t=>({b:mix([[.40,-.90,.16],[.10,-.96,.26],[-1,0,.2],'agarre'],[[.30,-.92,.24],[.04,-.98,.16],[-1,0,.2],'agarre'],t),mundo:1,y:-.045*t,z:-.17*t,c:[.92*t,0,0],h:[-.50*t,0,0],rod:.14,pie:.0}),
  pasos:['Rodillas apenas dobladas y espalda recta.','Lleva la cadera atrás, con las pesas pegadas a las piernas.','Cuando notes tensión en los isquios, sube apretando glúteo.']},
};

const PERSONAJES={
 kilo:{carpeta:'recursos/',nombre:'KI-LO',cabeza:1.04,mano:1.2,humana:1,piel:0xf6dcc6,pelo:0x201f1e,altura:0},
 espartano:{carpeta:'recursos-espartano/',nombre:'Espartano',cabeza:1.16,mano:1.34,piel:0xdccfc4,pelo:0x2a1a12,altura:-.13,metal:1,barba:1,hacha:1,humana:1,cara:'fiero'}};
/* KI-LO: serio y retador sin atacar, pero sobrado de confianza; párpado pesado, media sonrisa y cero prisa. Sus gestos amables también salen contenidos */
CARAS.reto={cejaBajaL:.13,cejaBajaR:.24,entornaL:.15,entornaR:.22,sonrisaL:.17,sonrisaR:.03,abajo:.08,lid:.13};CARAS.saludoSerio={sonrisaL:.60,sonrisaR:.27,cejaExtL:.42,cejaExtR:.14,entorna:.20,lid:.06};CARAS.desafio={sonrisaL:.50,sonrisaR:.08,cejaExtL:.70,cejaBajaR:.34,entornaL:.14,entornaR:.34,abajo:.06,lid:.09};CARAS.hablaSerio={cejaBajaL:.08,cejaBajaR:.13,entorna:.12,sonrisaL:.13,lid:.07};
PERSONAJES.kilo.gestos={chulo:'reto',serio:'reto',feliz:'saludoSerio',picaro:'desafio',habla:'hablaSerio'};
/* postura propia: pecho alto, dorsales abiertos, puños a medio cerrar, mentón algo bajo y mirada al frente */
PERSONAJES.kilo.porte={ten:.24,dor:.55,c:-.050,h:.020,r:.045,brazo:'listo',brazoD:'suelto',pulso:1.02,aire:1.35};PERSONAJES.kilo.vaiven=.035;
CARAS.fiero={ceno:.75,afilar:.30,media:.60,cejaPicara:.25};
/* labios: cada letra pide una forma [abre, redondea, estira, cierra, separa] */
const LABIO={a:[.60,0,.12,0,.2],e:[.34,0,.42,0,.3],i:[.16,0,.62,0,.3],o:[.36,.66,0,0,.1],u:[.15,.95,0,0,0],m:[0,.05,0,.75,0],b:[0,.05,0,.75,0],p:[0,.08,0,.80,0],f:[.05,0,.15,.40,.25],v:[.05,0,.10,.40,.2],l:[.24,0,.12,0,.35],n:[.18,0,.18,0,.35],t:[.16,0,.2,0,.4],d:[.18,0,.15,0,.35],r:[.20,.14,.05,0,.3],s:[.09,0,.34,0,.5],c:[.14,.05,.2,0,.4],z:[.10,0,.3,0,.45],g:[.24,.1,.05,0,.2],j:[.26,0,.1,0,.25],q:[.14,.4,0,0,.1],y:[.16,0,.35,0,.3],h:[.12,0,.1,0,.2]},LAB0=[.03,0,.05,.10,.05],LAB1=[.17,.05,.1,0,.25];
const letra=c=>LABIO[c.normalize('NFD')[0].toLowerCase()]||(/[\s.,;:!?¡¿]/.test(c)?LAB0:LAB1);
/* hacha propia: mango de madera con cuero, hoja de media luna biselada y surcos tallados */
function hacha(S){const g=new T.Group(),mad=S({color:0x4a2f1e,roughness:.7}),cu=S({color:0x7a1d16,roughness:.75}),ac=S({color:0x8f9499,metalness:.95,roughness:.34}),os=S({color:0x3a3d40,metalness:.9,roughness:.5}),lu=S({color:0xbfe6ff,emissive:0x5fb4e0,emissiveIntensity:.55,roughness:.4});
 const cil=(a,b,h,y,m,k)=>{const q=new T.Mesh(new T.CylinderGeometry(a,b,h,k||18),m);q.position.y=y;g.add(q);return q};
 cil(.017,.020,.92,.16,mad);for(let i=0;i<9;i++){const q=cil(.0235,.0235,.016,-.13+i*.026,cu);q.rotation.z=.12}cil(.030,.022,.045,-.31,os,8);cil(.012,.030,.03,-.345,os,8);cil(.034,.034,.018,.36,os,8);cil(.034,.034,.018,.60,os,8);cil(.004,.026,.075,.655,os,8);
 const s=new T.Shape();s.moveTo(.010,.045);s.bezierCurveTo(.09,.05,.13,.09,.175,.185);s.bezierCurveTo(.262,.09,.262,-.10,.150,-.235);s.bezierCurveTo(.135,-.13,.09,-.065,.010,-.060);s.lineTo(.010,.045);
 const ex=(sh,d,b,m)=>{const e=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b*1.5,bevelSegments:2,curveSegments:20});e.translate(0,0,-d/2);const q=new T.Mesh(e,m);q.position.y=.48;g.add(q);return q};
 ex(s,.010,.010,ac);const c=new T.Shape();c.moveTo(-.045,.062);c.lineTo(.040,.050);c.lineTo(.085,.010);c.lineTo(.040,-.058);c.lineTo(-.045,-.068);c.lineTo(-.100,-.010);c.lineTo(-.045,.062);ex(c,.036,.007,os);
 [1,-1].forEach(z=>[[.115,.055,.9],[.150,.0,.0],[.120,-.055,-.9],[-.02,.0,.78]].forEach(p=>{const q=new T.Mesh(new T.BoxGeometry(.046,.007,.004),lu);q.position.set(p[0],.48+p[1],z*(p[0]<0?.026:.0155));q.rotation.z=p[2];g.add(q)}));
 g.traverse(m=>{m.castShadow=m.receiveShadow=true});return g}
function entorno(rd){ // estudio de tres cajas de luz; todo se genera, sin HDR externo
 const s=new T.Scene(),caja=(w,h,x,y,z,i,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c||0xffffff).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 s.add(new T.Mesh(new T.SphereGeometry(20,16,12),new T.MeshBasicMaterial({color:0x17181b,side:1})));
 caja(5,6,-6,5,4,1.7,0xfff3e6);caja(2.2,8,8,2,3,.9,0xe4ecff);caja(9,2,0,9,-2,1.6,0xffffff);caja(2,8,-7,2,-6,2,0xf0f4ff);caja(2,8,7,2,-6,2.4,0xffffff);caja(12,6,0,-6,2,.12,0xffe0c8);
 const p=new T.PMREMGenerator(rd),t=p.fromScene(s,.03).texture;p.dispose();return t}
/* piel: luz que se cuela por el borde de la sombra, borde brillante y tensión que resalta el relieve */
function piel(m,u,boca){m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
 if(boca)s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float b=mix(1.,smoothstep(.04,.34,texture2D(aoMap,vUv2).r),uCierra*.30);reflectedLight.directDiffuse*=b;reflectedLight.directSpecular*=b;}');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uTension;uniform float uCierra;uniform vec3 uBorde;')
 .replace('vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;','vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;mapN.xy*=1.0+uTension*.55;')
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,roughnessFactor*.74,uTension);')
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS > 0
 {float nl=dot(geometry.normal,directionalLights[0].direction);float w=smoothstep(-.42,.10,nl)*(1.-smoothstep(.02,.55,nl));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.30,.13,.08)*w*.26;}
 #endif
 {float f=pow(1.-saturate(dot(geometry.normal,geometry.viewDir)),3.4);reflectedLight.directSpecular+=uBorde*f*(.35+.65*saturate(geometry.normal.y*.5+.5));}`)};return m}
function pelo(m,u){m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uViento;uniform float uT;varying float uvY;').replace('#include <begin_vertex>','#include <begin_vertex>\nuvY=1.-uv.y;{float k=uvY*uvY;float f=position.x*9.+position.z*7.;transformed+=uViento*k*(.75+.25*sin(f));transformed+=vec3(sin(uT*1.3+f),0.,cos(uT*1.1+f))*.0035*k;}');
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float k=smoothstep(.0,.85,uvY);float h=fract(sin(floor(vUv.x*46.)*12.9898)*43758.5453);diffuseColor.rgb*=mix(.30,1.25,k)*mix(.72,1.28,h);}').replace('#include <common>','#include <common>\nvarying float uvY;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float f=pow(1.-saturate(dot(geometry.normal,geometry.viewDir)),3.);reflectedLight.directSpecular+=vec3(.022,.023,.025)*f;}')};return m}

/* destello fijo en el ojo: siempre parece vivo */
function brillo(m){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(.30,.26,.25),vec3(.90),smoothstep(.335,.47,vUv.y));').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec3 n=geometry.normal;reflectedLight.directSpecular+=smoothstep(.235,.195,length(vUv-.5))*vec3(3.)*smoothstep(.9955,.9970,dot(n,normalize(vec3(-.13,-.055,1.))))+vec3(.55)*smoothstep(.9990,.9996,dot(n,normalize(vec3(.20,-.20,1.))));}')};return m}
/* ---------- movimiento ----------
   Filtro de cuarto orden: dos muelles críticos en cascada con integración exacta. Posición, velocidad y aceleración son
   siempre continuas, así que ningún cambio de objetivo puede dar un tirón, a los fotogramas que vaya. w = rapidez. */
const crit=(x,v,i,ob,w,dt,k)=>{const e=x[i]-ob,t=(v[i]+w*e)*dt;x[i]=ob+(e+t)*k;v[i]=(v[i]-w*t)*k};
function Suave(n,x0){const z=()=>new Float64Array(n),s={x:z(),a:z(),va:z(),vb:z()};for(let i=0;i<n;i++)s.x[i]=s.a[i]=x0?x0[i]:0;
 s.ir=(ob,w,dt)=>{const k=Math.exp(-w*dt);for(let i=0;i<n;i++){crit(s.a,s.va,i,ob[i],w,dt,k);crit(s.x,s.vb,i,s.a[i],w,dt,k)}return s.x};return s}
/* vaivén sin repetición: suma de ondas que nunca coinciden, entre -1 y 1 */
const ru=(k,t)=>(Math.sin(t+k*12.99)+.62*Math.sin(t*1.731+k*78.23)+.41*Math.sin(t*2.613+k*37.72))/2.03;
const min5=x=>x*x*x*(x*(x*6-15)+10);                         // arranque y frenada de mínimo tirón
const lomo=(x,a,b)=>sm(cl(x/a,0,1))*sm(cl((1-x)/b,0,1));     // sube, se mantiene y baja
const tope=(x,m)=>m*Math.tanh(x/m);
/* músculos de la cara. Las cabezas con menos gestos reciben la combinación equivalente */
const MUS=['boca','o','estira','aprieta','abajo','separa','dientes','nariz','aletas','cuello','sonrisaL','sonrisaR','cejaIntL','cejaIntR','cejaExtL','cejaExtR','cejaBajaL','cejaBajaR','entornaL','entornaR','abreL','abreR','lid'];
const PARES={entorna:1,abre:1,cejaInt:1,cejaExt:1,cejaBaja:1};
const suma=(d,F,k)=>{const a=(n,v)=>{d[n]=(d[n]||0)+v*k};for(const n in F){const v=F[n];if(PARES[n]){a(n+'L',v);a(n+'R',v)}else if(n=='sonrisa'){a('sonrisaL',v);a('sonrisaR',v)}else if(n=='media'){a('sonrisaL',v);a('sonrisaR',v*.12)}
 else if(n=='afilar'){a('entornaL',v);a('entornaR',v)}else if(n=='ceno'){a('cejaBajaL',v);a('cejaBajaR',v)}else if(n=='cejasArriba'){a('cejaExtL',v*.8);a('cejaExtR',v*.8);a('cejaIntL',v*.6);a('cejaIntR',v*.6)}else if(n=='cejaPicara')a('cejaExtL',v);else if(n=='parpadeo')a('lid',v);else a(n,v)}return d};
const VIEJO={sonrisa:m=>Math.min(m.sonrisaL,m.sonrisaR)+.45*m.dientes+.25*m.estira,media:m=>Math.max(0,m.sonrisaL-m.sonrisaR),parpadeo:m=>(m.parpL+m.parpR)/2,afilar:m=>(m.entornaL+m.entornaR)/2,cejasArriba:m=>Math.min(m.cejaExtL,m.cejaExtR)*.8+(m.cejaIntL+m.cejaIntR)*.25,ceno:m=>(m.cejaBajaL+m.cejaBajaR)/2,cejaPicara:m=>Math.max(0,m.cejaExtL-m.cejaExtR)};
/* mezcla de gestos en CPU: sin límite de 8 a la vez y con las sombras de la piel siguiendo al gesto (three r128 no lo hace) */
function mezclador(m,conN){
 const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,n=P.count,fac=a=>a.normalized?{Int8Array:1/127,Uint8Array:1/255,Int16Array:1/32767,Uint16Array:1/65535}[(a.array||a.data.array).constructor.name]||1:1;
 const lee_=a=>{const k=fac(a),r=new Float32Array(n*3);for(let i=0;i<n;i++){r[i*3]=a.getX(i)*k;r[i*3+1]=a.getY(i)*k;r[i*3+2]=a.getZ(i)*k}return r};
 const p0=lee_(P),n0=lee_(N),ix=g.index.array,nt=ix.length/3,sol=new Uint32Array(n);let ns=0;
 {const M=new Map();for(let i=0;i<n;i++){const c=Math.round(p0[i*3]*3e4)+','+Math.round(p0[i*3+1]*3e4)+','+Math.round(p0[i*3+2]*3e4);let j=M.get(c);if(j==null){j=ns++;M.set(c,j)}sol[i]=j}}
 let mx=0;for(let i=0;i<n*3;i++)mx=Math.max(mx,Math.abs(p0[i]));const eps=mx*2e-5;
 const cara=(p,t,o)=>{const a=ix[t*3]*3,b=ix[t*3+1]*3,c=ix[t*3+2]*3,x1=p[b]-p[a],y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],x2=p[c]-p[a],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2];o[0]=y1*z2-z1*y2;o[1]=z1*x2-x1*z2;o[2]=x1*y2-y1*x2};
 const o3=[0,0,0],b3=[0,0,0],sum=new Float64Array(ns*3);if(conN)for(let t=0;t<nt;t++){cara(p0,t,o3);for(let k=0;k<3;k++){const j=sol[ix[t*3+k]]*3;sum[j]+=o3[0];sum[j+1]+=o3[1];sum[j+2]+=o3[2]}}
 const T_=g.morphAttributes.position.map(a=>{const d=lee_(a),mov=new Uint8Array(n);for(let i=0;i<n;i++)if(Math.abs(d[i*3])+Math.abs(d[i*3+1])+Math.abs(d[i*3+2])>eps)mov[i]=1;
  const nd=new Float32Array(n*3);if(conN){const q=p0.slice();for(let i=0;i<n*3;i++)q[i]+=d[i];const s2=sum.slice(),to=new Uint8Array(ns);for(let t=0;t<nt;t++){const a_=ix[t*3],b_=ix[t*3+1],c_=ix[t*3+2];if(!(mov[a_]|mov[b_]|mov[c_]))continue;cara(p0,t,b3);cara(q,t,o3);for(const v of[a_,b_,c_]){const j=sol[v];to[j]=1;for(let k=0;k<3;k++)s2[j*3+k]+=o3[k]-b3[k]}}
   for(let i=0;i<n;i++){const j=sol[i];if(!to[j])continue;const l0=Math.hypot(sum[j*3],sum[j*3+1],sum[j*3+2])||1,l1=Math.hypot(s2[j*3],s2[j*3+1],s2[j*3+2])||1;for(let k=0;k<3;k++)nd[i*3+k]=s2[j*3+k]/l1-sum[j*3+k]/l0}}
  const id=[];for(let i=0;i<n;i++)if(mov[i]||Math.abs(nd[i*3])+Math.abs(nd[i*3+1])+Math.abs(nd[i*3+2])>.004)id.push(i);const D=new Float32Array(id.length*6);id.forEach((i,j)=>{for(let k=0;k<3;k++){D[j*6+k]=d[i*3+k];D[j*6+3+k]=nd[i*3+k]}});return{id:new Uint32Array(id),D}});
 const pa=new T.BufferAttribute(new Float32Array(p0),3).setUsage(T.DynamicDrawUsage),na=new T.BufferAttribute(new Float32Array(n0),3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',pa);g.setAttribute('normal',na);g.morphAttributes={};m.material.morphTargets=false;
 const nom=[];for(const k in m.morphTargetDictionary)nom[m.morphTargetDictionary[k]]=k;const ult=new Float32Array(nom.length).fill(9);m.morphTargetInfluences=undefined;
 return w=>{let c=0;nom.forEach((k,i)=>{c=Math.max(c,Math.abs((w[k]||0)-ult[i]))});if(c<.0015)return;const p=pa.array,q=na.array;p.set(p0);if(conN)q.set(n0);
  nom.forEach((k,i)=>{const v=ult[i]=w[k]||0;if(Math.abs(v)<.0004)return;const{id,D}=T_[i];for(let j=0,e=0;j<id.length;j++,e+=6){const a=id[j]*3;p[a]+=D[e]*v;p[a+1]+=D[e+1]*v;p[a+2]+=D[e+2]*v;if(conN){q[a]+=D[e+3]*v;q[a+1]+=D[e+4]*v;q[a+2]+=D[e+5]*v}}});pa.needsUpdate=true;if(conN)na.needsUpdate=true}}
/* tono blanco y negro: la piel tiene su propia curva, con medios tonos para que se lea cada músculo; la tinta, el pelo y la ropa quedan negros */
const tonal=(m,uBN,cl_)=>{if(!m||!m.isMeshStandardMaterial||m.userData.tonal)return;m.userData.tonal=1;const f=m.onBeforeCompile,k=f.toString()+cl_,P=cl_=='piel'?'vec3(.42,.46,.12)':'vec3(.34,.50,.16)',G=cl_=='piel'?'1.0':cl_=='ropa'?'.92':'1.0';
 m.onBeforeCompile=(sh,rd)=>{f.call(m,sh,rd);sh.uniforms.uBN=uBN;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBN;').replace('#include <encodings_fragment>',`#include <encodings_fragment>
 {float l=dot(gl_FragColor.rgb,${P})*${G};${cl_=='piel'?'l-=max(0.,gl_FragColor.r-gl_FragColor.g-.18)*.9;':''}float c=${cl_=='piel'?'smoothstep(.09,1.0,l)':'mix(l,smoothstep(.03,.95,l),.6)'};if(c>.84)c=.84+.16*(1.-exp(-(c-.84)/.16));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.022),vec3(.985,.985,.972),c),uBN);}`)};m.customProgramCacheKey=()=>k};
const lee=(L,u)=>new Promise((ok,no)=>L.load(u,ok,undefined,no));
async function crear(el,o){
 o=o||{};const PJ=PERSONAJES[o.personaje]||PERSONAJES.kilo;if(o.raiz)o.base=o.raiz+PJ.carpeta;else if(!o.base)o.base=PJ.carpeta;
 o=Object.assign({base:'recursos/',suelo:true,control:true,pixel:2,sombra:true},o||{});const u=f=>(o.archivos&&o.archivos[f])||o.base+f;
 const rd=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:!!o.captura});rd.setPixelRatio(Math.min(W.devicePixelRatio||1,o.pixel));rd.outputEncoding=T.sRGBEncoding;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=.96;
 rd.shadowMap.enabled=o.sombra;rd.shadowMap.type=T.PCFShadowMap;rd.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y';rd.domElement.setAttribute('role','img');rd.domElement.setAttribute('aria-label','KI-LO, entrenador de Synthos');el.appendChild(rd.domElement);
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,40);sc.environment=entorno(rd);
 const hm_=new T.HemisphereLight(0xfff4ea,0x5a4238,.20);sc.add(hm_);
 const luz=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);sc.add(l);return l};
 const kl=luz(0xffeedd,1.25,-2.7,3.5,3.6),l2=luz(0xffffff,.78,2.6,3.2,-3.4),l3=luz(0xdfe8ff,.60,-3,2.2,-3);
 if(o.sombra){kl.castShadow=true;kl.shadow.mapSize.set(2048,2048);const c=kl.shadow.camera;c.left=c.bottom=-1.7;c.right=1.7;c.top=1.9;c.near=1;c.far=11;kl.target.position.set(0,1.3,0);sc.add(kl.target);kl.shadow.bias=-.0006;kl.shadow.normalBias=.012;kl.shadow.radius=4.5}
 const GL=new T.GLTFLoader();// si el navegador bloquea WebAssembly se usa el modelo sin comprimir
 let mod='kilo.glb';try{await MeshoptDecoder.ready;GL.setMeshoptDecoder(MeshoptDecoder)}catch(e){mod='kilo-simple.glb'}
 const TL=new T.TextureLoader(),tx=async(f,srgb)=>{const t=await lee(TL,u(f));t.flipY=false;if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,rd.capabilities.getMaxAnisotropy());return t};
 const[g,pc,pn,ps,rc,rn,hn,oj]=await Promise.all([fetch(u(mod)).then(r=>{if(!r.ok)throw Error('modelo '+r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>GL.parse(b,'',ok,no))),tx('kilo-piel.webp',1),tx('kilo-relieve.webp'),tx('kilo-sombra.webp'),tx('ropa.webp',1),tx('ropa-relieve.webp'),tx('pelo-relieve.webp'),tx('ojo.webp',1)]);const[cc0,cn0,cs0]=PJ.humana?await Promise.all([tx('cara.webp',1),tx('cara-relieve.webp'),tx('cara-sombra.webp')]):[];const rm=PJ.metal?await tx('ropa-metal.webp'):null;
 hn.wrapS=hn.wrapT=T.RepeatWrapping;
 const un={uTension:{value:0},uCierra:{value:1},uBorde:{value:new T.Color(.060,.057,.054)}},uh={uViento:{value:V(0,0,0)},uT:{value:0}};
 const S=p=>{const m=new T.MeshStandardMaterial(p);if(p.color!=null)m.color.convertSRGBToLinear();return m},Mt={
  KILO_cuerpo:piel(S({color:PJ.piel,map:pc,normalMap:pn,normalScale:new T.Vector2(1.1,1.1),aoMap:ps,aoMapIntensity:PJ.gestos?.62:.95,roughness:.47,envMapIntensity:.62,skinning:true,morphTargets:true}),un),
  KILO_cabeza:cc0&&piel(S({color:PJ.piel,map:cc0,normalMap:cn0,normalScale:new T.Vector2(.9,.9),aoMap:cs0,aoMapIntensity:.9,roughness:.54,envMapIntensity:.60,skinning:true,morphTargets:true}),un,!PJ.barba),
  KILO_pelo:pelo(S({color:PJ.pelo,normalMap:hn,normalScale:new T.Vector2(.9,.9),roughness:PJ.barba?.62:.50,envMapIntensity:PJ.barba?.62:.50,skinning:true,morphTargets:!!PJ.barba}),uh),
  KILO_cejas:S({color:PJ.barba?0x24150e:0x131110,roughness:.62,envMapIntensity:.4,skinning:true,morphTargets:true}),
  KILO_short:S({side:T.DoubleSide,map:rc,normalMap:rn,roughnessMap:rm,metalnessMap:rm,metalness:rm?1:0,roughness:rm?1:.82,envMapIntensity:.55,skinning:true}),KILO_zapas:S({map:rc,normalMap:rn,roughnessMap:rm,metalnessMap:rm,metalness:rm?1:0,roughness:rm?1:.55,envMapIntensity:.45,skinning:true}),
  KILO_aros:S({color:0xe4e6e8,metalness:1,roughness:.2,envMapIntensity:1.25,skinning:true,morphTargets:true}),
  KILO_cadena:S({color:0xd9dcdf,metalness:1,roughness:.24,envMapIntensity:1.2,skinning:true}),
  KILO_collar:S({color:0x1b1918,roughness:.46,envMapIntensity:.85,skinning:true}),
  ojo:brillo(S({map:oj,roughness:.16,envMapIntensity:.13,skinning:true}))};
 const gr=new T.Group();sc.add(gr);gr.add(g.scene);const H={},MM=[],DI=[],CPU=[];
 g.scene.traverse(m=>{if(m.isBone)H[m.name]=m;if(m.isMesh){const nm=(m.name+' '+(m.parent&&m.parent.name));m.frustumCulled=false;m.castShadow=!/ojo|dientes|pelo|cejas/.test(nm);m.receiveShadow=!/ojo/.test(nm);
  const k=['KILO_cuerpo','KILO_cabeza','KILO_pelo','KILO_cejas','KILO_aros','KILO_cadena','KILO_collar','KILO_short','KILO_zapas','ojo'].find(q=>nm.includes(q));if(k){m.material=Mt[k];const mt=Mt[k];if(mt.normalMap&&!mt.ejeY){mt.ejeY=1;/* con tangentes horneadas el relieve casa exacto; sin ellas three r128 pide el eje Y invertido */if(m.geometry.attributes.tangent)mt.vertexTangents=true;else mt.normalScale.y*=-1}}else{m.material.skinning=true;m.material.morphTargets=!!m.morphTargetInfluences;m.material.envMapIntensity=.6;m.receiveShadow=false}
  if(m.geometry.attributes.uv)m.geometry.setAttribute('uv2',m.geometry.attributes.uv);if(/dientes/.test(nm))DI.push(m);if(m.morphTargetDictionary){if(/cabeza/.test(nm)||m.morphTargetInfluences.length>8)CPU.push(mezclador(m,/cabeza/.test(nm)));else MM.push(m)}}});
 g.scene.updateMatrixWorld(true);
 // reposo: rotación mundial de cada hueso; se trabaja con giros respecto al reposo
 const RW={},RP={},N0=Object.keys(H);N0.forEach(n=>{RW[n]=H[n].getWorldQuaternion(new T.Quaternion());RP[n]=(H[n].parent.getWorldQuaternion(new T.Quaternion())).invert()});
 const Lb={},Lo={};N0.forEach(n=>{Lb[n]=new T.Quaternion();Lo[n]=new T.Quaternion()});
 const HP=n=>H[n].getWorldPosition(new T.Vector3()),PU={},QA=[0,1,2].map(()=>new T.Quaternion()),PT=W.KILO3D.PULGAR;
 ['L','R'].forEach(l=>{const s=l=='L'?1:-1,m=v=>V(v.x*s,v.y,v.z),a=HP('th0'+l),b=HP('th1'+l),c=HP('th2'+l),r0=b.clone().sub(a).normalize(),r1=c.clone().sub(b).normalize(),F=m(R.FD),P=m(R.FO).negate(),Z=m(R.FZ);PU[l]={r:[r0,r1,r1.clone()],t:PT.map(q=>V(0,0,0).addScaledVector(F,q[0]).addScaledVector(P,q[1]).addScaledVector(Z,q[2]).normalize())}});
 const cad0=H.hips.position.clone(),cadInv=new T.Matrix4().copy(H.hips.parent.matrixWorld).invert();
 H.head.scale.setScalar(o.cabeza||PJ.cabeza);H.handL.scale.setScalar(PJ.mano);H.handR.scale.setScalar(PJ.mano);
 if(o.suelo){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),q=x.createRadialGradient(128,128,8,128,128,126);q.addColorStop(0,'rgba(0,0,0,.62)');q.addColorStop(.45,'rgba(0,0,0,.30)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,256,256);
  const p=new T.Mesh(new T.PlaneGeometry(2.5,1.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;p.position.y=.002;sc.add(p);
  const p2=new T.Mesh(new T.PlaneGeometry(6,6),new T.ShadowMaterial({opacity:.32}));p2.rotation.x=-Math.PI/2;p2.position.y=.001;p2.receiveShadow=true;sc.add(p2)}
 // mancuernas hexagonales
 const pes=[];{const ac=S({color:0x9b9b98,metalness:1,roughness:.28}),go=S({color:0x141414,roughness:.55});for(let i=0;i<2;i++){const q=new T.Group(),a=new T.Mesh(new T.CylinderGeometry(.021,.021,.26,18),ac);q.add(a);[-1,1].forEach(s=>{const h=new T.Mesh(new T.CylinderGeometry(.098,.098,.095,6),go),b=new T.Mesh(new T.CylinderGeometry(.070,.098,.018,6),go),r=new T.Mesh(new T.CylinderGeometry(.052,.052,.005,24),ac);h.position.y=s*.155;b.position.y=s*.2115;if(s<0)b.rotation.x=Math.PI;r.position.y=s*.221;q.add(h,b,r)});q.traverse(m=>{m.castShadow=m.receiveShadow=true});q.visible=false;q.scale.setScalar(.001);sc.add(q);pes.push(q)}}

 const ax=PJ.hacha?hacha(S):null;if(ax){sc.add(ax);ax.scale.setScalar(1.12)}
 const uBN={value:o.tono=='bn'?1:0};sc.traverse(m=>{if(m.isMesh){const n=m.name+' '+(m.parent&&m.parent.name);tonal(m.material,uBN,/cuerpo|cabeza/.test(n)?'piel':/short|zapas/.test(n)?'ropa':/ojo/.test(n)?'ojo':'otro')}});
 const QU=!!(W.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const E={pose:'espera',arma:true,cara:null,ej:null,ejT:0,ra:0,habla:0,txt:null,mx:0,my:0,yaw:o.giro||0,yawE:0,t:0,tp:9,m:{},parp:2,golpe:0,brazo:{L:null,R:null},ten:0,quieto:QU,zoom:1,bn:o.tono=='bn'?1:0};
 MUS.concat('parpL','parpR','bicepsL','bicepsR','pecL','pecR','respira','dorsal').forEach(k=>E.m[k]=0);
 const FI={},u1=[0],f1=(n,ob,w,dt)=>{u1[0]=ob;return(FI[n]||(FI[n]=Suave(1,u1))).ir(u1,w,dt)[0]};         // filtros sueltos, por nombre
 const FC=[Suave(3),Suave(3),Suave(3)],FH=Suave(3),FP=Suave(3),FL=Suave(3),G={},hip=V(0,0,0);
 const pon=(n,q)=>{H[n].quaternion.copy(RP[n]).multiply(q).multiply(RW[n])};
 const X0=V(1,0,0),EY=V(0,1,0),EZ=V(0,0,1),Q1=new T.Quaternion(),Q2=new T.Quaternion(),Q3=new T.Quaternion(),QI=new T.Quaternion();
 const LADO={};['L','R'].forEach(l=>{const s=l=='L'?1:-1,m=v=>V(v.x*s,v.y,v.z);LADO[l]={s,D:m(R.D),FD:m(R.FD),FZ:m(R.FZ),FO:m(R.FO),dedo:m(R.FD).cross(m(R.FO).negate()).normalize(),f:null,q:[QI.clone(),QI.clone(),QI.clone()],md:Suave(5,MANO.relajada),ar:Suave(3),fa:null}});
 /* postura escrita como direcciones -> giros de brazo, antebrazo y mano. Se interpolan los giros, no las direcciones: el hombro y el codo
    recorren arcos de verdad y el brazo nunca se encoge ni cruza el cuerpo */
 function meta(l,b){const o_=LADO[l],s=o_.s,v=a=>V(a[0]*s,a[1],a[2]).normalize(),a=v(b[0]),f=v(b[1]),p=v(b[2]);
  let nb=f.clone().addScaledVector(a,-f.dot(a));const dob=nb.length(),nd=V(0,0,1);nd.addScaledVector(a,-nd.dot(a)).normalize();nb.normalize().lerp(nd,sm(cl(1-dob*2.2,0,1))).normalize();
  const qa=giro(o_.D,EZ,a,nb),qh=giro(o_.FD,o_.FZ,f,p),qs=giro(o_.FD,o_.FZ,f,o_.FZ.clone().applyQuaternion(qa)),qf=qh.clone().slerp(qs,.42);   // el antebrazo reparte el giro de la muñeca
  const ia=qa.clone().invert(),jf=qf.clone().invert();return[qa,ia.multiply(qf),jf.multiply(qh)]}
 function llevar(l,b,ws,dt){const o_=LADO[l],M=meta(l,b);if(!o_.f)o_.f=M.map(q=>Suave(4,[q.x,q.y,q.z,q.w]));
  M.forEach((q,i)=>{const F=o_.f[i],e=F.a,s=q.x*e[0]+q.y*e[1]+q.z*e[2]+q.w*e[3]<0?-1:1,x=F.ir([q.x*s,q.y*s,q.z*s,q.w*s],ws[i],dt);o_.q[i].set(x[0],x[1],x[2],x[3]).normalize()})}
 function brazo(l,am,ap,hom,dt){const o_=LADO[l],s=o_.s,qa=am.clone().multiply(o_.q[0]),qf=qa.clone().multiply(o_.q[1]),qh=qf.clone().multiply(o_.q[2]);
  const a=o_.D.clone().applyQuaternion(qa),f=o_.FD.clone().applyQuaternion(qf),ai=ap.clone().invert(),fl=f.clone().applyQuaternion(ai);
  // la mano va suelta: se retrasa cuando el antebrazo se mueve y llega un instante después
  if(!o_.fa)o_.fa=fl.clone();const d=fl.clone().sub(o_.fa).divideScalar(Math.max(dt,1e-4));o_.fa.copy(fl);const r=o_.ar.ir([d.x,d.y,d.z],13,dt),rv=V(r[0],r[1],r[2]).applyQuaternion(ap),ej=rv.cross(f),g=ej.length();
  if(g>1e-4)qh.premultiply(Q1.setFromAxisAngle(ej.divideScalar(g),tope(g*.085,.42)*(1-.75*G.rs)));
  const al=1.4*sm(cl((a.y+.62)/1.5,0,1)),qc=Q2.setFromAxisAngle(EZ,s*(al*.20+hom)).premultiply(ap);
  pon('clav'+l,Q3.copy(ai).multiply(qc));pon('arm'+l,Q3.copy(qc).invert().multiply(qa));pon('fore'+l,Q3.copy(qa).invert().multiply(qf));pon('hand'+l,Q3.copy(qf).invert().multiply(qh));
  return cl(-a.dot(f)*.5+.5,0,1)}
 function mano(l,d){const o_=LADO[l],s=o_.s,ej=o_.dedo;
  for(let i=0;i<4;i++){const k=d[i];DEDO[i].forEach((a,j)=>{if(j>2)return;Q1.setFromAxisAngle(ej,k*a);if(j==1&&DEDO[i][3])Q1.multiply(Q2.setFromAxisAngle(V(R.FO.x*s,R.FO.y,R.FO.z).normalize(),s*k*DEDO[i][3]));pon('f'+i+j+l,Q1)})}
  // pulgar: al cerrar cruza por delante de los dedos; al abrir se separa. Las dos formas se funden al pasar por cero
  const k=d[4],c=(k+Math.sqrt(k*k+.0016))/2,a=k-c,g=PU[l],T3=[0,1,2].map(i=>QA[i].copy(QI).slerp(Q1.setFromUnitVectors(g.r[i],g.t[i]),Math.min(c,1)));
  const e1=o_.FD,ab=[Q1.setFromAxisAngle(e1,s*a*-.75).multiply(Q2.setFromAxisAngle(ej,a*.42)).clone(),Q1.setFromAxisAngle(e1,s*a*-.62).multiply(Q2.setFromAxisAngle(ej,a*.30)).clone(),Q1.setFromAxisAngle(e1,s*a*-.80).clone()];
  pon('th0'+l,Q3.copy(T3[0]).multiply(ab[0]));pon('th1'+l,Q3.copy(T3[0]).invert().multiply(T3[1]).multiply(ab[1]));pon('th2'+l,Q3.copy(T3[1]).invert().multiply(T3[2]).multiply(ab[2]))}
 function pierna(l,hq,hp,rod,pie){const s=l=='L'?1:-1,m=v=>V(v.x*s,v.y,v.z),c=m(CAD).sub(V(0,.80,-.01)).applyQuaternion(hq).add(V(0,.80,-.01)).add(hp),t=m(TOB);t.x+=s*pie;
  const l1=CAD.distanceTo(ROD),l2=ROD.distanceTo(TOB),d=t.clone().sub(c),mx=(l1+l2)*.9992,bl=.012;let L=d.length();if(L>mx-bl)L=mx-bl*Math.exp(-(L-mx+bl)/bl);d.normalize();   // la rodilla llega a estirarse sin chasquido
  const pv=V(s*rod,0,1).normalize();pv.addScaledVector(d,-pv.dot(d)).normalize();
  const ca=cl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),a=Math.acos(ca),k=c.clone().addScaledVector(d,Math.cos(a)*l1).addScaledVector(pv,Math.sin(a)*l1),tt=c.clone().addScaledVector(d,L);
  const q1=giro(m(ROD).sub(m(CAD)),V(0,0,1),k.clone().sub(c),pv),q2=giro(m(TOB).sub(m(ROD)),V(0,0,1),tt.sub(k),pv);
  pon('leg'+l,hq.clone().invert().multiply(q1));pon('shin'+l,q1.clone().invert().multiply(q2));pon('foot'+l,q2.clone().invert().multiply(eul(0,s*rod*.45,0)))}
 let ant=0,vivo=true,vis=true,raf=0;

 /* pequeñas acciones de quien está por entrar a la serie. x va de 0 a 1; S recoge lo que se suma a la postura */
 const VIDA={
  cuello:{d:3.4,f(x,s,S){const b=lomo(x,.22,.25),a=x*6.283;S.h[2]+=s*.27*Math.sin(a)*b;S.h[0]+=.075*(1-Math.cos(a))*b;S.h[1]+=s*.08*Math.sin(a)*b;S.hom[0]+=.03*b;S.hom[1]+=.03*b;suma(S.f,{lid:.5,abajo:.2,cejaExt:.12},b)}},
  punos:{d:3.0,f(x,s,S){const b=lomo(x,.28,.30),a=lomo(cl((x-.30)/.42,0,1),.3,.35);S.br[s>0?'L':'R']=['mira',b];S.mir[0]+=s*.40*b;S.mir[1]+=.34*b;S.c[1]+=s*.05*b;S.ten=Math.max(S.ten,.95*a);suma(S.f,{cejaBaja:.35,aletas:.6*a,aprieta:.35*a,entorna:.12},b)}},
  hombros:{d:2.8,f(x,s,S){const u=lomo(cl(x/.62,0,1),.45,.4),e=lomo(cl((x-.45)/.55,0,1),.3,.5);S.hom[0]+=.17*u;S.hom[1]+=.17*lomo(cl((x-.04)/.62,0,1),.45,.4);S.c[0]-=.07*u;S.h[0]-=.05*u;suma(S.f,{aletas:.5,aprieta:.2},u);suma(S.f,{o:.30,separa:.35,lid:.18},e)}},
  lado:{d:3.4,f(x,s,S){const b=lomo(x,.2,.24);S.mir[0]+=s*.72*b;S.mir[1]-=.03*b;S.c[1]+=s*.07*b;suma(S.f,{[s>0?'cejaExtL':'cejaExtR']:.35,entorna:.14},b);suma(S.f,{sonrisaL:.28},lomo(cl((x-.45)/.55,0,1),.3,.5))}},
  quehay:{d:1.7,f(x,s,S){const b=lomo(cl(x/.62,0,1),.42,.5),r=lomo(x,.25,.4);S.h[0]-=.17*b;S.c[0]-=.02*b;suma(S.f,{cejaExtL:.75,cejaExtR:.55,cejaInt:.25},b);suma(S.f,{sonrisaL:.40,sonrisaR:.08},r)}},
  suspiro:{d:3.8,f(x,s,S){const i=lomo(cl(x/.46,0,1),.75,.24),e=lomo(cl((x-.38)/.62,0,1),.25,.6);S.hom[0]+=.075*i;S.hom[1]+=.075*i;S.c[0]-=.05*i;S.c[0]+=.025*e;S.h[0]-=.03*i;S.h[0]+=.03*e;S.re=i-.6*e;suma(S.f,{aletas:.6,cejaExt:.12},i);suma(S.f,{o:.34,separa:.4,lid:.30},e)}},
  nadamal:{d:2.8,f(x,s,S){const b=lomo(x,.2,.3);S.h[0]+=.055*Math.sin(x*12.566)*b;S.h[2]+=.05*b;suma(S.f,{abajo:.75,cejaExt:.40,cejaIntL:.25},b)}},
  guino:{d:1.7,f(x,s,S){const b=lomo(x,.24,.36),g=lomo(cl((x-.26)/.30,0,1),.34,.42);S.h[2]-=.09*b;S.h[1]+=.05*b;S.gu=g;suma(S.f,{sonrisaL:.62,sonrisaR:.12,entornaR:.10},b);suma(S.f,{entornaL:.5,cejaBajaL:.25},g)}},
  suelta:{d:2.6,f(x,s,S){const b=lomo(x,.25,.3);S.br.L=S.br.R=['caido',.75*b];S.hom[0]+=.05*Math.sin(x*18.85)*b;S.hom[1]-=.05*Math.sin(x*18.85)*b;S.c[2]+=.045*Math.sin(x*18.85)*b;suma(S.f,{separa:.25,lid:.12},b)}}};
 const MENU=['quehay','cuello','lado','punos','suspiro','guino','hombros','nadamal','suelta'],MENU2=['lado','quehay','guino','nadamal'];
 const azar=(a,b)=>a+Math.random()*(b-a);
 function vida(dt,S,todo){if(E.quieto)return;E.maT=(E.maT==null?2.2:E.maT)-dt;
  if(E.maT<0&&!E.ma){const L=todo?MENU:MENU2;let n=E.maN;while(n==E.maN)n=L[Math.random()*L.length|0];E.maN=n;E.ma={n,t:0,s:Math.random()<.5?-1:1,k:1}}
  const m=E.ma;if(!m)return;m.t+=dt;m.k=m.fin?Math.max(0,m.k-dt*2.5):1;const x=m.t/VIDA[m.n].d;if(x>=1||m.k<=0){E.ma=null;E.maT=todo?azar(1.6,4.2):azar(3.5,7);return}
  if(m.n=='punos'&&!m.g&&x>.42){m.g=1;E.golpe=.571}
  if(m.k==1)VIDA[m.n].f(x,m.s,S);else{const Z=hoja();VIDA[m.n].f(x,m.s,Z);const k=sm(m.k);for(const q of['h','c','hom','mir'])Z[q].forEach((v,i)=>S[q][i]+=v*k);suma(S.f,Z.f,k);S.ten=Math.max(S.ten,Z.ten*k);for(const l in Z.br)S.br[l]=[Z.br[l][0],Z.br[l][1]*k]}}
 const hoja=()=>({h:[0,0,0],c:[0,0,0],hom:[0,0],mir:[0,0],f:{},br:{},ten:0,re:null,gu:0});

 /* manos al hablar: cada frase usa un gesto distinto y vuelve a reposo; el golpe de voz lo marca */
 const GES=[{L:'abre2'},{R:'abre2'},{L:'abre2',R:'abre2'},{L:'cuenta'},{},{L:'corta'},{R:'corta'},{L:'muestra'},{L:'abre',R:'abre2'},{R:'cuenta'}];
 const DURA={hola:3.1,senala:2.7,explica:2.7,bien:3.0,muestra:3.0,piensa:3.0,orgullo:3.6,dorsales:3.4,abdominal:3.4,titan:3.2,verguenza:3.2,habla:0};

 function paso(dt){
  E.t+=dt;E.tp+=dt;const t=E.t,q=E.quieto?.25:1,po=PJ.porte,S=hoja(),habla=E.habla>0;
  let P=POSES[E.pose]||POSES.espera;
  /* tras presentar el paso, suelta la pose: habla con las manos y al callar queda en espera */
  if(!E.ej&&E.pose!='espera'&&E.tp>DURA[E.pose]&&(habla||E.pose=='hola'||E.pose=='habla'))E.suelto=true;
  if(E.suelto&&!E.ej)P=POSES.espera;
  const arma=PJ.hacha&&E.arma,rep={L:po?po.brazo:'caido',R:arma?'guardia':po?po.brazoD||po.brazo:'caido'},c=S.c,h=S.h;
  let nL=P.L=='caido'?rep.L:P.L,nR=P.R=='caido'?rep.R:P.R,bL=B[E.brazo.L||nL],bR=B[E.brazo.R||nR],dor=P.dorsal||0,br=1,rod=.24,pie=.02,mun=0,hy=-.009,hz=0,cara=P.cara,kk=0,esf=0,esR=0;
  S.ten=P.tension||0;for(let i=0;i<3;i++){c[i]+=P.c[i];h[i]+=P.h[i]}
  if(E.cara)cara=E.cara;else if(PJ.gestos)cara=E.suelto&&E.tp<DURA[E.pose]+1.2?PJ.gestos[POSES[E.pose].cara]||POSES[E.pose].cara:PJ.gestos[P.cara]||P.cara;else if(PJ.cara&&(cara=='chulo'||cara=='serio'))cara=PJ.cara;
  if(E.ej){
   const e=EJ[E.ej],[a,b,d,f]=e.tempo,tot=a+b+d+f;E.ra=Math.min(1,E.ra+dt/1.4);if(E.ra>=.78)E.ejT+=dt*(E.vel||1)*sm((E.ra-.78)/.22);let x=E.ejT%tot,fase=null;const sube=E.ej!='sentadilla'&&E.ej!='rumano';
   // sube: concéntrica primero; baja (sentadilla, rumano): excéntrica primero
   const F=sube?[[d,0,1,'sube'],[b,1,1,'aprieta'],[a,1,0,'baja'],[f,0,0,'pausa']]:[[a,0,1,'baja'],[b,1,1,'aguanta'],[d,1,0,'sube'],[f,0,0,'pausa']];
   for(const[z,p0,p1,n]of F){if(x<z){kk=mez(p0,p1,min5(x/z));fase=n;esR=x/z;break}x-=z}
   const r=e.f(kk),rp=Math.floor(E.ejT/tot);bL=bR=r.b;for(let i=0;i<3;i++){c[i]=r.c[i]+S.c[i]-P.c[i];h[i]=r.h[i]}hy=r.y||0;hz=r.z||0;rod=r.rod||.24;pie=r.pie||.02;mun=r.mundo||0;dor=0;
   /* el esfuerzo crece con las repeticiones: aprieta al subir, sopla arriba, toma aire al bajar */
   const can=Math.min(1,.72+.09*rp);S.ten=.35+.65*(sube?kk:fase=='sube'?.9:kk*.6);cara='concentrado';
   if(fase=='sube'){esf=lomo(esR,.35,.3);suma(S.f,CARAS.esfuerzo,esf*can);h[2]+=.035*esf*Math.sin(rp*2.4);h[0]-=.03*esf}else if(fase=='aprieta'||fase=='pausa')suma(S.f,CARAS.sopla,lomo(esR,.3,.4)*.8);else if(fase=='baja')suma(S.f,{aletas:.55,separa:.22,cejaInt:.12},lomo(esR,.3,.3));else suma(S.f,CARAS.esfuerzo,.4);
   if(fase!==E.fase||rp!==E.rep){E.fase=fase;E.rep=rp;if(o.alFase)o.alFase(fase,rp,E.ej)}E.fat=Math.min(1,(E.fat||0)+dt*.05)
  }else{
   E.fat=Math.max(0,(E.fat||0)-dt*.09);
   if(po){S.ten=Math.max(S.ten,po.ten);dor=Math.max(dor,po.dor);c[0]+=po.c;h[0]+=po.h;h[2]+=po.r||0}
   if(P.L2&&!E.brazo.L){ // saludo: tres vaivenes que crecen y se apagan
    const x=cl((E.tp-.30)/2.7,0,1),e=lomo(x,.10,.16);bL=mezB(bL,B[P.L2],.5-.95*Math.cos(x*Math.PI*6)*e);S.h[2]-=.045*Math.sin(x*Math.PI*6-.6)*e;S.c[2]+=.030*Math.sin(x*Math.PI*6)*e;S.hom[0]+=.05*e;br=1.45}
   if(E.pose=='orgullo'&&!E.suelto){const g=Math.sin(Math.max(0,E.tp-1.1)*1.25);S.mir[0]+=.62*Math.tanh(g*2.4)*sm(cl((E.tp-1.0)/.8,0,1));S.mir[1]-=.05;S.ten*=.86+.14*Math.sin(t*2.1);c[2]+=.03*Math.sin(E.tp*1.25-.4)}
   if((E.pose=='titan'||E.pose=='dorsales')&&!E.suelto){const a=.5+.5*Math.sin(E.tp*2.3-1.2);S.ten*=.80+.20*a;c[0]+=.018*a;if(E.pose=='titan'&&E.tp>2.4&&PJ.gestos)cara='desafio'}
   if(habla&&(E.suelto||E.pose=='espera')){
    E.geT=(E.geT==null?.2:E.geT)-dt;if(E.geT<0&&(E.pal||E.geT<-.6)){let n=E.ge;while(n==E.ge)n=Math.random()*GES.length|0;E.ge=n;E.geT=azar(1.25,2.3);E.geK=azar(.72,1)}
    const g=GES[E.ge]||{};if(g.L)bL=mezB(bL,B[g.L],E.geK);if(g.R&&!arma)bR=mezB(bR,B[g.R],E.geK);c[1]+=(g.L?.05:0)-(g.R?.05:0);cara=PJ.gestos&&!E.cara?'hablaSerio':cara
   }else E.geT=null;
   vida(dt,S,P===POSES.espera&&!habla);if(E.ma&&(habla||(P!==POSES.espera&&(E.ma.n=='punos'||E.ma.n=='suelta'))))E.ma.fin=1;
   if(S.br.L)bL=mezB(bL,B[S.br.L[0]],S.br.L[1]);if(S.br.R&&!arma)bR=mezB(bR,B[S.br.R[0]],S.br.R[1])}
  E.pal=false;
  const rs=G.rs=f1('rs',E.ej?sm(E.ra):0,9,dt),wr=Math.min(rs,E.ej?sm(E.ra):0),w=(a,b)=>mez(a,b,wr);          // en un ejercicio el cuerpo sigue la repetición de cerca
  /* respiración: la fase se acumula, así puede acelerarse sin saltos después de esforzarse */
  E.rf=((E.rf||0)+dt*(.225+.17*E.fat)*(po?po.pulso:1))%1;const rf=E.rf,ai=(po?po.aire:1)*(1+.5*E.fat);let re=rf<.40?-Math.cos(rf/.40*Math.PI):Math.cos((rf-.40)/.60*Math.PI);if(S.re!=null)re=mez(re,S.re,.7);if(E.ej)re=1-2*kk;re=f1('re',re,9,dt);
  /* peso de una pierna a otra: la cadera sube del lado que carga y los hombros compensan */
  E.pesoT=(E.pesoT==null?1.2:E.pesoT)-dt;if(E.pesoT<0){E.pesoT=azar(3.4,7);E.pesoO=(E.pesoO>0?-1:1)*azar(.55,1)}
  const pe=f1('pe',(E.ej?0:(E.pesoO||0)*q)+(E.ej?0:.14*q*ru(1,t*.55)),2.6,dt);
  /* golpe de voz */
  const ac=2.1*f1('ac',E.acento||0,16,dt);E.acento=(E.acento||0)*Math.exp(-dt*6.5);E.ladoN=f1('lado',habla?E.ladoT||0:0,4.2,dt);
  const vi=E.ej?0:q,im=E.tp<.62&&!E.ej?Math.sin(E.tp/.62*Math.PI)**2:0;                                     // impulso: se agacha un poco antes de cambiar de pose
  const cT=[c[0]-re*.026*ai+ac*.045+im*.060+.024*vi*ru(2,t*.6),c[1]+vi*(.060*ru(3,t*.43))+pe*.06+E.ladoN*.07,c[2]+.034*vi*ru(4,t*.5)+E.ladoN*.045];
  /* mirada: primero van los ojos, después la cabeza y al final el tronco. Si lo giran, busca a quien lo mira */
  const gy=gr.rotation.y,rel=Math.atan2(Math.sin(-gy),Math.cos(-gy)),sig=E.ej?.25:1-sm(cl((Math.abs(rel)-1.0)/.9,0,1));
  E.miT=(E.miT==null?1.5:E.miT)-dt;if(E.miT<0){E.miT=azar(.7,2.4);const am=Math.random()<.25?1:.28;E.mi=[azar(-.11,.11)*am,azar(-.05,.05)*am];if(am==1&&E.parp>.5&&E.parp<9&&Math.random()<.45)E.parp=.03}
  const mi=E.mi||[0,0],mY=E.mx*.62+S.mir[0]+tope(rel*sig,.85),mP=E.my*.30+S.mir[1],oj_=FL.ir([mY+mi[0]*q,mP+mi[1]*q,0],24,dt);
  const hT=[h[0]+mP*.55-re*.012*ai+ac*.13-c[0]*.35*(E.ej?0:1)+.046*vi*ru(5,t*.62)+(habla?.03*Math.sin(t*2.3):0),h[1]+mY*.62-cT[1]*.6+.09*vi*ru(6,t*.40)+E.ladoN*.17,h[2]+.062*vi*ru(7,t*.47)-pe*.045+E.ladoN*.13-mY*.08];
  const cad=FC[0].ir(cT,w(10,18),dt),pec=FC[1].ir(cT,w(8.8,18),dt),tor=FC[2].ir(cT,w(8,18),dt),hh=FH.ir(hT,w(7.6,14),dt),hp=FP.ir([pe*.074,hy-Math.abs(pe)*.014+re*.004-im*.030,hz],w(8.5,18),dt),rt=G.rs;
  hip.set(hp[0],hp[1],hp[2]);
  const qh=eul(cad[0]*mez(.25,.62,rt),cad[1]*.35+pe*.07,cad[2]*.35+pe*.085),qs=eul(pec[0]*mez(.35,.20,rt),pec[1]*.3-pe*.03,pec[2]*.35-pe*.070),qt=eul(tor[0]*mez(.40,.18,rt),tor[1]*.35-pe*.05,tor[2]*.35-pe*.065);
  pon('hips',qh);pon('spine',qs);pon('chest',qt);H.hips.position.copy(cad0).add(hip);
  const qk=eul(hh[0]*.4,hh[1]*.42,hh[2]*.4),qc=eul(hh[0]*.6,hh[1]*.58,hh[2]*.6);pon('neck',qk);pon('head',qc);
  /* brazos: hombro, codo y muñeca salen escalonados */
  const viv=(b,k)=>{if(E.ej)return b;b=[b[0].slice(),b[1].slice(),b[2].slice(),b[3]];b[0][1]+=.022*re*ai+.030*q*ru(k,t*.55);b[0][2]+=.050*q*ru(k+1,t*.48);b[1][0]+=.080*q*ru(k+2,t*.61);b[1][1]+=.070*q*ru(k+3,t*.52)+.02*re+ac*.34;b[1][2]+=.060*q*ru(k+4,t*.44);b[2][1]+=.10*q*ru(k+5,t*.50);return b};
  bL=viv(bL,10);bR=viv(bR,20);llevar('L',bL,[w(9.2*br,17.5),w(8.2*br,17),w(7.6*br,16)],dt);llevar('R',bR,[w(8.8,17.5),w(7.9,17),w(7.3,16)],dt);
  const mu=f1('mun',mun,8,dt),ap=qh.clone().multiply(qs).multiply(qt),am=mu>.0005?ap.clone().slerp(QI,mu):ap;
  const hm=re*.034*ai,flL=brazo('L',am,ap,hm+f1('hoL',S.hom[0],11,dt),dt),flR=brazo('R',am,ap,hm+f1('hoR',S.hom[1],11,dt),dt);
  ['L','R'].forEach((l,j)=>{const ob=ax&&arma&&!E.ej&&l=='R'&&P.R!='nuca'?MANO.agarre:MANO[(j?bR:bL)[3]],su=ob===MANO.puno||ob===MANO.agarre?.12:1,D=LADO[l].md;mano(l,D.ir(ob.map((x,i)=>x+su*.055*ru(30+i+j*7,t*.7)+(su==1?.10*ac:0)),w(11,16),dt))});
  const rd_=f1('rod',rod,w(7,18),dt),pi_=f1('pie',pie,7,dt);pierna('L',qh,hip,rd_+.16*Math.max(0,-pe),pi_);pierna('R',qh,hip,rd_+.16*Math.max(0,pe),pi_);
  const ten=E.ten=f1('ten',S.ten,8,dt);un.uTension.value=ten;
  {const b=uBN.value=cl(f1('bn',E.bn,4.2,dt),0,1);kl.intensity=1.25+.02*b;kl.position.x=-2.7-.75*b;l2.intensity=.78+.75*b;l3.intensity=.60+.55*b;hm_.intensity=.20-.07*b}
  /* ---------- cara ---------- */
  suma(S.f,CARAS[cara]||CARAS.chulo,1);const f=S.f,vf=q*(E.ej?.5:1);
  // nunca quieta ni simétrica: cada ceja, párpado y comisura respira por su cuenta
  const mas=(k,v)=>{f[k]=(f[k]||0)+v};mas('cejaExtL',.09*vf*ru(41,t*.50)+.03);mas('cejaExtR',.07*vf*ru(42,t*.43));mas('cejaIntL',.08*vf*ru(43,t*.37));mas('cejaIntR',.08*vf*ru(44,t*.41));mas('cejaBajaL',.06*vf*ru(45,t*.33));mas('cejaBajaR',.06*vf*ru(46,t*.36));mas('entornaL',.07*vf*ru(47,t*.45));mas('entornaR',.07*vf*ru(48,t*.39));mas('sonrisaL',.08*vf*ru(49,t*.31));mas('sonrisaR',.06*vf*ru(50,t*.28));mas('abajo',.10*vf*Math.max(0,ru(51,t*.34)));mas('aprieta',.10*vf*Math.max(0,ru(52,t*.30)));mas('aletas',.16*vf*Math.max(0,re)*ai);
  if(habla){
   E.habla-=dt;const tx_=E.txt||'',n=tx_.length,ps=n?(1-Math.max(0,E.habla)/E.durH)*n:0,i=Math.floor(ps),c0=tx_[i]||' ';
   /* labios: cada letra pide una forma y se funde con sus vecinas, como al hablar de verdad */
   const L=G.la||(G.la=[0,0,0,0,0]);L.fill(0);let sw=0;for(let j=i-2;j<=i+3;j++){const d=(ps-j-.5)/1.75;if(Math.abs(d)>=1)continue;const g=(1-d*d)**2,v=letra(tx_[j]||' ');sw+=g;for(let z=0;z<5;z++)L[z]+=v[z]*g}
   const vo=.80+.24*ru(60,ps*.33),fin=sm(cl(E.habla/.22,0,1));mas('boca',L[0]/sw*vo*fin);mas('o',L[1]/sw*fin*.8);mas('estira',L[2]/sw*fin);mas('aprieta',L[3]/sw*fin);mas('separa',L[4]/sw*fin);f.sonrisaL*=.62;f.sonrisaR*=.62;f.abajo=(f.abajo||0)*.4;
   if(i!==E.iH){E.iH=i;if(c0==' '||i==0){E.pal=true;const lar=tx_.slice(i+1).search(/[\s.,;:!?]|$/);if(lar>4&&E.acento<.22){E.acento=azar(.5,1);if(Math.random()<.5)E.ladoT=azar(-1,1);if(Math.random()<.45){E.ce=azar(.35,.8);E.ceL=Math.random()}}}
    if(/[¿?]/.test(c0)){E.ce=.9;E.ceL=.5}else if(/[.!]/.test(c0)){E.acento=.8;if(E.parp>.25&&E.parp<9)E.parp=.02}else if(c0==',')E.ladoT=azar(-1,1)}
   if(E.habla<=0){E.habla=0;if(E.finH){const g=E.finH;E.finH=null;g()}}}
  E.ce=(E.ce||0)*Math.exp(-dt*2.2);{const a=E.ceL==null?.5:E.ceL;mas('cejaExtL',E.ce*(.45+.55*a));mas('cejaExtR',E.ce*(1-.6*a));mas('cejaIntL',E.ce*.35);mas('cejaIntR',E.ce*.35)}
  // parpadeo: cierra rápido, abre más despacio y la ceja lo acompaña un poco
  E.parp-=dt;if(E.parp<-.36)E.parp=Math.random()<.14?.10:azar(2.0,5.2);const pz=z=>z<=0?0:z<.09?sm(z/.09):z<.12?1:1-sm(cl((z-.12)/.21,0,1)),pL=Math.max(pz(-E.parp),S.gu),pR=pz(-E.parp-.008);mas('cejaBajaL',.10*pL);mas('cejaBajaR',.10*pR);
  // los ojos compensan lo que gira la cabeza: la mirada queda clavada aunque asienta o hable
  const qg=ap.clone().multiply(qk).multiply(qc).invert(),dv=V(Math.sin(oj_[0])*Math.cos(oj_[1]),-Math.sin(oj_[1]),Math.cos(oj_[0])*Math.cos(oj_[1])).applyQuaternion(qg),ex=tope(Math.atan2(dv.x,Math.max(dv.z,.05)),.36),ey=tope(Math.atan2(-dv.y,Math.max(dv.z,.05)),.20);pon('eyeL',eul(ey,ex,0));pon('eyeR',eul(ey,ex,0));
  const M=E.m,VEL={boca:30,o:30,estira:26,aprieta:30,separa:26,entornaL:15,entornaR:14,abreL:15,abreR:15,cejaExtL:12.5,cejaExtR:11.5,cejaIntL:12,cejaIntR:11,cejaBajaL:12,cejaBajaR:11.4,sonrisaL:9,sonrisaR:8.3};
  mas('abreL',Math.max(0,-ey)*1.6+.25*E.ce);mas('abreR',Math.max(0,-ey)*1.6+.25*E.ce);mas('lid',Math.max(0,ey)*1.5);
  MUS.forEach(k=>{M[k]=cl(f1('m_'+k,cl(f[k]||0,0,1.15),VEL[k]||(k=='lid'?10:9.5),dt),0,1.2)});M.parpL=M.lid+(1-M.lid)*pL;M.parpR=M.lid+(1-M.lid)*pR;
  const bp=cl(ten*1.1,0,1);M.bicepsL=sm(cl(flL*1.25-.25,0,1))*(.35+.65*bp);M.bicepsR=sm(cl(flR*1.25-.25,0,1))*(.35+.65*bp);M.respira=(.5+.5*re)*.78*ai+ten*.35;M.dorsal=f1('dor',dor,8,dt);
  E.golpe=Math.max(0,E.golpe-dt);const gp=E.golpe>0?Math.sin(E.golpe*11):0;M.pecL=f1('pL',gp>0?gp*gp*1.15:0,30,dt);M.pecR=f1('pR',gp<0?gp*gp*1.15:0,30,dt);
  for(const k in VIEJO)M[k]=VIEJO[k](M);CPU.forEach(z=>z(M));MM.forEach(m=>{const d=m.morphTargetDictionary;for(const k in d)m.morphTargetInfluences[d[k]]=M[k]||0});
  un.uCierra.value=1-sm(cl((M.boca*1.6+M.o+M.separa*.5+M.dientes)/.22,0,1));{const v=M.boca+M.o*.6+M.separa*.4+M.dientes>.07;DI.forEach(m=>m.visible=v)}/* con la boca cerrada no asoman */
  gr.rotation.y=f1('yawE',E.yawE,6.5,dt)+f1('yaw',E.yaw,E.arr?26:11,dt);
  gr.updateMatrixWorld(true);
  // pelo: la punta persigue a la cabeza y llega un poco tarde
  {const p=H.head.localToWorld(V(0,.6,0)),a=[p.x,p.y,p.z];if(!G.pe)G.pe=Suave(3,a);const b=G.pe.ir(a,17,dt),d=V(b[0]-p.x,b[1]-p.y,b[2]-p.z),l=d.length(),mx=PJ.vaiven||.13;if(l>1e-6)d.multiplyScalar(tope(l*.55,mx)/l);uh.uViento.value.copy(d);uh.uT.value=t}
  // hacha en la mano derecha; se guarda al entrenar o si la mano queda junto a la cabeza
  if(ax){const v=f1('aw',E.arma&&!E.ej&&P.R!='nuca'?1:0,9,dt);ax.visible=v>.02;if(ax.visible){ax.scale.setScalar(v*1.12);const a=H.f10R.getWorldPosition(V()),b=H.f12R.getWorldPosition(V()),x=H.f00R.getWorldPosition(V()),y=H.f30R.getWorldPosition(V()),w=H.handR.getWorldPosition(V());ax.position.copy(a).lerp(b,.5);const Y=x.sub(y).normalize(),X=a.sub(w);X.addScaledVector(Y,-X.dot(Y)).normalize();ax.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,X.clone().cross(Y)))}}
  // pesas
  const pw=f1('pw',E.ej&&EJ[E.ej].peso?1:0,9,dt);pes.forEach((p,i)=>{const l=i?'R':'L';p.visible=pw>.02;if(!p.visible)return;p.scale.setScalar(pw*.92);const a=H['f1'+0+l].getWorldPosition(V()),b=H['f1'+2+l].getWorldPosition(V()),x=H['f0'+0+l].getWorldPosition(V()),y=H['f3'+0+l].getWorldPosition(V());p.position.copy(a).lerp(b,.50);const d=x.sub(y).normalize();p.quaternion.setFromUnitVectors(V(0,1,0),d)});
 }
 // cámara: también arranca y frena suave
 const Pl={cuerpo:[0,1.40,7.3],medio:[.10,1.70,5.7],cara:[0,2.02,3.1],alto:[0,1.50,8.9]};for(const q in Pl)Pl[q][1]+=PJ.altura;let plano=o.plano||'cuerpo';const CA=Suave(3,Pl[plano]);
 function camara(dt,ya){const p=Pl[plano],as=cam.aspect,an=plano=='cara'?.62:plano=='medio'?.80:.86,zo=(E.ej&&EJ[E.ej].zoom)||(!E.ej&&E.pose=='senala'&&!E.suelto&&as<1.1?1.28:1);if(ya){for(let i=0;i<3;i++)CA.x[i]=CA.a[i]=p[i]}const c=CA.ir(p,6.2,dt),f=Math.max(1,f1('an',an,6.2,dt)/as)*E.zoom*f1('zo',zo,5.5,dt);cam.position.set(c[0],c[1]+.12,c[2]*f);cam.lookAt(c[0],c[1],0)}
 const mide=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};const ro=new ResizeObserver(mide);ro.observe(el);mide();
 const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(el);
 /* ritmo: el tiempo se suaviza para que un fotograma tardío no dé un salto, y si el equipo no llega se baja la resolución, no la fluidez */
 let dts=1/60,nf=-25,sf=0,niv=0,mAnt=0;const px0=rd.getPixelRatio(),NIV=[1,.80,.64,.5];
 const nivel=n=>{return;/* cambiar la resolución en marcha dejaba el lienzo en negro en Safari */niv=n;rd.setPixelRatio(Math.max(.7,px0*NIV[n]));if(o.sombra){const z=n>1?1024:2048;if(kl.shadow.mapSize.x!=z){kl.shadow.mapSize.set(z,z);if(kl.shadow.map){kl.shadow.map.dispose();kl.shadow.map=null}}}mide()};
 function bucle(a){if(!vivo)return;raf=requestAnimationFrame(bucle);const cr=(a-ant)/1000;ant=a;if(!vis||document.hidden||cr>.6){nf=-10;sf=0;return}
  dts+=(cl(cr,.004,.10)-dts)*.18;paso(dts);camara(dts);rd.render(sc,cam);
  if(++nf>0)sf+=cr;if(nf>=45){const m=sf/nf;nf=-10;sf=0;if(mAnt&&m>mAnt*.93&&niv){nivel(niv-1);mAnt=-1}else if(mAnt>=0&&m>.0205&&niv<3){mAnt=m;nivel(niv+1)}else if(mAnt>0)mAnt=0}}
 // gestos: arrastrar gira, tocar hace que rebote el pecho
 let ar=null;const dn=e=>{ar={x:e.clientX,y:E.yaw,m:0};E.arr=1},mv=e=>{const b=el.getBoundingClientRect();E.mx=cl(((e.clientX-b.left)/b.width*2-1)*1.1,-1,1);E.my=cl(((e.clientY-b.top)/b.height-.32)*1.6,-1,1);if(ar){const d=e.clientX-ar.x;ar.m=Math.max(ar.m,Math.abs(d));E.yaw=ar.y+d*.011}},up=()=>{if(ar&&ar.m<6){api.pecho();if(o.alTocar)o.alTocar()}ar=null;E.arr=0};
 if(o.control){el.addEventListener('pointerdown',dn);W.addEventListener('pointermove',mv);W.addEventListener('pointerup',up);W.addEventListener('pointercancel',up)}
 const api={
  pose(n){if(!POSES[n])return api;E.ej=null;E.ra=0;E.pose=n;E.tp=0;E.suelto=false;E.cara=null;E.yawE=0;E.ma=null;return api},
  cara(n){E.cara=n||null;return api},
  /* habla durante el tiempo que se tarda en leer el texto; devuelve una promesa */
  decir(txt,op){op=op||{};if(E.finH){const f=E.finH;E.finH=null;f()}E.pal=true;E.txt=String(txt);E.iH=-1;E.durH=E.habla=op.seg||cl(E.txt.length*.062,.9,14);if(o.alDecir)o.alDecir(txt);return new Promise(r=>{E.finH=r})},
  /* con voz real: avisa por qué letra va el lector y los labios se ajustan */
  silaba(i){const n=(E.txt||'').length;if(n&&E.habla>0)E.habla=Math.max(.05,E.durH*(1-i/n));return api},
  callar(){E.habla=0;const f=E.finH;E.finH=null;if(f)f();return api},
  ejercicio(n,op){if(!EJ[n]){E.ej=null;return api}if(E.ej!==n)E.ra=0;E.ej=n;E.ejT=0;E.ma=null;E.fase=null;E.vel=(op&&op.velocidad)||1;E.cara=null;E.yaw=0;E.yawE=EJ[n].vista;return api},
  mirar(x,y){E.mx=cl(x,-1,1);E.my=cl(y,-1,1);return api},girar(a){E.yaw=a;return api},arma(v){E.arma=v;return api},nombre:PJ.nombre,pecho(){E.golpe=1.142;return api},vida(n,s){E.ma=VIDA[n]?{n,t:0,s:s||1,k:1}:null;return api},vidas:Object.keys(VIDA),
  /* 'bn' o 'color': pasa de uno a otro sin corte */
  tono(n){if(n)E.bn=n=='bn'?1:0;return E.bn?'bn':'color'},
  plano(n){if(Pl[n])plano=n;return api},poses:Object.keys(POSES),caras:Object.keys(CARAS),ejercicios:EJ,estado:E,
  /* para pruebas y capturas: avanza el tiempo sin esperar */
  avanzar(s){for(let i=0;i<s*60;i++){paso(1/60);camara(1/60)}rd.render(sc,cam);return api},pausar(){cancelAnimationFrame(raf);return api},
  lienzo:rd.domElement,info:()=>rd.info.render,
  destruir(){vivo=false;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();if(o.control){el.removeEventListener('pointerdown',dn);W.removeEventListener('pointermove',mv);W.removeEventListener('pointerup',up);W.removeEventListener('pointercancel',up)}sc.traverse(m=>{if(m.geometry)m.geometry.dispose()});[pc,pn,ps,rc,rn,hn,oj,rm,cc0,cn0,cs0].forEach(x=>x&&x.dispose());if(sc.environment)sc.environment.dispose();rd.dispose();/* devuelve ya la memoria gráfica, sin esperar al recolector */try{rd.forceContextLoss()}catch(e){}rd.domElement.remove()}};
 paso(1/60);camara(.02,1);
 /* todo se compila antes de enseñarlo: ni las pesas ni la boca provocan un parón la primera vez */
 {const v=[...pes,...DI,...(ax?[ax]:[])],w=v.map(m=>m.visible);v.forEach(m=>m.visible=true);rd.render(sc,cam);v.forEach((m,i)=>m.visible=w[i])}ant=performance.now();raf=requestAnimationFrame(bucle);return api}
/* pulgar cerrado: [hacia los dedos, hacia la palma, hacia fuera] por falange */
const PULGAR=[[.85,.42,.32],[.55,.55,-.63],[.05,.02,-1]];
// cuánto cierra cada falange (y cuánto se arrima al dedo vecino) para que el puño quede macizo
const DEDO=[[1.50,1.80,.70,.50],[1.38,1.62,1.02,0],[1.38,1.62,1.02,0],[1.38,1.62,1.02,0]];
W.KILO3D={crear,PULGAR,DEDO,POSES,CARAS,EJ,MANO,PERSONAJES};
})(window);
