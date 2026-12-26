/* ===== FIXTURE Y SORTEO DE LA TEMPORADA (solo editores) =====
   Se usa después de cerrar la temporada anterior, con las ligas y la copa vacías.
   Genera una vista previa (con la revisión de reglas), permite pedir otro sorteo y,
   al confirmar, guarda los partidos de la temporada activa. */
const FX={thc:null,sl2:null,copa:null,seeds:null};

function lastFinalists(){
 const y=(curYear()||0)-1,f=HIST.copa.filter(r=>r.temporada===y&&r.fase==='FINAL');
 const r=f.find(x=>x.leg===1)||f[0];
 return r?[r.local_id,r.visita_id].filter(id=>T(id)):[];
}
function sorteoView(){
 if(!edit)return'<div class="empty">Solo para editores.</div>';
 if(!HIST.loaded)return histLoading();
 const y=curYear();
 if(!FX.seeds)FX.seeds=lastFinalists();
 const fxBox=dv=>{
  const ts=db.teams.filter(t=>t.div===dv),has=db.matches.some(m=>m.div===dv),P=FX[dv];
  if(has)return`<div class="box"><h3>${divHeader(dv)}<span>Fixture ${y}</span></h3><div class="empty">Esta liga ya tiene su fixture cargado.</div></div>`;
  let body=`<div class="lg" style="margin-top:0">${ts.length} equipos. Ida y vuelta con las reglas de la Premier League: nunca más de 2 seguidos de local o de visita, 3 y 2 en cada tramo de 5 fechas, nadie arranca ni cierra con dos seguidos, y al menos 8 fechas entre ida y vuelta.</div>`;
  if(P){
   const C=P.check,t=Object.values(C.teams),mx=k=>Math.max(...t.map(r=>r[k]));
   const ck=(ok,txt)=>`<div class="rw"><span>${ok?'✓':'✗'} ${txt}</span></div>`;
   body+=ck(mx('maxRun')<=2,`Racha máxima de local o visita: ${mx('maxRun')}`)+ck(mx('win5')<=3,'3 y 2 en cada tramo de 5 fechas')
    +ck(t.every(r=>r.start==='ok'&&r.end==='ok'),'Nadie arranca ni cierra con dos seguidos')+ck(t.every(r=>r.L===r.V),'Misma cantidad de partidos de local y de visita')
    +ck(!C.errors.length,'Cada rival una vez en cada cancha, 8 fechas entre ida y vuelta')
    +`<div class="rw"><span>Dobles por equipo</span><b>${Math.min(...t.map(r=>r.breaks))} a ${mx('breaks')}</b></div>`
    +`<details style="margin:8px 0"><summary style="cursor:pointer">Ver las ${P.rounds.length} fechas</summary>${P.rounds.map((ms,i)=>`<div style="margin:8px 0"><b>Fecha ${i+1}</b>${ms.map(m=>`<div class="rw"><span>${crest(m.home)}${tn(m.home)}</span><span>${tn(m.away)}${crest(m.away)}</span></div>`).join('')}${P.libre[i]?`<div class="lg">Libre: ${tn(P.libre[i])}</div>`:''}</div>`).join('')}</details>`
    +`<div class="f"><button onclick="fxGen('${dv}')">Otro sorteo</button><button class="pri" ${C.ok?'':'disabled'} onclick="fxSave('${dv}')">Guardar fixture</button></div>`;
  }else body+=`<div class="f"><button class="pri" ${ts.length<2?'disabled':''} onclick="fxGen('${dv}')">Generar fixture</button></div>`;
  return`<div class="box"><h3>${divHeader(dv)}<span>Fixture ${y}</span></h3>${body}</div>`;
 };
 const copaBox=()=>{
  if(db.cup.length)return`<div class="box"><h3>Copa THC ${y}</h3><div class="empty">La copa ya tiene su cuadro cargado.</div></div>`;
  const ts=db.teams.filter(t=>DIVS[t.div]).sort((a,b)=>a.name.localeCompare(b.name));
  const sel=i=>`<select onchange="FX.seeds[${i}]=this.value;FX.copa=null;render()"><option value="">Sin cabeza de serie</option>${ts.map(t=>`<option value="${t.id}" ${FX.seeds[i]===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`;
  let body=`<div class="lg" style="margin-top:0">${ts.length} equipos, igual que la Copa 2026: 16avos a semifinales de ida y vuelta (tercer partido si hay empate) y final a partido único. Los cabezas de serie son los finalistas de la edición anterior: van a mitades opuestas del cuadro, así que solo pueden cruzarse en la final, y juegan la vuelta de local.</div>
   <div class="f"><span class="mu" style="align-self:center">Cabezas de serie</span>${sel(0)}${sel(1)}</div>`;
  if(ts.length!==2*CUP_N['16AVOS'])body+=`<div class="lg">El cuadro de la copa es de ${2*CUP_N['16AVOS']} equipos y hoy hay ${ts.length} en las dos ligas.</div>`;
  else if(FX.copa)body+=FX.copa.map(x=>`<div class="rw"><span class="mu" style="min-width:76px">${x.llave.replace('16AVOS-','Llave ')}</span><span style="flex:1">${crest(x.home)}${tn(x.home)} <span class="mu">vs</span> ${tn(x.away)}${crest(x.away)}</span></div>`).join('')
   +`<div class="lg">El primero juega de local la ida. Los ganadores de las llaves 1 y 2 se cruzan en octavos, los de 3 y 4, y así sucesivamente.</div><div class="f"><button onclick="cupGen()">Otro sorteo</button><button class="pri" onclick="cupSave()">Guardar cuadro</button></div>`;
  else body+=`<div class="f"><button class="pri" onclick="cupGen()">Sortear la copa</button></div>`;
  return`<div class="box"><h3>Copa THC ${y}</h3>${body}</div>`;
 };
 return`<div class="box"><h3>Fixture y sorteo ${y}</h3><div class="lg" style="margin-top:0">Primero se cierra la temporada anterior. Puedes pedir otro sorteo las veces que quieras; nada se guarda hasta que aprietas "Guardar".</div></div>`+fxBox('thc')+fxBox('sl2')+copaBox();
}
function fxGen(dv){
 const ids=db.teams.filter(t=>t.div===dv).map(t=>t.id);
 toast('Generando fixture…','info',1500);
 setTimeout(()=>{
  let F=null;for(let i=0;i<3&&!F;i++)F=generateFixture(ids,{seed:(Math.random()*2**31)|0,tries:200});
  if(!F)return toast('No se encontró un fixture que cumpla todas las reglas. Prueba otra vez.','error',6000);
  FX[dv]={...F,check:checkFixture(ids,F.rounds)};render();
 },30);
}
async function fxSave(dv){
 const P=FX[dv];if(!P||!P.check.ok)return;
 if(db.matches.some(m=>m.div===dv))return toast('Esta liga ya tiene fixture.','error');
 if(!await confirmDialog(`Se guardan los ${P.rounds.flat().length} partidos de la ${DIVS[dv]} ${curYear()}. ¿Seguir?`,'Guardar fixture'))return;
 P.rounds.forEach((ms,f)=>ms.forEach((m,i)=>db.matches.push({id:`s${SEASON_ID}-${dv}-${f+1}-${i+1}`,div:dv,round:f+1,home:m.home,away:m.away,hg:0,ag:0,status:'prox',time:null,ev:[],season_id:SEASON_ID,fin_at:null,orden:null})));
 FX[dv]=null;applyRules();render();await Data.save(db);
 if(Data.status!=='error')toast(`Fixture de la ${DIVS[dv]} guardado`,'ok');
}
function cupGen(){
 const ids=db.teams.filter(t=>DIVS[t.div]).map(t=>t.id);
 FX.copa=cupDraw(ids,FX.seeds.filter(Boolean),{seed:(Math.random()*2**31)|0});render();
}
async function cupSave(){
 if(!FX.copa||db.cup.length)return;
 if(!await confirmDialog(`Se guardan los ${FX.copa.length} cruces de 16avos de la Copa THC ${curYear()} (ida y vuelta). ¿Seguir?`,'Guardar cuadro'))return;
 FX.copa.forEach(x=>{[[1,x.home,x.away],[2,x.away,x.home]].forEach(([leg,h,a])=>db.cup.push({id:`s${SEASON_ID}-${x.llave}-L${leg}`,fase:'16AVOS',llave:x.llave,leg,home:h,away:a,hg:0,ag:0,pl:null,pv:null,status:'prox',ev:[],season_id:SEASON_ID,fin_at:null}))});
 FX.copa=null;applyRules();render();await Data.save(db);
 if(Data.status!=='error')toast('Cuadro de la Copa guardado','ok');
}
