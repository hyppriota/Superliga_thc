/* ===== GENERADOR DE FIXTURE (formato "Premier League" + regla de la Serie A) =====
   Ida y vuelta, todos contra todos. Reglas que se exigen a cada equipo:
   - nunca más de 2 partidos seguidos de local o de visita;
   - en cualquier tramo de 5 partidos, 3 y 2 (nunca 4 o 5 en la misma condición);
   - no empezar ni terminar la temporada con dos seguidos en la misma condición;
   - la misma cantidad de partidos de local y de visita;
   - al menos 8 fechas entre la ida y la vuelta contra el mismo rival (Serie A).
   Con número impar de equipos, cada fecha descansa uno ("libre"); el descanso no corta
   ni suma a una racha.
   Cómo se arma:
   1. Primera vuelta con el método del reloj (circle method) y la localía canónica de
      de Werra: es la que tiene la menor cantidad posible de dobles.
   2. Segunda vuelta: las mismas fechas con la localía invertida, pero en otro orden
      (calendario asimétrico), elegido con búsqueda con retroceso para cumplir todas
      las reglas.
   3. Se sortea qué equipo ocupa cada número y se prueban muchos sorteos; entre los que
      cumplen todo se queda uno de los que tienen menos dobles. */
const FIX_RULES={maxRun:2,win:5,winMax:3,minGap:8};

function fixRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function fixShuffle(a,rnd){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* Primera vuelta por el método del reloj. Devuelve rondas de pares [local, visita] por índice. */
function fixCircle(N){
 const R=[];
 for(let r=0;r<N-1;r++){
  const ps=[];
  ps.push(r%2===0?[N-1,r]:[r,N-1]);
  for(let k=1;k<N/2;k++){const a=(r+k)%(N-1),b=(r-k+N-1)%(N-1);ps.push(k%2===1?[a,b]:[b,a])}
  R.push(ps);
 }
 return R;
}

/* Secuencia L/V de cada equipo (sin contar el "libre"). */
function fixSeqs(rounds,N,bye){
 const S=Array.from({length:N},()=>[]);
 rounds.forEach((ps,f)=>ps.forEach(([h,a])=>{if(h===bye||a===bye)return;S[h].push(['H',f]);S[a].push(['A',f])}));
 return S;
}
/* ¿La secuencia (parcial) de un equipo respeta las reglas de rachas? end=true: temporada completa. */
function fixSeqOk(seq,end){
 const v=seq.map(x=>x[0]),n=v.length;
 if(n>=2&&v[0]===v[1])return false;
 if(end&&n>=2&&v[n-1]===v[n-2])return false;
 let run=1;for(let i=1;i<n;i++){run=v[i]===v[i-1]?run+1:1;if(run>FIX_RULES.maxRun)return false}
 for(let i=0;i+FIX_RULES.win<=n;i++){const h=v.slice(i,i+FIX_RULES.win).filter(x=>x==='H').length;if(h>FIX_RULES.winMax||FIX_RULES.win-h>FIX_RULES.winMax)return false}
 return true;
}
const fixBreaks=seq=>seq.reduce((s,x,i)=>s+(i&&x[0]===seq[i-1][0]?1:0),0);

/* Intenta armar la temporada para un orden de equipos ya sorteado. */
function fixTry(N,bye,rnd,maxNodes=20000){
 const base=fixCircle(N);
 // primera vuelta: el orden canónico, o rotado / invertido si así cumple el arranque
 const firsts=[];
 for(let rot=0;rot<N-1;rot++)for(const rev of[false,true]){let o=base.map((_,i)=>(i+rot)%(N-1));if(rev)o.reverse();firsts.push(o)}
 for(const ord of fixShuffle(firsts,rnd)){
  const first=ord.map(i=>base[i]);
  const S1=fixSeqs(first,N,bye);
  if(!S1.every(s=>fixSeqOk(s,false)))continue;
  // segunda vuelta: búsqueda con retroceso sobre el orden de las fechas invertidas
  const inv=ord.map(i=>base[i].map(([h,a])=>[a,h]));
  const idaF={};first.forEach((ps,f)=>ps.forEach(([h,a])=>{idaF[Math.min(h,a)+'-'+Math.max(h,a)]=f}));
  const used=new Array(N-1).fill(false),seq=[],L=N-1;let nodes=0;
  const ok=(cand,f)=>{
   for(const[h,a]of cand){if(f-idaF[Math.min(h,a)+'-'+Math.max(h,a)]<FIX_RULES.minGap)return false}
   const rounds=[...first,...seq.map(j=>inv[j]),cand];
   const S=fixSeqs(rounds,N,bye),end=rounds.length===2*L;
   return S.every(s=>fixSeqOk(s,end));
  };
  const dfs=()=>{
   if(seq.length===L)return true;
   if(++nodes>maxNodes)return false;
   for(const j of fixShuffle([...Array(L).keys()],rnd)){
    if(used[j])continue;
    if(!ok(inv[j],L+seq.length))continue;
    used[j]=true;seq.push(j);
    if(dfs())return true;
    used[j]=false;seq.pop();
   }
   return false;
  };
  if(dfs())return[...first,...seq.map(j=>inv[j])];
 }
 return null;
}

/* Genera el fixture de una liga. teams: lista de ids. Devuelve {rounds:[[{home,away}]], libre:[id por fecha], breaks}. */
function generateFixture(teams,{seed=Date.now(),tries=300}={}){
 const odd=teams.length%2===1,list=odd?[...teams,null]:teams.slice(),N=list.length;
 const rnd=fixRng(seed);let best=null;
 for(let t=0;t<tries;t++){
  const draw=fixShuffle(list,rnd),bye=odd?draw.indexOf(null):-1;
  const R=fixTry(N,bye,rnd);if(!R)continue;
  // lo más parejo posible: primero que ningún equipo tenga muchos dobles, después el total
  const per=fixSeqs(R,N,bye).filter((_,i)=>i!==bye).map(fixBreaks),b=per.reduce((s,x)=>s+x,0),mx=Math.max(...per),sc=mx*1000+b;
  if(!best||sc<best.sc)best={R,draw,bye,b,sc};
 }
 if(!best)return null;
 const{R,draw,bye}=best;
 return{rounds:R.map(ps=>ps.filter(([h,a])=>h!==bye&&a!==bye).map(([h,a])=>({home:draw[h],away:draw[a]}))),
  libre:R.map(ps=>{const p=ps.find(([h,a])=>h===bye||a===bye);return p?draw[p[0]===bye?p[1]:p[0]]:null}),breaks:best.b};
}

/* Revisión independiente de un fixture (sirve también para uno cargado a mano). */
function checkFixture(teams,rounds){
 const out={errors:[],teams:{}},pair={};
 rounds.forEach((ms,f)=>{const seen=new Set();ms.forEach(m=>{
  [m.home,m.away].forEach(t=>{if(seen.has(t))out.errors.push(`Fecha ${f+1}: ${t} juega dos veces`);seen.add(t)});
  const k=[m.home,m.away].sort().join('|');(pair[k]=pair[k]||[]).push({f,home:m.home});
 })});
 teams.forEach((a,i)=>teams.slice(i+1).forEach(b=>{const k=[a,b].sort().join('|'),p=pair[k]||[];
  if(p.length!==2)out.errors.push(`${a} vs ${b}: ${p.length} partidos (deben ser 2)`);
  else{if(p[0].home===p[1].home)out.errors.push(`${a} vs ${b}: los dos partidos en la misma cancha`);
   if(Math.abs(p[1].f-p[0].f)<FIX_RULES.minGap)out.errors.push(`${a} vs ${b}: ida y vuelta separadas por ${Math.abs(p[1].f-p[0].f)} fechas`)}}));
 teams.forEach(t=>{
  const seq=[];rounds.forEach((ms,f)=>{const m=ms.find(m=>m.home===t||m.away===t);seq.push(m?(m.home===t?'L':'V'):'-')});
  const v=seq.filter(x=>x!=='-');let run=1,maxRun=1,br=0,win=0;
  for(let i=1;i<v.length;i++){if(v[i]===v[i-1]){run++;br++}else run=1;maxRun=Math.max(maxRun,run)}
  for(let i=0;i+5<=v.length;i++){const h=v.slice(i,i+5).filter(x=>x==='L').length;win=Math.max(win,h,5-h)}
  const r={seq:seq.join(''),L:v.filter(x=>x==='L').length,V:v.filter(x=>x==='V').length,maxRun,breaks:br,win5:win,
   start:v[0]===v[1]?'doble':'ok',end:v.at(-1)===v.at(-2)?'doble':'ok'};
  r.ok=r.L===r.V&&maxRun<=2&&win<=3&&r.start==='ok'&&r.end==='ok';
  out.teams[t]=r;
 });
 out.ok=!out.errors.length&&Object.values(out.teams).every(r=>r.ok);
 return out;
}
if(typeof module!=='undefined')module.exports={generateFixture,checkFixture,fixCircle};
