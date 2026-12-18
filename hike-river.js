// The canoe and kayak: the boats themselves, and how they handle on the river.
const HikeRiver = (() => {
const BOATS = {
    canoe: {name: "canoe", top: 1.8, turn: 0.75, seat: [0, 0.98, -0.75]},
    kayak: {name: "kayak", top: 2.3, turn: 1.0, seat: [0, 0.82, -0.45]},
};
const ENDS = 136;                 // how far up and down the river you can go

function build(kit) {
    const {THREE, scene, put, Box, Cyl, Ball, V, lerp, clamp, smooth, solid, riverZ, WATER, ground, WOOD, PALE, DARK} = kit;
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

    // closed = false gives an open canoe, true gives a kayak with a deck
    function hull(width, depth, length, sheer, closed) {
        const pts = [], idx = [], n = 26, q = closed ? 18 : 10, full = closed ? Math.PI * 2 : Math.PI;
        for (let i = 0; i <= n; i++) {
            const t = i / n * 2 - 1, e = Math.max(0, 1 - t * t), w = width * Math.pow(e, closed ? 0.8 : 0.55) + 0.004, rise = sheer * t * t * t * t, d = depth * (0.5 + 0.5 * Math.pow(e, 0.3));
            for (let j = 0; j <= q; j++) { const a = j / q * full, s = Math.sin(a); pts.push(-Math.cos(a) * w, rise + depth - (s > 0 ? s * d : s * depth * 0.42 * Math.pow(e, 0.5)), t * length / 2); if (i < n && j < q) { const o = i * (q + 1) + j; idx.push(o, o + 1, o + q + 1, o + 1, o + q + 2, o + q + 1); } }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pts.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    function rail(width, depth, length, sheer, side) {
        const c = []; for (let i = 0; i <= 26; i++) { const t = (i / 26 * 2 - 1) * 0.995, e = Math.max(0, 1 - t * t); c.push(V(side * (width * Math.pow(e, 0.55) + 0.01), sheer * t * t * t * t + depth, t * length / 2)); }
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 40, 0.022, 6);
    }
    const paddleBlade = () => { const s = new THREE.Shape(); s.moveTo(-0.025, 0); s.quadraticCurveTo(-0.12, -0.12, -0.095, -0.4); s.quadraticCurveTo(0, -0.5, 0.095, -0.4); s.quadraticCurveTo(0.12, -0.12, 0.025, 0); return new THREE.ExtrudeGeometry(s, {depth: 0.016, bevelEnabled: false, curveSegments: 8}); };
    function make(kind) {
        const g = new THREE.Group(), paddle = new THREE.Group(); g.add(paddle);
        if (kind === "canoe") {
            put(g, hull(0.46, 0.46, 5.0, 0.3, false), solid("#a8432f"), 0, -0.1, 0); for (const s of [-1, 1]) put(g, rail(0.46, 0.46, 5.0, 0.3, s), PALE, 0, -0.1, 0);
            put(g, Box(0.8, 0.035, 0.24), PALE, 0, 0.24, 1.35); put(g, Box(0.84, 0.035, 0.24), PALE, 0, 0.24, -1.0); put(g, Cyl(0.02, 0.02, 0.92, 8), PALE, 0, 0.33, 0.45, 0, 0, Math.PI / 2);
            for (let z = -1.7; z < 1.9; z += 0.24) { const w = 0.46 * Math.pow(1 - Math.pow(z / 2.5, 2), 0.55); const r = put(g, new THREE.TorusGeometry(1, 0.012, 5, 18, Math.PI), PALE, 0, 0.36, z); r.scale.set(w * 0.985, 0.43, 1); r.rotation.z = Math.PI; }
            const pack = put(g, Ball(0.2, 12), solid("#4d6f95"), 0.02, 0.16, 1.82); pack.scale.set(0.85, 0.9, 1.1);
            put(paddle, Cyl(0.016, 0.018, 1.15, 8), WOOD, 0, -0.1, 0); put(paddle, Cyl(0.02, 0.02, 0.13, 8), WOOD, 0, 0.48, 0, 0, 0, Math.PI / 2); put(paddle, paddleBlade(), PALE, 0, -0.64, -0.008);
        } else {
            put(g, hull(0.33, 0.24, 4.7, 0.16, true), solid("#e0a32e"), 0, -0.1, 0); const rim = put(g, new THREE.TorusGeometry(1, 0.06, 8, 30), DARK, 0, 0.245, -0.35, Math.PI / 2); rim.scale.set(0.255, 0.46, 0.4);
            const well = put(g, new THREE.CircleGeometry(1, 24), DARK, 0, 0.236, -0.35, -Math.PI / 2); well.scale.set(0.24, 0.44, 1);
            for (const z of [0.85, 1.15]) for (const s of [-1, 1]) put(g, Cyl(0.007, 0.007, 0.42, 5), DARK, s * 0.08, 0.232, z, Math.PI / 2, 0, s * (z > 1 ? 0.6 : -0.6)); const hatch = put(g, Ball(0.14, 14), DARK, 0, 0.2, 1.55); hatch.scale.set(1, 0.25, 1);
            put(paddle, Cyl(0.015, 0.015, 1.75, 8), DARK, 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) put(paddle, paddleBlade(), solid("#d8562f"), s * 0.86, 0, 0, 0, 0, s * Math.PI / 2);
        }
        g.userData = {kind, paddle}; return g;
    }

    // ---- the launch: a short dock between Craft and Writing
    const X = kit.launchX, bank = riverZ(X), dock = new THREE.Group(); dock.position.set(X, WATER + 0.5, bank); scene.add(dock);
    for (let z = -16.6; z < -8.6; z += 0.36) put(dock, Box(1.8, 0.08, 0.31), WOOD, 0, 0, z, 0, Math.sin(z * 37) * 0.014);
    for (const s of [-1, 1]) { put(dock, Box(0.1, 0.15, 8), WOOD, s * 0.78, -0.11, -12.6); for (const z of [-14, -11.4, -8.8]) put(dock, Cyl(0.09, 0.1, 2.6, 8), solid("#5a4330", {wood: 1, moss: 1}), s * 0.98, -0.55, z); }
    const moored = {canoe: make("canoe"), kayak: make("kayak")};
    const beach = (g, x, z, turn) => { const tip = d => ground(x + Math.sin(turn) * d, z + Math.cos(turn) * d); g.position.set(x, ground(x, z) + 0.13, z); g.rotation.set(Math.atan2(tip(-1.8) - tip(1.8), 3.6), turn, g === moored.canoe ? 0.12 : -0.08, "YXZ"); };
    beach(moored.canoe, X - 2.6, bank - 25.4, 0.75); beach(moored.kayak, X + 0.9, bank - 24.2, 0.55);           // pulled up beside the path
    moored.canoe.userData.paddle.position.set(0.1, 0.36, 0.1); moored.canoe.userData.paddle.rotation.set(Math.PI / 2 - 0.06, 0, 0.2); moored.kayak.userData.paddle.position.set(0, 0.3, 0.35); moored.kayak.userData.paddle.rotation.y = 0.35;
    const riding = {canoe: make("canoe"), kayak: make("kayak")};
    for (const k in moored) { scene.add(moored[k]); moored[k].traverse(o => { if (o.isMesh) { o.userData.boat = k; kit.clickable.push(o); } }); riding[k].visible = false; scene.add(riding[k]); }

    let b = null; const keys = {left: 0, right: 0, go: 0, back: 0};
    return {
        BOATS, keys,
        get on() { return b; },
        board(kind, from) { const s = BOATS[kind]; b = {kind, s, x: X, z: bank - 5.5, h: 1.35, v: 0.5, w: 0, power: 0, phase: 0, t: 0, from: from.clone(), steer: 0}; riding[kind].visible = true; moored[kind].visible = false; },
        leave() { if (!b) return; riding[b.kind].visible = false; moored[b.kind].visible = true; b = null; for (const k in keys) keys[k] = 0; },
        paddle(d) { if (b) b.power = clamp(b.power + d, -0.6, 1.15); },
        steer(d) { if (b) b.steer = clamp(b.steer + d, -1, 1); },
        // Moves the boat one step and returns where the camera sits and looks.
        step(dt, t, eye, dir) {
            const want = keys.go - keys.back * 0.6; if (want) b.power += (want - b.power) * (1 - Math.exp(-dt * 4)); else b.power *= Math.exp(-dt * 0.55);
            b.v += (b.power * b.s.top - b.v) * (1 - Math.exp(-dt * 0.9));
            const turn = keys.left - keys.right + b.steer; b.steer *= Math.exp(-dt * 1.6);
            b.w += (clamp(turn, -1, 1) * b.s.turn - b.w) * (1 - Math.exp(-dt * 2.6)); b.h += b.w * dt;
            // follow the bends, stay off the banks, and come about at either end
            const slope = 16 / 52 * Math.cos(b.x / 52), len = Math.hypot(1, slope); let along = Math.atan2(1, slope); if (Math.cos(b.h - along) < 0) along += Math.PI;
            const off = b.z - riverZ(b.x), edge = smooth(4, 7, Math.abs(off)), end = Math.abs(b.x) > ENDS - 8;
            if (end && Math.sin(b.h) * b.x > -0.5 * Math.abs(b.x)) { b.h += clamp(wrap((b.x > 0 ? -Math.PI / 2 : Math.PI / 2) - b.h), -1, 1) * dt * 0.8; }
            else b.h += wrap(along - b.h) * dt * (Math.abs(turn) > 0.15 ? edge * 1.4 : 0.22 + 0.1 * Math.abs(b.v) + edge);
            const current = 0.42 * (1 - smooth(ENDS - 14, ENDS, Math.abs(b.x)) * (b.x > 0 ? 1 : 0));
            b.x += (Math.sin(b.h) * b.v + current / len) * dt; b.z += (Math.cos(b.h) * b.v + current * slope / len) * dt;
            b.x = clamp(b.x, -ENDS, ENDS); const o = b.z - riverZ(b.x), sd = Math.sign(o); let room = 7; while (room > 1.5 && ground(b.x, riverZ(b.x) + sd * (room + 1.3)) > WATER - 0.35) room -= 0.5; if (Math.abs(o) > room) b.z -= (o - sd * room) * (1 - Math.exp(-dt * 5));
            const g = riding[b.kind], bob = kit.calm ? 0 : 1; g.position.set(b.x, WATER - 0.03 + Math.sin(t * 1.3) * 0.022 * bob, b.z); g.rotation.set(Math.sin(t * 1.1) * 0.008 * bob, b.h, Math.sin(t * 0.9) * 0.014 * bob - b.w * 0.05, "YXZ");
            // the paddle stroke
            const work = clamp(Math.abs(b.power) * 1.3 + Math.abs(b.w) * 0.5), before = b.phase; b.phase += dt * (1.7 + 1.1 * work) * (work > 0.08 ? 1 : 0) * (b.power < -0.05 ? -1 : 1); const s = Math.sin(b.phase), c = Math.cos(b.phase), p = g.userData.paddle;
            if (b.kind === "canoe") { p.position.set(-0.6, 0.42 + Math.max(0, -s) * 0.16 * work, 0.62 + c * 0.36 * work); p.rotation.set(-c * 0.6 * work - (1 - work) * 0.35, 0, -0.14); }
            else { p.position.set(0, 0.42 + 0.03 * Math.abs(s) * work, 0.6); p.rotation.set(0, -c * 0.36 * work, s * 0.36 * work + 0.05); }
            if (work > 0.2 && Math.floor(before / Math.PI) !== Math.floor(b.phase / Math.PI) && (b.kind === "kayak" || Math.floor(b.phase / Math.PI) % 2 === 0)) kit.cue("paddle");
            b.t += dt; const k = kit.calm ? 1 : smooth(0, 1.6, b.t), [sx, sy, sz] = b.s.seat;
            eye.set(b.x + Math.sin(b.h) * sz + Math.cos(b.h) * sx, g.position.y + sy, b.z + Math.cos(b.h) * sz); eye.lerpVectors(b.from, eye, k);
            dir.set(Math.sin(b.h), -0.085, Math.cos(b.h)).normalize(); return k;
        },
    };
}
return {build};
})();
