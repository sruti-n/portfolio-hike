// The 3D hike. Everything you see is drawn by this file: no photos, models or textures to load.
// Project content comes from content.js, so the campsites always match the 2D map.
(() => {

// ---------------------------------------------------------------- EDIT: the route
// Each stop opens the section of the same id in content.js.
// near: where on the map it sits. side: which side of the trail (1 = right, -1 = left). day: 0 is dawn, 1 is night.
const STOPS = [
    {id: "research",    near: [30, 172],   side: 1,  day: 0.12, tent: "#c9782f"},
    {id: "engineering", near: [-30, 98],   side: -1, day: 0.24, tent: "#3f7f8c"},
    {id: "craft",       near: [-26, -38],  side: -1, day: 0.38, tent: "#a8493a"},
    {id: "writing",     near: [34, -5],    side: 1,  day: 0.50, tent: "#d9b55a"},
    {id: "photography", near: [86, -50],   side: 1,  day: 0.62, tent: "#5f7d4f"},
    {id: "kuchipudi",   near: [-34, -124], side: -1, day: 0.74, tent: "#b3362f"},
];
const TRAIL = [[0,250],[-12,222],[8,196],[30,172],[22,140],[-8,120],[-30,98],[-30,72],[-46,54],[-60,37],[-60,14],[-60,-9],
    [-50,-28],[-26,-38],[2,-16],[34,-5],[64,-8],[84,-24],[86,-50],[66,-82],[32,-100],[0,-114],[-34,-124],[-60,-142],[-58,-168],
    [-32,-184],[0,-176],[24,-190],[16,-210],[0,-213],
    [-22,-217],[-46,-230],[-52,-250],[-39,-263],[-27,-270]];
const HELIPAD = [-59, -166];
const SUMMIT = [0, -215];
const LAKE = {x: 4, z: -272, rx: 27, rz: 20, y: 58};
const WALK_END = 0.93;            // after this point you stand at the lake and night falls

// ---------------------------------------------------------------- setup
const $ = id => document.getElementById(id);
const canvas = $("world"), body = document.body;
body.classList.add("intro");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = Math.min(innerWidth, innerHeight) < 600;
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: "high-performance"}); }
catch (e) { $("start").textContent = "This browser can't show the hike"; return; }
THREE.ColorManagement.enabled = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 4000);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = h => new THREE.Color(h);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 20261217;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a, b) => a + (b - a) * rnd();
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3) * 0.17;

// ---------------------------------------------------------------- shared light and air
const U = {
    uSun: {value: V(0, 1, 0)}, uSunCol: {value: C(0)}, uAmb: {value: C(0)}, uFog: {value: C(0)}, uGlow: {value: C(0)},
    uZen: {value: C(0)}, uHor: {value: C(0)}, uDens: {value: 0.005}, uTime: {value: 0}, uNight: {value: 0},
    uLamp: {value: new THREE.Vector4(0, 0, 0, 0)}, uAir: {value: 1}, uMist: {value: 0}, uRush: {value: 0}, uBoat: {value: new THREE.Vector4(0, 0, 0, 0)},
};
const AIR = `
uniform vec3 uSun,uSunCol,uAmb,uFog,uGlow,uZen,uHor; uniform float uDens,uTime,uNight,uAir,uRush,uMist; uniform vec4 uLamp,uBoat;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.1+7.)*.28+n2(p*4.3+3.)*.17;}
vec3 lampAt(vec3 w){vec3 d=w-uLamp.xyz;return vec3(1.,.52,.2)*uLamp.w/(1.+dot(d,d)*.07);}
vec3 air(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d);d/=L;
  float low=exp(-max(w.y-3.,0.)*.045);float f=(1.-exp(-L*uDens*(.4+1.2*low)))*uAir;
  f=max(f,max(uRush*.42,1.-exp(-L*uMist*uMist*.45)));return mix(c,mix(uFog,uGlow,pow(max(dot(d,uSun),0.),5.)*.75),clamp(f,0.,1.));}
`;
const mat = (vertexShader, fragmentShader, extra = {}) => {
    const {uniforms = {}, ...rest} = extra;
    return new THREE.ShaderMaterial({uniforms: {...U, ...uniforms}, vertexShader: AIR + vertexShader, fragmentShader: AIR + fragmentShader, ...rest});
};

// dawn mist, soft midday, golden hour, sunset, dusk, night
const DAY = [
    // day  zenith     horizon    sun        ambient    fog        glow       density sunHeight
    [0.00, "#86a3ae", "#dde2da", "#f5dcb4", "#95a8a3", "#c9d3cd", "#f4e6c8", 0.0230, 0.22],
    [0.18, "#7ba0b2", "#e2e7de", "#fbe9c6", "#9db0a8", "#cbd7d1", "#f6ecd0", 0.0130, 0.45],
    [0.42, "#5f95b8", "#dce8e8", "#fff3d6", "#a6b8b2", "#bdd0d2", "#eef0e2", 0.0062, 0.85],
    [0.60, "#5a8db2", "#f0dcb2", "#ffd58f", "#a2aa98", "#d0cdb4", "#ffe0a0", 0.0056, 0.42],
    [0.73, "#4a6796", "#f7a763", "#ff9c50", "#8f8482", "#d39f80", "#ffb060", 0.0042, 0.12],
    [0.81, "#34406f", "#ef7650", "#f2683f", "#6d6478", "#a1707a", "#ff8048", 0.0040, 0.02],
    [0.89, "#172046", "#8a5573", "#4d3f66", "#3f4364", "#414468", "#8c5570", 0.0034, -0.12],
    [1.00, "#060a1c", "#1c2947", "#2a3a5e", "#25304d", "#141f35", "#1c2a48", 0.0030, -0.30],
].map(r => [r[0], ...r.slice(1, 7).map(C), r[7], r[8]]);
function setDay(d) {
    let i = 0; while (i < DAY.length - 2 && d > DAY[i + 1][0]) i++;
    const a = DAY[i], b = DAY[i + 1], t = clamp((d - a[0]) / (b[0] - a[0]));
    [U.uZen, U.uHor, U.uSunCol, U.uAmb, U.uFog, U.uGlow].forEach((u, k) => u.value.lerpColors(a[k + 1], b[k + 1], t));
    U.uDens.value = lerp(a[7], b[7], t);
    const el = lerp(a[8], b[8], t), az = lerp(1.15, -1.75, smooth(0, 0.8, d));   // east, round the south, setting in the west
    U.uSun.value.set(Math.sin(az), el, Math.cos(az) * 0.8).normalize();
    U.uNight.value = smooth(0.84, 1, d);
    body.classList.toggle("dark", d > 0.79);
}

// ---------------------------------------------------------------- land
const riverZ = x => 14 + 16 * Math.sin(x / 52) ;
const WATER = -0.9, DECK = 2.6;
const shore = (x, z) => { const a = Math.atan2(z - LAKE.z, x - LAKE.x); return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); };   // 1 = waterline
function raw(x, z) {
    let h = 2.2 + fbm(x / 46 + 9, z / 46) * 8;
    const r = Math.hypot(x - SUMMIT[0], (z - SUMMIT[1]) * 0.95);
    h += 88 * Math.pow(clamp(1 - r / 158), 1.28) * (0.9 + 0.2 * fbm(x / 22, z / 22));
    h += smooth(130, 340, Math.abs(x)) * (26 + 70 * fbm(x / 90 + 2, z / 90)) + smooth(262, 380, z) * 46 * fbm(x / 70, z / 70);
    const e = shore(x, z); if (e < 2.5) h = lerp(LAKE.y + clamp((e - 1) * 7, -4, 1.3) + (e > 1.2 ? fbm(x / 9, z / 9) * 0.9 * smooth(1.2, 1.6, e) : 0), h, smooth(1.5, 2.5, e));
    const d = Math.abs(z - riverZ(x));
    return lerp(-3.4, h, smooth(7, 24, d));
}
const curve = new THREE.CatmullRomCurve3(TRAIL.map(p => V(p[0], 0, p[1])), false, "centripetal");
const N = 1000, K = 800 / curve.getLength(), path = curve.getSpacedPoints(N);
const onBridge = p => Math.abs(p.z - riverZ(p.x)) < 20;
{
    let y = path.map(p => Math.max(raw(p.x, p.z), 1.2));
    for (let k = 0; k < 60; k++) y = y.map((v, i) => (y[Math.max(0, i - 4)] + v * 2 + y[Math.min(N, i + 4)]) / 4);
    path.forEach((p, i) => { p.y = y[i]; });
    path.forEach(p => { const b = 1 - smooth(17, 27, Math.abs(p.z - riverZ(p.x))); if (p.x < -50 && p.z < 45 && p.z > -15) p.y = lerp(p.y, DECK, b); });
}
const at = f => { const i = clamp(f) * N, k = Math.min(N - 1, Math.floor(i)); return path[k].clone().lerp(path[k + 1], i - k); };
const nearest = ([x, z]) => { let b = 0, bd = 1e9; path.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return b / N; };
STOPS.forEach(s => {
    s.f = nearest(s.near);
    const p = at(s.f), q = at(s.f + 0.004), dir = q.sub(p).setY(0).normalize();
    s.pos = p.clone().add(V(-dir.z, 0, dir.x).multiplyScalar(s.side * 8)); s.pos.y = p.y;
    s.face = Math.atan2(p.x - s.pos.x, p.z - s.pos.z);       // turns the camp toward the trail
    s.P = Math.max(0, s.f - 0.0095 * K) * WALK_END;
});
const padF = nearest(HELIPAD), pad = (() => { const p = at(padF), q = at(padF + 0.004).sub(p).normalize(); const c = p.clone().add(V(q.z, 0, -q.x).multiplyScalar(11)); c.y = p.y; return c; })();
const topF = nearest([0, -213]);
const summitCamp = {id: "center", side: -1, tent: "#4d6f95", pos: V(-2.4, at(topF).y - 2.1, -201), face: Math.atan2(2.4, -12)};
const flats = [...STOPS.map(s => s.pos), pad, summitCamp.pos];
// the boat launch, between Craft and Writing
const launchF = nearest([4, -14]), launchX = 8, launchP = (launchF - 0.004 * K) * WALK_END;
const spots = {}, clearings = [], clear = (c, reach) => clearings.push({x: c.x, z: c.z, reach});                            // where each animal lives, kept clear of trees so it can be seen
HikeWildlife.SPECIES.forEach(s => {
    if (s.river) { const [x, o] = s.river; spots[s.id] = {pos: V(x, WATER, riverZ(x) + o), face: Math.PI / 2}; return; }
    if (s.lake) { spots[s.id] = {pos: V(LAKE.x + LAKE.rx * s.lake[0], LAKE.y, LAKE.z + LAKE.rz * s.lake[1]), face: 0}; return; }
    const p = at(s.near), d = at(s.near + 0.004).sub(p).setY(0).normalize(), n = V(-d.z, 0, d.x).multiplyScalar(s.side);
    const pos = p.clone().addScaledVector(n, s.off), back = Math.atan2(-d.x, -d.z), face = back + s.side * -0.9;      // three-quarter view toward you
    spots[s.id] = {pos, face, across: p.clone().addScaledVector(n, -s.off - 1.5)}; if (s.id === "goat" || s.id === "marmot") return;
    const big = s.off > 3; clear(pos, big ? 2.6 : 5.6); if (big) for (const back of [0.008, 0.016, 0.026]) for (let i = 1; i < 5; i++) clear(at(s.near - back).lerp(pos, i / 5), 5.4); else clear(at(s.near - 0.006).lerp(pos, 0.6), 5.8);
});
for (let z = -28; z < -12; z += 4) clear(V(launchX, 0, riverZ(launchX) + z), 2.5);

