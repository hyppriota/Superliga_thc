/* ---- Diseño 2027 ----
   Perfil de equipo: ya es el oficial (equipo27). Las demás pantallas nuevas se prueban con el interruptor.
   Solo se ve con el interruptor encendido (link con v27=1, se recuerda en este navegador).
   Con v27=0, o el botón "Volver al diseño actual", se apaga. En modo edición se usa siempre el diseño actual. */
function v27(){try{return localStorage.getItem('v27')==='1'}catch(e){return false}}
function setV27(on){try{on?localStorage.setItem('v27','1'):localStorage.removeItem('v27')}catch(e){}render()}
const v27bar=()=>`<div class="v27bar"><span><b>Diseño 2027</b> · versión de prueba, solo la ves tú</span><button onclick="setV27(0)">Volver al diseño actual</button></div>`;
function teamColor(t){if(t.color)return t.color;let h=0;for(const c of t.name)h+=c.charCodeAt(0);return`hsl(${h%360},55%,34%)`}
/* Fotos de estadios (en assets/estadios/<id del equipo>.webp). */
const STADIUM_IMG={sl212:'assets/estadios/sl212.webp',sl215:'assets/estadios/sl215.webp',sl22:'assets/estadios/sl22.webp',sl23:'assets/estadios/sl23.webp',sl26:'assets/estadios/sl26.webp',thc1:'assets/estadios/thc1.webp',thc10:'assets/estadios/thc10.webp',thc13:'assets/estadios/thc13.webp',thc14:'assets/estadios/thc14.webp',thc15:'assets/estadios/thc15.webp',thc16:'assets/estadios/thc16.webp',thc2:'assets/estadios/thc2.webp',thc3:'assets/estadios/thc3.webp',thc4:'assets/estadios/thc4.webp',thc5:'assets/estadios/thc5.webp',thc9:'assets/estadios/thc9.webp'};
const stadiumImg=id=>STADIUM_IMG[id]?`<img class="v27simg" src="${STADIUM_IMG[id]}" alt="Estadio ${esc(T(id)?.stadium||'')}" loading="lazy">`:'';
/* ¿Color claro? (para usar texto oscuro encima) */
function isLight(c){const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return false;const n=parseInt(m[1],16),r=n>>16,g=n>>8&255,b=n&255;return (0.299*r+0.587*g+0.114*b)>165}
const chipRes=(r,txt)=>`<span class="v27r ${r}">${txt}</span>`;

