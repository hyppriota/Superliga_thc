/* ===== TEMPORADAS PASADAS (archivo histórico) =====
   Las ediciones anteriores viven en tablas aparte de Supabase (hist_tabla, hist_partidos,
   hist_jugadores, hist_copa) y se cargan solo la primera vez que alguien elige una temporada
   pasada. Si de una temporada solo se conserva el campeón (tabla "titulos"), se muestra eso. */
const HIST={loaded:false,loading:false,tabla:[],partidos:[],jug:[],copa:[],mov:[]};
async function loadHist(){
 if(HIST.loaded||HIST.loading)return;HIST.loading=true;
 const all=async t=>{let out=[];for(let i=0;;i+=1000){const{data,error}=await sb.from(t).select('*').range(i,i+999);if(error||!data)break;out=out.concat(data);if(data.length<1000)break}return out};
 try{[HIST.tabla,HIST.partidos,HIST.jug,HIST.copa,HIST.mov]=await Promise.all(['hist_tabla','hist_partidos','hist_jugadores','hist_copa','movimientos'].map(all))}catch(e){console.warn('hist',e)}
 HIST.loaded=true;HIST.loading=false;render();
}
const COMP_TIT={thc:'Campeón SuperLiga THC',sl2:'Campeón SuperLiga 2',copa:'Campeón Copa THC'};
/* Temporadas disponibles de una competición: la actual, las archivadas y las que solo tienen campeón. */
function histSeasons(comp){
 const ys=new Set([curYear()].filter(y=>y!=null));
 (db.titulos||[]).filter(t=>t.titulo===COMP_TIT[comp]).forEach(t=>ys.add(+t.temporada));
 if(comp==='copa')HIST.copa.forEach(r=>ys.add(r.temporada));else HIST.tabla.filter(r=>r.div===comp).forEach(r=>ys.add(r.temporada));
 return[...ys].sort((a,b)=>b-a);
}
const pastSeason=()=>S.season!=null&&S.season!==curYear();
function seasonBar(comp){
 const ys=histSeasons(comp),cur=curYear(),sel=S.season??cur;
 if(ys.length<2)return'';
 return `<div class="seg ssel"><span class="mu" style="align-self:center;font-size:12px;margin-right:2px">Temporada</span>${ys.map(y=>`<button class="${y===sel?'on':''}" onclick="go('${S.view}',{season:${y===cur?'null':y},round:null,bracketSel:null})">${y}${y===cur?' · en curso':''}</button>`).join('')}</div>`;
}
const champOf=(comp,y)=>(db.titulos||[]).find(t=>t.titulo===COMP_TIT[comp]&&+t.temporada===y);
/* Equipo de un registro histórico: con enlace si sigue en la liga; si no, solo su nombre. */
const hteam=(id,name)=>T(id)?`<a href="#/equipos?team=${id}">${crest(id)}${tn(id)}</a>`:`<span>${crestByName(name)}${esc(name||'')}</span>`;
const hteamR=(id,name)=>T(id)?`<a class="r" href="#/equipos?team=${id}">${tn(id)}${crest(id)}</a>`:`<span class="r">${esc(name||'')}${crestByName(name)}</span>`;
function onlyChampBox(comp,y){
 const c=champOf(comp,y);
 return `<div class="box"><h3>${comp==='copa'?'Copa THC':DIVS[comp]} ${y}</h3>${c?`<div class="rw" style="padding:14px 12px"><span>🏆 Campeón: ${hteam(c.team_id,c.equipo||'')}</span></div>`:''}<div class="empty">De esta temporada solo se conserva el campeón: los resultados se perdieron.</div></div>`;
}
const histLoading=()=>{loadHist();return'<div class="empty">Cargando temporada…</div>'};