const SIZE = 780, SEG = 300, G0x = -SIZE / 2, G0z = -SIZE / 2 + 10, CELL = SIZE / SEG, GW = SEG + 1;
const H = new Float32Array(GW * GW), D = new Float32Array(GW * GW).fill(999), DH = new Float32Array(GW * GW);
path.forEach(p => {                                          // distance to the trail, only where it matters
    const ci = Math.round((p.x - G0x) / CELL), cj = Math.round((p.z - G0z) / CELL), r = 13;
    for (let j = Math.max(0, cj - r); j <= Math.min(SEG, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(SEG, ci + r); i++) {
        const d = Math.hypot(G0x + i * CELL - p.x, G0z + j * CELL - p.z), k = j * GW + i;
        if (d < D[k]) { D[k] = d; DH[k] = p.y; }
    }
});
for (let j = 0; j < GW; j++) for (let i = 0; i < GW; i++) {
    const x = G0x + i * CELL, z = G0z + j * CELL, k = j * GW + i;
    let h = raw(x, z);
    const gap = x < -50 && Math.abs(z - riverZ(x)) < 21;     // the bridge crosses here, so leave the river alone
    if (!gap) h = lerp(h, lerp(DH[k] - 0.12, h, smooth(2.5, 15, D[k])), smooth(1.02, 1.25, shore(x, z)));
    flats.forEach(c => { const d = Math.hypot(x - c.x, z - c.z); if (d < 19) h = lerp(c.y - 0.08, h, Math.max(smooth(8.5, 19, d), smooth(13.5, 9.5, Math.abs(z - riverZ(x))))); });
    H[k] = h;
}
function grid(A, x, z) {
    const u = clamp((x - G0x) / CELL, 0, SEG - 0.001), v = clamp((z - G0z) / CELL, 0, SEG - 0.001), i = Math.floor(u), j = Math.floor(v), k = j * GW + i;
    return lerp(lerp(A[k], A[k + 1], u - i), lerp(A[k + GW], A[k + GW + 1], u - i), v - j);
}
const ground = (x, z) => grid(H, x, z), trailDist = (x, z) => grid(D, x, z);
const campDist = (x, z) => Math.min(...flats.map(c => Math.hypot(x - c.x, z - c.z)), ...clearings.map(c => Math.hypot(x - c.x, z - c.z) + c.reach));
Object.values(spots).forEach(s => { if (s.pos.y !== LAKE.y && s.pos.y !== WATER) s.pos.y = ground(s.pos.x, s.pos.z); });

// a top-down map that the ground shader reads: red = dirt trail, green = shade under trees
const MAP = 2048, mapCv = Object.assign(document.createElement("canvas"), {width: MAP, height: MAP}), mg = mapCv.getContext("2d");
const mx = x => (x - G0x) / SIZE * MAP, mz = z => (z - G0z) / SIZE * MAP;
mg.fillStyle = "#000"; mg.fillRect(0, 0, MAP, MAP); mg.globalCompositeOperation = "lighter";
function blob(x, z, r, rgb, a) {
    const g = mg.createRadialGradient(mx(x), mz(z), 0, mx(x), mz(z), r / SIZE * MAP);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`); g.addColorStop(1, `rgba(${rgb},0)`);
    mg.fillStyle = g; mg.fillRect(mx(x) - r * 3, mz(z) - r * 3, r * 6, r * 6);
}
for (let i = 0; i < N; i += 1) { const p = path[i]; blob(p.x + R(-0.3, 0.3), p.z + R(-0.3, 0.3), R(1.7, 2.3), "255,0,0", 0.5); }
flats.forEach(c => blob(c.x, c.z, 9, "255,0,0", 0.75));
{ const a = at(launchF), b = V(launchX, 0, riverZ(launchX) - 15); for (let i = 0; i <= 30; i++) { const q = a.clone().lerp(b, i / 30); blob(q.x + Math.sin(i * 0.3) * 0.5, q.z, 1.9, "255,0,0", 0.5); } }

const tint = (c, f) => C(c).multiplyScalar(f);
// ---------------------------------------------------------------- painted sprites
// Every plant is brushed onto a canvas once, then planted thousands of times.
function sheet(cols, rows, cell, painters, base) {
    const cv = Object.assign(document.createElement("canvas"), {width: cols * cell, height: rows * cell}), g = cv.getContext("2d");
    painters.forEach((fn, i) => {
        g.save(); g.beginPath(); g.rect((i % cols) * cell, Math.floor(i / cols) * cell, cell, cell); g.clip();
        g.translate((i % cols) * cell, Math.floor(i / cols) * cell); g.lineCap = "round"; if (base) g.scale(cell / base, cell / base); fn(g, base || cell); g.restore();
    });
    const t = new THREE.CanvasTexture(cv); t.premultiplyAlpha = true; t.anisotropy = 4; return t;
}
const green = (l, warm = 0) => `rgb(${Math.round((52 + warm * 50) * l)},${Math.round((92 + warm * 18) * l)},${Math.round((70 - warm * 22) * l)})`;
function conifer(g, S, {top, bottom, width, droop, gaps, trunk = 9, warm = 0}) {
    const cx = S / 2;
    g.strokeStyle = "#3a2c22"; for (let y = S; y > top + 6; y -= 3) { g.lineWidth = Math.max(1, trunk * (y - top) / (S - top)); g.beginPath(); g.moveTo(cx, y); g.lineTo(cx + Math.sin(y * 0.02) * 1.5, y - 4); g.stroke(); }
    const layers = Math.round((bottom - top) / 5);
    for (let pass = 0; pass < 2; pass++) for (let k = layers; k >= 0; k--) {
        const t = k / layers, y = top + (bottom - top) * t;
        if (gaps && hash(k, 3 + top) < gaps) continue;
        const reach = (4 + width * Math.pow(t, 0.8)) * (0.6 + 0.55 * hash(k, 11 + width)), sag = droop * R(0.55, 1.35);
        for (const s of [-1, 1]) {
            const len = reach * R(0.82, 1.1) * (pass ? 0.86 : 1), n = Math.max(3, Math.round(len / 3.2));
            for (let i = 0; i <= n; i++) {
                const f = i / n, x = cx + s * len * f, yy = y + pass * 1.5 + len * sag * f * f * 1.2 - len * 0.12 * f + R(-1.5, 1.5);
                const light = (pass ? 1.02 : 0.52) * (0.72 + 0.5 * f) * (0.78 + 0.4 * (1 - t)) * (s < 0 ? 1.06 : 0.88) * R(0.82, 1.18);
                g.strokeStyle = green(light, warm); g.lineWidth = R(0.7, 1.5);
                for (let q = 0; q < 6; q++) { const l = R(3, 11) * (1 - 0.4 * f); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * l * R(-0.25, 0.95), yy + l * R(0.15, 1)); g.stroke(); }
            }
        }
    }
    g.strokeStyle = green(1); g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, top + 8); g.lineTo(cx + 1, top - 5); g.stroke();
}
const treeTex = sheet(3, 2, small ? 512 : 1024, [
    (g, S) => conifer(g, S, {top: 14, bottom: S - 34, width: 118, droop: 0.34, gaps: 0.05}),
    (g, S) => conifer(g, S, {top: 14, bottom: S - 70, width: 92, droop: 0.5, gaps: 0.1, warm: 0.15}),
    (g, S) => conifer(g, S, {top: 14, bottom: S - 18, width: 66, droop: 0.55, gaps: 0.04}),
    (g, S) => conifer(g, S, {top: 12, bottom: S - 150, width: 120, droop: 0.20, gaps: 0.22, trunk: 13}),
    (g, S) => conifer(g, S, {top: 12, bottom: S - 110, width: 128, droop: 0.34, gaps: 0.14, trunk: 12, warm: 0.2}),
    (g, S) => {                                               // vine maple, catching the light in the understory
        for (let k = 0; k < 7; k++) { g.strokeStyle = "#4a4636"; g.lineWidth = 5 - k * 0.4; g.beginPath(); g.moveTo(S / 2, S); g.quadraticCurveTo(S / 2 + (k - 3) * 12, S * 0.6, S / 2 + (k - 3) * 52, S * R(0.2, 0.42)); g.stroke(); }
        for (let i = 0; i < 4200; i++) {
            const a = R(0, 6.28), r = Math.sqrt(rnd()), x = S / 2 + Math.cos(a) * r * 210, y = S * 0.38 + Math.sin(a) * r * 150 + Math.sin(x * 0.04) * 14;
            if (fbm(x / 30, y / 17) < 0.47) continue;
            const l = R(0.75, 1.5) * (1.25 - y / S); g.fillStyle = `rgb(${104 * l | 0},${122 * l | 0},${54 * l | 0})`;
            g.beginPath(); g.ellipse(x, y, R(2.5, 5.5), R(1.5, 3.5), R(-0.5, 0.5), 0, 7); g.fill();
        }
    },
], 512);
function fern(g, S, n, spread, l0) {
    for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * spread + R(-0.08, 0.08), L = S * R(0.4, 0.52), light = l0 * R(0.7, 1.2);
        let x = S / 2 + R(-8, 8), y = S - 3, dx = Math.cos(a), dy = Math.sin(a);
        for (let i = 0; i < 26; i++) {
            const t = i / 26, st = L / 22; dy += 0.034 * (0.5 + Math.abs(dx)); x += dx * st; y += dy * st;
            const w = S * 0.062 * Math.sin(Math.PI * Math.pow(0.06 + t * 0.94, 0.7)) + 1, m = Math.hypot(dx, dy), nx = -dy / m, ny = dx / m;
            for (const s of [-1, 1]) {
                g.strokeStyle = `rgb(${62 * light * (0.6 + t * 0.6) | 0},${92 * light * (0.6 + t * 0.6) | 0},${48 * light | 0})`; g.lineWidth = 1.9;
                g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * nx * w + dx * 3, y + s * ny * w + 3); g.stroke();
            }
        }
    }
}
const tuft = (g, S, color, flowers) => {
    for (let k = 0; k < 70; k++) {
        const x = S / 2 + (rnd() + rnd() - 1) * S * 0.36, h = S * R(0.25, 0.66), b = R(-0.3, 0.3) * h, l = R(0.7, 1.2);
        g.strokeStyle = `rgb(${color.map(c => c * l | 0)})`; g.lineWidth = R(1.5, 3.4); g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * 0.6, x + b, S - h); g.stroke();
        if (flowers && k % 4 === 0) for (let i = 0; i < 13; i++) { const l2 = R(0.8, 1.15); g.fillStyle = `rgb(${flowers.map(c => c * l2 | 0)})`; g.beginPath(); g.arc(x + b + R(-5, 5) * (i / 13), S - h + i * 4.6 - 26, R(2.5, 5) * (0.5 + i / 18), 0, 7); g.fill(); }
    }
};
const plantTex = sheet(3, 2, 512, [
    (g, S) => fern(g, S, 12, 2.8, 0.95), (g, S) => fern(g, S, 15, 3.0, 1.15), (g, S) => tuft(g, S, [104, 124, 62]),
    (g, S) => tuft(g, S, [88, 120, 70], [112, 96, 190]), (g, S) => tuft(g, S, [96, 122, 62], [214, 84, 48]),
    (g, S) => { for (let i = 0; i < 420; i++) { const a = R(Math.PI, Math.PI * 2), r = Math.sqrt(rnd()), l = R(0.55, 1.25) * (0.75 + r * 0.4); g.fillStyle = `rgb(${46 * l | 0},${88 * l | 0},${50 * l | 0})`; g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * r * S * 0.44, S + Math.sin(a) * r * S * 0.58, R(5, 9), R(3, 5), R(-0.9, 0.9), 0, 7); g.fill(); } },
], 256);

function plant(list, tex, {sway = 0.02, cut = 0.42, cols = 3, rows = 2} = {}) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0);
    g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
    const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4), t = new Float32Array(list.length * 3);
    list.forEach((o, i) => { a.set([o.x, o.y, o.z, o.w], i * 4); b.set([o.h, o.kind, rnd() < 0.5 ? -1 : 1, rnd() * 6.28], i * 4); t.set(o.tint || [1, 1, 1], i * 3); });
    g.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("b", new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute("t", new THREE.InstancedBufferAttribute(t, 3));
    g.instanceCount = list.length;
    const m = new THREE.Mesh(g, mat(`
        attribute vec4 a,b;attribute vec3 t;varying vec2 vUv;varying vec3 vW,vT;varying float vY,vNear;
        void main(){vec2 c=vec2(mod(b.y,${cols}.),floor(b.y/${cols}.));float u=(b.z<0.?1.-uv.x:uv.x);
          vUv=vec2((c.x+.004+u*.992)/${cols}.,(${rows - 1}.-c.y+.004+uv.y*.992)/${rows}.);vec3 d=cameraPosition-a.xyz;d.y=0.;float L=length(d);d/=max(L,.01);vec3 r=vec3(d.z,0.,-d.x);
          vec3 w=a.xyz+r*position.x*a.w;w.y+=position.y*b.x;float s=uv.y*uv.y*b.x*${sway.toFixed(3)};
          w.x+=sin(uTime*1.1+b.w+a.x*.1)*s;w.z+=cos(uTime*.8+b.w)*s*.6;vW=w;vT=t;vY=uv.y;vNear=smoothstep(.9,2.4,L);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `
        uniform sampler2D map;varying vec2 vUv;varying vec3 vW,vT;varying float vY,vNear;
        void main(){vec4 x=texture2D(map,vUv);if(x.a<${cut}||vNear<.5)discard;vec3 c=x.rgb/x.a*vT;
          vec3 v=normalize(vW-cameraPosition);float back=pow(max(dot(v,uSun),0.),3.);
          c*=uAmb*1.15+uSunCol*(.28+.42*vY)+uSunCol*back*.9;c+=x.rgb*lampAt(vW)*1.6;gl_FragColor=vec4(air(c,vW),1.);}`,
        {uniforms: {map: {value: tex}}, side: THREE.DoubleSide}));
    m.frustumCulled = false; scene.add(m); return m;
}

