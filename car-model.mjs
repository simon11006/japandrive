import * as T from "./vendor/three.module.js";
import { VEHICLES, gridPaint } from "./vehicles.mjs";

// KL concept bodies. Legacy IDs keep saved vehicle settings compatible.
const PROFILES = {
  prius: {
    tyre:.34855, tyreWidth:.195, rim:.2413, paint:"#5ab9ae",
    body:[[-2.30,.809,.77],[-2.15,.852,.805],[-1.73,.884,.856],[-1.30,.89,.89],[-.98,.876,.928],[0,.871,.985],[.95,.89,1.041],[1.52,.89,1.056],[2.16,.856,1.046],[2.3,.79,1.02]],
    roof:[[-.47,1.372,.68],[.03,1.43,.685],[.6,1.428,.676],[1.06,1.383,.65],[1.23,1.33,.625]],
    windshield:{bottom:[-1.26,.923,.804],top:[-.47,1.372,.68]},
    rearWindow:{bottom:[1.86,1.107,.729],top:[1.23,1.33,.625]},
    windows:[
     [[-1.14,.954],[-.425,1.313],[.054,1.36],[.268,1.368],[.24,1.024]],
     [[.32,1.032],[.348,1.368],[.93,1.35],[1.16,1.29],[1.21,1.14],[1.13,1.087]],
     [[1.31,1.114],[1.29,1.241],[1.56,1.137]]
    ],
  },
  alphard: {
    tyre: 0.3636,
    tyreWidth: 0.225,
    rim: 0.2286,
    paint: "#8e7fad",
    body: [
      [-2.4975, 0.802, .914],
      [-2.4, 0.879, .976],
      [-2.05, 0.917, 1.115],
      [-1.5, 0.925, 1.16],
      [0, 0.925, 1.19],
      [1.4, 0.925, 1.235],
      [2.28, 0.91, 1.25],
      [2.4975, 0.81, 1.21],
    ],
    roof: [
      [-1.17, 1.832, 0.755],
      [-0.65, 1.925, 0.8],
      [0, 1.935, 0.8],
      [1.45, 1.935, 0.8],
      [2.16, 1.88, 0.785],
    ],
    windshield: { bottom: [-1.69, 1.19, 0.855], top: [-1.17, 1.832, 0.755] },
    rearWindow: { bottom: [2.43, 1.34, 0.82], top: [2.16, 1.86, 0.77] },
    windows: [
      [
        [-1.62, 1.19],
        [-1.09, 1.753],[-.77,1.843],
        [0.02, 1.855],
        [0.03, 1.23],
      ],
      [
        [0.12, 1.235],
        [0.12, 1.855],
        [1.22, 1.855],
        [1.46, 1.32],
      ],
      [
        [1.54, 1.32],
        [1.36, 1.78],
        [2.01, 1.78],
        [2.24, 1.51],[1.99,1.39],
      ],
    ],
  },
  i30: {
    tyre: .3186, tyreWidth: .225, rim: .2286, paint: "#ee663d",
    body: [[-2.17,.796,.814],[-2.05,.838,.804],[-1.65,.885,.879],[-1.1,.8975,.97],[0,.88,1.02],[.9,.8975,1.07],[1.8,.865,1.09],[2.17,.77,1.035]],
    roof: [[-.43,1.395,.665],[-.05,1.453,.69],[.75,1.434,.68],[1.36,1.372,.642]],
    windshield: {bottom:[-1.05,.98,.81],top:[-.43,1.395,.665]},
    rearWindow: {bottom:[2.06,1.12,.73],top:[1.36,1.372,.642]},
    windows: [ [[-.936,1.015],[-.371,1.342],[.23,1.395],[.24,1.037]], [[.31,1.045],[.31,1.395],[1.13,1.36],[1.28,1.12],[1.19,1.08]], [[1.35,1.09],[1.22,1.34],[1.39,1.278],[1.63,1.168],[1.49,1.135]] ],
  },
  trail: {
    tyre:.35565,tyreWidth:.215,rim:.2159,paint:"#e5ae45",
    body:[[-2.27,.822,.96],[-2.12,.882,1.03],[-1.64,.92,1.096],[-.68,.914,1.102],[.3,.91,1.056],[.75,.91,.95],[1.42,.92,.923],[2.27,.899,.918]],
    roof:[[-1.06,1.784,.75],[-.82,1.861,.78],[-.39,1.875,.78],[.107,1.819,.761]],
    windshield:{bottom:[-1.69,1.16,.83],top:[-1.06,1.784,.75]},
    rearWindow:{bottom:[.228,1.134,.801],top:[.107,1.819,.761]},
    windows:[[[-1.54,1.154],[-1.04,1.696],[-.98,1.68],[-1.10,1.155]],[[-1.036,1.158],[-.91,1.75],[-.30,1.765],[-.279,1.165]],[[-.196,1.164],[-.214,1.731],[.002,1.68],[.07,1.175]]],
  },

};
const V = (p) => new T.Vector3(...p),
  lerp = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp;
