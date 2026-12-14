/* ===== PIEZAS DE INTERFAZ (HTML reutilizable, avisos, ventanas) ===== */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tn=id=>T(id)?esc(T(id).name):'Por definir';
const ICON={G:'⚽',Y:'🟨',R:'🟥',M:'🏅',A:'👟'};
/* Asistencias: se registran desde la temporada 2027. */
const asistOn=()=>(curYear()||0)>=2027;
const PN=id=>{const p=anyP(id);return p?esc(p.name):'?'};
const POSC={POR:'#8b5e34',DEF:'#2f6fe4',MED:'#0f9d58',DEL:'#e5484d'};
const POSN={POR:'Arquero',DEF:'Defensa',MED:'Mediocampo',DEL:'Delantero'};
const POSL={POR:'GK',DEF:'DEF',MED:'MED',DEL:'DEL'};
const posChip=pos=>pos?`<span class="pchip" style="background:${POSC[pos]}" title="${POSN[pos]}">${POSL[pos]}</span>`:'';

/* Escudo: imagen de Supabase Storage; si falla o no hay, círculo con iniciales. */
/* Escudo de un equipo que ya no está en la liga (solo queda su nombre en el archivo). */
const HIST_CREST={'Arsisiper':'arsisiper','Camps':'camps','Floremin':'floremin','Hyppia Juniors':'hyppia-juniors','Pait':'pait','Photo':'photo','Pipo CF':'pipo-cf','Portoliz':'portoliz','Valdemesin':'valdemesin'};
function crestByName(name){
 if(!name)return'<span class="cr">?</span>';
 if(HIST_CREST[name])return `<img class="cr" alt="" loading="lazy" src="assets/escudos/hist/${HIST_CREST[name]}.webp">`;
 const init=name.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
 let hue=0;for(const c of name)hue+=c.charCodeAt(0);hue%=360;
 return `<span class="cr" style="background:hsl(${hue},20%,50%)">${esc(init)}</span>`;
}
function crestFallback(id){
 const t=T(id);if(!t)return'<span class="cr">?</span>';
 const init=t.name.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
 let hue=0;for(const c of t.name)hue+=c.charCodeAt(0);hue%=360;
 return `<span class="cr" style="background:hsl(${hue},55%,42%)">${esc(init)}</span>`;
}
function crest(id){
 const t=T(id);if(!t)return'<span class="cr">?</span>';
 if(t.logo_url)return `<img class="cr" alt="" loading="lazy" src="${esc(t.logo_url)}" onerror="this.outerHTML=crestFallback('${esc(id)}')">`;
 return crestFallback(id);
}
const divHeader=dv=>`<span style="display:flex;align-items:center">${DLOGO[dv]?`<img class="dl" alt="" src="${DLOGO[dv]}">`:''}${DIVS[dv]}</span>`;
const seg=()=>`<div class="seg">${Object.entries(DIVS).map(([k,v])=>`<button class="${S.div===k?'on':''}" onclick="go('${S.view}',{div:'${k}',round:null})">${DLOGO[k]?`<img class="sl" alt="" src="${DLOGO[k]}">`:''}${v}</button>`).join('')}</div>`;
function toggleList(id){const el=document.getElementById(id);if(!el)return;el.classList.toggle('hide');const b=document.getElementById(id+'b');if(b)b.textContent=el.classList.contains('hide')?'Ver más':'Ver menos'}

function formGuide(teamId,dv){
 const ms=db.matches.filter(m=>m.div===dv&&m.status==='fin'&&(m.home===teamId||m.away===teamId)).sort((a,b)=>a.round-b.round).slice(-4);
 return ms.map(m=>{const gf=m.home===teamId?m.hg:m.ag,gc=m.home===teamId?m.ag:m.hg;const r=gf>gc?'W':gf<gc?'L':'D';const l=r==='W'?'V':r==='D'?'E':'D';return `<span class="fl ${r}" title="${r==='W'?'Ganó':r==='D'?'Empató':'Perdió'} · fecha ${m.round}">${l}</span>`}).join('')||'<span class="mu">—</span>';
}
function nextOpp(id,dv){
 const m=db.matches.filter(x=>x.div===dv&&x.status!=='fin'&&(x.home===id||x.away===id)).sort((a,b)=>a.round-b.round)[0];
 if(!m)return'<span class="mu">—</span>';
 const o=m.home===id?m.away:m.home;
 return `<span class="nx" title="${m.home===id?'Local':'Visita'} vs ${esc(T(o)?.name||'')} · fecha ${m.round}" onclick="go('equipos',{team:'${o}'})" style="cursor:pointer">${crest(o)}</span>`;
}

function evline(m){
 if(!m.ev||!m.ev.length)return'';
 const side=t=>m.ev.filter(e=>e.t==='OG'?e.team===t:anyP(e.p)?.team===t);
 const fmt=list=>list.map(e=>e.t==='OG'?`<span class="og">⚽ Autogol</span>`:`<span>${ICON[e.t]||e.t}${PN(e.p)}</span>`).join(', ');
 const h=fmt(side(m.home)),a=fmt(side(m.away));
 if(!h&&!a)return'';
 return `<div class="evr"><span>${h}</span><span class="r">${a}</span></div>`;
}

/* Carga rápida de eventos: los dos planteles con un botón por tipo de evento.
   Un toque = un evento. El suspendido aparece marcado (igual se puede cargar, con aviso). */