// ---------------------------------------------------------------- forest
{
    const trees = [], floor = [], k = small ? 0.5 : 1, inRiver = (x, z, m) => Math.abs(z - riverZ(x)) < m;
    for (let i = 0; i < 26000 * k && trees.length < 7200 * k; i++) {
        const x = R(-370, 370), z = R(-365, 385), y = ground(x, z), d = trailDist(x, z);
        if (y < 0.6 || shore(x, z) < 1.35 || inRiver(x, z, 17.5) || d < 4.6 || campDist(x, z) < 12.5) continue;
        const line = smooth(74, 34, y); if (rnd() > line * (0.35 + 0.95 * fbm(x / 30, z / 30 + 5))) continue;
        if (Math.hypot(x - SUMMIT[0], z - SUMMIT[1]) < 24) continue;
        const alpine = smooth(26, 62, y), far = smooth(40, 140, d), h = lerp(R(15, 30), R(4, 9), alpine) * (1 + far * 0.15);
        const kind = alpine > 0.5 ? 2 : d < 16 ? 3 + (rnd() < 0.45) : Math.floor(R(0, 3)), l = R(0.78, 1.15);
        trees.push({x, y: y - 0.3, z, h, w: h * (kind > 2 ? 0.9 : 0.82), kind, tint: [l * R(0.9, 1.12), l, l * R(0.92, 1.12)]});
        blob(x, z, h * 0.2, "0,255,0", 0.34);
    }
    // old growth: real trunks close to the trail, crowns high overhead
    const trunks = [], crown = [];
    for (let i = 0; i < 9000 && trunks.length < 300 * k; i++) {
        const x = R(-120, 130), z = R(-110, 262), d = trailDist(x, z), y = ground(x, z);
        if (d < 3.4 || d > 17 || y < 1 || inRiver(x, z, 22) || campDist(x, z) < 11.5 || trunks.some(t => Math.hypot(t.x - x, t.z - z) < 4.2)) continue;
        const r = R(0.32, 0.95) * (d < 5 ? 0.7 : 1), h = 17 + r * 17; trunks.push({x, y, z, r, h});
        crown.push({x, y: y + h * 0.28, z, h: h * 1.15, w: h * 0.82, kind: 3 + (rnd() < 0.5), tint: [0.9, 0.95, 0.95]});
        blob(x, z, 3.4, "0,255,0", 0.5);
    }
    const tg = new THREE.CylinderGeometry(0.45, 1.12, 1, 9, 6, true); tg.translate(0, 0.5, 0);
    { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) { p.setX(i, p.getX(i) * 1.45); p.setZ(i, p.getZ(i) * 1.45); } }
    const tm = new THREE.InstancedMesh(tg, mat(`
        varying vec3 vW,vN;varying vec2 vB;varying float vH;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(m)*vec3(position.x,0.,position.z));
        float r=length(m[0].xyz);vB=vec2(atan(position.x,position.z)*r*3.,w.y);vH=position.y*length(m[1].xyz);gl_Position=projectionMatrix*viewMatrix*w;}`, `
        varying vec3 vW,vN;varying vec2 vB;varying float vH;void main(){float g=fb(vec2(vB.x*5.,vB.y*.7));float c2=smoothstep(.38,.62,g);vec3 c=mix(vec3(.17,.125,.10),vec3(.43,.34,.28),c2);
        float m=smoothstep(.42,.62,fb(vW.xz*1.3+vW.y*.7)+.32*exp(-vH*.5)+.16*vN.x-.02*vH);c=mix(c,mix(vec3(.20,.30,.10),vec3(.42,.52,.18),fb(vB*9.)),m*.9);
        c*=uAmb*(.8+.25*vN.z)+uSunCol*max(dot(vN,uSun),0.)*.8;c+=vec3(.4,.3,.2)*lampAt(vW);gl_FragColor=vec4(air(c,vW),1.);}`), trunks.length);
    const M = new THREE.Matrix4(), Qn = new THREE.Quaternion();
    trunks.forEach((t, i) => tm.setMatrixAt(i, M.compose(V(t.x, t.y - 0.3, t.z), Qn.setFromEuler(new THREE.Euler(R(-0.03, 0.03), R(0, 6), R(-0.03, 0.03))), V(t.r, t.h, t.r))));
    tm.frustumCulled = false; scene.add(tm);
    plant([...trees, ...crown], treeTex, {sway: 0.008});

    for (let i = 0; i < 60000 * k && floor.length < 9500 * k; i++) {
        const p = path[Math.floor(R(0, N))], a = R(0, 6.28), q = 1.3 + Math.pow(rnd(), 1.7) * 24, x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q, d = trailDist(x, z), y = ground(x, z);
        if (d < 1.5 || y < 0.2 || shore(x, z) < 1.03 || inRiver(x, z, 13.5) || campDist(x, z) < 7.5) continue;
        const high = smooth(34, 52, y), bank = inRiver(x, z, 24), u = rnd();
        if (y > 60 && rnd() < smooth(58, 72, y) * 0.93) continue;
        let kind = high > rnd() ? (u < 0.5 ? 2 : u < 0.78 ? 3 : 4) : bank ? (u < 0.75 ? 2 : 0) : u < 0.42 ? 0 : u < 0.72 ? 1 : 5;
        const s = kind < 2 ? R(0.7, 1.55) : kind === 5 ? R(0.8, 1.9) : R(0.4, 0.8), l = R(0.8, 1.15);
        floor.push({x, y: y - 0.06, z, w: s * (kind < 2 ? 1.35 : 1.15), h: s * (kind === 5 ? 0.75 : 1), kind, tint: [l, l, l]});
    }
    for (let i = 0; i < 6500 * k; i++) {                      // reeds, ferns and brush along both banks, for people in boats
        const x = R(-165, 165), z = riverZ(x) + (rnd() < 0.5 ? -1 : 1) * (6.5 + Math.pow(rnd(), 1.2) * 20), y = ground(x, z); if (y < WATER + 0.1 || trailDist(x, z) < 1.8 || (campDist(x, z) < 7.5 && y > 2.0) || Math.abs(x - launchX) < 2.6 || Math.abs(x + 60) < 2.4) continue;
        const u = rnd(), kind = y < 0.5 ? 2 : u < 0.34 ? 2 : u < 0.62 ? 0 : u < 0.74 ? 1 : 5, s = kind === 5 ? R(0.9, 2.3) : R(0.7, 1.4), l = kind === 2 ? R(0.55, 0.8) : R(0.8, 1.1);
        floor.push({x, y: y - 0.08, z, w: s * 1.3, h: s * (kind === 5 ? 0.8 : 1), kind, tint: [l, l, l]});
    }
    plant(floor, plantTex, {sway: 0.04, cut: 0.4});
    const maple = [];
    for (let i = 0; i < 900 && maple.length < 34; i++) { const x = R(-90, 110), z = R(-70, 240), d = trailDist(x, z); if (d > 7 && d < 16 && campDist(x, z) > 12 && !inRiver(x, z, 20)) { const s = R(4, 7); maple.push({x, y: ground(x, z) - 0.2, z, w: s * 1.2, h: s, kind: 5, tint: [0.82, 0.84, 0.84]}); } }
    plant(maple, treeTex, {sway: 0.02});
}
// ---------------------------------------------------------------- wildflowers
// Pacific Northwest species, each drawn as a small clump and planted in drifts where it would really grow.
{
    const rgb = (c, l) => `rgb(${c.map(v => Math.min(255, v * l) | 0)})`;
    const stems = (g, S, n, lo, hi, spread, top, leaf = [74, 112, 58]) => {
        for (let k = 0; k < n; k++) {
            const x = S / 2 + (n > 1 ? (k / (n - 1) - 0.5) * S * spread : 0) + R(-8, 8), h = S * R(lo, hi), b = (x - S / 2) * 0.35 + R(-10, 10), tx = x + b, ty = S - h;
            g.strokeStyle = rgb(leaf, R(0.75, 1.1)); g.lineWidth = 5.5; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * 0.6, tx, ty); g.stroke();
            for (let i = 0; i < 9; i++) { const t = R(0.02, 0.6), s = rnd() < 0.5 ? -1 : 1; g.fillStyle = rgb(leaf, R(0.7, 1.25)); g.beginPath(); g.ellipse(x + b * t * t + s * 13, S - h * t, 17, 5.5, -s * 0.6, 0, 7); g.fill(); }
            top(tx, ty, h, k);
        }
    };
    const bloom = (g, x, y, n, len, wid, color, heart, turn = 0, squash = 0.8) => {
        for (let i = 0; i < n; i++) { const a = turn + i / n * 6.283; g.fillStyle = rgb(color, R(0.86, 1.08)); g.beginPath(); g.ellipse(x + Math.cos(a) * len * 0.62, y + Math.sin(a) * len * 0.62 * squash, len * 0.62, wid, Math.atan2(Math.sin(a) * squash, Math.cos(a)), 0, 7); g.fill(); }
        if (heart) { g.fillStyle = rgb(heart, 1); g.beginPath(); g.ellipse(x, y, wid * 0.95, wid * 0.85, 0, 0, 7); g.fill(); }
    };
    const spike = (g, x, y, len, w0, color, size) => { for (let i = 0; i < 46; i++) { const t = i / 46, w = w0 * (0.2 + 0.8 * t); g.fillStyle = rgb(color, R(0.78, 1.2)); g.beginPath(); g.ellipse(x + R(-w, w), y + t * len, size * (0.55 + t * 0.6), size * 0.7 * (0.55 + t * 0.6), R(-0.7, 0.7), 0, 7); g.fill(); } };
    const tex = sheet(4, 4, 512, [
        (g, S) => stems(g, S, 4, 0.34, 0.5, 0.6, (x, y) => { for (const a of [0.5, 2.6, 4.7]) { g.fillStyle = rgb([58, 104, 56], R(0.8, 1.15)); g.beginPath(); g.ellipse(x + Math.cos(a) * 24, y + 16 + Math.sin(a) * 8, 28, 13, a * 0.3, 0, 7); g.fill(); } bloom(g, x, y - 4, 3, 24, 11, [246, 244, 236], [236, 206, 96], R(0, 2)); }),                  // 0 trillium
        (g, S) => stems(g, S, 3, 0.75, 0.94, 0.45, (x, y, h) => { for (let i = 0; i < 15; i++) { const t = i / 15, s = i % 2 ? 1 : -1, q = 7 + t * 9; g.fillStyle = rgb([206, 92, 158], R(0.8, 1.15)); g.beginPath(); g.ellipse(x + s * q * 0.9, y + 6 + t * h * 0.55, q * 0.62, q, s * -0.5, 0, 7); g.fill(); g.fillStyle = rgb([248, 214, 232], 1); g.beginPath(); g.ellipse(x + s * q * 1.25, y + 10 + t * h * 0.55 + q * 0.5, q * 0.36, q * 0.28, 0, 0, 7); g.fill(); } }),  // 1 foxglove
        (g, S) => stems(g, S, 5, 0.6, 0.95, 0.6, (x, y, h) => spike(g, x, y, h * 0.5, 17, [214, 74, 148], 7)),                                             // 2 fireweed
        (g, S) => stems(g, S, 6, 0.5, 0.85, 0.62, (x, y, h) => spike(g, x, y, h * 0.55, 13, [112, 98, 204], 7.5)),                                         // 3 lupine
        (g, S) => stems(g, S, 6, 0.4, 0.72, 0.6, (x, y) => { for (let i = 0; i < 26; i++) { const a = R(-2.9, -0.25), l = R(12, 40); g.strokeStyle = rgb([226, 78, 44], R(0.8, 1.2)); g.lineWidth = R(4, 7); g.beginPath(); g.moveTo(x, y + 32); g.lineTo(x + Math.cos(a) * l * 0.6, y + 26 + Math.sin(a) * l); g.stroke(); } }),  // 4 paintbrush
        (g, S) => stems(g, S, 7, 0.4, 0.72, 0.72, (x, y) => bloom(g, x, y, 13, 18, 4, [250, 248, 240], [240, 190, 60], R(0, 1), R(0.55, 0.95))),            // 5 oxeye daisy
        (g, S) => stems(g, S, 4, 0.6, 0.9, 0.55, (x, y) => { for (const [dx, dy] of [[0, 0], [-26, 24], [25, 34]]) { bloom(g, x + dx, y + 12 + dy, 6, 18, 5.5, [240, 136, 44], [120, 52, 24], R(0, 1), 0.7); } }),     // 6 tiger lily
        (g, S) => stems(g, S, 4, 0.55, 0.85, 0.6, (x, y) => { for (const [dx, dy] of [[0, 4], [24, 26]]) { bloom(g, x + dx, y + dy, 5, 19, 6, [208, 62, 48], null, 0.3, 0.7); bloom(g, x + dx, y + dy + 5, 5, 11, 5, [250, 208, 92], [250, 226, 140], 0.9, 0.8); } }),   // 7 red columbine
        (g, S) => stems(g, S, 5, 0.55, 0.85, 0.55, (x, y, h) => { for (let i = 0; i < 8; i++) bloom(g, x + R(-11, 11), y + i * h * 0.06, 6, 13, 3.4, [92, 112, 214], [236, 220, 130], R(0, 1), 0.8); }),               // 8 camas
        (g, S) => stems(g, S, 5, 0.4, 0.62, 0.65, (x, y) => bloom(g, x, y, 6, 23, 6, [252, 250, 246], [246, 206, 84], R(0, 1), 0.62)),                        // 9 avalanche lily
        (g, S) => { for (let i = 0; i < 70; i++) { const a = R(-3, -0.15); g.strokeStyle = rgb([112, 138, 76], R(0.7, 1.15)); g.lineWidth = 2.4; g.beginPath(); g.moveTo(S / 2, S); g.quadraticCurveTo(S / 2 + Math.cos(a) * 45, S - 60, S / 2 + Math.cos(a) * 92, S - 34 + Math.sin(a) * 26); g.stroke(); } stems(g, S, 2, 0.8, 0.95, 0.3, (x, y, h) => { for (let i = 0; i < 170; i++) { const t = Math.sqrt(rnd()), w = 23 * Math.sin(Math.PI * (0.12 + t * 0.8)); g.fillStyle = rgb([248, 240, 212], R(0.82, 1.05)); g.beginPath(); g.arc(x + R(-w, w), y + t * 74, R(2.5, 4.5), 0, 7); g.fill(); } }); },   // 10 beargrass
        (g, S) => { for (let k = 0; k < 5; k++) { const s = k % 2 ? 1 : -1, h = S * R(0.4, 0.62); g.strokeStyle = rgb([128, 92, 78], 1); g.lineWidth = 3; g.beginPath(); g.moveTo(S / 2, S); g.quadraticCurveTo(S / 2 + s * 24, S - h * 1.25, S / 2 + s * R(70, 105), S - h * 0.85); g.stroke(); for (let i = 0; i < 7; i++) { const t = 0.4 + i * 0.09, x = S / 2 + s * (2 * (1 - t) * t * 24 + t * t * 88), y = S - (2 * (1 - t) * t * h * 1.25 + t * t * h * 0.85); g.fillStyle = rgb([232, 118, 156], R(0.9, 1.1)); g.beginPath(); g.arc(x - 4, y + 10, 5.5, 0, 7); g.arc(x + 4, y + 10, 5.5, 0, 7); g.moveTo(x - 9, y + 12); g.lineTo(x, y + 25); g.lineTo(x + 9, y + 12); g.fill(); g.fillStyle = "#fbeef2"; g.beginPath(); g.ellipse(x, y + 25, 2.6, 4.5, 0, 0, 7); g.fill(); } } for (let i = 0; i < 150; i++) { g.fillStyle = rgb([92, 132, 84], R(0.65, 1.15)); g.beginPath(); g.ellipse(S / 2 + R(-72, 72), S - Math.abs(R(-1, 1) * R(0, 1)) * 78, 12, 4, R(-0.9, 0.9), 0, 7); g.fill(); } },   // 11 bleeding heart
        (g, S) => { for (let i = 0; i < 620; i++) { const a = R(Math.PI, 6.283), q = Math.sqrt(rnd()), l = R(0.6, 1.2); g.fillStyle = rgb([48, 86, 52], l); g.beginPath(); g.ellipse(S / 2 + Math.cos(a) * q * S * 0.46, S + Math.sin(a) * q * S * 0.86, 12, 4.5, R(-0.8, 0.8), 0, 7); g.fill(); } for (let k = 0; k < 25; k++) { const a = R(3.3, 6.1), q = Math.sqrt(R(0.12, 0.92)), x = S / 2 + Math.cos(a) * q * S * 0.44, y = S + Math.sin(a) * q * S * 0.84; for (let i = 0; i < 9; i++) bloom(g, x + R(-12, 12), y + R(-9, 9), 5, 8, 4.4, [208, 98, 146], [236, 170, 196], R(0, 1)); } },   // 12 rhododendron, the Washington state flower
        (g, S) => stems(g, S, 8, 0.4, 0.75, 0.75, (x, y) => bloom(g, x, y, 10, 15, 5, [250, 200, 58], [150, 92, 34], R(0, 1), 0.75)),                         // 13 arnica
        (g, S) => stems(g, S, 5, 0.45, 0.7, 0.6, (x, y) => { for (let i = 0; i < 5; i++) { const dx = (i - 2) * 11; g.fillStyle = rgb([222, 96, 172], R(0.9, 1.1)); g.beginPath(); g.moveTo(x + dx, y + 22); g.lineTo(x + dx - 12, y - 4); g.lineTo(x + dx, y + 5); g.lineTo(x + dx + 12, y - 4); g.fill(); g.fillStyle = "#3a2030"; g.beginPath(); g.arc(x + dx, y + 22, 2.6, 0, 7); g.fill(); } }),  // 14 shooting star
        (g, S) => stems(g, S, 6, 0.45, 0.8, 0.65, (x, y) => bloom(g, x, y, 12, 17, 4, [164, 124, 206], [240, 196, 76], R(0, 1), 0.8)),                        // 15 mountain aster
    ], 256);
    const size = [0.62, 1.5, 1.45, 1.0, 0.8, 0.85, 1.1, 0.95, 0.85, 0.6, 1.3, 0.85, 2.3, 0.75, 0.65, 0.8];
    const FOREST = [0, 0, 1, 11, 11, 6, 12], RIVER = [8, 7, 5, 14, 1, 13], MEADOW = [3, 3, 4, 4, 9, 10, 2, 13, 15, 5], list = [], k = small ? 0.5 : 1;
    // Bright petals stay a few steps off the path: right beside it they would flicker past while you walk.
    const add = (x, z, kind, near = 2.9) => {
        const gap = near + (kind === 12 ? 2 : 0.4) - trailDist(x, z); if (gap > 0) { const gx = trailDist(x + 0.6, z) - trailDist(x - 0.6, z), gz = trailDist(x, z + 0.6) - trailDist(x, z - 0.6), l = Math.hypot(gx, gz) || 1; x += gx / l * gap; z += gz / l * gap; }
        const y = ground(x, z), s = size[kind] * R(0.75, 1.2);
        if (trailDist(x, z) < near + s * 0.35 || y < 0.3 || (y > 66 && rnd() < 0.85) || Math.abs(z - riverZ(x)) < 14 || shore(x, z) < 1.05 || campDist(x, z) < 7.2) return;
        list.push({x, y: y - 0.05, z, w: s, h: s, kind, tint: [0.85, 0.85, 0.85]});
    };
    const bankside = (x, z, kind) => { const y = ground(x, z), s = size[kind] * R(0.8, 1.2); if (y > 0 && trailDist(x, z) > 3.4 && campDist(x, z) > 7.2) list.push({x, y: y - 0.05, z, w: s, h: s, kind, tint: [0.85, 0.85, 0.85]}); };
    for (let i = 0; i < 230 * k; i++) { const x = R(-140, 140), o = (rnd() < 0.5 ? -1 : 1) * R(14.2, 20), kind = [8, 7, 5, 14, 1, 13, 2, 12, 6][Math.floor(rnd() * 9)]; for (let j = 0; j < (kind === 12 ? 1 : 6); j++) bankside(x + R(-1.6, 1.6), riverZ(x) + o + R(-1.2, 1.2), kind); }
    const drift = (x, z, kind, n, r) => { for (let i = 0; i < n; i++) { const a = R(0, 6.283), q = r * Math.sqrt(rnd()); add(x + Math.cos(a) * q, z + Math.sin(a) * q, kind); } };
    for (let i = 0; i < 620 * k; i++) {
        const c = path[Math.floor(R(0, N))], a = R(0, 6.283), q = 2 + Math.pow(rnd(), 1.5) * 15, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q, y = ground(x, z), bank = Math.abs(z - riverZ(x)) < 34;
        const set = y > 27 ? MEADOW : bank ? RIVER : FOREST, kind = set[Math.floor(rnd() * set.length)];
        drift(x, z, kind, kind === 12 ? (Math.hypot(x - c.x, z - c.z) > 3.6 ? 1 : 0) : y > 27 ? R(6, 15) : R(3, 9), y > 27 ? 2.6 : 1.7);
    }
    flats.forEach(c => { const set = c.y > 27 ? MEADOW : Math.abs(c.z - riverZ(c.x)) < 40 ? RIVER : FOREST; for (let i = 0; i < 26 * k; i++) { const a = R(0, 6.283), q = R(7.6, 11); drift(c.x + Math.cos(a) * q, c.z + Math.sin(a) * q, set[Math.floor(rnd() * set.length)], 4, 1); } });
    for (let i = 0; i < 360 * k; i++) { const a = R(0, 6.283), e = R(1.08, 1.75), set = [...MEADOW, 14, 8]; drift(LAKE.x + Math.cos(a) * LAKE.rx * e, LAKE.z + Math.sin(a) * LAKE.rz * e, set[Math.floor(rnd() * set.length)], 5, 1.6); }
    plant(list, tex, {sway: 0.05, cut: 0.4, cols: 4, rows: 4});
}
const mapTex = new THREE.CanvasTexture(mapCv); mapTex.flipY = false; mapTex.anisotropy = 4;

