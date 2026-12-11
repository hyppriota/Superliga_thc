/* ---- Cierre de temporada (solo editores): premios elegidos y equipo ideal ----
   Máximo goleador y más MVP no se eligen: salen solos de los datos. */
const PREMIOS=[['jugador','Jugador de la temporada','player'],['arquero','Mejor arquero','player'],['revelacion','Revelación','player'],['dt','Mejor DT','team']];
const FORMACIONES={'4-3-3':[1,4,3,3],'4-4-2':[1,4,4,2],'3-4-3':[1,3,4,3],'3-5-2':[1,3,5,2],'4-2-3-1':[1,4,5,1]};
const PUESTOS=['POR','DEF','MED','DEL'];
function cierreSlots(form){const n=FORMACIONES[form]||FORMACIONES['4-3-3'],out=[];n.forEach((k,i)=>{for(let j=0;j<k;j++)out.push(PUESTOS[i])});return out}
function cierreState(){
 if(!S.cierre){const ideal=(db.ideal||[]).find(r=>r.temporada===curYear()&&r.div==='thc');S.cierre={div:'thc',year:curYear(),form:ideal?.formacion||'4-3-3'}}
 return S.cierre;
}
function setCierre(k,v){const c=cierreState();c[k]=k==='year'?+v:v;
 if(k!=='form'){const ideal=(db.ideal||[]).find(r=>r.temporada===c.year&&r.div===c.div);c.form=ideal?.formacion||c.form}
 render()}
function playerOpts(div,sel,pos){
 const teams=db.teams.filter(t=>t.div===div).sort((a,b)=>a.name.localeCompare(b.name));
 return `<option value="">—</option>`+teams.map(t=>{
  const ps=db.players.filter(p=>p.team===t.id).sort((a,b)=>(pos&&(b.position===pos)-(a.position===pos))||a.name.localeCompare(b.name));
  return ps.length?`<optgroup label="${esc(t.name)}">${ps.map(p=>`<option value="${p.id}"${p.id===sel?' selected':''}>${esc(p.name)}${p.position?' · '+p.position:''}</option>`).join('')}</optgroup>`:''}).join('');
}
function cierreBox(){
 const c=cierreState(),y=c.year,dv=c.div;
 const pr=(db.premios||[]).filter(r=>r.temporada===y&&r.div===dv),idl=(db.ideal||[]).filter(r=>r.temporada===y&&r.div===dv);
 const got=t=>pr.find(r=>r.tipo===t);
 const prem=PREMIOS.map(([k,l,kind])=>`<div class="rw"><span>${l}</span>${kind==='team'
   ?`<select id="cz-${k}"><option value="">—</option>${db.teams.filter(t=>t.div===dv).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>`<option value="${t.id}"${got(k)?.team_id===t.id?' selected':''}>${esc(t.dt||'DT por cargar')} · ${esc(t.name)}</option>`).join('')}</select>`
   :`<select id="cz-${k}">${playerOpts(dv,got(k)?.player_id,k==='arquero'?'POR':null)}</select>`}</div>`).join('');
 const slots=cierreSlots(c.form);
 const ideal=slots.map((pos,i)=>`<div class="rw"><span class="mu" style="width:40px">${pos}</span><select id="ci-${i}" style="flex:1">${playerOpts(dv,idl.find(r=>r.slot===i)?.player_id,pos)}</select></div>`).join('');
 return `<div class="box"><h3>Cierre de temporada<span>premios y equipo ideal</span></h3>
  <div class="f"><select onchange="setCierre('div',this.value)">${Object.entries(DIVS).map(([k,v])=>`<option value="${k}"${k===dv?' selected':''}>${v}</option>`).join('')}</select>
  <input type="number" value="${y}" min="2011" max="2100" style="width:90px" onchange="setCierre('year',this.value)" aria-label="Temporada">
  <select onchange="setCierre('form',this.value)" aria-label="Formación">${Object.keys(FORMACIONES).map(f=>`<option${f===c.form?' selected':''}>${f}</option>`).join('')}</select></div>
  <div class="leg">Premios</div>${prem}
  <div class="leg">Equipo ideal · ${c.form}</div>${ideal}
  <div class="f"><button class="pri" onclick="guardarCierre()">Guardar cierre ${DIVS[dv]} ${y}</button></div>
  <div class="lg">Máximo goleador y más MVP salen solos de los datos. Lo que dejes en "—" queda sin elegir; guardar reemplaza lo anterior de esa liga y año.</div></div>`;
}
async function guardarCierre(){
 const c=cierreState(),y=c.year,dv=c.div,val=id=>document.getElementById(id)?.value||'';
 const premios=PREMIOS.map(([k,,kind])=>{const v=val('cz-'+k);if(!v)return null;
  if(kind==='team'){const t=T(v);return{id:`${y}|${dv}|${k}`,temporada:y,div:dv,tipo:k,team_id:v,nombre:t?.dt||null,detalle:t?.name||null}}
  const p=db.players.find(x=>x.id===v);return{id:`${y}|${dv}|${k}`,temporada:y,div:dv,tipo:k,player_id:v,team_id:p?.team||null,nombre:p?.name||null}}).filter(Boolean);
 const ideal=cierreSlots(c.form).map((pos,i)=>{const v=val('ci-'+i);if(!v)return null;const p=db.players.find(x=>x.id===v);
  return{id:`${y}|${dv}|${i}`,temporada:y,div:dv,formacion:c.form,slot:i,puesto:pos,player_id:v,team_id:p?.team||null,nombre:p?.name||null}}).filter(Boolean);
 try{await Data.saveCierre(y,dv,premios,ideal);
  db.premios=(db.premios||[]).filter(r=>!(r.temporada===y&&r.div===dv)).concat(premios);
  db.ideal=(db.ideal||[]).filter(r=>!(r.temporada===y&&r.div===dv)).concat(ideal);
  toast(`Cierre ${DIVS[dv]} ${y} guardado`,'ok');render();
 }catch(e){console.warn(e);toast('No se pudo guardar el cierre: '+(e.message||e),'error')}
}