function histTabla(dv,y){
 if(!HIST.loaded)return histLoading();
 const rows=HIST.tabla.filter(r=>r.div===dv&&r.temporada===y).sort((a,b)=>a.pos-b.pos);
 if(!rows.length)return onlyChampBox(dv,y);
 const z=r=>/Campe/.test(r.nota||'')||r.pos===1?'z0':/Ascendi/.test(r.nota||'')?'z2':/Descendi|descendido/.test(r.nota||'')?'z3':'';
 const tag=r=>/Campe/.test(r.nota||'')||r.pos===1?'<span class="clinch gd">Campeón</span>':/Ascendi/.test(r.nota||'')?'<span class="clinch bl">Ascendió</span>':/Descendi|descendido/.test(r.nota||'')?'<span class="clinch lv">Descendió</span>':'';
 const hasM=HIST.partidos.some(m=>m.div===dv&&m.temporada===y);
 return `<div class="box"><h3>${divHeader(dv)}<span>Posiciones ${y} · final</span></h3><div style="overflow-x:auto"><table class="postab"><tr><th>#</th><th style="text-align:left">Equipo</th><th>PTS</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF:GC</th><th style="border-left:1px solid var(--ln)">+/-</th></tr>`+
  rows.map(r=>{const dg=r.gf-r.gc;return`<tr class="${z(r)}"><td><span class="pos">${r.pos}</span></td><td class="n">${hteam(r.team_id,r.equipo)}${tag(r)}${!T(r.team_id)&&r.nota&&!tag(r)?` <span class="mu" style="font-size:11px">${esc(r.nota)}</span>`:''}</td><td><span class="ptsb">${r.pts}</span></td><td>${r.pj}</td><td>${r.g}</td><td>${r.e}</td><td>${r.p}</td><td class="mu">${r.gf}:${r.gc}</td><td style="border-left:1px solid var(--ln)">${dg>0?'+'+dg:dg}</td></tr>`}).join('')+
  `</table></div><div class="lg">Tabla final de la temporada ${y}. Los equipos sin escudo ya no compiten en la liga.</div></div>`+
  (hasM?`<div class="box"><h3>Resultados ${y}</h3><div class="f">${[...new Set(HIST.partidos.filter(m=>m.div===dv&&m.temporada===y).map(m=>m.fecha))].sort((a,b)=>a-b).map(r=>`<button onclick="go('fixture',{round:${r}})">Fecha ${r}</button>`).join('')}</div></div>`:'');
}

const hrow=(h,hid,gl,gv,v,vid,lab)=>`<div class="m fin"><span class="st">${esc(lab)}</span>${hteamR(hid,h)}<span class="sc" ${T(hid)&&T(vid)?`style="cursor:pointer" title="Historial entre estos equipos" onclick="goH2H('${hid}','${vid}')"`:''}>${gl} - ${gv}</span>${hteam(vid,v)}</div>${T(hid)?.stadium?`<div class="ven">🏟 ${esc(T(hid).stadium)}</div>`:''}`;
/* Eventos de temporadas pasadas (donde existan): goles por lado, y abajo MVP y tarjetas. */
function hev(m){
 const g=t=>t?t.split(/,\s*/).map(x=>x==='Autogol'?'<span class="og">⚽ Autogol</span>':`<span>⚽ ${esc(x)}</span>`).join(', '):'';
 const gl=g(m.goles_local),gv=g(m.goles_visita);
 const ex=[m.mvp&&`🏅 ${esc(m.mvp)}`,m.amarillas&&`🟨 ${esc(m.amarillas)}`,m.rojas&&`🟥 ${esc(m.rojas)}`].filter(Boolean).join(' · ');
 if(!gl&&!gv&&!ex)return'';
 return `<div class="evr">${gl||gv?`<span>${gl}</span><span class="r">${gv}</span>`:''}${ex?`<span class="evx">${ex}</span>`:''}</div>`;
}
function histFixture(dv,y){
 if(!HIST.loaded)return histLoading();
 const ms=HIST.partidos.filter(m=>m.div===dv&&m.temporada===y);
 if(!ms.length)return onlyChampBox(dv,y);
 const rounds=[...new Set(ms.map(m=>m.fecha))].sort((a,b)=>a-b);
 if(S.round==null||!rounds.includes(S.round))S.round=rounds[rounds.length-1];
 const list=ms.filter(m=>m.fecha===S.round).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
 return `<div class="seg">${rounds.map(r=>`<button class="${r===S.round?'on':''}" onclick="go('fixture',{round:${r}})">Fecha ${r}</button>`).join('')}</div>`+
  `<div class="box"><h3>${divHeader(dv)} ${y}<span>Fecha ${S.round} de ${rounds.length}</span></h3>${list.map(m=>hrow(m.local,m.local_id,m.gl,m.gv,m.visita,m.visita_id,'Final')+hev(m)).join('')}</div>`;
}