// ground
{
    const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); g.rotateX(-Math.PI / 2); g.translate(0, 0, 10);
    for (let i = 0; i < H.length; i++) g.attributes.position.setY(i, H[i]);
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, mat(`varying vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `
        uniform sampler2D map;varying vec3 vW,vN;void main(){vec3 n=normalize(vN);vec4 m=texture2D(map,(vW.xz-vec2(${G0x.toFixed(1)},${G0z.toFixed(1)}))/${SIZE.toFixed(1)});
        float a=fb(vW.xz*.09),b=fb(vW.xz*.9),c=fb(vW.xz*6.5);
        vec3 moss=mix(vec3(.20,.30,.12),vec3(.40,.47,.19),b*.6+c*.5);vec3 duff=mix(vec3(.26,.19,.13),vec3(.42,.31,.20),c);
        vec3 g=mix(moss,duff,smoothstep(.50,.66,a*.55+b*.45)*.75);
        float hi=smoothstep(30.,52.,vW.y+b*10.);g=mix(g,mix(vec3(.34,.40,.20),vec3(.55,.53,.30),c),hi);
        vec3 rock=mix(vec3(.30,.31,.32),vec3(.56,.55,.53),fb(vec2(vW.x+vW.z,vW.y*2.2)*.8)*.7+c*.35);g=mix(g,rock,smoothstep(.80,.64,n.y+(b-.5)*.16)*smoothstep(12.,40.,vW.y));
        float snow=smoothstep(.56,.62,fb(vW.xz*.05+3.)+(n.y-.8)*.35)*smoothstep(64.,78.,vW.y);g=mix(g,vec3(.90,.93,.96),snow);
        vec2 pq=vec2(vW.x*3.2,vW.z*2.3+vW.y*1.8);vec2 pi=floor(pq);float pd=9.,pv=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 o=vec2(float(i),float(j));vec2 k=o+.5+(vec2(h2(pi+o),h2(pi+o+31.))-.5)*.8-fract(pq);float e=dot(k,k);if(e<pd){pd=e;pv=h2(pi+o+7.);}}
        float pf=smoothstep(70.,18.,distance(vW,cameraPosition));vec3 pebble=mix(vec3(.40,.40,.38),mix(vec3(.30,.32,.33),vec3(.58,.56,.51),pv)*(1.1-min(pd,.5)*.95),pf);pebble*=.72+.28*smoothstep(-.9,-.3,vW.y);g=mix(g,pebble,smoothstep(.55,-.1,vW.y+(b-.5)*1.1));{vec2 q=(vW.xz-vec2(${LAKE.x}.,${LAKE.z}.))/vec2(${LAKE.rx}.,${LAKE.rz}.);g=mix(g,pebble,smoothstep(1.4,1.2,length(q))*smoothstep(${(LAKE.y + 0.9).toFixed(1)},${(LAKE.y + 0.3).toFixed(1)},vW.y));}
        float t=smoothstep(.22,.62,m.r+(c-.5)*.35);g=mix(g,mix(vec3(.31,.23,.16),vec3(.53,.42,.30),b*.4+c*.7),t);
        g*=1.-m.g*.5;g*=uAmb*(.55+.5*n.y)+uSunCol*max(dot(n,uSun),0.)*.85*(1.-m.g*.55);g+=vec3(.5,.36,.24)*lampAt(vW);
        gl_FragColor=vec4(air(g,vW),1.);}`, {uniforms: {map: {value: mapTex}}})));
}
// river
{
    const g = new THREE.PlaneGeometry(SIZE, 90, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, WATER, 14);
    scene.add(new THREE.Mesh(g, mat(`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `
        varying vec3 vW;void main(){float c=14.+16.*sin(vW.x/52.);float d=abs(vW.z-c);vec2 p=vec2(vW.x-uTime*.8,vW.z-c);
        float a=fb(p*vec2(.35,.9)),b=fb(p*vec2(1.1,2.6)+uTime*.09);vec2 q=vW.xz-uBoat.xy;vec2 hd=vec2(sin(uBoat.z),cos(uBoat.z));float al=dot(q,hd),ac=abs(dot(q,vec2(hd.y,-hd.x)));float wake=uBoat.w*exp(-max(abs(al)-2.,0.)*.35)*exp(-abs(ac-max(0.,2.3-al)*.42-.12)*2.6)*step(al,2.5);
        vec3 n=normalize(vec3((a-.5)*.26+(b-.5)*.14+sin(length(q)*4.-uTime*2.2)*wake*.14,1.,(b-.5)*.24));
        vec3 v=normalize(cameraPosition-vW);float f=pow(1.-max(dot(n,v),0.),3.);vec3 deep=vec3(.10,.22,.21)*(uAmb*1.5+uSunCol*.4);
        vec3 r=mix(uHor,uZen,.45+b*.18)*.82;vec3 w=mix(deep,r,.2+.7*f);w+=uSunCol*pow(max(dot(reflect(-v,n),uSun),0.),30.)*.22;
        float foam=smoothstep(.62,.74,b+.22*smoothstep(9.,15.,d)+.07*a);w=mix(w,(uAmb+uSunCol*.5)*vec3(.85,.9,.9),clamp(foam*.13+wake*smoothstep(.3,.65,b+wake*.2)*.8,0.,.9));w+=lampAt(vW)*.2;
        gl_FragColor=vec4(air(w,vW),1.);}`)));
}

