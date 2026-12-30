'use strict';
const $=id=>document.getElementById(id), stage=$('stage'), sheet=$('sheet'), nav=document.querySelector('nav')
const symbols={
image:'M3 3H21V21H3ZM3 17l6-6 4 4 3-3 5 5M15 7h2',frame:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M3 11v2m18-2v2M11 3h2m-2 18h2',
undo:'M4 10h11a6 6 0 0 1 0 12h-4M9 5l-5 5 5 5',redo:'M20 10H9a6 6 0 0 0 0 12h4M15 5l5 5-5 5',
layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
export:'M12 3v12m-5-7 5-5 5 5M4 13v7h16v-7',
select:'M4 3l16 9-7 1-3 7Z',pen:'M3 21l4-13 9-3 3 3-3 9ZM3 21l7-7m0-2a2 2 0 1 0 4 0 2 2 0 0 0-4 0M14 3l7 7',
pencil:'M4 16L17 3l4 4L8 20l-5 1ZM14 6l4 4',
shapes:'M3 3h12v6M9 15H3V3M10 15a6 6 0 1 0 12 0 6 6 0 0 0-12 0',
rect:'M3 4H21V20H3Z',ellipse:'M2 12a10 9 0 1 0 20 0 10 9 0 1 0-20 0',
star:'M12 2l3 7 7 .5-5.5 5 1.8 7-6.3-4-6.3 4 1.8-7-5.5-5L9 9Z',
triangle:'M12 3L22 20H2Z',line:'M3 21L21 3',text:'M4 7V4h16v3M12 4v16M8 20h8',
hand:'M6 13V6a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-6a1.7 1.7 0 0 1 3.4 0v7-4a1.7 1.7 0 0 1 3.4 0v7q0 7-7 7-4 0-6-3l-4-6q0-3 3.4 0Z',
plus:'M4 12h16M12 4v16',close:'M5 5l14 14M19 5 5 19',ok:'M4 12l5 5L20 6',
copy:'M9 9h12v12H9ZM15 6V3H3v12h3',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
props:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7ZM13 14h4v6h-4Z',
down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',eye:'M2 12q10-15 20 0-10 15-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',hide:'M3 3l18 18M2 12q10-15 20 0-10 15-20 0',
nodes:'M3 20Q5 7 19 5M15 2h7v7h-7ZM2 16h6v6H2Z',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
}
const icon=(k,n=22)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[k]+'"/></svg>'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,i='',cls='',label=t)=>'<button data-act="'+a+'" class="'+cls+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+(i?icon(i):'')+(t?'<span>'+esc(t)+'</span>':'')+'</button>'
const row=(s,cl='')=>'<div class="row '+cl+'">'+s+'</div>'
const names={image:'Изображение',frame:'Рамка',select:'Выбор',pencil:'Карандаш',pen:'Перо',shapes:'Фигуры',text:'Текст',hand:'Рука',rect:'Прямоугольник',ellipse:'Эллипс',star:'Звезда',triangle:'Треугольник',line:'Линия',nodes:'Узлы'}
const palette=['#172549','#324994','#6151ed','#9182ff','#e986cc','#fa4868','#ff673d','#ffbf53','#ffdfab','#fff3dc','#ffffff','#5ccac1','#1e806a','#17171d']
const clone=o=>JSON.parse(JSON.stringify(o)), clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),rd=v=>Math.round(v*100)/100
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8)
const base=(type,x,y,w,h,fill='#6151ed')=>({id:uid(),type,x,y,w,h,fill,stroke:'#172549',sw:0,a:0,o:100,r:[0,0,0,0]})
const empty=(title='Без названия',w=1080,h=1080)=>({id:uid(),title,w,h,bg:'#ffffff',items:[]})
// Measure the same SVG geometry that is drawn, including closing and smoothed segments.
function curveBox(points,closed,smooth){
 const el=document.createElementNS('http://www.w3.org/2000/svg','path')
 el.setAttribute('d',path(points,closed,smooth))
 el.setAttribute('visibility','hidden')
 stage.append(el)
 try{return el.getBBox()}finally{el.remove()}
}
function fromPoints(type,pts,closed,fill,sw=0,stroke='#172549'){
 let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity
 for(const [u,v] of pts){x=Math.min(x,u);y=Math.min(y,v);X=Math.max(X,u);Y=Math.max(Y,v)}
 if(type==='pencil'||type==='pen'&&pts.some(p=>p[2]||p[3])){
  const box=curveBox(pts,closed,type==='pencil')
  x=box.x;y=box.y;X=x+box.width;Y=y+box.height
 }
 const w=Math.max(X-x,1),h=Math.max(Y-y,1)
 return {...base(type,x+w/2,y+h/2,w,h,fill),sw,stroke,closed,curveFrame:true,pts:pts.map(([u,v,p=0,q=0])=>[(u-x)/w,(v-y)/h,p/w,q/h])}
}
function example(){
 const d=empty('Алтай',1000,1000),ink='#172549',cream='#fff3dc'
 d.bg='#ffdfab'
 const add=o=>d.items.push(o), poly=(pts,f)=>add(fromPoints('pen',pts,true,f))
 add(base('ellipse',500,456,566,566,'#ff673d'))
 for(let i=0;i<6;i++)add(base('rect',500,410+i*36,600,4+i*3,d.bg))
 poly([[0,560],[200,364],[340,485],[603,270],[810,480],[920,399],[1000,475],[1000,1000],[0,1000]],'#7566be')
 poly([[450,395],[603,270],[735,404],[613,344],[589,382],[557,353]],cream)
 poly([[0,445],[130,525],[265,426],[379,521],[603,270],[539,436],[632,392],[743,515],[925,440],[1000,513],[1000,1000],[0,1000]],'#324994')
 poly([[0,540],[209,615],[335,589],[530,660],[690,569],[817,580],[1000,490],[1000,1000],[0,1000]],ink)
 poly([[540,648],[812,717],[506,796],[873,1000],[387,1000],[644,926],[336,786],[713,720]],'#ff9473')
 for(let [x,y,h] of [[85,751,300],[175,743,201],[252,750,142],[801,681,117],[935,694,322],[864,710,193]]){
  add({...base('triangle',x,y-h*.52,h*.46,h,ink)})
 }
 for(let [x,y,w] of [[157,250,42],[812,218,49],[872,284,19],[229,186,22]])poly([[x,y-w],[x+w*.15,y-w*.15],[x+w*.75,y],[x+w*.15,y+w*.15],[x,y+w],[x-w*.15,y+w*.15],[x-w*.75,y],[x-w*.15,y-w*.15]],ink)
 add({...base('text',500,105,400,86,ink),text:'А Л Т А Й',font:'sans-serif',bold:true})
 for(let x of [251,749])add(base('rect',x,105,59,4,ink))
 return d
}
const demoId='builtin-altai'
function builtinDemo(){const d=example();d.id=demoId;ensureBoards(d);return d}
const demoProject={id:demoId,title:'Алтай',w:1000,h:1000,count:1}
let doc,library=[],storageOK=true,emptyLibrary=false
let localDB, pending=0, failed=false
const projectCache=new Map()
const imageAssets=new Map(),imagePreviews=new Map(),savedAssets=new Set()
async function previewAsset(id,src){
 if(imagePreviews.has(id))return
 const im=new Image();im.src=src;await im.decode()
 const levels=[],c=document.createElement('canvas'),max=Math.max(im.naturalWidth,im.naturalHeight)
 try{
  for(const size of [128,256,512,1280]){
   const ratio=Math.min(1,size/max);c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio))
   c.getContext('2d').drawImage(im,0,0,c.width,c.height)
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',.88))
   if(!blob)throw Error('Preview failed')
   levels.push({size,url:URL.createObjectURL(blob)})
   if(ratio===1)break
  }
  imagePreviews.set(id,levels)
 }catch(e){for(const p of levels)URL.revokeObjectURL(p.url);throw e}
 finally{c.width=c.height=0}
}
function imagePreview(o){
 const levels=imagePreviews.get(o.asset)
 if(!Array.isArray(levels))return levels
 const size=Math.max(o.w,o.h)*scale*Math.min(2,devicePixelRatio||1)
 return (levels.find(p=>p.size>=size)||levels.at(-1)).url
}
async function prepareImages(d){
 for(const o of d.items||[]){if(o.type!=='image')continue
  if(o.src){o.asset=uid();imageAssets.set(o.asset,o.src);delete o.src}
  if(!imageAssets.has(o.asset)){const src=await dbRead('asset:'+o.asset);if(!src)throw Error('Missing image');imageAssets.set(o.asset,src);savedAssets.add(o.asset)}
  try{await previewAsset(o.asset,imageAssets.get(o.asset))}catch{imagePreviews.set(o.asset,imageAssets.get(o.asset))}
 }
 return d
}
function assetEntries(d){return [...new Set(d.items.filter(o=>o.type==='image').map(o=>o.asset))].filter(id=>!savedAssets.has(id)).map(id=>['asset:'+id,imageAssets.get(id)])}
function portableProject(d){const copy=clone(d);for(const o of copy.items)if(o.type==='image'){o.src=imageAssets.get(o.asset)||o.src;if(!o.src)throw Error('Missing image');delete o.asset}return copy}
function openLocalDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open('viktor-local',1);q.onupgradeneeded=()=>q.result.createObjectStore('data');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Database blocked'))})}
function dbRead(key){return new Promise((resolve,reject)=>{const q=localDB.transaction('data').objectStore('data').get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
function dbWrite(entries,remove){return new Promise((resolve,reject)=>{let tx;try{tx=localDB.transaction('data','readwrite',{durability:'strict'})}catch{tx=localDB.transaction('data','readwrite')}const store=tx.objectStore('data');for(const [k,v] of entries)store.put(v,k);if(remove)store.delete(remove);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error)})}
let writeQueue=Promise.resolve()
function queueWrite(entries,remove){pending++;storageOK=false;const job=writeQueue.then(()=>dbWrite(entries,remove));writeQueue=job.then(()=>{pending--;storageOK=!pending&&!failed},()=>{pending--;failed=true;storageOK=false;toast('Ошибка сохранения. Не закрывай редактор')});return job}
async function initStorage(){localDB=await openLocalDB();const saved=await dbRead('library');if(saved!==undefined){const loaded=await Promise.all(saved.map(async p=>[p.id,await dbRead('project:'+p.id)]));if(loaded.some(([id,d])=>!d||d.id!==id))throw Error('Missing project');library=saved;for(const [id,d] of loaded){await prepareImages(d);projectCache.set(id,d);const entries=assetEntries(d);if(entries.length){await dbWrite([...entries,['project:'+id,d]]);for(const [key] of entries)savedAssets.add(key.slice(6))}}doc=clone(projectCache.get(library[0]?.id)||builtinDemo());return}if(!emptyLibrary)migrate();const entries=[];for(const p of library){const d=JSON.parse(localStorage.getItem('viktor:'+p.id));if(!d||d.id!==p.id)throw Error('Missing legacy project');await prepareImages(d);projectCache.set(p.id,d);entries.push(...assetEntries(d),['project:'+p.id,d])}await dbWrite([...entries,['library',library]]);doc=clone(projectCache.get(library[0]?.id)||builtinDemo())}
function requestDurableStorage(){if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{})}
window.addEventListener('pointerdown',requestDurableStorage,{once:true})
window.addEventListener('beforeunload',e=>{if(pending||failed){e.preventDefault();e.returnValue=''}})
try{const saved=localStorage.getItem('viktor.projects');library=JSON.parse(saved||'[]');emptyLibrary=saved!==null&&!library.length;doc=JSON.parse(localStorage.getItem('viktor:'+library[0]?.id)||'null')}catch{}
if(!doc)doc=builtinDemo()
function migrate(){
 if(library.length)return
 try{
 const v=JSON.parse(localStorage.getItem('viktor1'))
 if(!v||!Array.isArray(v.r)||!(v.fill==='gradient'||/^#[0-9a-f]{6}$/i.test(v.fill)))return
 const d=empty('Из прототипа',Math.max(500,v.w),Math.max(400,v.h))
 d.items.push({...base('rect',d.w/2+v.x,d.h/2+v.y,v.w,v.h,v.fill),r:v.r,a:v.a,o:v.o})
 localStorage.setItem('viktor:'+d.id,JSON.stringify(d))
 library.push({id:d.id,title:d.title,w:d.w,h:d.h})
 }catch{}
}
let selected='',tool='select',mode='',historyBack=[],historyNext=[],snapshot=null
let snapEnabled=true
try{snapEnabled=localStorage.getItem('viktor.snap')!=='off'}catch{}
let zoom=1,pan=[0,0],scale=1,offset=[0,0],ink='#172549',weight=9,fill='#6151ed',draft=null,gesture=null,guide=[],node=-1
// Selection is transient. Only edits to the selected objects enter undo history.
let selectedBoardId=null,boardDeleteReturn='boards'
let selectionIds=new Set(),boardSelection=new Set(),boardAnchor=null,boardListScroll=0,boardPress=null
function selectIds(ids=[]){
 selectionIds=new Set([...ids].filter(id=>!doc.items.find(o=>o.id===id)?.locked))
 selected=Array.from(selectionIds).at(-1)||''
 if(selectionIds.size)selectedBoardId=null
}
function selectedBoard(){return doc.boards.find(b=>b.id===selectedBoardId)}
function selectBoard(id){
 if(!doc.boards.some(b=>b.id===id))return
 selectIds();selectedBoardId=id;doc.active=id;tool='select'
}
function toggleId(id){
 const next=new Set(selectionIds)
 if(next.has(id))next.delete(id)
 else next.add(id)
 selectIds(next)
}
function chosen(){return doc.items.filter(o=>!o.hidden&&selectionIds.has(o.id))}
function corners(o){
 return [[0,0],[o.w,0],[o.w,o.h],[0,o.h]].map(p=>world(o,...p))
}
function frameFor(items){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const o of items)for(const [x,y] of corners(o)){
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t,a:0}
}
function outline(o){
 return '<polygon points="'+corners(o).map(screenPt).join(' ')+'" fill="#6146ec" fill-opacity=".06" stroke="#6747ff" stroke-width="1.4" pointer-events="none"/>'
}
function overlay(){
 if(mode==='gradient')return gradientLine()
 if((mode&&mode!=='layers')||draft)return ''
 const g=gesture
 if(g?.kind==='drawBoard'&&g.box){
  const [x,y,w,h]=g.box
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#ffffff" stroke="#a18bff" stroke-width="1" pointer-events="none"/>'
 }
 if(g?.kind==='box'&&g.box){
  const [x,y,w,h]=g.box
  return chosen().map(outline).join('')+'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" stroke="#6146ec" stroke-width="1.6" stroke-dasharray="6 3" fill="#6146ec" fill-opacity=".12" pointer-events="none"/>'
 }
 if(tool==='frame')return chosen().map(outline).join('')
 if(!mode&&tool==='select'&&selectedBoard())return boardHandles(selectedBoard())
 if(selectionIds.size<2)return selection(obj())
 const items=chosen()
 return items.map(outline).join('')+selection(frameFor(items))
}
// Intersect actual outlines, including open strokes. Cache geometry for one drag.
function hitShapes(){
 const byId=new Map(doc.items.map(o=>[o.id,o]))
 return Array.from(stage.querySelectorAll('[data-id]'),group=>{
  const o=byId.get(group.dataset.id),el=group.lastElementChild
  let points
  if(o.type==='text'||o.type==='image')points=corners(o)
  else{
   const len=el.getTotalLength(),n=clamp(Math.ceil(len*scale/3),16,3000)
   points=Array.from({length:n+1},(_,i)=>{
    const p=el.getPointAtLength(i*len/n)
    return world(o,p.x,p.y)
   })
  }
  if(o.type==='text'||o.type==='image'||o.fill!=='none'||o.closed)points.push(points[0])
  return {o,points}
 })
}
function touches({o,points},l,t,r,b){
 const pad=o.sw/2
 let inside=false
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[u,v]=points[i]
  if(o.fill!=='none'&&(y>t)!==(v>t)&&l<x+(t-y)*(u-x)/(v-y))inside=!inside
  if(Math.max(x,u)<l-pad||Math.min(x,u)>r+pad||Math.max(y,v)<t-pad||Math.min(y,v)>b+pad)continue
  if(x===u||y===v)return true
  const xa=(l-pad-x)/(u-x),xb=(r+pad-x)/(u-x),ya=(t-pad-y)/(v-y),yb=(b+pad-y)/(v-y)
  if(Math.max(0,Math.min(xa,xb),Math.min(ya,yb))<=Math.min(1,Math.max(xa,xb),Math.max(ya,yb)))return true
 }
 return inside
}
function marquee(g,p){
 if(!g.geometry)g.geometry=hitShapes()
 const l=Math.min(g.p[0],p[0]),t=Math.min(g.p[1],p[1]),w=Math.abs(p[0]-g.p[0]),h=Math.abs(p[1]-g.p[1])
 g.box=[l,t,w,h]
 let [x,y]=toDoc([l,t]),[r,b]=toDoc([l+w,t+h])
 selectIds(g.geometry.filter(s=>{
  if(!s.o.board)return touches(s,x,y,r,b)
  const a=board(s.o.board),left=Math.max(x,a.x),top=Math.max(y,a.y),right=Math.min(r,a.x+a.w),bottom=Math.min(b,a.y+a.h)
  return left<=right&&top<=bottom&&touches(s,left,top,right,bottom)
 }).map(s=>s.o.id))
 $('context').innerHTML='<strong>Выбрано · '+selectionIds.size+'</strong>'
}
function rotateMany(g,x,y){
 const q=g.o,angleDelta=angle([x,y],q)-angle(g.start,q)
 for(const [o,old] of g.targets){
  const [dx,dy]=rotate([old.x-q.x,old.y-q.y],angleDelta)
  o.x=rd(q.x+dx);o.y=rd(q.y+dy);o.a=rd(old.a+angleDelta)
 }
}
function resizeCorner(g,x,y){
 const pts=corners(g.o),i=Number(g.kind),anchor=pts[(i+2)%4]
 const dx=pts[i][0]-anchor[0],dy=pts[i][1]-anchor[1]
 // Project finger travel onto the original diagonal, including off-centre grabs.
 const factor=1+((x-g.start[0])*dx+(y-g.start[1])*dy)/(dx*dx+dy*dy)
 const minScale=Math.min(1,.01/Math.min(g.o.w,g.o.h))
 scaleSet(g.targets||[[obj(),g.o]],anchor,clamp(factor,minScale,100))
}

const obj=()=>doc.items.find(o=>o.id===selected)
let notice
function toast(t){clearTimeout(notice);$('toast').hidden=false;$('toast').textContent=t;notice=setTimeout(()=>$('toast').hidden=true,2600)}
function persist(){
 if(doc.id===demoId)return
 if(!localDB){storageOK=false;return toast('Локальное хранилище недоступно')}
 const copy=clone(doc)
 library=[{id:doc.id,title:doc.title,w:board().w,h:board().h,count:doc.boards.length},...library.filter(p=>p.id!==doc.id)]
 projectCache.set(doc.id,copy)
 const assets=assetEntries(copy)
 queueWrite([...assets,['project:'+doc.id,copy],['library',clone(library)]]).then(()=>{for(const [key] of assets)savedAssets.add(key.slice(6))},()=>{})
}
function commit(old){
 if(old&&JSON.stringify(old)!==JSON.stringify(doc)){
 if(doc.id===demoId){const id=uid();doc.id=id;if(doc.title==='Алтай')doc.title='Алтай · копия';old.id=id;old.title=doc.title}
 historyBack.push(old);if(historyBack.length>60)historyBack.shift();historyNext=[]
 persist()
 }
 refresh()
}
function change(fn){let old=clone(doc);fn();commit(old)}
function switchDoc(d,save=true,preview=false){
 doc=d;ensureBoards(doc);repairFrames();selectIds();selectedBoardId=null;clearBoardSelection();tool='select';mode=preview?'projects':'';draft=null;historyNext=[];historyBack=[];snapshot=null;fit();if(save)persist();refresh()
}
function fit(){focusId=null;zoom=1;pan=[0,0]}
const rotate=([x,y],a)=>{let t=a*Math.PI/180;return [x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]}
// A one-axis group stretch can make a rotated member's axes non-perpendicular.
function vector(o,x,y){
 if(o.tilt){
  const [u,v]=rotate([0,y],o.tilt)
  x+=u;y=v
 }
 return rotate([x,y],o.a)
}
function world(o,x,y){const [u,v]=vector(o,x-o.w/2,y-o.h/2);return [o.x+u,o.y+v]}
function local(o,x,y){
 let [u,v]=rotate([x-o.x,y-o.y],-o.a)
 if(o.tilt){
  const [a,b]=rotate([0,1],o.tilt)
  v/=b;u-=v*a
 }
 return [u+o.w/2,v+o.h/2]
}
function axisMatrix(o){
 if(!o.tilt)return ''
 const [u,v]=rotate([0,1],o.tilt)
 return 'matrix(1 0 '+u+' '+v+' 0 0) '
}
function path(points,closed,smooth){
 const p=points.map(a=>a.map(rd)),at=i=>p[clamp(i,0,p.length-1)]
 let d='M'+p[0].slice(0,2).join(' ')
 for(let i=1;i<p.length+(closed?1:0);i++){
 let [x,y,a=0,b=0]=p[i-1],[u,v,c=0,e=0]=p[i%p.length]
 if(smooth&&!closed){a=(u-at(i-2)[0])/6;b=(v-at(i-2)[1])/6;c=(at(i+1)[0]-x)/6;e=(at(i+1)[1]-y)/6}
 d+=(a||b||c||e?'C'+[x+a,y+b,u-c,v-e].map(rd).join(' ')+' ':'L')+u+' '+v
 }
 return d+(closed?'Z':'')
}
function coords(o){return o.pts.map(([x,y,a,b])=>[x*o.w,y*o.h,a*o.w,b*o.h])}
function shape(o,live){
 let {w,h,type}=o,body
 if(type==='image')body='<image width="'+w+'" height="'+h+'" href="'+esc((live?imagePreview(o):imageAssets.get(o.asset))||o.src||'')+'" preserveAspectRatio="none"/>'
 else if(type==='ellipse')body='<ellipse cx="'+w/2+'" cy="'+h/2+'" rx="'+w/2+'" ry="'+h/2+'"/>'
 else if(type==='rect'&&o.r.every(r=>r===o.r[0])){
  const half=Math.min(w,h)/2,r=clamp(o.r[0],0,half)
  body=w===h&&r===half
   ?'<circle cx="'+half+'" cy="'+half+'" r="'+half+'"/>'
   :'<rect width="'+w+'" height="'+h+'" rx="'+r+'" ry="'+r+'"/>'
 }
 else if(type==='text')body='<text x="0" y="'+h*.84+'" font-size="'+h+'" font-family="'+o.font+'" font-weight="'+(o.bold?750:400)+'" textLength="'+w+'" lengthAdjust="spacingAndGlyphs" xml:space="preserve">'+esc(o.text)+'</text>'
 else{
 let d
 if(o.pts)d=path(coords(o),o.closed,type==='pencil')
 else if(type==='triangle')d=path([[w/2,0],[w,h],[0,h]],true)
 else if(type==='star')d=path(Array.from({length:10},(_,i)=>{let angle=i*Math.PI/5,r=i%2?.22:.5;return [w*(.5+r*Math.sin(angle)),h*(.5-r*Math.cos(angle))]}),true)
 else{
 const [a,b,c,e]=o.r.map(r=>clamp(r,0,Math.min(w,h)/2))
 const arc=(r,x,y)=>r?'A'+r+' '+r+' 0 0 1 '+x+' '+y:''
 d='M'+a+' 0H'+(w-b)+arc(b,w,b)+'V'+(h-c)+arc(c,w-c,h)+
   'H'+e+arc(e,0,h-e)+'V'+a+arc(a,a,0)+'Z'
 }
 body='<path d="'+d+'"/>'
 }
 let hit=live&&o.pts&&!o.closed?body.replace('/>',' stroke="transparent" stroke-width="'+Math.max(o.sw,20/scale)+'" fill="none"/>'):''
 return (isGradient(o.fill)?paintServer(o):'')+'<g '+(live?'data-id="'+o.id+'" ':'')+'transform="translate('+o.x+' '+o.y+') rotate('+o.a+') '+axisMatrix(o)+'translate('+(-w/2)+' '+(-h/2)+')" opacity="'+o.o/100+'" fill="'+(isGradient(o.fill)?'url(#paint-'+o.id+')':o.fill)+'" stroke="'+(o.sw?o.stroke:'none')+'" stroke-width="'+o.sw+'" stroke-linecap="round" stroke-linejoin="round">'+hit+body+'</g>'
}
// Geometry is relative to the object. Each object owns its SVG paint server.
const warmFill={legacy:true,kind:'linear',a:[0,0],b:[1,.95],stops:[
 {p:0,c:'#ffb046',alpha:100},{p:52,c:'#ff5b32',alpha:100},{p:100,c:'#f23179',alpha:100}
]}
const isGradient=f=>f==='gradient'||typeof f==='object'&&!!f?.stops
const asGradient=f=>f==='gradient'?warmFill:f
const stopCSS=g=>g.stops.map(s=>s.c+Math.round(s.alpha*2.55).toString(16).padStart(2,'0')+' '+s.p+'%').join(',')
function previewFill(f){
 const g=asGradient(f)
 return (g.kind==='linear'?'linear-gradient(125deg,':'radial-gradient(circle,')+stopCSS(g)+')'
}
function paintServer(o){
 const g=asGradient(o.fill)
 const width=g.legacy?1:o.w,height=g.legacy?1:o.h
 const [x,y]=[g.a[0]*width,g.a[1]*height],[u,v]=[g.b[0]*width,g.b[1]*height]
 const tag=g.kind==='linear'?'linearGradient':'radialGradient'
 const coords=g.kind==='linear'?'x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"':'cx="'+x+'" cy="'+y+'" r="'+Math.hypot(u-x,v-y)+'"'
 return '<defs><'+tag+' id="paint-'+o.id+'" '+(g.legacy?'':'gradientUnits="userSpaceOnUse" ')+coords+'>'+g.stops.map(s=>'<stop offset="'+s.p+'%" stop-color="'+s.c+'" stop-opacity="'+s.alpha/100+'"/>').join('')+'</'+tag+'></defs>'
}
let grad,activeStop,gradPointer=null
function applyPaint(f){
 if(obj())for(const item of chosen())item.fill=clone(f)
 else fill=clone(f)
}
function gradientLine(){
 const o=obj()
 if(!o)return ''
 const [a,b]=[grad.a,grad.b].map(([x,y])=>screenPt(world(o,x*o.w,y*o.h)))
 const handle=(p,key,c)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="9" stroke="#26233c" stroke-width="5" fill="'+c+'"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="9" stroke="white" stroke-width="3" fill="none"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="21" fill="transparent" data-grad="'+key+'"/>'
 const line='M'+a+'L'+b
 return '<path d="'+line+'" stroke="#15132c" stroke-width="3"/><path d="'+line+'" stroke="white" stroke-width="1.5"/>'+handle(a,'a',grad.stops[0].c)+handle(b,'b',grad.stops.at(-1).c)
}
function gradientStart(e){
 if(!obj()||gradPointer||e.button!==0)return
 const p=position(e)
 let end=e.target.dataset.grad
 if(!end){
  if(e.target.closest('[data-id]')?.dataset.id!==selected)return
  end='draw'
 }
 stage.setPointerCapture(e.pointerId)
 gradPointer={id:e.pointerId,end,p,old:clone(grad)}
}
function gradientMove(e){
 const drag=gradPointer,o=obj()
 if(!drag||drag.id!==e.pointerId||!o)return
 const p=position(e)
 if(distance(drag.p,p)<3)return
 function relative(pt){
  const [x,y]=local(o,...toDoc(pt))
  return [clamp(x/o.w,-2,3),clamp(y/o.h,-2,3)]
 }
 const next=relative(p),key=drag.end==='draw'?'b':drag.end
 const other=drag.end==='draw'?relative(drag.p):grad[key==='a'?'b':'a']
 if(distance(other,next)<.015)return
 delete grad.legacy
 if(drag.end==='draw')grad.a=other
 grad[key]=next
 syncGrad(true)
}
function gradientEnd(e,cancel=false){
 if(!gradPointer||gradPointer.id!==e.pointerId)return
 if(cancel){grad=gradPointer.old;activeStop=grad.stops[0];syncGrad(true)}
 else gradientMove(e)
 gradPointer=null
}
function gradientPanel(current,apply){
 if(isGradient(current))grad=clone(asGradient(current))
 else if(!grad){
  const c=current&&current.startsWith('#')?current:'#6151ed'
  grad={kind:'linear',a:[0,.5],b:[1,.5],stops:[{p:0,c,alpha:100},{p:100,c:c==='#ffffff'?'#6151ed':'#ffffff',alpha:100}]}
 }
 activeStop=grad.stops[0]
 if(apply)applyPaint(grad)
 symbols.swap='M3 8h17l-4-4M21 16H4l4 4'
 const slider=(id,title,max)=>'<label class="gradRow"><span>'+title+'</span><input id="'+id+'" aria-label="'+title+'" type="range" min="0" max="'+max+'"><output id="'+id+'Val"></output></label>'
 openPanel('gradient','Градиент',
 '<div id="gradPanel">'+row(btn('solid','Цвет')+btn('kind:linear','Линейный')+btn('kind:radial','Радиальный')+ico('reverse','Развернуть цвета','swap'),'gradTabs')+
 '<div id="gradTrack"><div id="gradRail"></div><div id="markers"></div></div>'+
 row('<input type="color" id="stopColor" aria-label="Цвет точки"><input id="stopHex" maxlength="7" aria-label="HEX точки" spellcheck="false">'+ico('addStop','Добавить точку','plus')+ico('delStop','Удалить точку','trash','danger'))+
 slider('stopPos','Позиция',100)+slider('stopAlpha','Непрозрачность',100)+slider('direction','Угол',360)+
 '<small id="gradHint"></small></div>',true)
 $('stopColor').oninput=e=>{activeStop.c=e.target.value;syncGrad(true)}
 $('stopHex').oninput=e=>{
  const c=e.target.value.replace(/^#/,'')
  if(/^[0-9a-f]{6}$/i.test(c)){activeStop.c='#'+c.toLowerCase();syncGrad(true)}
 }
 $('stopHex').onblur=()=>{$('stopHex').value=activeStop.c}
 $('stopHex').onfocus=e=>e.target.select()
 $('stopAlpha').oninput=e=>{activeStop.alpha=+e.target.value;syncGrad(true)}
 $('stopPos').oninput=e=>moveStop(+e.target.value)
 $('direction').oninput=e=>{
  const t=+e.target.value*Math.PI/180
  delete grad.legacy
  const dx=Math.cos(t)/(obj()?.w||1),dy=Math.sin(t)/(obj()?.h||1),r=.5/Math.max(Math.abs(dx),Math.abs(dy))
  grad.a=[.5-r*dx,.5-r*dy];grad.b=[.5+r*dx,.5+r*dy]
  syncGrad(true)
 }
 const track=$('gradTrack')
 let moving=null
 function pos(e){
  const rect=$('gradRail').getBoundingClientRect()
  return clamp(Math.round(100*(e.clientX-rect.left)/rect.width),0,100)
 }
 track.onpointerdown=e=>{
  if(moving!==null)return
  track.setPointerCapture(e.pointerId)
  moving=e.pointerId
  const idx=e.target.closest('[data-stop]')?.dataset.stop
  if(idx!==undefined){
   const target=grad.stops[+idx]
   const same=grad.stops.filter(s=>s.p===target.p)
   activeStop=target===activeStop?same[(same.indexOf(target)+1)%same.length]:target
   syncGrad(false)
  }
  else addStop(pos(e))
 }
 track.onpointermove=e=>{if(moving===e.pointerId)moveStop(pos(e))}
 track.onlostpointercapture=track.onpointercancel=track.onpointerup=()=>moving=null
 syncGrad(false)
}
function moveStop(p){
 activeStop.p=p
 grad.stops.sort((a,b)=>a.p-b.p)
 syncGrad(true)
}
function addStop(p){
 const stops=grad.stops
 if(p===undefined){
  let widest=-1
  for(let i=1;i<stops.length;i++){
   const gap=stops[i].p-stops[i-1].p
   if(gap>widest){widest=gap;p=Math.round(stops[i-1].p+gap/2)}
  }
  if(widest<=1)p=stops[0].p>50?0:100
 }
 const a=stops.filter(s=>s.p<=p).at(-1)||stops[0],b=stops.find(s=>s.p>=p)||stops.at(-1)
 const ratio=a===b||a.p===b.p?0:(p-a.p)/(b.p-a.p)
 const mix=(l,r)=>Math.round(l+ratio*(r-l))
 const byte=(s,i)=>parseInt(s.c.slice(i,i+2),16)
 activeStop={p,alpha:mix(a.alpha,b.alpha),c:'#'+[1,3,5].map(i=>mix(byte(a,i),byte(b,i)).toString(16).padStart(2,'0')).join('')}
 stops.push(activeStop);moveStop(p)
}
function syncGrad(apply){
 if(apply)applyPaint(grad)
 const radial=grad.kind==='radial'
 for(const k of ['linear','radial'])sheet.querySelector('[data-act="kind:'+k+'"]').classList.toggle('active',grad.kind===k)
 $('gradRail').style.backgroundImage='linear-gradient(to right,'+stopCSS(grad)+'),repeating-conic-gradient(#ddd 0 25%,white 0 50%)'
 $('markers').innerHTML=grad.stops.map((s,i)=>'<button data-stop="'+i+'" aria-label="Точка '+(i+1)+' · '+s.p+'%" class="'+(activeStop===s?'current':'')+'" style="left:'+s.p+'%;--paint:'+s.c+'"></button>').join('')
 $('stopColor').value=activeStop.c
 if(document.activeElement!==$('stopHex'))$('stopHex').value=activeStop.c
 sheet.querySelector('[data-act="delStop"]').disabled=grad.stops.length<=2
 const angle=Math.round((Math.atan2((grad.b[1]-grad.a[1])*(obj()?.h||1),(grad.b[0]-grad.a[0])*(obj()?.w||1))*180/Math.PI+360)%360)
 for(const [id,n] of [['stopPos',activeStop.p],['stopAlpha',activeStop.alpha],['direction',angle]]){
  $(id).value=n;$(id+'Val').value=n+(id==='direction'?'°':'%')
 }
 $('direction').parentElement.hidden=radial
 $('gradHint').textContent=obj()?(radial?'Тяни ручки на фигуре для смены центра и радиуса':'Проведи по фигуре, чтобы задать направление'):'Коснись полосы, чтобы добавить цвет'
 draw()
}
function gradAction(a,k){
 if(a==='kind'){
  if(k===grad.kind)return
  delete grad.legacy;grad.kind=k;grad.a=k==='radial'?[.5,.5]:[0,.5];grad.b=[1,.5]
 }else if(a==='reverse'){
  grad.stops.reverse().forEach(s=>s.p=100-s.p)
 }else if(a==='addStop')return addStop()
 else if(a==='delStop'){
  if(grad.stops.length<=2)return
  const index=grad.stops.indexOf(activeStop)
  grad.stops.splice(index,1);activeStop=grad.stops[Math.max(0,index-1)]
 }else if(a==='solid'){
  applyPaint(activeStop.c);return colors('fill',obj())
 }
 syncGrad(true)
}

// Objects use workspace coordinates. null ownership is the free space above all boards.
let focusId=null
function ensureBoards(d){
 if(!d.boards?.length){
  const first={id:uid(),title:'Холст 1',x:0,y:0,w:d.w,h:d.h,bg:d.bg,unit:d.unit||'px'}
  d.boards=[first];d.active=first.id
  for(const o of d.items)o.board=first.id
 }
}
function board(id=doc.active){return doc.boards.find(b=>b.id===id)||doc.boards[0]}
function under(x,y){return doc.boards.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.id??null}
function put(o,id){
 o.board=id
 if(id)doc.active=id
 doc.items.push(o)
}
function arrange(){
 let x=0
 for(const b of doc.boards){
  const dx=x-b.x
  if(dx)for(const o of doc.items)if(o.board===b.id)o.x+=dx
  b.x=x;x+=b.w+Math.max(80,b.w*.12)
 }
}
function workspace(browsing){
 if(!browsing&&typeof focusId==='object'&&focusId)return focusId
 if(!browsing&&focusId){
  const b=doc.boards.find(t=>t.id===focusId)
  if(b)return b
 }
 let x=Math.min(...doc.boards.map(t=>t.x)),y=Math.min(...doc.boards.map(t=>t.y)),r=Math.max(...doc.boards.map(t=>t.x+t.w)),b=Math.max(...doc.boards.map(t=>t.y+t.h))
 if(browsing){
  const outside=doc.items.filter(t=>!t.hidden&&!t.board)
  if(outside.length){
   const f=frameFor(outside)
   x=Math.min(x,f.x-f.w/2);y=Math.min(y,f.y-f.h/2)
   r=Math.max(r,f.x+f.w/2);b=Math.max(b,f.y+f.h/2)
  }
 }
 return {x,y,w:r-x,h:b-y}
}
// Keep SVG nodes alive across frames; update only changed markup and ordering.
const svgNS='http://www.w3.org/2000/svg'
let sceneRoot,sceneOverlay,sceneGuide,sceneBoards=new Map(),sceneObjects=new Map()
function svgNode(tag){return document.createElementNS(svgNS,tag)}
function setAttr(el,k,v){v=String(v);if(el.getAttribute(k)!==v)el.setAttribute(k,v)}
function markup(el,value){if(el._markup!==value){el.innerHTML=value;el._markup=value}}
function orderNodes(parent,nodes){
 let cursor=parent.firstChild
 for(const node of nodes){if(node===cursor)cursor=cursor.nextSibling;else parent.insertBefore(node,cursor)}
 while(cursor){const next=cursor.nextSibling;cursor.remove();cursor=next}
}
function updateScene(temp,browsing,x,y){
 if(!sceneRoot||!sceneRoot.isConnected){
  stage.innerHTML='<defs><pattern id="checks" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="white"/><path d="M0 0h8v8H0ZM8 8h8v8H8Z" fill="#eeeef4"/></pattern></defs>'
  sceneRoot=svgNode('g');sceneGuide=svgNode('g');sceneOverlay=svgNode('g');stage.append(sceneRoot,sceneOverlay)
  sceneBoards=new Map();sceneObjects=new Map()
 }
 setAttr(sceneRoot,'transform','translate('+x+' '+y+') scale('+scale+')')
 const buckets=new Map([[null,[]]]),alive=new Set(),boardAlive=new Set(),ordered=[]
 const margin=96,left=(-x-margin)/scale,top=(-y-margin)/scale,right=(stage.clientWidth-x+margin)/scale,bottom=(stage.clientHeight-y+margin)/scale
 for(const b of doc.boards)buckets.set(b.id,[])
 for(const o of doc.items){
  if(o.hidden||!buckets.has(o.board))continue
  alive.add(o.id)
  let node=sceneObjects.get(o.id)
  if(!node){node=svgNode('g');sceneObjects.set(o.id,node)}
  const pad=(o.sw||0)/2+20/scale,rad=Math.hypot(o.w,o.h)+pad
  const visible=o.x+rad>=left&&o.x-rad<=right&&o.y+rad>=top&&o.y-rad<=bottom
  if(!visible){node.remove();continue}
  const signature=JSON.stringify(o)+(o.pts&&!o.closed?'@'+scale:'')+(o.type==='image'?'@'+imagePreview(o):'')
  const html=node._signature===signature?node._markup:shape(o,true)
  node._signature=signature
  if(node._markup!==html){
   const split=html.indexOf('<g data-id='),close=html.indexOf('>',split),prefix=html.slice(0,split),body=html.slice(close+1)
   if(split>=0&&node._prefix===prefix&&node._body===body&&node.lastElementChild){
    const group=node.lastElementChild
    for(const [_,key,value] of html.slice(split,close).matchAll(/([\w-]+)="([^"]*)"/g))setAttr(group,key,value)
    node._markup=html
   }else{markup(node,html);node._prefix=prefix;node._body=body}
  }
  buckets.get(o.board).push(node)
 }
 for(const [id,node] of sceneObjects)if(!alive.has(id)){node.remove();sceneObjects.delete(id)}
 if(temp&&buckets.has(draft.board)){const node=svgNode('g');markup(node,temp);buckets.get(draft.board).push(node)}
 for(const [i,b] of doc.boards.entries()){
  boardAlive.add(b.id)
  let entry=sceneBoards.get(b.id)
  if(!entry){const root=svgNode('g'),back=svgNode('g'),content=svgNode('g'),label=svgNode('g');root.append(back,content,label);entry={root,back,content,label};sceneBoards.set(b.id,entry)}
  const rect=' x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'"',clip='paper'+i
  markup(entry.back,'<clipPath id="'+clip+'"><rect'+rect+'/></clipPath><rect'+rect+' fill="url(#checks)"/><rect'+rect+' fill="'+b.bg+'"/>')
  setAttr(entry.content,'clip-path','url(#'+clip+')')
  orderNodes(entry.content,buckets.get(b.id))
  let label=''
  if(!browsing){
   const active=['boards','dropBoard'].includes(mode)?(boardSelection.size?boardSelection.has(b.id):b.id===doc.active):selectedBoardId===b.id,col=active?'#6146ec':'#656782'
   if(active)label+='<rect'+rect+' fill="none" stroke="'+col+'" stroke-width="'+1.5/scale+'" pointer-events="none"/>'
   const n=Math.floor(b.w*scale/8),title=n<4?i+1:b.title.length>n?b.title.slice(0,n-1)+'…':b.title
   const labelWidth=Math.min(b.w,Math.max(44/scale,String(title).length*8/scale+12/scale))
   label+='<rect x="'+b.x+'" y="'+(b.y-50/scale)+'" width="'+labelWidth+'" height="'+34/scale+'" fill="transparent" data-board="'+b.id+'"/>'
   label+='<text x="'+b.x+'" y="'+(b.y-22/scale)+'" font-size="'+12/scale+'" font-weight="600" fill="'+col+'" data-board="'+b.id+'">'+esc(String(title))+'</text>'
  }
  markup(entry.label,label);ordered.push(entry.root)
 }
 for(const [id,entry] of sceneBoards)if(!boardAlive.has(id)){entry.root.remove();sceneBoards.delete(id)}
 markup(sceneGuide,guide.join(''))
 orderNodes(sceneRoot,[...ordered,...buckets.get(null),sceneGuide])
 markup(sceneOverlay,overlay())
}
function clearBoardSelection(){
 boardSelection.clear();boardAnchor=null;boardListScroll=0
}
function paintBoardSelection(){
 if(mode!=='boards')return
 const multi=boardSelection.size>0,bar=$('boardActions'),list=$('boardList')
 if(!bar||!list)return
 bar.innerHTML=multi?btn('copyBoards','Дублировать','copy','grow')+btn('dropBoards','Удалить','trash','danger grow'):btn('addBoard','Холст','plus','primary')+btn('overview','Показать всё','fit')
 sheet.querySelector('h3').textContent=multi?'Выбрано · '+boardSelection.size:'Холсты · '+doc.boards.length
 list.classList.toggle('board-multi',multi)
 for(const b of list.querySelectorAll('[data-act^="focus:"]')){
  const id=b.dataset.act.slice(6)
  b.classList.toggle('active',multi?boardSelection.has(id):doc.active===id)
  if(multi)b.setAttribute('aria-pressed',String(boardSelection.has(id)));else b.removeAttribute('aria-pressed')
 }
 draw()
}
function toggleBoard(id,range=false,modifier=false){
 if(!doc.boards.some(b=>b.id===id))return
 const first=!boardSelection.size
 if(first){selectIds();selectedBoardId=null;tool='select';boardAnchor=modifier||range?doc.active:id}
 if(range){
  const ids=doc.boards.map(b=>b.id),a=ids.indexOf(boardAnchor),b=ids.indexOf(id)
  for(const k of ids.slice(Math.min(a<0?b:a,b),Math.max(a<0?b:a,b)+1))boardSelection.add(k)
 }else{
  if(first&&modifier&&doc.active!==id)boardSelection.add(doc.active)
  if(boardSelection.has(id))boardSelection.delete(id);else boardSelection.add(id)
  boardAnchor=id
 }
 if(!boardSelection.size)boardAnchor=null
 paintBoardSelection()
}
function boardsPanel(){
 if(mode==='boards')boardListScroll=$('boardList')?.scrollTop||0
 boardSelection=new Set([...boardSelection].filter(id=>doc.boards.some(b=>b.id===id)))
 const rows=doc.boards.map((b,i)=>'<div class="row board-row" data-board-row="'+b.id+'">'+btn('focus:'+b.id,(i+1)+' · '+b.title,'','grow '+(b.id===doc.active?'active':''))+'<small>'+display(b.w,b.unit)+' × '+display(b.h,b.unit)+' '+unitText(b.unit)+'</small>'+ico('editBoard:'+b.id,'Параметры холста','props')+(doc.boards.length>1?ico('dropBoard:'+b.id,'Удалить холст','trash','danger'):'')+'</div>').join('')
 openPanel('boards','Холсты · '+doc.boards.length,'<div class="row" id="boardActions"></div><div class="list" id="boardList">'+rows+'</div>')
 paintBoardSelection();$('boardList').scrollTop=boardListScroll
}
function focusBoard(id){
 selectBoard(id);fit();focusId=id;persist();closePanel()
}
function confirmBoards(ids){
 const targets=doc.boards.filter(b=>ids.includes(b.id))
 if(!targets.length)return
 if(targets.length>=doc.boards.length)return toast('Оставь хотя бы один холст')
 boardDeleteReturn=mode==='boards'?'boards':'editor'
 boardListScroll=$('boardList')?.scrollTop||0
 const title=targets.length===1?'Удалить «'+targets[0].title+'»?':'Удалить холсты ('+targets.length+')?'
 openPanel('dropBoard',title,'<small>Объекты останутся в рабочей области.</small>'+row(btn('back','Отмена')+btn('confirmBoards:'+targets.map(b=>b.id).join(','),'Удалить','','danger')))
}
function removeBoards(ids){
 const targets=new Set(ids.filter(id=>doc.boards.some(b=>b.id===id)))
 if(!targets.size||targets.size>=doc.boards.length)return
 change(()=>{
  doc.boards=doc.boards.filter(t=>!targets.has(t.id))
  for(const o of doc.items)if(targets.has(o.board))o.board=null
  doc.active=board().id;boardSelection.clear();boardAnchor=null;selectIds();selectedBoardId=null;fit()
 })
 if(boardDeleteReturn==='boards')boardsPanel();else closePanel()
}
function duplicateBoards(ids=boardSelection){
 const inList=mode==='boards',sources=doc.boards.filter(b=>ids.has(b.id))
 if(!sources.length)return
 const dx=Math.max(...doc.boards.map(b=>b.x+b.w))+80-Math.min(...sources.map(b=>b.x))
 change(()=>{
  const map=new Map(),copies=sources.map(b=>{
   const copy={...clone(b),id:uid(),title:b.title+' · копия',x:b.x+dx}
   map.set(b.id,copy.id);return copy
  })
  const items=doc.items.filter(o=>map.has(o.board)).map(o=>({...clone(o),id:uid(),board:map.get(o.board),x:o.x+dx}))
  doc.boards.push(...copies);doc.items.push(...items)
  if(inList){boardSelection=new Set(copies.map(b=>b.id));boardAnchor=copies.at(-1).id;doc.active=boardAnchor;selectIds();selectedBoardId=null}else selectBoard(copies.at(-1).id)
  fit()
 })
 if(inList){boardsPanel();const list=$('boardList');list.scrollTop=list.scrollHeight}
}
const screenPt=([x,y])=>[offset[0]+x*scale,offset[1]+y*scale]
const dot=([x,y],k,r=6,color='white')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="#6146ec" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="16" fill="transparent" data-h="'+k+'"/>'
// SVG uses 96 document pixels per inch. Zoom never enters these conversions.
const unit=()=>board().unit==='mm'?'mm':'px'
const unitText=u=>u==='mm'?'мм':'px'
const perUnit=u=>u==='mm'?96/25.4:1
const display=(n,u=unit())=>String(rd(n/perUnit(u))).replace('.',',')
const sizeText=o=>display(o.w)+' × '+display(o.h)+' '+unitText(unit())
const dimensions=()=>selectedBoard()?boardFrame(selectedBoard()):selectionIds.size>1?frameFor(chosen()):obj()
const boardFrame=b=>({...b,x:b.x+b.w/2,y:b.y+b.h/2,a:0})
const readNumber=s=>Number(s.trim().replace(',','.'))
const units=u=>['px','mm'].map(v=>btn('units:'+v,unitText(v),'',v===u?'active':'')).join('')
function placeSize(W,H,bottom){
 const el=$('measure'),o=dimensions()
 el.hidden=!o||!!mode||tool!=='select'||!!draft||gesture?.kind==='box'
 if(el.hidden)return
 const points=corners(o).map(screenPt),ys=points.map(p=>p[1])
 const top=Math.min(...ys),low=Math.max(...ys),cx=screenPt([o.x,o.y])[0]
 const limit=H-bottom-46
 let y=low+17
 if(y>limit)y=top-82>=54?top-82:limit
 const spin=screenPt(world(o,o.w/2,-34/scale))
 if(!selectedBoard()&&Math.abs(spin[1]-y-22)<33&&Math.abs(spin[0]-cx)<88&&y+40<limit)y+=40
 el.textContent=sizeText(o)
 el.style.left=clamp(cx-el.offsetWidth/2,5,W-el.offsetWidth-5)+'px'
 el.style.top=clamp(y,Math.min(54,limit),limit)+'px'
}
function edges(o,pt){
 const {w,h}=o
 const mid=(k,x,y,horizontal)=>{
  const [u,v]=pt(x,y)
  return '<g transform="translate('+u+' '+v+') rotate('+(o.a+(horizontal?0:90+(o.tilt||0)))+')"><rect x="-8" y="-3.5" rx="3.5" width="16" height="7" stroke="#6146ec" stroke-width="1.6" fill="white"/><rect x="-16" y="-13" width="32" height="26" fill="transparent" data-h="'+k+'"/></g>'
 }
 return (w*scale>=54?mid('top',w/2,0,true)+mid('bottom',w/2,h,true):'')+
 (h*scale>=54?mid('left',0,h/2,false)+mid('right',w,h/2,false):'')
}
const edgeAxes={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]}
function stretch(g,x,y){
 const q=g.o,[sx,sy]=edgeAxes[g.kind]
 const [u0,v0]=local(q,...g.start),[u1,v1]=local(q,x,y)
 const dx=u1-u0,dy=v1-v0
 const w=Math.max(.01,q.w+sx*dx),h=Math.max(.01,q.h+sy*dy)
 if(g.targets){
  const center=world(q,(1-sx)*q.w/2,(1-sy)*q.h/2)
  stretchSet(g.targets,center,w/q.w,h/q.h)
 }else{
  const [u,v]=vector(q,sx*(w-q.w)/2,sy*(h-q.h)/2)
  const o=obj()
  o.x=q.x+u;o.y=q.y+v
  resizeItem(o,w,h,q.r)
 }
}
function stretchSet(targets,[cx,cy],fx,fy){
 for(const [o,old] of targets){
  o.x=cx+(old.x-cx)*fx;o.y=cy+(old.y-cy)*fy
  if(!old.tilt&&old.a%180===0){
   resizeItem(o,old.w*fx,old.h*fy,old.r)
   continue
  }
  const [a,b]=vector(old,1,0),[c,d]=vector(old,0,1)
  const ux=a*fx,uy=b*fy,vx=c*fx,vy=d*fy
  const rad=180/Math.PI
  o.a=old.a+Math.atan2(a*uy-b*ux,a*ux+b*uy)*rad
  const tilt=Math.atan2(-(ux*vx+uy*vy),ux*vy-uy*vx)*rad
  o.tilt=Math.abs(tilt)<1e-10?0:tilt
  resizeItem(o,old.w*Math.hypot(ux,uy),old.h*Math.hypot(vx,vy),old.r)
 }
}
function resizeItem(o,w,h,r){
 o.w=w;o.h=h;o.r=r.map(n=>Math.min(n,w/2,h/2))
}
function scaleSet(targets,[cx,cy],factor){
 for(const [o,old] of targets){
  o.x=cx+(old.x-cx)*factor;o.y=cy+(old.y-cy)*factor
  o.w=old.w*factor;o.h=old.h*factor;o.sw=old.sw*factor
  o.r=old.r.map(r=>r*factor)
 }
}
let sizing,canvasUnit,canvasPixels
function openSize(axis='w'){
 backMode=mode;snapshot=clone(doc);oldInk=ink;oldFill=fill;oldWeight=weight
 const b=selectedBoard(),items=b?[b]:chosen()
 if(!items.length){snapshot=null;return}
 sizing={board:!!b,axis,locked:items.length>1,group:items.length>1,original:clone(dimensions()),targets:items.map(o=>[o,clone(o)])}
 step=1
 sizePanel()
}
function adjustSize(k,value){
 const {original,targets,group,locked}=sizing
 const n=value*perUnit(unit())
 if(!Number.isFinite(n)||n<(sizing.board?16:.001)||n>(sizing.board?4096:50000))return false
 if(sizing.board){
  const b=selectedBoard(),other=k==='w'?'h':'w',v=locked?n*sizing.ratio[k]:b[other]
  if(v<16||v>4096)return false
  b[k]=n;b[other]=v;return true
 }
 if(group)scaleSet(targets,[original.x,original.y],n/original[k])
 else{
  const o=obj(),other=k==='w'?'h':'w'
  const otherValue=locked?n*sizing.ratio[k]:o[other]
  if(otherValue<.001||otherValue>50000)return false
  resizeItem(o,k==='w'?n:otherValue,k==='h'?n:otherValue,targets[0][1].r)
 }
 return true
}
function sizePanel(){
 const {axis,group,locked}=sizing
 const input=k=>'<label class="dim"><small>'+labels[k]+'</small><input inputmode="decimal" id="dim'+k+'" aria-label="'+labels[k]+'" value="'+display(dimensions()[k])+'"></label>'
 const lockIcon=locked?'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3':'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0'
 symbols.lock=lockIcon
 openPanel('dimensions',sizing.board?'Размеры холста':group?'Размер выделения':'Размеры',
 row(input('w')+(group?'<span>×</span>':ico('lock','Сохранять пропорции','lock',locked?'active':''))+input('h'))+
 row(btn('nudge:-1','−')+units(unit())+btn('nudge:1','+'),'spread')+
 '<svg id="ruler"></svg>'+row('<small>Шаг</small>'+[.1,1,10].map(s=>btn('dimstep:'+s,String(s).replace('.',','),'',s===step?'active':'')).join('')+btn('restoreDim','Сброс'),'wrap')+
 '<small>'+(group?'Пропорции выделения сохраняются. ':'')+'96 px = 25,4 мм</small>',true)
 for(const k of ['w','h']){
  const input=$('dim'+k)
  input.onfocus=()=>{sizing.axis=k;input.select();sizeTicks()}
  input.oninput=()=>{
   const valid=adjustSize(k,readNumber(input.value))
   input.setAttribute('aria-invalid',!valid)
   if(valid){const other=k==='w'?'h':'w';$('dim'+other).value=display(dimensions()[other]);sizeTicks();draw()}
  }
  input.onblur=()=>{if(input.getAttribute('aria-invalid')!=='true')input.value=display(dimensions()[k])}
 }
 const r=$('ruler')
 let x,start
 r.onpointerdown=e=>{document.activeElement?.blur();r.setPointerCapture(e.pointerId);x=e.clientX;start=dimensions()[sizing.axis]/perUnit(unit())}
 r.onpointermove=e=>{if(r.hasPointerCapture(e.pointerId))setDim(start+Math.round((x-e.clientX)/12)*step)}
 sizeTicks()
}
function setDim(value){
 if(!adjustSize(sizing.axis,Math.max(.01,value)))return
 for(const k of ['w','h']){
  $('dim'+k).value=display(dimensions()[k]);$('dim'+k).removeAttribute('aria-invalid')
 }
 sizeTicks();draw()
}
function sizeTicks(){
 const k=sizing.axis
 for(const a of ['w','h'])$('dim'+a).parentElement.classList.toggle('current',a===k)
 ticks(dimensions()[k]/perUnit(unit()),sizing.board?16/perUnit(unit()):0,(sizing.board?4096:50000)/perUnit(unit()))
}
function parseCanvas(){
 return ['cw','ch'].map((key,i)=>{
  const s=$(key).value
  return s===display(canvasPixels[i],canvasUnit)?canvasPixels[i]:readNumber(s)*perUnit(canvasUnit)
 })
}
function showCanvasUnits(u){
 canvasUnit=u
 $('cw').value=display(canvasPixels[0],u);$('ch').value=display(canvasPixels[1],u)
 $('unitBar').innerHTML=units(u)+'<small>96 px = 25,4 мм</small>'
}

function boardHandles(b){
 const o=boardFrame(b),pt=(x,y)=>screenPt([b.x+x,b.y+y]),w=b.w,h=b.h
 const pts=[[0,0],[w,0],[w,h],[0,h]].map(p=>pt(...p))
 return '<polygon points="'+pts.join(' ')+'" pointer-events="none" fill="none" stroke="#6747ff" stroke-width="1.8"/>'+edges(o,pt).replaceAll('data-h="','data-h="board-')+pts.map((p,i)=>dot(p,'board-'+i,6)).join('')
}
// A frame resize changes its boundary, not the scale of its contents.
function resizeBoard(g,p){
 const q=g.original,b=g.target,dx=(p[0]-g.p[0])/g.scale,dy=(p[1]-g.p[1])/g.scale
 const k=g.handle,axes=edgeAxes[k]||[[-1,-1],[1,-1],[1,1],[-1,1]][Number(k)]
 const [sx,sy]=axes
 let w=q.w,h=q.h
 if(sx&&sy){
  const f=clamp(1+(sx*q.w*dx+sy*q.h*dy)/(q.w*q.w+q.h*q.h),Math.max(16/q.w,16/q.h),Math.min(4096/q.w,4096/q.h))
  w=q.w*f;h=q.h*f
 }else{
  if(sx)w=clamp(q.w+sx*dx,16,4096)
  if(sy)h=clamp(q.h+sy*dy,16,4096)
 }
 b.w=rd(w);b.h=rd(h)
 b.x=rd(q.x+(sx<0?q.w-b.w:0));b.y=rd(q.y+(sy<0?q.h-b.h:0))
 // Preserve the local positions of children when the top or left origin moves.
 for(const [o,x,y] of g.children){o.x=rd(x+b.x-q.x);o.y=rd(y+b.y-q.y)}
}
function selection(o){
 if(!o||o.hidden||draft||!['select','nodes'].includes(tool)||(mode&&mode!=='layers'))return ''
 const pt=(x,y)=>screenPt(world(o,x,y)),w=o.w,h=o.h
 if(tool==='nodes'&&o.pts){
 const pts=coords(o)
 let handles=''
 if(node>=0&&pts[node]&&o.type==='pen'){
 const [x,y,a,b]=pts[node],dx=a||b?a:32/scale,end=pt(x+dx,y+b),start=pt(x-dx,y-b)
 handles='<path stroke="#6146ec" d="M'+start+'L'+end+'"/>'+dot(end,'out',5)+dot(start,'in',5)
 }
 return handles+pts.map(([x,y],i)=>dot(pt(x,y),'n'+i,5,node===i?'#6146ec':'white')).join('')
 }
 let pts=[[0,0],[w,0],[w,h],[0,h]].map(p=>pt(...p)),top=pt(w/2,0),spin=pt(w/2,-34/scale)
 return '<polygon points="'+pts.join(' ')+'" pointer-events="none" fill="none" stroke="#6747ff" stroke-width="1.6"/><path d="M'+top+'L'+spin+'" stroke="#6747ff"/>'+edges(o,pt)+pts.map((p,i)=>dot(p,i)).join('')+dot(spin,'rotate',7,'#6146ec')
}
function draw(anchor=null){
 const W=stage.clientWidth,H=stage.clientHeight,wide=innerWidth>=760
 const browsing=mode==='projects'
 const portraitDock=!mode&&matchMedia('(orientation:portrait)').matches
 const bottom=browsing||portraitDock||mode?Math.ceil(stage.getBoundingClientRect().bottom-nav.parentElement.getBoundingClientRect().top)+8:wide?nav.parentElement.offsetHeight+30:0
 const view=gesture?.view||workspace(browsing)
 const top=browsing?(innerHeight<=500?0:70):H<300?32:56
 $('toast').style.bottom=portraitDock?bottom+'px':''
 scale=Math.max(.001,Math.min((W-(wide?110:32))/view.w,Math.max(browsing?1:60,H-top-bottom-36)/view.h))*(browsing?1:zoom)
 offset=[(W-view.w*scale)/2-view.x*scale+(browsing?0:pan[0]),(H+top-bottom-view.h*scale)/2-view.y*scale+(browsing?0:pan[1])]
 if(anchor){const actual=screenPt(anchor.focus);const delta=anchor.mid.map((v,i)=>v-actual[i]);pan=pan.map((v,i)=>v+delta[i]);offset=offset.map((v,i)=>v+delta[i])}
 const [x,y]=offset
 let temp=''
 if(draft){
 if(draft.ptsRaw){
 let points=draft.ptsRaw,last=points.at(-1)
 temp='<path d="'+path(points,false,tool==='pencil')+'" stroke="'+ink+'" stroke-width="'+weight+'" stroke-linecap="round" fill="none"/>'
 if(tool==='pen')temp+=points.map(([u,v],i)=>'<circle cx="'+u+'" cy="'+v+'" r="'+(i?4:7)/scale+'" stroke="#6146ec" stroke-width="'+2/scale+'" fill="white"/>').join('')+'<path stroke="#6146ec" stroke-width="'+1.5/scale+'" d="M'+last[0]+' '+last[1]+'l'+last[2]+' '+last[3]+'"/>'
 }else temp=shape(draft,false)
 }
 updateScene(temp,browsing,x,y)
 placeSize(W,H,bottom)
 $('zoom').innerHTML=icon('fit',17)+Math.round(scale*100)+'%'
}
const ico=(k,label,i=k,cls='')=>btn(k,'',i,cls,label)
$('actions').innerHTML=ico('undo','Отменить')+ico('redo','Повторить')+ico('layers','Слои')+ico('export','Экспорт','export','primary')
const labels={w:'Ширина',h:'Высота',x:'Центр X',y:'Центр Y',r:'Скругление',a:'Поворот',o:'Непрозрачность',sw:'Толщина',fill:'Заливка',stroke:'Обводка',bg:'Фон',weight:'Толщина линии',ink:'Цвет линии'}
const hints={pen:'Ставь точки, тяни для изгиба',pencil:'Рисуй пальцем',hand:'Перетаскивай холст',text:'Коснись места для текста',nodes:'Тяни узлы',select:'Выбери объект'}
let canvasValues=null,corner=-1,step=1,backMode='',textPoint,creating=false
function refresh(){
 if(selectedBoardId&&!selectedBoard())selectedBoardId=null
 const visibleIds=new Set(doc.items.filter(o=>!o.hidden).map(o=>o.id))
 selectIds([...selectionIds].filter(id=>visibleIds.has(id)))
 $('name').textContent=doc.title;$('file').innerHTML='<span id="name">'+esc(doc.title)+'</span>'+icon('down',16)
 $('actions').children[0].disabled=!!mode&&mode!=='boards'||(!historyBack.length&&!draft)
 $('actions').children[1].disabled=!!mode&&mode!=='boards'||!historyNext.length||!!draft
 const o=obj(),b=selectedBoard(),ctx=$('context')
 nav.parentElement.classList.toggle('browsing',mode==='projects')
 nav.parentElement.classList.toggle('dock',!mode)
 nav.parentElement.classList.toggle('panel',!!mode)
 nav.hidden=ctx.hidden=!!mode;sheet.hidden=!mode
 if(mode==='layers')for(const b of sheet.querySelectorAll('[data-act^="pick:"]'))b.classList.toggle('active',selectionIds.has(doc.items[Number(b.dataset.act.split(':')[1])]?.id))
 nav.innerHTML=['select','frame','pencil','pen','shapes','text','hand'].map(k=>btn('tool:'+k,names[k],k,(k===tool||k==='shapes'&&['rect','ellipse','star','line','triangle'].includes(tool))?'active':'')).join('')
 if(!mode){
 if(tool==='drawBoard')ctx.innerHTML='<span>Нарисуй холст</span>'+btn('boardParams','Размеры','props')+ico('tool:select','Отмена','close')
 else if(tool==='frame')ctx.innerHTML='<span>Обведи объекты по диагонали</span>'+btn('all','Все')
 else if(tool==='select'&&b)ctx.innerHTML=btn('canvas','Свойства','props','active')+chipBtn('bg',b.bg)+ico('copyBoard','Дублировать холст','copy')+ico('deleteBoard','Удалить холст','trash','danger')+ico('clear','Снять выделение','close')
 else if(tool==='select'&&selectionIds.size>1)ctx.innerHTML='<strong>×'+selectionIds.size+'</strong>'+chipBtn('fill',chosen().every(t=>JSON.stringify(t.fill)===JSON.stringify(o.fill))?o.fill:'mixed')+btn('field:o',chosen().every(t=>t.o===o.o)?o.o+'%':'— %','','','Непрозрачность')+ico('copy','Дублировать')+ico('trash','Удалить','trash','danger')+ico('clear','Снять выделение','close')
 else if(tool==='select'&&o)ctx.innerHTML=btn('props','Свойства','props','active')+(o.type==='image'?'':chipBtn('fill',o.fill))+ico('copy','Дублировать')+ico('trash','Удалить','trash','danger')+(o.type==='text'?ico('editText','Изменить текст','text'):o.pts?ico('nodes','Править узлы'):o.type==='rect'?btn('field:r','◜ '+rd(o.r[0]),'','','Скругление'):btn('field:a',o.a+'°'))
 else if(tool==='select')ctx.innerHTML=btn('addBoard','Холст','plus','active')+btn('boards',String(doc.boards.length),'layers','','Холсты')+btn('canvas',sizeText(board()),'props','grow')+ico('importImages','Импорт изображения','image')
 else if(tool==='nodes')ctx.innerHTML='<span>Тяни узлы</span>'+btn('removePoint','Удалить узел')+ico('tool:select','Готово','ok','primary')
 else if(tool==='pen'&&draft)ctx.innerHTML=ico('abort','Сбросить','close')+btn('openPath','Линия')+btn('closedPath','Замкнуть','','primary')
 else ctx.innerHTML='<span>'+(hints[tool]||names[tool]+' · потяни')+'</span>'+(['pencil','pen','line'].includes(tool)?chipBtn('ink',ink)+btn('field:weight',weight+' px'):tool==='text'||tool==='hand'?'':chipBtn('fill',fill))
 }
 draw()
}
const chip=c=>'<i class="chip" style="background:'+(c==='mixed'?'conic-gradient(#6151ed,#ff673d,#ffbf53,#5ccac1,#6151ed)':isGradient(c)?previewFill(c):c==='none'?'linear-gradient(135deg,white 46%,red 48% 52%,white 54%)':c)+'"></i>'
const chipBtn=(k,c)=>'<button data-act="field:'+k+'" aria-label="'+labels[k]+'">'+chip(c)+'</button>'
function openPanel(m,title,body,ok=false){
 mode=m
 sheet.innerHTML=row(ico('back','Закрыть','close')+'<h3>'+esc(title)+'</h3>'+(ok?ico('apply','Готово','ok','primary'):''))+body
 sheet.scrollTop=0;refresh()
}
function closePanel(){clearBoardSelection();readyFile=null;gradPointer=null;mode='';snapshot=null;sheet.innerHTML='';refresh()}
function propertyValue(o,k){
 return ['w','h'].includes(k)?display(o[k])+' '+unitText(unit()):['stroke','fill'].includes(k)?chip(o[k]):k==='r'?new Set(o.r).size>1?'Разные':o.r[0]:o[k]+(k==='a'?'°':k==='o'?'%':'')
}
function properties(){
 let o=obj();if(!o)return closePanel()
 const keys=['w','h','x','y','a',...(o.type==='rect'?['r']:[]),...(o.type==='image'?['o']:['fill','o','stroke','sw'])]
 openPanel('props',names[o.type],(o.type==='text'?row(btn('editText','Изменить текст','text')):'')+'<div class="grid">'+keys.map(k=>{
 const value=propertyValue(o,k)
 return '<button data-act="field:'+k+'"><small>'+labels[k]+'</small><strong>'+value+'</strong></button>'
 }).join('')+'</div>')
}
const release=Number(new URL(document.currentScript.src).searchParams.get('v'))
async function checkRelease(){
 const panel=sheet.querySelector('h3')
 try{
  const url=new URL(location.href)
  url.searchParams.set('check',Date.now())
  const response=await fetch(url,{cache:'no-store'})
  if(!response.ok||!panel.isConnected)return
  const html=await response.text()
  const version=Number(html.match(/studio[.]js[?]v=([0-9]+)/)?.[1])
  if(version>release&&panel.isConnected&&storageOK){
   const b=document.createElement('button')
   b.className='active';b.textContent='Обновить Виктор'
   b.onclick=()=>{url.searchParams.delete('check');url.searchParams.set('v',version);location.replace(url)}
   if(mode==='projects'){b.textContent='Обновить';panel.after(b)}
  }
 }catch{}
}
function projectRow(p,confirming=false){
 const name=btn('load:'+p.id,p.title,'',p.id===doc.id?'grow active':'grow')
 if(p.id===demoId)return name+'<small>Встроенный пример</small>'
 if(confirming)return name+btn('erase:'+p.id,'Удалить','','danger')+ico('keep:'+p.id,'Отмена','close')
 return name+'<small>'+(p.count>1?'Холсты · '+p.count:rd(p.w)+' × '+rd(p.h)+' px')+'</small>'+'<button data-act="projectMenu:'+p.id+'" aria-label="Действия проекта" style="min-width:40px;justify-content:center;font-size:22px">⋯</button>'
}
async function projectAction(action,id){
 const p=library.find(p=>p.id===id)
 if(mode!=='projects'||(!p&&!(id===demoId&&action==='keep')))return
 const list=sheet.querySelector('.list')
 if(action!=='erase'){
  for(const button of list.querySelectorAll('[data-act^="load:"]')){
   const item=[demoProject,...library].find(t=>t.id===button.dataset.act.slice(5))
   if(item)button.parentNode.innerHTML=projectRow(item,action==='removeProject'&&item===p)
  }
  return
 }
 const scroll=list.scrollTop
 try{
  if(pending||failed)return toast('Дождись сохранения проекта')
  const remaining=library.filter(item=>item.id!==id)
  const active=doc.id===id
  const next=active&&remaining.length?clone(projectCache.get(remaining[0].id)):null
  await queueWrite([['library',clone(remaining)]],'project:'+id)
  projectCache.delete(id)
  library=remaining
  if(active)switchDoc(next||builtinDemo(),false)
 }catch{return toast('Не удалось удалить проект')}
 projects()
 sheet.querySelector('.list').scrollTop=scroll
}
async function previewProject(id){
 if(mode!=='projects')return
 await writeQueue
 if(failed)return toast('Сначала устрани ошибку сохранения')
 if(id===demoId){switchDoc(builtinDemo(),false,true);projectAction('keep',id);return}
 if(id!==doc.id){
  if(!storageOK)return toast('Сначала сохрани текущий проект')
  let next
  try{next=id===demoId?builtinDemo():clone(projectCache.get(id))}catch{}
  if(!next||next.id!==id)return toast('Не удалось открыть проект')
  switchDoc(next,true,true)
 }
 // Keep the displayed order and scroll position even as recent projects change.
 projectAction('keep',id)
}
let projectHeight
function projectGrip(){
 const header=sheet.firstElementChild
 const grip=document.createElement('button')
 grip.className='grip'
 grip.setAttribute('aria-label','Изменить высоту панели')
 header.append(grip)
 let drag
 const setHeight=h=>{
  sheet.style.setProperty('--projects-height',h+'px')
  projectHeight=sheet.offsetHeight
  sheet.style.setProperty('--projects-height',projectHeight+'px')
  draw()
 }
 if(projectHeight)setHeight(projectHeight)
 header.onpointerdown=e=>{
  if(e.target.closest('[data-act]')||drag||e.button!==0)return
  drag={id:e.pointerId,y:e.clientY,h:sheet.offsetHeight}
  header.setPointerCapture(e.pointerId)
 }
 header.onpointermove=e=>{
  if(drag?.id===e.pointerId)setHeight(drag.h+drag.y-e.clientY)
 }
 header.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const delta=e.clientY-drag.y
  const dismiss=delta>0&&drag.h-delta<sheet.offsetHeight-44
  drag=null
  if(dismiss)closePanel()
 }
 header.onlostpointercapture=header.onpointercancel=()=>{drag=null}
 grip.onclick=e=>{if(!e.detail)setHeight(sheet.offsetHeight>innerHeight*.41?180:innerHeight*.58)}
}
async function exportProject(project=doc){
 try{
  const name=project.title.trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\.viktor$/i,'')||'Виктор'
  const file=new File([JSON.stringify({format:'viktor',version:1,project:portableProject(project)})],name+'.viktor',{type:'application/octet-stream'})
  if(appleMobile&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  saveFile(file)
 }catch{toast('Не удалось экспортировать проект')}
}
function validateProject(d){
 const ok=(v)=>{if(!v)throw Error('Некорректный файл проекта')}
 const num=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e9
 const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)
 const color=v=>typeof v==='string'&&/^(#[0-9a-f]{6}|none)$/i.test(v)
 const pair=v=>Array.isArray(v)&&v.length===2&&v.every(num)
 const paint=v=>color(v)||v==='gradient'||(v&&['linear','radial'].includes(v.kind)&&pair(v.a)&&pair(v.b)&&Array.isArray(v.stops)&&v.stops.length>=2&&v.stops.length<=256&&v.stops.every(t=>t&&num(t.p)&&num(t.alpha)&&color(t.c)&&t.c!=='none'))
 ok(d&&typeof d.title==='string'&&Array.isArray(d.boards)&&d.boards.length>0&&d.boards.length<=1000&&Array.isArray(d.items)&&d.items.length<=100000)
 const boards=new Set(),items=new Set()
 for(const b of d.boards){
  ok(b&&id(b.id)&&!boards.has(b.id)&&typeof b.title==='string'&&[b.x,b.y,b.w,b.h].every(num)&&b.w>0&&b.h>0&&color(b.bg)&&['px','mm','cm','in','pt'].includes(b.unit||'px'))
  boards.add(b.id)
 }
 for(const o of d.items){
  ok(o&&id(o.id)&&!items.has(o.id)&&['rect','ellipse','triangle','star','line','pen','pencil','text','image'].includes(o.type)&&[o.x,o.y,o.w,o.h,o.a,o.o,o.sw].every(num)&&o.w>0&&o.h>0&&color(o.stroke)&&paint(o.fill)&&Array.isArray(o.r)&&o.r.length===4&&o.r.every(num)&&(!o.board||boards.has(o.board))&&(o.tilt===undefined||num(o.tilt)))
  if(o.pts!==undefined)ok(Array.isArray(o.pts)&&o.pts.length>0&&o.pts.every(p=>Array.isArray(p)&&p.length===4&&p.every(num)))
  if(['pen','pencil','line'].includes(o.type))ok(o.pts?.length)
  if(o.type==='image')ok(typeof o.src==='string'&&/^data:image\/(png|jpeg|webp|gif|bmp|avif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(o.src))
  if(o.type==='text')ok(typeof o.text==='string'&&typeof o.font==='string'&&/^[a-zA-Z0-9 ,_-]+$/.test(o.font))
  items.add(o.id)
 }
 ok(boards.has(d.active))
 return d
}
function importImages(){
 const input=document.createElement('input')
 input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif,image/svg+xml,.svg,.bmp,.avif';input.multiple=true
 input.style.display='none';document.body.append(input)
 input.addEventListener('cancel',()=>input.remove(),{once:true})
 const target=doc
 input.onchange=async()=>{
  const files=Array.from(input.files);input.remove();if(!files.length)return
  const imported=[]
  for(const file of files){
   try{
    const ext=file.name.split('.').pop().toLowerCase()
    const mime=({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',avif:'image/avif',svg:'image/svg+xml'})[ext]
    if(!mime)throw Error('Формат не поддерживается')
    const blob=new Blob([file],{type:mime})
    const url=URL.createObjectURL(blob),im=new Image()
    try{
     im.src=url;await im.decode()
     if(!im.naturalWidth||!im.naturalHeight)throw Error('Пустое изображение')
     // Normalize SVG and animated GIF to a safe static PNG; preserve other originals.
     let source=blob
     if(ext==='svg'||ext==='gif'){
      checkPixels(im.naturalWidth,im.naturalHeight)
      const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight
      try{c.getContext('2d').drawImage(im,0,0);source=await encodeCanvas(c,'image/png')}finally{c.width=c.height=0}
     }
     const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(source)})
     const asset=uid();imageAssets.set(asset,src);await previewAsset(asset,src);imported.push({asset,w:im.naturalWidth,h:im.naturalHeight})
    }finally{URL.revokeObjectURL(url)}
   }catch{toast('Не удалось открыть '+file.name)}
  }
  if(!imported.length)return
  if(doc!==target)return toast('Проект изменился. Повтори импорт')
  const b=board(),ids=[]
  mode='';tool='select'
  change(()=>{for(const [i,p] of imported.entries()){
   const scale=Math.min(1,b.w*.8/p.w,b.h*.8/p.h)
   const o={...base('image',b.x+b.w/2+i*12,b.y+b.h/2+i*12,p.w*scale,p.h*scale,'none'),asset:p.asset}
   put(o,b.id);ids.push(o.id)
  }selectIds(ids)})
 }
 input.click()
}
function importProject(){
 const input=document.createElement('input')
 input.type='file';input.accept='.viktor,application/octet-stream,application/json'
 input.style.display='none';document.body.append(input)
 input.addEventListener('cancel',()=>input.remove(),{once:true})
 input.onchange=async()=>{
  const file=input.files[0];input.remove();if(!file)return
  try{
   if(file.size>100*1024*1024&&!window.confirm('Большой проект ('+Math.round(file.size/1024/1024)+' МБ). Открытие может занять время и потребовать много памяти. Продолжить?'))return
   const data=JSON.parse(await file.text())
   if(data?.format!=='viktor'||data.version!==1)throw Error('Формат проекта не поддерживается')
   const d=validateProject(data.project)
   await writeQueue
   if(!localDB||failed)throw Error('Локальное сохранение недоступно')
   d.id=uid()
   await prepareImages(d)
   switchDoc(d)
   await writeQueue
   if(failed)throw Error('Проект открыт, но не сохранён')
   toast('Проект импортирован')
  }catch(e){toast(e instanceof SyntaxError?'Не удалось прочитать файл .viktor':e.message||'Ошибка импорта')}
 }
 input.click()
}
function projects(){
 openPanel('projects','Проекты · 0.'+release,'<div class="row" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));flex:none">'+btn('new','Новый проект','plus','primary')+btn('importProject','Открыть файл','')+'</div>'+'<div class="list">'+([demoProject,...library].map(p=>row(projectRow(p))).join(''))+'</div><small>'+(storageOK?'Хранятся на устройстве':pending?'Сохранение…':'Автосохранение недоступно')+'</small>')
 projectGrip()
 checkRelease()
}
function canvasPanel(fresh){
 creating=fresh
 canvasUnit=unit();canvasPixels=fresh?[1080,1080]:[board().w,board().h]
 openPanel('canvas',fresh===true?'Новый проект':fresh?'Новый холст':'Настройки холста',row('<input id="title" aria-label="Название" maxlength="70" value="'+(fresh===true?'Без названия '+(library.length+1):fresh?'Холст '+(doc.boards.length+1):esc(board().title))+'">')+row('<input id="cw" aria-label="Ширина" inputmode="decimal" value="'+(fresh?1080:board().w)+'"> × <input id="ch" aria-label="Высота" inputmode="decimal" value="'+(fresh?1080:board().h)+'">')+'<div class="row" id="unitBar"></div>'+row(btn('size:1080,1080','1:1')+btn('size:1080,1350','4:5')+btn('size:1080,1920','9:16')+btn('size:1920,1080','16:9'))+(!fresh?row(btn('field:bg','Фон холста')+chip(board().bg)):'')+'<small>Размеры от 16 до 4096 px</small>',true)
 showCanvasUnits(canvasUnit)
}
let layerCollapsed=new Set(),renameLayerId=null
function layerThumb(o){
 const size=28
 if(o.type==='image')return '<img alt="" src="'+esc(imagePreview(o)||o.src||'')+'" style="width:28px;height:28px;object-fit:contain;border-radius:4px;flex:none;pointer-events:none">'
 const t={...o,id:'thumb-'+o.id,x:o.w/2,y:o.h/2,a:0,tilt:0}
 const pad=Math.max(o.sw||0,1)
 return '<svg width="'+size+'" height="'+size+'" viewBox="'+[-pad,-pad,o.w+2*pad,o.h+2*pad].join(' ')+'" style="flex:none;pointer-events:none">'+shape(t,false)+'</svg>'
}
function layers(){
 if(mode!=='layers'){
  fit()
  const b=workspace(true),items=doc.items.filter(o=>!o.hidden)
  if(items.length){
   const f=frameFor(items),x=Math.min(b.x,f.x-f.w/2),y=Math.min(b.y,f.y-f.h/2)
   focusId={x,y,w:Math.max(b.x+b.w,f.x+f.w/2)-x,h:Math.max(b.y+b.h,f.y+f.h/2)-y}
  }else focusId=b
 }
 const list=[]
 for(const b of [...doc.boards,{id:null,title:'Вне холстов'}]){
  const entries=doc.items.map((o,i)=>({o,i})).filter(({o})=>o.board===b.id).reverse()
  if(!entries.length&&b.id===null)continue
  const key=b.id||'outside',collapsed=layerCollapsed.has(key)
  list.push('<button data-act="collapseLayers:'+key+'" style="width:100%;text-align:left;justify-content:flex-start;min-height:32px;font-weight:600">'+(collapsed?'▸':'▾')+' '+esc(b.title)+' · '+entries.length+'</button>')
  if(!collapsed)for(const {o,i} of entries){
   const label=o.name||o.text||names[o.type]
   list.push(row(ico('hide:'+i,o.hidden?'Показать':'Скрыть',o.hidden?'hide':'eye')+'<button data-act="pick:'+i+'" class="grow '+(selectionIds.has(o.id)?'active':'')+'" style="min-width:0;justify-content:flex-start;gap:8px;overflow:hidden">'+layerThumb(o)+'<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(label)+'</span></button>'+btn('lockLayer:'+i,o.locked?'🔒':'🔓','','','Блокировка слоя')+btn('renameLayer:'+i,'⋯','','','Переименовать слой'),'layer-row'))
  }
 }
 openPanel('layers','Слои · '+doc.items.length,'<div class="list">'+list.join('')+'</div>'+row(btn('field:bg','Фон холста')+chip(board().bg)))
 layerDrag(sheet.querySelector('.list'))
}
function layerDrag(list){
 let d=null,frame=0
 const rows=()=>Array.from(list.querySelectorAll('.layer-row'))
 const initialItems=doc.items.slice()
 const item=r=>initialItems[Number(r.querySelector('[data-act^="pick:"]').dataset.act.split(':')[1])]
 function start(target,y){
  if(d)return
  const r=target.closest('.layer-row')
  if(!r||!target.closest('[data-act^="pick:"]')||item(r).locked)return
  d={r,y,last:y,active:false,original:rows(),owner:item(r).board}
  d.timer=setTimeout(()=>{if(!d)return;d.active=true;d.snapshot=clone(doc);const box=d.r.getBoundingClientRect();d.offset=d.y-box.top;d.ghost=d.r.cloneNode(true);d.ghost.removeAttribute('id');Object.assign(d.ghost.style,{position:'fixed',left:box.left+'px',top:'0',width:box.width+'px',height:box.height+'px',margin:'0',zIndex:'2147483647',pointerEvents:'none',background:getComputedStyle(d.r.querySelector('button')).backgroundColor,borderRadius:'14px',boxShadow:'0 6px 24px #0003',outline:'2px solid #6146ec',willChange:'transform'});document.body.append(d.ghost);d.r.style.opacity='0';frame=requestAnimationFrame(tick)},320)
 }
 function move(y){
  if(!d)return
  d.last=y
  if(!d.active){if(Math.abs(y-d.y)>8)finish(false);return}
  d.ghost.style.transform='translate3d(0,'+(y-d.offset)+'px,0)';
  const center=y-d.offset+d.r.offsetHeight/2;
  const candidates=rows().filter(r=>r!==d.r&&item(r).board===d.owner)
  const target=candidates.find(r=>center<r.getBoundingClientRect().top+r.offsetHeight/2-(new DOMMatrix(getComputedStyle(r).transform==='none'?undefined:getComputedStyle(r).transform).m42))
  const before=rows(),positions=new Map(before.map(r=>[r,r.offsetTop]))
  if(target){if(d.r.nextElementSibling!==target)list.insertBefore(d.r,target)}
  else if(candidates.length&&candidates.at(-1).nextElementSibling!==d.r)candidates.at(-1).after(d.r)
  if(rows().some((r,i)=>r!==before[i])){
   const ordered=rows().filter(r=>item(r).board===d.owner).map(item).reverse();let n=0;
   doc.items=initialItems.map(o=>o.board===d.owner?ordered[n++]:o);draw()
  }
  for(const r of rows())if(r!==d.r&&positions.get(r)!==r.offsetTop)r.animate([{transform:'translateY('+(positions.get(r)-r.offsetTop)+'px)'},{transform:'translateY(0)'}],{duration:140})
 }
 function tick(){
  if(!d?.active)return
  if(!list.isConnected){finish(false);return}
  const b=list.getBoundingClientRect(),edge=56,clamp01=x=>Math.max(0,Math.min(1,x)),v=12*(clamp01((d.last-b.bottom+edge)/edge)**2-clamp01((b.top+edge-d.last)/edge)**2)
  d.speed=(d.speed||0)*.75+v*.25;
  if(Math.abs(d.speed)>.05)list.scrollTop+=d.speed;
  move(d.last)
  frame=requestAnimationFrame(tick)
 }
 function finish(save){
  if(!d)return
  const g=d;d=null;clearTimeout(g.timer);cancelAnimationFrame(frame)
  if(!g.active)return
  g.ghost?.remove();
  if(!list.isConnected){doc.items=initialItems.slice();draw();return}
  const sc=list.scrollTop
  if(save)commit(g.snapshot);else{doc.items=initialItems.slice();draw()}
  layers();sheet.querySelector('.list').scrollTop=sc
  const block=e=>{e.preventDefault();e.stopImmediatePropagation()}
  sheet.addEventListener('click',block,true);setTimeout(()=>sheet.removeEventListener('click',block,true),350)
 }
 list.addEventListener('contextmenu',e=>{if(d)e.preventDefault()})
 list.addEventListener('touchstart',e=>{if(e.touches.length===1)start(e.target,e.touches[0].clientY);else finish(false)},{passive:true})
 list.addEventListener('touchmove',e=>{if(d?.active)e.preventDefault();if(e.touches.length===1){if(d?.active)d.last=e.touches[0].clientY;else move(e.touches[0].clientY)}else finish(false)},{passive:false})
 list.addEventListener('touchend',e=>{if(d?.active)e.preventDefault();finish(true)},{passive:false})
 list.addEventListener('touchcancel',()=>finish(false))
 list.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)start(e.target,e.clientY)})
 list.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(d?.active)d.last=e.clientY;else move(e.clientY)}})
 list.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')finish(true)})
 list.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')finish(false)})
}
function textPanel(pt){
 textPoint=pt
 const o=pt?null:obj()
 openPanel('text','Текст',row('<input id="words" aria-label="Текст" placeholder="Напиши что-нибудь" maxlength="160" value="'+esc(o?.text||'')+'">')+row('<select id="font" aria-label="Шрифт"><option value="sans-serif">Без засечек</option><option value="serif">С засечками</option><option value="monospace">Моноширинный</option></select><button data-act="bold" id="bold" class="'+(o?.bold?'active':'')+'">Ж</button>'),true)
 $('font').value=o?.font||'sans-serif';$('words').focus()
}
let oldInk,oldFill,oldWeight
function field(k){
 if(mode==='canvas')canvasValues={u:canvasUnit,px:canvasPixels,cw:$('cw').value,ch:$('ch').value,title:$('title').value}
 backMode=mode;snapshot=clone(doc);oldInk=ink;oldFill=fill;oldWeight=weight
 const o=obj()
 corner=k==='r'&&new Set(o.r).size>1?0:-1;step=1
 if(['bg','stroke','fill','ink'].includes(k)){
 grad=null
 if(k==='fill'&&isGradient(o?o.fill:fill)&&chosen().every(t=>JSON.stringify(t.fill)===JSON.stringify(o.fill)))return gradientPanel(o?o.fill:fill,false)
 colors(k,o)
 }else numeric(k)
}
const palettes={spectrum:'Спектр',samples:'Образцы',project:'Проект'}
let paletteId='spectrum'
try{
 const saved=localStorage.getItem('viktor.palette')
 if(Object.keys(palettes).includes(saved))paletteId=saved
}catch{}
function paintValue(k){
 return k==='bg'?board().bg:k==='ink'?ink:obj()?obj()[k]:fill
}
function setPaint(k,c){
 if(k==='bg')board().bg=c
 else if(k==='ink')ink=c
 else if(k==='fill')applyPaint(c)
 else for(const target of chosen()){target.stroke=c;if(!target.sw)target.sw=weight}
}
function makePalette(box,quick){
 if(paletteId!=='spectrum'){
  const project=[board().bg,...doc.items.flatMap(o=>[...(isGradient(o.fill)?asGradient(o.fill).stops.map(s=>s.c):[o.fill]),o.sw?o.stroke:null])]
  const list=paletteId==='samples'?palette:[...new Set(project.filter(v=>/^#[\da-f]{6}$/i.test(v)))]
  if(!list.length)list.push(...palette)
  if(quick)list.splice(28)
  box.className='swatches'
  box.style.gridTemplateColumns='repeat('+Math.min(7,list.length)+',1fr)'
  box.innerHTML=list.map(c=>'<button class="swatch" style="background:'+c+'" data-act="color:'+c+'" aria-label="'+c+'"></button>').join('')
  return
 }
 box.innerHTML='<canvas width="720" height="240" aria-label="Спектр"></canvas><i hidden></i>'
 const cv=box.firstChild,ctx=cv.getContext('2d',{willReadFrequently:true})
 const hue=ctx.createLinearGradient(0,0,720,0),light=ctx.createLinearGradient(0,0,0,240)
 for(let i=0;i<=6;i++)hue.addColorStop(i/6,'hsl('+i*60+',100%,50%)')
 light.addColorStop(.02,'white');light.addColorStop(.5,'#fff0');light.addColorStop(.5,'#0000');light.addColorStop(.98,'black')
 for(const g of [hue,light]){ctx.fillStyle=g;ctx.fillRect(0,0,720,240)}
 if(!quick){
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);color(sample(box,e))}
  cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId))color(sample(box,e))}
 }
}
function sample(box,e){
 const cv=box.querySelector('canvas')
 if(!cv){
  let best=Infinity,hit
  for(const b of box.children){
   const r=b.getBoundingClientRect(),dist=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
   if(dist<best){best=dist;hit=b}
  }
  for(const b of box.children)b.classList.toggle('chosen',b===hit)
  return hit.dataset.act.slice(6)
 }
 const r=cv.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1),y=clamp((e.clientY-r.top)/r.height,0,1)
 const dot=box.lastChild
 dot.hidden=false;dot.style.left=x*100+'%';dot.style.top=y*100+'%'
 const rgb=cv.getContext('2d').getImageData(Math.round(x*719),Math.round(y*239),1,1).data
 return '#'+Array.from(rgb.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('')
}
function colors(k,o){
 const tabs=Object.entries(palettes).map(([id,name])=>btn('palette:'+id,name,'',id===paletteId?'active':'')).join('')
 openPanel(k,labels[k],row(tabs,'paletteTabs')+'<div id="paintBox"></div>'+row('<input type="color" aria-label="Выбрать цвет" id="color"><input id="hex" aria-label="HEX" maxlength="7">'+(k==='bg'||k==='fill'&&o?btn('color:none','Без цвета'):'')+(k==='fill'?btn('color:gradient','Градиент'):''),'wrap'),true)
 makePalette($('paintBox'),false)
 $('color').oninput=e=>color(e.target.value)
 $('hex').oninput=e=>{let v=e.target.value.replace('#','');if(/^[0-9a-f]{6}$/i.test(v))color('#'+v)}
 color(paintValue(k),true)
}
function color(c,init=false){
 if(!init)setPaint(mode,c)
 if(typeof c==='string'&&c.startsWith('#'))$('color').value=c
 $('hex').value=typeof c==='string'&&c.startsWith('#')?c:''
 sheet.querySelectorAll('.swatch').forEach(b=>b.classList.toggle('chosen',b.dataset.act==='color:'+c))
 draw()
}
const numValue=()=>mode==='weight'?weight:mode==='r'?obj().r[Math.max(0,corner)]:obj()[mode]
function bounds(key=mode){
 const o=obj()
 return key==='r'?[0,Math.min(o.w,o.h)/2]:key==='o'?[0,100]:key==='weight'?[.1,500]:key==='sw'?[0,500]:['w','h'].includes(key)?[1,50000]:[-50000,50000]
}
function boundedValue(n,key){
 const [lo,hi]=bounds(key)
 if(key==='r'&&n>=hi)return hi
 return clamp(rd(n),lo,hi)
}
function numberTo(n){
 if(!Number.isFinite(n))return
 const v=boundedValue(n,mode),o=obj()
 if(mode==='weight')weight=v
 else if(mode==='r')o.r=o.r.map((r,i)=>corner===-1||corner===i?v:r)
 else{for(const target of chosen())target[mode]=v;if(mode==='w'||mode==='h')o.r=o.r.map(r=>Math.min(r,Math.min(o.w,o.h)/2))}
 syncNumber()
}
function syncNumber(){
 const v=numValue();$('num').value=v;draw()
 if(mode==='o'){$('slider').value=v;return}
 ticks(v,...bounds())
}
function ticks(v,lo,hi){
 const mid=$('ruler').clientWidth/2
 let ticks=''
 for(let i=-30;i<=30;i++){
 const j=Math.round(v/step)+i,x=mid+(j-v/step)*12
 if(j*step<lo||j*step>hi)continue
 ticks+='<path d="M'+x+' 7v'+(j%5?11:21)+'" stroke="#9698b0"/>'
 if(j%5===0)ticks+='<text x="'+x+'" y="46" text-anchor="middle" font-size="12" fill="#666881">'+rd(j*step)+'</text>'
 }
 $('ruler').innerHTML=ticks+'<path d="M'+mid+' 0v32" stroke="#6146ec" stroke-width="3"/>'
}
function numeric(k){
 openPanel(k,labels[k],row('<button id="minus" class="big">−</button><input id="num" aria-label="'+labels[k]+'" inputmode="'+(['x','y','a'].includes(k)?'text':'decimal')+'"><small>'+(k==='a'?'°':k==='o'?'%':'px')+'</small><button id="plus" class="big">+</button>')+(k==='o'?'<input id="slider" type="range" min="0" max="100" step=".1" aria-label="Непрозрачность">':'<svg id="ruler"></svg>')+row('<small>Шаг</small>'+[.1,1,10].map(s=>btn('step:'+s,String(s).replace('.',','),'',s===step?'active':'')).join('')+btn('zero','Сброс')+(k==='r'?btn('maxRadius','Макс.'):''),'wrap')+(k==='r'?row(['Все','◜','◝','◞','◟'].map((t,i)=>btn('corner:'+(i-1),t,'',corner===i-1?'active':'')).join(''),'wrap'):''),true)
 $('num').onfocus=e=>e.target.select()
 $('num').onchange=e=>{const s=e.target.value.trim().replace(',','.');if(s&&Number.isFinite(+s))numberTo(+s);else syncNumber()}
 for(let [b,d] of [[$('minus'),-1],[$('plus'),1]]){
 let delay,rep
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);$('num').blur();numberTo(numValue()+step*d);delay=setTimeout(()=>rep=setInterval(()=>{if(b.isConnected)numberTo(numValue()+step*d);else clearInterval(rep)},75),380)}
 b.onlostpointercapture=()=>{clearTimeout(delay);clearInterval(rep)}
 b.onclick=e=>{if(!e.detail)numberTo(numValue()+step*d)}
 }
 if(k==='o')$('slider').oninput=e=>numberTo(+e.target.value)
 else{
 let r=$('ruler'),start,x
 r.onpointerdown=e=>{$('num').blur();r.setPointerCapture(e.pointerId);start=numValue();x=e.clientX}
 r.onpointermove=e=>{if(r.hasPointerCapture(e.pointerId))numberTo(start+Math.round((x-e.clientX)/12)*step)}
 }
 syncNumber()
}
function finishPanel(ok){
 if(mode==='dropBoard')return boardDeleteReturn==='boards'?boardsPanel():closePanel()
 if(mode==='export'&&ex?.batch?.length){boardSelection=new Set(ex.batch);boardAnchor=ex.batch[0];return boardsPanel()}
 if(mode==='boards'&&boardSelection.size){boardSelection.clear();boardAnchor=null;return paintBoardSelection()}
 if(mode==='renameLayer'){if(ok){const name=$('layerName').value.trim(),o=doc.items.find(t=>t.id===renameLayerId);if(o)change(()=>{o.name=name})}renameLayerId=null;return layers()}
 if(ok&&mode==='dimensions'&&sheet.querySelector('[aria-invalid=true]')){
  toast(sizing.board?'Размер холста от 16 до 4096 px':'Укажи положительный размер до 50 000 px');return
 }
 if(snapshot){
 let old=snapshot,back=backMode
 if(!ok){doc=old;ink=oldInk;fill=oldFill;weight=oldWeight}
 closePanel();if(ok)commit(old)
 if(back==='props')properties()
 if(back==='layers')layers()
 if(back==='canvas'){canvasPanel(false);canvasPixels=canvasValues.px;showCanvasUnits(canvasValues.u);for(const k of ['cw','ch','title'])$(k).value=canvasValues[k]}
 return
 }
 if(ok&&mode==='rename')change(()=>{doc.title=$('projectTitle').value.trim()||'Без названия'})
 if(ok&&mode==='canvas'){
 const [w,h]=parseCanvas(),title=$('title').value.trim()||'Без названия'
 if(![w,h].every(n=>Number.isFinite(n)&&n>=16-1e-6&&n<=4096+1e-6))return toast('Укажи размер от 16 до 4096 px')
 if(creating===true)return switchDoc({...empty(title,w,h),unit:canvasUnit})
 change(()=>{
  if(creating){
   const b={id:uid(),title,x:Math.max(...doc.boards.map(t=>t.x+t.w))+80,y:0,w,h,bg:'#ffffff',unit:canvasUnit}
   doc.boards.push(b);selectBoard(b.id)
  }else{Object.assign(board(),{w,h,title,unit:canvasUnit});selectBoard(doc.active)}
  if(creating)fit()
 })
 }
 if(ok&&mode==='text'){
 let text=$('words').value.trim(),font=$('font').value,bold=$('bold').classList.contains('active')
 if(!text)return $('words').focus()
 const ctx=document.createElement('canvas').getContext('2d')
 ctx.font=(bold?'bold ':'')+'100px '+font
 const ratio=ctx.measureText(text).width/100,h=textPoint?Math.min(board().h/9,board().w*.9/ratio):obj().h
 change(()=>{
 let o=textPoint?base('text',...textPoint,ratio*h,h,ink):obj()
 Object.assign(o,{text,font,bold,w:Math.max(1,ratio*h)})
 if(textPoint){put(o,under(...textPoint));selectIds([o.id]);tool='select'}
 })
 }
 closePanel()
}
// Exports use document coordinates, independent of screen zoom.
const formatNames={svg:'SVG',pdf:'PDF',eps:'EPS',png:'PNG',jpg:'JPEG',webp:'WebP',tiff:'TIFF',ico:'ICO'}
const webpOK=document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp')
if(!webpOK)delete formatNames.webp
const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
let ex,readyFile
function beginExport(batch=[]){
 ex={batch,fmt:'svg',name:doc.boards.length>1?doc.title+' — '+board().title:doc.title,bg:'original',area:doc.active,dpi:96,print:300,quality:92,icon:256,units:unit(),render:'auto'}
 try{
  const prefs=JSON.parse(localStorage.getItem('viktor.export')||'{}')
  for(const key of ['fmt','dpi','print','quality','icon','render'])if(key in prefs)ex[key]=prefs[key]
  if(!Object.hasOwn(formatNames,ex.fmt))ex.fmt='svg'
 }catch{}
 if(batch.length){ex.area=batch[0];ex.name=doc.title+' — холсты'}
 exportPanel()
}
function exportArea(options){
 const page=board(options.area)
 let items=doc.items.filter(o=>!o.hidden&&o.board===page.id),{x,y,w,h}=page
 if(options.area==='selection'&&chosen().length){
  items=chosen()
  const b=frameFor(items),pad=Math.max(...items.map(o=>o.sw||0))/2
  x=b.x-b.w/2-pad;y=b.y-b.h/2-pad;w=b.w+2*pad;h=b.h+2*pad
 }
 return {items,x,y,w,h}
}
function exportSpec(options){
 const {fmt,bg}=options,area=exportArea(options)
 const print=fmt==='pdf'||fmt==='eps',icon=fmt==='ico'
 const dpi=print?options.print:options.dpi
 const width=icon?options.icon:Math.max(1,Math.round(area.w*dpi/96))
 const height=icon?options.icon:Math.max(1,Math.round(area.h*dpi/96))
 let paper=bg==='original'?board(options.area).bg:bg
 if(['jpg','eps','tiff'].includes(fmt)&&paper==='none')paper='#ffffff'
 const flat=print&&(options.render==='flat'||area.items.some(o=>o.type==='image')||fmt==='eps'&&area.items.some(o=>o.o<100||isGradient(o.fill)&&(!solidGradient(o.fill)||o.type==='text')||o.type==='text'&&o.sw))
 return {...options,...area,print,dpi,width,height,paper,flat}
}
function solidGradient(fill){
 const g=asGradient(fill)
 return !g.legacy&&g.stops.every((s,i)=>s.alpha===100&&(!i||s.p>g.stops[i-1].p))&&Math.hypot(g.a[0]-g.b[0],g.a[1]-g.b[1])>0
}
function exportPanel(){
 readyFile=null
 const o=exportSpec(ex),f=o.fmt
 const select=(key,label,values)=>'<label>'+label+'<select data-opt="'+key+'">'+Object.entries(values).map(([v,t])=>'<option value="'+v+'" '+(String(ex[key])===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
 let fields=''
 if(!ex.batch?.length&&(chosen().length||doc.boards.length>1))fields+=select('area','Область',{...Object.fromEntries(doc.boards.map((b,i)=>[b.id,esc((i+1)+' · '+b.title)])),...(chosen().length?{selection:'Выделение ('+chosen().length+')'}:{})})
 const opaque=['jpg','eps','tiff'].includes(f)
 fields+=select('bg','Фон',{original:opaque&&board(ex.area).bg==='none'?'Белый':'Как на холсте',...(!opaque?{none:'Прозрачный'}:{}),'#ffffff':'Белый','#000000':'Чёрный'})
 if(f==='svg')fields+=select('units','Размеры',{px:'Пиксели',mm:'Миллиметры',fluid:'Адаптивный'})
 else if(f==='ico')fields+=select('icon','Размер',Object.fromEntries([16,32,48,64,128,256].map(n=>[n,n+' × '+n+' px'])))
 else if(o.print){
  fields+=select('render','Графика',{auto:'Вектор + растр',flat:'Растр целиком'})
  fields+=select('print','Растр, DPI',{96:96,150:150,300:300,600:600})
 }else{
  fields+=select('dpi','Разрешение',{48:'0,5× · 48 DPI',96:'1× · 96 DPI',150:'150 DPI',192:'2× · 192 DPI',288:'3× · 288 DPI',300:'300 DPI',384:'4× · 384 DPI',600:'600 DPI',...(![48,96,150,192,288,300,384,600].includes(ex.dpi)?{[ex.dpi]:'Свой размер'}:{})})
  if(!ex.batch?.length)fields+='<label>Размер, px<div class="outDims"><input id="outW" inputmode="numeric" aria-label="Ширина файла" value="'+o.width+'"> × <input id="outH" inputmode="numeric" aria-label="Высота файла" value="'+o.height+'"></div></label>'
 }
 if(['jpg','webp'].includes(f))fields+='<label>Качество <b id="outQ">'+ex.quality+'%</b><input type="range" min="1" max="100" value="'+ex.quality+'" id="quality"></label>'
 const mm=display(o.w,'mm')+' × '+display(o.h,'mm')+' мм'
 const note=ex.batch?.length?'Холсты: '+ex.batch.length+' · отдельные файлы в ZIP':o.print?mm+' · RGB · '+(o.flat?'Растр '+o.width+' × '+o.height+' px'+(ex.render==='auto'?' для сохранения эффектов EPS':''):'Вектор. Текст и сложные эффекты — растр.'):
  f==='svg'?mm+' · Вектор, текст остаётся текстом':f==='ico'?'PNG внутри ICO · пропорции сохранены':f==='png'||f==='tiff'?'Без потерь · RGB':f==='webp'?'DPI задаёт размер в пикселях.':'RGB'
 const tabs=Object.entries(formatNames).map(([k,t])=>btn('format:'+k,t,'',k===f?'active':'')).join('')+(!ex.batch?.length?btn('exportProject','VIKTOR'):'')
 openPanel('export','Экспорт','<div id="output"><div class="outFormats">'+tabs+'</div><div class="outFields"><label>Имя<input id="outName" maxlength="100" value="'+esc(ex.name)+'"></label>'+fields+'</div><small id="outInfo">'+note+'</small><div class="outActions">'+btn('save',(appleMobile?'Сохранить ':'Скачать ')+(ex.batch?.length?'ZIP':formatNames[f]),'export','primary')+(!appleMobile&&navigator.canShare?btn('shareFile','Поделиться'):'')+'</div></div>')
 const reset=()=>{$('outBackup')?.remove();readyFile=null;ex.name=$('outName').value;$('outInfo').textContent=note}
 $('outName').oninput=reset
 sheet.querySelectorAll('[data-opt]').forEach(el=>el.onchange=()=>{
  const k=el.dataset.opt
  if(k==='area'&&doc.boards.length>1&&ex.name===doc.title+' — '+board(ex.area).title)ex.name=doc.title+' — '+board(el.value).title
  ex[k]=['icon','dpi','print'].includes(k)?Number(el.value):el.value
  exportPanel()
 })
 if($('quality'))$('quality').oninput=e=>{reset();ex.quality=+e.target.value;$('outQ').textContent=ex.quality+'%'}
 for(const axis of ['W','H']){
  const el=$('out'+axis)
  if(!el)continue
  el.oninput=()=>{
   reset()
   const n=Number(el.value)
   if(!Number.isInteger(n)||n<1||n>16384){el.setAttribute('aria-invalid','true');return}
   el.removeAttribute('aria-invalid')
   ex.dpi=n*96/(axis==='W'?o.w:o.h)
   const next=exportSpec(ex),other=$('out'+(axis==='W'?'H':'W'))
   other.value=axis==='W'?next.height:next.width
   other.removeAttribute('aria-invalid')
   const sel=sheet.querySelector('[data-opt=dpi]')
   if(!sel.querySelector('[value=custom]'))sel.add(new Option('Свой размер','custom'))
   sel.value='custom';sel.querySelector('[value=custom]').disabled=true
  }
 }
}
function exportSVG(o,bitmap=false){
 const {x,y,w,h,width,height,paper,items}=o
 const size=n=>o.units==='mm'?Number((n*25.4/96).toFixed(6))+'mm':Number(n.toFixed(5))
 const attrs=bitmap?'width="'+width+'" height="'+height+'"':o.units==='fluid'?'':'width="'+size(w)+'" height="'+size(h)+'"'
 const bg=paper==='none'?'':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+paper+'"/>'
 return '<svg xmlns="http://www.w3.org/2000/svg" '+attrs+' viewBox="'+[x,y,w,h].join(' ')+'" preserveAspectRatio="'+(o.fmt==='ico'?'xMidYMid meet':'none')+'">'+bg+items.map(t=>shape(t,false)).join('')+'</svg>'
}
function checkPixels(w,h){
 if(!Number.isFinite(w*h)||w*h>16000000||Math.max(w,h)>16384)throw Error('Слишком большой файл. Уменьши размер или DPI.')
}
async function raster(o){
 checkPixels(o.width,o.height)
 const svg=exportSVG(o,true),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
 const im=new Image(),c=document.createElement('canvas')
 try{
  im.src=url;await im.decode()
  c.width=o.width;c.height=o.height
  const ctx=c.getContext('2d')
  if(!ctx)throw Error('Не хватает памяти. Уменьши размер.')
  if(o.paper!=='none'){ctx.fillStyle=o.paper;ctx.fillRect(0,0,c.width,c.height)}
  ctx.drawImage(im,0,0,c.width,c.height)
  return c
 }finally{URL.revokeObjectURL(url)}
}
const encodeCanvas=(c,mime,q)=>new Promise((resolve,reject)=>c.toBlob(b=>b&&b.type===mime?resolve(b):reject(Error('Браузер не поддерживает этот формат или размер.')),mime,q))
const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
async function iconFile(c){
 const png=await encodeCanvas(c,'image/png')
 return new Blob([new Uint8Array([0,0,1,0,1,0,c.width,c.height,0,0,1,0,32,0,...u32(png.size),...u32(22)]),png],{type:'image/x-icon'})
}
function tiffFile(c,dpi){
 const w=c.width,h=c.height,off=8+2+12*12+4,bits=off+6,start=bits+8
 const tags=[[256,4,1,w],[257,4,1,h],[258,3,3,off],[259,3,1,1],[262,3,1,2],[273,4,1,start],[277,3,1,3],[278,4,1,h],[279,4,1,w*h*3],[282,5,1,bits],[283,5,1,bits],[296,3,1,2]]
 const head=new Uint8Array([73,73,42,0,...u32(8),...u16(tags.length),...tags.flatMap(([k,t,n,v])=>[...u16(k),...u16(t),...u32(n),...u32(v)]),...u32(0),8,0,8,0,8,0,...u32(Math.round(dpi*100)),...u32(100)])
 return new Blob([head,pixels(c).rgb],{type:'image/tiff'})
}
function pixels(c,alpha=false){
 const n=c.width*c.height,data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 const rgb=new Uint8Array(n*3),mask=alpha?new Uint8Array(n):null
 for(let i=0;i<n;i++){
  rgb[3*i]=data[4*i];rgb[3*i+1]=data[4*i+1];rgb[3*i+2]=data[4*i+2]
  if(mask)mask[i]=data[i*4+3]
 }
 return {rgb,mask}
}
async function density(blob,dpi){
 const d=clamp(Math.round(dpi),1,65535)
 if(blob.type==='image/jpeg'){
  const b=new Uint8Array(await blob.slice(0,20).arrayBuffer())
  const jfif=new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,d>>8,d,d>>8,d,0,0])
  if(b[3]===224&&b[6]===74&&b[7]===70){
   b[13]=1;b[14]=b[16]=d>>8;b[15]=b[17]=d
   return new Blob([b,blob.slice(20)],{type:blob.type})
  }
  return new Blob([blob.slice(0,2),jfif,blob.slice(2)],{type:blob.type})
 }
 const b=new Uint8Array(await blob.arrayBuffer()),view=new DataView(b.buffer),ppm=Math.round(dpi/.0254)
 const chunk=new Uint8Array([0,0,0,9,112,72,89,115,...u32(ppm).reverse(),...u32(ppm).reverse(),1,0,0,0,0])
 let crc=-1
 for(const v of chunk.subarray(4,17)){
  crc^=v
  for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 new DataView(chunk.buffer).setUint32(17,~crc)
 const parts=[b.subarray(0,33),chunk]
 for(let i=33;i<b.length;){
  const next=i+12+view.getUint32(i)
  if(view.getUint32(i+4)!==0x70485973)parts.push(b.subarray(i,next))
  i=next
 }
 return new Blob(parts,{type:blob.type})
}
// PDF and Level 3 EPS share the same local paths and page transform (96 px = 72 pt).
const dec=n=>String(Number(n.toFixed(7))),nums=a=>a.map(dec).join(' ')
function colorRGB(hex){
 const h=hex.slice(1),v=parseInt(h.length===3?h.split('').map(s=>s+s).join(''):h,16)
 return nums([v>>16&255,v>>8&255,v&255].map(n=>n/255))
}
function printPath(o){
 const w=o.w,h=o.h,k=.5522847498307936
 if(o.type==='rect'||o.type==='ellipse'){
  const ellipse=o.type==='ellipse'
  const radii=ellipse?[0,0,0,0]:o.r.map(r=>Math.min(w/2,h/2,r))
  const p=[]
  for(let i=0;i<4;i++){
   const j=(i+1)%4,rx=ellipse?w/2:radii[j],ry=ellipse?h/2:radii[j]
   const x=i<2?w:0,y=i===1||i===2?h:0
   const [u,v]=[[1,0],[0,1],[-1,0],[0,-1]][i]
   const a=x-u*rx,b=y-v*ry,c=x-v*rx,d=y+u*ry
   if(!i)p.push(nums([ellipse?w/2:radii[0],0])+' m')
   p.push(nums([a,b])+' l')
   if(rx&&ry)p.push(nums([a+k*u*rx,b+k*v*ry,c+k*v*rx,d-k*u*ry,c,d])+' c')
  }
  return p.join(' ')+' h'
 }
 // These shapes use only absolute M/L/C/Z in the editor.
 const d=shape(o,false).match(/<path d="([^"]+)"/)[1]
 return Array.from(d.matchAll(/([MLCZ])([^MLCZ]*)/g),([,op,values])=>op==='Z'?'h':nums(values.trim().split(/\s+/).map(Number))+' '+op.toLowerCase()).join(' ')
}
function shade(o){
 const g=asGradient(o.fill),linear=g.kind==='linear'
 const [x,y]=[g.a[0]*o.w,g.a[1]*o.h],[u,v]=[g.b[0]*o.w,g.b[1]*o.h]
 const coords=linear?[x,y,u,v]:[x,y,0,x,y,Math.hypot(u-x,v-y)]
 const stops=g.stops.slice()
 if(stops[0].p>0)stops.unshift({...stops[0],p:0})
 if(stops.at(-1).p<100)stops.push({...stops.at(-1),p:100})
 const parts=stops.slice(1).map((s,i)=>'<< /FunctionType 2 /Domain [0 1] /C0 ['+colorRGB(stops[i].c)+'] /C1 ['+colorRGB(s.c)+'] /N 1 >>')
 const fn=parts.length===1?parts[0]:'<< /FunctionType 3 /Domain [0 1] /Functions ['+parts.join(' ')+'] /Bounds ['+nums(stops.slice(1,-1).map(s=>s.p/100))+'] /Encode ['+'0 1 '.repeat(parts.length)+'] >>'
 return '<< /ShadingType '+(linear?2:3)+' /ColorSpace /DeviceRGB /Coords ['+nums(coords)+'] /Extend [true true] /Function '+fn+' >>'
}
function requiresImage(o){
 return o.type==='image'||o.type==='text'||o.o<100||isGradient(o.fill)&&!solidGradient(o.fill)
}
async function pdfStream(data,attrs=''){
 let b=new Blob([data])
 if(typeof CompressionStream!=='undefined'&&b.size>256){
  b=await new Response(b.stream().pipeThrough(new CompressionStream('deflate'))).blob()
  attrs+=' /Filter /FlateDecode'
 }
 return new Blob(['<< '+attrs+' /Length '+b.size+' >>\nstream\n',b,'\nendstream'])
}
function finishPDF(objects){
 const parts=['%PDF-1.5\n'],offsets=['0000000000 65535 f \n']
 let pos=parts[0].length
 objects.forEach((value,i)=>{
  offsets.push(String(pos).padStart(10,'0')+' 00000 n \n')
  const obj=new Blob([i+1+' 0 obj\n',value,'\nendobj\n'])
  parts.push(obj);pos+=obj.size
 })
 parts.push('xref\n0 '+offsets.length+'\n',...offsets,'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n')
 return new Blob(parts,{type:'application/pdf'})
}
function psHex(bytes){
 const lut=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'))
 const chunks=[]
 for(let i=0;i<bytes.length;i+=65536){
  let str=''
  for(let j=i;j<Math.min(i+65536,bytes.length);j++)str+=lut[bytes[j]]+(j%48===47?'\n':'')
  chunks.push(new Blob([str]))
 }
 return new Blob([...chunks,'>\n'])
}
async function printFile(p){
 const pdf=p.fmt==='pdf',W=dec(p.w*.75),H=dec(p.h*.75)
 const ops=[],images=[],shades=[],objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',null,null]
 const add=v=>objects.push(v)+' 0 R'
 if(!pdf)ops.push('%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 '+Math.ceil(+W)+' '+Math.ceil(+H)+'\n%%HiResBoundingBox: 0 0 '+W+' '+H+'\n%%LanguageLevel: 3\n%%Pages: 1\n%%EndComments\n40 dict begin\n/q {gsave} bind def /Q {grestore} bind def /m {moveto} bind def /l {lineto} bind def /c {curveto} bind def /h {closepath} bind def /f {fill} bind def /S {stroke} bind def /rg {setrgbcolor} bind def /RG {setrgbcolor} bind def /w {setlinewidth} bind def /re {4 dict begin /hh exch def /ww exch def moveto ww 0 rlineto 0 hh rlineto ww neg 0 rlineto closepath end} bind def /W {clip} bind def /n {newpath} bind def /J {setlinecap} bind def /j {setlinejoin} bind def')
 const matrix=values=>pdf?nums(values)+' cm':'['+nums(values)+'] concat'
 ops.push('q 1 J 1 j',matrix([.75,0,0,-.75,0,+H]),'0 0 '+nums([p.w,p.h])+' re W n')
 if(p.paper!=='none'&&!p.flat)ops.push(colorRGB(p.paper)+' rg 0 0 '+nums([p.w,p.h])+' re f')
 ops.push(matrix([1,0,0,1,-p.x,-p.y]))
 async function imageLayer(layer,item){
  const c=await raster(layer),w=c.width,h=c.height
  const {rgb,mask}=pixels(c,!!item)
  c.width=c.height=0
  ops.push('q',matrix([layer.w,0,0,layer.h,layer.x,layer.y]))
  if(pdf){
   const attrs='/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /BitsPerComponent 8 /ColorSpace /Device'
   const sm=mask?' /SMask '+add(await pdfStream(mask,attrs+'Gray')):''
   const name='/Im'+images.length
   images.push(name+' '+add(await pdfStream(rgb,attrs+'RGB'+sm)))
   ops.push('1 0 0 -1 0 1 cm '+name+' Do')
  }else{
   const mat='['+w+' 0 0 '+h+' 0 0]'
   if(item){
    const stride=Math.ceil(w/8),bits=new Uint8Array(stride*h)
    for(let i=0;i<mask.length;i++)if(mask[i]>=128)bits[Math.floor(i/w)*stride+((i%w)>>3)]|=128>>(i%w%8)
    ops.push(colorRGB(item.fill)+' rg',w+' '+h+' true '+mat+' currentfile /ASCIIHexDecode filter imagemask',psHex(bits))
   }else ops.push(w+' '+h+' 8 '+mat+' currentfile /ASCIIHexDecode filter false 3 colorimage',psHex(rgb))
  }
  ops.push('Q')
 }
 if(p.flat)await imageLayer(p)
 else for(const o of p.items){
  if(o.o===0||o.fill==='none'&&!o.sw)continue
  if(requiresImage(o)){
   const box=frameFor([o]),pad=o.sw+Math.max(3,o.type==='text'?o.h*.45:0)
   const x=Math.max(p.x,box.x-box.w/2-pad),y=Math.max(p.y,box.y-box.h/2-pad)
   const w=Math.min(p.x+p.w,box.x+box.w/2+pad)-x,h=Math.min(p.y+p.h,box.y+box.h/2+pad)-y
   if(w>0&&h>0)await imageLayer({...p,items:[o],paper:'none',x,y,w,h,width:Math.ceil(w*p.dpi/96),height:Math.ceil(h*p.dpi/96)},o)
   continue
  }
  const d=printPath(o)
  ops.push('q',matrix([...vector(o,1,0),...vector(o,0,1),...world(o,0,0)]))
  if(isGradient(o.fill)){
   const shading=shade(o),name='/G'+shades.length
   if(pdf)shades.push(name+' '+add(shading))
   ops.push('q '+d+' W n',pdf?name+' sh':shading+' shfill','Q')
  }else if(o.fill!=='none')ops.push(colorRGB(o.fill)+' rg '+d+' f')
  if(o.sw&&o.stroke!=='none')ops.push(colorRGB(o.stroke)+' RG '+dec(o.sw)+' w '+d+' S')
  ops.push('Q')
 }
 ops.push('Q')
 if(!pdf)return new Blob([...ops.flatMap(v=>[v,'\n']),'end\nshowpage\n%%EOF\n'],{type:'application/postscript'})
 objects[2]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << '+images.join(' ')+' >> /Shading << '+shades.join(' ')+' >> >> /Contents 4 0 R >>'
 objects[3]=await pdfStream(ops.join('\n'))
 return finishPDF(objects)
}
async function outputFile(options){
 const p=exportSpec(options)
 p.items=clone(p.items)
 let blob
 if(p.fmt==='svg')blob=new Blob([exportSVG(p)],{type:'image/svg+xml'})
 else if(p.print)blob=await printFile(p)
 else{
  const c=await raster(p)
  try{
   if(p.fmt==='ico')blob=await iconFile(c)
   else if(p.fmt==='tiff')blob=tiffFile(c,p.dpi)
   else{
    blob=await encodeCanvas(c,p.fmt==='jpg'?'image/jpeg':'image/'+p.fmt,p.quality/100)
    if(p.fmt!=='webp')blob=await density(blob,p.dpi)
   }
  }finally{c.width=c.height=0}
 }
 const name=p.name.trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\.(svg|pdf|eps|png|jpe?g|webp|ico|tiff?)$/i,'')||'Виктор'
 return new File([blob],name+'.'+p.fmt,{type:blob.type})
}
// Store each selected artboard as an independent file in a standard UTF-8 ZIP.
async function exportBoardZip(options){
 const parts=[],directory=[],encoder=new TextEncoder()
 const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0})
 let offset=0,centralSize=0
 const pages=doc.boards.filter(b=>options.batch.includes(b.id))
 if(!pages.length||pages.length>65535)throw Error('Неверное количество холстов')
 for(const [i,b] of pages.entries()){
  const file=await outputFile({...options,area:b.id,name:(i+1)+' — '+b.title})
  const bytes=new Uint8Array(await file.arrayBuffer()),name=encoder.encode(file.name)
  let crc=0xffffffff
  for(const value of bytes)crc=table[(crc^value)&255]^(crc>>>8)
  crc=(crc^0xffffffff)>>>0
  if(offset+30+name.length+bytes.length>0xffffffff)throw Error('Архив слишком большой')
  const local=new Uint8Array(30),l=new DataView(local.buffer)
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,33,true)
  l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,name.length,true)
  const central=new Uint8Array(46),c=new DataView(central.buffer)
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true)
  c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true)
  parts.push(local,name,file);directory.push(central,name)
  offset+=local.length+name.length+bytes.length;centralSize+=central.length+name.length
 }
 if(offset+centralSize+22>0xffffffff)throw Error('Архив слишком большой')
 const end=new Uint8Array(22),e=new DataView(end.buffer)
 e.setUint32(0,0x06054b50,true);e.setUint16(8,pages.length,true);e.setUint16(10,pages.length,true)
 e.setUint32(12,centralSize,true);e.setUint32(16,offset,true)
 const name=options.name.trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\.zip$/i,'')||'Виктор'
 return new File([...parts,...directory,end],name+'.zip',{type:'application/zip'})
}
function saveFile(file){
 const url=URL.createObjectURL(file),a=document.createElement('a')
 a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),120000)
}
// An embedded iOS browser may hand a blob: URL to a separate Safari view.
// Keep the File in this document and offer a user-initiated fallback.
async function backupExport(root,file,message){
 const info=$('outInfo')
 if(!root.isConnected)return
 info.textContent=message
 if($('outBackup'))return
 const url=await new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('Не удалось подготовить файл. Уменьши размер.'))
  reader.readAsDataURL(file)
 })
 if(!root.isConnected)return
 const box=document.createElement('div'),link=document.createElement('a')
 box.id='outBackup'
 link.href=url;link.download=file.name;link.textContent='Скачать файл'
 if(['image/jpeg','image/webp','image/png'].includes(file.type)){
  const img=new Image()
  img.src=url;img.alt=file.name
  box.append(img)
  info.textContent+=' Можно зажать картинку для сохранения.'
 }
 box.append(link)
 info.after(box)
 link.scrollIntoView({block:'nearest'})
}
async function download(fmt){
 if(appleMobile){beginExport();ex.fmt=fmt;exportPanel();return sendExport(true)}
 saveFile(await outputFile({fmt,name:doc.title,bg:'original',dpi:96,print:300,quality:96,units:unit(),icon:256}))
}
async function sendExport(share){
 const root=$('output'),info=$('outInfo')
 if(!root||root.inert)return
 if(root.querySelector('[aria-invalid=true]')){info.textContent='Укажи целый размер от 1 до 16 384 px';return}
 const options={...ex}
 root.inert=true
 info.textContent='Готовлю файл…'
 try{
  const file=readyFile||await (options.batch?.length?exportBoardZip(options):outputFile(options))
  if(!root.isConnected)return
  readyFile=file
  const {fmt,print,quality,icon,render}=options
  try{localStorage.setItem('viktor.export',JSON.stringify({fmt,print,quality,icon,render,dpi:[48,96,150,192,288,300,384,600].includes(options.dpi)?options.dpi:96}))}catch{}
  info.textContent=file.name+' · '+(file.size>1048576?rd(file.size/1048576)+' МБ':Math.ceil(file.size/1024)+' КБ')
  if(!share&&!appleMobile)return saveFile(file)
  const data={files:[file]}
  try{
   if(navigator.share&&(!navigator.canShare||navigator.canShare(data))){
    await navigator.share(data)
    return
   }
  }catch(err){
   if(err.name==='AbortError')return
   if(err.name==='NotAllowedError'&&navigator.userActivation?.isActive===false){
    info.textContent='Файл готов. Нажми «'+(appleMobile?'Сохранить':'Поделиться')+'» ещё раз.'
    if(!appleMobile)return
   }
  }
  if(appleMobile)await backupExport(root,file,info.textContent.startsWith('Файл готов')?info.textContent:'Системное меню недоступно.')
  else info.textContent='Для этого формата используй «Скачать»'
 }catch(err){
  info.textContent=err.message||'Ошибка экспорта. Уменьши размер или выбери SVG.'
 }finally{root.inert=false}
}
function finishPath(closed){
 if(!draft||draft.ptsRaw.length<(closed?3:2))return toast(closed?'Нужно минимум три точки':'Поставь ещё одну точку')
 const owner=draft.board,o=fromPoints(tool,draft.ptsRaw,closed,closed?fill:'none',weight,ink)
 draft=null
 change(()=>{put(o,owner);if(tool==='pen'){selectIds([o.id]);tool='select'}})
}
function choose(k){
 if(draft){toast('Заверши или отмени контур');return}
 if(k==='shapes')return openPanel('shapes','Фигуры','<div class="grid">'+['rect','ellipse','triangle','star','line'].map(t=>btn('tool:'+t,names[t],t)).join('')+btn('importImages','Изображение','image')+'</div>')
 if(k==='select'&&tool==='select'){selectIds();selectedBoardId=null}
 if(k!=='select')selectedBoardId=null
 if(!['select','nodes','frame'].includes(k))selectIds()
 tool=k;node=-1;closePanel()
}
function zoomPanel(){
 return openPanel('zoom','Масштаб',row(btn('scale:0.75','−')+btn('fit','Вписать','fit')+btn('scale:1.5','+'),'wrap')+row(btn('toggleSnap','Магниты: '+(snapEnabled?'вкл.':'выкл.'),'',snapEnabled?'active grow':'grow')))
}
function run(action){
 const [a,k]=action.split(':'),o=obj(),i=Number(k)
 if(gesture||gradPointer)return
 if(a==='export'&&mode==='boards'&&boardSelection.size){const ids=[...boardSelection];closePanel();return beginExport(ids)}
 if(['projects','layers','export','zoom'].includes(a)){
 if(draft)return toast('Сначала заверши контур')
 if(mode===a)return closePanel()
 if(mode){
  if(mode==='text'&&!$('words').value.trim())closePanel()
  else if(mode==='canvas'||mode==='text'||snapshot){
   finishPanel(true)
   if(mode==='props'||mode==='layers')closePanel()
   if(mode)return
  }else closePanel()
 }
 }
 switch(a){
 case 'all':selectedBoardId=null;selectIds(doc.items.filter(o=>!o.hidden).map(o=>o.id));tool='select';break
 case 'clear':selectIds();selectedBoardId=null;break
 case 'tool':return choose(k)
 case 'undo':case 'redo':{
 if(draft){draft.ptsRaw.pop();if(!draft.ptsRaw.length)draft=null;break}
 let undo=a==='undo',from=undo?historyBack:historyNext,to=undo?historyNext:historyBack
 if(!from.length)return
 to.push(doc);doc=from.pop();if(selectedBoard())doc.active=selectedBoardId;if((!obj()||obj().hidden)&&tool==='nodes')tool='select';node=-1;persist();if(mode==='boards')return boardsPanel();break
 }
 case 'abort':draft=null;break
 case 'openPath':case 'closedPath':return finishPath(a==='closedPath')
 case 'projects':return projects()
 case 'projectMenu':{
 const p=library.find(p=>p.id===k);if(!p)return
 return openPanel('projectMenu',p.title,row(btn('projectRename:'+k,'Переименовать','props','grow'))+row(btn('projectSave:'+k,'Сохранить .viktor','export','grow'))+row(btn('projectDelete:'+k,'Удалить проект','trash','danger grow'))+row(btn('projects','Назад','','grow')))
 }
 case 'projectSave':{const p=k===doc.id?doc:projectCache.get(k);if(p)return exportProject(p);return}
 case 'projectRename':{
 if(pending||failed)return toast('Дождись сохранения проекта')
 const p=k===doc.id?doc:projectCache.get(k);if(!p)return
 if(k!==doc.id)switchDoc(clone(p),false)
 return openPanel('rename','Имя проекта','<input id="projectTitle" aria-label="Имя проекта" maxlength="70" value="'+esc(doc.title)+'">',true)
 }
 case 'projectDelete':projects();return projectAction('removeProject',k)
 case 'importImages':return importImages()
 case 'importProject':return importProject()
 case 'exportProject':return exportProject()
 case 'new':return canvasPanel(true)
 case 'canvas':return canvasPanel(false)
 case 'rename':return openPanel('rename','Имя проекта','<input id="projectTitle" aria-label="Имя проекта" maxlength="70" value="'+esc(doc.title)+'">',true)
 case 'addBoard':tool='drawBoard';selectIds();selectedBoardId=null;return closePanel()
 case 'boardParams':tool='select';return canvasPanel('board')
 case 'boards':return boardsPanel()
 case 'overview':fit();focusId=workspace(true);selectIds();selectedBoardId=null;return closePanel()
 case 'focus':return focusBoard(k)
 case 'editBoard':selectBoard(k);return canvasPanel(false)
 case 'dropBoard':return confirmBoards([k])
 case 'dropBoards':return confirmBoards([...boardSelection])
 case 'confirmBoards':return removeBoards(k.split(','))
 case 'copyBoards':return duplicateBoards()
 case 'copyBoard':if(selectedBoard())return duplicateBoards(new Set([selectedBoardId]));return
 case 'deleteBoard':if(selectedBoard())return confirmBoards([selectedBoardId]);return
 case 'size':canvasPixels=k.split(',').map(Number);return showCanvasUnits(canvasUnit)
 case 'dimensions':return openSize()
 case 'units':
  if(mode==='canvas'){canvasPixels=parseCanvas();return showCanvasUnits(k)}
  board().unit=k;return sizePanel()
 case 'nudge':return setDim(dimensions()[sizing.axis]/perUnit(unit())+step*i)
 case 'dimstep':step=i;return sizePanel()
 case 'lock':{
  const {w,h}=dimensions();sizing.ratio={w:h/w,h:w/h}
  sizing.locked=!sizing.locked;return sizePanel()
 }
 case 'restoreDim':
  for(const [target,old] of sizing.targets)Object.assign(target,clone(old))
  sizing.locked=sizing.group;return sizePanel()
 case 'removeProject':case 'erase':case 'keep':return projectAction(a,k)
 case 'load':return previewProject(k)
 case 'zoom':return zoomPanel()
 case 'toggleSnap':snapEnabled=!snapEnabled;try{localStorage.setItem('viktor.snap',snapEnabled?'on':'off')}catch{};return zoomPanel()
 case 'scale':zoom=clamp(zoom*i,.15,32);pan=pan.map(p=>p*i);return refresh()
 case 'fit':fit();return mode==='zoom'?refresh():closePanel()
 case 'export':return beginExport()
 case 'format':
  ex.fmt=k
  if(k==='ico')ex.bg='none'
  if(['jpg','eps','tiff'].includes(k)&&ex.bg==='none')ex.bg='original'
  return exportPanel()
 case 'save':case 'shareFile':return sendExport(a==='shareFile')
 case 'layers':return layers()
 case 'collapseLayers':if(layerCollapsed.has(k))layerCollapsed.delete(k);else layerCollapsed.add(k);return layers()
 case 'lockLayer':{const sc=sheet.querySelector('.list').scrollTop;change(()=>{doc.items[i].locked=!doc.items[i].locked;selectIds(selectionIds);tool='select'});layers();sheet.querySelector('.list').scrollTop=sc;return}
 case 'renameLayer':renameLayerId=doc.items[i].id;return openPanel('renameLayer','Название слоя','<input id="layerName" maxlength="100" value="'+esc(doc.items[i].name||doc.items[i].text||names[doc.items[i].type])+'">',true)
 case 'pick':{if(doc.items[i].locked)return toast('Слой заблокирован');const sc=sheet.querySelector('.list').scrollTop;if(doc.items[i].board)doc.active=doc.items[i].board;selectIds([doc.items[i].id]);tool='select';if(doc.items[i].hidden)change(()=>doc.items[i].hidden=false);layers();sheet.querySelector('.list').scrollTop=sc;return}
 case 'hide':case 'up':case 'down':{
 let sc=sheet.querySelector('.list').scrollTop
 change(()=>{
 if(a==='hide'){doc.items[i].hidden=!doc.items[i].hidden;if(obj()?.hidden)tool='select'}
 else{
  const step=a==='up'?1:-1
  for(let j=i+step;doc.items[j];j+=step)if(doc.items[j].board===doc.items[i].board){
   const t=doc.items[j];doc.items[j]=doc.items[i];doc.items[i]=t;break
  }
 }
 });layers();sheet.querySelector('.list').scrollTop=sc;return
 }
 case 'copy':return change(()=>{
  const copies=chosen().map(t=>({...clone(t),id:uid(),x:t.x+20/scale,y:t.y+20/scale}))
  doc.items.push(...copies);selectIds(copies.map(t=>t.id))
 })
 case 'trash':return change(()=>{doc.items=doc.items.filter(t=>!selectionIds.has(t.id));selectIds()})
 case 'props':return properties()
 case 'nodes':return choose('nodes')
 case 'removePoint':
 if(node<0)return toast('Выбери узел')
 if(o.pts.length<=(o.closed?3:2))return toast('Осталось минимальное число узлов')
 return change(()=>{o.pts.splice(node,1);reframe(o);node=-1})
 case 'editText':return textPanel(null)
 case 'bold':return $('bold').classList.toggle('active')
 case 'field':return ['w','h'].includes(k)?openSize(k):field(k)
 case 'palette':
  paletteId=k
  try{localStorage.setItem('viktor.palette',k)}catch{}
  return colors(mode,o)
 case 'color':return k==='gradient'?gradientPanel(o?o.fill:fill,true):color(k)
 case 'solid':case 'kind':case 'reverse':case 'addStop':case 'delStop':return gradAction(a,k)
 case 'step':step=i;return numeric(mode)
 case 'maxRadius':return numberTo(bounds('r')[1])
 case 'corner':if(i===-1)o.r.fill(numValue());corner=i;return numeric(mode)
 case 'zero':return numberTo(mode==='o'?100:mode==='weight'?9:mode==='w'||mode==='h'?snapshot.items.find(t=>t.id===selected)[mode]:0)
 case 'back':case 'apply':return finishPanel(a==='apply')
 }
 refresh()
}
// Keep focus until activation so hiding the phone keyboard cannot shift a button away.
// Keep the original button mounted until release so pointer capture survives a redraw.
let scrub=null,skipClick=false
function updateCards(){
 const o=obj()
 if(mode==='props'&&o)for(const button of sheet.querySelectorAll('.grid button')){
  button.querySelector('strong').innerHTML=propertyValue(o,button.dataset.act.slice(6))
 }
}
function beginScrub(e){
 if(scrub){e.stopPropagation();e.preventDefault();return}
 skipClick=false
 const b=e.target.closest('.grid button[data-act^="field:"],#context button[data-act^="field:"]')
 if(!b||e.button!==0||e.isPrimary===false&&e.isTrusted)return
 const k=b.dataset.act.slice(6)
 b.setPointerCapture(e.pointerId)
 scrub={b,k,id:e.pointerId,x:e.clientX,y:e.clientY,paint:['fill','stroke','ink','bg'].includes(k)}
}
function moveScrub(e){
 const s=scrub
 if(!s||e.pointerId!==s.id)return
 const {x,y,b,k,paint}=s,dx=e.clientX-x,dy=e.clientY-y
 if(!s.before){
  if(Math.hypot(dx,dy)<6)return
  if(!paint&&Math.abs(dy)>Math.abs(dx)){scrub=null;skipClick=true;return}
  s.before=clone(doc);s.tools={fill,ink,weight}
  s.items=chosen().map(o=>[o,clone(o)])
  b.classList.add('scrubbing')
  if(paint){
   const p=s.popup=document.createElement('div')
   p.id='scrubTip';p.innerHTML='<strong></strong>'
   document.body.append(p)
   s.box=document.createElement('div');p.append(s.box);makePalette(s.box,true)
   p.style.left=clamp(x-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8)+'px'
   p.style.top=clamp(y-p.offsetHeight+s.box.offsetHeight/2+8,8,innerHeight-p.offsetHeight-8)+'px'
  }
 }
 if(paint){
  const tip=s.popup.firstChild
  const c=sample(s.box,e)
  setPaint(k,c);tip.innerHTML=chip(c)+c.toUpperCase()
 }else{
  const delta=Math.sign(dx)*Math.max(0,Math.abs(dx)-5)
  const amount=delta*({sw:.1,weight:.1,o:.5,a:1}[k]||1/scale)
  const value=n=>boundedValue(n+amount,k)
  if(k==='weight')weight=value(s.tools.weight)
  for(const [o,old] of s.items){
   if(k==='r')o.r=old.r.map(value)
   else if(k==='w'||k==='h')resizeItem(o,k==='w'?value(old.w):old.w,k==='h'?value(old.h):old.h,old.r)
   else if(k!=='weight')o[k]=value(old[k])
  }
  if(!mode){
   const label=k==='weight'?weight+' px':k==='r'?'◜ '+rd(obj().r[0]):propertyValue(obj(),k)
   b.querySelector('span').textContent=label
  }
 }
 updateCards();draw()
}
function endScrub(e,cancel=false){
 const s=scrub
 if(!s||e&&e.pointerId!==s.id)return
 scrub=null
 if(!s.before)return
 skipClick=true;s.popup?.remove();s.b.classList.remove('scrubbing')
 if(cancel){
  doc=s.before;({ink,fill,weight}=s.tools);updateCards();refresh()
 }else commit(s.before)
}
document.addEventListener('pointerdown',e=>{
 if(boardPress)clearTimeout(boardPress.timer)
 boardPress=null
 if(mode!=='boards'||e.button!==0||e.isPrimary===false||e.ctrlKey||e.metaKey||e.shiftKey)return
 const row=e.target.closest('[data-board-row]'),button=e.target.closest('button[data-act]')
 if(!row||button&&!button.dataset.act.startsWith('focus:'))return
 const press=boardPress={id:e.pointerId,board:row.dataset.boardRow,x:e.clientX,y:e.clientY,fired:false}
 press.timer=setTimeout(()=>{
  if(boardPress!==press||mode!=='boards')return
  press.fired=true;toggleBoard(press.board)
 },420)
},true)
document.addEventListener('pointermove',e=>{
 if(boardPress&&e.pointerId===boardPress.id&&Math.hypot(e.clientX-boardPress.x,e.clientY-boardPress.y)>9)clearTimeout(boardPress.timer)
},true)
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>{
 if(boardPress&&e.pointerId===boardPress.id)clearTimeout(boardPress.timer)
},true)
sheet.addEventListener('contextmenu',e=>{if(e.target.closest('[data-board-row]'))e.preventDefault()})
document.addEventListener('click',e=>{
 if(mode!=='boards')return
 const row=e.target.closest('[data-board-row]'),button=e.target.closest('button[data-act]')
 if(!row||button&&!button.dataset.act.startsWith('focus:'))return
 if(boardPress?.fired||boardSelection.size||e.ctrlKey||e.metaKey||e.shiftKey||!button){
  e.preventDefault();e.stopImmediatePropagation()
  if(!boardPress?.fired){
   if(boardSelection.size||e.ctrlKey||e.metaKey||e.shiftKey)toggleBoard(row.dataset.boardRow,e.shiftKey,e.ctrlKey||e.metaKey)
   else focusBoard(row.dataset.boardRow)
  }
  boardPress=null
 }
},true)
document.addEventListener('pointerdown',beginScrub,true)
document.addEventListener('pointermove',moveScrub)
document.addEventListener('pointerup',e=>endScrub(e))
for(const name of ['pointercancel','lostpointercapture'])document.addEventListener(name,e=>endScrub(e,true))
document.addEventListener('click',e=>{
 if(scrub||skipClick&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
},true)
document.addEventListener('pointerdown',e=>{
 const button=e.target.closest('button[data-act]')
 if(button&&document.activeElement?.matches('input,textarea'))e.preventDefault()
},true)
document.addEventListener('click',e=>{
 if(e.detail===0&&e.target.matches('button[data-stop]')){
  activeStop=grad.stops[+e.target.dataset.stop];syncGrad(false);return
 }
 const b=e.target.closest('button[data-act]')
 if(!b||b.disabled)return
 const action=b.dataset.act
 if(action==='dimensions'&&e.detail)return
 if(document.activeElement?.matches('input,textarea'))document.activeElement.blur()
 run(action)
})
window.addEventListener('blur',()=>{
 endScrub(null,true)
 if(gradPointer)gradientEnd({pointerId:gradPointer.id},true)
 if(gesture){fingers.clear();rollback();refresh()}
})
document.addEventListener('keydown',e=>{
 if(scrub){if(e.key==='Escape')endScrub(null,true);return}
 if(e.key==='Escape'){if(gesture){fingers.clear();rollback();refresh();return}if(mode)run('back');else{draft=null;selectIds();choose('select')}return}
 if(e.target.tagName==='INPUT'){if(e.key==='Enter'){e.target.blur();if($('sheet').querySelector('[data-act=apply]'))run('apply')}return}
 if(mode==='boards'&&boardSelection.size&&['Delete','Backspace'].includes(e.key)){e.preventDefault();return confirmBoards([...boardSelection])}
 if(mode==='boards'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){e.preventDefault();boardSelection=new Set(doc.boards.map(b=>b.id));boardAnchor=doc.active;selectIds();selectedBoardId=null;tool='select';return paintBoardSelection()}
 if(mode&&mode!=='boards')return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();run(e.shiftKey?'redo':'undo')}
 if(!mode&&tool==='select'&&['Delete','Backspace'].includes(e.key)){if(selectedBoard()){e.preventDefault();run('deleteBoard')}else if(obj())run('trash')}
 if(!mode&&selectedBoard()&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();run('copyBoard')}
})
function repairFrames(){
 for(const o of doc.items){
  if(o.pts&&!o.curveFrame&&(o.type==='pen'||o.type==='pencil')){
   reframe(o,true)
  }
 }
}
function reframe(o,preservePaint=false){
 const ps=coords(o),f=fromPoints(o.type,ps,o.closed,o.fill)
 const [x,y]=world(o,f.x,f.y)
 if(preservePaint&&isGradient(o.fill)&&!asGradient(o.fill).legacy){
  const g=o.fill
  const remap=([u,v])=>[(u*o.w-f.x+f.w/2)/f.w,(v*o.h-f.y+f.h/2)/f.h]
  o.fill={...g,a:remap(g.a),b:remap(g.b)}
 }
 Object.assign(o,{x,y,w:f.w,h:f.h,pts:f.pts,curveFrame:true})
}
const fingers=new Map()
const position=e=>{let b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
const toDoc=p=>p.map((v,i)=>(v-offset[i])/scale)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])/2)
const angle=(p,o)=>Math.atan2(p[1]-o.y,p[0]-o.x)*180/Math.PI
function rollback(){
 stopMoveLoop()
 if(gesture?.old)doc=gesture.old
 if(gesture?.beforeIds){selectIds(gesture.beforeIds);selectedBoardId=gesture.beforeBoard||null;if(gesture.beforeActive)doc.active=gesture.beforeActive}
 if(gesture?.kind==='pen'||gesture?.kind==='close')draft=gesture.prev
 else if(tool!=='pen')draft=null
 gesture=null;guide=[]
}
stage.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()})
stage.onpointerdown=e=>{
 if(e.pointerType==='mouse'&&e.button===1){
  e.preventDefault()
  if(mode==='projects'||mode==='gradient'||gesture)return
  const p=position(e)
  stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p)
  gesture={kind:'pan',p,start:toDoc(p),at:pan.slice(),moved:false,beforeIds:[...selectionIds],beforeBoard:selectedBoardId,beforeActive:doc.active,slop:0}
  stage.style.cursor='grabbing'
  return
 }
 if(mode==='projects')return
 if(mode==='gradient')return gradientStart(e)
 if(mode==='boards'&&boardSelection.size){
  if(e.button!==0||gesture)return
  const p=position(e),id=e.target.dataset.board||under(...toDoc(p))
  if(!boardSelection.has(id))return
  stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p)
  gesture={kind:'moveBoards',p,noSnap:e.altKey,slop:e.pointerType==='touch'?7:3,moved:false,view:clone(workspace(false)),scale,old:clone(doc),targets:[...doc.boards.filter(b=>boardSelection.has(b.id)),...doc.items.filter(o=>boardSelection.has(o.board))].map(t=>[t,t.x,t.y])}
  return
 }
 if(mode&&mode!=='layers'){
  if(!['shapes','props','export','zoom','projects'].includes(mode))return
  closePanel()
 }
 if(e.pointerType==='mouse'&&e.button!==0)return
 const p=position(e),[x,y]=toDoc(p),hit=document.elementsFromPoint(e.clientX,e.clientY).map(el=>el.closest('[data-id]')?.dataset.id).find(id=>id&&doc.items.some(o=>o.id===id&&!o.locked)),h=e.target.dataset.h
 stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p)
 if(fingers.size>1){
 if(fingers.size===2){
 rollback()
 const [a,b]=fingers.values()
 gesture={kind:'pinch',z:zoom,focus:toDoc(midpoint(a,b)),dist:Math.max(distance(a,b),1),at:pan.slice(),origin:offset.slice()};refresh()
 }
 return
 }
 const g=gesture={kind:tool,p,noSnap:e.altKey,start:[x,y],at:pan.slice(),moved:false,beforeIds:[...selectionIds],beforeBoard:selectedBoardId,beforeActive:doc.active,slop:e.pointerType==='touch'?7:3}
 if(e.target===$('measure')){g.kind='box';g.measure=true;return}
 if(tool==='hand'){g.kind='pan';return}
 const owner=under(x,y)
 if(tool==='select'&&mode!=='layers'&&(h?.startsWith('board-')&&selectedBoard()||e.target.dataset.board)){
  const id=h?.startsWith('board-')?selectedBoardId:e.target.dataset.board
  const b=doc.boards.find(t=>t.id===id)
  if(b){
   g.old=clone(doc);g.view=clone(workspace(false));g.scale=scale
   g.kind=h?.startsWith('board-')?'resizeBoard':'moveFrame'
   g.handle=h?.slice(6);g.target=b;g.original=clone(b)
   g.children=doc.items.filter(o=>o.board===b.id).map(o=>[o,o.x,o.y])
   selectBoard(id);refresh();return
  }
 }
 if(tool==='select'&&e.target.dataset.board){g.kind='label';g.board=e.target.dataset.board;return}
 if(!h&&owner&&!hit&&tool==='select')doc.active=owner
 if(owner&&tool!=='select'&&tool!=='frame'&&tool!=='nodes'&&!draft)doc.active=owner
 if(tool==='drawBoard'){g.kind='drawBoard';return}
 if(tool==='frame'){g.kind='box';g.hit=hit;return}
 if(tool==='select'||tool==='nodes'){
 if(h&&obj()){
 if(tool==='select')g.under=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.closest('[data-id]'))?.closest('[data-id]').dataset.id
 g.kind=h;g.old=clone(doc);g.o=clone(obj())
 if(selectionIds.size>1){
  g.o=frameFor(chosen());g.targets=chosen().map(t=>[t,clone(t)])
 }
 if(h.startsWith('n'))node=Number(h.slice(1))
 refresh();return
 }
 if(tool==='nodes'){tool='select';node=-1}
 g.hit=hit
 if(hit){
  g.kind='move';g.old=clone(doc)
  const targets=selectionIds.has(hit)?chosen():doc.items.filter(t=>t.id===hit)
  g.targets=targets.map(t=>[t,clone(t)])
  g.o=targets.length>1?frameFor(targets):clone(targets[0])
 }else g.kind='box'
 }else if(tool==='pen'){
 g.prev=clone(draft)
 if(draft&&draft.ptsRaw.length>=3&&distance(draft.ptsRaw[0],[x,y])*scale<18){g.kind='close';return}
 if(!draft)draft={ptsRaw:[],board:owner}
 draft.ptsRaw.push([x,y,0,0]);refresh()
 }else if(tool==='pencil'){draft={ptsRaw:[[x,y]],board:owner};draw()}
 else if(tool!=='text'){draft=base(tool,x,y,1,1,fill);draft.board=owner;draw()}
}
// Smart guides use document coordinates, but their capture/release radii
// are measured in screen pixels so snapping feels the same at every zoom.
const snapRectForFrame=f=>[f.x-f.w/2,f.y-f.h/2,f.x+f.w/2,f.y+f.h/2]
const snapRectForBoard=b=>[b.x,b.y,b.x+b.w,b.y+b.h]
const rectUnion=rs=>[Math.min(...rs.map(r=>r[0])),Math.min(...rs.map(r=>r[1])),Math.max(...rs.map(r=>r[2])),Math.max(...rs.map(r=>r[3]))]
const rectTranslate=(r,dx,dy)=>r.map((v,i)=>v+(i%2?dy:dx))
const snapAnchors=(r,a)=>[r[a],(r[a]+r[a+2])/2,r[a+2]]
function snapCandidates(g,owner,frames){
 if(!g.snapCache){
  const excluded=new Set((g.targets||[]).map(([t])=>t.id))
  if(g.target)excluded.add(g.target.id)
  if(g.o?.id)excluded.add(g.o.id)
  const boards=doc.boards.filter(b=>!excluded.has(b.id)).map(b=>({id:'b:'+b.id,owner:b.id,rect:snapRectForBoard(b)}))
  const byOwner=new Map()
  for(const item of doc.items){
   if(item.hidden||excluded.has(item.id)||frames&&item.board)continue
   let r=snapRectForFrame(frameFor([item]))
   if(item.board){
    const b=doc.boards.find(t=>t.id===item.board)
    if(!b)continue
    const a=snapRectForBoard(b)
    r=[Math.max(r[0],a[0]),Math.max(r[1],a[1]),Math.min(r[2],a[2]),Math.min(r[3],a[3])]
    if(r[0]>r[2]||r[1]>r[3])continue
   }
   const owner=item.board??null
   if(!byOwner.has(owner))byOwner.set(owner,[])
   byOwner.get(owner).push({id:'o:'+item.id,rect:r})
  }
  g.snapCache={boards,byOwner}
 }
 if(g.snapScope!==owner){g.snapScope=owner;g.snapHold=[]}
 const {boards,byOwner}=g.snapCache
 return [...(frames||!owner?boards:boards.filter(b=>b.owner===owner)),...(byOwner.get(frames?null:owner)||[])]
}
function snapAxis(g,rect,targets,a,indices=[0,1,2]){
 if(!snapEnabled||g.noSnap||!indices.length){if(g.snapHold)g.snapHold[a]=null;return null}
 const hold=g.snapHold||(g.snapHold=[]),prev=hold[a],source=snapAnchors(rect,a),perp=1-a
 let best=null,sticky=null
 for(const target of targets){
  const r=target.rect
  const gap=Math.max(0,r[perp]-rect[perp+2],rect[perp]-r[perp])*scale
  if(gap>Math.max(160,perp?stage.clientHeight:stage.clientWidth))continue
  const anchors=snapAnchors(r,a)
  for(const i of indices)for(let j=0;j<3;j++){
   const delta=anchors[j]-source[i],pixels=Math.abs(delta)*scale
   const same=prev?.target.id===target.id&&prev.i===i&&prev.j===j
   if(pixels>(same?11:7))continue
   const rank=pixels+((i===1)!==(j===1)?0.18:0)+Math.min(gap,1000)*.0001
   const found={target,i,j,delta,pixels,rank}
   if(same)sticky=found
   if(pixels<=7&&(!best||rank<best.rank))best=found
  }
 }
 return hold[a]=sticky||best
}
function showSnapGuides(g,rect,hits){
 guide=[]
 for(let a=0;a<2;a++){
  const hit=hits[a]
  if(!hit)continue
  const value=snapAnchors(hit.target.rect,a)[hit.j],actual=snapAnchors(rect,a)[hit.i]
  if(Math.abs(actual-value)>Math.max(.35/scale,.011)){if(g.snapHold)g.snapHold[a]=null;continue}
  const perp=1-a,r=hit.target.rect,lo=Math.min(rect[perp],r[perp])-6/scale,hi=Math.max(rect[perp+2],r[perp+2])+6/scale
  const path=a?'M'+lo+' '+value+'H'+hi:'M'+value+' '+lo+'V'+hi
  guide.push('<path d="'+path+'" stroke="#fa3880" stroke-width="'+1.25/scale+'" fill="none" pointer-events="none"/>')
 }
}
function snapMove(g,base,dx,dy,owner,frames=false){
 const raw=rectTranslate(base,dx,dy)
 if(!snapEnabled||g.noSnap){guide=[];g.snapHold=[];return [dx,dy]}
 const targets=snapCandidates(g,owner,frames)
 const hits=[snapAxis(g,raw,targets,0),snapAxis(g,raw,targets,1)]
 dx+=hits[0]?.delta||0;dy+=hits[1]?.delta||0
 showSnapGuides(g,rectTranslate(base,dx,dy),hits)
 return [dx,dy]
}
// Resize preserves the original opposite edge/corner. A proportional corner
// can satisfy only one independent snap, so use the closest one.
function snapResizeCorrection(g,rect,axes,owner,frames,diag=null){
 const targets=snapCandidates(g,owner,frames)
 const hits=axes.map((sign,a)=>snapAxis(g,rect,targets,a,sign?[sign<0?0:2]:[]))
 let shift=hits.map(h=>h?.delta||0)
 if(diag){
  const best=hits.map((h,a)=>h?{h,a}:null).filter(Boolean).sort((a,b)=>a.h.pixels-b.h.pixels)[0]
  if(best){const factor=best.h.delta/diag[best.a];shift=diag.map(v=>v*factor)}else shift=[0,0]
 }
 return {shift,hits}
}
function snapObjectResize(g,x,y){
 const q=g.o,corner=/^[0-3]$/.test(g.kind)
 const apply=(a,b)=>corner?resizeCorner(g,a,b):stretch(g,a,b)
 apply(x,y)
 guide=[]
 if(!snapEnabled||g.noSnap||q.tilt||Math.abs(q.a%180)>1e-6){g.snapHold=[];return}
 const items=()=>g.targets?g.targets.map(([o])=>o):[obj()]
 const rect=()=>snapRectForFrame(frameFor(items()))
 const direction=Math.cos(q.a*Math.PI/180)<0?-1:1
 const sides=(corner?[[-1,-1],[1,-1],[1,1],[-1,1]][Number(g.kind)]:edgeAxes[g.kind]).map(v=>v*direction)
 const diag=corner?[sides[0]*q.w,sides[1]*q.h]:null
 const owner=q.board??items()[0].board??null
 const {shift,hits}=snapResizeCorrection(g,rect(),sides,owner,false,diag)
 if(shift.some(v=>v))apply(x+shift[0],y+shift[1])
 showSnapGuides(g,rect(),hits)
}
function snapBoardResize(g,p){
 resizeBoard(g,p);guide=[]
 if(!snapEnabled||g.noSnap){g.snapHold=[];return}
 const q=g.original,axes=edgeAxes[g.handle]||[[-1,-1],[1,-1],[1,1],[-1,1]][Number(g.handle)]
 const diag=axes.every(Boolean)?[axes[0]*q.w,axes[1]*q.h]:null
 const {shift,hits}=snapResizeCorrection(g,snapRectForBoard(g.target),axes,null,true,diag)
 if(shift.some(v=>v))resizeBoard(g,p.map((v,i)=>v+shift[i]*g.scale))
 showSnapGuides(g,snapRectForBoard(g.target),hits)
}
function snapDraftEnd(g,start,end,owner,frames=false){
 guide=[]
 if(!snapEnabled||g.noSnap){g.snapHold=[];return end}
 const rect=p=>[Math.min(start[0],p[0]),Math.min(start[1],p[1]),Math.max(start[0],p[0]),Math.max(start[1],p[1])]
 const axes=end.map((v,i)=>v<start[i]?-1:1)
 const {shift,hits}=snapResizeCorrection(g,rect(end),axes,owner,frames)
 const next=end.map((v,i)=>v+shift[i])
 // Do not jump the moving edge past the original start near zero size.
 for(let i=0;i<2;i++)if((next[i]-start[i])*axes[i]<0)next[i]=end[i]
 showSnapGuides(g,rect(next),hits)
 return next
}
function moveGesture(p){
 const g=gesture;if(!g)return
 if(g.kind==='pinch'){
 if(fingers.size!==2)return
 const [a,b]=fingers.values(),mid=midpoint(a,b)
 zoom=clamp(g.z*distance(a,b)/g.dist,.15,32)
 // Scale around the original document point under the two fingers.
 draw({focus:g.focus,mid});return
 }
 if(g.kind==='label')return
 if(g.kind==='moveFrame'||g.kind==='resizeBoard'){
  if(!g.moved&&distance(p,g.p)<g.slop)return
  g.moved=true
  if(g.kind==='resizeBoard')snapBoardResize(g,p)
  else{
   let dx=(p[0]-g.p[0]-(g.edgePan?.[0]||0))/g.scale,dy=(p[1]-g.p[1]-(g.edgePan?.[1]||0))/g.scale
   ;[dx,dy]=snapMove(g,snapRectForBoard(g.original),dx,dy,null,true)
   g.target.x=rd(g.original.x+dx);g.target.y=rd(g.original.y+dy)
   for(const [o,x,y] of g.children){o.x=rd(x+dx);o.y=rd(y+dy)}
  }
  return draw()
 }
 if(g.kind==='moveBoards'){
  if(!g.moved&&distance(p,g.p)<g.slop)return
  g.moved=true
  let dx=(p[0]-g.p[0]-(g.edgePan?.[0]||0))/g.scale,dy=(p[1]-g.p[1]-(g.edgePan?.[1]||0))/g.scale
  const base=g.snapBase||(g.snapBase=rectUnion(g.targets.filter(([t])=>doc.boards.includes(t)).map(([t,x,y])=>snapRectForBoard({...t,x,y}))))
  ;[dx,dy]=snapMove(g,base,dx,dy,null,true)
  for(const [t,x,y] of g.targets){t.x=rd(x+dx);t.y=rd(y+dy)}
  return draw()
 }
 if(!g.moved&&distance(p,g.p)<g.slop)return
 if(!g.moved&&g.kind==='box')selectedBoardId=null
 if(!g.moved&&g.kind==='move'&&!selectionIds.has(g.hit))selectIds([g.hit])
 g.moved=true
 const [x,y]=toDoc(p),[sx,sy]=g.start,o=obj(),q=g.o
 if(g.kind==='move'){
  const dest=under(x,y)
  for(const [t] of g.targets)t.board=dest
  if(dest)doc.active=dest
 }
 if(g.kind==='pan'){pan=p.map((v,i)=>g.at[i]+v-g.p[i])}
 else if(g.kind==='drawBoard'){
  g.boardEnd=snapDraftEnd(g,g.start,[x,y],null,true)
  const end=screenPt(g.boardEnd)
  g.box=[Math.min(g.p[0],end[0]),Math.min(g.p[1],end[1]),Math.abs(g.p[0]-end[0]),Math.abs(g.p[1]-end[1])]
 }
 else if(g.kind==='box')marquee(g,p)
 else if(g.kind==='move'){
  const base=g.snapBase||(g.snapBase=snapRectForFrame(frameFor(g.targets.map(([,old])=>old))))
  const [dx,dy]=snapMove(g,base,x-sx,y-sy,g.targets[0][0].board)
  for(const [t,old] of g.targets){t.x=rd(old.x+dx);t.y=rd(old.y+dy)}
 }else if(edgeAxes[g.kind]||/^[0-3]$/.test(g.kind))snapObjectResize(g,x,y)
 else if(g.kind==='rotate'&&g.targets)rotateMany(g,x,y)
 else if(g.kind==='rotate'){
 o.a=rd(q.a+angle([x,y],q)-angle([sx,sy],q));if(Math.abs(o.a/45-Math.round(o.a/45))<.055)o.a=Math.round(o.a/45)*45
 }else if(g.kind.startsWith('n')||g.kind==='in'||g.kind==='out'){
 const [u,v]=local(o,x,y),pt=o.pts[node]
 if(g.kind.startsWith('n')){pt[0]=u/o.w;pt[1]=v/o.h}
 else{const sign=g.kind==='in'?-1:1;pt[2]=(u/o.w-pt[0])*sign;pt[3]=(v/o.h-pt[1])*sign}
 }else if(g.kind==='pen'){
 const pt=draft.ptsRaw.at(-1);pt[2]=x-sx;pt[3]=y-sy
 }else if(g.kind==='pencil'){
 if(distance(draft.ptsRaw.at(-1),[x,y])*scale>=2)draft.ptsRaw.push([x,y])
 }else if(g.kind==='line'){
  const owner=under(sx,sy),end=snapDraftEnd(g,[sx,sy],[x,y],owner)
  draft=fromPoints('line',[[sx,sy],end],false,'none',weight,ink);draft.board=owner
 }else if(g.kind!=='text'&&g.kind!=='close'){
  const [u,v]=snapDraftEnd(g,[sx,sy],[x,y],draft.board)
  Object.assign(draft,{x:(sx+u)/2,y:(sy+v)/2,w:Math.max(1,Math.abs(u-sx)),h:Math.max(1,Math.abs(v-sy))})
 }
 draw()
}
// Drag navigation: keep the original grab point under the pointer while the
// camera moves. Only live object/artboard drags may activate edge scrolling.
function edgeSpeed(value,low,high){
 const zone=Math.min(56,(high-low)/4)
 if(zone<=0)return 0
 const nearLow=clamp(1-(value-low)/zone,0,1),nearHigh=clamp(1-(high-value)/zone,0,1)
 return 850*(nearLow*nearLow-nearHigh*nearHigh)
}
function dragEdgeVelocity(p){
 const r=stage.getBoundingClientRect(),dock=nav.parentElement.getBoundingClientRect()
 const w=stage.clientWidth,h=stage.clientHeight
 let bottom=h
 // The mobile dock (and desktop panels) can cover the bottom of the SVG.
 // Scroll before the pointer disappears behind these controls.
 if(dock.top<r.bottom&&dock.bottom>r.top&&(matchMedia('(orientation:portrait)').matches||p[0]+r.left>=dock.left&&p[0]+r.left<=dock.right))
  bottom=clamp(dock.top-r.top,0,h)
 return [edgeSpeed(p[0],0,w),edgeSpeed(p[1],0,bottom)]
}
function edgeDragActive(g){
 return !!g?.moved&&fingers.size===1&&['move','moveFrame','moveBoards'].includes(g.kind)
}
function applyEdgePan(g,delta){
 pan=pan.map((v,i)=>v+delta[i])
 // moveGesture reads offset before draw recomputes it; update both now.
 offset=offset.map((v,i)=>v+delta[i])
 g.edgePan=(g.edgePan||[0,0]).map((v,i)=>v+delta[i])
}
let moveFrame=0,latestMove=null,moveDirty=false,edgeTime=null
for(const event of ['keydown','keyup'])document.addEventListener(event,e=>{
 if(e.key!=='Alt'||!gesture||!fingers.size)return
 gesture.noSnap=e.type==='keydown'
 if(gesture.moved){latestMove=[...fingers.values()][0];moveDirty=true;scheduleMove()}
})
function stopMoveLoop(){
 if(moveFrame)cancelAnimationFrame(moveFrame)
 moveFrame=0;latestMove=null;moveDirty=false;edgeTime=null
}
function scheduleMove(){if(!moveFrame)moveFrame=requestAnimationFrame(tickMove)}
function tickMove(time){
 moveFrame=0
 const g=gesture,p=latestMove
 if(!g||!p||!fingers.size){edgeTime=null;moveDirty=false;return}
 const velocity=edgeDragActive(g)?dragEdgeVelocity(p):[0,0]
 const dt=edgeTime===null?0:clamp((time-edgeTime)/1000,0,.05)
 const delta=velocity.map(v=>v*dt),scrolling=delta.some(v=>v!==0)
 if(scrolling)applyEdgePan(g,delta)
 if(moveDirty||scrolling)moveGesture(p)
 moveDirty=false
 // A stationary pointer at the edge must continue scrolling without
 // requiring new pointermove events. Stop immediately once it leaves.
 if(edgeDragActive(gesture)&&dragEdgeVelocity(p).some(v=>v!==0)){
  edgeTime=time;scheduleMove()
 }else edgeTime=null
}
stage.onpointermove=e=>{
 if(gradPointer)return gradientMove(e)
 if(!fingers.has(e.pointerId))return
 const p=position(e)
 fingers.set(e.pointerId,p);if(gesture)gesture.noSnap=e.altKey;latestMove=p;moveDirty=true;scheduleMove()
}
stage.onpointerup=e=>{
 stage.style.cursor=''
 stopMoveLoop()
 if(gradPointer)return gradientEnd(e)
 if(!fingers.has(e.pointerId))return
 fingers.delete(e.pointerId)
 const g=gesture
 if(!g)return
 if(g.kind==='pinch'&&fingers.size)return
 if(g.kind!=='pinch'){g.noSnap=e.altKey;moveGesture(position(e))}
 gesture=null;guide=[]
 if(g.kind==='moveBoards'){if(!g.moved)return refresh();focusId=g.view;return commit(g.old)}
 if(g.kind==='moveFrame'||g.kind==='resizeBoard'){if(!g.moved)return refresh();focusId=g.view;return commit(g.old)}
 if(g.kind==='drawBoard'){
  if(!g.moved)return refresh()
  const [x,y]=g.boardEnd||toDoc(position(e)),[sx,sy]=g.start,w=Math.round(Math.abs(x-sx)),h=Math.round(Math.abs(y-sy))
  if(w<16||h<16||w>4096||h>4096){toast('Размер холста от 16 до 4096 px');return refresh()}
  const b={id:uid(),title:'Холст '+(doc.boards.length+1),x:Math.min(x,sx),y:Math.min(y,sy),w,h,bg:'#ffffff',unit:'px'}
  tool='select';return change(()=>{doc.boards.push(b);selectBoard(b.id);fit();focusId=b.id})
 }
 if(g.kind==='label'){if(mode==='layers'){doc.active=g.board;selectIds();selectedBoardId=null;return refresh()}return focusBoard(g.board)}
 if(g.measure&&!g.moved)return openSize()
 if(g.kind==='box'||g.kind==='move'){
  if(!g.moved){
   if(g.hit){if(mode==='layers')selectIds([g.hit]);else toggleId(g.hit);if(obj()?.board)doc.active=obj().board}
   else{selectIds();selectedBoardId=null}
  }
  tool='select'
  if(g.kind==='box'||!g.moved)return refresh()
 }
 if(g.old){
 if(!g.moved&&g.under){if(mode==='layers')selectIds([g.under]);else toggleId(g.under);return refresh()}
 if(g.moved&&tool==='nodes')reframe(obj())
 return commit(g.old)
 }
 if(g.kind==='pan'||g.kind==='pinch'||g.kind==='pen')return refresh()
 if(g.kind==='text')return textPanel(g.start)
 if(g.kind==='close')return finishPath(true)
 if(g.kind==='pencil'){
 const pts=draft.ptsRaw
 if(pts.length<2)pts.push([pts[0][0]+.1,pts[0][1]])
 return finishPath(false)
 }
 if(!draft)return
 let o=draft
 if(!g.moved){
 const w=Math.min(board().w,board().h)*.28
 if(tool==='line')o=fromPoints('line',[[o.x-w/2,o.y],[o.x+w/2,o.y]],false,'none',weight,ink)
 else{o.w=w;o.h=tool==='rect'?w*.72:w}
 }
 draft=null;tool='select';selectIds([o.id]);change(()=>put(o,under(...g.start)))
}
stage.onpointercancel=stage.onlostpointercapture=e=>{stage.style.cursor='';if(gradPointer)return gradientEnd(e,true);if(fingers.has(e.pointerId)){fingers.clear();rollback();refresh()}}
// A tap opens dimensions. Dragging over the label still draws a marquee.
$('measure').onpointerdown=stage.onpointerdown
$('measure').onpointermove=stage.onpointermove
$('measure').onpointerup=stage.onpointerup
$('measure').onpointercancel=stage.onpointercancel
stage.addEventListener('wheel',e=>{
 e.preventDefault();if(gesture||mode==='projects')return
 let p=position(e),at=toDoc(p)
 zoom=clamp(zoom*Math.exp(-e.deltaY*.002),.15,32);draw()
 const s=screenPt(at);pan=pan.map((v,i)=>v+p[i]-s[i]);draw()
},{passive:false})
new ResizeObserver(()=>{draw();if($('num'))syncNumber();if(mode==='dimensions')sizeTicks()}).observe(stage)
document.body.inert=true
initStorage().then(()=>{ensureBoards(doc);repairFrames();refresh();document.body.inert=false;window.finishStartup?.()}).catch(()=>{storageOK=false;failed=true;ensureBoards(doc);refresh();document.body.inert=false;toast('Не удалось открыть локальную базу. Данные не удалены');window.finishStartup?.()})
