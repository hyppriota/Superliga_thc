/* ===== CIERRE DE TEMPORADA (solo editores) =====
   Cuando se jugaron todos los partidos de liga y copa:
   1. guarda la temporada en el archivo histórico (tablas finales, partidos, goleadores, copa),
   2. guarda los títulos (SuperLiga THC, SuperLiga 2, Copa THC),
   3. mueve de liga a los que ascienden y descienden (los últimos de la SuperLiga 2 pasan a
      ligas regionales: div "reg", siguen existiendo para su perfil y su historia),
   4. da de alta los equipos que llegan de las ligas regionales,
   5. abre la temporada nueva (vacía: el fixture se carga después).
   Todo lo que se escribe en el archivo usa upsert con id fijo, así que si algo falla a mitad
   de camino se puede volver a ejecutar sin duplicar nada. */
const PROMO_N=3;      // SuperLiga 2: los 3 primeros ascienden (igual que en la tabla)
const LIGA_N=16;      // equipos por liga "hasta nuevo aviso"
const NOTA={champ:'Campeón',champUp:'Campeón · ascendió a la SuperLiga THC',up:'Ascendió a la SuperLiga THC',
 downThc:'Descendió a SuperLiga 2',downReg:'Descendió a ligas regionales'};
const FEDS=['Islas Hyppia (HYFF)','Tucapelandia (TFA)'];

function cierrePlan(){
 const y=curYear();
 const pend={thc:db.matches.filter(m=>m.div==='thc'&&m.status!=='fin'),sl2:db.matches.filter(m=>m.div==='sl2'&&m.status!=='fin'),copa:db.cup.filter(m=>m.status!=='fin')};
 const st={thc:standings('thc'),sl2:standings('sl2')};
 const fin=llaveAgg('FINAL-01');
 const up=st.sl2.slice(0,PROMO_N).map(r=>r.id),downThc=st.thc.slice(-RELEG.thc).map(r=>r.id),downReg=st.sl2.slice(-RELEG.sl2).map(r=>r.id);
 const nNew=(S.cierreNew||[]).length,size={thc:st.thc.length-downThc.length+up.length,sl2:st.sl2.length-up.length-downReg.length+downThc.length+nNew};
 return{y,pend,st,champ:{thc:st.thc[0]?.id,sl2:st.sl2[0]?.id,copa:fin?.decided?fin.winner:null},up,downThc,downReg,size,
  sizeOk:size.thc===LIGA_N&&size.sl2===LIGA_N,
  ready:!pend.thc.length&&!pend.sl2.length&&!pend.copa.length&&!!fin?.decided&&size.thc===LIGA_N&&size.sl2===LIGA_N};
}