function equipo27(t){
 const all=teamMatches(t.id),next=all.filter(m=>m.status!=='fin').sort((a,b)=>matchRank(a)-matchRank(b)),last=all.filter(m=>m.status==='fin').sort(byRecent);
 const st=standings(t.div),i=st.findIndex(r=>r.id===t.id),pos=i+1,me=st[i]||{pts:0,pj:0,g:0,gf:0};
 const prev=posMoves(t.div)[t.id],mv=prev?prev-pos:0;
 const res=m=>{const f=m.home===t.id?m.hg:m.ag,c=m.home===t.id?m.ag:m.hg;return f>c?'G':f<c?'P':'E'};
 const riv=m=>m.home===t.id?m.away:m.home,lv=m=>m.home===t.id?'L':'V',lab=m=>m.cup?(FASE_NOM[m.fase]||m.fase):'Fecha '+m.round;
 const pl=db.players.filter(p=>p.team===t.id);
 const topBy=k=>pl.filter(p=>tot(p,k)>0).sort((a,b)=>tot(b,k)-tot(a,k)||a.name.localeCompare(b.name));
 const lead=k=>{const L=topBy(k);if(!L.length)return null;const v=tot(L[0],k);return{names:L.filter(p=>tot(p,k)===v).map(p=>p.name),v}};
 const ini=n=>n.replace(/\./g,'').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
 const col=teamColor(t);
 // Encabezado
 let h=`<section class="v27hero${isLight(col)?' light':''} strong" style="--tc:${col};--tc2:${t.color2||col}${t.color3?`;--tc3:${t.color3}`:''}">${t.color3?'<i class="v27c3"></i>':''}
  <div class="v27crest">${crest(t.id)}</div>
  <div class="v27id"><span class="v27sub">${esc(t.fed||DIVS[t.div])}${t.stadium?' · '+esc(t.stadium):''}</span><h1>${esc(t.name)}</h1>
   ${t.dt?`<span class="v27sub">Entrenador</span><b>${esc(t.dt)}</b>`:''}${titleLine(t.id)}</div>
  ${kitStrip(t.id)?`<div class="v27kits">${kitStrip(t.id)}</div>`:''}
  <dl class="v27stats"><dt>Posición</dt><dd>${pos}º</dd><dt>Partidos</dt><dd>${me.pj}</dd><dt>Victorias</dt><dd>${me.g}</dd><dt>Goles</dt><dd>${me.gf}</dd></dl>
 </section>`;
 // Próximo partido · forma · clasificación
 const nm=next[0];
 const nmBox=nm?`<a class="v27next" href="#/partido?id=${nm.id}"><span class="v27vs">${tn(nm.home)} ${crest(nm.home)}<b>vs</b>${crest(nm.away)} ${tn(nm.away)}</span><span class="mu">${nm.cup?'Copa THC':DIVS[nm.div]} · ${lab(nm)} · ${esc(T(nm.home)?.stadium||'Estadio por confirmar')}</span></a>`:'<div class="empty">Sin partidos programados.</div>';
 const f5=last.slice(0,5).reverse();
 const forma=f5.map(m=>`<a class="v27fm" href="#/partido?id=${m.id}"><span class="mu">${lab(m)}</span>${crest(riv(m))}<span class="v27fmn">${tn(riv(m))} (${lv(m)})</span>${chipRes(res(m),`${m.hg}-${m.ag}`)}</a>`).join('')||'<div class="empty">Todavía no jugó.</div>';
 const d=i>0?st[i-1].pts-me.pts:0,gap=i>0?(d?`a ${d} del ${i}º`:`igualado con el ${i}º`):st[1]?(me.pts-st[1].pts?`${me.pts-st[1].pts} sobre ${tn(st[1].id)}`:`igualado con ${tn(st[1].id)}`):'';
 if(edit)h+=`<div class="box v27c v27edit"><h3>Editar equipo</h3>
  <div class="rw"><span class="mu">DT</span><input value="${esc(t.dt||'')}" placeholder="DT" onchange="setTF('${t.id}','dt',this.value)"></div>
  <div class="rw"><span class="mu">Estadio</span><input value="${esc(t.stadium||'')}" placeholder="Estadio" onchange="setTF('${t.id}','stadium',this.value)"></div>
  <div class="rw"><span class="mu">Colores</span><span style="display:flex;gap:8px;align-items:center"><input type="color" value="${esc(t.color||'#0f1b2d')}" onchange="setTF('${t.id}','color',this.value)" aria-label="Color principal del equipo"><span class="mu" style="font-size:12px">principal</span><input type="color" value="${esc(t.color2||t.color||'#0f1b2d')}" onchange="setTF('${t.id}','color2',this.value)" aria-label="Color secundario del equipo"><span class="mu" style="font-size:12px">secundario</span></span></div>
  <div class="lg">Solo lo ven los editores. La posición, el capitán y quitar jugadores están en el plantel, más abajo.</div></div>`;
 h+=`<div id="v27-res" class="v27ins">${teamInsightsBox(t.id)}</div>`;
 h+=`<div class="v27row">
  <div class="box v27c" style="flex:1 1 260px"><h3>Próximo partido</h3>${nmBox}</div>
  <div class="box v27c" style="flex:2 1 420px"><h3>Forma del equipo<span>últimos 5</span></h3><div class="v27fms">${forma}</div></div>
  <div class="box v27c" style="flex:1 1 200px"><h3>Clasificación<span><a href="#/tablas?div=${t.div}">Tabla →</a></span></h3><div class="v27pos"><b>${pos}º</b><span class="mu">${me.pts} pts${gap?' · '+gap:''}</span><span class="mu">${mv>0?`Subió ${mv} desde la fecha anterior`:mv<0?`Bajó ${-mv} desde la fecha anterior`:'Igual que la fecha anterior'}</span>${clinchTag(clinches(t.div)[t.id]||[])}</div></div>
 </div>`;
 // Tarjetas: goleador · MVP · asistencias
 const card=(lbl,L,dark=true)=>`<div class="v27aw${dark?'':' soft'}"><span class="v27av">${crest(t.id)}</span><div><span class="v27awl">${lbl}</span><b>${L?esc(L.names.join(' · ')):'Sin datos'}</b></div>${L?`<strong>${L.v}</strong>`:''}</div>`;
 h+=`<div class="v27row">${card('Máximo goleador',lead('goals'))}${card('Más MVP',lead('mvp'))}${asistOn()?card('Más asistencias',lead('ast')):`<div class="v27aw soft"><span class="v27av">${crest(t.id)}</span><div><span class="v27awl">Más asistencias</span><b>Desde la temporada 2027</b></div></div>`}</div>`;
 // Partidos
 const prow=m=>`<tr><td>${lab(m)}</td><td class="c">${lv(m)}</td><td><a href="#/equipos?team=${riv(m)}" class="v27t">${crest(riv(m))}${tn(riv(m))}</a></td><td class="mu hm">${esc(T(m.home)?.stadium||'—')}</td></tr>`;
 const rrow=m=>`<tr><td>${lab(m)}</td><td class="c">${lv(m)}</td><td><a href="#/equipos?team=${riv(m)}" class="v27t">${crest(riv(m))}${tn(riv(m))}</a></td><td class="r"><a href="#/partido?id=${m.id}" class="v27s ${res(m)}">${m.hg}-${m.ag}</a></td></tr>`;
 const mini=(lbl,k)=>{const L=topBy(k).slice(0,5);return `<div class="v27mini"><table><tr><th>${lbl}</th><th class="r"></th></tr>${L.map(p=>`<tr><td>${esc(p.name)}</td><td class="r"><b>${tot(p,k)}</b></td></tr>`).join('')||'<tr><td class="mu">Sin datos</td><td></td></tr>'}</table></div>`};
 h+=`<div class="v27row" id="v27-par" style="align-items:flex-start">
  <div style="flex:1 1 340px;min-width:0;display:flex;flex-direction:column;gap:12px">
   <div class="box v27c"><h3>Próximos partidos</h3><table class="v27tb"><tr><th>Fecha</th><th class="c">L/V</th><th>Rival</th><th class="hm">Estadio</th></tr>${next.slice(0,5).map(prow).join('')||'<tr><td colspan="4" class="mu">Sin partidos programados.</td></tr>'}</table></div>
   <div class="box v27c"><h3>Resultados<span>${last.length} jugados</span></h3><table class="v27tb"><tr><th>Fecha</th><th class="c">L/V</th><th>Rival</th><th class="r">Res</th></tr>${last.slice(0,5).map(rrow).join('')||'<tr><td colspan="4" class="mu">Todavía no jugó.</td></tr>'}</table></div>
   <div id="v27-tra">${teamTrajectoryBox(t.id)}</div>
  </div>
  <div style="flex:1 1 340px;min-width:0;display:flex;flex-direction:column;gap:12px" id="v27-est">
   <div class="box v27c"><h3>Estadísticas personales<span>temporada ${curYear()??''} · liga y copa</span></h3><div class="v27minis">${mini('Goles','goals')}${mini('MVP','mvp')}${mini('Amarillas','yc')}</div></div>
   <div class="box v27c"><h3>Estadio</h3>${stadiumImg(t.id)}<div class="v27std"><span>Nombre: <b>${esc(t.stadium||'Por cargar')}</b></span>${t.fed?`<span>Federación: <b>${esc(t.fed)}</b></span>`:''}</div></div>
  </div>
 </div>`;
 // Plantel por puesto
 const grp=[['POR','Arqueros'],['DEF','Defensas'],['MED','Mediocampistas'],['DEL','Delanteros'],['','Sin puesto']];
 const sq=grp.map(([k,l])=>{const ps=pl.filter(p=>(p.position||'')===k).sort((a,b)=>a.name.localeCompare(b.name));if(!ps.length)return'';
  return `<div class="v27grp">${l}</div><table class="v27tb"><tr><th>Jugador</th><th class="c">Goles</th><th class="c">MVP</th><th class="c">Amarillas</th></tr>${ps.map(p=>`<tr><td><span class="v27t">${edit?`<select class="posel" aria-label="Posición" onchange="setPos('${p.id}',this.value)">${['','POR','DEF','MED','DEL'].map(v=>`<option value="${v}" ${(p.position||'')===v?'selected':''}>${v||'—'}</option>`).join('')}</select>`:''}${esc(p.name)}${p.captain?' <span class="cbadge" title="Capitán">C</span>':''}${edit?` <button class="cbtn ${p.captain?'on':''}" title="Marcar como capitán" onclick="setCaptain('${p.id}')">C</button> <a class="x" onclick="del('players','${p.id}')" title="Quitar jugador">✕</a>`:''}</span></td><td class="c">${tot(p,'goals')}</td><td class="c">${tot(p,'mvp')}</td><td class="c">${tot(p,'yc')}</td></tr>`).join('')}</table>`}).join('');
 h+=`<div class="box v27c" id="v27-pla"><h3>Plantel ${curYear()??''}<span>${pl.length} jugadores</span></h3>${sq||'<div class="empty">Sin jugadores cargados.</div>'}</div>`;
 return h;
}