function histJugadores(dv,y){
 if(!HIST.loaded)return histLoading();
 const L=HIST.jug.filter(j=>j.div===dv&&j.temporada===y);
 if(!L.length)return HIST.tabla.some(r=>r.div===dv&&r.temporada===y)?`<div class="box"><div class="empty">De la temporada ${y} no se conservan goleadores ni estadísticas de jugadores.</div></div>`:onlyChampBox(dv,y);
 const rank=(key,label,icon)=>{const g=L.filter(j=>j[key]>0).sort((a,b)=>b[key]-a[key]||a.nombre.localeCompare(b.nombre));
  const top=g.slice(0,6),rest=g.slice(6,TOP_MAX),id='hrk-'+key+dv+y;
  const row=(j,i)=>`<div class="rw"><span>${i+1}. <b style="font-weight:600">${esc(j.nombre)}</b> <span class="mu">${j.team_id&&T(j.team_id)?tn(j.team_id):esc(j.equipo||'')}</span></span><b>${j[key]}</b></div>`;
  return `<div class="box"><h3>${icon} ${label} ${y}</h3>${top.map(row).join('')||'<div class="empty">Sin datos.</div>'}${rest.length?`<div id="${id}" class="hide">${rest.map((j,i)=>row(j,i+6)).join('')}</div><span class="vm" id="${id}b" onclick="toggleList('${id}')">Ver más</span>`:''}</div>`};
 return rank('goles','Goleadores','⚽')+rank('mvp','Ranking MVP','🏅')+allTimeScorersBox(dv)+`<div class="lg">Datos tal como se registraron esa temporada.</div>`;
}

