/* ---- Escenarios de la fecha: qué asegura cada equipo según gane, empate o pierda ----
   Solo se afirma lo que es matemáticamente seguro mirando la tabla y los partidos que le quedan
   a cada equipo (3 puntos por victoria). Un empate en puntos se toma como "todavía alcanzable",
   así que nunca se anuncia algo que dependa del desempate. */
function clinchState(dv,pts,rem){
 const ids=Object.keys(pts),n=ids.length,R=RELEG[dv]||0,res={},max=o=>pts[o]+3*rem[o];
 ids.forEach(id=>{const s=new Set(),o=ids.filter(x=>x!==id);
  const canReach=o.filter(x=>max(x)>=pts[id]).length,cantCatch=o.filter(x=>pts[x]>max(id)).length,below=o.filter(x=>max(x)<pts[id]).length;
  if(canReach===0)s.add('champ');
  if(dv==='sl2'&&canReach<=2)s.add('promo');
  if(R&&cantCatch>=n-R)s.add('releg');
  if(R&&below>=R)s.add('safe');
  res[id]=s});
 return res;
}
function tableNow(dv){
 const st=standings(dv),pts={},rem={},tot={};st.forEach(r=>{pts[r.id]=r.pts;rem[r.id]=0;tot[r.id]=0});
 db.matches.filter(m=>m.div===dv).forEach(m=>[m.home,m.away].forEach(id=>{if(id in tot){tot[id]++;if(m.status!=='fin')rem[id]++}}));
 const ok=st.length>=4&&new Set(Object.values(tot)).size===1;   // fixture completo
 return{ok,pts,rem};
}
const ESC_TXT={champ:'se consagra campeón',promo:'asegura el ascenso',safe:'se salva del descenso'};
const ESC_SC={champ:40,promo:34,releg:32,safe:26};
function scenarios(m){
 if(!m||m.cup||m.status==='fin'||!m.div)return[];
 const{ok,pts,rem}=tableNow(m.div);if(!ok||!(m.home in pts)||!(m.away in pts))return[];
 const now=clinchState(m.div,pts,rem);
 const sim=(hp,ap)=>{const p={...pts},r={...rem};p[m.home]+=hp;p[m.away]+=ap;r[m.home]--;r[m.away]--;return clinchState(m.div,p,r)};
 const W=sim(3,0),D=sim(1,1),L=sim(0,3),out=[];
 [[m.home,W,L],[m.away,L,W]].forEach(([x,win,loss])=>{
  let done=false;
  for(const k of ['champ','promo','safe']){
   if(done||now[x].has(k))continue;
   if(win[x].has(k)&&D[x].has(k)){out.push({tid:x,k,sc:ESC_SC[k]+2,txt:`<b>${tn(x)}</b> ${ESC_TXT[k]} si gana o empata`});done=true}
   else if(win[x].has(k)){out.push({tid:x,k,sc:ESC_SC[k],txt:`Si <b>${tn(x)}</b> gana, ${ESC_TXT[k]}`});done=true}
  }
  if(!now[x].has('releg')){
   if(loss[x].has('releg')&&D[x].has('releg'))out.push({tid:x,k:'releg',sc:ESC_SC.releg+2,txt:`Si <b>${tn(x)}</b> no gana, desciende`});
   else if(loss[x].has('releg'))out.push({tid:x,k:'releg',sc:ESC_SC.releg,txt:`Si <b>${tn(x)}</b> pierde, desciende`});
  }
 });
 // final directa por el título: los dos primeros se enfrentan y uno puede consagrarse
 return out.sort((a,b)=>b.sc-a.sc);
}
const escLine=m=>{const s=scenarios(m);return s.length?`<div class="escf">${s.map(x=>x.txt).join(' · ')}</div>`:''};
