const TAU=Math.PI*2;
const {cos,sin,sqrt,abs,max,min,round,floor,hypot}=Math;
function generator(n){return ()=>(n=n*16807%2147483647)/2147483647}
function circle(c,x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  circle(c,x,y,r,g);
}
function spark(c,x,y,s,fill){
  c.beginPath();
  for(let i=0;i<8;i++){
    const r=i%2?s*.23:s;
    c.lineTo(x+cos(TAU*i/8)*r*.83,y+sin(TAU*i/8)*r);
  }
  c.fillStyle=fill;c.fill();
}
function line(c,pts,color,width=1){
  c.beginPath();
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function landscape(c,w,h){
  const rand=generator(367),unit=min(w,h),level=h*.85;
  const grad=c.createLinearGradient(0,0,0,h);
  for(const [y,col] of [[0,'#050d29'],[.33,'#10245a'],[.60,'#214591'],[.734,'#8068ba'],[.814,'#ffc2a4'],[.848,'#fdc794'],[.852,'#a799cd'],[.94,'#203c7d'],[1,'#081633']])grad.addColorStop(y,col);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  // Multi-scale clouds of stardust across the sky.
  const cloud=document.createElement('canvas'),n=cloud.getContext('2d');
  const step=max(1.5,h/540),W=cloud.width=Math.ceil(w/step),H=cloud.height=Math.ceil(h*.84/step);
  const data=n.createImageData(W,H),grid=Float32Array.from({length:65536},rand);
  function noise(x,y){
    let a=floor(x),b=floor(y);
    const i=a+256*b;
    a=x-a;b=y-b;a=a*a*(3-2*a);b=b*b*(3-2*b);
    return (grid[i&65535]*(1-a)+grid[(i+1)&65535]*a)*(1-b)+(grid[(i+256)&65535]*(1-a)+grid[(i+257)&65535]*a)*b;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/H,v=y/H,q=noise(u*5,v*6);
    const k=(v-.46+(x/W-.5)*.66)+.14*(q-.5);
    let density=0;
    for(let f=1;f<=128;f*=2)density+=(noise((u+q*.04)*6*f,v*5*f)-.5)/f**.48;
    let light=Math.exp(-k*k*39)*(.38+density)*(.45+q)+.085*density;
    const i=(y*W+x)*4;
    data.data[i]=84+120*q;data.data[i+1]=117;data.data[i+2]=255;
    data.data[i+3]=light*109*min(1,(1-v)*6);
  }
  n.putImageData(data,0,0);
  c.globalCompositeOperation='screen';c.drawImage(cloud,0,0,w,h*.84);
  c.globalCompositeOperation='source-over';
  for(let i=0;i<min(w*h/116,17000);i++){
    const x=rand()*w,y=rand()*h*.802;
    const dense=abs(y/h-.38+(x/w-.5)*.55)<.11;
    if(!dense&&rand()>.32)continue;
    c.globalAlpha=.14+rand()*.64;
    const s=.12+rand()**4*.87;
    circle(c,x,y,s,rand()>.82?'#ffe0a9':'#c9e8ff');
    if(rand()<.028)spark(c,x,y,1.3+rand()*1.9,'#eefcff');
  }
  c.globalAlpha=1;
  // The crescent, the reflected sky and distant shoreline.
  const mx=w*.814,my=h*.193,mr=unit*.038;
  glow(c,mx,my,mr*3.9,'#ffdda34f');
  c.save();c.translate(mx,my);c.rotate(-.59);
  c.beginPath();c.arc(0,0,mr,-1.07,1.07,true);
  c.arc(mr*.96,0,mr,Math.PI-1.07,Math.PI+1.07);
  c.fillStyle='#ffedb3';c.shadowColor='#ffdb77';c.shadowBlur=14;c.fill();c.restore();
  for(let i=0;i<230;i++){
    const y=h*(.74+.092*rand()),x=rand()*w;
    c.fillStyle=rand()>.5?'#ffc19f20':'#e99bf82e';c.fillRect(x,y,rand()*w*.17,rand()*1.6);
  }
  for(let j=0;j<4;j++){
    const base=level-j*1.3, pts=[];
    const color=['#7467a5','#4b508b','#29376a','#142756'][j];
    for(let x=0;x<=w+4;x+=3){
      const side=(abs(x/w-.5)*1.87)**1.5;
      const y=base-h*(.066*side+(.036+.061*side)*noise(x/h*11,j*29+1)+.019*noise(x/h*36,7+j)-j*.021+rand()*.004);
      pts.push(x,min(level,y));
    }
    c.beginPath();c.moveTo(0,level);
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.lineTo(w,level);c.fillStyle=color;c.fill();
  }
  for(let i=0;i<w*1.6;i++){
    const x=rand()*w,d=rand(),y=level+h*.154*d;
    c.fillStyle=abs(x/w-.48)<rand()*.12?'#ffcd978c':'#b7bbff4f';
    c.fillRect(x,y,rand()*unit*.062,rand()*.94+.35);
  }
  function pine(x,y,s,color){
    c.fillStyle=color;
    c.fillRect(x-s*.017,y-s*.76,s*.034,s*.8);
    for(let i=0;i<7;i++){
      const l=(.041+i*.019)*s,z=y-s+i*.108*s;
      c.beginPath();c.moveTo(x,z);c.lineTo(x-l,z+s*.233);
      c.lineTo(x,z+s*.20);c.lineTo(x+l,z+s*.235);c.fill();
    }
  }
  for(let i=0;i<78;i++){
    const x=w*(.14+rand()*.24),y=level-rand()*h*.009;
    circle(c,x,y,rand()*1.15,'#ffdf99');glow(c,x,y,5,'#ffad4945');
  }
  for(const side of [0,1]){
    c.save();if(side){c.translate(w,0);c.scale(-1,1)}
    for(let j=0;j<3;j++){
      const col=['#132553','#0b193d','#060f2a'][j],reach=w*[.33,.27,.42][j],base=h*[.879,.923,1.011][j];
      const shore=x=>base-h*(1-x/reach)**2*(.05+.032*j);
      c.beginPath();c.moveTo(0,base);
      for(let x=0;x<reach;x+=2)c.lineTo(x,shore(x));
      c.lineTo(reach,base);c.fillStyle=col;c.fill();
      for(let x=0;x<reach;x+=2+rand()*5)pine(x,shore(x)+2,(1-x/reach)*h*(.026+rand()*.089)*(1+.44*j),col);
    }
    c.restore();
  }
  // Little hilltop observatory with brass telescope.
  c.save();c.translate(w*.197,h*.916);
  const f=min(unit/510,h/700);c.scale(f,f);
  c.fillStyle='#081330';c.beginPath();c.ellipse(-12,12,94,22,0,0,TAU);c.fill();
  c.beginPath();c.moveTo(-122,4);c.lineTo(79,12);c.bezierCurveTo(51,38,-8,25,-32,70);c.lineTo(-133,103);c.fill();
  c.fillRect(-26,-34,52,39);circle(c,0,-34,25,'#101f46');
  c.beginPath();c.arc(0,-34,25,Math.PI,TAU);c.strokeStyle='#8a80b0';c.lineWidth=1.4;c.stroke();
  line(c,[-29,-33,29,-33],'#050e26',5);
  for(let i=-1;i<=1;i++){c.fillStyle='#ffdb8b';c.fillRect(i*15-2,-23,4,10);glow(c,i*15,-17,13,'#ffc77580')}
  line(c,[6,-43,38,-69],'#070f2a',10);line(c,[32,-72,41,-62],'#101c3c',5);
  line(c,[34,-74,43,-64],'#f7c477',1.5);
  c.restore();
  const fade=c.createLinearGradient(0,h*.88,0,h);
  fade.addColorStop(0,'#03091f00');fade.addColorStop(1,'#020817d9');
  c.fillStyle=fade;c.fillRect(0,h*.88,w,h*.12);
}