// the lake: a true mirror, rendered from below the surface whenever you are close enough to see it
const mirror = {cam: new THREE.PerspectiveCamera(), rt: new THREE.WebGLRenderTarget(16, 16), m: new THREE.Matrix4()};
{
    const g = new THREE.CircleGeometry(1, 64); g.rotateX(-Math.PI / 2); g.scale(LAKE.rx * 1.22, 1, LAKE.rz * 1.22); g.translate(LAKE.x, LAKE.y, LAKE.z);
    mirror.mesh = new THREE.Mesh(g, mat(`uniform mat4 tm;varying vec3 vW;varying vec4 vM;void main(){vW=position;vM=tm*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `
        uniform sampler2D map;varying vec3 vW;varying vec4 vM;void main(){float L=distance(vW,cameraPosition);float a=fb(vW.xz*vec2(.5,1.1)+uTime*.10),b=fb(vW.zx*vec2(1.6,3.4)-uTime*.16);
        vec2 w=vec2(a-.5,b-.5)*vec2(.018,.05)*smoothstep(0.,9.,L);vec3 r=texture2D(map,clamp(vM.xy/vM.w+w,.002,.998)).rgb;vec3 v=normalize(cameraPosition-vW);float f=.45+.55*pow(1.-max(v.y,0.),2.5);
        vec3 deep=vec3(.06,.17,.19)*(uAmb*1.6+uSunCol*.3);vec3 c=mix(deep,r,f)+smoothstep(.66,.82,b)*.05*uHor;c+=vec3(1.,.6,.3)*uLamp.w*.05/(1.+.02*dot(vW-uLamp.xyz,vW-uLamp.xyz));gl_FragColor=vec4(air(c,vW),1.);}`,
        {uniforms: {map: {value: mirror.rt.texture}, tm: {value: mirror.m}}}));
    mirror.mesh.frustumCulled = false; scene.add(mirror.mesh);
}
function reflect() {
    const c = camera, m = mirror.cam; if (Math.hypot(c.position.x - LAKE.x, c.position.z - LAKE.z) > 130) return;
    c.updateMatrixWorld(); const d = c.getWorldDirection(new THREE.Vector3()), u = V(0, 1, 0).applyQuaternion(c.quaternion);
    m.position.set(c.position.x, 2 * LAKE.y - c.position.y, c.position.z); m.up.set(u.x, -u.y, u.z); m.lookAt(m.position.x + d.x, m.position.y - d.y, m.position.z + d.z);
    m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse); m.updateMatrixWorld();
    mirror.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    mirror.mesh.visible = false; renderer.setRenderTarget(mirror.rt); renderer.clear(); renderer.render(scene, m); renderer.setRenderTarget(null); mirror.mesh.visible = true;
}

// ---------------------------------------------------------------- sky, ridges and the volcano
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 24), mat(`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, `
    varying vec3 vD;void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,y),.62));
    float s=max(dot(d,uSun),0.);c+=uSunCol*(pow(s,9.)*.28+pow(s,700.)*1.3)*(1.-uNight);
    vec2 p=d.xz/(y+.13);float k=fb(p*vec2(.8,1.5)+uTime*.004)*.7+fb(p*3.1-uTime*.006)*.3;float cl=smoothstep(.47,.74,k)*smoothstep(.02,.16,y)*(1.-uNight*.93);
    vec3 cc=mix(uHor*.92+uSunCol*.16,uGlow,pow(s,3.)*.7);c=mix(c,cc,cl*.72);
    float mw=fb(vec2(dot(d,normalize(vec3(.5,.2,.8)))*5.,d.y*4.+d.x*3.));float band=exp(-pow(dot(d,normalize(vec3(.62,.55,-.56)))*4.2,2.));c+=vec3(.20,.22,.34)*band*smoothstep(.3,.8,mw)*uNight;
    gl_FragColor=vec4(mix(uFog,c,smoothstep(-.02,.07,d.y)*(1.-smoothstep(.1,.7,uMist))),1.);}`, {side: THREE.BackSide, depthWrite: false}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

[[560, 34, 40, 0.42], [800, 62, 60, 0.60], [1120, 96, 88, 0.74], [1500, 128, 120, 0.85]].forEach(([r, base, amp, haze], i) => {
    const n = 1500, pos = [], idx = [];
    for (let k = 0; k <= n; k++) {
        const a = k / n * Math.PI * 2, u = Math.cos(a) * 4 + i * 9 + 20, v = Math.sin(a) * 4 + 20;
        const h = base * 0.5 + amp * (fbm(u * 0.9, v * 0.9) * 1.5 - 0.1) + (i < 3 ? hash(k, i) * (9 + i * 2) * (0.4 + 0.6 * (k % 2)) : 0);
        pos.push(Math.cos(a) * r, -60, Math.sin(a) * r, Math.cos(a) * r, h, Math.sin(a) * r);
        if (k < n) { const o = k * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat(`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `
        varying vec3 vW;void main(){vec3 c=vec3(.14,.23,.22)*(uAmb*1.1+uSunCol*.25);vec3 d=normalize(vW-cameraPosition);
        vec3 f=mix(mix(uFog,uZen,.22),uGlow,pow(max(dot(d,uSun),0.),4.)*.7);float low=smoothstep(${(base + amp).toFixed(1)},-10.,vW.y);
        gl_FragColor=vec4(mix(c,f,clamp(${haze.toFixed(2)}+low*.4+smoothstep(.1,.7,uMist),0.,1.)),1.);}`, {side: THREE.DoubleSide, depthWrite: false}));
    m.renderOrder = -5 - i; m.frustumCulled = false; scene.add(m);
});
{   // a Rainier-sized volcano off to the east
    const g = new THREE.PlaneGeometry(2300, 620, 1, 1), m = new THREE.Mesh(g, mat(`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `
        varying vec2 vP;void main(){float x=vP.x/1150.,y=(vP.y+310.)/620.;float r=abs(x+.02*sin(y*9.));
        float top=.93*exp(-pow(r*2.15,1.12)*1.35);top=min(top,.83+.02*n2(vec2(x*60.,1.)));top+=(fb(vec2(x*16.,2.))-.5)*.10*smoothstep(0.,.3,r);if(y>top)discard;
        float rid=fb(vec2(x*20.+(y-.5)*x*14.,y*3.2));float lit=smoothstep(.35,.65,rid+x*(uSun.z>0.?.7:-.7)*.5);
        vec3 snow=mix(vec3(.50,.60,.74),vec3(1.,.985,.96),lit);vec3 rock=mix(vec3(.28,.33,.40),vec3(.42,.45,.48),lit);
        float s=smoothstep(.30,.50,y+(rid-.5)*.42);vec3 c=mix(rock,snow,s)*(uAmb*1.0+uSunCol*(.16+.46*lit))*(1.+1.5*uNight);
        float h=.30+.70*smoothstep(.62,.12,y);gl_FragColor=vec4(mix(c,mix(uFog,uHor,.6),h*.8),smoothstep(.10,.34,y)*(1.-smoothstep(.1,.6,uMist)));}`, {transparent: true, depthWrite: false}));
    m.position.set(1750, 215, -420); m.lookAt(0, 215, -120); m.renderOrder = -9; m.frustumCulled = false; scene.add(m);
}
// stars
const starMat = mat(`attribute float s;varying float v;void main(){v=.90+.10*sin(uTime*(.15+fract(s*7.)*.2)+s*40.);vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p;gl_PointSize=(1.2+fract(s*13.)*fract(s*13.)*3.4)*${renderer.getPixelRatio().toFixed(2)};}`,
    `varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.97,.9,smoothstep(.5,.1,d)*v*uNight);}`, {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending});
{
    const p = [], s = []; for (let i = 0; i < 2600; i++) { const a = R(0, 6.283), y = Math.pow(rnd(), 0.8) * 0.97 + 0.03, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 2500, y * 2500, Math.sin(a) * r * 2500); s.push(rnd()); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(s, 1));
    const m = new THREE.Points(g, starMat); m.frustumCulled = false; m.renderOrder = -8; scene.add(m);
}
// drifting mist over the river and between the trees
{
    const n = 40, g = new THREE.PlaneGeometry(1, 1), m = new THREE.InstancedMesh(g, mat(`varying vec2 vU;varying vec3 vW;varying float vS;void main(){vec3 c=instanceMatrix[3].xyz;c.x+=sin(uTime*.03+c.z)*9.;vec3 d=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z));vec3 r=vec3(d.z,0.,-d.x);
        vec3 w=c+r*position.x*instanceMatrix[0].x;w.y+=position.y*instanceMatrix[1].y;vW=w;vU=uv;vS=c.x;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `
        varying vec2 vU;varying vec3 vW;varying float vS;void main(){vec2 q=vU*2.-1.;float e=smoothstep(1.,.1,length(q*vec2(1.,1.1)));float n=fb(vU*vec2(5.,2.)+vec2(uTime*.02+vS,vS));
        float near=smoothstep(8.,40.,distance(vW,cameraPosition));float a=e*smoothstep(.25,.75,n)*near*clamp(uDens*75.-.12,0.06,.62);gl_FragColor=vec4(mix(uFog,uHor,.35)+uSunCol*.05,a);}`, {transparent: true, depthWrite: false}), n);
    for (let i = 0; i < n; i++) { if (i > 33) { m.setMatrixAt(i, new THREE.Matrix4().compose(V(LAKE.x + R(-6, 24), LAKE.y + 1.6, LAKE.z + R(-14, 14)), new THREE.Quaternion(), V(R(26, 44), 4.5, 1))); continue; } const x = R(-220, 220), low = i < 20, z = low ? riverZ(x) + R(-12, 12) : R(-60, 230), w = R(50, 120); m.setMatrixAt(i, new THREE.Matrix4().compose(V(x, (low ? 3 : ground(x, z) + 6), z), new THREE.Quaternion(), V(w, R(9, 20), 1))); }
    m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}

// ---------------------------------------------------------------- simple solid things: tents, signs, bridge, helicopter
const solids = {}, spinLater = [];
function solid(color, {glow = 0, wood = 0, moss = 0, map, gain = 1.45} = {}) {
    const key = [color, glow, wood, moss].join(); if (!map && solids[key]) return solids[key];
    const m = mat(`varying vec3 vW,vN,vP;varying vec2 vUv;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=position;vUv=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`, `
        uniform vec3 col;uniform float glow;uniform sampler2D map;varying vec3 vW,vN,vP;varying vec2 vUv;void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);vec3 c=${map ? `texture2D(map,vUv).rgb*${gain.toFixed(2)}` : "col"};
        ${wood ? "c*=.72+.5*fb(vec2(dot(vP,vec3(5.,5.,5.)),dot(vP,vec3(.7,.5,.6))));" : "c*=.93+.14*fb(vP.xy*4.+vP.z*3.);"}
        ${moss ? "c=mix(c,vec3(.30,.40,.14),smoothstep(.15,.7,n.y+(fb(vW.xz*3.)-.5)));" : ""}
        vec3 l=uAmb*(.72+.32*n.y)+uSunCol*max(dot(n,uSun),0.)*.8;vec3 c0=c;c=c*l+c0*lampAt(vW)*(.5+.5*max(dot(n,normalize(uLamp.xyz-vW)),0.));
        c+=c0*glow*smoothstep(.35,1.,1.-dot(uAmb,vec3(.5)));gl_FragColor=vec4(air(c,vW),1.);}`, {uniforms: {col: {value: C(color)}, glow: {value: glow}, map: {value: map || null}}, side: THREE.DoubleSide});
    return map ? m : (solids[key] = m);
}
const put = (parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Ball = (r, n = 14) => new THREE.SphereGeometry(r, n, n * 0.7 | 0);
const WOOD = solid("#7a5a3e", {wood: 1}), PALE = solid("#c9a877", {wood: 1}), DARK = solid("#2b2622"), STEEL = solid("#8d979b"), ROCK = solid("#7b7d7c", {moss: 1}), CANVAS = solid("#e7ddc5");
{   // boulders along the river, and fallen nurse logs in the forest
    const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 0.75 + 0.5 * noise(v.x * 1.7 + 5, v.y * 1.7 + v.z * 2.3 + 5); p.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k); } g.computeVertexNormals();
    for (let i = 0; i < 110; i++) { const x = R(-120, 130), z = riverZ(x) + (rnd() < 0.5 ? -1 : 1) * R(11, 18); if (Math.abs(x + 60) < 5 || campDist(x, z) < 13 || trailDist(x, z) < 3) continue; const s = R(0.4, 1.7), o = put(scene, g, ROCK, x, Math.max(ground(x, z), WATER - 0.3) + s * 0.1, z, R(0, 1), R(0, 6), 0); o.scale.set(s, s * R(0.7, 1), s * R(0.8, 1.3)); }
    for (let i = 0; i < 60; i++) { const f = R(0.74, 1), q = at(f), a = R(0, 6.28), d = R(3, 13), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (trailDist(x, z) < 2.4 || campDist(x, z) < 9 || Math.hypot(x, z + 205) < 27) continue; const s = R(0.4, 1.6), o = put(scene, g, ROCK, x, ground(x, z), z, R(0, 2), R(0, 6)); o.scale.setScalar(s); }
    for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = R(-90, 100), z = R(-70, 230), d = trailDist(x, z); if (d < 6 || d > 16 || campDist(x, z) < 14 || Math.abs(z - riverZ(x)) < 24) continue; const L = R(6, 11); if (trailDist(x + 3, z) < 5.5 || trailDist(x - 3, z) < 5.5) continue; n++; const r = R(0.35, 0.7); put(scene, Cyl(r * 0.8, r, L, 10), solid("#57442f", {wood: 1, moss: 1}), x, ground(x, z) + r * 0.6, z, Math.PI / 2, R(-0.6, 0.6), 0); }
}
{   // timber footbridge
    const b = new THREE.Group(); b.position.set(-60, DECK, 0); scene.add(b);
    const c = riverZ(-60), z0 = c - 19, z1 = c + 19;
    for (let z = z0; z < z1; z += 0.42) put(b, Box(2.7, 0.11, 0.36), WOOD, R(-0.04, 0.04), -0.08, z, 0, R(-0.015, 0.015));
    for (const s of [-1, 1]) {
        put(b, Cyl(0.34, 0.38, z1 - z0 + 3, 10), solid("#5a4330", {wood: 1, moss: 1}), s * 0.95, -0.48, c, Math.PI / 2);
        for (let z = z0; z <= z1 + 0.1; z += 3.8) put(b, Box(0.15, 1.25, 0.15), WOOD, s * 1.3, 0.5, z);
        put(b, Box(0.13, 0.13, z1 - z0), WOOD, s * 1.3, 1.1, c); put(b, Box(0.08, 0.1, z1 - z0), WOOD, s * 1.3, 0.58, c);
    }
}
const lakeside = new THREE.Group(); scene.add(lakeside);
const lantern = V(0, 0, 0);
{   // a dock to sit on, a canoe, lily pads and shore stones
    const end = path[N], d = new THREE.Group(); d.position.set(end.x + 3.2, LAKE.y + 0.42, end.z + 3.6); d.rotation.y = Math.PI / 2 + 0.06; lakeside.add(d);
    for (let z = -1.5; z < 8.4; z += 0.36) put(d, Box(1.9, 0.08, 0.31), WOOD, R(-0.03, 0.03), 0, z, 0, R(-0.012, 0.012));
    for (const x of [-0.82, 0.82]) { put(d, Box(0.1, 0.16, 9.8), WOOD, x, -0.12, 3.4); for (const z of [1.2, 4.6, 8]) put(d, Cyl(0.09, 0.1, 2.4, 8), solid("#5a4330", {wood: 1, moss: 1}), x * 1.14, -0.5, z); }
    const l = new THREE.Group(); l.position.set(-0.94, 0.78, 8); d.add(l); put(l, Cyl(0.1, 0.12, 0.24), solid("#ffcf7a", {glow: 1.7}), 0, 0.06, 0); put(l, new THREE.ConeGeometry(0.16, 0.12, 10), DARK, 0, 0.24, 0);
    d.updateMatrixWorld(true); l.getWorldPosition(lantern); lantern.y += 0.3;
    const pts = [], idx = [], n = 22, q = 9; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = 0.42 * Math.pow(Math.max(0, 1 - t * t), 0.55), k = 0.34 * t * t * t * t; for (let j = 0; j <= q; j++) { const a = j / q * Math.PI; pts.push(-Math.cos(a) * w, 0.44 + k - Math.sin(a) * (0.46 + k * 0.6) * (0.5 + 0.5 * Math.pow(Math.max(0, 1 - t * t), 0.3)), t * 2.4); if (i < n && j < q) { const o = i * (q + 1) + j; idx.push(o, o + 1, o + q + 1, o + 1, o + q + 2, o + q + 1); } } }
    const hull = new THREE.BufferGeometry(); hull.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); hull.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pts.length / 3 * 2).fill(0), 2)); hull.setIndex(idx); hull.computeVertexNormals();
    const canoe = new THREE.Group(); canoe.position.set(end.x + 9.6, LAKE.y - 0.04, end.z - 2.4); canoe.rotation.y = 1.1; lakeside.add(canoe); put(canoe, hull, solid("#a8432f")); for (const z of [-1.1, 1.1]) put(canoe, Box(0.7, 0.04, 0.22), PALE, 0, 0.32, z); put(canoe, Box(0.05, 0.03, 1.5), PALE, 0.12, 0.36, 0, 0, 0.15); spinLater.push(t => { canoe.rotation.z = Math.sin(t * 0.8) * 0.03; canoe.position.y = LAKE.y - 0.04 + Math.sin(t * 0.7) * 0.02; });
    const pad = new THREE.CircleGeometry(0.34, 14, 0.25, 5.8); pad.rotateX(-Math.PI / 2); const leaf = solid("#4f7d42"), leaf2 = solid("#6b8f45"), petal = solid("#f6e9ee", {glow: 0.12}), gold = solid("#f2c24e", {glow: 0.2});
    for (let c = 0; c < 9; c++) { const a = [2.5, 3.9, 4.4, 2.0, 5.4, 0.6, 3.6, 1.2, 5.9][c], e = R(0.72, 0.86), cx = LAKE.x + Math.cos(a) * LAKE.rx * e, cz = LAKE.z + Math.sin(a) * LAKE.rz * e; for (let i = 0; i < 11; i++) { const x = cx + R(-2, 2), z = cz + R(-1.6, 1.6); const o = put(lakeside, pad, i % 3 ? leaf : leaf2, x, LAKE.y + 0.03 + i * 0.002, z, 0, R(0, 6)); o.scale.setScalar(R(0.7, 1.3)); if (i % 4 === 0) { const f = new THREE.Group(); f.position.set(x, LAKE.y + 0.07, z); lakeside.add(f); for (let j = 0; j < 8; j++) { const b = put(f, Ball(0.1, 6), petal, Math.cos(j * 0.785) * 0.1, 0.05, Math.sin(j * 0.785) * 0.1, 0, -j * 0.785, 0.6); b.scale.set(1.25, 0.3, 0.55); } put(f, Ball(0.05, 6), gold, 0, 0.09, 0); } } }
    const rg = new THREE.SphereGeometry(1, 12, 8); for (let i = 0; i < 70; i++) { const a = R(0, 6.283), e = R(0.97, 1.12), x = LAKE.x + Math.cos(a) * LAKE.rx * e, z = LAKE.z + Math.sin(a) * LAKE.rz * e; if (Math.hypot(x - end.x, z - end.z) < 6) continue; const k = R(0.25, 1.0), o = put(lakeside, rg, ROCK, x, Math.max(ground(x, z), LAKE.y - 0.2), z, R(0, 1), R(0, 6)); o.scale.set(k * R(0.8, 1.4), k * 0.6, k); }
}
const title = id => panelContent[id].title, shorten = t => t.split(":")[0].replace(/^Internship at the .*/, "Nanomaterials internship").split("/")[0];
function signTexture(text) {
    const cv = Object.assign(document.createElement("canvas"), {width: 512, height: 160}), g = cv.getContext("2d");
    g.fillStyle = "#54391f"; g.fillRect(0, 0, 512, 160);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? "30,18,8" : "140,100,60"},.22)`; g.lineWidth = R(1, 3); const y = R(0, 160); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + R(-9, 9), 340, y + R(-9, 9), 512, y); g.stroke(); }
    g.font = '700 78px "National Park", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(text).width; if (w > 460) g.font = `700 ${78 * 460 / w | 0}px "National Park", sans-serif`;
    g.fillStyle = "#2c1b0c"; g.fillText(text, 254, 82); g.fillStyle = "#f3e2b8"; g.fillText(text, 256, 85);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
const spin = spinLater, flames = [], clickable = [];
const PROPS = {
    center(g) {                                               // a summit cairn
        let h = 0; for (let i = 0; i < 8; i++) { const r = 0.6 - i * 0.06, o = put(g, Ball(r, 10), solid("#8b8c8c"), R(-0.05, 0.05), h + r * 0.32, R(-0.05, 0.05), 0, R(0, 6)); o.scale.y = 0.42; h += r * 0.66; }
    },
    writing(g) {                                              // a desk with loose pages and a lantern
        put(g, Box(1.6, 0.08, 0.8), WOOD, 0, 0.82, 0); for (const x of [-0.7, 0.7]) put(g, Box(0.08, 0.8, 0.6), WOOD, x, 0.4, 0);
        for (let i = 0; i < 6; i++) put(g, Box(0.24, 0.008, 0.32), CANVAS, -0.35 + i * 0.1, 0.87 + i * 0.009, R(-0.1, 0.15), 0, R(-0.6, 0.6));
        put(g, Box(0.3, 0.07, 0.22), solid("#7c2f2a"), 0.5, 0.9, 0.15, 0, 0.3); put(g, Cyl(0.09, 0.11, 0.2), solid("#ffcf7a", {glow: 1.6}), -0.58, 0.98, -0.1); put(g, new THREE.ConeGeometry(0.14, 0.1, 10), DARK, -0.58, 1.13, -0.1); put(g, Cyl(0.22, 0.25, 0.45), WOOD, 0, 0.22, 0.8);
    },
    kuchipudi(g) {                                            // a small stage ringed with oil lamps
        put(g, Cyl(1.7, 1.8, 0.28, 40), solid("#8a3b2a", {wood: 1}), 0, 0.14, 0); put(g, Cyl(1.5, 1.5, 0.02, 40), solid("#d9a441"), 0, 0.29, 0); put(g, Cyl(1.42, 1.42, 0.03, 40), solid("#8a3b2a", {wood: 1}), 0, 0.29, 0);
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; put(g, Cyl(0.1, 0.05, 0.07, 10), solid("#b5803a"), Math.cos(a) * 1.58, 0.33, Math.sin(a) * 1.58); const f = put(g, new THREE.ConeGeometry(0.035, 0.14, 6), solid("#ffc25c", {glow: 2.2}), Math.cos(a) * 1.58, 0.43, Math.sin(a) * 1.58); spin.push(t => { f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.22; }); }
        const brass = solid("#d8a33c", {glow: 0.25}); put(g, Cyl(0.04, 0.06, 1.2), brass, 0, 0.9, -0.9); put(g, Cyl(0.3, 0.34, 0.08, 20), brass, 0, 0.34, -0.9); put(g, Cyl(0.26, 0.1, 0.09, 20), brass, 0, 1.5, -0.9); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; put(g, new THREE.ConeGeometry(0.035, 0.15, 6), solid("#ffc25c", {glow: 2.2}), Math.cos(a) * 0.22, 1.62, -0.9 + Math.sin(a) * 0.22); }
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(g, Ball(0.05, 8), brass, s * 0.35 + Math.cos(a) * 0.17, 0.35, 0.5 + Math.sin(a) * 0.17); }
    },
};
const flameMat = mat(`varying vec2 vU;void main(){vU=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=vec2(position.x*1.1,position.y*1.7+.75);gl_Position=projectionMatrix*c;}`,
    `uniform float on;varying vec2 vU;void main(){vec2 p=vec2(vU.x*2.-1.,vU.y);p.x+=(fb(vec2(vU.x*3.,vU.y*3.-uTime*.9))-.5)*.7*p.y;float w=.62*(1.-p.y)*smoothstep(0.,.14,p.y+.06);float f=smoothstep(w,w*.25,abs(p.x));
     vec3 c=mix(vec3(1.,.28,.06),vec3(1.,.86,.42),f*(1.-p.y*.8));gl_FragColor=vec4(c,f*smoothstep(1.,.55,p.y)*on);}`, {uniforms: {on: {value: 1}}, transparent: true, depthWrite: false});
