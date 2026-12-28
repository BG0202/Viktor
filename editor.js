const $=id=>document.getElementById(id),stage=$('stage'),panel=$('settings')
const icon=(d,n=21)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+d+'"/></svg>'
$('undo').innerHTML=icon('M4 10h10a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5')
$('redo').innerHTML=$('undo').innerHTML
$('redo').style.transform='scaleX(-1)'
$('reset').innerHTML=icon('M4 11a8 8 0 1 1 2 7M4 5v6h6')
$('download').insertAdjacentHTML('afterbegin',icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',18))
const fields={
w:['Ширина','px','M3 5v14M21 5v14M3 12h18',1,50000],
h:['Высота','px','M5 3h14M5 21h14M12 3v18',1,50000],
r:['Скругление','px','M4 20v-6Q4 4 14 4h6',0],
a:['Поворот','°','M3 12a9 9 0 1 1 2 6M3 5v7h7',-1e6,1e6],
fill:['Заливка','','M12 2Q3 12 5 17a8 8 0 0 0 14 0Q21 12 12 2Z'],
o:['Непрозрачность','%','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18M15 5v14M18 7v10',0,100]}
const initial={w:320,h:210,r:[40,40,40,40],a:0,fill:'gradient',o:100,x:0,y:0}
let doc=structuredClone(initial),past=[],future=[],key='',before,corner=-1,step=1,mag=1,scale,drag
try{doc=JSON.parse(localStorage.viktor1)||doc}catch{}
const clone=()=>structuredClone(doc),round=x=>Math.round(x*100)/100,limit=(x,l,h)=>Math.max(l,Math.min(x,h))
const maxR=()=>Math.floor(Math.min(doc.w,doc.h)*50)/100
const paint=()=>doc.fill==='gradient'?'linear-gradient(130deg,#ffb046,#ff5b32 52%,#f23179)':doc.fill
const val=()=>key==='r'?doc.r[Math.max(0,corner)]:doc[key]
function artwork(){
let {w,h,r:[a,b,c,d],fill,o}=doc
return (fill==='gradient'?'<defs><linearGradient id="warm" x2="100%" y2="95%"><stop stop-color="#ffb046"/><stop offset=".52" stop-color="#ff5b32"/><stop offset="1" stop-color="#f23179"/></linearGradient></defs>':'')+
'<path id="shape" opacity="'+o/100+'" fill="'+(fill==='gradient'?'url(#warm)':fill)+'" d="M'+a+' 0H'+(w-b)+'Q'+w+' 0 '+w+' '+b+'V'+(h-c)+'Q'+w+' '+h+' '+(w-c)+' '+h+'H'+d+'Q0 '+h+' 0 '+(h-d)+'V'+a+'Q0 0 '+a+' 0Z"/>'
}
function draw(){
let W=stage.clientWidth,H=stage.clientHeight,{w,h,a,x,y}=doc
scale=Math.max(.001,Math.min((W-70)/400,(H-92)/270,1.65))*mag
let u=w*scale,v=h*scale
stage.innerHTML='<g transform="translate('+(W/2+x*scale)+' '+(H/2-9+y*scale)+') rotate('+a+') translate('+(-u/2)+' '+(-v/2)+')"><g transform="scale('+scale+')">'+artwork()+'</g><g stroke="#70afff" stroke-width="1.6" fill="white" pointer-events="none"><rect width="'+u+'" height="'+v+'" fill="none"/>'+[[0,0],[u,0],[u,v],[0,v]].map(([i,j])=>'<rect x="'+(i-5)+'" y="'+(j-5)+'" width="10" height="10" rx="2"/>').join('')+'</g><text text-anchor="middle" x="'+u/2+'" y="'+(v+27)+'" fill="#93bfff" font-size="14" font-weight="550">'+w+' × '+h+'</text></g>'
$('zoom').textContent=Math.round(scale*100)+'%'
$('undo').disabled=!!key||!past.length
$('redo').disabled=!!key||!future.length
$('sample').style.background=paint()
for(let k in fields){
let label=k==='r'?new Set(doc.r).size>1?'Разные':doc.r[0]:k==='fill'?doc.fill==='gradient'?'Градиент':doc.fill:doc[k]
$('v'+k).textContent=label+(label==='Разные'?'':' '+fields[k][1])
}
}
function save(){try{localStorage.viktor1=JSON.stringify(doc)}catch{}draw()}
function commit(old){if(JSON.stringify(doc)!==JSON.stringify(old)){past.push(old);if(past.length>100)past.shift();future=[]}save()}
for(let [k,[name,unit,path]] of Object.entries(fields)){
let b=document.createElement('button')
b.innerHTML='<small>'+icon(path,17)+name+'</small><span id="v'+k+'"></span>'
b.onclick=()=>{before=clone();key=k;step=1;corner=k==='r'&&new Set(doc.r).size>1?0:-1;edit()}
$('props').append(b)
}
$('undo').onclick=()=>{future.push(clone());doc=past.pop();save()}
$('redo').onclick=()=>{past.push(clone());doc=future.pop();save()}
$('reset').onclick=()=>{let old=clone();doc=structuredClone(initial);mag=1;commit(old)}
$('zoom').onclick=()=>{mag=mag===1?1.25:mag===1.25?.65:1;draw()}
stage.onpointerdown=e=>{if(key||drag||e.target.id!=='shape')return;stage.setPointerCapture(e.pointerId);drag={old:clone(),x:e.clientX,y:e.clientY}}
stage.onpointermove=e=>{if(!drag)return;doc.x=round(limit(drag.old.x+(e.clientX-drag.x)/scale,-stage.clientWidth/scale*.4,stage.clientWidth/scale*.4));doc.y=round(limit(drag.old.y+(e.clientY-drag.y)/scale,-stage.clientHeight/scale*.35,stage.clientHeight/scale*.35));draw()}
stage.onlostpointercapture=()=>{if(drag)commit(drag.old);drag=null}
function setValue(n){
if(!Number.isFinite(n))return
let v=round(limit(n,fields[key][3],key==='r'?maxR():fields[key][4]))
if(key==='r')doc.r=doc.r.map((x,i)=>corner<0||corner===i?v:x)
else doc[key]=v
doc.r=doc.r.map(x=>Math.min(x,maxR()))
sync()
}
function sync(){
draw()
if(key==='fill'){$('color').value=doc.fill==='gradient'?'#ff643a':doc.fill;return}
$('num').value=val()
if(key==='o'){$('range').value=val();return}
let svg=$('ruler'),ticks='',mid=svg.clientWidth/2
for(let i=-40;i<=40;i++){
let j=Math.round(val()/step)+i,x=mid+(j-val()/step)*12
if(x<0||x>2*mid||j*step<fields[key][3]||key==='r'&&j*step>maxR())continue
ticks+='<path d="M'+x+' 7v'+(j%5?11:21)+'" stroke="#969aa5"/>'
if(j%5===0)ticks+='<text x="'+x+'" y="46" text-anchor="middle" font-size="12" fill="#c6c8cf">'+round(j*step)+'</text>'
}
svg.innerHTML=ticks+'<path d="M'+mid+' 0v32" stroke="#77b1ff" stroke-width="3"/>'
}
function edit(){
$('home').hidden=true;panel.hidden=false
panel.innerHTML='<div class="row"><button id="cancel" aria-label="Отменить">'+icon('M5 5l14 14M19 5 5 19')+'</button><strong>'+fields[key][0]+'</strong><button id="ok" aria-label="Готово">'+icon('M4 12l5 5L20 6')+'</button></div>'
if(key==='fill'){
panel.insertAdjacentHTML('beforeend','<div class="row palette"></div><input type="color" id="color" aria-label="Свой цвет">')
for(let color of ['gradient','#ff6138','#ffca43','#44dba6','#458aff','#a674ff','#ffffff','#111111']){
let b=document.createElement('button');b.setAttribute('aria-label',color==='gradient'?'Градиент':color)
b.style.background=color==='gradient'?'linear-gradient(135deg,#ffb046,#ff3170)':color
b.onclick=()=>{doc.fill=color;sync()};panel.querySelector('.palette').append(b)
}
$('color').oninput=e=>{doc.fill=e.target.value;draw()}
}else{
panel.insertAdjacentHTML('beforeend','<div class="row"><button class="big" id="minus">−</button><input id="num" aria-label="'+fields[key][0]+'" inputmode="'+(key==='a'?'text':'decimal')+'" enterkeyhint="done"><small>'+fields[key][1]+'</small><button class="big" id="plus">+</button></div>'+(key==='o'?'<input id="range" type="range" min="0" max="100" step=".1" aria-label="Непрозрачность">':'<svg id="ruler"></svg>')+'<div class="row" id="steps"></div>')
$('num').onfocus=e=>e.target.select()
$('num').onchange=e=>{let s=e.target.value.trim().replace(',','.');if(s&&Number.isFinite(+s))setValue(+s);else sync()}
$('num').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
for(let [id,d] of [['minus',-1],['plus',1]]){
let b=$(id),timer,repeat
b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);$('num').blur();setValue(val()+step*d);timer=setTimeout(()=>repeat=setInterval(()=>setValue(val()+step*d),75),370)}
b.onlostpointercapture=()=>{clearTimeout(timer);clearInterval(repeat)}
b.onclick=e=>{if(!e.detail)setValue(val()+step*d)}
}
if(key==='o')$('range').oninput=e=>setValue(+e.target.value)
else{
let r=$('ruler'),start,x
r.onpointerdown=e=>{r.setPointerCapture(e.pointerId);start=val();x=e.clientX}
r.onpointermove=e=>{if(r.hasPointerCapture(e.pointerId))setValue(start+Math.round((x-e.clientX)/12)*step)}
}
$('steps').innerHTML='<small>Шаг</small>'
for(let s of [.1,1,10]){
let b=document.createElement('button');b.textContent=String(s).replace('.',',');b.className=s===step?'on':''
b.onclick=()=>{step=s;edit()};$('steps').append(b)
}
let zero=document.createElement('button');zero.innerHTML=icon('M4 11a8 8 0 1 1 2 7M4 5v6h6');zero.setAttribute('aria-label','Сбросить значение');zero.onclick=()=>setValue(key==='r'?0:initial[key]);$('steps').append(zero)
if(key==='r'){
let row=document.createElement('div');row.className='row'
;['Все','Верхний левый','Верхний правый','Нижний правый','Нижний левый'].forEach((label,i)=>{
let b=document.createElement('button');b.setAttribute('aria-label',label);b.className=corner===i-1?'on':''
b.innerHTML=i?icon('M5 20V10Q5 5 10 5H20'):'Все'
if(i)b.firstChild.style.transform='rotate('+90*(i-1)+'deg)'
b.onclick=()=>{if(!i)doc.r.fill(val());corner=i-1;edit()};row.append(b)
});panel.append(row)
}
}
function close(ok){key='';panel.hidden=true;$('home').hidden=false;if(ok)commit(before);else{doc=before;draw()}}
$('cancel').onclick=()=>close(false);$('ok').onclick=()=>close(true);sync()
}
$('download').onclick=()=>{
let {w,h,a}=doc,t=a*Math.PI/180,W=Math.abs(w*Math.cos(t))+Math.abs(h*Math.sin(t)),H=Math.abs(h*Math.cos(t))+Math.abs(w*Math.sin(t))
let xml='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><g transform="translate('+W/2+' '+H/2+') rotate('+a+') translate('+(-w/2)+' '+(-h/2)+')">'+artwork()+'</g></svg>'
let link=document.createElement('a');link.download='Viktor.svg';link.href=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
new ResizeObserver(()=>key?sync():draw()).observe(stage)
draw()
