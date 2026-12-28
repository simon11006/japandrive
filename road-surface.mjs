import {roadWidth} from './simulation.mjs';

// Solve on the same triangles as terrain and asphalt so markings and tyres
// never separate. For each triangle the transverse derivative is a linear
// constraint on its three vertex heights. Cross streets constrain both axes.
function levelDeck(profile,roads,cell){
  const vertices=new Map(),rows=new Map(),heights=[];
  const key=(x,y)=>x*1000000+y;
  function index(x,y){
    const k=key(x,y);
    if(!vertices.has(k)){
      vertices.set(k,heights.length);
      heights.push(profile({x:x*cell,y:y*cell}));
    }
    return vertices.get(k);
  }
  for(const {points,tags} of roads){
    const half=roadWidth(tags)/2+.4,lanes=Math.ceil(half/2);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if(len<.1)continue;
      const nx=dy/len,ny=-dx/len,steps=Math.ceil(len/2.5);
      for(let j=0;j<=steps;j++)for(let k=-lanes;k<=lanes;k++){
        const x=(a.x+dx*j/steps+nx*k*half/lanes)/cell,y=(a.y+dy*j/steps+ny*k*half/lanes)/cell;
        const u=Math.floor(x),v=Math.floor(y),upper=x-u>=y-v;
        const id=key(u,v)*2+Number(upper);
        let row=rows.get(id);
        if(!row){
          const ox=upper?u+1:u,oy=upper?v:v+1;
          row={a:index(ox,oy),b:index(upper?u:u+1,oy),c:index(ox,upper?v+1:v),x:0,y:0,flat:false};
          rows.set(id,row);
        }
        const sx=upper?-nx:nx,sy=upper?ny:-ny;
        if(Math.abs(row.x*sy-row.y*sx)>.13*Math.hypot(row.x,row.y))row.flat=true;
        const sign=row.x*sx+row.y*sy<0?-1:1;
        row.x+=sx*sign;row.y+=sy*sign;
      }
    }
  }
  const h=Float64Array.from(heights),constraints=[];
  for(const {a,b,c,x,y,flat} of rows.values()){
    const norm=Math.hypot(x+y,x,y)||1;
    constraints.push({a,b,c,x:x/norm,y:y/norm,flat});
  }
  for(let round=0;round<560;round++){
    for(const {a,b,c,x,y,flat} of constraints){
      let dx=h[b]-h[a],dy=h[c]-h[a];
      const square=dx*dx+dy*dy,limit=cell*.085;
      const reduce=flat?1:square>limit*limit?1-limit/Math.sqrt(square):0;
      if(reduce){
        const adjust=(dx+dy)*reduce/3;
        h[a]+=adjust;h[b]+=adjust-dx*reduce;h[c]+=adjust-dy*reduce;
        dx*=1-reduce;dy*=1-reduce;
      }
      const error=(dx*x+dy*y)*1.65;
      h[a]+=error*(x+y);h[b]-=error*x;h[c]-=error*y;
    }
  }
  // Feather the cut/fill into the surrounding blocks, outside road triangles.
  const delta=new Map();
  for(const [k,i] of vertices)delta.set(k,h[i]-heights[i]);
  let ring=delta;
  for(let j=1;j<=4;j++){
    const next=new Map();
    for(const [k,d] of ring)for(const n of [k-1,k+1,k-1000000,k+1000000]){
      if(delta.has(n))continue;
      const pair=next.get(n)||[0,0];pair[0]+=d;pair[1]++;next.set(n,pair);
    }
    ring=new Map();
    for(const [k,[sum,count]] of next){
      const d=sum/count;ring.set(k,d);delta.set(k,d*(1-j/5));
    }
  }
  return p=>profile(p)+(delta.get(key(Math.round(p.x/cell),Math.round(p.y/cell)))||0);
}