function camp(s) {
    const g = new THREE.Group(); g.position.copy(s.pos); g.rotation.y = s.face; scene.add(g);     // local +z points at the trail
    // tent
    const t = new THREE.Group(); t.position.set(-s.side * 4.1, 0, -3.1); t.rotation.y = s.side * 0.55; g.add(t);
    const w = 1.5, h = 1.95, d = 1.7, geo = new THREE.BufferGeometry(), v = [-w, 0, d, 0, h, d, -w, 0, -d, 0, h, -d, w, 0, d, w, 0, -d], f = (...i) => i.flatMap(k => v.slice(k * 3, k * 3 + 3));
    geo.setAttribute("position", new THREE.Float32BufferAttribute([...f(0, 1, 2, 1, 3, 2), ...f(4, 5, 1, 1, 5, 3), ...f(2, 3, 5)], 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(30).fill(0), 2)); geo.computeVertexNormals();
    put(t, geo, solid(s.tent, {glow: 0.45}));
    const tri = pts => { const q = new THREE.Shape(); pts.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); return new THREE.ShapeGeometry(q); };
    put(t, tri([[-w, 0], [0, h], [-0.16, 0]]), solid(s.tent, {glow: 0.45}), 0, 0, d); put(t, tri([[w, 0], [0.5, 0], [0, h]]), solid(s.tent, {glow: 0.45}), 0, 0, d); put(t, tri([[-1.3, 0], [0, 1.75], [1.3, 0]]), solid("#3a2c1c", {glow: 1.0}), 0, 0.01, d - 0.5);
    for (const x of [-1, 1]) put(t, Cyl(0.03, 0.03, 2.35, 6), WOOD, x * 0.13, 1.12, d + 0.03, 0, 0, x * 0.12);
    // fire ring, log seat
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(g, Ball(0.2, 7), ROCK, Math.cos(a) * 0.68, 0.08, 2.6 + Math.sin(a) * 0.68); }
    for (let i = 0; i < 4; i++) put(g, Cyl(0.06, 0.07, 0.95, 7), solid("#3b2a1d", {wood: 1}), 0, 0.1, 2.6, 1.38, i * 1.57, 0);
    const fl = put(g, new THREE.PlaneGeometry(1, 1), flameMat, 0, 0.12, 2.6); fl.renderOrder = 6; flames.push(fl);
    put(g, Cyl(0.27, 0.29, 2.1, 10), solid("#6b5138", {wood: 1, moss: 1}), s.side * 2.2, 0.26, 2.3, Math.PI / 2, 0, 0.5);
    s.fire = g.localToWorld(V(0, 0.9, 2.6));
    // what the camp is about
    const p = new THREE.Group(); p.position.set(s.side * 0.7, 0, -0.9); p.scale.setScalar(1.3); g.add(p); PROPS[s.id](p);
    // sign by the trail
    const b = new THREE.Group(); b.position.set(-s.side * 3.1, 0, 4.4); b.rotation.y = s.side * 0.75; g.add(b);
    for (const x of [-0.95, 0.95]) put(b, Cyl(0.07, 0.08, 1.75, 8), WOOD, x, 0.87, -0.06); put(b, Box(2.3, 0.72, 0.09), WOOD, 0, 1.38, 0);
    const face = put(b, new THREE.PlaneGeometry(2.24, 0.68), solid("#54391f", {glow: 0.55, map: signTexture(title(s.id))}), 0, 1.38, 0.052);
    g.traverse(o => { if (o.isMesh) { o.userData.stop = s; clickable.push(o); } }); s.group = g;
}
function launchSign() {
    const p = at(launchF + 0.0065 * K), q = at(launchF + 0.0095 * K).sub(p).setY(0).normalize(), n = V(-q.z, 0, q.x), b = new THREE.Group(); b.position.copy(p).addScaledVector(n, 3.1); b.position.y = ground(b.position.x, b.position.z); b.rotation.y = Math.atan2(-q.x - n.x * 0.35, -q.z - n.z * 0.35); scene.add(b);
    for (const x of [-0.95, 0.95]) put(b, Cyl(0.07, 0.08, 1.75, 8), WOOD, x, 0.87, -0.06); put(b, Box(2.3, 0.72, 0.09), WOOD, 0, 1.38, 0); put(b, new THREE.PlaneGeometry(2.24, 0.68), solid("#54391f", {glow: 0.55, map: signTexture("River launch")}), 0, 1.38, 0.052);
}
// helicopter
const heli = new THREE.Group(), rotor = new THREE.Group(), tail = new THREE.Group();
{
    const red = solid("#b8402c"), cream = solid("#e9e0cb"), glass = solid("#9fc3cf", {glow: 0.12});
    const bodyM = put(heli, Ball(1.2, 20), red, 0, 1.55, 0); bodyM.scale.set(0.82, 0.92, 1.35); const g1 = put(heli, Ball(1.14, 20), glass, 0, 1.68, 0.5); g1.scale.set(0.8, 0.8, 1.06);
    put(heli, Box(0.1, 1.5, 0.06), red, 0, 1.75, 1.66, -0.35); put(heli, Cyl(0.34, 0.11, 3.6, 10), red, 0, 1.85, -2.9, Math.PI / 2 - 0.05); put(heli, Box(0.07, 1.0, 0.55), cream, 0, 2.35, -4.6, 0.35); put(heli, Box(1.2, 0.05, 0.35), cream, 0, 1.95, -4.0);
    put(heli, Cyl(0.09, 0.13, 0.6), DARK, 0, 2.85, 0); rotor.position.set(0, 3.15, 0); heli.add(rotor); const still = new THREE.Group(); rotor.add(still); for (let i = 0; i < 2; i++) put(still, Box(8.4, 0.04, 0.24), DARK, 0, 0, 0, 0, i * Math.PI / 2);
    const blur = put(rotor, new THREE.CircleGeometry(4.2, 48).rotateX(-Math.PI / 2), mat(`varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec2 vP;void main(){gl_FragColor=vec4(uAmb*.35,.20*smoothstep(4.2,3.9,length(vP)));}`, {transparent: true, depthWrite: false, side: THREE.DoubleSide})); blur.visible = false;
    rotor.fly = on => { still.visible = !on; blur.visible = on; };          // a steady blurred disc in the air, because spinning blades flicker
    tail.position.set(0.12, 2.2, -4.7); heli.add(tail); for (let i = 0; i < 2; i++) put(tail, Box(0.03, 1.1, 0.1), DARK, 0, 0, 0, i * Math.PI / 2);
    for (const s of [-1, 1]) { put(heli, Cyl(0.055, 0.055, 3.1, 8), DARK, s * 0.95, 0.12, 0.1, Math.PI / 2); for (const z of [-0.7, 0.8]) put(heli, Cyl(0.04, 0.04, 1.1, 6), DARK, s * 0.75, 0.6, z, 0, 0, s * 0.4); }
    heli.position.copy(pad); heli.rotation.y = -2.2; scene.add(heli);
    heli.traverse(o => { if (o.isMesh) { o.userData.heli = true; clickable.push(o); } });
    const h = new THREE.Group(); h.position.copy(pad); scene.add(h); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; put(h, Ball(0.2, 7), ROCK, Math.cos(a) * 5.4, 0.05, Math.sin(a) * 5.4); }
}
// fireflies at the two high camps
const flies = (() => {
    const p = [], s = []; const around = (c, n, r) => { for (let i = 0; i < n; i++) { const a = R(0, 6.283), d = 2.5 + Math.sqrt(rnd()) * r, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; p.push(x, ground(x, z) + R(0.4, 3.2), z); s.push(rnd()); } };
    around(summitCamp.pos, 420, 24); around(V(-9, 0, -194), 260, 22); around(STOPS[5].pos, 130, 16);
    for (let i = 0; i < 520; i++) { const a = R(0, 6.283), e = R(0.35, 1.7), x = LAKE.x + Math.cos(a) * LAKE.rx * e, z = LAKE.z + Math.sin(a) * LAKE.rz * e; p.push(x, Math.max(LAKE.y, ground(x, z)) + R(0.5, 3.4), z); s.push(rnd()); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(s, 1));
    const m = new THREE.Points(g, mat(`attribute float s;varying float v;void main(){vec3 w=position;float a=s*50.;w.x+=sin(uTime*.35+a)*1.8+sin(uTime*.9+a*2.)*.4;w.z+=cos(uTime*.3+a*1.7)*1.8;w.y+=sin(uTime*.5+a*3.)*.6;
        v=(.30+.45*(.5+.5*sin(uTime*(.28+s*.22)+a*5.)))*smoothstep(.05,.5,uNight);vec4 q=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(150.*${renderer.getPixelRatio().toFixed(2)}/-q.z*1.6,60.);}`,
        `varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(vec3(.95,1.,.45),(a*a*.45+smoothstep(.25,.1,d))*v);}`, {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    m.frustumCulled = false; m.renderOrder = 8; scene.add(m); return m;
})();

// ---------------------------------------------------------------- boats and wildlife (see hike-river.js and hike-wildlife.js)
const kit = {STEEL, CANVAS, THREE, scene, mat, put, Box, Cyl, Ball, V, R, lerp, clamp, smooth, ground, riverZ, WATER, LAKE, U, solid, small, calm, clickable, spots, launchX, WOOD, PALE, DARK, ROCK,
    camps: [...STOPS.slice(0, 5).map(s => s.pos), V(launchX, 0, riverZ(launchX) - 20)], cue: n => HikeSound.cue(n), heading: () => river.on ? Math.sin(river.on.h) : 1};
const games = HikePlay.build(kit); for (const id in games) PROPS[id] = g => { games[id].group = g; games[id].make(g); };     // see hike-play.js
const river = HikeRiver.build(kit), wild = HikeWildlife.build(kit);

// ---------------------------------------------------------------- the constellation: the same node graph as the 2D site
const LOOK_END = V(1, 0.215, -0.085).normalize();             // across the lake to the volcano
const starRight = V(0, 1, 0).cross(LOOK_END).normalize().negate(), starUp = starRight.clone().cross(LOOK_END).normalize();
const skyAt = (x, y) => LOOK_END.clone().addScaledVector(starRight, x).addScaledVector(starUp, y).normalize();
const portrait = innerWidth / innerHeight < 0.8, sx = portrait ? 0.42 : 1;
const NODES = [["center", 0, 0.05], ["research", -0.22, -0.13], ["engineering", 0.25, 0.22], ["craft", 0.40, 0.0], ["writing", -0.42, 0.07], ["photography", -0.14, 0.27], ["kuchipudi", 0.17, -0.14]]
    .map(([id, x, y]) => ({id, dir: skyAt(x * sx, y * (portrait ? 1.1 : 0.9) + 0.14)}));
const lineMat = mat(`attribute float s;varying float v;void main(){v=s;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`, `uniform float on;varying float v;void main(){gl_FragColor=vec4(.95,.86,.62,step(v,on)*.6);}`, {uniforms: {on: {value: 0}}, transparent: true, depthWrite: false});
{
    const p = [], s = []; NODES.slice(1).forEach(n => { for (let i = 0; i < 24; i++) for (const k of [i, i + 1]) { const q = NODES[0].dir.clone().lerp(n.dir, 0.08 + k / 24 * 0.84).normalize().multiplyScalar(2000); p.push(q.x, q.y, q.z); s.push(k / 24); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(s, 1));
    const l = new THREE.LineSegments(g, lineMat); l.frustumCulled = false; l.renderOrder = -7; scene.add(l);
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(NODES.flatMap(n => n.dir.clone().multiplyScalar(2000).toArray()), 3)); g2.setAttribute("s", new THREE.Float32BufferAttribute(NODES.map((n, i) => i ? 1 : 1.7), 1));
    const m = new THREE.Points(g2, mat(`attribute float s;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_PointSize=s*30.*${renderer.getPixelRatio().toFixed(2)};}`,
        `uniform float on;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);float a=smoothstep(.22,.1,d)+exp(-d*6.)*.6+smoothstep(.06,.0,min(abs(p.x),abs(p.y)))*smoothstep(1.,.1,d)*.6;gl_FragColor=vec4(1.,.95,.78,a*on);}`, {uniforms: {on: lineMat.uniforms.on}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    m.frustumCulled = false; m.renderOrder = -6; scene.add(m);
}
NODES.forEach(n => { const b = document.createElement("button"); b.textContent = title(n.id); if (n.id === "center") b.className = "hub"; b.onclick = () => look(n.id); $("stars").append(b); n.el = b; });

// ---------------------------------------------------------------- walking
let P = 0, goal = 0, walk = null, flight = null, walking = false, yaw = 0, pitch = 0, yawT = 0, pitchT = 0, current = null, opened = false, gait = 0;
const summitP = (topF - 0.001) * WALK_END;
const marks = [[0, 0], ...STOPS.map(s => [s.P, s.day]), [padF * WALK_END, 0.785], [summitP, 0.86], [WALK_END, 0.93], [1, 1]];
const dayAt = p => { let i = 0; while (i < marks.length - 2 && p > marks[i + 1][0]) i++; const a = marks[i], b = marks[i + 1]; return lerp(a[1], b[1], clamp((p - a[0]) / (b[0] - a[0]))); };
const MENU = [{label: "Trailhead", P: 0}, ...STOPS.slice(0, 3).map(s => ({label: title(s.id), P: s.P, id: s.id})), {label: "River", P: launchP, id: "river"}, ...STOPS.slice(3).map(s => ({label: title(s.id), P: s.P, id: s.id})), {label: "Helicopter", P: (padF - 0.008 * K) * WALK_END}, {label: title("center"), P: summitP, id: "center"}, {label: "Lake", P: 1}];

const eye = V(), want = V(), tmp = V(), qWant = new THREE.Quaternion(), mLook = new THREE.Matrix4();
let ahead = 1;                                                // 0 looks straight down the trail, 1 lets the view turn to the camps
function trailView(p) {
    const f = clamp(p / WALK_END); eye.copy(at(f)); eye.y += 1.95;
    if (!onBridgeNow(eye)) eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 1.7);
    const a = at(f + 0.016 * K), b = at(f + 0.03 * K); want.copy(a).lerp(b, 0.5); want.y += 1.9;
    { const k = smooth(1, 0.3, Math.abs(f - topF) / (0.028 * K)); if (k > 0) want.lerp(eye.clone().addScaledVector(V(-0.42, -0.11, 0.86), 14), k); }
    { const k = smooth(0.955, 0.995, f); if (k > 0) want.lerp(eye.clone().addScaledVector(V(1, -0.05, -0.085), 14), k); }
    const dir = want.sub(eye).normalize(), gaze = (1 - 0.92 * U.uRush.value) * ahead;        // glance at things beside the trail, unless hurrying past
    for (const s of STOPS) {
        const d = (f - s.f) / (0.026 * K), k = gaze * 0.78 * smooth(1, 0.25, Math.abs(d + 0.28));
        if (k > 0) { tmp.copy(s.pos).setY(s.pos.y + 1.5).sub(eye).normalize(); dir.lerp(tmp, k).normalize(); }
    }
    { const k = gaze * 0.6 * smooth(1, 0.2, Math.abs((f - padF + 0.01 * K) / (0.022 * K))); if (k > 0) { tmp.copy(pad).setY(pad.y + 1.8).sub(eye).normalize(); dir.lerp(tmp, k).normalize(); } }
    { const k = gaze * 0.8 * smooth(1, 0.2, Math.abs((f - launchF + 0.006 * K) / (0.02 * K))); if (k > 0) { tmp.set(launchX, WATER + 1.2, riverZ(launchX) - 8).sub(eye).normalize(); dir.lerp(tmp, k).normalize(); } }
    if (p > WALK_END) dir.lerp(LOOK_END, smooth(WALK_END, 0.985, p)).normalize();
    return dir;
}
const onBridgeNow = e => e.x < -50 && Math.abs(e.z - riverZ(e.x)) < 21;
const flightPath = (() => { const s = V(...[SUMMIT[0], 0, SUMMIT[1]]), y = ground(0, -213); const c = new THREE.CatmullRomCurve3([pad.clone(), pad.clone().add(V(-2, 9, 3)), V(-105, 66, -110), V(-128, 60, -20), V(-70, 44, 60), V(20, 40, 78), V(112, 56, 26), V(140, 78, -80), V(96, 104, -175), V(30, y + 34, -262), V(-52, y + 24, -236), V(-30, y + 12, -205)], false, "centripetal"); return c; })();

const nearLaunch = () => Math.abs(P - launchP) < 0.0125;
function launch(kind) { $("camp").hidden = true; current = null; walk = null; river.board(kind, eye); prof.hidden = true; yawT = pitchT = 0; $("skip").textContent = "Back to shore"; $("skip").hidden = false; $("paddles").hidden = false; body.classList.add("boating"); tell(coarse ? "Swipe up to paddle. Swipe sideways to steer." : "Scroll to paddle. Arrow keys steer. Drag to look around."); }
function ashore() { river.leave(); body.classList.remove("boating"); prof.hidden = false; $("skip").hidden = $("paddles").hidden = true; $("hint").hidden = true; P = goal = launchP; snap = true; yaw = pitch = yawT = pitchT = 0; U.uBoat.value.w = 0; }
const coarse = matchMedia("(pointer: coarse)").matches; let hintT = 0;
function tell(s) { $("hint").textContent = s; $("hint").hidden = false; hintT = 7; }
// Longer trips stay on the trail: walk on from here, the morning mist closes in, and it lifts as you walk into the next camp.
// The stretch in between is skipped inside the mist. Rushing past every tree on it would flicker.
let trip = null;
const mistSheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`void main(){gl_Position=vec4(position.xy,0.,1.);}`, `void main(){gl_FragColor=vec4(uFog,smoothstep(.74,1.,uMist));}`, {transparent: true, depthTest: false, depthWrite: false}));
mistSheet.frustumCulled = false; mistSheet.renderOrder = 999; mistSheet.visible = false; scene.add(mistSheet);
const plan = (a, b) => ({a, b, t: 0, time: 9.5, there: false, last: a});
const setMist = m => { if (!m) ahead = 1; U.uMist.value = m; mistSheet.visible = m > 0.74; };
function hikeOn(t, k, seconds) {                              // k runs from 0 to 1 over the trip
    const HALF = 0.49, far = 0.0024 * seconds * HALF;         // an easy walking pace
    const p = k < HALF ? Math.min(1, t.a + far * Math.pow(k / HALF, 1.5)) : Math.max(0, t.b - far * Math.pow((1 - k) / (1 - HALF), 1.5));
    if (k >= HALF && !t.there) { t.there = snap = true; t.last = p; }
    P = goal = p; ahead = k < HALF ? smooth(0.1, 0, k) : smooth(0.58, 0.82, k);
    setMist(0.72 * smooth(0.12, 0.37, k) * smooth(0.9, 0.62, k) + 0.28 * smooth(0.4, 0.47, k) * smooth(0.6, 0.51, k));   // the path at your feet stays in sight until just before the middle
    const dir = trailView(p); stride(Math.abs(p - t.last)); t.last = p; return dir;
}
function stride(moved) {                                      // the small rise and fall of walking, with a soft footstep twice a cycle
    const was = Math.floor(gait / Math.PI); gait += Math.min(moved, 0.01) * 1800; if (Math.floor(gait / Math.PI) !== was) HikeSound.cue("step");
    pace += ((moved > 1e-6 ? 1 : 0) - pace) * 0.08; if (!calm) eye.y += Math.sin(gait) * 0.02 * pace;
}
let pace = 0;
function walkTo(p) { if (flight || river.on || game) return; const far = Math.abs(p - P); yawT = pitchT = 0; walk = null; if (far < 0.002) { P = goal = p; return; } if (calm) { dissolve(() => { P = goal = p; yaw = pitch = 0; }); return; } if (trip) return; if (far > 0.032) { trip = plan(P, p); return; } walk = {from: P, to: p, t: 0, time: clamp(far / 0.0031, 1.8, 10)}; }
let snap = true;
// A slow fade between two views, for leaving a boat or flight, jumping around in the tour, and reduced motion.
const veil = $("veil"), veilInk = veil.getContext("2d"); let veilT = 0;
function dissolve(change) {
    if (canvas.width && frame.q) { veil.width = canvas.width; veil.height = canvas.height; renderer.render(scene, camera); veilInk.drawImage(canvas, 0, 0); veil.style.opacity = 1; veilT = 1.5; }
    change(); snap = true;
}
function look(id) { opened = true; openOverlay(id); $("overlay-back").focus({preventScroll: true}); }
const busy = () => overlay.classList.contains("open") || lightbox.classList.contains("open");
function push(d) { if (body.classList.contains("intro") || flight || tour || game || trip || busy()) return; if (river.on) { river.paddle(d * 26); yawT *= 0.9; pitchT *= 0.9; return; } walk = null; goal = clamp(clamp(goal + d, P - 0.02, P + 0.02)); yawT *= 0.96; pitchT *= 0.96; $("hint").hidden = true; }
addEventListener("wheel", e => push(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -160, 160) * 0.00012), {passive: true});
let drag = null;
canvas.addEventListener("pointerdown", e => { drag = {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: e.pointerType === "touch"}; canvas.setPointerCapture(e.pointerId); if (game && game.g.down) { const p = onPuppet(e); drag.hold = !!p && game.g.down(p); } });
canvas.addEventListener("pointermove", e => {
    if (game && game.g.down && drag && drag.hold) { const p = onPuppet(e); if (p) game.g.drag(p); return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (river.on && drag.touch) { river.paddle(dy * -0.006); river.steer(dx * -0.006); } else if (drag.touch) { push(dy * -0.00024); yawT = clamp(yawT + dx * 0.004, -2.6, 2.6); } else { yawT = clamp(yawT + dx * 0.0035, -2.9, 2.9); pitchT = clamp(pitchT + dy * 0.0028, -0.7, 0.9); }
});
const ray = new THREE.Raycaster();
canvas.addEventListener("pointerup", e => {
    const d = drag; drag = null; if (game && game.g.up) game.g.up(); if (!d || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6 || body.classList.contains("intro") || flight || tour || trip || river.on || (game && game.id !== "photography")) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); ray.far = 40;
    const hit = ray.intersectObjects(clickable, false)[0]; if (!hit) return; if (hit.object.userData.print && (game || current === "photography")) { hit.object.userData.print.open(); return; } if (game) return; if (hit.object.userData.boat) { if (nearLaunch()) launch(hit.object.userData.boat); else walkTo(launchP); } else if (hit.object.userData.heli) { if (nearPad()) takeOff(); } else if (current === hit.object.userData.stop.id) look(current); else walkTo(MENU.find(m => m.id === hit.object.userData.stop.id).P);
});
canvas.addEventListener("pointercancel", () => { drag = null; if (game && game.g.up) game.g.up(); });
let wasLit = false; addEventListener("keydown", () => { wasLit = lightbox.classList.contains("open"); }, true);      // Escape should close only the photo
addEventListener("keydown", e => {
    if (wasLit) return;
    if (e.key === "Escape" && overlay.classList.contains("open") && !lightbox.classList.contains("open")) { $("overlay-back").click(); return; }
    if (game && !busy()) { if (e.key === "Escape") { $("skip").click(); return; } if (!e.metaKey && !e.ctrlKey && !e.altKey && e.target.tagName !== "INPUT" && game.g.key && !(e.repeat && !game.g.holds) && game.g.key(e.key, true)) e.preventDefault(); return; }
    if (tour && !busy() && $("journal").hidden) { const i = HikeTour.at(tour.t, tourPlaces, 0).i, n = HikeTour.STOPS.length - 1; if (e.key === "Escape") endTour(false); else if (e.key === "ArrowRight") tourTo(Math.min(n, i + 1)); else if (e.key === "ArrowLeft") tourTo(Math.max(0, i - 1)); else if (e.key === " " && e.target.tagName !== "BUTTON") pauseTour(); else return; e.preventDefault(); return; }
    if (river.on && !busy()) { const k = BOATKEYS[e.key]; if (k) { e.preventDefault(); river.keys[k] = 1; $("hint").hidden = true; return; } if (e.key === "Escape" && $("journal").hidden) { ashore(); return; } }
    if (e.key === "Escape" && !$("journal").hidden) { journal(false); return; }
    const k = {ArrowUp: 1, w: 1, PageDown: 5, ArrowDown: -1, s: -1, PageUp: -5}[e.key]; if (k && !busy()) { e.preventDefault(); push(k * 0.0045); }
    if (!busy() && (e.key === "ArrowLeft" || e.key === "ArrowRight")) yawT = clamp(yawT + (e.key === "ArrowLeft" ? 0.25 : -0.25), -2.9, 2.9);
});
const BOATKEYS = {ArrowUp: "go", w: "go", ArrowDown: "back", s: "back", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right"};
addEventListener("keyup", e => { if (game && game.g.holds) game.g.key(e.key, false); const k = BOATKEYS[e.key]; if (k) river.keys[k] = 0; });
addEventListener("blur", () => { for (const k in river.keys) river.keys[k] = 0; });
document.querySelectorAll("#paddles button").forEach(b => { const k = b.dataset.key, set = v => e => { river.keys[k] = v; if (v) $("hint").hidden = true; }; b.addEventListener("pointerdown", set(1)); for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, set(0)); b.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); river.keys[k] = 1; } }); b.addEventListener("keyup", set(0)); b.addEventListener("blur", set(0)); b.addEventListener("contextmenu", e => e.preventDefault()); });

