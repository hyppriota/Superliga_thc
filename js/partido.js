/* ---- Trayectoria del equipo y ficha del partido ----
   Todo se arma con lo que ya tiene la página: archivo histórico, títulos, tabla y copa actuales. */

const FASE_NOM={'16AVOS':'Dieciseisavos',OCTAVOS:'Octavos',CUARTOS:'Cuartos',SEMIFINAL:'Semifinal',FINAL:'Final'};
/* Hasta dónde llegó un equipo en la copa: lista de {fase} de sus partidos. */
function copaReach(fases,champ){
 if(champ)return{txt:'Campeón',k:'gold'};
 if(!fases.length)return null;
 const f=fases.sort((a,b)=>(FASE_ORD[b]||0)-(FASE_ORD[a]||0))[0];
 return f==='FINAL'?{txt:'Subcampeón',k:''}:{txt:'Eliminado en '+(FASE_NOM[f]||f).toLowerCase(),k:''};
}
function teamTrajectory(tid){
 const t=T(tid),yr=curYear(),Y={};
 const at=y=>Y[y]||(Y[y]={y,liga:null,copa:null,titles:[]});
 allTitles().filter(x=>x.team_id===tid).forEach(x=>at(+x.temporada).titles.push(x.titulo));
 HIST.tabla.filter(r=>r.team_id===tid).forEach(r=>at(r.temporada).liga={div:r.div,pos:r.pos});
 if(yr!=null){const st=standings(t.div),p=st.findIndex(r=>r.id===tid)+1;at(yr).liga={div:t.div,pos:p,cur:true}}
 // liga ganada sin tabla (años viejos): solo el título
 Object.values(Y).forEach(e=>{if(!e.liga){const c=e.titles.find(x=>/SuperLiga/.test(x));if(c)e.liga={div:/SuperLiga 2/.test(c)?'sl2':'thc',pos:1,only:true}}});
 // copa: archivo + temporada actual
 const cf={};HIST.copa.filter(r=>r.local_id===tid||r.visita_id===tid).forEach(r=>(cf[r.temporada]=cf[r.temporada]||[]).push(r.fase));
 if(yr!=null){const cur=(db.cup||[]).filter(m=>m.home===tid||m.away===tid).map(m=>m.fase);if(cur.length)cf[yr]=cur}
 Object.entries(cf).forEach(([y,f])=>{const e=at(+y);e.copa=copaReach(f,e.titles.some(x=>/Copa/.test(x)))});
 Object.values(Y).forEach(e=>{if(!e.copa&&e.titles.some(x=>/Copa/.test(x)))e.copa={txt:'Campeón',k:'gold'}});
 // ascensos desde (o descensos a) las ligas regionales: tabla "movimientos"
 (HIST.mov||[]).filter(x=>x.team_id===tid).forEach(x=>at(x.temporada).reg={tipo:x.tipo,detalle:x.detalle});
 // ascensos y descensos: la liga del año siguiente
 const L=Object.values(Y).sort((a,b)=>a.y-b.y);
 L.forEach(e=>{const n=Y[e.y+1];if(e.liga&&n?.liga&&!e.liga.only&&!n.liga.only&&n.liga.div!==e.liga.div)e.move=n.liga.div==='thc'?'up':'down'});
 return L;
}
function teamTrajectoryBox(tid){
 if(!HIST.loaded){loadHist();return''}
 const L=teamTrajectory(tid).filter(e=>e.liga||e.copa||e.reg);if(L.length<2&&!L.some(e=>e.titles.length||e.reg))return'';
 const ligaTxt=e=>{const l=e.liga;if(!l)return'';
  const champ=e.titles.some(x=>x===COMP_TIT[l.div]);
  const tag=l.cur?(champ?'Campeón':'En curso'):champ?'Campeón':e.move==='up'?'Ascenso':e.move==='down'?'Descenso':'';
  return `<div><b>${DIVS[l.div]}</b> · ${l.only?'Campeón':l.pos+'º'}${tag&&!l.only?` <span class="tjt ${champ?'gold':e.move||''}">${tag}</span>`:''}</div>`};
 const copaTxt=e=>e.copa?`<div><b>Copa THC</b> · ${e.copa.txt}${e.copa.k==='gold'?' <span class="tjt gold">Campeón</span>':''}</div>`.replace(' · Campeón <span','<span'):'';
 const regTxt=e=>!e.reg?'':e.reg.tipo==='ascenso_regional'
  ?`<div class="mu" style="font-size:12px"><span class="tjt up" style="margin:0 4px 0 0">Ascenso</span>Subió desde la liga regional${e.reg.detalle?' de '+esc(e.reg.detalle):''} · primer año en SuperLiga 2</div>`
  :`<div class="mu" style="font-size:12px"><span class="tjt down" style="margin:0 4px 0 0">Descenso</span>Bajó a la liga regional${e.reg.detalle?' de '+esc(e.reg.detalle):''}</div>`;
 const dot=e=>e.titles.length?'gold':e.liga?.cur?'cur':(e.move==='up'||e.reg?.tipo==='ascenso_regional')?'up':(e.move==='down'||e.reg?.tipo==='descenso_regional')?'down':'';
 const rows=L.map(e=>`<div class="tj ${dot(e)}"><div class="ty">${e.y}</div><div class="td">${ligaTxt(e)}${regTxt(e)}${copaTxt(e)}</div></div>`).join('');
 return `<div class="box"><h3>Trayectoria<span>${L.length} temporada${L.length===1?'':'s'} registrada${L.length===1?'':'s'}</span></h3><div class="tjw">${rows}</div><div class="lg">Liga y Copa THC por temporada. Ascensos, descensos y títulos se marcan solos.</div></div>`;
}