// Every render mesh and vehicle samples the same triangular ground surface.
// Grade practice roads with a cubic B-spline through the coarse height samples.
// Evaluate the deck and terrain on the same half-cell grid. Keep the continuous
// profile for wheel contact so the view does not snap at a triangle boundary.
export function practiceSurface(raw,roads=[]){
  const cache=new Map();
  function at(x,y){
    const key=x*1000000+y;
    if(!cache.has(key))cache.set(key,Number(raw({x:x*25,y:y*25}))||0);
    return cache.get(key);
  }
  function weights(t){
    return [(1-t)**3/6,(4-6*t*t+3*t**3)/6,(1+3*t+3*t*t-3*t**3)/6,t**3/6];
  }
  const even=weights(0),odd=weights(.5);
  const basis=t=>t===0?even:t===.5?odd:weights(t);
  function profile(p){
    const x=p.x/25,y=p.y/25,i=Math.floor(x),j=Math.floor(y);
    const wx=basis(x-i),wy=basis(y-j);
    let h=0;
    for(let b=0;b<4;b++)for(let a=0;a<4;a++)
      if(wx[a]&&wy[b])h+=wx[a]*wy[b]*at(i+a-1,j+b-1);
    return h;
  }
  const surface=groundSurface(roads.length?levelDeck(profile,roads,12.5):profile,12.5);
  return {...surface,profile:roads.length?surface.height:profile,clear(){cache.clear();surface.clear()}};
}
export function groundSurface(elevation, cell = 25) {
  const samples = new Map();
  const at = (x, y) => {
    const key = x + ":" + y;
    if (!samples.has(key)) samples.set(key, Number(elevation({ x: x * cell, y: y * cell })) || 0);
    return samples.get(key);
  };
  const height = (p) => {
    const x = Math.floor(p.x / cell),
      y = Math.floor(p.y / cell),
      u = p.x / cell - x,
      v = p.y / cell - y,
      a = at(x, y),
      b = at(x + 1, y),
      c = at(x + 1, y + 1),
      d = at(x, y + 1);
    return u >= v ? a * (1 - u) + b * (u - v) + c * v : a * (1 - v) + c * u + d * (v - u);
  };
  function clip(subject, triangle) {
    let poly = subject;
    const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    const orient = Math.sign(cross(triangle[0], triangle[1], triangle[2])) || 1;
    for (let i = 0; i < 3 && poly.length; i++) {
      const a = triangle[i],
        b = triangle[(i + 1) % 3],
        out = [];
      for (let j = 0; j < poly.length; j++) {
        const p = poly[j],
          q = poly[(j + 1) % poly.length],
          cp = cross(a, b, p) * orient,
          cq = cross(a, b, q) * orient,
          insideP = cp >= -1e-8,
          insideQ = cq >= -1e-8;
        if (insideP) out.push(p);
        if (insideP !== insideQ) {
          const t = cp / (cp - cq);
          out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
        }
      }
      poly = out;
    }
    return poly;
  }
  const clipRow = (poly, edge, above) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i],
        q = poly[(i + 1) % poly.length],
        a = above ? p.y >= edge : p.y <= edge,
        b = above ? q.y >= edge : q.y <= edge;
      if (a) out.push(p);
      if (a !== b) {
        const t = (edge - p.y) / (q.y - p.y);
        out.push({ x: p.x + (q.x - p.x) * t, y: edge });
      }
    }
    return out;
  };
  const drape = (polygon, lift = 0) => {
    const out = [],
      ys = polygon.map((p) => p.y / cell);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.floor(Math.max(...ys)); y++) {
      const band = clipRow(clipRow(polygon, y * cell, true), (y + 1) * cell, false);
      if (band.length < 3) continue;
      const xs = band.map((p) => p.x / cell);
      for (let x = Math.floor(Math.min(...xs)); x <= Math.floor(Math.max(...xs)); x++) {
        const a = { x: x * cell, y: y * cell },
          b = { x: (x + 1) * cell, y: y * cell },
          c = { x: (x + 1) * cell, y: (y + 1) * cell },
          d = { x: x * cell, y: (y + 1) * cell };
        for (const triangle of [
          [a, b, c],
          [a, c, d],
        ]) {
          const poly = clip(band, triangle);
          for (let i = 1; i < poly.length - 1; i++) {
            const area =
              (poly[i].x - poly[0].x) * (poly[i + 1].y - poly[0].y) -
              (poly[i].y - poly[0].y) * (poly[i + 1].x - poly[0].x);
            if (Math.abs(area) < 1e-8) continue;
            for (const p of [poly[0], poly[i + 1], poly[i]])
              out.push({ x: p.x, y: p.y, height: height(p) + lift });
          }
        }
      }
    }
    return out;
  };
  return { height, drape, cell, clear: () => samples.clear() };
}
export function ribbonSections(points, width, offset = 0) {
  const edges = points.slice(1).map((b, i) => {
    const a = points[i],
      d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.y - a.y) / d, y: -(b.x - a.x) / d };
  });
  const sides = points.map((p, i) => {
    const a = edges[Math.max(0, i - 1)],
      b = edges[Math.min(edges.length - 1, i)];
    if (!a || !b) return [p, p];
    let nx = a.x + b.x,
      ny = a.y + b.y,
      len = Math.hypot(nx, ny);
    if (len < 0.05) {
      nx = b.x;
      ny = b.y;
      len = 1;
    }
    nx /= len;
    ny /= len;
    const miter = Math.min(2, 1 / Math.max(0.5, nx * b.x + ny * b.y));
    return [-width / 2 + offset, width / 2 + offset].map((side) => ({
      x: p.x + nx * side * miter,
      y: p.y + ny * side * miter,
    }));
  });
  return points.slice(1).map((_, i) => [sides[i][0], sides[i][1], sides[i + 1][1], sides[i + 1][0]]);
}
export function surfacePose(height, position, heading, length = 3, width = 1.6) {
  const f = { x: Math.sin(heading), y: -Math.cos(heading) },
    r = { x: Math.cos(heading), y: Math.sin(heading) };
  const sample = (along, side) =>
    height({ x: position.x + f.x * along + r.x * side, y: position.y + f.y * along + r.y * side });
  const fl = sample(length / 2, -width / 2),
    fr = sample(length / 2, width / 2),
    bl = sample(-length / 2, -width / 2),
    br = sample(-length / 2, width / 2);
  return {
    height: (fl + fr + bl + br) / 4,
    pitch: Math.atan2((fl + fr - bl - br) / 2, length),
    roll: Math.atan2((fr + br - fl - bl) / 2, width),
  };
}