// ---------------------------------------------------------------- field journal
let toastT = 0;
function spot(s) { s.seen = true; $("toast").innerHTML = `<b>${s.name}</b>${s.fact}`; $("toast").hidden = false; toastT = 7; tally(); }
function tally() {
    const all = HikeWildlife.SPECIES, n = all.filter(s => s.seen).length; $("wild").textContent = `Wildlife ${n}/${all.length}`; $("wild").setAttribute("aria-label", `Field journal, ${n} of ${all.length} animals spotted`);
    $("journal-list").innerHTML = all.map(s => `<li class="${s.seen ? "seen" : ""}"><b>${s.name}</b>${s.seen ? s.fact : `Not spotted yet. Look ${s.where}.`}</li>`).join(""); $("journal-sum").textContent = n === all.length ? "You found every animal on the trail." : `${n} of ${all.length} spotted`;
}
function journal(open) { $("journal").hidden = !open; $("wild").setAttribute("aria-expanded", open); if (open) { $("toast").hidden = true; $("journal-close").focus({preventScroll: true}); } else $("wild").focus({preventScroll: true}); }
$("wild").onclick = () => journal($("journal").hidden); $("journal-close").onclick = () => journal(false);
$("overlay-back").addEventListener("click", () => { opened = false; const b = game ? null : tour ? $("tour-open") : $("camp").hidden ? null : $("camp-open"); if (b) setTimeout(() => b.focus({preventScroll: true}), 30); });

const nearPad = () => Math.abs(P - (padF - 0.008 * K) * WALK_END) < 0.02;
function takeOff() { $("camp").hidden = true; current = null; flight = {t: 0, time: 34}; walk = null; prof.hidden = true; $("skip").textContent = "Land now"; $("skip").hidden = false; }
function land() { flight = null; prof.hidden = false; $("skip").hidden = true; P = goal = summitP; snap = true; heli.position.set(21, ground(21, -230), -230); heli.rotation.set(0, 0.6, 0); yawT = pitchT = 0; }
$("skip").onclick = () => dissolve(() => game ? stopPlay() : river.on ? ashore() : land());

// ---------------------------------------------------------------- playing with a project up close (the projects are in hike-play.js)
let game = null; const gameEye = V(), gameAt = V();
function startPlay(id) {
    const g = games[id]; if (!g || flight || river.on || tour || trip) return; walk = null; current = null; $("camp").hidden = $("hint").hidden = $("toast").hidden = prof.hidden = true; toastT = hintT = 0; yawT = pitchT = 0; game = {id, g, t: 0, from: eye.clone()}; body.classList.add("playing");
    $("play-title").textContent = g.title; $("play-controls").textContent = ""; $("play").hidden = false; $("skip").textContent = "Back to the trail"; $("skip").hidden = false;
    g.controls($("play-controls"), s => { $("play-say").textContent = s; }, s => { $("play-stat").textContent = s; $("play-stat").hidden = !s; }); $("play-title").focus({preventScroll: true});
}
function stopPlay() { if (!game) return; game.g.leave(); game = null; body.classList.remove("playing"); $("play").hidden = $("skip").hidden = true; prof.hidden = false; placeMenu(); snap = true; }
function gameView() {                                         // glide in from the trail and settle in front of the object
    const v = game.g.view, e = innerWidth / innerHeight < 0.8 && v.tall ? v.tall : v.eye, k = calm ? 1 : smooth(0, 1.8, game.t); game.g.group.localToWorld(gameEye.set(...e)); game.g.group.localToWorld(gameAt.set(...v.at)); eye.lerpVectors(game.from, gameEye, k); return gameAt.clone().sub(eye).normalize();
}
function onPuppet(e) {                                        // where the pointer touches the upright plane the object stands in
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const g = game.g.group, o = g.worldToLocal(ray.ray.origin.clone()), q = g.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction)).sub(o); return Math.abs(q.z) < 1e-4 ? null : o.addScaledVector(q, (0.06 - o.z) / q.z);
}

// ---------------------------------------------------------------- the one-minute tour (its words and timing are in hike-tour.js)
let tour = null;
const tourPlaces = HikeTour.STOPS.map(s => s.id === "lake" ? 1 : MENU.find(m => m.id === s.id).P);
HikeTour.STOPS.forEach((s, i) => { const b = document.createElement("button"); b.setAttribute("aria-label", s.title ? "Go to the lake" : `Go to ${title(s.id)}`); b.innerHTML = "<i></i>"; b.onclick = () => tourTo(i); $("tour-steps").append(b); s.el = b; });
function startTour(sound) {
    if (trip) { trip = null; setMist(0); } if (game) stopPlay(); if (flight) land(); if (river.on) ashore(); if (!$("journal").hidden) $("journal").hidden = true;
    body.classList.remove("intro"); body.classList.add("touring"); walk = null; current = null; $("camp").hidden = $("hint").hidden = $("toast").hidden = prof.hidden = true; toastT = hintT = 0;
    yaw = pitch = yawT = pitchT = 0; P = goal = 0; snap = true; tour = {t: 0, start: 0, trip: null, i: -1, paused: false, shown: -1}; $("tour").hidden = false; $("tour-words").className = ""; $("tour-pause").textContent = "Pause"; if (sound) setSound(true); $("tour-pause").focus({preventScroll: true});
}
function endTour(done) { if (!tour) return; tour = null; setMist(0); body.classList.remove("touring"); $("tour").hidden = true; prof.hidden = false; placeMenu(); goal = P; yawT = pitchT = 0; if (done) tell("Pick a star, or use the trail to visit any stop."); }
function pauseTour(v = !tour.paused) { tour.paused = v; $("tour-pause").textContent = v ? "Play" : "Pause"; }
function tourTo(i) { if (!tour) return; tour.t = HikeTour.STOPS[i].arrive; tour.i = -9; yawT = pitchT = 0; }
function tourStep(dt) {
    if (!tour.paused && !busy() && $("journal").hidden) tour.t += dt; if (tour.t >= HikeTour.total) { endTour(true); return null; }
    const v = HikeTour.at(tour.t, tourPlaces, tour.start), s = HikeTour.STOPS[v.i];
    if (tour.i !== v.i) { const next = tour.i === v.i - 1; tour.i = v.i; if (calm || !next) { tour.t = Math.max(tour.t, s.arrive); dissolve(() => { P = goal = tourPlaces[v.i]; }); return HikeTour.at(tour.t, tourPlaces, tour.start); } tour.trip = plan(v.i ? tourPlaces[v.i - 1] + HikeTour.CREEP : tour.start, tourPlaces[v.i]); }
    if (v.k < 1) { v.trip = tour.trip; if (!v.trip) v.k = 1; } if (v.k >= 1) { setMist(0); }
    if (tour.shown !== v.i && v.read) { tour.shown = v.i; $("tour-title").textContent = s.title || title(s.id); $("tour-line").textContent = s.line; $("tour-open").hidden = s.id === "lake"; $("tour-open").onclick = () => look(s.id); }
    $("tour-words").className = v.read && tour.shown === v.i ? "on" : "";
    HikeTour.STOPS.forEach((q, i) => { q.el.firstChild.style.transform = `scaleX(${clamp((tour.t - q.from) / q.stay)})`; i === v.i ? q.el.setAttribute("aria-current", "step") : q.el.removeAttribute("aria-current"); });
    return v;
}
$("tour-start").onclick = () => startTour(true); $("bar-tour").onclick = () => startTour(false); $("tour-pause").onclick = () => pauseTour(); $("tour-leave").onclick = () => endTour(false);