function evEditor(m){
 const ev=m.ev||[],susp=new Set(suspendedFor(m).map(r=>r.p.id));
 const g=evGoals(m);
 const warn=(m.status==='fin'&&(g.h!==m.hg||g.a!==m.ag))?`<div class="wn">⚠ Goles cargados ${g.h}-${g.a} · Marcador ${m.hg}-${m.ag}</div>`:'';
 const mvps=ev.filter(e=>e.t==='M').length;
 const warnM=mvps>1?`<div class="wn">⚠ Este partido tiene ${mvps} MVP cargados; debería haber uno solo.</div>`:'';
 const cnt=(pid,t)=>ev.filter(e=>e.p===pid&&e.t===t).length;
 const badges=pid=>['G','A','Y','R','M'].map(t=>{const n=cnt(pid,t);return n?`<span class="qe-b">${ICON[t]}${n>1?n:''}</span>`:''}).join('');
 const btn=(pid,t,lab)=>`<button class="qe-k" title="${lab}" aria-label="${lab}" onclick="addEv('${m.id}','${t}','${pid}')">${ICON[t]}</button>`;
 const roster=team=>{
  const pl=db.players.filter(p=>p.team===team).sort((a,b)=>(POSORD[a.position]??4)-(POSORD[b.position]??4)||a.name.localeCompare(b.name));
  const rival=team===m.home?m.away:m.home;
  return `<div class="qe-col"><div class="qe-h">${crest(team)}<b>${tn(team)}</b></div>
   ${pl.map(p=>`<div class="qe-r${susp.has(p.id)?' susp':''}${S.justAdded===p.id?' qe-new':''}"><span class="qe-n">${posChip(p.position)}<span>${esc(p.name)}</span>${susp.has(p.id)?'<span class="qe-s" title="Suspendido para este partido">⛔</span>':''}${badges(p.id)}</span><span class="qe-ks">${btn(p.id,'G','Gol de '+esc(p.name))}${btn(p.id,'Y','Amarilla a '+esc(p.name))}${btn(p.id,'R','Roja a '+esc(p.name))}${btn(p.id,'M','MVP: '+esc(p.name))}${asistOn()?btn(p.id,'A','Asistencia de '+esc(p.name)):''}</span></div>`).join('')||'<div class="mu">Sin jugadores cargados.</div>'}
   <button class="qe-og" onclick="addEv('${m.id}','OG',null,'${rival}')">⚽ Autogol de ${tn(team)} <span class="mu">(suma para ${tn(rival)})</span></button>
   <div class="qe-add"><input id="np-${team}" placeholder="Nuevo jugador" aria-label="Nombre del nuevo jugador de ${tn(team)}" autocomplete="off" onkeydown="if(event.key==='Enter')addPlayerQuick('${m.id}','${team}')"><select id="npp-${team}" aria-label="Posición"><option value="">Pos.</option><option value="POR">GK</option><option value="DEF">DEF</option><option value="MED">MED</option><option value="DEL">DEL</option></select><button onclick="addPlayerQuick('${m.id}','${team}')">+ Agregar</button></div></div>`;
 };
 const list=ev.map((e,i)=>e.t==='OG'
   ?`<div class="rw" style="padding:4px 0"><span class="og">⚽ Autogol <span class="mu">(a favor de ${tn(e.team)})</span></span><a class="x" onclick="delEv('${m.id}',${i})">Quitar</a></div>`
   :`<div class="rw" style="padding:4px 0"><span>${ICON[e.t]} ${PN(e.p)} <span class="mu">${tn(anyP(e.p)?.team)}</span></span><a class="x" onclick="delEv('${m.id}',${i})">Quitar</a></div>`
  ).join('')||'<div class="mu">Sin eventos cargados.</div>';
 return `<div class="evp"><div class="qe-grid">${roster(m.home)}${roster(m.away)}</div>
  <div class="mu" style="font-size:11.5px;padding:6px 0">Tocá ⚽ 🟨 🟥 🏅 al lado de cada jugador. El marcador se arma solo con los goles; si lo escribís a mano distinto, se respeta tu número. El MVP nuevo reemplaza al anterior.</div>
  ${warn}${warnM}<div class="qe-list"><b style="font-size:12px">Cargado en este partido</b>${list}</div></div>`;
}

/* Controles de edición de un partido (marcador, estado, hora, eventos). */
function matchEd(m){
 let h='';
  const opts=sel=>'<option value="">Por definir</option>'+db.teams.map(t=>`<option value="${t.id}" ${t.id===sel?'selected':''}>${esc(t.name)}</option>`).join('');
  h+=(m.status==='vivo'?suspLine(m):'')+`<div class="ed">
  ${m.llave?`<select onchange="upd('${m.id}','home',this.value)">${opts(m.home)}</select><select onchange="upd('${m.id}','away',this.value)">${opts(m.away)}</select>`:''}
  <input type="number" min="0" inputmode="numeric" aria-label="Goles local" value="${m.hg}" onchange="upd('${m.id}','hg',this.value)"><input type="number" min="0" inputmode="numeric" aria-label="Goles visita" value="${m.ag}" onchange="upd('${m.id}','ag',this.value)">
  ${(m.llave&&(m.leg===3||m.fase==='FINAL'))?`<span class="mu" style="font-size:11px">Penales (si empató):</span><input type="number" min="0" placeholder="Local" style="width:52px" value="${m.pl??''}" onchange="upd('${m.id}','pl',this.value)"><input type="number" min="0" placeholder="Visita" style="width:52px" value="${m.pv??''}" onchange="upd('${m.id}','pv',this.value)">`:''}
  <select onchange="upd('${m.id}','status',this.value)">${[['prox','Próximo'],['vivo','En juego'],['fin','Finalizado']].map(([v,l])=>`<option value="${v}" ${m.status===v?'selected':''}>${l}</option>`).join('')}</select>
  <input placeholder="Hora" size="8" value="${esc(m.time||'')}" onchange="upd('${m.id}','time',this.value)">
  <button onclick="toggleEv('${m.id}')">${evIsOpen(m)?'Ocultar eventos':'Eventos'}</button><button class="x" onclick="del('${m.llave?'cup':'matches'}','${m.id}')">Eliminar</button></div>`+(evIsOpen(m)?evEditor(m):'');
 return h;
}
function mrow(m){
 const st=m.status,lab=st==='fin'?'Final':st==='vivo'?'En juego':(m.time||'—');
 let h=`<div class="m ${st}"><span class="st">${esc(lab)}</span><a class="r" href="#/equipos?team=${m.home}">${tn(m.home)}${crest(m.home)}</a><span class="sc" style="cursor:pointer" title="Ficha del partido" onclick="goPartido('${m.id}')">${st==='prox'?'vs':m.hg+' - '+m.ag}</span><a href="#/equipos?team=${m.away}">${crest(m.away)}${tn(m.away)}</a></div><div class="ven">🏟 ${esc(T(m.home)?.stadium||'Estadio por confirmar')}</div>${evline(m)}${st==='fin'?'':escLine(m)+h2hLine(m)}`;
 if(edit)h+=matchEd(m);
 return h;
}