/* ---- Ficha del partido (#/partido?id=…) ---- */
function findMatch(id){
 const m=db.matches.find(x=>x.id===id);if(m)return{...m,cup:false};
 const c=(db.cup||[]).find(x=>x.id===id);return c?{...c,cup:true}:null;
}
function goPartido(id){go('partido',{mid:id})}
const fchip=(r,m)=>`<a class="fm ${r}" href="#/partido?id=${m.id}" title="${tn(m.home)} ${m.hg}-${m.ag} ${tn(m.away)}">${r}</a>`;
function partidoView(){
 const m=findMatch(S.mid);if(!m)return'<div class="seg"><button onclick="goBack()">← Volver</button></div><div class="empty">No encontré ese partido.</div>';
 const a=m.home,b=m.away,fin=m.status==='fin',live=m.status==='vivo';
 const comp=m.cup?`Copa THC · ${FASE_NOM[m.fase]||m.fase}${m.leg===2?' · Vuelta':m.leg===3?' · Tercer partido':cupLeg(m.llave,2)?' · Ida':''}`:`${DIVS[m.div]} · Fecha ${m.round}`;
 const st=!m.cup?standings(m.div,fin?m.round:undefined):[],pos=id=>st.findIndex(r=>r.id===id)+1,pts=id=>st.find(r=>r.id===id)?.pts;
 const side=id=>`<div><a href="#/equipos?team=${id}">${crest(id)}</a><a href="#/equipos?team=${id}"><b>${tn(id)}</b></a>${!m.cup&&pos(id)?`<span class="mu">${pos(id)}º · ${pts(id)} pts</span>`:''}</div>`;
 const mid=fin||live?`<div class="pvs">${m.hg} - ${m.ag}</div><span class="mu">${fin?'Final':'En juego'}${m.pl!=null&&m.pv!=null?` · penales ${m.pl}-${m.pv}`:''}</span>`:`<div class="pvs vs">vs</div><span class="mu">${esc(m.time||'Por jugar')}</span>`;
 let h=`<div class="seg"><button onclick="goBack()">← Volver</button></div><div class="box"><h3>${esc(comp)}<span>${fin?'Resultado':live?'En vivo':'Previa'}</span></h3>
  <div class="pv">${side(a)}<div class="pvm">${mid}</div>${side(b)}</div>
  <div class="ven">🏟 ${esc(T(a)?.stadium||'Estadio por confirmar')}${T(a)?.dt||T(b)?.dt?` · DT ${esc(T(a)?.dt||'—')} vs ${esc(T(b)?.dt||'—')}`:''}</div>`;
 // Eventos (jugado o en juego)
 if(fin||live){
  const ev=m.ev||[],who=e=>e.t==='OG'?e.team:anyP(e.p)?.team;
  const col=id=>{const g=ev.filter(e=>(e.t==='G'||e.t==='OG')&&who(e)===id).map(e=>e.t==='OG'?'<div class="og">⚽ Autogol</div>':`<div>⚽ ${PN(e.p)}</div>`);
   const c=ev.filter(e=>(e.t==='Y'||e.t==='R')&&who(e)===id).map(e=>`<div>${ICON[e.t]} ${PN(e.p)}</div>`);return g.join('')+c.join('')};
  const mv=ev.find(e=>e.t==='M');
  if(ev.length)h+=`<div class="leg">Eventos</div><div class="pev"><div>${col(a)}</div><div class="r">${col(b)}</div></div>${mv?`<div class="rw" style="justify-content:center"><span>🏅 MVP: <b>${PN(mv.p)}</b> <span class="mu">${tn(anyP(mv.p)?.team)}</span></span></div>`:''}`;
  else h+=`<div class="empty" style="padding:10px">Sin eventos cargados.</div>`;
 }
 // Qué está en juego (liga, por jugar)
 if(!m.cup&&!fin&&st.length){
  const n=st.length,R=RELEG[m.div]||0,UP=m.div==='sl2'?2:0,cl=clinches(m.div),out=[];
  [a,b].forEach(id=>{const p=pos(id),P=pts(id),tags=cl[id]||[];
   if(tags.includes('champ'))out.push(`<b>${tn(id)}</b> ya es campeón.`);
   else if(p===1)out.push(`<b>${tn(id)}</b> es líder, ${P-st[1].pts>0?`con ${P-st[1].pts} punto${P-st[1].pts===1?'':'s'} de ventaja`:'igualado con el segundo'}.`);
   else if(UP&&p<=UP)out.push(`<b>${tn(id)}</b> está en zona de ascenso.`);
   else if(UP&&p===UP+1)out.push(`<b>${tn(id)}</b> está a ${st[UP-1].pts-P} punto${st[UP-1].pts-P===1?'':'s'} de la zona de ascenso.`);
   if(R&&p>n-R){const safe=st[n-R-1];out.push(`<b>${tn(id)}</b> está en zona de descenso, a ${safe.pts-P} punto${safe.pts-P===1?'':'s'} de salir (${tn(safe.id)}, ${n-R}º, tiene ${safe.pts}).`)}
   else if(R&&p<=n-R&&p>1){const first=st[n-R];const d=P-first.pts;if(d<=3)out.push(`<b>${tn(id)}</b> está a ${d} punto${d===1?'':'s'} de la zona de descenso.`)}
   if(p===2||p===3){const o=st.filter(r=>r.pts===P&&r.id!==id);if(o.length)out.push(`<b>${tn(id)}</b> pelea el ${p}º lugar: está igualado en ${P} con ${o.map(r=>tn(r.id)).join(' y ')}.`)}
  });
  if(out.length)h+=`<div class="leg">Qué está en juego</div>${out.map(x=>`<div class="rw"><span>${x}</span></div>`).join('')}`;
 }
 // Forma: últimos 5 antes de este partido
 const prev=id=>teamMatches(id).filter(x=>x.status==='fin'&&x.id!==m.id&&(!fin||byRecent(x,m)>0)).sort(byRecent).slice(0,5).reverse();
 const res=(id,x)=>{const f=x.home===id?x.hg:x.ag,c=x.home===id?x.ag:x.hg;return f>c?'G':f<c?'P':'E'};
 const fa=prev(a),fb=prev(b);
 if(fa.length||fb.length)h+=`<div class="leg">Forma · últimos 5${fin?' antes de este partido':''} (el más reciente a la derecha)</div>
  <div class="rw"><span>${tn(a)}</span><span>${fa.map(x=>fchip(res(a,x),x)).join('')||'<span class="mu">—</span>'}</span></div>
  <div class="rw"><span>${tn(b)}</span><span>${fb.map(x=>fchip(res(b,x),x)).join('')||'<span class="mu">—</span>'}</span></div>`;
 // Cara a cara
 if(HIST.loaded){
  const all=h2hAll(a,b),s=h2hSum(all,a),f=h2hFact(a,b),last=all.find(x=>!(x.year===curYear()&&x.href===`#/fixture?div=${m.div}&round=${m.round}`&&fin));
  h+=`<div class="leg">Cara a cara</div>`;
  if(all.length){
   h+=`<div class="h2s"><div><b>${s.w}</b><span class="mu">${tn(a)}</span></div><div><b>${s.d}</b><span class="mu">Empates</span></div><div><b>${s.l}</b><span class="mu">${tn(b)}</span></div></div>`;
   h+=`<div class="rw"><span>${f?f.txt:`${all.length} partido${all.length===1?'':'s'}, goles ${s.gf}-${s.gc}.`}</span></div>`;
   if(last)h+=`<a class="rw" href="${last.href}" style="color:inherit;text-decoration:none"><span class="mu">Último: ${esc(last.comp)} ${last.year} · ${esc(last.tag)}</span><span>${tn(last.home)} <b>${last.hg}-${last.ag}</b> ${tn(last.away)}</span></a>`;
  }else h+=`<div class="rw"><span class="mu">Primer enfrentamiento registrado.</span></div>`;
  h+=`<a class="vm" href="#/h2h?a=${a}&b=${b}">Ver todos los enfrentamientos</a>`;
 }else loadHist();
 // Goleador de cada lado (de la competición)
 const pool=m.cup?(db.cupPlayers||[]):db.players;
 const top=id=>pool.filter(p=>p.team===id&&p.goals>0).sort((x,y)=>y.goals-x.goals)[0];
 const ta=top(a),tb=top(b);
 if(ta||tb)h+=`<div class="leg">Goleador de cada equipo · ${m.cup?'Copa THC':'liga'}</div><div class="rw"><span>${ta?`⚽ ${esc(ta.name)} <span class="mu">${ta.goals}</span>`:'<span class="mu">—</span>'}</span><span>${tb?`${esc(tb.name)} <span class="mu">${tb.goals}</span> ⚽`:'<span class="mu">—</span>'}</span></div>`;
 // Suspendidos (solo si es el próximo partido de cada equipo)
 if(!fin){
  const isNext=id=>teamMatches(id).filter(x=>x.status!=='fin'&&!!x.cup===!!m.cup).sort((x,y)=>matchRank(x)-matchRank(y))[0]?.id===m.id;
  if(isNext(a)||isNext(b)){const sus=suspendedFor(m).filter(r=>isNext(r.p.team));
   h+=`<div class="leg">Suspendidos</div>${sus.map(r=>`<div class="rw"><span>${esc(r.p.name)} <span class="mu">${tn(r.p.team)}</span></span><span>${suspMotivo(r)}</span></div>`).join('')||'<div class="rw"><span class="mu">Nadie suspendido.</span></div>'}`}
 }
 return h+`</div>`;
}