function sample(rows, z, k) {
  if (z <= rows[0][0]) return rows[0][k];
  if (z >= rows.at(-1)[0]) return rows.at(-1)[k];
  const i = rows.findIndex((r, j) => j && z <= r[0]),
    a = rows[i - 1],
    b = rows[i],
    t = (z - a[0]) / (b[0] - a[0]);
  const before = rows[Math.max(0, i - 2)],
    after = rows[Math.min(rows.length - 1, i + 1)],
    span = b[0] - a[0];
  const m0 = ((b[k] - before[k]) / (b[0] - before[0])) * span,
    m1 = ((after[k] - a[k]) / (after[0] - a[0])) * span;
  return (
    (2 * t ** 3 - 3 * t * t + 1) * a[k] +
    (t ** 3 - 2 * t * t + t) * m0 +
    (-2 * t ** 3 + 3 * t * t) * b[k] +
    (t ** 3 - t * t) * m1
  );
}
function mesh(parent, name, g, m) {
  const o = new T.Mesh(g, m);
  o.name = name;
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function roundBox(w, h, d, r = 0.015, segments = 3) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new T.BoxGeometry(w, h, d, segments, segments, segments),
    p = g.attributes.position,
    n = g.attributes.normal;
  const core = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
    neg = core.clone().negate(),
    q = new T.Vector3(),
    a = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    q.copy(a).clamp(neg, core);
    a.sub(q).normalize();
    n.setXYZ(i, a.x, a.y, a.z);
    a.multiplyScalar(r).add(q);
    p.setXYZ(i, a.x, a.y, a.z);
  }
  return g;
}
function box(parent, name, size, pos, mat, r = 0.015) {
  const o = mesh(parent, name, roundBox(...size, r), mat);
  o.position.set(...pos);
  return o;
}
function tube(parent, name, points, r, mat, closed = false) {
  const curve = new T.CurvePath(),
    list = closed ? [...points, points[0]] : points;
  for (let i = 1; i < list.length; i++)
    curve.add(new T.LineCurve3(V(list[i - 1]), V(list[i])));
  const o = mesh(
    parent,
    name,
    new T.TubeGeometry(
      curve,
      Math.max(16, points.length, Math.ceil(curve.getLength() / 0.035)),
      r,
      r<.015?4:6,
      closed,
    ),
    mat,
  );
  // Sub-centimetre trim must not cast offset, jagged shadows over the paint.
  o.castShadow = r > 0.025;
  o.receiveShadow = false;
  return o;
}
function surface(parent, name, nu, nv, fn, mat, outward) {
  const ps = [],
    uv = [],
    idx = [];
  for (let v = 0; v <= nv; v++)
    for (let u = 0; u <= nu; u++) {
      ps.push(...fn(u / nu, v / nv));
      uv.push(u / nu, v / nv);
    }
  const point = (i) => new T.Vector3().fromArray(ps, i * 3);
  for (let v = 0; v < nv; v++)
    for (let u = 0; u < nu; u++) {
      const a = v * (nu + 1) + u,
        b = a + 1,
        c = a + nu + 1,
        d = c + 1,
        n = point(b)
          .sub(point(a))
          .cross(point(c).sub(point(a)));
      if (n.dot(V(outward)) > 0) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(ps, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(parent, name, g, mat);
}
function panel(parent, name, points, mat, normal, holes = []) {
  const side = Math.abs(normal[0]) > 0.5,
    project = (p) => new T.Vector2(side ? p[2] : p[0], p[1]),
    all = [...points, ...holes.flat()],
    idx = [];
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(
    points.map(project),
    holes.map((h) => h.map(project)),
  )) {
    const n = V(all[b])
      .sub(V(all[a]))
      .cross(V(all[c]).sub(V(all[a])));
    idx.push(...(n.dot(V(normal)) > 0 ? [a, b, c] : [a, c, b]));
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(all.flat(), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(parent, name, g, mat);
}
function ellipse(parent, name, x, y, z, rx, ry, r, mat) {
  return tube(
    parent,
    name,
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z];
    }),
    r,
    mat,
    true,
  );
}
function emblem(parent,x,y,z,m,rear=false){
  for(const dx of [-.024,.018])
    tube(parent,'kl-chevron',[[x+dx+.018,y+.032,z],[x+dx-.017,y,z],[x+dx+.018,y-.032,z]],.007,m.chrome);
}
function plateTexture(id) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#e8eae6";
  x.fillRect(0, 0, 512, 256);
  x.fillStyle = "#444e50";
  x.textAlign = "center";
  x.font = "600 48px Arial";
  x.fillText(VEHICLES.find(v=>v.id===id).english, 256, 155);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function makeMaterials(id, paint) {
  return {
    paint: new T.MeshPhysicalMaterial({
      name: "multi-coat automotive paint",
      color: paint,
      metalness: id === "alphard" ? 0.52 : 0.28,
      roughness: 0.31,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.1,
    }),
    glass: new T.MeshPhysicalMaterial({
      name: "laminated front glass",
      color: "#293842",
      metalness: 0.12,
      roughness: 0.11,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
      envMapIntensity: 0.8,
      side: T.DoubleSide,
    }),
    sideGlass: new T.MeshPhysicalMaterial({
      name: "tinted side glass", transparent:true, depthWrite:false, opacity:.72,
      color: "#16282e",
      metalness: 0.08,
      roughness: 0.32,
      clearcoat: 0.25,
      clearcoatRoughness: 0.29,
      envMapIntensity: 0.45,
      side: T.DoubleSide,
    }),
    privacy: new T.MeshPhysicalMaterial({
      name: "rear privacy glass", transparent:true, depthWrite:false, opacity:.87,
      color: "#0c151d",
      metalness: 0.08,
      roughness: 0.42,
      clearcoat: 0.12,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.32,
      side: T.DoubleSide,
    }),
    black: new T.MeshStandardMaterial({ color: "#12161b", roughness: 0.8 }),
    piano: new T.MeshPhysicalMaterial({
      color: "#11151c",
      roughness: 0.19,
      clearcoat: 1,
      metalness: 0.25,
    }),
    chrome: new T.MeshStandardMaterial({
      color: "#dce2e6",
      roughness: 0.19,
      metalness: 1,
      envMapIntensity: 1.3,
    }),
    darkChrome: new T.MeshStandardMaterial({
      color: "#aab1b8",
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.5,
    }),
    rubber: new T.MeshStandardMaterial({ color: "#15171a", roughness: 0.91 }),
    seam: new T.MeshStandardMaterial({ color: "#24272a", roughness: 0.66 }),
    seat: new T.MeshStandardMaterial({
      color: id === "alphard" ? "#9c8972" : "#485058",
      roughness: 0.91,
    }),
    badge: new T.MeshPhysicalMaterial({
      color: "#17354b",
      roughness: 0.2,
      clearcoat: 1,
      metalness: 0.4,
    }),
    lens: new T.MeshPhysicalMaterial({
      color: "#bdd8e3",
      metalness: 0.32,
      roughness: 0.12,
      clearcoat: 1,
    }),
    led: new T.MeshStandardMaterial({
      color: "#e7f3ff",
      emissive: "#dbedff",
      emissiveIntensity: 1.7,
      roughness: 0.2,
    }),
    red: new T.MeshPhysicalMaterial({
      color: "#95151d",
      emissive: "#9d0914",
      emissiveIntensity: 0.55,
      roughness: 0.2,
      clearcoat: 1,
    }),
    brake: new T.MeshStandardMaterial({
      color: "#434b50",
      metalness: 0.83,
      roughness: 0.38,
    }),
  };
}
function makeWheel(p, m, id, faceSide) {
  const g = new T.Group(),
    R = p.tyre,
    W = p.tyreWidth;
  const profile = [
    [p.rim * 0.94, -W * 0.5],
    [R * 0.86, -W * 0.53],
    [R * 0.97, -W * 0.41],
    [R, -W * 0.3],
    [R, W * 0.3],
    [R * 0.97, W * 0.41],
    [R * 0.86, W * 0.53],
    [p.rim * 0.94, W * 0.5],
  ];
  const tyre = mesh(
    g,
    "rounded-tyre",
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      64,
    ),
    m.rubber,
  );
  tyre.rotation.z = Math.PI / 2;
  for (const x of [-0.033, 0.033]) {
    if (Math.abs(x) > W * 0.4) continue;
    const o = mesh(
      g,
      "tread-groove",
      new T.TorusGeometry(R - 0.001, 0.002, 3, 48),
      m.black,
    );
    o.rotation.y = Math.PI / 2;
    o.position.x = x;
  }
  for (const s of [faceSide]) {
    const face = s * (W / 2 + 0.001);
    for (const [name, r, t, mat] of [
      ["rim-barrel", p.rim, 0.025, m.black],
      ["ventilated-disc", p.rim * 0.82, 0.012, m.brake],
    ]) {
      const o = mesh(g, name, new T.CylinderGeometry(r, r, t, 32), mat);
      o.rotation.z = Math.PI / 2;
      o.position.x = face - s * (name === "rim-barrel" ? 0.027 : 0.022);
    }
    const ring = mesh(
      g,
      "machined-rim-lip",
      new T.TorusGeometry(p.rim * 0.96, 0.009, 6, 48),
      m.alloy||m.chrome,
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.x = face + s * 0.009;
    // Lay out each branch by its two endpoints on the rim. A swept spoke
    // must reach the barrel even when the hub and tip angles differ.
    const segments=[];
    const repeat=(n,draw)=>{
      for(let k=0;k<n;k++){
        const a=k*2*Math.PI/n;
        draw((from,to,start,end,width)=>{
          const y0=from*Math.cos(a+start),z0=from*Math.sin(a+start);
          const y1=to*Math.cos(a+end),z1=to*Math.sin(a+end);
          segments.push([y0,z0,y1,z1,width]);
        });
      }
    };
    switch(id){
      case 'prius':
        repeat(5,arm=>{
          arm(.15,.548,0,.076,.186);
          for(const d of [-1,1])arm(.504,.963,.076,.134+d*.214,.095);
        });
        break;
      case 'alphard':
        repeat(9,arm=>{
          for(const d of [-1,1])arm(.226,.957,d*.059,d*.147,.072);
        });
        break;
      case 'i30':
        repeat(6,arm=>{
          arm(.18,.96,-.19,.128,.148);
          arm(.487,.957,-.013,-.155,.057);
        });
        break;
      case 'trail':
        repeat(6,arm=>arm(.178,.924,0,0,.24));
        break;
    }
    const spokes=new T.InstancedMesh(roundBox(.016,p.rim,p.rim*.1,.004,2),m.alloy,segments.length);
    const dummy=new T.Object3D();
    spokes.name="forged-spokes-"+id;
    spokes.castShadow=true;
    segments.forEach(([a,b,c,d,width],i)=>{
      dummy.position.set(face+s*.012,(a+c)*p.rim*.5,(b+d)*p.rim*.5);
      dummy.rotation.x=Math.atan2(d-b,c-a);
      dummy.scale.set(1,Math.hypot(c-a,d-b),width*10);
      dummy.updateMatrix();
      spokes.setMatrixAt(i,dummy.matrix);
    });
    g.add(spokes);
    if(id==='trail'){
      const lock=mesh(g,'reinforced-rim',new T.TorusGeometry(p.rim*.861,.015,8,48),m.alloy);
      lock.rotation.y=Math.PI/2;
      lock.position.x=face+s*.015;
    }
    const hub = mesh(
      g,
      "wheel-centre",
      new T.CylinderGeometry(p.rim * 0.25, p.rim * 0.25, 0.027, 24),
      m.darkChrome,
    );
    hub.rotation.z = Math.PI / 2;
    hub.position.x = face + s * 0.021;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const bolt = mesh(
        g,
        "wheel-bolt",
        new T.SphereGeometry(0.009, 6, 4),
        m.chrome,
      );
      bolt.position.set(
        face + s * 0.04,
        Math.cos(a) * p.rim * 0.17,
        Math.sin(a) * p.rim * 0.17,
      );
    }
  }
  return g;
}
// Tessellated surface patches keep glass, bezels and fascia on the body curve.
// Analytic surface normals avoid the faceted reflections of a triangulated pane.
function mappedPanel(
  parent,
  name,
  outline,
  material,
  map,
  outward,
  holes = [],
  depth = 2,
) {
  const all = [...outline, ...holes.flat()],
    positions = [],
    normals = [];
  const triangles = T.ShapeUtils.triangulateShape(
    outline.map((p) => new T.Vector2(...p)),
    holes.map((h) => h.map((p) => new T.Vector2(...p))),
  );
  const emit = (p) => {
    const a = V(map(...p)),
      du = V(map(p[0] + 0.0001, p[1])).sub(a),
      dv = V(map(p[0], p[1] + 0.0001)).sub(a),
      n = du.cross(dv).normalize();
    if (n.dot(V(outward)) < 0) n.negate();
    positions.push(...a.toArray());
    normals.push(...n.toArray());
  };
  const split = (a, b, c, d) => {
    if (d) {
      const mid = (p, q) => p.map((v, i) => (v + q[i]) / 2),
        ab = mid(a, b),
        bc = mid(b, c),
        ca = mid(c, a);
      split(a, ab, ca, d - 1);
      split(ab, b, bc, d - 1);
      split(ca, bc, c, d - 1);
      split(ab, bc, ca, d - 1);
      return;
    }
    const n = V(map(...b))
      .sub(V(map(...a)))
      .cross(V(map(...c)).sub(V(map(...a))));
    for (const p of n.dot(V(outward)) >= 0 ? [a, b, c] : [a, c, b]) emit(p);
  };
  for (const [a, b, c] of triangles) split(all[a], all[b], all[c], depth);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  return mesh(parent, name, g, material);
}
function roundedOutline(points, radius = 0.035) {
  const result = [];
  points.forEach((b, i) => {
    const a = points[(i + points.length - 1) % points.length],
      c = points[(i + 1) % points.length],
      distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const inT = Math.min(0.22, radius / distance(a, b)),
      outT = Math.min(0.22, radius / distance(c, b));
    const start = b.map((v, k) => lerp(v, a[k], inT)),
      end = b.map((v, k) => lerp(v, c[k], outT));
    for (let j = 0; j <= 4; j++) {
      const t = j / 4;
      result.push(
        b.map(
          (v, k) =>
            (1 - t) ** 2 * start[k] + 2 * t * (1 - t) * v + t * t * end[k],
        ),
      );
    }
  });
  return result;
}
function addCabin(group, p, m, id, sideX) {
  // Glass, seals and painted pillars share the exact same boundary curve.
  // Previously the glass corners sat 34 mm above the curved roof edge.
  const glassPoint = (data, t, v) => {
    const a=data.bottom,b=data.top,baseY=sample(p.body,a[0],2),
      baseWidth=sideX(a[0],baseY),
      bottomY=baseY+.065*(1-(t*baseWidth/sideX(a[0],baseY))**2),
      topY=sample(p.roof,b[0],1)-.034*t*t;
    return [t*lerp(baseWidth,sample(p.roof,b[0],2),v),lerp(bottomY,topY,v),
      lerp(a[0],b[0],v)+(a[0]<0?-.018:.015)*(1-t*t)*Math.sin(v*Math.PI)];
  };
  const roof = surface(
    group,
    "painted-roof",
    48,
    40,
    (u, v) => {
      const z = lerp(p.roof[0][0], p.roof.at(-1)[0], u),
        t = v * 2 - 1;
      return [
        t * sample(p.roof, z, 2),
        sample(p.roof, z, 1) - 0.034 * t * t,
        z,
      ];
    },
    m.piano,
    [0, 1, 0],
  );
  surface(group,'headliner',12,6,(u,v)=>{
    const z=lerp(p.roof[0][0],p.roof.at(-1)[0],u),t=2*v-1;
    return [t*sample(p.roof,z,2),sample(p.roof,z,1)-.034*t*t-.009,z];
  },m.black,[0,-1,0]);
  roof.userData.exteriorShell = true;
  for (const [name, data, mat, normal] of [
    ["windshield", p.windshield, m.glass, [0, 0.5, -1]],
    ["rear-window", p.rearWindow, m.privacy, [0, 0.4, 1]],
  ]) {
    const pane = surface(
      group,
      name,
      40,
      24,
      (u, v) => glassPoint(data,u*2-1,v),
      mat,
      normal,
    );
    pane.castShadow = false;
    pane.receiveShadow = false;
    const a = data.bottom,
      b = data.top;
    tube(
      group,
      name + "-lower-seal",
      Array.from({length:41},(_,i)=>glassPoint(data,i/20-1,0)),
      0.007,
      m.black,
    );
    tube(
      group,
      name + "-upper-seal",
      Array.from({length:41},(_,i)=>glassPoint(data,i/20-1,1)),
      0.006,
      m.black,
    );
  }
  for (const side of [-1, 1]) {
    const point = ([z, y], offset = 0) => [side * (sideX(z, y) + offset), y, z];
    for (const [name, data] of [
      ["front-pillar-shoulder", p.windshield],
      ["rear-pillar-shoulder", p.rearWindow],
    ]) {
      surface(
        group,
        name,
        24,
        3,
        (u, v) => {
          const [x,y,z] = glassPoint(data,side,u);
          const edgeY=y+.009*u;
          return [
            lerp(x,side*sideX(z,edgeY),v),
            lerp(y,edgeY,v),
            z,
          ];
        },
        m.paint,
        [0, 1, name.startsWith("front") ? -1 : 1],
      );
    }
    surface(
      group,
      "roof-shoulder",
      24,
      3,
      (u, v) => {
        const z = lerp(p.roof[0][0], p.roof.at(-1)[0], u),
          y = sample(p.roof, z, 1);
        return [
          side * lerp(sample(p.roof, z, 2), sideX(z, y - 0.025), v),
          lerp(y - 0.034, y - 0.025, v),
          z,
        ];
      },
      m.paint,
      [0, 1, 0],
    );
    const perimeter = [
      [p.windshield.bottom[0],glassPoint(p.windshield,1,0)[1]],
      ...Array.from({length:49},(_,i)=>{const z=lerp(p.roof[0][0],p.roof.at(-1)[0],i/48);return[z,sample(p.roof,z,1)-.025];}),
      [p.rearWindow.bottom[0],glassPoint(p.rearWindow,1,0)[1]],
      ...p.body
        .filter(
          ([z]) => z > p.windshield.bottom[0] && z < p.rearWindow.bottom[0],
        )
        .reverse()
        .map(([z, , y]) => [z, y - 0.008]),
    ];
    const windows = p.windows.map((poly) =>
      roundedOutline(poly, id === "alphard" ? 0.045 : 0.028),
    );
    mappedPanel(
      group,
      "painted-cabin-side",
      perimeter,
      m.paint,
      (z, y) => point([z, y]),
      [side, 0, 0],
      windows,
      2,
    );
    mappedPanel(group,'interior-painted-cabin-side',perimeter,m.black,
      (z,y)=>point([z,y],-.006),[-side,0,0],windows,1);
    windows.forEach((poly, i) => {
      const pane = mappedPanel(
        group,
        `side-window-${side}-${i}`,
        poly,
        i === 0 || (id==="trail" && i===1) ? m.sideGlass : m.privacy,
        (z, y) => point([z, y], 0.001),
        [side, 0, 0],
      );
      pane.castShadow = false;
      pane.receiveShadow = false;
      // Automotive side panes have one broad reflection. Small roof-profile
      // knots must not make the glazing look like wrinkled sheet metal.
      const normals=pane.geometry.getAttribute('normal'),average=new T.Vector3();
      for(let n=0;n<normals.count;n++)average.add(new T.Vector3().fromBufferAttribute(normals,n));
      average.normalize();for(let n=0;n<normals.count;n++)normals.setXYZ(n,average.x,average.y,average.z);
      tube(
        group,
        "window-rubber",
        poly.map((v) => point(v, 0.002)),
        0.004,
        m.piano,
        true,
      );
    });
    // The pillars are part of the painted curved shell. Thin seals follow the
    // glass edge; cylindrical painted bars made the roof look like a roll cage.
    const a = p.windshield;
    tube(
      group,
      "windscreen-edge-seal",
      Array.from({ length: 18 }, (_, i) => {
        const t = i / 17;
        return glassPoint(a,side,t);
      }),
      0.005,
      m.black,
    );
    const front = p.windows[0],
      rear = p.windows[1];
    mappedPanel(
      group,
      "B-pillar",
      [front.at(-1), front.at(-2), rear[1], rear[0]],
      m.piano,
      (z, y) => point([z, y], 0.005),
      [side, 0, 0],
    );
    mappedPanel(
      group,
      "C-pillar",
      [...rear.slice(id==="prius"?3:2).reverse(), p.windows[2][1], p.windows[2][0]],
      m.piano,
      (z, y) => point([z, y], 0.005),
      [side, 0, 0],
    );
    const lower = p.windows
      .flatMap((a) => [a[0], a.at(-1)])
      .sort((a, b) => a[0] - b[0]);
    tube(
      group,
      id === "alphard" ? "chrome-window-belt" : "black-window-belt",
      lower.map((v) => point(v, 0.008)),
      id === "alphard" ? 0.008 : 0.01,
      id === "alphard" ? m.chrome : m.piano,
    );
    const d = p.rearWindow;
    tube(
      group,
      "rear-glass-edge-seal",
      Array.from({ length: 18 }, (_, i) => {
        const t = i / 17;
        return glassPoint(d,side,t);
      }),
      0.005,
      m.black,
    );
  }
  // Keep the dash below the cowl and leave a real footwell beneath the glass.
  const front=p.windshield.bottom[0],rear=p.rearWindow.bottom[0];
  const height=sample(p.body,front,2),dashZ=front+.235;
  box(group,'cabin-floor',[1.56,.06,rear-front],[0,.37,(front+rear)/2],m.black);
  box(group,'interior-dash',[1.51,.16,.47],[0,height-.089,dashZ],m.black,.052);
  box(group,'cabin-display',[.27,.134,.026],[0,height+.047,dashZ+.17],m.piano,.012);
  box(group,'instrument-hood',[.34,.092,.19],[.4,height+.012,dashZ+.1],m.seat,.036);
  box(group,'console',[.21,.24,.74],[0,height-.35,dashZ+.55],m.black,.045);
  // The inner trim follows the actual glass cutouts, including the rising
  // rear quarter. Share geometry so the glass seal has no view-dependent gaps.
  const lining=m.black.clone();
  lining.side=T.BackSide;
  for(const panel of [...group.children]){
    if(['front-pillar-shoulder','rear-pillar-shoulder'].includes(panel.name))
      mesh(group,'interior-'+panel.name,panel.geometry,lining);
  }
  for(const sign of [-1,1]){
    const edge=u=>{
      const z=lerp(front,rear,u),y=sample(p.body,z,2);
      return [sign*sideX(z,y),y,z];
    };
    surface(group,'door-liner',40,2,(u,v)=>{
      const [x,y,z]=edge(u);
      return [x-sign*(.085+.015*Math.sin(Math.PI*v)),lerp(.35,y,v),z];
    },m.black,[-sign,0,0]);
    surface(group,'inner-window-sill',40,1,(u,v)=>{
      const [x,y,z]=edge(u);
      return [x-sign*.085*v,y-.003*v,z];
    },m.black,[0,1,0]);
  }
  for (const side of [-1, 1])
    for (const row of (id==="trail"?[0]:[0,1])) {
      const y = height-.052,
        z =
          (id === "alphard" ? -0.35 : id==="trail"?-.20:.05) +
          row * (id === "alphard" ? 0.92 : 0.83);
      box(group,"seat-cushion",[.455,.123,.44],[side*.4,y-.23,z-.18],m.seat,.055);
      for(const dx of [-.075,.075])box(group,"headrest-post",[.014,.115,.014],[side*.4+dx,y+.247,z],m.darkChrome,.006);
      box(
        group,
        "seat-back",
        [0.43, 0.49, 0.16],
        [side * 0.4, y, z],
        m.seat,
        0.065,
      );
      box(
        group,
        "head-rest",
        [0.24, 0.18, 0.13],
        [side * 0.4, Math.min(y+.36,sample(p.roof,z,1)-.159), z],
        m.seat,
        0.055,
      );
    }
  const wheel = mesh(
    group,
    "cabin-steering-wheel",
    new T.TorusGeometry(0.17, 0.018, 8, 28),
    m.black,
  );
  wheel.position.set(.405,height+.019,front+.627);
  wheel.rotation.x=-.32;
  box(wheel,'wheel-hub',[.141,.109,.055],[0,0,0],m.black,.025);
  box(wheel,'wheel-spoke',[.324,.035,.029],[0,0,0],m.black,.012);
  box(wheel,'wheel-column',[.083,.082,.23],[0,0,-.112],m.black,.024);
  for (const side of [-1, 1]) {
    const a = p.windshield.bottom,
      z = a[0] - 0.006,
      y = a[1] + 0.023;
    tube(
      group,
      "wiper-arm",
      [
        [side * 0.18, y, z],
        [side * 0.43, y + 0.03, z + 0.025],
      ],
      0.008,
      m.black,
    );
    tube(
      group,
      "wiper-blade",
      [
        [side * 0.25, y + 0.032, z + 0.015],
        [side * 0.65, y + 0.035, z + 0.03],
      ],
      0.012,
      m.black,
    );
  }
}
function fittedLine(points, project, closed = false) {
  const line = closed ? [...points, points[0]] : points,
    result = [];
  for (let i = 1; i < line.length; i++)
    for (let j = 0; j < 3; j++)
      result.push(
        project(line[i - 1].map((n, k) => lerp(n, line[i][k], j / 3))),
      );
  if (!closed) result.push(project(line.at(-1)));
  return result;
}
function addFront(group, m, id, noseZ) {
  const zAt = (x, y) => noseZ(x, y),
    map = (x, y) => [x, y, zAt(x, y)];
  const patch = (name, outline, mat, offset = 0) =>
    mappedPanel(
      group,
      name,
      roundedOutline(outline, 0.016),
      mat,
      (x, y) => [x, y, zAt(x, y) - offset],
      [0, 0, -1],
      [],
      name.includes("grille-recess") ||
        name.includes("intake") ||
        name === "prius-angular-headlight"
        ? 3
        : 2,
    );
  const line = (name, points, r, mat, closed = false) => {
    const outline = closed ? roundedOutline(points, 0.016) : points;
    tube(
      group,
      name,
      fittedLine(
        outline.map(([x, y]) => [x, y, 0]),
        ([x, y]) => [x, y, zAt(x, y) - 0.006],
        closed,
      ),
      r,
      mat,
      closed,
    );
  };
  const y=({prius:.645,alphard:.752,i30:.68,trail:.785})[id];
  const van=id==='alphard',cargo=id==='trail',sport=id==='i30';
  // Each family member gets a distinct optical module and lower air path.
  for(const side of [-1,1]){
    const mirror=pts=>pts.map(([x,v])=>[x*side,y+v]);
    const housing=van?[[.38,.107],[.759,.107],[.794,-.29],[.63,-.329],[.56,-.053],[.38,-.01]]:
      cargo?[[.414,.086],[.763,.086],[.771,-.184],[.41,-.184]]:
      sport?[[.39,.071],[.74,.046],[.773,-.128],[.58,-.15]]:
      [[.16,.045],[.774,.072],[.752,-.069],[.312,-.105]];
    patch('kl-optic-pod',mirror(housing),m.piano,.004);
    if(cargo){
      for(let k=0;k<2;k++){
        const x=.504+k*.162;
        line('kl-stack',mirror([[x-.048,.04],[x+.048,.04],[x+.048,-.092],[x-.048,-.092]]),.012,m.led);
      }
      line('kl-workbeam',mirror([[.45,-.135],[.716,-.135]]),.009,m.lens);
    }else if(van){
      line('kl-beacon',mirror([[.46,.042],[.676,.042],[.708,-.254]]),.016,m.led);
      for(let i=0;i<3;i++)line('kl-prism',mirror([[.61,-.054-i*.065],[.66,-.054-i*.065]]),.012,m.lens);
    }else if(sport){
      for(let i=0;i<3;i++)line('kl-slash',mirror([[.493+i*.085,.017],[.576+i*.085,-.094]]),.014,m.led);
    }else{
      line('kl-wing',mirror([[.23,.009],[.54,.021],[.718,.018]]),.011,m.led);
      line('kl-satellite',mirror([[.46,-.054],[.642,-.045],[.706,-.002]]),.009,m.led);
    }
    const intake=mirror([[.075,-.169],[.33,-.169],[.489,-.38],[.074,-.34]]);
    if(van||cargo){
      patch('kl-duct',intake,m.black,.003);
      for(let i=0;i<3;i++)line('kl-duct-rib',mirror([[.12,-.215-i*.045],[.318+i*.03,-.215-i*.045]]),.007,m.darkChrome);
    }else{
      patch('kl-intake',mirror([[.32,-.197],[.69,-.189],[.639,-.345],[.225,-.35]]),m.black,.004);
      for(let i=0;i<4;i++)line('kl-fin',mirror([[.385+i*.078,-.222],[.318+i*.078,-.316]]),.008,m.darkChrome);
    }
  }
  line('kl-chin',[[-.65,.262],[-.37,.231],[.37,.231],[.65,.262]],.017,m.piano);
  emblem(group,0,y,noseZ(0,y)-.012,m);
}
function addRear(group, p, m, id, rear, rearZ) {
  const patch = (name, points, mat, offset = 0.003) =>
    mappedPanel(
      group,
      name,
      roundedOutline(points, 0.015),
      mat,
      (x, y) => [x, y, rearZ(x, y) + offset],
      [0, 0, 1],
      [],
      name.includes("lamp") ? 2 : 3,
    );
  const line = (name, points, r, mat) =>
    tube(
      group,
      name,
      fittedLine(
        points.map(([x, y]) => [x, y, 0]),
        ([x, y]) => [x, y, rearZ(x, y) + 0.008],
      ),
      r,
      mat,
    );
  const level=({prius:.899,alphard:1.103,i30:.917,trail:.768})[id];
  for(const side of [-1,1]){
    const mirror=pts=>pts.map(([x,v])=>[x*side,level+v]);
    const shape=id==='alphard'?[[.50,.067],[.734,.067],[.757,-.345],[.595,-.282]]:
      id==='trail'?[[.411,.071],[.765,.071],[.765,-.09],[.412,-.09]]:
      id==='prius'?[[.275,.018],[.44,.088],[.748,.067],[.691,-.08],[.392,-.053]]:
      [[.37,.061],[.742,.095],[.738,-.092],[.518,-.105]];
    patch('kl-tail-cassette',mirror(shape),m.piano,.006);
    if(id==='alphard'){
      for(let j=0;j<4;j++)line('kl-vertical-stack',mirror([[.573+j*.021,.01-j*.081],[.694,.01-j*.081]]),.018,m.red);
    }else if(id==='prius'){
      line('kl-tail-wing',mirror([[.35,.01],[.471,.053],[.689,.038]]),.013,m.red);
      line('kl-tail-echo',mirror([[.475,-.012],[.661,-.033]]),.012,m.red);
    }else for(let j=0;j<3;j++){
      const x=.49+j*.087;
      line('kl-tail-pixel',mirror([[x,.031],[x+(id==='trail'?0:.065),-.049]]),.021,m.red);
    }
    line('kl-reflector',[[side*.55,.339],[side*.69,.339]],.012,m.red);
  }
  if(id!=='trail')emblem(group,0,level,rearZ(0,level)+.015,m,true);
  if(id==='i30')box(group,'kl-roof-blade',[1.29,.049,.18],[0,1.35,1.396],m.piano,.02);
  const y = id === "alphard" ? 0.94 : 0.68;
  line(
    "tailgate-panel-gap",
    [
      [-0.65, y + 0.1],
      [-0.62, 0.44],
      [0, 0.41],
      [0.62, 0.44],
      [0.65, y + 0.1],
    ],
    0.002,
    m.seam,
  );
  if(id!=="prius")box(
    group,
    "tailgate-handle",
    [0.3, 0.025, 0.018],
    [0, y + 0.13, rearZ(0, y + 0.13) + 0.008],
    m.piano,
    0.007,
  );
  const rw = p.rearWindow.bottom;
  if(id!=="prius")tube(
    group,
    "rear-wiper",
    [
      [0.02, rw[1] + 0.025, rw[0] + 0.012],
      [0.43, rw[1] + 0.035, rw[0] + 0.006],
    ],
    0.006,
    m.black,
  );
  patch(
    "rear-lower-valance",
    [
      [-0.64, 0.28],
      [0.64, 0.28],
      [0.64, 0.21],
      [-0.64, 0.21],
    ],
    m.piano,
  );
}
// Each car owns these resources; the environment belongs to its scene.
export function disposeCarModel(car) {
  if (!car) return;
  const resources = new Set();
  car.traverse((o) => {
    if (o.geometry) resources.add(o.geometry);
    if (o.isInstancedMesh) resources.add(o);
    for (const material of [o.material].flat().filter(Boolean)) {
      resources.add(material);
      if (material.map) resources.add(material.map);
    }
  });
  for (const resource of resources) resource.dispose();
}

