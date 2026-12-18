(() => {
'use strict';
const $ = id => document.getElementById(id);
const themes = ['amen','void','rose'];
const sceneKey = 'machadoxz.scene';
const dataKey = 'machadoxz.painel.v1';
const pinCode = '7410'; // Trava de conveniência, não autenticação segura.
const safeGet = (storage,key) => { try { return storage.getItem(key); } catch { return null; } };
const safeSet = (storage,key,val) => { try { storage.setItem(key,val); return true; } catch { return false; } };
const chooseTheme = () => themes[Math.floor(Math.random()*themes.length)];
let theme = safeGet(sessionStorage,sceneKey);
if (!themes.includes(theme)) { theme = chooseTheme(); safeSet(sessionStorage,sceneKey,theme); }
const portrait = matchMedia('(orientation: portrait)').matches;
const suffix = portrait ? '-portrait' : '';
const poster = './'+theme+'-poster'+suffix+'.webp?v=9';
$('scene').style.backgroundImage = 'url("'+poster+'")';
const video = $('sceneVideo'); video.poster = poster;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  video.src = './'+theme+'-loop'+suffix+'.mp4?v=9';
  video.defaultPlaybackRate = video.playbackRate = theme==='rose' ? .55 : 1;
  video.play().catch(()=>{video.removeAttribute('src');video.load();});
}
const fmt = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const money = cents => fmt.format(cents/100);
const toCents = number => Math.round(Number(number)*100);
const localDate = (d=new Date()) => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const validMonth = s => typeof s==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const displayDate = s => s.split('-').reverse().join('/');
const monthLabel = s => new Intl.DateTimeFormat('pt-BR',{month:'short',year:'2-digit'}).format(new Date(s+'-15T12:00:00'));
const fullMonth = s => new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(new Date(s+'-15T12:00:00'));
const makeId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const maxAmount = 9999999900;
const isMoney = val => Number.isSafeInteger(val) && val>=0 && val<=maxAmount;
const textLimit = (val,limit) => typeof val==='string' ? val.slice(0,limit) : '';
function fresh(){return {version:1,sales:[],expenses:[],notes:[],goals:{}};}
function validate(data){
  if(!data || data.version!==1 || !Array.isArray(data.sales)||!Array.isArray(data.expenses)||!Array.isArray(data.notes)||!data.goals||typeof data.goals!=='object'||Array.isArray(data.goals))throw Error('Formato inválido.');
  const result=fresh();
  for(const key of ['sales','expenses','notes']){
    if(data[key].length>10000)throw Error('Backup muito grande.');
    const ids=new Set();
    for(const row of data[key]){
      if(!row||typeof row.id!=='string'||row.id.length>100||!row.id||ids.has(row.id)||typeof row.name!=='string'||!row.name.trim()||!validDate(row.date))throw Error('Registro inválido.');
      ids.add(row.id);
      const r={id:row.id,name:row.name.trim().slice(0,100),date:row.date,body:textLimit(row.body,2000)};
      if(key!=='notes'){
        if(!isMoney(row.amount)||row.amount<1)throw Error('Valor inválido.');
        r.amount=row.amount;
      }
      if(key==='sales'){
        if(!['paid','pending'].includes(row.status))throw Error('Pagamento inválido.');
        r.status=row.status;r.client=textLimit(row.client,80);
      }
      result[key].push(r);
    }
  }
  for(const [month,value] of Object.entries(data.goals)){
    if(!validMonth(month)||!isMoney(value))throw Error('Meta inválida.');
    result.goals[month]=value;
  }
  return result;
}
let data=fresh(),unlocked=false,month=localDate().slice(0,7),editing=null,noticeTimer;
const titles={overview:['visão geral','acompanhe os resultados dos seus projetos.'],sales:['vendas','organize seus projetos e pagamentos.'],expenses:['gastos','controle os custos dos seus projetos.'],goals:['metas','acompanhe seu objetivo mensal.'],notes:['anotações','guarde ideias e lembretes.']};
function notice(message,error=false){
  clearTimeout(noticeTimer);
  const n=$('notice');n.hidden=false;n.textContent=message;n.classList.toggle('error',error);
  noticeTimer=setTimeout(()=>{n.hidden=true},5500);
}
function persist(next){
  try{
    localStorage.setItem(dataKey,JSON.stringify(next));
    data=next;
    render();return true;
  }catch{notice('Não foi possível salvar neste navegador. Exporte um backup.',true);return false;}
}
function unlock(){
  if($('pin').value!==pinCode){if($('pin').value.length===4){$('pinStatus').textContent='PIN incorreto.';$('pin').value='';$('pin').focus();}return;}
  unlocked=true;
  $('pin').value='';$('pinStatus').textContent='';$('lockScreen').hidden=true;$('dashboard').hidden=false;
  let loadError=false;
  try{const raw=localStorage.getItem(dataKey);data=raw?validate(JSON.parse(raw)):fresh();}catch{data=fresh();loadError=true;}
  $('month').value=month;render();
  if(loadError)notice('Não foi possível carregar os dados locais. Importe um backup se tiver.',true);
}
$('pin').addEventListener('input',()=>{$('pin').value=$('pin').value.replace(/\D/g,'').slice(0,4);$('pinStatus').textContent='';if($('pin').value.length===4)unlock();});
$('pinForm').addEventListener('submit',e=>{e.preventDefault();unlock();});
$('lockButton').addEventListener('click',()=>{unlocked=false;data=fresh();$('dashboard').hidden=true;$('lockScreen').hidden=false;for(const id of ['editDialog','shareDialog'])if($(id).open)$(id).close();$('pin').focus();});
function summary(source,m){
  const sales=source.sales.filter(x=>x.date.startsWith(m+'-'));
  const expenses=source.expenses.filter(x=>x.date.startsWith(m+'-'));
  const paid=sales.filter(x=>x.status==='paid'), pending=sales.filter(x=>x.status==='pending');
  const sum=arr=>arr.reduce((total,x)=>total+x.amount,0);
  const revenue=sum(paid),spending=sum(expenses);
  return {sales,expenses,paid,pending,revenue,spending,profit:revenue-spending,pendingAmount:sum(pending),goal:source.goals[m]||0};
}
const put=(id,value)=>{$(id).textContent=value;};
const elem=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
const sortDate = (a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id);
function empty(container,message){container.append(elem('p','empty',message));}
function action(label,fn){const b=elem('button','button',label);b.type='button';b.addEventListener('click',fn);return b;}
function records(container,rows,type,recent=false){
  container.replaceChildren();
  if(!rows.length){empty(container,type==='sale'?'nenhuma venda registrada neste mês.':'nenhum gasto registrado neste mês.');return;}
  for(const row of [...rows].sort(sortDate).slice(0,recent?5:undefined)){
    const r=elem('div','record'),info=elem('div','record-main');
    info.append(elem('strong','',row.name),elem('small','',displayDate(row.date)+(row.client?' · '+row.client:'')));
    const value=elem('div','record-amount');value.append(elem('div','',money(row.amount)));
    if(type==='sale')value.append(elem('span','badge'+(row.status==='paid'?' paid':''),row.status==='paid'?'pago':'pendente'));
    r.append(info,value);
    if(!recent){const actions=elem('div','record-actions');actions.append(action('editar',()=>openEditor(type,row)),action('excluir',()=>remove(type,row.id)));r.append(actions);}
    container.append(r);
  }
}
function renderNotes(){
  const container=$('notesList');container.replaceChildren();
  if(!data.notes.length){empty(container,'nenhuma anotação.');return;}
  for(const n of [...data.notes].sort(sortDate)){
    const card=elem('article','note'),actions=elem('div','record-actions');
    card.append(elem('h3','',n.name),elem('p','',n.body),elem('small','sub',displayDate(n.date)));
    actions.append(action('editar',()=>openEditor('note',n)),action('excluir',()=>remove('note',n.id)));card.append(actions);container.append(card);
  }
}
function renderChart(){
  const chart=$('chart');chart.replaceChildren();
  const base=new Date(month+'-15T12:00:00'),series=[];
  for(let offset=5;offset>=0;offset--){
    const d=new Date(base.getFullYear(),base.getMonth()-offset,15),m=localDate(d).slice(0,7);
    series.push({m,...summary(data,m)});
  }
  const max=Math.max(1,...series.flatMap(s=>[s.revenue,s.spending]));
  for(const s of series){
    const group=elem('div','chart-group'),bars=elem('div','bars');
    for(const [key,cls] of [['revenue','bar'],['spending','bar expense']]){
      const bar=elem('div',cls);bar.style.height=(s[key]/max*100)+'%';bar.title=(key==='revenue'?'recebido: ':'gastos: ')+money(s[key]);bar.setAttribute('aria-label',bar.title);bars.append(bar);
    }
    group.append(bars,elem('small','',monthLabel(s.m)));chart.append(group);
  }
}
function render(){
  if(!unlocked)return;
  const s=summary(data,month);
  put('revenue',money(s.revenue));put('profit',money(s.profit));$('profit').classList.toggle('negative',s.profit<0);
  put('spending',money(s.spending));put('pending',money(s.pendingAmount));
  put('paidCount',s.paid.length+' venda(s) paga(s)');put('expenseCount',s.expenses.length+' despesa(s)');put('pendingCount',s.pending.length+' venda(s) pendente(s)');
  const pct=s.goal?Math.round(s.revenue/s.goal*100):0;
  put('goalPercent',pct+'%');$('goalRing').style.setProperty('--progress',Math.min(100,pct)+'%');
  put('goalCurrent',money(s.revenue));put('goalTarget',s.goal?'/ '+money(s.goal):'sem meta');
  $('goalInput').value=s.goal?s.goal/100:'';put('goalInfo',s.goal?money(Math.max(0,s.goal-s.revenue))+' restantes para atingir a meta.':'nenhuma meta definida.');
  records($('recentSales'),s.sales,'sale',true);records($('salesList'),s.sales,'sale');records($('expensesList'),s.expenses,'expense');renderNotes();renderChart();
}
function changeTab(tab){
  if(!titles[tab])return;
  for(const id of Object.keys(titles))$(id).hidden=id!==tab;
  document.querySelectorAll('.tab').forEach(btn=>{const active=btn.dataset.tab===tab;btn.classList.toggle('active',active);btn.setAttribute('aria-current',active?'page':'false');});
  put('pageTitle',titles[tab][0]);put('pageDescription',titles[tab][1]);
}
document.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>changeTab(btn.dataset.tab)));
$('month').addEventListener('change',()=>{if(validMonth($('month').value)){month=$('month').value;render();}else $('month').value=month;});
$('goalForm').addEventListener('submit',e=>{
  e.preventDefault();if(!unlocked)return;
  const value=toCents($('goalInput').value);if(!isMoney(value))return notice('Informe uma meta válida.',true);
  if(persist({...data,goals:{...data.goals,[month]:value}}))notice('meta salva.');
});
function setField(id,visible){
  const field=$(id);field.hidden=!visible;field.querySelectorAll('input,select,textarea').forEach(el=>{el.disabled=!visible;});
}
function openEditor(type,row=null){
  if(!unlocked)return;
  editing={type,id:row?.id||null};const sale=type==='sale',note=type==='note';
  put('editTitle',(row?'editar ':'nova ')+(sale?'venda':note?'nota':'despesa'));
  // mantém os controles dentro dos labels.
  $('nameLabel').firstChild.textContent=note?'título':sale?'projeto':'descrição';
  $('recordName').value=row?.name||'';$('recordClient').value=row?.client||'';$('recordBody').value=row?.body||'';
  $('recordBody').required=note;
  $('bodyLabel').firstChild.textContent=note?'anotação':'observações';
  $('recordAmount').value=row?row.amount/100:'';$('recordDate').value=row?.date||(month===localDate().slice(0,7)?localDate():month+'-01');
  $('recordStatus').value=row?.status||'paid';
  setField('clientField',sale);setField('moneyFields',!note);setField('statusField',sale);
  $('editDialog').showModal();$('recordName').focus();
}
$('addSale').addEventListener('click',()=>openEditor('sale'));
document.querySelectorAll('[data-add]').forEach(btn=>btn.addEventListener('click',()=>openEditor(btn.dataset.add)));
$('closeDialog').addEventListener('click',()=>$('editDialog').close());
const keyFor = type => type==='sale'?'sales':type==='expense'?'expenses':'notes';
$('editForm').addEventListener('submit',e=>{
  e.preventDefault();if(!unlocked||!editing)return;
  const {type,id}=editing,key=keyFor(type),existing=data[key].find(x=>x.id===id);
  const row={id:id||makeId(),name:$('recordName').value.trim(),date:type==='note'?(existing?.date||localDate()):$('recordDate').value,body:$('recordBody').value.trim()};
  if(!row.name||!validDate(row.date))return notice('Preencha os campos corretamente.',true);
  if(type!=='note'){row.amount=toCents($('recordAmount').value);if(!isMoney(row.amount)||row.amount<1)return notice('Informe um valor válido.',true);}
  if(type==='sale'){row.client=$('recordClient').value.trim();row.status=$('recordStatus').value;}
  const rows=id?data[key].map(x=>x.id===id?row:x):[...data[key],row];
  if(persist({...data,[key]:rows})){
    $('editDialog').close();notice('registro salvo.');
    if(type!=='note'&&!row.date.startsWith(month+'-')){month=row.date.slice(0,7);$('month').value=month;render();}
  }
});
function remove(type,id){
  if(!unlocked||!confirm('Excluir este registro?'))return;
  const key=keyFor(type);if(persist({...data,[key]:data[key].filter(x=>x.id!==id)}))notice('registro excluído.');
}
function download(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
$('exportBtn').addEventListener('click',()=>{if(unlocked)download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'machadoxz-backup-'+localDate()+'.json');});
$('importBtn').addEventListener('click',()=>{if(unlocked)$('importFile').click();});
$('importFile').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!unlocked||!file)return;
  try{
    if(file.size>10*1024*1024)throw Error('Arquivo muito grande.');
    const imported=validate(JSON.parse(await file.text()));
    if(unlocked&&confirm('O backup substituirá os registros deste navegador. Continuar?')&&persist(imported))notice('backup restaurado.');
  }catch{notice('Arquivo inválido. Nenhum registro foi alterado.',true);}
});
function drawShare(){
  const canvas=$('shareCanvas'),ctx=canvas.getContext('2d'),s=summary(data,month);
  const gradient=ctx.createLinearGradient(0,0,1080,1080);gradient.addColorStop(0,'#292d3b');gradient.addColorStop(.55,'#0a0b10');gradient.addColorStop(1,'#1e2431');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1080);
  ctx.strokeStyle='#ffffff22';ctx.lineWidth=2;
  for(let r=160;r<650;r+=42){ctx.beginPath();ctx.ellipse(850,100,r,r*.42,-.55,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle='#ffffff0c';ctx.fillRect(64,260,952,615);ctx.strokeStyle='#ffffff25';ctx.strokeRect(64,260,952,615);
  function txt(t,x,y,size,color='#f3f3f5',weight=500){ctx.fillStyle=color;ctx.font='italic '+weight+' '+size+'px Machado, Arial Narrow, Arial';ctx.fillText(t,x,y,Math.max(40,1080-x-65));}
  txt('machadoxz',68,122,68,'#fff',700);
  ctx.fillStyle='#009246';ctx.fillRect(460,90,20,40);ctx.fillStyle='#f3f3f3';ctx.fillRect(480,90,20,40);ctx.fillStyle='#ce2b37';ctx.fillRect(500,90,20,40);
  txt(fullMonth(month),72,183,30,'#b4b9c7');txt('faturamento recebido',110,338,35,'#bac1cf');txt(money(s.revenue),110,470,96,'#fff',700);
  txt('lucro',110,592,32,'#bac1cf');txt(money(s.profit),110,660,62,s.profit<0?'#ffb6b2':'#f2f3f6',650);
  txt('vendas pagas',110,753,30,'#bac1cf');txt(String(s.paid.length),110,820,60,'#fff',650);
  txt('machadoxz · resultados do mês',70,983,28,'#b4b9c7');
}
$('shareBtn').addEventListener('click',async()=>{if(!unlocked)return;try{await document.fonts?.load('italic 400 68px Machado');}catch{}if(!unlocked)return;drawShare();$('shareDialog').showModal();});
$('closeShare').addEventListener('click',()=>$('shareDialog').close());
const cardName=()=> 'machadoxz-ganhos-'+month+'.png';
$('downloadCard').addEventListener('click',()=>{if(unlocked)$('shareCanvas').toBlob(b=>{if(b)download(b,cardName());},'image/png');});
$('nativeShare').addEventListener('click',()=>{
  if(!unlocked)return;
  $('shareCanvas').toBlob(async b=>{
    if(!b)return;
    const file=new File([b],cardName(),{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')download(b,cardName());}}
    else download(b,cardName());
  },'image/png');
});
})();
