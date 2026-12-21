const $=s=>document.querySelector(s);
const app=$('#app'),c=$('#sky').getContext('2d'),back=$('#night').getContext('2d');
const gold='#ffe5a1',storage='starweave:sky1';
let w,h,unit,wide,mode='home',stars=[],chain=[],pointer,hover,audio,sound=true;
let historyList=[],card,shownAt=0,dragged=false,zoomFrom;
try{historyList=JSON.parse(localStorage.getItem(storage))||[]}catch{}
const dots=Array.from({length:96},()=>[Math.random(),Math.random()*.78,Math.random()*6]);
const drawings=atlas.map(([,outline,details])=>new Path2D(outline+' '+details));
function resize(){
  w=app.clientWidth;h=app.clientHeight;unit=min(w,h);
  wide=w>h&&h<=560;
  const scale=min(2,devicePixelRatio);
  for(const ctx of [back,c]){
    ctx.canvas.width=w*scale;ctx.canvas.height=h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineCap=ctx.lineJoin='round';
  }
  landscape(back,w,h);
  layoutStars();
}
function refreshBook(){
  $('#total').textContent=new Set(historyList.map(p=>p.id)).size+'/'+atlas.length;
}
function persist(){
  refreshBook();
  try{localStorage.setItem(storage,JSON.stringify(historyList))}catch{}
}
function wake(){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
}
function bell(i,delay=0){
  if(!sound||!audio)return;
  const t=audio.currentTime+delay,frequency=[392,440,523.25,587.33,659.25,784,880,1046.5][i%8];
  for(const k of [1,2,3.01]){
    const tone=audio.createOscillator(),volume=audio.createGain();
    tone.frequency.value=k*frequency;
    volume.gain.setValueAtTime(.0001,t);
    volume.gain.exponentialRampToValueAtTime(.09/k**2,t+.012);
    volume.gain.exponentialRampToValueAtTime(.0001,t+1.56/k);
    tone.connect(volume).connect(audio.destination);tone.start(t);tone.stop(t+1.62/k);
  }
}
function switchTo(next){
  mode=app.dataset.mode=next;
  for(const id of ['home','play','result'])$('#'+id).hidden=id!==mode;
  pointer=hover=null;
}
function createSky(){
  wake();bell(0);bell(4,.17);
  switchTo('play');chain=[];stars=[];
  const count=max(54,min(210,round(w*h/3800)));
  const minDist=sqrt(.36/count);
  const top=$('header').getBoundingClientRect().bottom+22,pad=min(42,w*.054);
  for(let i=0;i<2000&&stars.length<count;i++){
    const u=Math.random(),v=Math.random();
    if(hypot(pad+u*(w-2*pad)-w*.814,top+v*(h*(wide ? .70:.788)-top)-h*.193)<unit*.038+12)continue;
    if(stars.some(s=>hypot((s.u-u)*sqrt(w/h),(s.v-v)*sqrt(h/w))<minDist))continue;
    stars.push({u,v,bright:Math.random()<.29,phase:Math.random()*TAU});
  }
  layoutStars();updateButtons();
}
function layoutStars(){
  const pad=min(42,w*.054),top=$('header').getBoundingClientRect().bottom+22;
  const bottom=h*(wide ? .70:.788);
  for(const p of stars){
    p.x=pad+p.u*(w-2*pad);p.y=top+p.v*(bottom-top);
    const mx=w*.814,my=h*.193,gap=unit*.038+12;
    if(hypot(p.x-mx,p.y-my)<gap)p.y=my+gap+(p.y-my+gap)*.4;
  }
}
function updateButtons(){
  const n=chain.length;
  $('#undo').disabled=$('#clear').disabled=!n;
  $('#meter').textContent=max(n-1,0)+' / 15';
  $('#name').disabled=n<3;
  $('#hint').textContent=!n?'点按或拖动，连接任意三颗星':n<3?'再连 '+(3-n)+' 颗星，就能揭晓星座':n===16?'已连满 15 笔，揭晓星座吧':'继续连星，或揭晓你的星座';
}
function starAt(x,y,drag){
  let near=null,dist=drag?min(16,unit*.031):max(26,min(39,unit*.07));
  for(const p of stars){
    const d=hypot(p.x-x,p.y-y);
    if(d<dist){near=p;dist=d}
  }
  return near;
}
function add(p){
  const n=chain.length;
  if(!p||p===chain[n-1]||n>=16)return;
  if(n>1&&chain[n-2]===p){chain.pop();bell(chain.length-1)}
  else{
    for(let i=1;i<n;i++){
      if((chain[i]===p&&chain[i-1]===chain[n-1])||(chain[i-1]===p&&chain[i]===chain[n-1]))return;
    }
    chain.push(p);bell(n);
  }
  updateButtons();
}
$('#sky').onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||mode!=='play')return;
  wake();e.target.setPointerCapture(e.pointerId);
  pointer={x:e.clientX,y:e.clientY};dragged=false;
  add(starAt(e.clientX,e.clientY,false));
};
$('#sky').onpointermove=e=>{
  if(!e.isPrimary||mode!=='play')return;
  const x=e.clientX,y=e.clientY;
  if(!pointer){hover=starAt(x,y,false);return}
  const dx=x-pointer.x,dy=y-pointer.y;
  const steps=Math.ceil(hypot(dx,dy)/6);
  if(!dragged&&steps<2)return;
  dragged=true;
  for(let i=1;i<=steps;i++)add(starAt(pointer.x+dx*i/steps,pointer.y+dy*i/steps,true));
  pointer={x,y};
};
$('#sky').onpointerup=e=>{
  if(!e.isPrimary)return;
  if(pointer&&dragged)add(starAt(e.clientX,e.clientY,true));
  pointer=hover=null;
};
$('#sky').onpointercancel=()=>{pointer=hover=null};
$('#sky').onpointerleave=()=>{hover=null};
$('#undo').onclick=()=>{chain.pop();updateButtons();bell(0)};
$('#clear').onclick=()=>{chain=[];updateButtons();bell(0)};
$('#start').onclick=$('#again').onclick=createSky;
$('#sound').onclick=()=>{
  sound=!sound;
  $('#waves').setAttribute('d',sound?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 9l6 6m0-6-6 6');
  $('#sound').setAttribute('aria-label',sound?'关闭声音':'开启声音');
  wake();bell(3);
};
function displayName(item){return (item.custom||atlas[item.id][0])+'座'}
function reveal(item,fresh=false,source=null){
  zoomFrom=source;
  card=item;shownAt=performance.now();
  switchTo('result');
  $('#title').textContent=displayName(item);
  $('#match').textContent=(fresh?'✦  新发现  ·  ':'✦  ')+'相似度 '+item.score+'%  ✦';
  $('#legend').textContent=atlas[item.id][3];
  $('#story').animate([{opacity:0,marginTop:'14px'},{opacity:1,marginTop:'0'}],{delay:480,fill:'backwards',duration:640});
  [0,2,4,5,7].forEach((i,j)=>bell(i,j*.126));
}
$('#name').onclick=()=>{
  if(chain.length<3)return;
  const trace=normalize(chain).points;
  const item={...identify(trace),trace};
  const fresh=!historyList.some(p=>p.id===item.id);
  historyList.unshift(item);
  persist();reveal(item,fresh,normalize(chain));
};
$('#edit').onclick=()=>{
  $('#custom').value=displayName(card).slice(0,-1);
  $('#rename').showModal();$('#custom').select();
};
$('#cancel').onclick=()=>$('#rename').close();
$('form').onsubmit=e=>{
  e.preventDefault();
  const name=$('#custom').value.trim().replace(/座$/,'').trim();
  if(!name){$('#custom').focus();return}
  card.custom=name;persist();
  $('#title').textContent=displayName(card);
  $('#rename').close();
};
function book(history){
  const found=new Set(historyList.map(p=>p.id));
  $('#collection').classList.toggle('active',!history);
  $('#history').classList.toggle('active',history);
  $('#stats').textContent=history?(historyList.length?'共保存 '+historyList.length+' 张星图':'还没有星图，先去连几颗星吧'):'已发现 '+found.size+' / '+atlas.length+' 个星座';
  const list=$('#entries');list.replaceChildren();
  const items=history?historyList:atlas.map((_,id)=>historyList.find(p=>p.id===id));
  items.forEach((item,i)=>{
    const id=item?item.id:i,btn=document.createElement('button');
    btn.innerHTML='<svg viewBox="0 0 200 150"><path d="'+atlas[id][1]+' '+atlas[id][2]+'"/></svg>';
    btn.append(item?(history?displayName(item):atlas[id][0]+'座'):'未发现');
    btn.disabled=!item;
    btn.onclick=()=>{$('#book').close();wake();reveal(item)};
    list.append(btn);
  });
  list.scrollTop=0;
}
$('#library').onclick=()=>{book(false);$('#book').showModal()};
$('#closeBook').onclick=()=>$('#book').close();
$('#collection').onclick=()=>book(false);
$('#history').onclick=()=>book(true);
$('#book').onclick=e=>{
  if(e.target!==$('#book'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
};

function orbit(ctx,x,y,r){
  ctx.save();ctx.translate(x,y);
  for(let j=0;j<2;j++){
    ctx.strokeStyle=j?'#ffdfa242':'#ffe6ac65';ctx.lineWidth=r*.0045;
    ctx.beginPath();ctx.arc(0,0,r*(1+j*.056),0,TAU);ctx.stroke();
  }
  for(let i=0;i<120;i++){
    const a=i*TAU/120,d=i%5===0?.988:1.032;
    line(ctx,[r*d*cos(a),r*d*sin(a),r*1.055*cos(a),r*1.055*sin(a)],'#ffdda375',max(.52,r*.004));
    if(i%30===0)spark(ctx,r*1.055*cos(a),r*1.055*sin(a),r*.073,gold);
  }
  ctx.restore();
}
function hero(t){
  const x=wide?w*.28:w/2,y=wide?h*.5:h*.315,r=min(w*.331,h*(wide ? .347:.162));
  orbit(c,x,y,r);
  c.save();c.translate(x,y+sin(t)*r*.018);c.scale(r/99,r/99);c.translate(-100,-76);
  c.fillStyle='#458cf334';c.fill(new Path2D(atlas[0][1]));
  c.shadowBlur=8;c.shadowColor='#ffd48c';
  c.strokeStyle=gold;c.lineWidth=1.22;c.stroke(drawings[0]);
  const shape=[10,45,46,62,74,23,56,78,86,87,127,56,165,40,191,52,179,94,123,129,73,116,41,87,10,45];
  line(c,shape,'#f7f5ffb3',.83);
  line(c,[41,87,86,87,123,129,127,56,179,94],'#f7f5ff75',.68);
  c.shadowColor='#f8e3a9';
  for(let i=0;i<shape.length;i+=2){
    const px=shape[i],py=shape[i+1];
    circle(c,px,py,2.3,'#ffffff');spark(c,px,py,4.6+sin(t*2+i)*1.4,'#fff7d9');
  }
  for(const [px,py,s] of [[96,32,6],[33,111,4],[158,122,5],[123,16,3],[25,81,2]])spark(c,px,py,s,gold);
  c.restore();
}
function drawMap(ctx,item,x,y,r,k,z=1){
  ctx.save();ctx.globalAlpha=z;orbit(ctx,x,y,r*1.04);ctx.restore();
  let size=r*1.38;
  if(z<1&&zoomFrom){
    x=zoomFrom.x*(1-z)+x*z;y=zoomFrom.y*(1-z)+y*z;
    size=zoomFrom.size*(1-z)+size*z;
  }
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);
  ctx.shadowColor='#9fccff';ctx.shadowBlur=10;
  line(ctx,item.trace.flatMap(p=>[p.x,p.y]),'#cbe6ff',.009);
  ctx.save();ctx.scale(item.sx/item.size,item.sy/item.size);
  ctx.translate(-item.x,-item.y);
  ctx.rotate(item.angle);ctx.scale(item.flip,1);
  ctx.globalAlpha=.93*k;ctx.lineWidth=item.size*.0077;ctx.strokeStyle=gold;
  ctx.shadowColor='#ffcd76';ctx.shadowBlur=6;
  if(k<1)ctx.setLineDash([max(.01,690*k),4000]);
  ctx.stroke(drawings[item.id]);ctx.restore();
  for(const p of item.trace){circle(ctx,p.x,p.y,.017,'white');spark(ctx,p.x,p.y,.041,'#fff7ce')}
  ctx.restore();
}
function drawing(t){
  if(chain.length){
    c.save();c.shadowColor='#9cdcff';c.shadowBlur=10;
    line(c,chain.flatMap(p=>[p.x,p.y]),'#e4f6ff',2);
    const last=chain[chain.length-1];
    if(pointer&&dragged&&chain.length<16)line(c,[last.x,last.y,pointer.x,pointer.y],'#ffeba898',1.6);
    c.restore();
    c.beginPath();c.strokeStyle=gold;c.lineWidth=1.35;c.arc(last.x,last.y,12+sin(t*4),0,TAU);c.stroke();
  }
  for(const p of stars){
    const active=chain.includes(p),s=active?4.4:p.bright?3.6:2.34;
    const pulse=sin(t*1.84+p.phase);
    const color=active?'#fff2b9':p===hover?'#fff6c3':'#f5fcff';
    glow(c,p.x,p.y,s*(4.5+.5*pulse),active?'#ffbe4bd6':'#9dd4ff91');
    if(p.bright||active||p===hover)spark(c,p.x,p.y,s*2.35+pulse,color);
    circle(c,p.x,p.y,s+.3*pulse,color);
  }
}
function animate(time){
  const t=time/1000;
  c.clearRect(0,0,w,h);
  for(const [x,y,f] of dots){
    c.globalAlpha=.48+.42*sin(t*1.6+f);
    spark(c,x*w,y*h,f*.53,'#e9f3ff');
  }
  c.globalAlpha=1;
  for(let i=0;i<2;i++){
    const u=(t+i*3.7)%7.4;
    if(u>1.36)continue;
    const x=w*(i ? .59:.31)-u*unit*.24,y=h*(i ? .17:.26)+u*unit*.115;
    c.globalAlpha=sin(u/1.36*Math.PI)*.86;
    const g=c.createLinearGradient(x,y,x+unit*.24,y-unit*.115);
    g.addColorStop(0,'white');g.addColorStop(1,'#bcddff00');
    line(c,[x,y,x+unit*.24,y-unit*.115],g,1.7);spark(c,x,y,3.5,'white');
  }
  c.globalAlpha=1;
  if(mode==='home')hero(t);
  else if(mode==='play')drawing(t);
  else{
    const elapsed=max(0,time-shownAt),z=1-(1-min(1,elapsed/480))**3;
    drawMap(c,card,wide?w*.22:w/2,wide?h*.52:h*.302,min(w*.34,h*(wide ? .32:.156)),min(1,max(0,(elapsed-315)/850)),z);
  }
  requestAnimationFrame(animate);
}
$('#save').onclick=()=>{
  const img=document.createElement('canvas'),ctx=img.getContext('2d');
  img.width=1080;img.height=1620;
  landscape(ctx,1080,1620);
  ctx.fillStyle='#030a255e';ctx.fillRect(0,0,1080,1620);
  ctx.textAlign='center';ctx.font='36px serif';ctx.fillStyle=gold;
  ctx.fillText('✦    织 星 物 语    ✦',540,110);
  drawMap(ctx,card,540,488,288,1);
  ctx.fillStyle=gold;ctx.font='bold 80px serif';
  ctx.fillText(displayName(card),540,940,940);
  ctx.font='34px sans-serif';ctx.fillText('相似度  '+card.score+'%',540,1010);
  ctx.font='38px serif';ctx.fillStyle='#fff8e1';
  const text=atlas[card.id][3],length=Math.ceil(text.length/Math.ceil(text.length/21));
  let offset=0;
  for(let row=0;offset<text.length;row++){
    let end=offset+length;
    if(/[，。！？；、]/.test(text[end]))end++;
    ctx.fillText(text.slice(offset,end),540,1108+row*60);
    offset=end;
  }
  const a=document.createElement('a');
  a.download='织星物语-'+displayName(card)+'.png';a.href=img.toDataURL();a.click();
};
refreshBook();resize();requestAnimationFrame(animate);
window.addEventListener('resize',resize);
