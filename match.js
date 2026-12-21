// Compare point clouds along the drawn segments and the engraved silhouettes.
// Sampling by arc length makes the order and speed of drawing unimportant.
function normalize(points){
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const x=(max(...xs)+min(...xs))/2,y=(max(...ys)+min(...ys))/2;
  const size=max(max(...xs)-min(...xs),max(...ys)-min(...ys),.001);
  return {x,y,size,points:points.map(p=>({x:(p.x-x)/size,y:(p.y-y)/size}))};
}
function sample(d){
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');
  el.setAttribute('d',d);
  const len=el.getTotalLength();
  return Array.from({length:48},(_,i)=>el.getPointAtLength(len*i/47));
}
const templates=atlas.map(([,outline])=>sample(outline));
function nearest(a,b){
  let total=0;
  for(const p of a){
    let distance=Infinity;
    for(const q of b){
      const dx=p.x-q.x,dy=p.y-q.y;
      distance=min(distance,dx*dx+dy*dy);
    }
    total+=sqrt(distance);
  }
  return total/a.length;
}
function tracePath(pts){
  return pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
}
function pathLength(points){
  let length=0;
  for(let i=1;i<points.length;i++)length+=hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);
  return length;
}
function identify(trace){
  const drawing=normalize(sample(tracePath(trace))).points;
  const span=(pts,key)=>max(...pts.map(p=>p[key]))-min(...pts.map(p=>p[key]));
  const width=span(drawing,'x'),height=span(drawing,'y');
  const length=pathLength(drawing),best={error:Infinity};
  templates.forEach((pts,id)=>{
    for(const flip of [1,-1])for(const angle of [0,.26,-.26,.53,-.53,Math.PI/2,-Math.PI/2]){
      const u=cos(angle),v=sin(angle);
      const model=normalize(pts.map(p=>({x:p.x*u*flip-p.y*v,y:p.x*v*flip+p.y*u})));
      // Allow for a modest stretch when the available stars don't form an exact outline.
      const fit=(target,key)=>max(.76,min(1.33,target/span(model.points,key)));
      const sx=fit(width,'x'),sy=fit(height,'y');
      const fitPoints=model.points.map(p=>({x:p.x*sx,y:p.y*sy}));
      const difference=abs(Math.log(length/pathLength(fitPoints)));
      const error=(nearest(fitPoints,drawing)+nearest(drawing,fitPoints))/2
        +abs(angle)*.011+(flip<0 ? .003 : 0)+.046*(abs(1-sx)+abs(1-sy))+.11*difference;
      if(error<best.error)Object.assign(best,{id,error,flip,angle,sx,sy,x:model.x,y:model.y,size:model.size});
    }
  });
  best.score=max(1,round(100-best.error*426));
  return best;
}