/* ---- Ficha del partido 2027 (en prueba con el interruptor v27) ---- */
const golIco='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" role="img" aria-label="Gol"><circle cx="12" cy="12" r="9"></circle><path d="m12 7 4 3-1.5 5h-5L8 10z"></path></svg>';
function partido27(){
 const m=findMatch(S.mid);if(!m)return '<div class="empty">No encontré ese partido.</div>';
 const a=m.home,b=m.away,A=T(a),B=T(b),fin=m.status==='fin',live=m.status==='vivo';
 const comp=m.cup?`Copa THC · ${FASE_NOM[m.fase]||m.fase}${m.leg===2?' · Vuelta':m.leg===3?' · Tercer partido':cupLeg(m.llave,2)?' · Ida':''}`:`${DIVS[m.div]} · Fecha ${m.round}`;
 const st=!m.cup?standings(m.div,fin?m.round:undefined):[],pos=id=>st.findIndex(r=>r.id===id)+1,row=id=>st.find(r=>r.id===id);
 const ca=teamColor(A),cb=teamColor(B);
 const side=(id,right)=>`<a href="#/equipos?team=${id}" class="p27team${right?' r':''}${isLight(teamColor(T(id)))?' lt':''}">${right?'':`<span class="p27tn"><b>${tn(id)}</b>${!m.cup&&pos(id)?`<span>${pos(id)}º · ${row(id).pts} pts</span>`:''}${T(id)?.dt?`<span class="p27dt">DT ${esc(T(id).dt)}</span>`:''}</span>`}${crest(id)}${right?`<span class="p27tn"><b>${tn(id)}</b>${!m.cup&&pos(id)?`<span>${pos(id)}º · ${row(id).pts} pts</span>`:''}${T(id)?.dt?`<span class="p27dt">DT ${esc(T(id).dt)}</span>`:''}</span>`:''}</a>`;
 const mid=fin||live?`<div class="p27sc">${m.hg} - ${m.ag}</div><span>${fin?'Final':'En juego'}${m.pl!=null&&m.pv!=null?` · penales ${m.pl}-${m.pv}`:''}</span>`:`<div class="p27sc vs">vs</div><span>${esc(m.time||'Por jugar')}</span>`;
 const dts=A?.dt&&B?.dt?` · DT ${esc(A.dt)} vs ${esc(B.dt)}`:'';
 let h=`<section class="p27hero" style="--ca:${ca};--cb:${cb}">
  <button class="p27back" onclick="goBack()">← Volver · ${esc(comp)}</button>
  <div class="p27row">${side(a)}<div class="p27mid">${mid}</div>${side(b,true)}</div>
  <div class="p27ven"><img src="assets/icons/estadio.png" alt="" width="18" height="18">${esc(A?.stadium||'Estadio por confirmar')}</div></section>`;
 // Edición en la misma ficha (solo editores)
 if(edit)h+=`<div class="box v27c p27edit"><h3>Editar partido<span>marcador, estado y eventos</span></h3>${matchEd(db.matches.find(x=>x.id===m.id)||(db.cup||[]).find(x=>x.id===m.id))}</div>`;
 // Eventos
 if(fin||live){
  const ev=m.ev||[],who=e=>e.t==='OG'?e.team:anyP(e.p)?.team;
  const col=id=>{const g=ev.filter(e=>(e.t==='G'||e.t==='OG')&&who(e)===id).map(e=>e.t==='OG'?`<span>Autogol ${golIco}</span>`:`<span>${PN(e.p)} ${golIco}</span>`);
   const c=ev.filter(e=>(e.t==='Y'||e.t==='R')&&who(e)===id).map(e=>`<span>${PN(e.p)} <i class="p27card ${e.t}"></i></span>`);return g.join('')+c.join('')};
  const mv=ev.find(e=>e.t==='M');
  h+=`<div class="box v27c p27ev"><h3>${fin?'Resultado':'En vivo'}</h3>${ev.length?`<div class="p27evg"><div class="l">${col(a)}</div><div class="r">${col(b)}</div></div>${mv?`<div class="p27mvp">MVP <b>${PN(mv.p)}</b> · ${tn(anyP(mv.p)?.team)}</div>`:''}`:'<div class="empty">Sin eventos cargados.</div>'}</div>`;
 }
 // Qué está en juego
 if(!m.cup&&!fin&&st.length){
  const n=st.length,R=RELEG[m.div]||0,UP=m.div==='sl2'?3:0,cl=clinches(m.div),out=[];
  [a,b].forEach(id=>{const p=pos(id),P=row(id).pts,tags=cl[id]||[];
   if(tags.includes('champ'))out.push(`<b>${tn(id)}</b> ya es campeón.`);
   else if(p===1)out.push(`<b>${tn(id)}</b> es líder, ${P-st[1].pts>0?`con ${P-st[1].pts} punto${P-st[1].pts===1?'':'s'} de ventaja`:'igualado con el segundo'}.`);
   else if(UP&&p<=UP)out.push(`<b>${tn(id)}</b> está en zona de ascenso.`);
   if(R&&p>n-R){const s=st[n-R-1];out.push(`<b>${tn(id)}</b> está en zona de descenso, a ${s.pts-P} punto${s.pts-P===1?'':'s'} de salir (${tn(s.id)}, ${n-R}º, tiene ${s.pts}).`)}
   else if(R&&p>1&&p<=n-R){const d=P-st[n-R].pts;if(d<=3)out.push(`<b>${tn(id)}</b> está a ${d} punto${d===1?'':'s'} de la zona de descenso.`)}
   if(p===2||p===3){const o=st.filter(r=>r.pts===P&&r.id!==id);if(o.length)out.push(`<b>${tn(id)}</b> pelea el ${p}º lugar: igualado en ${P} con ${o.map(r=>tn(r.id)).join(' y ')}.`)
    else if(p===2&&st[2])out.push(`<b>${tn(id)}</b> defiende el 2º lugar: le saca ${P-st[2].pts} a ${tn(st[2].id)}.`)}
  });
  scenarios(m).slice().reverse().forEach(x=>out.unshift(`${x.txt}.`));
  if(out.length)h+=`<div class="box v27c p27jg"><h3>Qué está en juego</h3>${out.map(x=>`<p>${x}</p>`).join('')}</div>`;
 }
 // Cara a cara · forma + temporada · tabla
 const all=HIST.loaded?h2hAll(a,b):[];
 if(!HIST.loaded)loadHist();
 const s=h2hSum(all,a),f=HIST.loaded?h2hFact(a,b):null,tot=Math.max(1,s.n);
 const h2h=`<div class="box v27c p27h2h"><h3 style="justify-content:center">Cara a cara</h3>
  ${all.length?`<div class="p27boxes"><div>${crest(a)}<b style="background:${ca}">${s.w}</b><span>Victorias</span></div><div><b class="d">${s.d}</b><span>Empates</span></div><div>${crest(b)}<b style="background:${cb}">${s.l}</b><span>Victorias</span></div></div>
  <div class="p27bar"><i style="width:${s.w/tot*100}%;background:${ca}"></i><i style="width:${s.d/tot*100}%" class="d"></i><i style="width:${s.l/tot*100}%;background:${cb}"></i></div>
  <p class="p27fact">${f?f.txt:`${s.n} partido${s.n===1?'':'s'}, goles ${s.gf}-${s.gc}.`}</p>
  <div class="p27past">${all.slice(0,5).map(x=>`<a href="${x.href}"><span class="mu">${esc(x.comp)} ${x.year??''} · ${esc(x.tag)}</span><span class="p27pr">${tn(x.home)} ${crest(x.home)}<b>${x.hg} - ${x.ag}</b>${crest(x.away)} ${tn(x.away)}</span></a>`).join('')}</div>
  <a class="p27more" href="#/h2h?a=${a}&b=${b}">Ver todos los enfrentamientos →</a>`:`<p class="p27fact">${HIST.loaded?'Primer enfrentamiento registrado.':'Cargando historial…'}</p>`}</div>`;
 const prev=id=>teamMatches(id).filter(x=>x.status==='fin'&&(!fin||x.id===m.id||byRecent(x,m)>0)).sort(byRecent).slice(0,5).reverse();
 const rs=(id,x)=>{const g=x.home===id?x.hg:x.ag,c=x.home===id?x.ag:x.hg;return g>c?'G':g<c?'P':'E'};
 const fl=id=>prev(id).map(x=>`<a class="p27fc ${rs(id,x)}" href="#/partido?id=${x.id}" title="${tn(x.home)} ${x.hg}-${x.ag} ${tn(x.away)}">${rs(id,x)}</a>`).join('')||'<span class="mu">—</span>';
 const forma=`<div class="box v27c"><h3 style="justify-content:center">Forma<span>últimos 5</span></h3><div class="p27forma"><div>${crest(a)}<b>${tn(a)}</b><span>${fl(a)}</span></div><div>${crest(b)}<b>${tn(b)}</b><span>${fl(b)}</span></div></div></div>`;
 let comp2='';
 if(!m.cup&&row(a)&&row(b)){const ra=row(a),rb=row(b);
  const L=[['Posición',pos(a)+'º',pos(b)+'º',pos(a)<pos(b)?'a':pos(b)<pos(a)?'b':''],['Puntos',ra.pts,rb.pts,ra.pts>rb.pts?'a':rb.pts>ra.pts?'b':''],['Victorias',ra.g,rb.g,ra.g>rb.g?'a':rb.g>ra.g?'b':''],['Empates',ra.e,rb.e,''],['Derrotas',ra.p,rb.p,ra.p<rb.p?'a':rb.p<ra.p?'b':''],['Goles a favor',ra.gf,rb.gf,ra.gf>rb.gf?'a':rb.gf>ra.gf?'b':''],['Goles en contra',ra.gc,rb.gc,ra.gc<rb.gc?'a':rb.gc<ra.gc?'b':'']];
  comp2=`<div class="box v27c"><h3>La temporada hasta ahora</h3><table class="p27cmp">${L.map(([l,x,y,w])=>`<tr><td class="${w==='a'?'w':''}" style="--c:${ca}">${x}</td><td class="mu">${l}</td><td class="${w==='b'?'w':''} r" style="--c:${cb}">${y}</td></tr>`).join('')}</table></div>`}
 let tabla='';
 if(st.length){const ids=new Set([a,b]),n=st.length,R=RELEG[m.div]||0,UP=m.div==='sl2'?3:0,mvs=fin?{}:posMoves(m.div);
  const zc=p=>p===1?'z-l':UP&&p<=UP?'z-a':R&&p>n-R?'z-d':'';
  const keep=st.map((r,i)=>({...r,p:i+1})).filter(r=>r.p<=3||ids.has(r.id)||Math.abs(r.p-pos(a))<=1||Math.abs(r.p-pos(b))<=1||(R&&r.p===n-R));
  let lastP=0;
  const rowsH=keep.map(r=>{const gap=r.p-lastP>1?`<tr class="p27gap"><td colspan="6">···</td></tr>`:'';lastP=r.p;const mv=mvs[r.id]?mvs[r.id]-r.p:0;
   return gap+`<tr class="${ids.has(r.id)?'p27hl':''}"><td class="c p27z ${zc(r.p)}"><b>${r.p}</b></td><td class="c p27mv">${mv>0?`<span class="up" title="Subió ${mv}">▲</span>`:mv<0?`<span class="dn" title="Bajó ${-mv}">▼</span>`:'<span class="eq">–</span>'}</td><td><a class="v27t" href="#/equipos?team=${r.id}">${crest(r.id)}${tn(r.id)}</a></td><td class="c">${r.pj}</td><td class="c">${r.gf-r.gc>0?'+':''}${r.gf-r.gc}</td><td class="c"><span class="ptsb">${r.pts}</span></td></tr>`}).join('');
  tabla=`<div class="box v27c"><h3>Tabla<span>${DIVS[m.div]}${fin?` · tras la fecha ${m.round}`:''}</span></h3><table class="v27tb p27tab"><tr><th class="c">#</th><th></th><th>Equipo</th><th class="c">PJ</th><th class="c">DG</th><th class="c">Pts</th></tr>${rowsH}</table>
   <div class="p27leg"><span><i class="z-l"></i>Líder</span>${UP?'<span><i class="z-a"></i>Ascenso</span>':''}${R?'<span><i class="z-d"></i>Descenso</span>':''}${fin?'':'<span>▲▼ vs. fecha anterior</span>'}</div><a class="p27more" href="#/tablas?div=${m.div}">Tabla completa →</a></div>`}
 const pool=m.cup?(db.cupPlayers||[]):db.players,top=id=>pool.filter(p=>p.team===id&&p.goals>0).sort((x,y)=>y.goals-x.goals)[0];
 const ta=top(a),tb=top(b);
 const gol=ta||tb?`<div class="box v27c"><h3>Goleador de cada equipo<span>${m.cup?'Copa THC':'liga'}</span></h3><div class="p27gol"><span>${crest(a)}${ta?`${esc(ta.name)} <b>${ta.goals}</b>`:'—'}</span><span>${tb?`<b>${tb.goals}</b> ${esc(tb.name)}`:'—'}${crest(b)}</span></div></div>`:'';
 h+=`<div class="v27row" style="align-items:flex-start"><div style="flex:1 1 340px;min-width:0">${h2h}</div><div style="flex:1 1 340px;min-width:0;display:flex;flex-direction:column;gap:12px">${forma}${comp2}${gol}</div>${tabla?`<div style="flex:1 1 260px;min-width:0">${tabla}</div>`:''}</div>`;
 // Goleadores, suspendidos, estadio
 let extra='';
 if(!fin){const isNext=id=>teamMatches(id).filter(x=>x.status!=='fin'&&!!x.cup===!!m.cup).sort((x,y)=>matchRank(x)-matchRank(y))[0]?.id===m.id;
  if(isNext(a)||isNext(b)){const sus=suspendedFor(m).filter(r=>isNext(r.p.team));
   extra+=`<div class="box v27c"><h3>Suspendidos</h3>${sus.map(r=>`<div class="rw"><span>${esc(r.p.name)} <span class="mu">${tn(r.p.team)}</span></span><span>${suspMotivo(r)}</span></div>`).join('')||'<div class="rw"><span class="mu">Nadie suspendido.</span></div>'}</div>`}}
 extra+=`<div class="box v27c"><h3>Estadio</h3>${stadiumImg(a)}<div class="v27std"><span>Nombre: <b>${esc(A?.stadium||'Por confirmar')}</b></span>${A?.fed?`<span>Federación: <b>${esc(A.fed)}</b></span>`:''}</div></div>`;
 h+=`<div class="v27row" style="align-items:flex-start">${extra.split('<div class="box v27c">').filter(Boolean).map(x=>`<div style="flex:1 1 300px;min-width:0"><div class="box v27c">${x}</div>`).join('')}</div>`;
 return h;
}
