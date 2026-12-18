// The animals on the hike. Each one is modelled here in code from smooth tapered tubes, so there are no files to load.
//
// SPECIES is the field journal. near: distance along the trail (0 to 1), or a spot on the river or lake.
// off / side: metres from the trail, and which side (1 = right, -1 = left). range: how close you must be to spot it.
const HikeWildlife = (() => {
const SPECIES = [
    {id: "slug",     name: "Banana slug",        where: "near the trailhead",      near: 0.026, off: 1.45, side: 1,  range: 11,  fact: "The second-largest land slug in the world. It turns fallen leaves back into soil."},
    {id: "squirrel", name: "Douglas squirrel",   where: "in the old forest",       near: 0.052, off: 2.6,  side: -1, range: 13, fact: "It stores cones for winter in big piles called middens."},
    {id: "jay",      name: "Steller's jay",      where: "between Research and Engineering", near: 0.128, off: 2.9, side: 1, range: 15, fact: "It can imitate the call of a hawk."},
    {id: "deer",     name: "Black-tailed deer",  where: "just before Engineering", near: 0.158, off: 6.2,  side: -1, range: 26, fact: "A fawn's spots help it disappear into patchy forest light."},
    {id: "salmon",   name: "Chinook salmon",     where: "in the river",        river: [-6, 0],  range: 34, fact: "The largest Pacific salmon. It swims back to its home river to spawn."},
    {id: "otter",    name: "River otter",        where: "on the river",            river: [26, -1], range: 30, fact: "It can hold its breath for minutes at a time while it hunts."},
    {id: "bear",     name: "Black bear",         where: "on the far riverbank",    river: [44, 13.4], range: 48, fact: "Not always black. Some are brown or cinnamon."},
    {id: "heron",    name: "Great blue heron",   where: "in the shallows near Writing", river: [58, -11], range: 30, fact: "It stands perfectly still, then strikes in an instant."},
    {id: "eagle",    name: "Bald eagle",         where: "circling over the river", river: [22, 4],  range: 75, fact: "It takes about five years to grow its white head feathers."},
    {id: "elk",      name: "Roosevelt elk",      where: "between Writing and Photography", near: 0.502, off: 9.5, side: 1, range: 40, fact: "The largest elk in North America."},
    {id: "owl",      name: "Barred owl",         where: "on the way to Kuchipudi", near: 0.672, off: 3.6,  side: 1,  range: 20, fact: "Its call sounds like \u201cWho cooks for you?\u201d"},
    {id: "goat",     name: "Mountain goat",      where: "on the rocks below the summit", near: 0.835, off: 6.5, side: -1, range: 34, fact: "Its hooves have rough pads that grip bare rock."},
    {id: "marmot",   name: "Hoary marmot",       where: "near the summit",         near: 0.868, off: 3.0,  side: 1,  range: 15, fact: "Nicknamed the whistler for its loud alarm call."},
    {id: "loon",     name: "Common loon",        where: "on the lake",             lake: [0.28, 0.1], range: 42, fact: "Its wail carries across the water at night."},
];

function build(kit) {
    const {THREE, scene, mat, put, Ball, V, R, lerp, clamp, smooth, ground, riverZ, WATER, LAKE, U, solid, small} = kit;
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;

    // ---- modelling
    // A smooth tube through rings of [x, y, z, half-width, half-height], rounded off at both ends.
    function loft(rings, seg = 10, sub = 4) {
        const P = [], n = rings.length, g = (i, k) => rings[clamp(i, 0, n - 1)][k] ?? rings[clamp(i, 0, n - 1)][3];
        for (let i = 0; i < n - 1; i++) for (let s = 0; s < sub; s++) { const t = s / sub, r = []; for (let k = 0; k < 5; k++) { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), d = g(i + 2, k); r.push(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); } P.push(r); }
        P.push([0, 1, 2, 3, 4].map(k => g(n - 1, k)));
        const pos = [], idx = [], c = P.map(r => V(r[0], r[1], r[2])), m = P.length, all = c[m - 1].clone().sub(c[0]).normalize();
        let side = Math.abs(all.x) > 0.85 ? V(0, 0, 1) : V(1, 0, 0);
        for (let i = 0; i < m; i++) {
            const T = c[Math.min(m - 1, i + 1)].clone().sub(c[Math.max(0, i - 1)]).normalize(); side = side.addScaledVector(T, -T.dot(side)).normalize(); const up = T.clone().cross(side);
            for (let j = 0; j < seg; j++) { const a = j / seg * TAU, q = c[i].clone().addScaledVector(side, Math.cos(a) * Math.max(0.001, P[i][3])).addScaledVector(up, Math.sin(a) * Math.max(0.001, P[i][4])); pos.push(q.x, q.y, q.z); }
            if (i < m - 1) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
        }
        for (const [i, s] of [[0, -1], [m - 1, 1]]) { const T = c[Math.min(m - 1, i + 1)].clone().sub(c[Math.max(0, i - 1)]).normalize(), q = c[i].clone().addScaledVector(T, s * P[i][3] * 0.45), o = pos.length / 3; pos.push(q.x, q.y, q.z); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; s > 0 ? idx.push(a, b, o) : idx.push(b, a, o); } }
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
    }
    // Fur and feathers: darker on the back, paler underneath, with a fine grain. spots is for the fawn and the loon.
    const coats = {};
    function coat(back, belly = back, {grain = 26, spots = 0} = {}) {
        const key = [back, belly, grain, spots].join(); if (coats[key]) return coats[key];
        return coats[key] = mat(`varying vec3 vW,vN,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=position;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`, `
            uniform vec3 a,b;varying vec3 vW,vN,vP;void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);vec3 c=mix(b,a,smoothstep(-.6,.12,n.y+(n2(vP.xz*9.)-.5)*.25));
            c*=.80+.34*fb(vec2((vP.x+vP.y)*${grain.toFixed(1)},vP.z*${(grain * 0.35).toFixed(1)}));
            ${spots ? `vec2 q=vec2(vP.z,vP.y+abs(vP.x)*.6)*${spots.toFixed(1)};vec2 i=floor(q);vec2 f=fract(q)-.5-(vec2(h2(i),h2(i+9.))-.5)*.4;c=mix(c,vec3(.95,.92,.84),smoothstep(.24,.16,length(f))*smoothstep(-.1,.2,n.y));` : ""}
            vec3 v=normalize(cameraPosition-vW);vec3 l=uAmb*(.74+.36*n.y)+uSunCol*max(dot(n,uSun),0.)*.8+uSunCol*pow(1.-max(dot(n,v),0.),3.)*.22;
            c=c*l+c*lampAt(vW);gl_FragColor=vec4(air(c,vW),1.);}`, {uniforms: {a: {value: new THREE.Color(back)}, b: {value: new THREE.Color(belly)}}, side: THREE.DoubleSide});
    }
    const BLACK = solid("#15120f"), HOOF = solid("#2a2320"), G = () => new THREE.Group(), join = (parent, x, y, z) => { const g = G(); g.position.set(x, y, z); parent.add(g); return g; };
    const eyes = (h, x, y, z, r) => { for (const s of [-1, 1]) { put(h, Ball(r, 8), BLACK, s * x, y, z); put(h, Ball(r * 0.3, 5), solid("#f4f1e6"), s * (x + r * 0.55), y + r * 0.5, z + r * 0.55); } };

    // Four-legged animals share one skeleton. They face +z.
    function beast({H, L, r, leg, neck, rise, head, hr, fur, face = fur, ear, tail, belly = 1}) {
        const g = G(), cy = H - r, a = {g, legs: []};
        put(g, loft([[0, cy + r * 0.12, -L * 0.52, r * 0.3, r * 0.38], [0, cy + r * 0.08, -L * 0.42, r * 0.78, r * 0.88], [0, cy, -L * 0.14, r * 0.9, r * 0.96 * belly], [0, cy - r * 0.04, L * 0.14, r * 0.92, r * 1.02 * belly], [0, cy + r * 0.03, L * 0.36, r * 0.78, r * 1.0], [0, cy + r * 0.2, L * 0.5, r * 0.46, r * 0.64]], 14), fur);
        for (const [z, hind] of [[L * 0.33, 0], [-L * 0.37, 1]]) for (const s of [-1, 1]) {
            const hip = join(g, s * r * 0.52, cy - r * 0.05, z), k = hind ? 1 : 0;
            put(hip, loft([[0, r * 0.25, 0, leg * 1.5, leg * 3.2], [0, -cy * 0.26, k * H * 0.045, leg * 1.35, leg * 2.3], [0, -cy * 0.5, k * -H * 0.02, leg * 0.95, leg * 1.2], [0, -cy * 0.58, k * -H * 0.06, leg * 0.9, leg], [0, -cy * 0.88, k * -H * 0.015, leg * 0.66, leg * 0.7], [0, -cy * 0.95, 0.01, leg * 0.85, leg * 0.95]], 8, 3), fur);
            put(hip, loft([[0, -cy * 0.94, 0.01, leg * 0.85, leg * 0.9], [0, -cy + 0.005, H * 0.025, leg * 1.0, leg * 1.15]], 8, 2), HOOF); a.legs.push(hip);
        }
        const n = a.neck = join(g, 0, cy + r * 0.3, L * 0.4), hy = Math.sin(rise) * neck, hz = Math.cos(rise) * neck;
        put(n, loft([[0, -r * 0.2, -r * 0.35, r * 0.5, r * 0.8], [0, hy * 0.35, hz * 0.4, hr * 1.05, hr * 1.6], [0, hy * 0.75, hz * 0.8, hr * 0.8, hr * 1.1], [0, hy * 1.02, hz, hr * 0.75, hr * 0.8]], 12), face === fur ? fur : face.neck || fur);
        const h = a.head = join(n, 0, hy, hz), muzzle = face.head || fur;
        put(h, loft([[0, hr * 0.15, -hr * 0.75, hr * 0.55, hr * 0.6], [0, hr * 0.12, hr * 0.1, hr, hr * 1.02], [0, -hr * 0.08, head * 0.45, hr * 0.68, hr * 0.74], [0, -hr * 0.3, head * 0.82, hr * 0.46, hr * 0.5], [0, -hr * 0.36, head * 0.98, hr * 0.34, hr * 0.36]], 12), muzzle);
        put(h, Ball(hr * 0.27, 8), BLACK, 0, -hr * 0.24, head * 1.02); eyes(h, hr * 0.78, hr * 0.3, head * 0.2, hr * 0.17);
        a.ears = [-1, 1].map(s => { const e = join(h, s * hr * 0.62, hr * 0.75, -hr * 0.15); e.rotation.z = -s * ear.tilt; put(e, loft([[0, 0, 0, hr * 0.14, hr * 0.1], [0, ear.len * 0.45, 0, ear.w, ear.w * 0.4], [0, ear.len, 0, ear.w * 0.3, ear.w * 0.15]], 8, 3), muzzle); return e; });
        a.tail = join(g, 0, cy + r * 0.45, -L * 0.53); put(a.tail, loft([[0, 0, 0, tail * 0.3, tail * 0.24], [0, -tail * 0.5, -tail * 0.28, tail * 0.3, tail * 0.2], [0, -tail, -tail * 0.2, tail * 0.1, tail * 0.08]], 8, 3), fur);
        return a;
    }
    const stride = (a, t, k) => a.legs.forEach((l, i) => { l.rotation.x = Math.sin(t + [0, Math.PI, Math.PI, 0][i]) * k; });

    // Wings hinge at the shoulder. outline: [span, chord] pairs, front edge then back edge.
    function wing(span, chord, m, fingers) {
        const s = new THREE.Shape(); s.moveTo(0, chord * 0.42); s.quadraticCurveTo(span * 0.45, chord * 0.66, span * 0.98, chord * 0.22);
        for (let i = 0; i < fingers; i++) { const t = i / fingers; s.lineTo(span * (1 - t * 0.2), chord * (0.1 - t * 0.5)); s.lineTo(span * (0.9 - t * 0.17), chord * (0.0 - t * 0.45)); }
        s.quadraticCurveTo(span * 0.4, -chord * 0.66, 0, -chord * 0.48); const g = new THREE.ShapeGeometry(s, 10); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(clamp(p.getX(i) / span) * 2.6) * span * 0.07); g.computeVertexNormals(); return g;
    }
    function wings(parent, y, z, span, chord, m, fingers = 4) {
        const geo = wing(span, chord, m, fingers); return [-1, 1].map(s => { const h = join(parent, s * 0.04, y, z); const o = put(h, geo, m); o.scale.x = s; return h; });
    }

    // ---- the animals
    const M = {
        slug() {
            const g = G(), y = coat("#d8b92f", "#c19a2a", {grain: 60}); put(g, loft([[0, 0.02, -0.3, 0.012, 0.01], [0, 0.04, -0.18, 0.04, 0.035], [0, 0.06, 0, 0.056, 0.055], [0, 0.058, 0.14, 0.05, 0.05], [0, 0.05, 0.25, 0.034, 0.034]], 12), y);
            put(g, loft([[0, 0.085, 0.03, 0.03, 0.014], [0, 0.1, 0.1, 0.044, 0.02], [0, 0.085, 0.17, 0.03, 0.014]], 10), coat("#b8921f")); for (const s of [-1, 1]) { put(g, loft([[s * 0.014, 0.07, 0.25, 0.006, 0.006], [s * 0.034, 0.14, 0.31, 0.004, 0.004]], 6, 2), y); put(g, Ball(0.009, 6), BLACK, s * 0.034, 0.142, 0.312); }
            for (const [x, z] of [[0.03, -0.1], [-0.035, -0.02], [0.02, -0.2]]) { const o = put(g, Ball(0.02, 6), coat("#5f4a1c"), x, 0.088 + z * 0.1, z); o.scale.set(1, 0.4, 1.4); }
            return {g, tick: t => { g.scale.z = 1 + Math.sin(t * 0.9) * 0.05; }};
        },
        squirrel() {
            const g = G(), f = coat("#6b4a33", "#d98f4e", {grain: 50}), b = join(g, 0, 0, 0);
            put(b, loft([[0, 0.1, -0.1, 0.05, 0.06], [0, 0.13, -0.04, 0.082, 0.1], [0, 0.22, 0.03, 0.066, 0.076], [0, 0.29, 0.06, 0.042, 0.045]], 12), f); const h = join(b, 0, 0.31, 0.08); put(h, loft([[0, 0, -0.05, 0.03, 0.03], [0, 0.005, 0, 0.05, 0.048], [0, -0.012, 0.05, 0.026, 0.026]], 10), f); eyes(h, 0.037, 0.014, 0.02, 0.012); put(h, Ball(0.009, 6), BLACK, 0, -0.008, 0.066);
            for (const s of [-1, 1]) { put(h, loft([[s * 0.026, 0.035, -0.01, 0.012, 0.008], [s * 0.034, 0.085, -0.012, 0.003, 0.003]], 6, 2), f); put(b, loft([[s * 0.05, 0.22, 0.06, 0.018, 0.018], [s * 0.04, 0.2, 0.12, 0.013, 0.013], [s * 0.012, 0.23, 0.14, 0.01, 0.01]], 6, 3), f); put(b, loft([[s * 0.065, 0.1, -0.02, 0.035, 0.05], [s * 0.07, 0.02, 0.06, 0.018, 0.014]], 7, 3), f); }
            put(b, Ball(0.03, 8), coat("#7a5532"), 0, 0.23, 0.155); const tail = join(b, 0, 0.1, -0.11); put(tail, loft([[0, 0, 0, 0.026, 0.026], [0, 0.05, -0.1, 0.055, 0.05], [0, 0.19, -0.15, 0.072, 0.06], [0, 0.32, -0.12, 0.062, 0.05], [0, 0.38, -0.18, 0.02, 0.02]], 10), coat("#5a3e2c", "#a5673a", {grain: 70}));
            g.scale.setScalar(1.35); let run = 0, to = 0;
            return {g, tick(t, dt, d, s) { if (d < 5.2) to = 1; if (d > 24) to = 0; run += clamp(to - run, -dt * 0.8, dt * 0.8); const k = smooth(0, 1, run), going = run > 0.01 && run < 0.99; s.live = g.position; g.position.lerpVectors(s.pos, s.across, k); g.position.y = ground(g.position.x, g.position.z) + (going ? Math.abs(Math.sin(run * 22)) * 0.22 : 0); g.rotation.y = lerp(s.face, Math.atan2(s.across.x - s.pos.x, s.across.z - s.pos.z), smooth(0, 0.12, run)); b.rotation.x = going ? 0.75 : 0; h.rotation.y = going ? 0 : Math.sin(t * 0.9) * 0.6 * (Math.sin(t * 0.37) > 0 ? 1 : 0.1); tail.rotation.x = Math.max(0, Math.sin(t * 3.1)) * 0.22; }};
        },
        jay() {
            const g = G(), blue = coat("#2d62b0", "#3f78c4", {grain: 40}), dark = coat("#23262f"), post = put(g, kit.Cyl(0.16, 0.22, 1.25, 9), solid("#57442f", {wood: 1, moss: 1}), 0, 0.5, 0), b = join(g, 0, 1.13, 0);
            put(b, loft([[0, 0.13, -0.14, 0.035, 0.03], [0, 0.14, -0.05, 0.07, 0.075], [0, 0.18, 0.05, 0.07, 0.08], [0, 0.25, 0.09, 0.045, 0.045]], 12), blue); put(b, loft([[0, 0.14, -0.12, 0.035, 0.014], [0, 0.09, -0.26, 0.04, 0.01], [0, 0.04, -0.4, 0.036, 0.007]], 8), blue); for (const s of [-1, 1]) { put(b, loft([[s * 0.062, 0.2, 0.04, 0.012, 0.05], [s * 0.066, 0.15, -0.1, 0.012, 0.045], [s * 0.03, 0.12, -0.24, 0.008, 0.012]], 8), coat("#1d4c98")); put(b, kit.Cyl(0.006, 0.006, 0.12, 5), BLACK, s * 0.03, 0.06, 0.01); }
            const h = join(b, 0, 0.28, 0.1); put(h, loft([[0, -0.03, -0.03, 0.045, 0.045], [0, 0, 0, 0.056, 0.054], [0, 0, 0.045, 0.03, 0.03]], 10), dark); put(h, loft([[0, 0.02, 0.02, 0.026, 0.016], [0, 0.08, -0.03, 0.02, 0.018], [0, 0.135, -0.075, 0.004, 0.004]], 8), dark); put(h, loft([[0, -0.003, 0.05, 0.013, 0.014], [0, -0.01, 0.115, 0.003, 0.003]], 6, 2), BLACK); eyes(h, 0.045, 0.012, 0.022, 0.009);
            b.scale.setScalar(1.55);
            return {g, tick(t) { const hop = Math.max(0, Math.sin(t * 1.1)); b.position.y = 1.13 + (hop > 0.96 ? (hop - 0.96) * 3 : 0); b.rotation.y = Math.floor(t * 0.35) * 1.7; h.rotation.y = Math.sin(Math.floor(t * 1.6) * 2.4) * 0.8; h.rotation.z = Math.sin(Math.floor(t * 1.6) * 4.1) * 0.3; }};
        },
        deer() {
            const g = G(), make = (k, spots) => { const a = beast({H: 1.02, L: 1.12, r: 0.23, leg: 0.034, neck: 0.48, rise: 0.95, head: 0.27, hr: 0.088, fur: coat(spots ? "#a06a3e" : "#8a6647", "#d2b48c", {spots: spots ? 11 : 0}), ear: {len: 0.2, w: 0.052, tilt: 1.0}, tail: 0.19}); a.g.scale.setScalar(k); g.add(a.g); return a; };
            const doe = make(1.05), fawn = make(0.58, 1), doe2 = make(0.98); fawn.g.position.set(1.0, 0, 0.8); fawn.g.rotation.y = 0.5; doe2.g.position.set(-2.0, 0, -1.3); doe2.g.rotation.y = -1.1;
            return {g, tick(t, dt, d, s, eye) { [doe, fawn, doe2].forEach((a, i) => { const w = a.w ?? 0, up = d < 15 - i * 2 || Math.sin(t * 0.31 + i * 2) > 0.35 ? 1 : 0; a.w = w + (up - w) * (1 - Math.exp(-dt * 2.2)); a.neck.rotation.x = lerp(1.72, 0, a.w); a.head.rotation.x = lerp(-0.35, 0.3, a.w) + (1 - a.w) * Math.sin(t * 4 + i) * 0.04; a.head.rotation.y = a.w * clamp(wrap(Math.atan2(eye.x - s.pos.x, eye.z - s.pos.z) - g.rotation.y - a.g.rotation.y), -1.1, 1.1) * (d < 22 ? 1 : 0.2); a.ears.forEach((e, j) => { e.rotation.x = Math.max(0, Math.sin(t * 2.3 + j * 2 + i)) > 0.93 ? 0.5 : 0; }); a.tail.rotation.z = Math.sin(t * 2 + i) > 0.8 ? Math.sin(t * 22) * 0.5 : 0; }); }};
        },
        elk() {
            const g = G(), make = (k, bull) => { const body = coat("#a98259", "#7a5a3c"), dark = coat("#4d3525", "#3a281c"), a = beast({H: 1.5, L: 1.75, r: 0.38, leg: 0.052, neck: 0.72, rise: 0.85, head: 0.42, hr: 0.125, fur: body, face: {neck: dark, head: dark}, ear: {len: 0.23, w: 0.06, tilt: 1.15}, tail: 0.14}); a.g.scale.setScalar(k);
                const rump = put(a.g, Ball(0.24, 12), coat("#dcc59c"), 0, 1.22, -0.8); rump.scale.set(0.95, 1, 0.55);
                if (bull) { const horn = coat("#c2a67c", "#8e7452", {grain: 60}); for (const s of [-1, 1]) { put(a.head, loft([[s * 0.06, 0.12, -0.05, 0.026, 0.026], [s * 0.24, 0.38, -0.22, 0.024, 0.024], [s * 0.42, 0.76, -0.36, 0.02, 0.02], [s * 0.42, 1.12, -0.3, 0.008, 0.008]], 7), horn); for (const [x, y, z, dx, dy, dz] of [[0.09, 0.16, -0.06, 0.08, 0.1, 0.34], [0.16, 0.27, -0.14, 0.12, 0.16, 0.3], [0.3, 0.5, -0.27, 0.1, 0.22, 0.22], [0.41, 0.78, -0.36, 0.1, 0.22, 0.12]]) put(a.head, loft([[s * x, y, z, 0.018, 0.018], [s * (x + dx * 0.7), y + dy * 0.35, z + dz * 0.7, 0.014, 0.014], [s * (x + dx), y + dy, z + dz, 0.004, 0.004]], 6, 3), horn); } }
                g.add(a.g); return a; };
            const bull = make(1.08, 1), c1 = make(0.9), c2 = make(0.86); c1.g.position.set(3.1, 0, -1.9); c1.g.rotation.y = 0.9; c2.g.position.set(-3.3, 0, -2.4); c2.g.rotation.y = -0.6; bull.g.rotation.y = 0.55;
            return {g, tick(t, dt, d, s, eye) { [bull, c1, c2].forEach((a, i) => { const w = a.w ?? 1, up = (i === 0 && d < 30) || Math.sin(t * 0.23 + i * 2.3) > 0.3 ? 1 : 0; a.w = w + (up - w) * (1 - Math.exp(-dt * 1.6)); a.neck.rotation.x = lerp(1.45, 0, a.w); a.head.rotation.x = lerp(-0.2, 0.25, a.w); a.head.rotation.y = a.w * clamp(wrap(Math.atan2(eye.x - s.pos.x, eye.z - s.pos.z) - g.rotation.y - a.g.rotation.y), -0.9, 0.9) * 0.8; a.ears.forEach((e, j) => { e.rotation.x = Math.sin(t * 2 + j * 2 + i) > 0.94 ? 0.5 : 0; }); }); }};
        },
        bear() {
            const g = G(), f = coat("#2b2523", "#1d1918"), a = beast({H: 1.02, L: 1.55, r: 0.42, leg: 0.088, neck: 0.42, rise: 0.25, head: 0.4, hr: 0.18, fur: f, ear: {len: 0.1, w: 0.062, tilt: 0.5}, tail: 0.1, belly: 1.06}); put(a.head, loft([[0, -0.05, 0.2, 0.1, 0.1], [0, -0.066, 0.34, 0.076, 0.078], [0, -0.07, 0.41, 0.056, 0.058]], 10), coat("#a07a52")); put(a.head, Ball(0.045, 8), BLACK, 0, -0.04, 0.45); g.add(a.g); g.scale.setScalar(1.2);
            return {g, tick(t, dt, d, s) { const c = t * 0.16, w = Math.sin(c), going = Math.abs(Math.cos(c)) > 0.45; s.sx = s.pos.x + w * 5; g.position.set(s.sx, 0, riverZ(s.sx) + 13.4); g.position.y = Math.max(ground(g.position.x, g.position.z), WATER - 0.28); const want = going ? (Math.cos(c) > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI; g.rotation.y += wrap(want - g.rotation.y) * (1 - Math.exp(-dt * 1.4)); stride(a, t * 4.2, going ? 0.34 : 0); const dip = going ? 0.1 : 0.75 + Math.sin(t * 1.4) * 0.15; a.neck.rotation.x += (dip - a.neck.rotation.x) * (1 - Math.exp(-dt * 2)); a.head.rotation.y = Math.sin(t * 0.7) * 0.35; }};
        },
        goat() {
            const g = G(), make = k => { const f = coat("#f1ece0", "#d9cfba", {grain: 44}), a = beast({H: 1.02, L: 1.1, r: 0.31, leg: 0.056, neck: 0.36, rise: 0.75, head: 0.33, hr: 0.105, fur: f, ear: {len: 0.13, w: 0.034, tilt: 1.15}, tail: 0.12, belly: 1.1}); for (const s of [-1, 1]) put(a.head, loft([[s * 0.04, 0.1, 0.0, 0.02, 0.02], [s * 0.055, 0.22, -0.05, 0.015, 0.015], [s * 0.065, 0.3, -0.14, 0.004, 0.004]], 7, 3), HOOF); put(a.head, loft([[0, -0.11, 0.2, 0.04, 0.05], [0, -0.22, 0.17, 0.026, 0.034], [0, -0.31, 0.15, 0.005, 0.005]], 8), f); for (const [z] of [[0.36], [-0.4]]) for (const s of [-1, 1]) put(a.g, loft([[s * 0.16, 0.7, z, 0.1, 0.13], [s * 0.16, 0.46, z, 0.09, 0.1], [s * 0.16, 0.36, z, 0.03, 0.04]], 8, 3), f); a.g.scale.setScalar(k); g.add(a.g); return a; };
            const a = make(1.12), b = make(0.66); b.g.position.set(1.5, 0, 0.5); b.g.rotation.y = -0.7;
            return {g, tick(t, dt, d, s, eye) { [a, b].forEach((q, i) => { const up = d < 17 || Math.sin(t * 0.27 + i * 2) > 0 ? 1 : 0; q.w = (q.w ?? 1) + (up - (q.w ?? 1)) * (1 - Math.exp(-dt * 1.8)); q.neck.rotation.x = lerp(1.35, 0, q.w); q.head.rotation.y = q.w * clamp(wrap(Math.atan2(eye.x - s.pos.x, eye.z - s.pos.z) - g.rotation.y - q.g.rotation.y), -1, 1) * 0.9; }); }};
        },
        marmot() {
            const g = G(), rock = put(g, Ball(0.62, 14), kit.ROCK, 0, 0.1, 0); rock.scale.set(1.2, 0.6, 1); const b = join(g, 0, 0.42, 0), f = coat("#a59c8e", "#8a6a4c", {grain: 60});
            put(b, loft([[0, 0.08, -0.12, 0.09, 0.08], [0, 0.14, -0.04, 0.15, 0.15], [0, 0.32, 0.03, 0.12, 0.12], [0, 0.46, 0.05, 0.075, 0.078]], 12), f); put(b, loft([[0, 0.06, -0.18, 0.04, 0.04], [0, 0.03, -0.32, 0.045, 0.04], [0, 0.03, -0.42, 0.015, 0.015]], 8), coat("#6b4f38")); const h = join(b, 0, 0.5, 0.08); put(h, loft([[0, -0.02, -0.07, 0.06, 0.06], [0, 0.01, 0, 0.086, 0.078], [0, -0.015, 0.09, 0.052, 0.05], [0, -0.02, 0.125, 0.034, 0.032]], 12), f); const cap = put(h, Ball(0.062, 8), coat("#3a2f28"), 0, 0.045, 0.005); cap.scale.set(1.05, 0.7, 1.3); put(h, Ball(0.018, 6), BLACK, 0, -0.002, 0.15); eyes(h, 0.066, 0.024, 0.045, 0.013);
            for (const s of [-1, 1]) { put(h, Ball(0.024, 6), f, s * 0.072, 0.05, -0.03); put(b, loft([[s * 0.1, 0.35, 0.08, 0.032, 0.032], [s * 0.08, 0.26, 0.15, 0.024, 0.024], [s * 0.05, 0.25, 0.18, 0.02, 0.02]], 7, 3), f); put(b, loft([[s * 0.11, 0.09, 0, 0.06, 0.07], [s * 0.1, 0.02, 0.13, 0.03, 0.02]], 7, 3), coat("#4a382b")); } b.scale.setScalar(1.15);
            return {g, tick(t, dt, d) { h.rotation.y = Math.sin(Math.floor(t * 0.9) * 2.7) * 0.8; b.rotation.x = d < 7 ? -0.08 : 0; h.rotation.x = d < 7 ? -0.2 : 0; }, near: 9, cue: "marmot"};
        },
        owl() {
            const g = G(), f = coat("#7b6652", "#c9b79c", {grain: 34}), snag = put(g, loft([[0, -0.3, 0, 0.34, 0.34], [0.03, 1.2, 0, 0.24, 0.24], [-0.04, 2.5, 0.02, 0.2, 0.2], [0.02, 3.0, 0, 0.12, 0.14]], 10), solid("#6b5138", {wood: 1, moss: 1})); put(g, loft([[0, 2.3, 0, 0.08, 0.08], [0.45, 2.42, 0.1, 0.065, 0.065], [0.95, 2.4, 0.14, 0.03, 0.03]], 8), solid("#5b452f", {wood: 1, moss: 1}));
            const b = join(g, 0.55, 2.46, 0.12); put(b, loft([[0, 0.02, -0.1, 0.06, 0.04], [0, 0.12, -0.03, 0.13, 0.12], [0, 0.28, 0, 0.145, 0.135], [0, 0.4, 0, 0.1, 0.1]], 12), f); for (let i = 0; i < 7; i++) put(b, loft([[(i % 2 ? 0.05 : -0.04), 0.31 - i * 0.032, 0.13, 0.008, 0.005], [(i % 2 ? 0.045 : -0.045), 0.25 - i * 0.032, 0.125, 0.006, 0.004]], 5, 2), coat("#54402f")); for (const s of [-1, 1]) put(b, loft([[s * 0.12, 0.36, -0.01, 0.03, 0.08], [s * 0.145, 0.2, -0.04, 0.03, 0.09], [s * 0.08, 0.0, -0.1, 0.015, 0.03]], 8), coat("#5f4c3b", "#8f7a61")); put(b, loft([[0, 0.06, -0.1, 0.07, 0.02], [0, -0.14, -0.13, 0.06, 0.012]], 8, 2), f);
            const h = join(b, 0, 0.45, 0.01); put(h, loft([[0, -0.07, 0, 0.1, 0.1], [0, 0.02, 0, 0.138, 0.125], [0, 0.11, -0.01, 0.07, 0.07]], 14), f); for (const s of [-1, 1]) { const q = put(h, Ball(0.068, 12), coat("#cbbba3", "#b8a68c", {grain: 60}), s * 0.052, 0.02, 0.09); q.scale.z = 0.42; put(h, Ball(0.026, 10), BLACK, s * 0.05, 0.03, 0.112); put(h, Ball(0.007, 5), solid("#fff6da", {glow: 0.8}), s * 0.05 + 0.009, 0.04, 0.134); } put(h, loft([[0, 0.012, 0.115, 0.014, 0.012], [0, -0.03, 0.135, 0.004, 0.004]], 6, 2), coat("#d9a93f")); b.scale.setScalar(1.45);
            return {g, tick(t, dt, d, s, eye) { const want = d < 14 ? clamp(wrap(Math.atan2(eye.x - g.position.x, eye.z - g.position.z) - g.rotation.y), -2.2, 2.2) : Math.sin(Math.floor(t * 0.3) * 2.1) * 1.4; h.rotation.y += (want - h.rotation.y) * (1 - Math.exp(-dt * 3)); h.rotation.z = d < 9 ? 0.25 * Math.sin(t * 0.8) : 0; }, near: 22, cue: "owl"};
        },
        heron() {
            const g = G(), gray = coat("#7c8fa3", "#a9b4bd"), pale = coat("#d8dad6", "#eceae2"), b = join(g, 0, 0.78, 0); b.rotation.x = -0.35; put(b, loft([[0, -0.02, -0.42, 0.02, 0.016], [0, 0, -0.24, 0.1, 0.1], [0, 0.02, 0, 0.13, 0.14], [0, 0.05, 0.2, 0.07, 0.08]], 12), gray);
            const legs = [-1, 1].map(s => { const l = join(g, s * 0.055, 0.78, 0.0); put(l, loft([[0, 0, 0, 0.026, 0.026], [0, -0.36, -0.03, 0.012, 0.012], [0, -0.4, -0.03, 0.016, 0.016], [0, -0.95, 0.02, 0.01, 0.01]], 6, 2), coat("#6d6748")); return l; });
            const n = join(g, 0, 0.9, 0.17); put(n, loft([[0, -0.04, -0.06, 0.06, 0.06], [0, 0.06, 0.1, 0.038, 0.042], [0, 0.24, 0.1, 0.03, 0.034], [0, 0.4, 0.02, 0.028, 0.03], [0, 0.56, 0.03, 0.026, 0.028], [0, 0.64, 0.09, 0.03, 0.03]], 10), pale); const h = join(n, 0, 0.66, 0.11); put(h, loft([[0, 0, -0.06, 0.026, 0.026], [0, 0.004, 0, 0.038, 0.037], [0, -0.004, 0.07, 0.022, 0.024]], 10), pale); put(h, loft([[0, 0.028, 0.02, 0.03, 0.013], [0, 0.03, -0.06, 0.022, 0.011], [0, 0.0, -0.2, 0.004, 0.004]], 8), BLACK); put(h, loft([[0, -0.004, 0.07, 0.018, 0.02], [0, -0.014, 0.18, 0.01, 0.01], [0, -0.022, 0.29, 0.002, 0.002]], 8, 3), coat("#d4a53e")); for (const s of [-1, 1]) put(h, Ball(0.008, 6), solid("#e8c33c"), s * 0.034, 0.01, 0.03);
            const w = wings(g, 0.9, 0, 0.98, 0.42, coat("#5f7186", "#8897a6")); g.scale.setScalar(1.3); let fly = 0, gone = 0;
            return {g, tick(t, dt, d, s) {
                if (!fly && d < 8.5) { fly = 0.001; kit.cue("heron"); } if (fly) { fly += dt; if (fly > 12) { gone = 1; g.visible = false; if (d > 45) { fly = gone = 0; g.visible = true; } } }
                const up = smooth(0, 0.5, fly); w.forEach((q, i) => { q.visible = fly > 0; q.rotation.z = (i ? 1 : -1) * (Math.sin(fly * 7.5) * 0.62 + 0.12) * up; }); b.rotation.x = lerp(-0.35, 0, up); legs.forEach(l => { l.rotation.x = up * 1.45; }); n.rotation.x = fly ? up * 0.5 : Math.max(0, Math.sin(t * 0.35) - 0.82) * 5; n.scale.y = 1 - up * 0.45;
                const f = Math.max(0, fly - 0.35), a = s.face + 0.25 * f; g.position.set(s.pos.x + Math.sin(a) * f * 5.2 * up, s.pos.y + f * 1.55, s.pos.z + Math.cos(a) * f * 2.0 - 0.0 * f); g.rotation.y = fly ? lerp(s.face, Math.PI / 2, up) : s.face; if (fly) g.position.set(s.pos.x + f * 5.6, s.pos.y + f * 1.5, riverZ(s.pos.x + f * 5.6) - 11 * Math.exp(-f * 0.5)); }};
        },
        eagle() {
            const g = G(), b = join(g, 0, 0, 0), dark = coat("#3f2e22", "#33251c"), white = coat("#f4f1e8", "#e2ddcf"); put(b, loft([[0, 0, -0.4, 0.07, 0.04], [0, 0, -0.2, 0.12, 0.11], [0, 0, 0.1, 0.14, 0.14], [0, 0.02, 0.32, 0.085, 0.09]], 12), dark); put(b, loft([[0, 0.02, 0.28, 0.085, 0.09], [0, 0.04, 0.42, 0.08, 0.08], [0, 0.03, 0.52, 0.05, 0.052]], 10), white); put(b, loft([[0, 0.02, 0.52, 0.034, 0.038], [0, 0.0, 0.61, 0.02, 0.026], [0, -0.045, 0.64, 0.004, 0.006]], 8, 3), solid("#e6b02e"));
            const tl = new THREE.Shape(); tl.moveTo(0, 0); tl.lineTo(-0.2, -0.4); tl.quadraticCurveTo(0, -0.48, 0.2, -0.4); const tg = new THREE.ShapeGeometry(tl); tg.rotateX(Math.PI / 2); put(b, tg, white, 0, 0.01, -0.32); const w = wings(b, 0.05, 0.06, 1.2, 0.56, dark, 5); g.scale.setScalar(1.7);
            return {g, always: true, tick(t, dt, d, s) { const a = -t * 0.2, r = 24; g.position.set(s.pos.x + Math.cos(a) * r * 1.5, 13 + Math.sin(t * 0.13) * 3, s.pos.z + Math.sin(a) * r * 0.55); g.rotation.y = Math.atan2(Math.sin(a) * 1.5, -Math.cos(a) * 0.55); const flap = smooth(0.55, 0.8, Math.sin(t * 0.55)); w.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (0.1 + flap * Math.sin(t * 6.5) * 0.5); }); b.rotation.z = 0.28; s.live = g.position; }, near: 60, cue: "eagle"};
        },
        otter() {
            const g = G(), f = coat("#5a4130", "#a88a6b", {grain: 50}), pod = [0, 1, 2].map(i => { const o = join(g, 0, 0, 0), b = join(o, 0, 0, 0); put(b, loft([[0, -0.05, -0.55, 0.04, 0.035], [0, 0.0, -0.3, 0.12, 0.1], [0, 0.04, 0, 0.14, 0.12], [0, 0.03, 0.26, 0.1, 0.09], [0, 0.09, 0.42, 0.075, 0.07]], 12), f); const tail = join(b, 0, -0.04, -0.52); put(tail, loft([[0, 0, 0, 0.045, 0.035], [0, -0.01, -0.22, 0.032, 0.024], [0, -0.02, -0.48, 0.006, 0.006]], 8), f); const h = join(b, 0, 0.13, 0.46); put(h, loft([[0, 0, -0.07, 0.065, 0.06], [0, 0.015, 0, 0.088, 0.075], [0, 0, 0.09, 0.06, 0.048], [0, -0.005, 0.12, 0.036, 0.03]], 12), f); put(h, Ball(0.02, 6), BLACK, 0, 0.018, 0.145); eyes(h, 0.056, 0.045, 0.05, 0.013); for (const s of [-1, 1]) { put(h, Ball(0.022, 6), f, s * 0.074, 0.048, -0.03); const m = put(h, Ball(0.034, 8), coat("#b89c7e"), s * 0.022, -0.008, 0.11); m.scale.z = 0.8; } return {o, b, tail, h, i}; }); pod[2].o.scale.setScalar(0.72);
            g.scale.setScalar(1.15);
            return {g, tick(t, dt, d, s) { g.position.set(0, 0, 0); g.rotation.y = 0; pod.forEach(p => { const a = t * 0.34 + p.i * 0.55, x = s.pos.x + Math.sin(a) * 9, o = Math.sin(a * 2 + 0.4) * 3.2 - 1; const x2 = s.pos.x + Math.sin(a + 0.05) * 9, o2 = Math.sin(a * 2 + 0.5) * 3.2 - 1, dive = Math.sin(t * 1.5 + p.i * 2.1); p.o.position.set(x / 1.15, (WATER - 0.03 + Math.max(-0.6, dive > 0.72 ? -(dive - 0.72) * 2.2 : Math.sin(t * 3 + p.i) * 0.025)) / 1.15, (riverZ(x) + o) / 1.15); p.o.rotation.y = Math.atan2(x2 - x, riverZ(x2) + o2 - riverZ(x) - o); p.b.rotation.x = dive > 0.6 ? (dive - 0.6) * 1.5 : Math.sin(t * 3 + p.i) * 0.06; p.tail.rotation.y = Math.sin(t * 5 + p.i) * 0.5; p.h.rotation.y = Math.sin(t * 1.1 + p.i * 2) * 0.5; if (!p.i) { s.live = V(x, WATER, riverZ(x) + o); s.under = dive > 0.7; } }); }};
        },
        salmon() {
            const g = G(), f = coat("#6f7f78", "#e2dcd0", {grain: 44}), fish = [0, 1, 2].map(i => { const o = join(g, 0, -9, 0), tail = new THREE.Shape(); put(o, loft([[0, 0, -0.42, 0.016, 0.04], [0, 0, -0.22, 0.05, 0.095], [0, 0.005, 0.05, 0.074, 0.135], [0, 0, 0.28, 0.056, 0.1], [0, -0.01, 0.42, 0.024, 0.036]], 12), f); tail.moveTo(0, 0); tail.lineTo(-0.16, 0.14); tail.lineTo(-0.1, 0); tail.lineTo(-0.16, -0.14); const q = new THREE.ShapeGeometry(tail); q.rotateY(-Math.PI / 2); const tm = put(o, q, coat("#59665f"), 0, 0, -0.4); put(o, loft([[0, 0.1, 0.08, 0.008, 0.07], [0, 0.17, -0.02, 0.004, 0.04]], 6, 2), coat("#59665f")); for (const s of [-1, 1]) put(o, Ball(0.013, 6), BLACK, s * 0.042, 0.02, 0.33); const ring = put(g, new THREE.RingGeometry(0.75, 1, 28).rotateX(-Math.PI / 2), foam, 0, -9, 0); return {o, tm, ring, t0: -i * 1.7, i}; });
            return {g, tick(t, dt, d, s, eye) { g.position.set(0, 0, 0); g.rotation.y = 0; s.under = true; if (kit.calm) return; fish.forEach(p => { const age = t - p.t0; if (age > 4.4) { p.t0 = t + p.i * 0.45; const near = Math.abs(eye.z - riverZ(eye.x)) < 34 && Math.abs(eye.x + 60) > 9; p.x = near ? clamp(eye.x + (Math.random() * 24 - 8) * (kit.heading() < 0 ? -1 : 1), -130, 130) : s.pos.x + Math.random() * 16 - 8; p.off = Math.random() * 8 - 3; p.dir = -1; } if (p.x === undefined) return; const a = t - p.t0, k = a / 1.05, up = k > 0 && k < 1; p.o.visible = up; const x = p.x + p.dir * k * 2.3; p.o.position.set(x, WATER - 0.2 + Math.sin(k * Math.PI) * 1.35, riverZ(p.x) + p.off); p.o.rotation.set(0, Math.PI / 2 * p.dir, 0); p.o.rotateX(-Math.cos(k * Math.PI) * 0.95); p.tm.rotation.y = Math.sin(a * 26) * 0.5; const r = k < 1 ? a : a - 1.05; p.ring.position.set(k < 1 ? p.x : p.x + p.dir * 2.3, WATER + 0.02, riverZ(p.x) + p.off); p.ring.scale.setScalar(0.15 + r * 1.2); p.ring.visible = r > 0 && r < 1.4; if (k > 1 && !p.sp) { p.sp = 1; if (d < 30) kit.cue("splash"); } if (k < 1) p.sp = 0; if (up && k > 0.2) { s.live = p.o.position; s.under = false; } }); }};
        },
        loon() {
            const g = G(), blk = coat("#1b1f24", "#e9e6dc"), make = () => { const o = join(g, 0, 0, 0); put(o, loft([[0, 0.05, -0.42, 0.03, 0.03], [0, 0.05, -0.25, 0.13, 0.1], [0, 0.04, 0, 0.18, 0.14], [0, 0.04, 0.24, 0.1, 0.1]], 12), coat("#1b1f24", "#e9e6dc", {spots: 16})); const n = join(o, 0, 0.08, 0.22); put(n, loft([[0, -0.04, -0.02, 0.07, 0.07], [0, 0.1, 0.05, 0.048, 0.05], [0, 0.22, 0.06, 0.044, 0.046]], 10), coat("#14201f")); for (let i = 0; i < 2; i++) put(n, loft([[0, 0.085 + i * 0.026, 0.045, 0.0535, 0.056], [0, 0.098 + i * 0.026, 0.05, 0.0535, 0.056]], 14, 1), coat("#ece9e0")); put(n, loft([[0, 0.25, 0, 0.034, 0.034], [0, 0.265, 0.07, 0.05, 0.046], [0, 0.25, 0.14, 0.022, 0.024]], 10), coat("#14201f")); put(n, loft([[0, 0.252, 0.14, 0.015, 0.018], [0, 0.246, 0.29, 0.002, 0.002]], 7, 2), BLACK); for (const s of [-1, 1]) put(n, Ball(0.011, 6), solid("#c8322a", {glow: 0.5}), s * 0.043, 0.275, 0.09); return {o, n}; }, pair = [make(), make()]; pair[1].o.scale.setScalar(0.94); g.scale.setScalar(1.5);
            return {g, tick(t, dt, d, s) { const a = t * 0.045, x = LAKE.x - 6 + Math.cos(a) * 7, z = LAKE.z + 2 + Math.sin(a) * 6.5; g.position.set(x, LAKE.y - 0.02 + Math.sin(t * 1.1) * 0.015, z); g.rotation.y = Math.atan2(-Math.sin(a) * 7, Math.cos(a) * 6.5); pair[1].o.position.set(-0.75, 0, -0.75); pair.forEach((p, i) => { p.n.rotation.y = Math.sin(t * 0.5 + i * 2) * 0.6; }); s.live = g.position; }, near: 60, cue: "loon"};
        },
    };
    const foam = mat(`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vW;void main(){gl_FragColor=vec4((uAmb+uSunCol*.5)*vec3(.95,1.,1.),.5);}`, {transparent: true, depthWrite: false, side: THREE.DoubleSide});

    const list = SPECIES.map(s => {
        const a = M[s.id](); a.s = s; s.pos = kit.spots[s.id].pos; s.face = kit.spots[s.id].face; s.across = kit.spots[s.id].across; s.live = s.pos; s.seen = s.view = false; s.top = clamp(new THREE.Box3().setFromObject(a.g).max.y, 0.2, 3.2) + 0.12; s.at = V();
        a.g.position.copy(s.pos); a.g.rotation.y = s.face; scene.add(a.g); return a;
    });

    // butterflies over the flowers, in daylight only
    {
        const n = small ? 60 : 130, q = new THREE.InstancedBufferGeometry(), home = [], look = [];
        q.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.5, 1, 0, -0.75, 0.85, 0, 0.15, 0, 0, 0.1, 0.7, 0, 0.7, 0, 0, -0.5, -1, 0, -0.75, -0.85, 0, 0.15, 0, 0, 0.1, -0.7, 0, 0.7], 3)); q.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 5, 7, 6, 5, 8, 7, 8, 9, 7]);
        for (let i = 0; i < n; i++) { const c = kit.camps[i % kit.camps.length], a = R(0, TAU), d = R(3, 13), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; home.push(x, ground(x, z) + R(0.5, 1.5), z, R(0, 60)); const k = i % 4; look.push(...[[0.95, 0.62, 0.2], [0.62, 0.72, 0.95], [0.97, 0.94, 0.78], [0.95, 0.83, 0.3]][k], R(0.045, 0.085)); }
        q.setAttribute("home", new THREE.InstancedBufferAttribute(new Float32Array(home), 4)); q.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(look), 4)); q.instanceCount = n;
        const m = new THREE.Mesh(q, mat(`attribute vec4 home,look;varying vec3 vC,vW,vP;void main(){float t=uTime*.7+home.w;vec3 c=home.xyz+vec3(sin(t)*1.6+sin(t*2.3)*.5,sin(t*1.7)*.35+sin(t*5.1)*.08,cos(t*.8)*1.6);float h=t*.9+sin(t*1.3);float f=sin(uTime*5.+home.w*7.)*.8;
            vec3 p=position*look.w;p=vec3(p.x*cos(f),abs(position.x)*look.w*sin(f),p.z);p.xz=mat2(cos(h),-sin(h),sin(h),cos(h))*p.xz;vec3 w=c+p;vC=look.rgb;vW=w;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(uSunCol.r<.55)gl_Position=vec4(9.);}`, `
            varying vec3 vC,vW,vP;void main(){vec3 c=mix(vC,vec3(.14,.11,.1),smoothstep(.62,.86,abs(vP.x)));gl_FragColor=vec4(air(c*(uAmb+uSunCol*.6),vW),1.);}`, {side: THREE.DoubleSide})); m.frustumCulled = false; scene.add(m);
    }

    const p = V(), cued = {};
    return {
        list,
        // Moves every animal that is close enough to matter, and notes which ones are in view (s.view), how far off (s.far) and where on screen (s.at).
        update(t, dt, eye, camera, watching) {
            for (const a of list) {
                const s = a.s, d = p.copy(s.live).setY(eye.y).distanceTo(eye), close = d < (a.always ? 190 : 95); a.g.visible = close; const was = s.view; s.view = false; if (!close) continue;
                a.tick(t, dt, d, s, eye);
                if (a.cue && watching && d < a.near && t - (cued[s.id] ?? -60) > 24) { cued[s.id] = t; kit.cue(a.cue); }
                if (!watching || s.under || d > s.range * (was ? 1.2 : 1)) continue;              // a little slack, so a label never flickers at the edge
                s.far = d; s.at.copy(s.live); s.at.y += 0.3; s.at.project(camera); const edge = was ? 0.97 : 0.82, inside = s.at.z < 1 && Math.abs(s.at.x) < edge && s.at.y < 0.9 && s.at.y > (was ? -0.8 : -0.58);
                if (inside) { s.view = true; s.at.copy(s.live); s.at.y += s.top; s.at.project(camera); }
            }
        },
    };
}
return {SPECIES, build};
})();