// ---------------------------------------------------------------- campsite board and elevation profile
function board() {
    let id = null; if (!flight && !river.on && !tour && !game && !trip && !body.classList.contains("intro")) { for (const s of STOPS) if (P > s.P - 0.012 && P < s.P + 0.022) id = s.id; if (!id && nearPad()) id = "heli"; if (nearLaunch()) id = "river"; if (P > summitP - 0.012 && P < summitP + 0.016) id = "center"; }
    if (id === current) return; current = id; if (id) $("hint").hidden = true; const c = $("camp"); c.hidden = !id; if (!id) return;
    const [h, p] = [c.querySelector("h2"), c.querySelector("p")], open = $("camp-open"), alt = $("camp-alt"); alt.hidden = $("camp-play").hidden = true;
    if (id === "river") { h.textContent = "River launch"; p.textContent = "Take a boat out and see who lives along the water. You'll come back to this spot."; open.textContent = "Take the canoe"; open.onclick = () => launch("canoe"); alt.hidden = false; alt.textContent = "Take the kayak"; alt.onclick = () => launch("kayak"); return; }
    if (id === "heli") { h.textContent = "Sunset helicopter ride"; p.textContent = "Fly over the valley and land on the summit, or keep walking up."; open.textContent = "Take the helicopter"; open.onclick = takeOff; return; }
    h.textContent = title(id); p.textContent = id === "center" ? "You made it to the summit. The trail ends at the lake just below, where the stars come out." : panelContent[id].items.map(i => shorten(i.label)).join(", ") + ".";
    const play = $("camp-play"); play.hidden = !games[id]; if (games[id]) { play.textContent = games[id].play; play.onclick = () => startPlay(id); }
    open.textContent = id === "center" ? "Read about me" : "Look inside"; open.onclick = () => look(id);
    const n = MENU.findIndex(m => m.id === id), next = MENU[n + 1]; alt.hidden = false; alt.textContent = id === "center" ? "Walk to the lake" : "Walk on"; alt.onclick = () => walkTo(next.P);
}
const prof = $("profile"), minY = -2, maxY = Math.max(...path.map(p => p.y));
{
    const pts = []; for (let i = 0; i <= 120; i++) { const p = i / 120, y = at(clamp(p / WALK_END)).y; pts.push([p * 1000, 58 - (y - minY) / (maxY - minY) * 50]); }
    prof.pts = pts; prof.querySelector("svg").setAttribute("viewBox", "0 0 1000 60"); $("ridge").setAttribute("d", "M" + pts.map(p => p.join()).join("L"));
    MENU.forEach(m => { const b = document.createElement("button"); b.textContent = m.label; b.setAttribute("aria-label", m.label); b.style.left = m.P * 100 + "%"; b.onclick = () => walkTo(m.P); prof.append(b); m.el = b; });
}
const profY = p => { const i = clamp(p) * 120, k = Math.min(119, Math.floor(i)); return lerp(prof.pts[k][1], prof.pts[k + 1][1], i - k); };
function placeMenu() { const box = prof.clientHeight; MENU.forEach(m => m.el.style.setProperty("--up", box - profY(m.P) - 6 + "px"));
    // nudge neighbouring names apart; each dot stays on its exact spot
    const w = prof.clientWidth, x = MENU.map(m => m.P * w), half = MENU.map(m => m.el.offsetWidth / 2 + 5);
    if (innerWidth > 820) for (let k = 0; k < 40; k++) for (let i = 1; i < x.length; i++) { const o = half[i - 1] + half[i] - (x[i] - x[i - 1]); if (o > 0) { x[i - 1] -= o / 2; x[i] += o / 2; } }
    MENU.forEach((m, i) => { m.el.style.left = x[i] + "px"; m.el.style.setProperty("--dx", m.P * w - x[i] + "px"); });
}
function drawProfile() {
    const n = Math.floor(P * 120); $("walked").setAttribute("d", "M" + [...prof.pts.slice(0, n + 1), [P * 1000, profY(P)]].map(p => p.join()).join("L"));
    $("you").style.left = P * 100 + "%"; $("you").style.top = profY(P) + "px";
    let b = MENU[0]; MENU.forEach(m => { if (Math.abs(m.P - P) < Math.abs(b.P - P)) b = m; }); MENU.forEach(m => m === b ? m.el.setAttribute("aria-current", "step") : m.el.removeAttribute("aria-current"));
}

$("start").onclick = () => begin(true);
function begin(sound) {
    body.classList.remove("intro"); prof.hidden = false; placeMenu(); $("hint").hidden = false; if (sound) setSound(true);
    if (sound && !calm) walk = {from: 0, to: 0.018, t: 0, time: 3.5};
}
function setSound(on) { const s = HikeSound.toggle(on); $("sound").textContent = s ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", s); }
$("sound").onclick = () => setSound();

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); mirror.rt.setSize(Math.ceil(w * renderer.getPixelRatio() * 0.6), Math.ceil(h * renderer.getPixelRatio() * 0.6)); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 72 : 58; camera.updateProjectionMatrix(); placeMenu(); }
addEventListener("resize", resize);

// ---------------------------------------------------------------- every frame
let covered = 0, slow = 0.016, tuned = 2, quality = renderer.getPixelRatio();
let last = 0, clock = 0, soundTick = 0, shift = 0, rise = 0, facingAhead = 1; const boatDir = V();
function frame(dt, draw = true) {
    clock += dt; U.uTime.value = calm ? 3 : clock; const t = U.uTime.value;
    if (walk) { walk.t += dt / walk.time; const k = clamp(walk.t); P = goal = lerp(walk.from, walk.to, k * k * (3 - 2 * k)); if (k >= 1) walk = null; $("hint").hidden = $("hint").hidden || P > 0.03; }
    const leg = tour ? tourStep(dt) : null; if (leg) { P = goal = leg.P; if (!drag) { yawT *= Math.exp(-dt * 1.2); pitchT *= Math.exp(-dt * 1.2); } }
    const before = P, snapped = snap; P += clamp((goal - P) * (1 - Math.exp(-dt * 5)), -0.0034 * dt * facingAhead, 0.0034 * dt * facingAhead);   // about 4 metres a second at most, so light and dark never flicker past
    if (Math.abs(goal - P) < 1e-5) P = goal;
    let day = dayAt(P);
    yaw += (yawT - yaw) * (1 - Math.exp(-dt * 9)); pitch += (pitchT - pitch) * (1 - Math.exp(-dt * 9));
    let dir, ride = 0;
    if (flight) {
        flight.t += dt / flight.time; const k = clamp(flight.t), e = k * k * (3 - 2 * k) * 0.5 + k * 0.5; day = lerp(0.765, 0.865, k);
        const p = flightPath.getPointAt(e), q = flightPath.getPointAt(Math.min(1, e + 0.012)), q2 = flightPath.getPointAt(Math.min(1, e + 0.05)); heli.position.copy(p);
        tmp.copy(q).sub(p); if (tmp.lengthSq() > 1e-4) { const h = Math.atan2(tmp.x, tmp.z), h2 = Math.atan2(q2.x - p.x, q2.z - p.z); let turn = Math.atan2(Math.sin(h2 - h), Math.cos(h2 - h)); if (k > 0.04 && k < 0.97) { let dh = Math.atan2(Math.sin(h - heli.rotation.y), Math.cos(h - heli.rotation.y)); heli.rotation.y += dh * (1 - Math.exp(-dt * 3)); } heli.rotation.order = "YXZ"; heli.rotation.x = lerp(heli.rotation.x, 0.1, dt * 2); heli.rotation.z = lerp(heli.rotation.z, -turn * 0.7, Math.min(1, dt * 2)); }
        const a = heli.rotation.y + 0.55 * Math.sin(k * 5), lift = smooth(0, 0.08, k); want.set(p.x - Math.sin(a) * 15, p.y + 4.2 + lift * 1.4, p.z - Math.cos(a) * 15); want.y = Math.max(want.y, ground(want.x, want.z) + 2.5);
        if (!flight.cam) flight.cam = eye.clone(); flight.cam.lerp(want, 1 - Math.exp(-dt * (1 + lift * 3))); eye.copy(flight.cam); dir = tmp.copy(p).setY(p.y + 2.4).sub(eye).normalize().clone(); if (flight.t >= 1) { land(); dir = trailView(P); }
    } else if (river.on) { dir = boatDir; const k = river.step(dt, t, eye, dir); ride = lerp(3, 16, k); const b = river.on; U.uBoat.value.set(b.x, b.z, b.h, clamp(Math.abs(b.v) / 3)); 
    } else if (trip) { trip.t += dt / trip.time; dir = hikeOn(trip, clamp(trip.t), trip.time); if (trip.t >= 1) { P = goal = trip.b; trip = null; setMist(0); }
    } else if (leg && leg.k < 1 && !calm) { dir = hikeOn(leg.trip, leg.k, HikeTour.STOPS[leg.i].walk);
    } else if (game) { game.t += dt; dir = gameView(); ride = 6;
    } else { dir = trailView(P); stride(Math.abs(P - before)); }
    camera.position.copy(eye);
    shift += ((innerWidth <= 820 ? 0 : leg ? (HikeTour.STOPS[leg.i].id === "lake" ? 0 : -0.12) : current && current !== "center" ? 0.12 : 0) - shift) * (snap ? 1 : 1 - Math.exp(-dt * 2.5));
    rise += ((game ? (innerWidth <= 820 ? 0.17 : 0.11) : 0) - rise) * (snap ? 1 : 1 - Math.exp(-dt * 2.5)); camera.setViewOffset(innerWidth, innerHeight, innerWidth * shift, innerHeight * rise, innerWidth, innerHeight);
    mLook.lookAt(eye, tmp.copy(eye).add(dir), V(0, 1, 0)); qWant.setFromRotationMatrix(mLook);
    if (!frame.q) frame.q = qWant.clone(); if (snap) frame.q.copy(qWant); else if (ride || flight) frame.q.slerp(qWant, 1 - Math.exp(-dt * (ride || 5))); else frame.q.rotateTowards(qWant, Math.min((leg ? 0.2 : 0.3) * dt, frame.q.angleTo(qWant) * (1 - Math.exp(-dt * 3.2)))); snap = false;   // never turns faster than about 17 degrees a second, or 11 on the tour
    camera.quaternion.copy(frame.q); if (Math.abs(yaw) + Math.abs(pitch) > 1e-4) { camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)); camera.rotateX(pitch); }
    lakeside.visible = Math.hypot(eye.x - LAKE.x, eye.z - LAKE.z) < 150;                        // skip small things too far away to see
    [...STOPS, summitCamp].forEach(c => { if (c.group) c.group.visible = c.pos.distanceTo(eye) < 130; });
    const going = trip || (leg && leg.k < 1 && leg.trip); if (going) day = lerp(dayAt(going.a), dayAt(going.b), smooth(0.2, 0.8, trip ? clamp(trip.t) : leg.k));   // the light changes slowly on the way
    setDay(day); U.uFog.value.multiplyScalar(1 - 0.15 * U.uMist.value); rotor.fly(!!flight);
    U.uAir.value = flight ? 0.8 : 1;
    {   // how much is rushing past the eye, from walking or paddling; it brings on a light haze
        facingAhead = ride || flight ? 1 : lerp(1, 0.12, smooth(0.1, 0.5, frame.q.angleTo(qWant)));
        const go = river.on ? 0.7 * clamp(Math.abs(river.on.v) / 1.8) : flight || game || tour || trip || snapped ? 0 : clamp(Math.abs(P - before) / Math.max(dt, 0.001) / 0.0046); const want = smooth(0.3, 0.95, go); U.uRush.value += (want - U.uRush.value) * (1 - Math.exp(-dt * (want > U.uRush.value ? 5 : 1.6)));
    }
    spin.forEach(f => f(t)); for (const id in games) if (games[id].group && (game ? game.id === id : games[id].group.parent.visible)) games[id].update(t, dt);
    if (veilT > 0) { veilT -= dt; veil.style.opacity = smooth(0, 1.5, veilT); if (veilT <= 0) veil.width = veil.height = 1; }
    let fire = 0; { let b = null, bd = 60; [...STOPS, summitCamp, {fire: lantern}].forEach(s => { const d = s.fire.distanceTo(eye); if (d < bd) { bd = d; b = s; } }); if (b) { const k = smooth(0.5, 0.85, day); fire = smooth(26, 5, bd); U.uLamp.value.set(b.fire.x, b.fire.y, b.fire.z, (0.18 + 1.0 * k) * (0.97 + 0.03 * Math.sin(t * 0.8)) * smooth(60, 40, bd)); } else U.uLamp.value.w = 0; }
    const show = flight || going ? 0 : smooth(0.955, 0.995, P); lineMat.uniforms.on.value = show;
    $("stars").classList.toggle("on", show > 0.9); if (show > 0.9) NODES.forEach(n => { tmp.copy(n.dir).multiplyScalar(2000).add(eye).project(camera); const x = (tmp.x + 1) / 2 * innerWidth, y = (1 - tmp.y) / 2 * innerHeight; n.el.style.transform = tmp.z < 1 ? `translate(${x}px,${y}px) translateY(-50%)` : "translate(-999px,0)"; });
    board(); drawProfile();
    { camera.updateMatrixWorld(); const s = wild.update(t, dt, eye, camera, !flight && !tour && !game && !trip && !body.classList.contains("intro") && !busy()); if (s && toastT < 4.5) spot(s); }
    if (toastT > 0 && (toastT -= dt) <= 0) $("toast").hidden = true;
    if (hintT > 0 && (hintT -= dt) <= 0) $("hint").hidden = true;
    if ((soundTick += dt) > 0.4) { soundTick = 0; const rd = onBridgeNow(eye) || river.on ? 0 : Math.abs(eye.z - riverZ(eye.x)); HikeSound.update({day, river: Math.max(smooth(90, 8, rd), 0.35 * smooth(1.9, 1.1, shore(eye.x, eye.z))), heli: flight ? 1 : nearPad() ? 0.06 : 0, fire}); }
    if (draw) { reflect(); renderer.render(scene, camera); }
}
document.fonts.load('700 40px "National Park"').catch(() => {}).then(() => {
    [...STOPS, summitCamp].forEach(camp); launchSign(); tally(); resize(); frame(0.016);
    const b = $("start"); b.disabled = false; b.textContent = "Start the hike";
    $("tour-start").disabled = false; if (location.hash === "#tour") startTour(false);
    const jump = MENU.find(m => m.id === location.hash.slice(1)); if (jump) { begin(false); P = goal = jump.P; snap = true; }
    window.hike = {go(p) { P = goal = p; walk = null; snap = true; yaw = yawT = pitch = pitchT = 0; }, begin, step: frame, takeOff, stops: MENU, launch, ashore, river, wild, games, startPlay, stopPlay, startTour, endTour, tourAt(t) { if (!tour) startTour(false); tour.t = t; }, get tour() { return tour; }, shoot(x, y, z, a, b, c) { camera.clearViewOffset(); camera.position.set(x, y, z); camera.lookAt(a, b, c); camera.updateMatrixWorld(); renderer.render(scene, camera); }, look(y, p = 0) { yaw = yawT = y; pitch = pitchT = p; }, stats: () => renderer.info.render, flightTo(k) { if (!flight) takeOff(); flight.t = k; }, manual: false};
    requestAnimationFrame(function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!window.hike.manual && !document.hidden) {
        covered = overlay.classList.contains("open") ? covered + dt : 0; if (covered > 0.6) return;
        frame(dt); slow += (dt - slow) * 0.03;
        if (clock - tuned > 3 && slow > 0.028 && quality > 0.65) { quality *= 0.82; tuned = clock; slow = 0.02; renderer.setPixelRatio(quality); resize(); }
    } });
});
})();
