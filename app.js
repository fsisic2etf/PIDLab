'use strict';
const $=id=>document.getElementById(id);
const presets=[[4,3,.6],[4,0,0],[4,3,0],[8,6,.35],[4,3,2.5]];
const colors=['mint','blue','purple','gold'];
let config={p:4,i:3,d:.6,r:1,plant:0,T:10};
let held=null, result, reference, signal='y', pointer=null;
const pretty=x=>Math.abs(x)>=10000?x.toExponential(2):x.toFixed(2);
plants.forEach(m=>$('plant').add(new Option(m.name)));
const params=[
  ['p','Kp','Proportional',0,20],['i','Ki','Integral',0,15],
  ['d','Kd','Derivative',0,5],['r','r','Setpoint',.1,3]
];
params.forEach(([key,symbol,label,min,max],j)=>{
  const limits='min="'+min+'" max="'+max+'" step="0.01"';
  $('gains').insertAdjacentHTML('beforeend','<div style="--accent:var(--'+colors[j]+')">'+
    '<label class="lab"><b>'+symbol+'</b>'+label+'<input type="number" id="'+key+'" '+limits+'></label>'+
    '<input type="range" id="'+key+'Slide" aria-label="'+label+'" '+limits+'></div>');
  function update(n) {
    config[key]=Math.round(Math.min(max,Math.max(min,n))*100)/100;
    if(key!=='r') $('preset').selectedIndex=5;
    refresh();
  }
  $(key+'Slide').oninput=e=>update(e.target.valueAsNumber);
  $(key).onchange=e=>update(Number.isFinite(e.target.valueAsNumber)?e.target.valueAsNumber:config[key]);
  $(key).onkeydown=e=>{if(e.key==='Enter') e.target.blur()};
});
const metrics=[
 ['Rise time','s','M1 18h4C12 18 10 4 19 4h4M17 1l6 3-6 4'],
 ['Overshoot','%','M1 19C6 19 5 2 10 2S14 16 18 12L23 10M1 10h3m4 0h3'],
 ['Settling time','s','M1 20Q6 -9 10 8T16 12T23 11'],
 ['Steady-state error','%','M2 5h20M2 20Q5 12 12 12h10M18 6v5']
];
const cards=document.querySelector('.metrics');
metrics.forEach(([label,unit,path],j)=>{
  cards.insertAdjacentHTML('beforeend','<section class="metric" style="--accent:var(--'+colors[j]+')"><label><svg viewBox="0 0 24 22"><path d="'+path+'"/></svg>'+label+'</label><strong id="m'+j+'"></strong><small> '+unit+'</small><div id="b'+j+'"></div></section>');
});
function refresh() {
  params.forEach(([key,,,min,max])=>{
    $(key).value=config[key].toFixed(2);
    $(key+'Slide').value=config[key];
    $(key+'Slide').style.setProperty('--fill',100*(config[key]-min)/(max-min)+'%');
  });
  result=simulate(config);
  reference=held?simulate({...config,...held}):null;
  $('status').textContent=result.status;
  $('status').className=result.status==='Stable'?'':'warn';
  const {a,b,g}=plants[config.plant];
  $('equation').textContent='G(s) = '+g+' / (s² + '+a+'s + '+b+')';
  $('previous').hidden=!held;
  $('previous').textContent=held?'Saved '+reference.status.toLowerCase()+' · '+[held.p,held.i,held.d].join(' / '):'';
  $('freeze').querySelector('span').textContent=held?'Clear comparison':'Compare';
  $('freeze').classList.toggle('active',!!held);
  metrics.forEach(([,unit],j)=>{
    const value=result.metrics[j], saved=reference?.metrics[j];
    $('m'+j).textContent=value==null?'—':pretty(value);
    $('b'+j).textContent=held?'Saved '+(saved==null?'—':pretty(saved)+' '+unit):'';
  });
  pointer=null;
  draw();
}
function applyPreset(index) {
  [config.p,config.i,config.d]=presets[index];
  $('preset').selectedIndex=index;
  refresh();
}
$('preset').onchange=e=>applyPreset(e.target.selectedIndex);
$('plant').onchange=e=>{config.plant=e.target.selectedIndex;refresh()};
$('duration').onchange=e=>{config.T=+e.target.value;refresh()};
$('freeze').onclick=()=>{
  const {p,i,d}=config;
  held=held?null:{p,i,d};
  refresh();
};
function view(key) {
  signal=key;
  $('output').setAttribute('aria-pressed',key==='y');
  $('control').setAttribute('aria-pressed',key==='u');
  $('trace').textContent=key==='y'?'Response y(t)':'Control u(t)';
  $('target').hidden=key!=='y';
  draw();
}
$('output').onclick=()=>view('y');
$('control').onclick=()=>view('u');
$('guide').onclick=()=>document.querySelector('dialog').showModal();
$('reset').onclick=()=>{
  held=null;
  config.plant=$('plant').selectedIndex=0;
  config.r=1;
  config.T=10;
  $('duration').value='10';
  applyPreset(0);
  view('y');
};
$('export').onclick=()=>{
  const rows=['t_s,r,y,u,e,Kp,Ki,Kd,plant'+(held?',saved_y,saved_u,saved_e,saved_Kp,saved_Ki,saved_Kd':'')];
  result.samples.forEach(({t,y,u,e},j)=>{
    const row=[t.toFixed(3),config.r,y,u,e,config.p,config.i,config.d,plants[config.plant].name];
    if(held) {
      const s=reference.samples[j];
      row.push(s.y,s.u,s.e,held.p,held.i,held.d);
    }
    rows.push(row.join(','));
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
  a.download='pid-lab.csv';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
const canvas=$('chart'), ctx=canvas.getContext('2d');
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=window.devicePixelRatio||1;
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  const output=signal==='y';
  let min=0,max=output?config.r:0;
  for(const run of [result,reference]) if(run) for(const s of run.samples) {
    min=Math.min(min,s[signal]);max=Math.max(max,s[signal]);
  }
  const raw=(max-min||1)/6, power=10**Math.floor(Math.log10(raw));
  const step=[1,2,2.5,5,10].find(n=>n*power>=raw)*power;
  const bottom=Math.floor(min/step),top=Math.ceil(max/step+.2);
  const L=Math.max(40,max>999||min< -999?72:48),R=w-16,B=h-34,A=14;
  const X=t=>L+(R-L)*t/config.T,Y=v=>B-(B-A)*(v/step-bottom)/(top-bottom);
  function line(x,y,x2,y2,color,width=1) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  ctx.font='12px monospace';ctx.fillStyle='#9dabb9';ctx.textAlign='right';
  for(let n=bottom;n<=top;n++){
    const y=Y(n*step);
    line(L,y,R,y,'#29343f');
    ctx.fillText(Math.abs(n*step)>999?(n*step).toExponential(1):String(+(n*step).toPrecision(5)),L-9,y+4);
  }
  ctx.textAlign='center';
  const ticks=w<550?5:10;
  for(let n=0;n<=ticks;n++){
    const t=config.T*n/ticks,x=X(t);
    line(x,A,x,B,'#25303a');ctx.fillText(String(t),x,B+21);
  }
  if(output){
    ctx.fillStyle='#54e5bb0d';
    ctx.fillRect(L,Y(1.02*config.r),R-L,Y(.98*config.r)-Y(1.02*config.r));
    ctx.setLineDash([7,6]);line(L,Y(config.r),R,Y(config.r),'#ffb65d',1.7);ctx.setLineDash([]);
  }
  function dot(x,y,color){
    ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='#12181f';ctx.lineWidth=1.5;ctx.stroke();
  }
  function curve(run,color,shade) {
    const data=run.samples;
    ctx.beginPath();
    data.forEach((s,j)=>j?ctx.lineTo(X(s.t),Y(s[signal])):ctx.moveTo(L,Y(s[signal])));
    ctx.strokeStyle=color;ctx.lineWidth=shade?2.8:2;ctx.stroke();
    if(shade){
      const grad=ctx.createLinearGradient(0,A,0,B);
      grad.addColorStop(0,'#54e5bb31');grad.addColorStop(1,'#54e5bb02');
      ctx.lineTo(R,Y(0));ctx.lineTo(L,Y(0));ctx.fillStyle=grad;ctx.fill();
    }
    dot(R,Y(data[data.length-1][signal]),color);
  }
  if(reference)curve(reference,'#b29aff',false);
  curve(result,'#54e5bb',true);
  const tip=$('tip');
  tip.hidden=pointer==null;
  if(!tip.hidden){
    const j=Math.round(Math.min(1,Math.max(0,(pointer-L)/(R-L)))*(result.samples.length-1));
    const s=result.samples[j],x=X(s.t);
    line(x,A,x,B,'#adbacb');
    dot(x,Y(s[signal]),'#54e5bb');
    tip.textContent='t  '+s.t.toFixed(3)+' s\n'+signal+'  '+pretty(s[signal])+(held?'\nSaved '+pretty(reference.samples[j][signal]):'');
    tip.style.left=Math.max(0,x+tip.offsetWidth+15>w?x-tip.offsetWidth-10:x+10)+'px';
    tip.style.top='14px';
  }
}
canvas.onpointermove=e=>{pointer=e.clientX-canvas.getBoundingClientRect().left;draw()};
canvas.onpointerleave=()=>{pointer=null;draw()};
refresh();
new ResizeObserver(()=>draw()).observe(canvas.parentElement);