import { racePaint, raceAero } from './race-livery.mjs';
export function makeCarModel(id = "prius", paint, racing=false) {
  const car = VEHICLES.find((v) => v.id === id) || VEHICLES[0];
  id = car.id;
  const p = PROFILES[id],
    m = makeMaterials(id, paint || (racing ? gridPaint[id][1] : p.paint)),
    group = new T.Group(),
    half = car.length / 2,
    // Approximate front overhang from manufacturer profile images, in metres.
    frontZ = -half + ({prius:.975,alphard:.965,i30:.905,trail:.90})[id],
    axles = [frontZ,frontZ+car.wheelbase];
  group.name = `${id}-exterior`;
  group.userData.body = m.paint;
  const tailNumberHeight={prius:.63,alphard:.93,trail:.51,i30:.49}[id];
  if(racing){
    m.paint.metalness=.22;
    m.paint.clearcoat=.76;
    racePaint(m.paint,false,false,tailNumberHeight,id);
    group.add(raceAero(id,car.width,car.length));
  }
  m.alloy=new T.MeshStandardMaterial({
    color:racing?({prius:'#d6ebff',alphard:'#ebc688',i30:'#ffffff',trail:'#d4ad77'})[id]:'#becbd4',
    roughness:.28,metalness:.49,envMapIntensity:1.05,
  });
  m.caliper=racing?new T.MeshStandardMaterial({color:'#e33420',roughness:.36}):m.brake;
  group.userData.mirrors = [];
  group.userData.wheels = [];
  const belt = (z) => sample(p.body, z, 2),
    halfWidth = (z) => Math.min(car.width / 2, sample(p.body, z, 1)),
    sill = 0.2;
  // The front/rear corners share one mapping across deck, sides and caps.
  // This rounds the bumper in plan without leaving disconnected corner seams.
  const roundEnd = (z, lateral = 1, y = belt(z)) => {
    const radius = z < 0 ? 0.24 : 0.19,
      vertical =
        0.055 * (2 * clamp((y - sill) / (belt(z) - sill), 0, 1) - 1) ** 2;
    // Fade the corner radius to zero before the glazing starts. The deck,
    // belt and glass then share a full-width seam including both corners.
    const seal=z<0?-p.windshield.bottom[0]:p.rearWindow.bottom[0];
    const taper=clamp((Math.abs(z)-seal)/.28,0,1);
    return (
      z +
      Math.sign(-z) * taper*taper*(3-2*taper) *
        (radius * Math.abs(lateral) ** 3.2 + vertical) *
        (Math.abs(z) / half) ** 6
    );
  };
  const archBottom = (z) => {
    let h = sill;
    for (const a of axles) {
      const dz = z - a,
        r = p.tyre + 0.034;
      if (Math.abs(dz) < r)
        h = Math.max(h, p.tyre + Math.sqrt(r * r - dz * dz));
    }
    return h;
  };
  const crease=z=>id==='trail'?.65:id==='alphard'?.38+.034*z:
    id==='i30'?.492+.202*z:.571+.105*z;
  const sideX = (z, y) => {
    const b = belt(z),
      h = halfWidth(z);
    const shoulder = id === "alphard" ? 0.065 : 0.055,
      roofHeight = sample(p.roof, z, 1),
      roofWidth = sample(p.roof, z, 2);
    if (y > b) {
      const t = clamp((y - b) / (roofHeight - b - 0.025), 0, 1);
      return lerp(h - shoulder, roofWidth, t) + 0.014 * Math.sin(t * Math.PI);
    }
    if (y > b - 0.14) {
      const t = clamp((y - b + 0.14) / 0.14, 0, 1);
      return h - shoulder * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
    }
    const t = clamp((y - sill) / (b - 0.14 - sill), 0, 1),
      fender = Math.max(
        ...axles.map((a) => Math.exp(-(((z - a) / 0.48) ** 2))),
      );
    return (
      h -
      0.079 * (1 - t) ** 3 -
      (1 - fender) * Math.sin(t * Math.PI) ** 2 * (
        .024 + .032*Math.exp(-(((t-crease(z))/.113)**2))
      )
    );
  };
  for (const side of [-1, 1]) {
    const o = surface(
      group,
      "body-side-" + side,
      178,
      26,
      (u, v) => {
        const z = lerp(-half, half, u),
          y = lerp(archBottom(z), belt(z), 1-(1-v)**1.6);
        return [side * sideX(z, y), y, roundEnd(z, 1, y)];
      },
      m.paint,
      [side, 0, 0],
    );
    o.userData.exteriorShell = true;
    for (const axle of axles) {
      const r = p.tyre + 0.034,
        pts = Array.from({ length: 33 }, (_, i) => {
          const a = lerp(-0.35, Math.PI + 0.35, i / 32),
            z = axle + Math.cos(a) * r,
            y = p.tyre + Math.sin(a) * r;
          return [side * (sideX(z, y) + 0.005), y, z];
        });
      surface(
        group,
        "sculpted-wheel-arch",
        48,
        4,
        (u, v) => {
          const a = lerp(-0.3, Math.PI + 0.3, u),
            rr = r + v * 0.039,
            z = axle + Math.cos(a) * rr,
            y = p.tyre + Math.sin(a) * rr;
          return [side * (sideX(z, y) + .004 + 0.004 * Math.sin(v * Math.PI)), y, roundEnd(z,1,y)];
        },
        id==="trail"?m.black:m.paint,
        [side, 0, 0],
      );
      tube(
        group,
        "wheel-arch-inner-liner",
        pts.map((v) => [v[0] - side * 0.018, v[1] - 0.012, v[2]]),
        0.008,
        m.black,
      );
    }
    if(id==='trail'){
      box(group,'kl-cargo-side',[.084,.37,1.97],[side*.855,1.116,1.254],m.paint,.025);
      box(group,'kl-cargo-cap',[.094,.043,1.98],[side*.855,1.302,1.254],m.black);
      for(const z of [.39,1.28,2.13])box(group,'kl-bed-latch',[.046,.17,.059],[side*.902,1.153,z],m.darkChrome);
      box(group,'kl-rack-post',[.055,.701,.054],[side*.733,1.452,.324],m.black);
    }
    const start=axles[0]+p.tyre+.055,end=axles[1]-p.tyre-.055;
    const step=id==='trail',van=id==='alphard',sport=id==='i30';
    // Swept sill follows the door skin, including the return at each arch.
    const skirt=(u,v,offset=0)=>{
      const z=lerp(start,end,u);
      const rise=step?0:van?.012*u:sport?.118*u**5:.066*u**3;
      const y=sill+.008+rise+(step?.079:van?.056:.042)*v;
      return [side*(sideX(z,y)+.008+offset),y,z];
    };
    surface(group,'rocker-panel',32,3,(u,v)=>skirt(u,v),m.black,[side,0,0]);
    tube(group,'rocker-edge',Array.from({length:33},(_,i)=>skirt(i/32,.94,.004)),
      van?.009:.005,van||step?m.alloy:m.darkChrome);
    if(step){
      box(group,'cab-step',[.103,.058,end-start],[side*.882,.254,(end+start)/2],m.seam,.017);
      box(group,'bed-rail',[.055,.057,1.951],[side*.883,.965,1.244],m.seam,.014);
    }
    const doors = id==="trail"?[[-.97,.11]]:
      id === "alphard"
        ? [
            [-1.48, 0.06],
            [0.1, 1.42],
          ]
        : [
            [Math.max(-1,axles[0]+p.tyre+.05), .253],
            [.265, axles[1]-p.tyre-.05],
          ];
    for (const [a, b] of doors) {
      const corners = [
          [a, belt(a) - 0.01],
          [a + 0.04, 0.35],
          [a + 0.15, 0.27],
          [b - 0.08, 0.27],
          [b, 0.35],
          [b, belt(b) - 0.012],
        ],
        pts = [];
      for (let j = 1; j < corners.length; j++)
        for (let k = 0; k <= 24; k++) {
          const z = lerp(corners[j - 1][0], corners[j][0], k / 24),
            y = lerp(corners[j - 1][1], corners[j][1], k / 24);
          pts.push([side * (sideX(z, y) + 0.003), y, z]);
        }
      tube(group, "door-panel-gap", pts, 0.0023, m.seam);
      const concealed=id==='prius'&&a>0;
      const z = id==='alphard'&&a>0?a+.155:concealed?1.345:b-.18,
        y = belt(z) + (concealed?.079:-.1),
        x = side * (sideX(z, y) + 0.01);
      box(
        group,
        "door-handle-pocket",
        [0.012, 0.043, 0.17],
        [x, y, z],
        m.piano,
        0.012,
      );
      box(
        group,
        "door-handle",
        [0.024, 0.022, 0.14],
        [x + side * 0.014, y + 0.007, z],
        concealed?m.piano:id === "alphard" ? m.chrome : m.paint,
        0.01,
      );
    }
    if (id === "alphard")
      tube(
        group,
        "sliding-door-track",
        Array.from({length:18},(_,i)=>{
          const z=1.456+.674*i/17, y=belt(z)-.082;
          return [side*(sideX(z,y)+.004),y,z];
        }),
        0.008,
        m.piano,
      );
    const fz = 1.54,
      fy = belt(fz) - 0.13;
    if (side === -1)
      tube(
        group,
        "fuel-door",
        [
          [side * (sideX(fz, fy) + 0.004), fy + 0.08, fz - 0.1],
          [side * (sideX(fz, fy) + 0.004), fy + 0.08, fz + 0.1],
          [side * (sideX(fz, fy) + 0.004), fy - 0.08, fz + 0.1],
          [side * (sideX(fz, fy) + 0.004), fy - 0.08, fz - 0.1],
        ],
        0.0025,
        m.seam,
        true,
      );
  }
  if(id==='trail'){
    // Continuous load-bearing plinth with an inset rubber bed liner.
    box(group,'bed-subframe',[1.757,.223,1.94],[0,.921,1.215],m.paint,.032);
    box(group,'bed-front',[1.72,.31,.072],[0,1.148,.292],m.paint,.018);
    box(group,'kl-flatbed',[1.67,.074,1.909],[0,1.051,1.244],m.black);
    for(const side of [-1,1]){
      box(group,'bed-seal',[.065,.041,1.955],[side*.85,.968,1.24],m.black,.009);
      box(group,'bed-end-post',[.087,.45,.084],[side*.844,1.077,2.192],m.paint,.014);
    }
    for(let i=-6;i<=6;i++)box(group,'bed-rib',[.044,.025,1.81],[i*.119,1.094,1.24],m.darkChrome,.006);
    box(group,'kl-headboard',[1.53,.066,.067],[0,1.781,.324],m.black);
    box(group,'kl-tailgate',[1.75,.385,.092],[0,1.104,2.209],m.paint,.018);
    box(group,'kl-tailgate-cap',[1.758,.045,.096],[0,1.302,2.209],m.black);
    box(group,'latch',[.317,.081,.032],[0,1.204,2.26],m.piano);
    emblem(group,0,1.075,2.266,m,true);
  }
  // The bonnet and rear deck end at the respective glass seals. A single
  // continuous painted deck would intersect the seats and steering column.
  for(const [start,finish] of [[-half,p.windshield.bottom[0]],[p.rearWindow.bottom[0],half]]){
    const deck=surface(group,'body-deck',60,40,(u,v)=>{
      const z=lerp(start,finish,u),t=v*2-1;
      return [t*sideX(z,belt(z)),belt(z)+.065*(1-t*t),
        roundEnd(z,t,belt(z)+.065*(1-t*t))];
    },m.paint,[0,1,0]);
    deck.userData.exteriorShell=true;
  }
  for (const [end, normal] of [
    [-half, -1],
    [half, 1],
  ]) {
    const o = surface(
      group,
      normal < 0 ? "front-bumper" : "rear-bumper",
      40,
      26,
      (u, v) => {
        const t = u * 2 - 1,
          y = lerp(sill, belt(end) + 0.065 * (1 - t * t), 1-(1-v)**1.6);
        return [t * sideX(end, Math.min(y, belt(end))), y, roundEnd(end, t, y)];
      },
      m.paint,
      [0, 0, normal],
    );
    o.userData.exteriorShell = true;
  }
  box(
    group,
    "underbody",
    [1.48, 0.035, car.length - 0.25],
    [0, 0.2, 0],
    m.black,
    0.01,
  );
  const hoodZ = p.windshield.bottom[0];
  for (const side of [-1, 1]) {
    const pts = Array.from({ length: 28 }, (_, i) => {
      const t = i / 27,
        z = lerp(-half + 0.08, hoodZ, t),
        x = side * lerp(0.34, 0.72, t),
        w = halfWidth(z);
      return [
        x,
        belt(z) + 0.065 * (1 - (x / sideX(z, belt(z))) ** 2) + 0.002,
        roundEnd(z, x / w),
      ];
    });
    tube(group, "hood-shut-line", pts, 0.0018, m.seam);
  }
  addCabin(group, p, m, id, sideX);
  // Locate the front skin on the rounded bumper, bonnet and fender before
  // attaching lamps. This keeps lenses flush as they sweep around each corner.
  const endSkin = (end, toward, x, y) => {
    const inside = (z) => {
      const b = belt(z),
        w = sideX(z, Math.min(y, b));
      return Math.abs(x) <= w && y <= b + 0.065 * (1 - (x / sideX(z, b)) ** 2);
    };
    let lo = end,
      hi = toward;
    if (!inside(lo)) {
      for (let i = 0; i < 22; i++) {
        const mid = (lo + hi) / 2;
        if (inside(mid)) hi = mid;
        else lo = mid;
      }
      lo = hi;
    }
    return (
      roundEnd(lo, clamp(x / sideX(lo, Math.min(y, belt(lo))), -1, 1), y) +
      Math.sign(end) * 0.01
    );
  };
  addFront(group, m, id, (x, y) =>
    endSkin(-half, p.windshield.bottom[0], x, y),
  );
  addRear(group, p, m, id, half, (x, y) => endSkin(half, half - 0.85, x, y));
  for (const axle of axles)
    for (const side of [-1, 1]) {
      const w = makeWheel(p, m, id, side);
      w.name = `wheel-${axle < 0 ? "front" : "rear"}-${side}`;
      w.position.set(
        side * (car.width / 2 - p.tyreWidth / 2 - 0.014),
        p.tyre,
        axle,
      );
      group.add(w);
      group.userData.wheels.push(w);
      // The rotor turns through a caliper rigidly attached to the upright.
      box(group,"brake-caliper",[.014,.127,.061],
        [side*(car.width/2-.019),p.tyre+.018,axle+p.rim*.65],m.caliper,.005);
    }
  for (const side of [-1, 1]) {
    const mirror = new T.Group(),
      z = p.windshield.bottom[0] + 0.12,
      y = belt(z) + 0.09;
    mirror.position.set(side * (car.width / 2 + 0.085), y, z);
    mirror.name = "door-mirror-" + side;
    const anchor=side*(sideX(z,y-.035)-.012)-mirror.position.x;
    box(
      mirror,
      "mirror-stalk",
      [Math.abs(anchor)+.025, 0.055, 0.105],
      [anchor/2, -0.035, 0.022],
      m.piano,
      0.02,
    );
    box(mirror,'mirror-door-mount',[.035,.09,.14],[anchor,-.026,.023],m.piano,.014);
    box(
      mirror,
      "mirror-lower-housing",
      [0.23, 0.1, 0.17],
      [0, -0.012, 0],
      m.piano,
      0.045,
    );
    box(
      mirror,
      "painted-mirror-cap",
      [0.24, 0.095, 0.18],
      [0, 0.029, -0.018],
      m.paint,
      0.045,
    );
    box(
      mirror,
      "mirror-glass",
      [0.192, 0.073, 0.012],
      [0, 0.015, 0.085],
      m.chrome,
      0.022,
    );
    box(
      mirror,
      "mirror-indicator",
      [0.17, 0.01, 0.014],
      [side * 0.013, 0.001, -0.106],
      m.lens,
      0.005,
    );
    group.add(mirror);
    group.userData.mirrors.push(mirror);
  }
  const plateMat = racing ? new T.MeshBasicMaterial({toneMapped:false}) : new T.MeshStandardMaterial({
    color: "#e4e8e2",
    roughness: 0.43,
    map: plateTexture(id),
  });
  if(racing)racePaint(plateMat,false,true);
  for (const rear of [false,true]) {
    const y = rear ? tailNumberHeight
                   : {prius:.366,alphard:.54,trail:.431,i30:.378}[id];
    const surface = rear ? endSkin(half,half-.85,0,y) : endSkin(-half,p.windshield.bottom[0],0,y);
    const z = surface+(rear?.012:id==="alphard"?-.032:-.018);
    box(
      group,
      "registration-plate-frame",
      racing?[.39,.16,.024]:[0.35, 0.182, 0.024],
      [0, y, z],
      m.piano,
      0.009,
    );
    const plate = mesh(
      group,
      "display-plate",
      racing?new T.PlaneGeometry(.78,rear?.25:.213):new T.PlaneGeometry(0.33, 0.165),
      plateMat,
    );
    plate.position.set(0, y, z + (rear ? 0.014 : -0.014));
    if (!rear) plate.rotation.y = Math.PI;
  }
  const fin = box(
    group,
    "shark-fin-aerial",
    [0.055, 0.075, 0.15],
    [
      0,
      sample(p.roof, p.roof.at(-1)[0] - 0.15, 1) + 0.02,
      p.roof.at(-1)[0] - 0.15,
    ],
    m.paint,
    0.025,
  );
  fin.rotation.x = -0.12;
  return group;
}