/* ---- Copa de temporadas pasadas: lista y bracket ---- */
const HFASES=['16AVOS','OCTAVOS','CUARTOS','SEMIFINAL','FINAL'],HFASE_TXT={'16AVOS':'Dieciseisavos',OCTAVOS:'Octavos',CUARTOS:'Cuartos',SEMIFINAL:'Semifinales',FINAL:'Final'};
function histLlaves(y){
 const rows=HIST.copa.filter(r=>r.temporada===y),out={};
 rows.forEach(r=>{(out[r.llave]=out[r.llave]||{fase:r.fase,ll:r.llave,legs:[]}).legs.push(r)});
 Object.values(out).forEach(k=>{k.legs.sort((a,b)=>a.leg-b.leg);const f=k.legs[0];
  k.A={id:f.local_id,n:f.local};k.B={id:f.visita_id,n:f.visita};k.win=f.ganador;
  const side=(r,t)=>r.local===t.n?r.gl:r.gv;
  k.sc=k.legs.map(r=>({a:side(r,k.A),b:side(r,k.B),leg:r.leg,nota:r.nota}));
  const two=k.sc.filter(s=>s.leg<3);k.gA=two.reduce((s,x)=>s+x.a,0);k.gB=two.reduce((s,x)=>s+x.b,0);});
 return out;
}
function histCopa(y){
 if(!HIST.loaded)return histLoading();
 const K=histLlaves(y),ks=Object.values(K);
 if(!ks.length)return onlyChampBox('copa',y);
 const c=champOf('copa',y),fin=ks.find(k=>k.fase==='FINAL');
 const champ=`<div class="box"><div class="rw" style="padding:12px"><span>🏆 Campeón Copa THC ${y}: ${fin?(fin.win===fin.A.n?hteam(fin.A.id,fin.A.n):hteam(fin.B.id,fin.B.n)):c?hteam(c.team_id,c.equipo||''):'—'}</span></div></div>`;
 return champ+(S.copaView==='bracket'?histBracket(K):histCopaLista(K));
}
function histCopaLista(K){
 const legName=(k,s)=>k.legs.length===1?'Partido único':s.leg===1?'Ida':s.leg===2?'Vuelta':(s.nota||'Tercer partido');
 return HFASES.slice().reverse().map(f=>Object.values(K).filter(k=>k.fase===f).sort((a,b)=>a.ll.localeCompare(b.ll)).map(k=>{
  const winA=k.win===k.A.n;
  return `<div class="box"><h3>${HFASE_TXT[f]} · ${esc(k.ll.replace(/^\D+-/,'#'))}</h3>${k.legs.map(r=>`<div class="leg">${legName(k,{leg:r.leg,nota:r.nota})}</div>`+hrow(r.local,r.local_id,r.gl,r.gv,r.visita,r.visita_id,'Final')).join('')}
   ${k.legs.length>1?`<div class="gl">Global: ${esc(k.A.n)} ${k.gA} - ${k.gB} ${esc(k.B.n)}${k.sc.some(s=>s.leg===3)?' · definió el '+(k.legs[2].nota||'tercer partido').toLowerCase():''} → <b>${esc(winA?k.A.n:k.B.n)}</b></div>`:''}</div>`}).join('')).join('');
}
function histBracket(K){
 const H=820,BW=206,BH=40,GAP=34,centerY=(k,n)=>((2*k+1)/(2*n))*H;
 const cols=HFASES.map(f=>Object.values(K).filter(k=>k.fase===f).sort((a,b)=>a.ll.localeCompare(b.ll))).filter(c=>c.length);
 const sc=(k,side)=>{const big=k.sc.some(s=>s.leg===3)?k.sc.find(s=>s.leg===3)[side]:(side==='a'?k.gA:k.gB);
  return k.sc.length>1?`<span class="bsc">${k.sc.map(s=>s[side]).join(' | ')}</span><b>${big}</b>`:`<b>${k.sc[0][side]}</b>`};
 const nm=t=>T(t.id)?`${crest(t.id)}<span>${tn(t.id)}</span>`:`${crestByName(t.n)}<span>${esc(t.n)}</span>`;
 const col=items=>`<div style="position:relative;width:${BW}px;height:${H}px;flex:none">${items.map((k,i)=>`<div class="bmatch" style="top:${centerY(i,items.length)-BH/2}px;cursor:default">
  <div class="brow ${k.win===k.A.n?'bw':''}">${nm(k.A)}${sc(k,'a')}</div><div class="brow ${k.win===k.B.n?'bw':''}">${nm(k.B)}${sc(k,'b')}</div></div>`).join('')}</div>`;
 const svg=n=>{let s='';for(let k=0;k<n;k+=2){const a=centerY(k,n),b=centerY(k+1,n),m=(a+b)/2;s+=`<path d="M0,${a} H${GAP/2} M0,${b} H${GAP/2} M${GAP/2},${a} V${b} M${GAP/2},${m} H${GAP}" fill="none" stroke="currentColor" stroke-width="1"/>`}
  return `<svg width="${GAP}" height="${H}" style="color:var(--ln);flex:none">${s}</svg>`};
 let out='<div style="display:flex;overflow-x:auto;padding-bottom:8px">';cols.forEach((c,i)=>{out+=col(c);if(i<cols.length-1)out+=svg(c.length)});
 return `<div class="lg" style="padding:0 0 8px">${cols.map(c=>HFASE_TXT[c[0].fase]).join(' · ')} — en chico cada partido (ida | vuelta | extra), en grande el global o el partido que definió.</div>`+out+'</div>';
}

/* ---- Cara a cara histórico: temporada actual + archivo (liga y copa) ----
   Cada partido lleva el link a su fecha del fixture (o a la copa de esa temporada). */