function cierreView(){
 if(!edit)return'<div class="empty">Solo para editores.</div>';
 const P=cierrePlan(),y=P.y,ny=y+1;
 const tl=ids=>ids.map(id=>`<div class="rw"><span>${crest(id)}${tn(id)}</span></div>`).join('');
 const pendRow=(k,lbl)=>{const n=P.pend[k].length;return`<div class="rw"><span>${lbl}</span><b style="color:${n?'var(--lv)':'var(--ok,#2a7)'}">${n?n+' sin terminar':'Completa'}</b></div>`};
 const nuevos=S.cierreNew||[];
 const nuevosHtml=nuevos.map((n,i)=>`<div class="rw"><span>${esc(n.name)} <span class="mu">${esc(n.fed)}</span></span><button class="chip" onclick="cierreDelNew(${i})">Quitar</button></div>`).join('');
 return `<div class="box"><h3>Cerrar temporada ${y}<span>y abrir ${ny}</span></h3>
  <div class="lg" style="margin-top:0">Guarda la temporada en el historial, carga los campeones, aplica ascensos y descensos y abre la temporada ${ny}. Se habilita cuando están jugados todos los partidos.</div>
  ${pendRow('thc','SuperLiga THC')}${pendRow('sl2','SuperLiga 2')}${pendRow('copa','Copa THC')}
  ${!P.champ.copa?'<div class="rw"><span>Final de la Copa THC</span><b style="color:var(--lv)">Sin definir</b></div>':''}</div>
 <div class="box"><h3>🏆 Campeones ${y}</h3>
  <div class="rw"><span>SuperLiga THC</span><span>${P.champ.thc?crest(P.champ.thc)+tn(P.champ.thc):'—'}</span></div>
  <div class="rw"><span>SuperLiga 2</span><span>${P.champ.sl2?crest(P.champ.sl2)+tn(P.champ.sl2):'—'}</span></div>
  <div class="rw"><span>Copa THC</span><span>${P.champ.copa?crest(P.champ.copa)+tn(P.champ.copa):'—'}</span></div></div>
 <div class="box"><h3>Ascienden a la SuperLiga THC</h3>${tl(P.up)}</div>
 <div class="box"><h3>Descienden a la SuperLiga 2</h3>${tl(P.downThc)}</div>
 <div class="box"><h3>Descienden a ligas regionales</h3>${tl(P.downReg)}<div class="lg">Siguen apareciendo en el historial y en su perfil, pero ya no en las tablas.</div></div>
 <div class="box"><h3>Llegan de ligas regionales<span>a la SuperLiga 2 ${ny}</span></h3>${nuevosHtml||'<div class="empty">Ninguno agregado.</div>'}
  <div class="f"><input id="cnn" placeholder="Nombre del equipo"><select id="cnf">${FEDS.map(f=>`<option>${f}</option>`).join('')}</select><button onclick="cierreAddNew()">Agregar</button></div>
  <div class="lg">El escudo, el DT, el estadio y los colores se completan después en su perfil.</div></div>
 <div class="box"><h3>Equipos en ${ny}</h3>
  <div class="rw"><span>SuperLiga THC</span><b style="color:${P.size.thc===LIGA_N?'var(--ok,#2a7)':'var(--lv)'}">${P.size.thc} de ${LIGA_N}</b></div>
  <div class="rw"><span>SuperLiga 2</span><b style="color:${P.size.sl2===LIGA_N?'var(--ok,#2a7)':'var(--lv)'}">${P.size.sl2} de ${LIGA_N}</b></div>
  ${P.size.sl2<LIGA_N?`<div class="lg">Faltan ${LIGA_N-P.size.sl2} equipo${LIGA_N-P.size.sl2===1?'':'s'} de ligas regionales para completar la SuperLiga 2.</div>`:''}</div>
 <div class="box"><button class="pri" style="width:100%;padding:12px" ${P.ready?'':'disabled'} onclick="runCierre()">Cerrar temporada ${y} y abrir ${ny}</button>
  ${P.ready?'':`<div class="lg">${P.sizeOk?'Falta terminar los partidos de arriba.':'Las dos ligas tienen que quedar con '+LIGA_N+' equipos.'}</div>`}</div>`;
}
function cierreAddNew(){
 const n=document.getElementById('cnn').value.trim(),f=document.getElementById('cnf').value;
 if(!n)return toast('Escribe el nombre del equipo.','error');
 if(db.teams.some(t=>t.name.toLowerCase()===n.toLowerCase()))return toast('Ya existe un equipo con ese nombre.','error');
 S.cierreNew=[...(S.cierreNew||[]),{name:n,fed:f}];render();
}
function cierreDelNew(i){S.cierreNew=(S.cierreNew||[]).filter((_,j)=>j!==i);render()}

/* Filas del archivo histórico */
function cierreRows(P){
 const y=P.y,nm=id=>T(id)?.name||'';
 const tabla=['thc','sl2'].flatMap(dv=>P.st[dv].map((r,i)=>{
  const id=r.id;let nota=null;
  if(dv==='thc'){if(i===0)nota=NOTA.champ;else if(P.downThc.includes(id))nota=NOTA.downThc}
  else{if(i===0)nota=NOTA.champUp;else if(P.up.includes(id))nota=NOTA.up;else if(P.downReg.includes(id))nota=NOTA.downReg}
  return{id:`${y}-${dv}-${nm(id)}`,temporada:y,div:dv,pos:i+1,equipo:nm(id),team_id:id,pts:r.pts,pj:r.pj,g:r.g,e:r.e,p:r.p,gf:r.gf,gc:r.gc,nota};
 }));
 const pl=id=>db.players.find(p=>p.id===id);
 const list=(m,t,team)=>{const c={},o=[];(m.ev||[]).forEach(e=>{let n=null;
   if(e.t===t&&pl(e.p)&&(team==null||pl(e.p).team===team))n=pl(e.p).name;
   else if(t==='G'&&e.t==='OG'&&e.team===team)n='Autogol';
   if(n){if(!(n in c))o.push(n);c[n]=(c[n]||0)+1}});
  return o.length?o.map(n=>c[n]>1?`${n} x${c[n]}`:n).join(', '):null};
 const partidos=db.matches.filter(m=>m.status==='fin').map(m=>({id:`${y}-${m.div}-${m.round}-${m.id}`,temporada:y,div:m.div,fecha:m.round,
  local:nm(m.home),visita:nm(m.away),local_id:m.home,visita_id:m.away,gl:m.hg,gv:m.ag,
  mvp:list(m,'M'),goles_local:list(m,'G',m.home),goles_visita:list(m,'G',m.away),amarillas:list(m,'Y'),rojas:list(m,'R')}));
 const jugadores=db.players.filter(p=>T(p.team)&&DIVS[T(p.team).div]&&(p.goals||p.mvp||p.yc||p.rc||p.as)).map(p=>({id:`${y}-${T(p.team).div}-${p.id}`,temporada:y,div:T(p.team).div,
  nombre:p.name,equipo:nm(p.team),team_id:p.team,goles:p.goals||0,mvp:p.mvp||0,yc:p.yc||0,rc:p.rc||0,asis:p.as||0}));
 const copa=db.cup.map(m=>{const a=llaveAgg(m.llave),notas=[];
  if(m.leg===3)notas.push('Tercer partido');else if(m.leg===1&&!cupLeg(m.llave,2))notas.push('Partido único');
  if(m.pl!=null&&m.pv!=null)notas.push(`Penales ${m.pl}-${m.pv}`);
  return{id:`${y}-${m.llave}-${m.leg}`,temporada:y,fase:m.fase,llave:m.llave,leg:m.leg,local:nm(m.home),visita:nm(m.away),local_id:m.home,visita_id:m.away,
   gl:m.hg,gv:m.ag,ganador:a?.winner?nm(a.winner):null,nota:notas.join(' · ')||null}});
 const titulos=[['thc','Campeón SuperLiga THC'],['sl2','Campeón SuperLiga 2'],['copa','Campeón Copa THC']].filter(([k])=>P.champ[k])
  .map(([k,t])=>({id:`${P.champ[k]}-${y}-${k}`,team_id:P.champ[k],temporada:String(y),titulo:t}));
 return{tabla,partidos,jugadores,copa,titulos};
}