function llaveBox(fase,ll){
 const a=llaveAgg(ll);if(!a)return'';
 const{A,B,ida,vta,ter,gA,gB}=a;
 const glob=(ida.status==='fin'&&(!vta||vta.status==='fin'))?`<div class="gl">Global: ${tn(A)} ${gA} - ${gB} ${tn(B)}${ter?' · definió el tercer partido':''}</div>`:'';
 const seedTag=t=>(SEEDS.includes(T(t)?.name)?` <span class="seed">Cabeza de serie</span>`:'');
 return `<div class="box"><h3>${esc(fase)} · ${esc(ll)}${seedTag(A)}${seedTag(B)}</h3>
  <div class="leg">Ida</div>${mrow(ida)}
  ${vta?`<div class="leg">Vuelta</div>${mrow(vta)}`:''}
  ${glob}
  ${ter?`<div class="leg">Tercer partido (definición a penales)</div>${mrow(ter)}${ter.status==='fin'&&ter.pl!=null?`<div class="gl">Penales: ${tn(A)} ${ter.pl} - ${ter.pv} ${tn(B)}</div>`:''}`:''}
 </div>`;
}

/* Etiqueta de definición matemática (campeón / ascendido / descendido) */
const CLINCH={champ:['Campeón','gd'],promo:['Ascendido','bl'],releg:['Descendido','lv']};
function clinchTag(tags){
 const k=tags.includes('champ')?'champ':tags.includes('promo')?'promo':tags.includes('releg')?'releg':null;
 return k?`<span class="clinch ${CLINCH[k][1]}" title="Definido matemáticamente">${CLINCH[k][0]}</span>`:'';
}

/* ---- Suspendidos de un partido (modo editor) ---- */
const suspMotivo=r=>[r.genY?`<span class="pill y">🟨 amarillas</span>`:'',r.genR?`<span class="pill r">🟥 roja${r.genR>1?'s':''}</span>`:''].join('');
const suspPend=r=>`<span class="pill pend" title="Partidos de suspensión que le quedan, contando este">⛔ Le queda${r.pend>1?'n':''} ${r.pend} partido${r.pend>1?'s':''}</span>`;
function suspLine(m){
 const rows=suspendedFor(m);if(!rows.length)return'';
 return `<div class="susp-line" role="note">⛔ No pueden jugar: ${rows.map(r=>`<b>${esc(r.p.name)}</b> <span class="mu">(${tn(r.p.team)})</span>`).join(', ')}</div>`;
}
function suspensionAlert(m){
 const rows=suspendedFor(m);if(!rows.length)return;
 const comp=m.llave?`Copa THC · ${esc(m.fase)}`:`Liga · Fecha ${m.round}`;
 openModal(`<h3 class="mtit">⛔ Suspendidos en este partido</h3>
  <p class="mu" style="margin:-6px 0 12px;font-size:12.5px">${comp} · ${tn(m.home)} vs ${tn(m.away)}</p>
  <div class="susp-list">${rows.map((r,i)=>`<div class="susp-row">
   <div><b>${esc(r.p.name)}</b> <span class="mu">${tn(r.p.team)}</span></div>
   <div class="susp-tags">${suspMotivo(r)}${suspPend(r)}<button class="btn sm" id="sd${i}" title="Se baja de este partido: descuenta una fecha de su suspensión">Marcar cumplida</button></div>
  </div>`).join('')}</div>
  <div class="mact" style="margin-top:14px"><button class="btn pri" id="sok">Entendido</button></div>`,root=>{
  root.querySelector('#sok').onclick=()=>closeModal();
  rows.forEach((r,i)=>{const b=root.querySelector('#sd'+i);b.onclick=()=>{bumpDone(r.p.id,r.isCup,1);b.disabled=true;b.textContent='✓ Cumplida'}});
 });
}

/* ---- Al finalizar un partido: revisión de la carga + suspensiones cumplidas ---- */
const matchLabel=m=>`${m.llave?`Copa THC · ${esc(m.fase)}`:`Liga · Fecha ${m.round}`} · ${tn(m.home)} ${m.hg}-${m.ag} ${tn(m.away)}`;
function finishReview(m){
 const issues=[...matchIssues(m),...ineligibleIn(m)];
 // Estaban suspendidos para este partido y no figuran en sus eventos: muy probablemente no jugaron.
 const susp=suspendedFor(m).filter(r=>!(m.ev||[]).some(e=>e.p===r.p.id));
 if(!issues.length&&!susp.length){toast(`Partido finalizado ✓ ${T(m.home)?.name} ${m.hg}-${m.ag} ${T(m.away)?.name}`,'ok');return}
 openModal(`<h3 class="mtit">Partido finalizado</h3>
  <p class="mu" style="margin:-6px 0 12px;font-size:12.5px">${matchLabel(m)}</p>
  ${issues.length?`<div class="rev-sec warn"><b>⚠ Revisá la carga</b>${issues.map(i=>`<div>${esc(i)}</div>`).join('')}</div>`:''}
  ${susp.length?`<div class="rev-sec"><b>¿Cumplieron su suspensión?</b><div class="mu" style="font-size:12px">Estaban suspendidos y no aparecen en este partido. Dejá marcados los que no jugaron:</div>
   ${susp.map((r,i)=>`<label class="rev-check"><input type="checkbox" id="fs${i}" checked><span><b>${esc(r.p.name)}</b> <span class="mu">${tn(r.p.team)}</span></span>${suspMotivo(r)}</label>`).join('')}</div>`:''}
  <div class="mact">${issues.length?'<button class="btn" id="fev">Abrir eventos</button>':''}${susp.length?'<button class="btn" id="fno">Ahora no</button><button class="btn pri" id="fok">Marcar cumplidas</button>':'<button class="btn pri" id="fok">Entendido</button>'}</div>`,root=>{
  const fev=root.querySelector('#fev');if(fev)fev.onclick=()=>{closeModal();S.evOpen=m.id;render()};
  const fno=root.querySelector('#fno');if(fno)fno.onclick=()=>closeModal();
  root.querySelector('#fok').onclick=()=>{
   let n=0;
   susp.forEach((r,i)=>{if(!root.querySelector('#fs'+i)?.checked)return;const p=(r.isCup?db.cupPlayers:db.players).find(x=>x.id===r.p.id);if(p){p.suspDone=(p.suspDone||0)+1;n++}});
   closeModal();
   if(n)commit(`${n} suspensión${n>1?'es':''} marcada${n>1?'s':''} como cumplida${n>1?'s':''}`);
  };
 });
}