function h2hAll(a,b){
 const isPair=(h,v)=>(h===a&&v===b)||(h===b&&v===a),yr=curYear();
 const cur=teamMatches(a).filter(m=>isPair(m.home,m.away)&&m.status==='fin').sort(byRecent)
  .map(m=>({home:m.home,away:m.away,hg:m.hg,ag:m.ag,year:yr,cup:!!m.cup,comp:m.cup?'Copa THC':DIVS[m.div],
   tag:m.cup?(HFASE_TXT[m.fase]||m.fase)+(m.leg===2?' · Vuelta':m.leg===3?' · Tercer partido':cupLeg(m.llave,2)?' · Ida':''):'Fecha '+m.round,
   href:m.cup?'#/copa':`#/fixture?div=${m.div}&round=${m.round}`,ev:evline(m)}));
 const liga=HIST.partidos.filter(m=>isPair(m.local_id,m.visita_id)&&m.gl!=null)
  .map(m=>({home:m.local_id,away:m.visita_id,hg:m.gl,ag:m.gv,year:m.temporada,cup:false,comp:DIVS[m.div],tag:'Fecha '+m.fecha,k:m.fecha,
   href:`#/fixture?div=${m.div}&temp=${m.temporada}&round=${m.fecha}`,ev:hev(m)}));
 const legs={};HIST.copa.forEach(r=>{const k=r.temporada+'|'+r.llave;legs[k]=(legs[k]||0)+1});
 const copa=HIST.copa.filter(r=>isPair(r.local_id,r.visita_id)&&r.gl!=null)
  .map(r=>({home:r.local_id,away:r.visita_id,hg:r.gl,ag:r.gv,year:r.temporada,cup:true,comp:'Copa THC',
   tag:(HFASE_TXT[r.fase]||r.fase)+' · '+(r.nota||(legs[r.temporada+'|'+r.llave]===1?'Partido único':r.leg===1?'Ida':r.leg===2?'Vuelta':'Tercer partido')),
   k:100+HFASES.indexOf(r.fase)*10+r.leg,href:`#/copa?temp=${r.temporada}`,ev:''}));
 return[...cur,...[...liga,...copa].sort((x,y)=>y.year-x.year||y.k-x.k)];
}
/* Balance de a frente a b sobre una lista de partidos. */
function h2hSum(all,a){
 let w=0,d=0,l=0,gf=0,gc=0;all.forEach(m=>{const f=m.home===a?m.hg:m.ag,c=m.home===a?m.ag:m.hg;gf+=f;gc+=c;if(f>c)w++;else if(f<c)l++;else d++});
 return{n:all.length,w,d,l,gf,gc};
}
/* El dato más llamativo de un cruce que todavía no se juega (null si no hay nada que contar).
   Devuelve {tid (equipo protagonista), sc (peso), txt}. */
function h2hFact(home,away){
 if(!HIST.loaded){loadHist();return null}
 if(!T(home)||!T(away))return null;
 const all=h2hAll(home,away);if(all.length<3)return null;
 const B=x=>`<b>${x}</b>`,tl=id=>`<a href="#/h2h?a=${home}&b=${away}">${tn(id)}</a>`;
 for(const[x,y]of[[home,away],[away,home]]){
  const s=h2hSum(all,x);
  if(s.gf===0)return{tid:y,sc:s.n*3,txt:`${tl(x)} nunca le ha marcado a ${tl(y)}: ${B(s.n+' partidos')}, global ${B(s.gc+'-0')} para ${tn(y)}`};
 }
 for(const[x,y]of[[home,away],[away,home]]){
  const s=h2hSum(all,x);
  if(s.w===0)return{tid:y,sc:s.n*2.2,txt:`${tl(x)} nunca le ha ganado a ${tl(y)} en ${B(s.n+' partidos')} (${s.d} empate${s.d===1?'':'s'}, ${s.l} derrota${s.l===1?'':'s'}; goles ${s.gf}-${s.gc})`};
 }
 // racha: el mismo equipo ganó los últimos N cruces
 const win=m=>m.hg>m.ag?m.home:m.ag>m.hg?m.away:null,w0=win(all[0]);
 if(w0){let n=0;for(const m of all){if(win(m)===w0)n++;else break}
  if(n>=4){const o=w0===home?away:home;return{tid:w0,sc:n*1.8,txt:`${tl(w0)} le ganó los ${B('últimos '+n+' partidos')} a ${tl(o)}`}}}
 return null;
}
const h2hLine=m=>{const f=h2hFact(m.home,m.away);return f?`<div class="h2hf">Cara a cara: ${f.txt}</div>`:''};