async function runCierre(){
 const P=cierrePlan();if(!P.ready)return toast(P.sizeOk?'Todavía hay partidos sin terminar.':`Las dos ligas tienen que quedar con ${LIGA_N} equipos.`,'error');
 const y=P.y,ny=y+1,nuevos=S.cierreNew||[];
 if(db.temporadas.some(s=>s.year===ny&&s.is_current))return toast(`La temporada ${ny} ya está abierta.`,'error');
 if(!await confirmDialog(`Se archiva la temporada ${y}, se cargan los campeones, ${P.up.length} equipos ascienden, ${P.downThc.length+P.downReg.length} descienden${nuevos.length?`, llegan ${nuevos.length} de ligas regionales`:''} y se abre la temporada ${ny}. Las tablas quedarán vacías hasta que cargues el fixture nuevo. ¿Seguir?`,'Cerrar temporada'))return;
 const step=msg=>toast(msg,'info',2500);
 const chk=r=>{if(r.error)throw r.error;return r};
 try{
  await Data.save(db);if(Data.status==='error')throw new Error('Hay cambios sin guardar.');
  const R=cierreRows(P);
  step('Guardando el historial…');
  const up=async(tb,rows)=>{for(let i=0;i<rows.length;i+=200)chk(await sb.from(tb).upsert(rows.slice(i,i+200)))};
  await up('hist_tabla',R.tabla);await up('hist_partidos',R.partidos);await up('hist_jugadores',R.jugadores);await up('hist_copa',R.copa);
  chk(await sb.from('titulos').upsert(R.titulos,{onConflict:'id',ignoreDuplicates:true}));
  await Data.archiveRecords(recordRows(),db.records);
  step('Aplicando ascensos y descensos…');
  const nextId=(()=>{let n=Math.max(0,...db.teams.filter(t=>/^sl2\d+$/.test(t.id)).map(t=>+t.id.slice(3)));return()=>'sl2'+(++n)})();
  const altas=nuevos.map(n=>({id:nextId(),name:n.name,div:'sl2',fed:n.fed}));
  const fedOf=id=>T(id)?.fed||null;
  const movs=[...P.downReg.map(id=>({id:`${y}-${id}-descenso_regional`,team_id:id,temporada:y,tipo:'descenso_regional',detalle:fedOf(id)})),
   ...altas.map(t=>({id:`${y}-${t.id}-ascenso_regional`,team_id:t.id,temporada:y,tipo:'ascenso_regional',detalle:t.fed}))];
  // temporada nueva (todavía no activa), equipos y movimientos, y recién al final se activa
  const sid=Math.max(0,...db.temporadas.map(s=>+s.id))+1;
  const ex=db.temporadas.find(s=>s.year===ny);
  if(!ex)chk(await sb.from('temporadas').insert({id:sid,year:ny,name:'Temporada '+ny,is_current:false}));
  const newSid=ex?ex.id:sid;
  const tm=db.teams.map(t=>{const d=P.up.includes(t.id)?'thc':P.downThc.includes(t.id)?'sl2':P.downReg.includes(t.id)?'reg':t.div;return d!==t.div?{...toDbTeam(t),div:d}:null}).filter(Boolean);
  if(altas.length)chk(await sb.from('teams').insert(altas.map(t=>toDbTeam(t))));
  if(movs.length)chk(await sb.from('movimientos').upsert(movs));
  if(tm.length)chk(await sb.from('teams').upsert(tm));
  chk(await sb.from('players').update({susp_done:0}).gt('susp_done',0));
  step(`Abriendo la temporada ${ny}…`);
  chk(await sb.from('temporadas').update({is_current:false}).neq('id',newSid));
  chk(await sb.from('temporadas').update({is_current:true}).eq('id',newSid));
  S.cierreNew=[];
  toast(`Temporada ${y} cerrada. Bienvenida la temporada ${ny}.`,'ok',6000);
  setTimeout(()=>{location.hash='#/tablas';location.reload()},1500);
 }catch(e){console.error(e);toast('No se pudo terminar el cierre: '+(e.message||e)+'. Puedes volver a intentarlo.','error',9000)}
}