/* ---- Al entrar como editor: partidos con algo pendiente de cargar (una vez por sesión) ---- */
function pendingReview(){
 let shown=false;try{shown=sessionStorage.getItem('slthc-pend')==='1'}catch(e){}
 if(shown)return;
 const list=pendingLoads();if(!list.length)return;
 try{sessionStorage.setItem('slthc-pend','1')}catch(e){}
 const href=x=>x.cup?`#/copa?ver=bracket&llave=${encodeURIComponent(x.m.llave)}`:`#/fixture?div=${x.m.div}&round=${x.m.round}`;
 const MAX=8;
 openModal(`<h3 class="mtit">Pendientes de carga</h3>
  <div class="susp-list">${list.slice(0,MAX).map(x=>`<a class="rev-link" href="${href(x)}" onclick="closeModal()"><span>${matchLabel(x.m)}</span><span class="mu">${x.issues.map(esc).join(' ')}</span></a>`).join('')}</div>
  ${list.length>MAX?`<div class="mu" style="font-size:12px;margin-top:8px">y ${list.length-MAX} más.</div>`:''}
  <div class="mact" style="margin-top:14px"><button class="btn pri" id="pok">Entendido</button></div>`,root=>{root.querySelector('#pok').onclick=()=>closeModal()});
}

/* ---- Avisos no bloqueantes ---- */
function toast(msg,type='info',ms=3500,action){
 const root=document.getElementById('toasts');if(!root)return;
 while(root.children.length>=3)root.firstElementChild.remove(); // máximo 3 avisos a la vez
 const el=document.createElement('div');el.className='toast '+type;el.setAttribute('role',type==='error'?'alert':'status');
 const txt=document.createElement('span');txt.textContent=msg;el.appendChild(txt);
 if(action){const b=document.createElement('button');b.className='tact';b.textContent=action.label;b.onclick=ev=>{ev.stopPropagation();close();action.fn()};el.appendChild(b)}
 root.appendChild(el);
 requestAnimationFrame(()=>el.classList.add('in'));
 const close=()=>{el.classList.remove('in');setTimeout(()=>el.remove(),250)};
 el.onclick=close;if(ms)setTimeout(close,ms);
}

/* ---- Indicador de guardado en el encabezado ---- */
function showSaveStatus(s,info){
 const el=document.getElementById('savest');if(!el)return;
 el.className='savest '+s;el.onclick=null;el.title='';
 if(s==='saving'){el.textContent='Guardando…'}
 else if(s==='saved'){el.textContent='Guardado ✓';clearTimeout(showSaveStatus._t);showSaveStatus._t=setTimeout(()=>{if(Data.status==='saved')el.className='savest idle'},2500)}
 else if(s==='error'){el.textContent='⚠ Sin guardar · Reintentar';el.title=info||'';el.onclick=()=>Data.retry(db);toast(info||'No se pudo guardar.','error',6000)}
 else{el.textContent=''}
}