/* ---- Goleadores históricos de cada liga (temporadas con goleadores registrados + la actual) ---- */
const nkey=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
function allTimeScorers(dv){
 const G={},yr=curYear();
 const add=(name,g,y,team,eq)=>{if(!g)return;const k=nkey(name),r=G[k]||(G[k]={name,g:0,ys:new Set(),y:-1,team:null,eq:''});
  r.g+=g;r.ys.add(y);if(y>r.y){r.y=y;r.name=name;r.team=team;r.eq=eq}};
 HIST.jug.filter(j=>j.div===dv&&j.temporada!==yr).forEach(j=>add(j.nombre,j.goles,j.temporada,T(j.team_id)?j.team_id:null,j.equipo||''));
 db.players.filter(p=>T(p.team)?.div===dv).forEach(p=>add(p.name,p.goals,yr,p.team,''));
 // "Embolo" y "B. Embolo" son el mismo jugador si hay una sola variante con inicial
 Object.keys(G).forEach(k=>{if(/^[a-z]\. /.test(k)||!G[k])return;
  const v=Object.keys(G).filter(x=>/^[a-z]\. /.test(x)&&x.slice(3)===k);if(v.length!==1)return;
  const a=G[v[0]],b=G[k];a.g+=b.g;b.ys.forEach(y=>a.ys.add(y));if(b.y>a.y){a.y=b.y;a.team=b.team;a.eq=b.eq}delete G[k]});
 return Object.values(G).sort((a,b)=>b.g-a.g||a.name.localeCompare(b.name));
}
function allTimeScorersBox(dv){
 if(!HIST.loaded){loadHist();return''}
 const L=allTimeScorers(dv);if(!L.length)return'';
 const top=L.slice(0,6),rest=L.length>6?L.slice(6).filter(r=>r.g===L[5].g):[],id='rk-hist-'+dv;
 const yrs=[...new Set(HIST.jug.filter(j=>j.div===dv).map(j=>j.temporada)),curYear()].sort();
 const row=(r,i)=>`<div class="rw" title="${r.ys.size} temporada${r.ys.size===1?'':'s'}"><span>${i+1}. ${r.team?`<a href="#/equipos?team=${r.team}">${esc(r.name)}</a> <span class="mu">${tn(r.team)}</span>`:`<b style="font-weight:600">${esc(r.name)}</b> <span class="mu">${esc(r.eq)}</span>`}</span><b>${r.g}</b></div>`;
 return `<div class="box"><h3>⚽ Goleadores históricos</h3>${top.map(row).join('')}${rest.length?`<div id="${id}" class="hide">${rest.map((r,i)=>row(r,i+6)).join('')}</div><span class="vm" id="${id}b" onclick="toggleList('${id}')">Ver más</span>`:''}<div class="lg">Goles de liga de ${yrs.join(', ')}.</div></div>`;
}

/* Campeón de la Copa THC de la temporada actual, en cuanto se define la final. */
function copaChampBox(){
 const fin=llaveAgg('FINAL-01');if(!fin?.decided)return'';
 return `<div class="box"><div class="rw" style="padding:12px"><span>🏆 Campeón Copa THC ${curYear()}: <a href="#/equipos?team=${fin.winner}">${crest(fin.winner)}${tn(fin.winner)}</a></span></div></div>`;
}
/* Palmarés: campeón de cada año (liga de la división elegida y Copa THC), con los títulos
   cargados a mano más el de la Copa en curso apenas se define la final. */
function champsBox(comp){
 const list=allTitles().filter(t=>t.titulo===COMP_TIT[comp]).sort((a,b)=>+b.temporada-+a.temporada);
 if(!list.length)return'';
 const name=comp==='copa'?'Copa THC':DIVS[comp];
 const n={};list.forEach(t=>{const k=t.team_id||t.equipo;n[k]=(n[k]||0)+1});
 const rows=list.map(t=>`<div class="rw"><span><b style="font-weight:600;display:inline-block;min-width:44px">${esc(t.temporada)}</b>${hteam(t.team_id,t.equipo||'')}</span><span class="mu">${n[t.team_id||t.equipo]>1?n[t.team_id||t.equipo]+' títulos':''}</span></div>`);
 const id='chp-'+comp,top=rows.slice(0,6),rest=rows.slice(6);
 return `<div class="box"><h3>🏆 Campeones · ${name}<span>${list.length} temporada${list.length===1?'':'s'}</span></h3>${top.join('')}${rest.length?`<div id="${id}" class="hide">${rest.join('')}</div><span class="vm" id="${id}b" onclick="toggleList('${id}')">Ver más</span>`:''}</div>`;
}