/* ---- Ventanas (login / confirmación) ---- */
function openModal(html,onMount,cls=''){
 const root=document.getElementById('modal-root');
 root.innerHTML=`<div class="mback" onclick="if(event.target===this)closeModal()"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
 const first=root.querySelector('input,button');if(first)first.focus();
 if(onMount)onMount(root);
}
function closeModal(){const root=document.getElementById('modal-root');root.innerHTML='';if(closeModal._cb){const cb=closeModal._cb;closeModal._cb=null;cb()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.mback'))closeModal()});
function confirmDialog(msg,okLabel='Eliminar'){
 return new Promise(res=>{
  let done=false;const finish=v=>{if(done)return;done=true;res(v)};
  closeModal._cb=()=>finish(false);
  openModal(`<p class="mmsg">${esc(msg)}</p><div class="mact"><button class="btn" id="mno">Cancelar</button><button class="btn danger" id="mok">${esc(okLabel)}</button></div>`,root=>{
   root.querySelector('#mno').onclick=()=>closeModal();
   root.querySelector('#mok').onclick=()=>{closeModal._cb=null;closeModal();finish(true)};
  });
 });
}
function loginDialog(){
 return new Promise(res=>{
  closeModal._cb=()=>res(false);
  openModal(`<h3 class="mtit">Ingresar como editor</h3>
   <form id="lf"><label>Email<input id="le" type="email" autocomplete="username" required></label>
   <label>Contraseña<input id="lp" type="password" autocomplete="current-password" required></label>
   <div class="merr" id="lerr"></div>
   <div class="mact"><button type="button" class="btn" id="lc">Cancelar</button><button type="submit" class="btn pri" id="ls">Ingresar</button></div></form>`,root=>{
   root.querySelector('#lc').onclick=()=>closeModal();
   root.querySelector('#lf').onsubmit=async ev=>{
    ev.preventDefault();
    const btn=root.querySelector('#ls'),err=root.querySelector('#lerr');
    btn.disabled=true;btn.textContent='Ingresando…';err.textContent='';
    const{error}=await sb.auth.signInWithPassword({email:root.querySelector('#le').value.trim(),password:root.querySelector('#lp').value});
    if(error){err.textContent=/invalid/i.test(error.message)?'Email o contraseña incorrectos.':error.message;btn.disabled=false;btn.textContent='Ingresar';return}
    closeModal._cb=null;closeModal();res(true);
   };
  });
 });
}

/* ===== Camisetas =====
   Se cargan desde la tabla "camisetas" (solo lectura por ahora).
   El perfil del equipo muestra las de la temporada más reciente; al tocar una
   se abre la ficha con el detalle, las temporadas anteriores y los títulos. */
const KIT_TIPOS={local:'Local',visita:'Visita',alternativa:'Alternativa',especial:'Especial'};
const KIT_ORD={local:0,visita:1,alternativa:2,especial:3};
function teamKits(tid){
 return (db.camisetas||[]).filter(k=>k.team_id===tid)
  .sort((a,b)=>String(b.temporada).localeCompare(String(a.temporada))||(KIT_ORD[a.tipo]??9)-(KIT_ORD[b.tipo]??9));
}
function kitSeasons(tid){const g={};teamKits(tid).forEach(k=>{(g[k.temporada]=g[k.temporada]||[]).push(k)});return g}
function kitStrip(tid){
 const ks=teamKits(tid);if(!ks.length)return'';
 const cur=ks[0].temporada,list=ks.filter(k=>k.temporada===cur);
 return `<div class="tkits" aria-label="Camisetas ${esc(cur)}">${list.map(k=>`<button class="tkit" onclick="openKits('${tid}','${k.id}')" title="Ver camiseta ${esc((KIT_TIPOS[k.tipo]||k.tipo).toLowerCase())} ${esc(k.temporada)}"><img src="${esc(k.img)}" alt="Camiseta ${esc(KIT_TIPOS[k.tipo]||k.tipo)} ${esc(k.temporada)}" loading="lazy"><span>${esc(KIT_TIPOS[k.tipo]||k.tipo)}</span></button>`).join('')}</div>`;
}
function openKits(tid,kid){
 const ks=teamKits(tid);if(!ks.length)return;
 const k=ks.find(x=>x.id===kid)||ks[0],seasons=kitSeasons(tid),cur=ks[0].temporada;
 const thumb=x=>`<button class="kthumb ${x.id===k.id?'on':''}" onclick="openKits('${tid}','${x.id}')" aria-pressed="${x.id===k.id}"><img src="${esc(x.img)}" alt="" loading="lazy"><span>${esc(KIT_TIPOS[x.tipo]||x.tipo)}</span></button>`;
 const tits=allTitles().filter(x=>x.team_id===tid).sort((a,b)=>String(b.temporada).localeCompare(String(a.temporada)));
 const titleOf=s=>tits.filter(x=>String(x.temporada)===String(s)).map(x=>x.titulo).join(' · ');
 const badge=s=>{const t=titleOf(s);return t?`<span class="klogro">🏆 ${esc(t)}</span>`:''};
 const prev=Object.keys(seasons).filter(s=>s!==cur).sort((a,b)=>b.localeCompare(a));
 const html=`<div class="khead">${crest(tid)}<div><b>${tn(tid)}</b><div class="mu">Camisetas</div></div><button class="kx" onclick="closeModal()" aria-label="Cerrar">✕</button></div>
 <div class="kmain">
  <div class="kvit"><img src="${esc(k.img)}" alt="Camiseta ${esc(KIT_TIPOS[k.tipo]||k.tipo)} ${esc(k.temporada)}"><div class="kplate"><b>${esc(KIT_TIPOS[k.tipo]||k.tipo)}</b><span>Temporada ${esc(k.temporada)}</span></div></div>
  <div class="kinfo">
   <h4>Camiseta ${esc((KIT_TIPOS[k.tipo]||k.tipo).toLowerCase())} ${esc(k.temporada)}</h4>
   ${badge(k.temporada)}
   <dl><dt>Marca</dt><dd>${esc(k.marca||'Por cargar')}</dd><dt>Temporada</dt><dd>${esc(k.temporada)}${k.temporada===cur?' · actual':''}</dd>${k.notas?`<dt>Notas</dt><dd>${esc(k.notas)}</dd>`:''}</dl>
   <div class="ksec">Temporada ${esc(cur)}</div><div class="kthumbs">${seasons[cur].map(thumb).join('')}</div>
  </div>
 </div>
 <div class="ksec">Camisetas anteriores</div>
 ${prev.length?prev.map(s=>`<div class="kprev"><div class="kprevh"><b>${esc(s)}</b>${badge(s)}</div><div class="kthumbs">${seasons[s].map(thumb).join('')}</div></div>`).join(''):'<div class="empty">Todavía no hay camisetas de temporadas anteriores.</div>'}
 <div class="ksec">Títulos</div>
 ${tits.length?tits.map(x=>`<div class="ktit">🏆 <b>${esc(x.temporada)}</b> · ${esc(x.titulo)}</div>`).join(''):'<div class="empty">Sin títulos registrados.</div>'}`;
 openModal(html,null,'kitm');
}

/* Títulos bajo el nombre del equipo: agrupa el mismo título ganado varias veces. */
function titleLine(tid){
 const ts=allTitles().filter(x=>x.team_id===tid);if(!ts.length)return'';
 const g={};ts.forEach(x=>(g[x.titulo]=g[x.titulo]||[]).push(String(x.temporada)));
 const rows=Object.entries(g).map(([t,ys])=>{ys.sort((a,b)=>b.localeCompare(a));return{t,ys}})
  .sort((x,y)=>y.ys[0].localeCompare(x.ys[0]));
 return rows.map(({t,ys})=>`<div class="ttits" title="${esc(t)}"><span class="tico">🏆</span>${ys.length>1?ys.length+'× ':''}${esc(t.replace(/^Campe[oó]n\s+/i,''))} ${esc(ys.join(', '))}</div>`).join('');
}

/* ---- Datos de la fecha: frases generadas solas a partir de los resultados de liga ----
   Se calculan en el navegador cada vez que se abre la página, así que cambian con cada resultado.
   Cada dato tiene un puntaje (qué tan llamativo es); la portada muestra una mezcla de los mejores.
   Si la racha es la mejor (o peor) de la temporada, o supera el archivo histórico (tabla "records"),
   se agrega ese logro a la frase. */
const REC_TXT={ // [cómo se nombra el récord, si es "bueno"]
 invicto:['la racha invicta más larga',1],victorias:['la racha de victorias más larga',1],valla:['la racha de vallas invictas más larga',1],
 marca:['la racha marcando más larga',1],goleador:['la racha goleadora más larga',1],
 derrotas:['la peor racha de derrotas',0],singanar:['la peor racha sin ganar',0],sinmarcar:['la peor sequía goleadora',0],goleada:['la goleada más amplia',1]};
function recNote(dv,tipo,cur,tid,pid,hasta,cut){
 const sb=seasonBests(dv)[tipo],h=historicBest(dv,tipo),nm=REC_TXT[tipo][0];
 if(!sb)return null;
 const who=b=>esc(b.player_id?(anyP(b.player_id)?.name||b.nombre||''):(T(b.team_id)?.name||b.nombre||''));
 const span=b=>b.desde===b.hasta?`F${b.hasta}`:`F${b.desde}–F${b.hasta}`;
 if(!cut&&cur===sb.valor-1&&cur>=3&&tipo!=='goleada')return{txt:`a uno de igualar ${nm} de la temporada (${who(sb)}, ${span(sb)})`,bonus:3};
 if(cur<sb.valor)return null;
 const mine=sb.team_id===tid&&(sb.player_id||null)===(pid||null)&&sb.hasta===hasta;
 if(h&&cur>h.valor)return{txt:`${nm} en la historia de la ${DIVS[dv]}`,bonus:12};
 if(h&&cur===h.valor)return{txt:`iguala el récord histórico de la ${DIVS[dv]} (${esc(h.nombre||tn(h.team_id))}, ${h.temporada})`,bonus:9};
 return mine?{txt:`${nm} de la temporada`,bonus:5}:{txt:`iguala ${nm} de la temporada (${who(sb)}, ${span(sb)})`,bonus:4};
}
function insights(dv){
 const out=[],B=x=>`<b>${x}</b>`,tl=id=>`<a href="#/equipos?team=${id}">${tn(id)}</a>`;
 const add=(tid,sc,tone,kind,txt,note)=>out.push({tid,sc:sc+(note?note.bonus:0),tone,kind,txt:txt+(note?`: <span class="insr">${note.txt}</span>`:'')});
 const R=teamRuns(dv);if(!R.length)return out;
 const fin=db.matches.filter(m=>m.div===dv&&m.status==='fin');if(!fin.length)return out;
 const lr=Math.max(...fin.map(m=>m.round));
 R.forEach(({tid,cur,cut,seq,ms,last,prevLast,opp})=>{
  // Rachas cortadas en la última fecha jugada
  if(last===lr&&opp){const cn=(k,v)=>recNote(dv,k,v,tid,null,prevLast,true);
   const gk=db.players.filter(p=>p.team===tid&&p.position==='POR'),gkn=gk.length===1?` (${B(esc(gk[0].name))})`:'';
   if(cut.invicto>=6)add(opp,cut.invicto*1.8,'neu','cut',`${tl(opp)} cortó la racha de ${B(cut.invicto+' partidos sin perder')} de ${tl(tid)}`,cn('invicto',cut.invicto));
   else if(cut.victorias>=4)add(opp,cut.victorias*2.2,'neu','cut',`${tl(opp)} frenó la racha de ${B(cut.victorias+' victorias seguidas')} de ${tl(tid)}`,cn('victorias',cut.victorias));
   if(cut.valla>=4)add(tid,cut.valla*1.8,'neu','cut',`${tl(tid)}${gkn} recibió su primer gol tras ${B(cut.valla+' partidos con la valla invicta')}`,cn('valla',cut.valla));
   if(cut.marca>=7)add(tid,cut.marca*1.3,'neu','cut',`${tl(tid)} se quedó sin marcar tras ${B(cut.marca+' partidos seguidos anotando')}`,cn('marca',cut.marca));
   if(cut.singanar>=6)add(tid,cut.singanar*1.6,'up','cut',`${tl(tid)} volvió a ganar después de ${B(cut.singanar+' partidos')}`,cn('singanar',cut.singanar));
   else if(cut.derrotas>=4)add(tid,cut.derrotas*2,'up','cut',`${tl(tid)} cortó una racha de ${B(cut.derrotas+' derrotas seguidas')}`,cn('derrotas',cut.derrotas));
   if(cut.sinmarcar>=4)add(tid,cut.sinmarcar*1.8,'up','cut',`${tl(tid)} volvió a marcar después de ${B(cut.sinmarcar+' partidos')}`,cn('sinmarcar',cut.sinmarcar));
  }
  if(seq.length<3)return;
  const{victorias:gana,invicto:inv,derrotas:pierde,singanar:sing,valla,sinmarcar:sinm,marca}=cur;
  const gf5=seq.slice(-5).reduce((s,x)=>s+x.f,0),note=(k,v)=>recNote(dv,k,v,tid,null,last);
  if(gana>=3)add(tid,gana*3+(inv-gana)*.8,'up','victorias',`${tl(tid)} encadena ${B(gana+' victorias seguidas')}${inv>gana+1?` y suma ${B(inv+' sin perder')}`:''}`,note('victorias',gana)||(inv>gana+1?note('invicto',inv):null));
  else if(inv>=4)add(tid,inv*1.6,'up','invicto',`${tl(tid)} suma ${B(inv+' partidos sin perder')}`,note('invicto',inv));
  if(valla>=3){const gk=db.players.filter(p=>p.team===tid&&p.position==='POR');
   add(tid,valla*2.6,'up','valla',`${tl(tid)} lleva ${B(valla+' partidos con la valla invicta')}${gk.length===1?`, con ${B(esc(gk[0].name))} en el arco`:''}`,note('valla',valla))}
  if(marca>=6)add(tid,marca*1.2,'up','marca',`${tl(tid)} marcó en sus ${B('últimos '+marca+' partidos')}`,note('marca',marca));
  if(gf5>=10)add(tid,gf5,'up','gf5',`${tl(tid)}, delantera encendida: ${B(gf5+' goles en los últimos 5 partidos')}`);
  if(pierde>=3){const big=sing>pierde+2;
   add(tid,pierde*2.6+(sing-pierde)*.8,'down','derrotas',big?`${tl(tid)} no gana hace ${B(sing+' partidos')} y viene de ${B(pierde+' derrotas seguidas')}`:`${tl(tid)} no levanta: ${B(pierde+' derrotas seguidas')}`,big?note('singanar',sing):note('derrotas',pierde))}
  else if(sing>=5)add(tid,sing*1.3,'down','singanar',`${tl(tid)} no gana hace ${B(sing+' partidos')}`,note('singanar',sing));
  if(sinm>=3)add(tid,sinm*2.6,'down','sinmarcar',`${tl(tid)} lleva ${B(sinm+' partidos sin marcar')}`,note('sinmarcar',sinm));
  // Jugadores del equipo: goles y MVP en sus últimos partidos de liga
  const last5=ms.slice(-5),pids=new Set();ms.forEach(m=>(m.ev||[]).forEach(e=>{if(e.t==='G'||e.t==='M')if(anyP(e.p)?.team===tid)pids.add(e.p)}));
  pids.forEach(pid=>{
   const p=anyP(pid),has=(m,k)=>(m.ev||[]).some(e=>e.p===pid&&e.t===k);
   const g5=last5.reduce((s,m)=>s+(m.ev||[]).filter(e=>e.p===pid&&e.t==='G').length,0);
   const seguidos=runEnd(ms,m=>has(m,'G')),mvps=runEnd(ms,m=>has(m,'M'));
   const who=`${B(esc(p.name))} <span class="mu">(${tn(tid)})</span>`;
   if(seguidos>=3)add(tid,seguidos*2.6,'up','goleador',`${who} marcó en ${B(seguidos+' partidos seguidos')}`,recNote(dv,'goleador',seguidos,tid,pid,last));
   else if(g5>=4)add(tid,g5*2,'up','g5',`${who} lleva ${B(g5+' goles en los últimos 5 partidos')}`);
   if(mvps>=2)add(tid,mvps*3,'up','mvp',`${who} fue MVP en ${B(mvps+' partidos seguidos')}`);
  });
 });
 // La fecha más reciente: goleada
 const rm=fin.filter(m=>m.round===lr);
 const gol=rm.slice().sort((a,b)=>Math.abs(b.hg-b.ag)-Math.abs(a.hg-a.ag)||(b.hg+b.ag)-(a.hg+a.ag))[0];
 if(gol&&Math.abs(gol.hg-gol.ag)>=3){const w=gol.hg>gol.ag?gol.home:gol.away,mg=Math.abs(gol.hg-gol.ag);
  add(w,mg*2.2,'neu','goleada',`Goleada de la Fecha ${lr}: ${tl(gol.home)} ${B(gol.hg+'-'+gol.ag)} ${tl(gol.away)}`,recNote(dv,'goleada',mg,w,null,lr))}
 // Cara a cara de la próxima fecha: nunca le ganó, nunca le marcó, racha en el cruce
 const nx=db.matches.filter(m=>m.div===dv&&m.status!=='fin').sort((a,b)=>a.round-b.round),nr=nx[0]?.round;
 nx.filter(m=>m.round===nr).forEach(m=>{const f=h2hFact(m.home,m.away);if(f)add(f.tid,f.sc,'neu','h2h',`Fecha ${nr}: ${f.txt}`)});
 nx.filter(m=>m.round===nr).forEach((m,i)=>scenarios(m).forEach((x,j)=>add(x.tid,x.sc,x.k==='releg'?'down':'up','esc'+i+j,`Fecha ${nr}: ${x.txt}.`)));
 // Líder: ventaja sobre el 2º (si el título no está definido)
 const st=standings(dv),cl=clinches(dv);
 if(st.length>1&&!(cl[st[0].id]||[]).includes('champ')){const d=st[0].pts-st[1].pts;if(d>=4)add(st[0].id,d*1.1,'neu','lider',`${tl(st[0].id)} le saca ${B(d+' puntos')} al segundo`)}
 return out;
}
/* Elige qué mostrar: los más llamativos, con algo de azar para que cada visita varíe,
   como máximo un dato por equipo, 2 del mismo tipo, y mezclando buenas y malas noticias. */
function pickInsights(list,n){
 const r=list.map(x=>({...x,k:x.sc*(.65+Math.random()*.7)})).sort((a,b)=>b.k-a.k);
 const out=[],used=new Set();
 for(const x of r){if(out.length>=n)break;if(used.has(x.tid))continue;
  if(out.filter(o=>o.kind===x.kind).length>=2)continue;
  if(out.length===n-1&&!out.some(o=>o.tone==='down')&&x.tone!=='down'){const d=r.find(o=>o.tone==='down'&&!used.has(o.tid));if(d){out.push(d);break}}
  out.push(x);used.add(x.tid)}
 return out.sort((a,b)=>b.sc-a.sc);
}
const insightRow=x=>`<div class="ins ${x.tone}">${crest(x.tid)}<span class="inst">${x.txt}</span></div>`;
function insightsBox(dv){
 const xs=pickInsights(insights(dv),5);if(!xs.length)return'';
 return `<div class="box"><h3>Datos de la fecha<span>${DIVS[dv]} · se actualiza con cada resultado</span></h3>${xs.map(insightRow).join('')}</div>`;
}
function teamInsightsBox(tid){
 const t=T(tid);if(!t)return'';
 const xs=insights(t.div).filter(x=>x.tid===tid).sort((a,b)=>b.sc-a.sc).slice(0,3);if(!xs.length)return'';
 return `<div class="box"><h3>Datos del momento</h3>${xs.map(insightRow).join('')}</div>`;
}

/* ---- Récords: perfil del equipo y página propia ----
   La temporada actual se calcula en vivo; las anteriores salen del archivo (tabla "records"). */
const REC_ORD=['invicto','victorias','valla','marca','goleador','goleada','derrotas','singanar','sinmarcar'];
const REC_LBL={invicto:'Racha invicta más larga',victorias:'Más victorias seguidas',valla:'Más vallas invictas seguidas',marca:'Más partidos seguidos marcando',
 goleador:'Más partidos seguidos con gol (jugador)',goleada:'Goleada más amplia',derrotas:'Más derrotas seguidas',singanar:'Más partidos sin ganar',sinmarcar:'Más partidos sin marcar'};
const recGood=k=>!!REC_TXT[k][1];
const recSpan=r=>r.desde==null?'':(r.desde===r.hasta?`Fecha ${r.hasta}`:`Fechas ${r.desde}–${r.hasta}`);
const recVal=r=>r.tipo==='goleada'?esc(((r.detalle||'').match(/\d+-\d+/)||['+'+r.valor])[0]):r.tipo==='victorias'?`${r.valor} victorias`:r.tipo==='derrotas'?`${r.valor} derrotas`:`${r.valor} partido${r.valor===1?'':'s'}`;
const recRival=r=>{const m=(r.detalle||'').match(/^(.*?)\s\d+-\d+\s(.*)$/);if(!m)return'';const tn0=T(r.team_id)?.name||r.nombre;return` <span class="mu">vs ${esc(m[1]===tn0?m[2]:m[1])}</span>`};
const recWho=r=>r.tipo==='goleada'?`<a href="#/equipos?team=${r.team_id}">${tn(r.team_id)}</a>${recRival(r)}`:r.player_id?`<b>${esc(anyP(r.player_id)?.name||r.nombre||'')}</b> <span class="mu">(${tn(r.team_id)})</span>`:T(r.team_id)?`<a href="#/equipos?team=${r.team_id}">${tn(r.team_id)}</a>`:`<span>${esc(r.nombre||'')}</span> <span class="mu">(ya no compite)</span>`;
/* Todos los récords: temporadas archivadas + la actual en vivo (reemplaza a la archivada de este año). */
function allRecords(){
 const y=curYear(),live=[];
 Object.keys(DIVS).forEach(dv=>Object.values(seasonBests(dv)).forEach(b=>live.push({...b,div:dv,temporada:y,nombre:b.nombre||T(b.team_id)?.name})));
 return[...(db.records||[]).filter(r=>r.temporada!==y),...live];
}
function teamRecordsBox(tid){
 const t=T(tid);if(!t)return'';
 const rs=allRecords().filter(r=>r.team_id===tid).sort((a,b)=>b.temporada-a.temporada||REC_ORD.indexOf(a.tipo)-REC_ORD.indexOf(b.tipo));
 if(!rs.length)return'';
 return `<div class="box"><h3>Récords<span><a href="#/records?div=${t.div}">Ver todos</a></span></h3>${rs.map(r=>`<div class="ins ${recGood(r.tipo)?'up':'down'}"><span class="inst">${REC_LBL[r.tipo]} de la ${DIVS[r.div]} ${r.temporada}: <b>${recVal(r)}</b>${r.player_id?` · ${esc(anyP(r.player_id)?.name||r.nombre||'')}`:''} <span class="mu">${recSpan(r)}</span></span></div>`).join('')}</div>`;
}
function recordsView(){
 const dv=S.div,y=curYear(),all=allRecords().filter(r=>r.div===dv);
 const years=[...new Set(all.map(r=>r.temporada))].sort((a,b)=>b-a);
 const sy=years.includes(S.recYear)?S.recYear:years[0];
 const hist={};all.forEach(r=>{const h=hist[r.tipo];if(!h||r.valor>h.valor||(r.valor===h.valor&&r.temporada<h.temporada))hist[r.tipo]=r});
 const row=(r,showY)=>`<div class="rec ${recGood(r.tipo)?'up':'down'}"><div class="recl">${REC_LBL[r.tipo]}</div><div class="recb"><span class="recw">${T(r.team_id)?crest(r.team_id):crestByName(r.nombre)}<span>${recWho(r)}</span></span><span class="recv"><b>${recVal(r)}</b><span class="mu">${showY?r.temporada+' · ':''}${recSpan(r)}</span></span></div></div>`;
 const table=(list,showY)=>REC_ORD.map(k=>list.find(r=>r.tipo===k)).filter(Boolean).map(r=>row(r,showY)).join('');
 const seasonList=all.filter(r=>r.temporada===sy);
 return seg()+`<div class="box"><h3>Récords históricos<span>${DIVS[dv]} · ${years.length} temporada${years.length===1?'':'s'} archivada${years.length===1?'':'s'}</span></h3>${table(REC_ORD.map(k=>hist[k]).filter(Boolean),true)}
  <div class="lg">La mejor (o peor) marca de todas las temporadas cargadas. Las rachas cuentan solo partidos de liga. En empate se queda quien la logró primero.</div></div>
  ${allTimeScorersBox(dv)}
  <div class="box"><h3>Temporada ${sy}${sy===y?' (en curso)':''}<span>${years.length>1?years.map(x=>`<button class="chip ${x===sy?'on':''}" onclick="go('records',{recYear:${x}})">${x}</button>`).join(''):''}</span></h3>${table(seasonList,false)}
  ${sy===y?'<div class="lg">Se actualiza con cada resultado.</div>':''}</div>`;
}
