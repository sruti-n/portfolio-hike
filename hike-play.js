// The playable projects. Each one builds its own object at its campsite and says what the controls do.
//   view: where the camera sits and looks, measured from the object.   say(text): updates the line under the title.
const HikePlay = (() => {
function build(kit) {
    const {THREE, put, Box, Cyl, Ball, V, lerp, clamp, smooth, solid, WOOD, PALE, DARK, STEEL, CANVAS, calm} = kit;
    const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const button = (box, text, fn, key) => { const b = document.createElement("button"); b.textContent = text; if (key) b.dataset.key = key; b.onclick = fn; box.append(b); return b; };
    const hold = (box, text, set) => { const b = button(box, text, null); b.classList.add("hold"); b.addEventListener("pointerdown", () => set(1)); for (const n of ["pointerup", "pointercancel", "pointerleave", "blur", "keyup"]) b.addEventListener(n, () => set(0)); b.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set(1); } }); b.addEventListener("contextmenu", e => e.preventDefault()); return b; };

    // ------------------------------------------------------------ Research: the qubit clock
    // The arm is one qubit, seen side on. Up is 0 and down is 1. Right and left are equal superpositions of the two.
    // x and z are the two halves of the qubit's state. The H gate swaps them. Noise slowly eats x, which is decoherence.
    const research = (() => {
        let arm, leds = [], x = 0, z = 1, dir = 0, shown = 0, glow = 1, noise = 0, idle = 0, seen = [0, 0], say = () => {}, show = () => {}, playing = false, wob = 0, lastH = false;
        const zero = new THREE.Color("#4cc9d6"), one = new THREE.Color("#f2a541"), both = new THREE.Color("#a68be0"), gray = new THREE.Color("#5c625f"), c = new THREE.Color(), pale = new THREE.Color("#f1ead6");
        const sure = () => Math.hypot(x, z), chance0 = () => (1 + z) / 2;
        function h() { [x, z] = [z, x]; if (sure() > 0.03) dir = Math.atan2(x, z); else dir = wrap(Math.PI / 2 - dir); idle = 0; kit.cue("wood"); const p = chance0();
            say(Math.abs(p - 0.5) < 0.02 ? (lastH && sure() < 0.5 ? "Too much noise got in. The second H can't bring it back, so the result is still random." : "Superposition: the qubit is 0 and 1 at once. Measure it and either answer is equally likely.") : p > 0.98 ? "The second H undid the first. It's certain to be 0 again." : p < 0.02 ? "The second H undid the first. It's certain to be 1 again." : `Noise blurred it. The second H only partly undid the first, so there's now a ${Math.round(Math.max(p, 1 - p) * 100)}% chance of ${p > 0.5 ? 0 : 1}.`); lastH = !lastH; show(); }
        function measure() { const p = chance0(), was = Math.abs(p - 0.5) < 0.45, r = Math.random() < p ? 0 : 1; x = 0; z = r ? -1 : 1; dir = r ? Math.PI : 0; seen[r]++; idle = 0; lastH = false; kit.cue("wood"); say(was ? `It landed on ${r}. Measuring made it pick one. Press H to try again.` : `It's ${r}, as expected. Press H first to put it in superposition.`); show(); }
        function reset(quiet) { x = 0; z = 1; dir = 0; idle = 0; lastH = false; if (!quiet) seen = [0, 0]; say("The arm points up, so this qubit is 0 for certain. Press H to put it in superposition."); show(); }
        return {
            title: "Qubit clock", play: "Try the qubit clock", view: {eye: [0, 1.95, 2.5], at: [0, 1.72, 0], tall: [0, 1.95, 3.3]},
            make(g) {
                for (const s of [-0.45, 0.45]) put(g, Cyl(0.05, 0.07, 1.5), WOOD, s, 0.75, -0.06); put(g, Cyl(0.74, 0.74, 0.08, 56), DARK, 0, 1.75, -0.01, Math.PI / 2); put(g, new THREE.TorusGeometry(0.74, 0.028, 8, 64), PALE, 0, 1.75, 0.03);
                leds = Array.from({length: 24}, (_, i) => { const a = i / 24 * TAU, m = new THREE.MeshBasicMaterial({color: 0x333333}), o = put(g, Ball(i % 6 ? 0.03 : 0.047, 10), m, Math.sin(a) * 0.61, 1.75 + Math.cos(a) * 0.61, 0.05); return {a, m, o, v: 0}; });
                arm = group(g, 0, 1.75, 0.08); put(arm, Box(0.055, 0.5, 0.028), PALE, 0, 0.21, 0); put(arm, new THREE.ConeGeometry(0.06, 0.12, 4), PALE, 0, 0.5, 0); put(arm, Box(0.07, 0.14, 0.03), PALE, 0, -0.09, 0); put(g, Cyl(0.075, 0.075, 0.07, 24), STEEL, 0, 1.75, 0.1, Math.PI / 2);
            },
            controls(box, talk, stat) {
                playing = true; say = talk; const bh = button(box, "H gate", h, "h"); bh.classList.add("main"); button(box, "Measure", measure, "m").classList.add("main");
                const l = document.createElement("label"); l.innerHTML = `Noise <input type="range" min="0" max="100" value="${Math.round(noise * 100)}">`; const inp = l.firstElementChild; inp.oninput = () => { noise = inp.value / 100; idle = 0; say(noise ? "With noise on, a superposition fades the longer you wait. Press H, wait, then press H again." : "Noise is off, so a superposition lasts until you measure it."); }; box.append(l); button(box, "Start over", () => { noise = 0; inp.value = 0; reset(); });
                show = () => { const p = Math.round(chance0() * 100); stat(`Chance of 0: ${p}%. Chance of 1: ${100 - p}%.${seen[0] + seen[1] ? ` Measured so far: 0 came up ${seen[0]}, 1 came up ${seen[1]}.` : ""}`); }; reset();
            },
            leave() { playing = false; noise = 0; reset(); say = show = () => {}; },
            update(t, dt) {
                if (playing) { if (noise) { const b = Math.round(chance0() * 100); x *= Math.exp(-dt * noise * 0.75); if (Math.round(chance0() * 100) !== b) show(); } if ((idle += dt) > 45 && (z < 1 || x || seen[0] + seen[1])) reset(); }
                else { const k = Math.floor(t / 9) % 2; [x, z] = k ? [1, 0] : [0, 1]; dir = k ? Math.PI / 2 : 0; }   // on its own it slowly turns between 0 and superposition
                const blur = 1 - Math.min(1, sure()); shown += wrap(dir - shown) * (1 - Math.exp(-dt * 2.2)); glow += (1 - blur - glow) * (1 - Math.exp(-dt * 1.6)); wob += dt;
                const drift = blur * (Math.sin(wob * 1.9) * 0.16 + Math.sin(wob * 3.1 + 1) * 0.09) + (playing && noise ? Math.sin(wob * 2.3) * 0.02 * noise : 0); arm.rotation.z = -(shown + (calm ? 0 : drift));
                for (const l of leds) { const d = Math.abs(wrap(l.a - shown)), near = Math.exp(-d * d * 7), up = Math.cos(shown); const want = (l.a % (TAU / 4) < 0.01 ? 0.3 : 0.12) + near * 0.95; l.v += (want - l.v) * (1 - Math.exp(-dt * 3)); c.copy(both).lerp(up > 0 ? zero : one, smooth(0.15, 0.95, Math.abs(up))).lerp(gray, (1 - glow) * 0.85); l.m.color.copy(c).multiplyScalar(l.v); if (near > 0.5) l.m.color.lerp(pale, (near - 0.5) * 0.35 * glow); }
            },
            key(k) { if (k === "h") h(); else if (k === "m") measure(); else if (k === "r") reset(); else return false; return true; },
            test: () => ({x, z, p0: chance0(), seen: [...seen], noise}), set noise(v) { noise = v; },
        };
    })();

    // ------------------------------------------------------------ Engineering: robot sumo
    const engineering = (() => {
        const RING = 1.12, SIZE = 0.2, TOP = 0.62; let me, foe, hub, say = () => {}, stat = () => {}, playing = false, wait = 0, over = "", score = [0, 0], think = 0, aim = 0; const keys = {up: 0, down: 0, left: 0, right: 0}, HOME = [[-0.5, Math.PI / 2], [0.5, -Math.PI / 2]];
        function robot(g, paint, trim) {
            const o = group(g, 0, TOP, 0); put(o, Box(0.3, 0.1, 0.3), PALE, 0, 0.11, -0.01); put(o, Box(0.24, 0.07, 0.2), solid(paint), 0, 0.19, -0.03); put(o, Box(0.36, 0.15, 0.03), solid(paint), 0, 0.085, 0.175, -0.5); put(o, Box(0.1, 0.02, 0.08), DARK, 0, 0.235, -0.05); put(o, Ball(0.018, 8), solid(trim, {glow: 0.5}), 0.07, 0.235, 0.05);
            const wheels = []; for (const x of [-0.175, 0.175]) for (const z of [-0.1, 0.09]) { const w = group(o, x, 0.065, z); put(w, Cyl(0.065, 0.065, 0.045, 16), DARK, 0, 0, 0, 0, 0, Math.PI / 2); put(w, Box(0.05, 0.09, 0.016), STEEL); wheels.push(w); } return {o, wheels, x: 0, z: 0, h: 0, v: 0, fall: 0, roll: 0};
        }
        function line() { [me, foe].forEach((r, i) => { r.x = HOME[i][0]; r.z = 0; r.h = HOME[i][1]; r.v = r.fall = 0; }); }
        function round() { line(); over = ""; wait = 1.2; aim = 0; say("Push the teal robot out of the ring."); stat(`You ${score[0]}, rival ${score[1]}. First to 2 wins.`); }
        function fresh() { score = [0, 0]; round(); }
        function end(win) { score[win ? 0 : 1]++; over = win ? "win" : "lose"; wait = 2.6; kit.cue("thud"); const done = Math.max(...score) >= 2; stat(`You ${score[0]}, rival ${score[1]}.${done ? "" : " First to 2 wins."}`); say(done ? (win ? "You win the match! Press Start over for another." : "The rival wins this match. Press Start over and go again.") : win ? "Pushed it out! Next round coming up." : "You went out of the ring. Next round coming up."); if (done) wait = Infinity; }
        function drive(r, go, turn, top, dt) { r.v += (go * top - r.v) * (1 - Math.exp(-dt * 5)); r.h += turn * 2.5 * dt; }
        return {
            title: "Robot sumo", play: "Drive the sumo robot", view: {eye: [0, 2.3, 2.3], at: [0, 0.55, 0.12], tall: [0, 3.7, 3.4]},
            make(g) {
                put(g, Cyl(0.05, 0.1, 3.4), PALE, 1.9, 1.7, -1.3); put(g, Box(0.2, 0.2, 0.5), PALE, 1.9, 3.4, -1.2); hub = group(g, 1.9, 3.4, -0.9); put(hub, Cyl(0.1, 0.1, 0.12), DARK, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) { const b = group(hub); b.rotation.z = i * TAU / 3; put(b, Box(0.2, 1.15, 0.03), CANVAS, 0, 0.66, 0, 0, 0.35); }
                put(g, Cyl(0.6, 0.75, 0.46, 14), WOOD, 0, 0.23, 0); put(g, Cyl(RING + 0.1, RING + 0.16, 0.14, 56), DARK, 0, 0.53, 0); put(g, Cyl(RING, RING, 0.02, 56), CANVAS, 0, 0.602, 0); put(g, Cyl(RING - 0.07, RING - 0.07, 0.02, 56), solid("#3b3a36"), 0, 0.606, 0); for (const x of [-0.2, 0.2]) put(g, Box(0.035, 0.012, 0.34), solid("#a3622c"), x, 0.614, 0);
                me = robot(g, "#d9772b", "#ffe0a0"); foe = robot(g, "#2f8287", "#a6f0e6"); line();
            },
            controls(box, talk, s) { playing = true; say = talk; stat = s; hold(box, "Left", v => { keys.left = v; }); hold(box, "Forward", v => { keys.up = v; }).classList.add("main"); hold(box, "Right", v => { keys.right = v; }); hold(box, "Back", v => { keys.down = v; }); button(box, "Start over", fresh); fresh(); },
            leave() { playing = false; for (const k in keys) keys[k] = 0; line(); say = stat = () => {}; },
            update(t, dt) {
                hub.rotation.z = -t * 0.55; const all = [me, foe];
                if (playing) {
                    if (wait > 0) { wait -= dt; if (wait <= 0 && over) round(); }
                    if (!over && wait <= 0) {
                        drive(me, keys.up - keys.down * 0.8, keys.left - keys.right, 0.78, dt);
                        // the rival turns to face you, rushes, then backs off to think; near the edge it heads for the middle
                        think -= dt; if (think <= 0) { think = 0.7 + Math.random() * 1.1; aim = Math.random() < 0.22 ? -0.5 : 0.72 + Math.random() * 0.28; } const edge = Math.hypot(foe.x, foe.z) > RING * 0.72, tx = edge ? me.x * 0.3 : me.x, tz = edge ? me.z * 0.3 : me.z, turn = wrap(Math.atan2(tx - foe.x, tz - foe.z) - foe.h); drive(foe, (edge ? 0.7 : aim) * (Math.abs(turn) > 1 ? 0.25 : 1), clamp(turn * 1.6, -0.78, 0.78), 0.65, dt);
                        for (const r of all) { r.x += Math.sin(r.h) * r.v * dt; r.z += Math.cos(r.h) * r.v * dt; }
                        const dx = foe.x - me.x, dz = foe.z - me.z, d = Math.hypot(dx, dz) || 0.001, lap = SIZE * 2 - d; if (lap > 0) { const nx = dx / d, nz = dz / d, a = Math.max(0, (Math.sin(me.h) * nx + Math.cos(me.h) * nz) * me.v), b = Math.max(0, -(Math.sin(foe.h) * nx + Math.cos(foe.h) * nz) * foe.v), s = a + b > 0.02 ? a / (a + b) : 0.5; me.x -= nx * lap * (1 - s); me.z -= nz * lap * (1 - s); foe.x += nx * lap * s; foe.z += nz * lap * s; me.v *= 1 - dt * 1.2; foe.v *= 1 - dt * 1.2; }
                        const mine = Math.hypot(me.x, me.z) > RING, theirs = Math.hypot(foe.x, foe.z) > RING; if (mine || theirs) end(theirs && (!mine || Math.hypot(foe.x, foe.z) >= Math.hypot(me.x, me.z)));
                    }
                } else if (!calm) { const a = t * 0.22; me.x = Math.sin(a) * 0.55; me.z = Math.cos(a) * 0.55; me.h = a + Math.PI / 2; me.v = 0.12; foe.x = -me.x; foe.z = -me.z; foe.h = me.h + Math.PI; foe.v = 0.12; }
                for (const r of all) { const out = Math.hypot(r.x, r.z) > RING; r.fall += ((out && playing ? 1 : 0) - r.fall) * (1 - Math.exp(-dt * 4)); const k = 1 + r.fall * 0.12; r.o.position.set(r.x * k, TOP - r.fall * 0.2, r.z * k); r.o.rotation.set(0, r.h, 0); if (r.fall > 0.02) r.o.rotateOnWorldAxis(V(r.z, 0, -r.x).normalize(), r.fall * 0.5); r.roll += r.v * dt / 0.065; r.wheels.forEach(w => { w.rotation.x = r.roll; }); }
            },
            key(k, down) { const n = {ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right"}[k]; if (n) { keys[n] = down ? 1 : 0; return true; } if (k === "r" && down) { fresh(); return true; } return false; }, holds: true,
            test: () => ({score: [...score], over, me: [me.x, me.z], foe: [foe.x, foe.z], h: me.h, wait}),
        };
    })();

    // ------------------------------------------------------------ Craft: the rod puppet
    const craft = (() => {
        const UP = 0.2, LOW = 0.21, SH = [0.17, 0.83], REST = [[-0.27, 0.5], [0.27, 0.5]]; let body, head, arms = [], say = () => {}, playing = false, grab = -1, move = null, still = 0; const hand = REST.map(p => [...p]), goal = REST.map(p => [...p]), base = [0, 0], baseGoal = [0, 0], turn = [0, 0], turnGoal = [0, 0];
        const MOVES = {
            Wave: {len: 4.2, at(t) { goal[1] = [0.36 + Math.sin(t * 4.2) * 0.09, 1.12]; goal[0] = [...REST[0]]; turnGoal[0] = 0.25; turnGoal[1] = 0.05 * Math.sin(t * 2); }, say: "Hello there!"},
            Bow: {len: 3.6, at(t) { const k = Math.sin(clamp(t / 3.4) * Math.PI); turnGoal[1] = 0.75 * k; goal[0] = [lerp(-0.27, -0.05, k), lerp(0.5, 0.6, k)]; goal[1] = [lerp(0.27, 0.34, k), lerp(0.5, 0.75, k)]; baseGoal[1] = -0.05 * k; }, say: "Thank you, thank you."},
            Dance: {len: 8, at(t) { const s = Math.sin(t * 2.4); goal[0] = [-0.34, 0.82 + s * 0.24]; goal[1] = [0.34, 0.82 - s * 0.24]; baseGoal[0] = s * 0.13; baseGoal[1] = Math.abs(Math.cos(t * 2.4)) * 0.05; turnGoal[0] = s * 0.45; }, say: "It has better rhythm than you'd expect from basswood."},
        };
        function rest() { [goal[0], goal[1]] = REST.map(p => [...p]); baseGoal.fill(0); turnGoal.fill(0); }
        return {
            title: "Rod puppet", play: "Move the puppet", view: {eye: [0.1, 1.95, 2.15], at: [0.1, 1.62, 0], tall: [0.1, 2.0, 2.8]},
            make(g) {
                put(g, Box(1.9, 0.1, 0.75), PALE, 0, 0.86, 0); for (const x of [-0.8, 0.8]) for (const z of [-0.28, 0.28]) put(g, Box(0.1, 0.85, 0.1), WOOD, x, 0.43, z); for (let i = 0; i < 4; i++) put(g, Cyl(0.02, 0.025, 0.3, 6), i % 2 ? WOOD : STEEL, -0.75 + i * 0.09, 0.93, 0.1, Math.PI / 2, 0, 0.2); put(g, Cyl(0.3, 0.34, 0.5, 12), WOOD, -1.6, 0.25, 0.4);
                const BASS = solid("#dcc094", {wood: 1}), CLOTH = solid("#9c3b34"), GOLD = solid("#d9a441"); body = group(g, 0.1, 0.92, 0.02); put(body, Cyl(0.02, 0.02, 0.62), DARK, 0, 0.26, 0);
                const t = body.torso = group(body, 0, 0.5, 0); put(t, Cyl(0.115, 0.15, 0.34, 18), BASS, 0, 0.17, 0).scale.z = 0.75; put(t, Cyl(0.15, 0.24, 0.2, 20), CLOTH, 0, -0.06, 0).scale.z = 0.8; put(t, Cyl(0.155, 0.157, 0.03, 20), GOLD, 0, 0.045, 0).scale.z = 0.8; put(t, Ball(0.125, 16), BASS, 0, 0.32, 0).scale.set(1.15, 0.55, 0.75); put(t, Cyl(0.045, 0.05, 0.1), BASS, 0, 0.41, 0);
                head = group(t, 0, 0.45, 0); put(head, Ball(0.135, 22), BASS, 0, 0.12, 0).scale.set(0.92, 1.18, 0.95); put(head, new THREE.ConeGeometry(0.026, 0.085, 10), BASS, 0, 0.115, 0.145, 1.25); for (const s of [-1, 1]) { put(head, Ball(0.026, 10), CANVAS, s * 0.05, 0.155, 0.106).scale.z = 0.5; put(head, Ball(0.013, 8), DARK, s * 0.05, 0.155, 0.12); put(head, Box(0.044, 0.009, 0.012), WOOD, s * 0.05, 0.197, 0.112, 0, 0, s * -0.16); put(head, Ball(0.026, 8), BASS, s * 0.124, 0.12, 0).scale.x = 0.5; } const smile = put(head, new THREE.TorusGeometry(0.042, 0.007, 6, 16, Math.PI), solid("#7c2f2a"), 0, 0.075, 0.114); smile.rotation.z = Math.PI; smile.rotation.x = 0.2; const hair = put(head, new THREE.SphereGeometry(0.142, 22, 12, 0, TAU, 0, 1.25), DARK, 0, 0.135, -0.012); hair.scale.set(0.95, 1.14, 1); hair.rotation.x = -0.32;
                arms = [-1, 1].map(s => { const a = group(body, s * SH[0], SH[1], 0.03), e = group(a, 0, -UP, 0); put(a, Ball(0.045, 10), BASS); put(a, Cyl(0.035, 0.03, UP, 10), CLOTH, 0, -UP / 2, 0); put(e, Ball(0.032, 8), BASS); put(e, Cyl(0.027, 0.023, LOW, 10), BASS, 0, -LOW / 2, 0); const h = put(e, Ball(0.042, 12), BASS, 0, -LOW - 0.02, 0); h.scale.set(0.8, 1.15, 0.6); const rod = put(body, Cyl(0.008, 0.008, 1, 6), DARK, 0, 0, 0.07); return {a, e, rod, s}; });
            },
            controls(box, talk, stat) { playing = true; say = talk; stat(""); still = 0; say("Drag a hand or the head to move it, or pick a move."); for (const n in MOVES) button(box, n, () => { rest(); move = {m: MOVES[n], t: 0}; say(MOVES[n].say); }); },
            leave() { playing = false; grab = -1; move = null; rest(); say = () => {}; },
            update(t, dt) {
                if (move) { move.t += dt; if (move.t > move.m.len) { move = null; rest(); } else move.m.at(move.t); } else if (grab < 0) { still += dt; if (!playing && !calm) { goal[1] = [0.33, 0.72 + Math.sin(t * 0.9) * 0.12]; turnGoal[0] = Math.sin(t * 0.5) * 0.35; } }
                const k = 1 - Math.exp(-dt * 9); for (const [a, b] of [[base, baseGoal], [turn, turnGoal], [hand[0], goal[0]], [hand[1], goal[1]]]) { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; }
                body.position.set(0.1 + base[0], 0.92 + base[1], 0.02); body.torso.rotation.set(turn[1] * 0.5, turn[0] * 0.6, -base[0] * 0.5); head.rotation.set(turn[1] * 0.6, turn[0] * 0.8, Math.sin(t * 0.8) * 0.03);
                arms.forEach((r, i) => { const dx = hand[i][0] - r.s * SH[0], dy = hand[i][1] - SH[1], d = clamp(Math.hypot(dx, dy), 0.07, UP + LOW + 0.015), way = Math.atan2(dx, -dy), bend = Math.acos(clamp((UP * UP + d * d - LOW * LOW) / (2 * UP * d), -1, 1)), elbow = Math.PI - Math.acos(clamp((UP * UP + LOW * LOW - d * d) / (2 * UP * LOW), -1, 1)); r.a.rotation.z = way + r.s * bend; r.e.rotation.z = -r.s * elbow; const hx = r.s * SH[0] + Math.sin(way) * d, hy = SH[1] - Math.cos(way) * d, fx = r.s * 0.34, fy = 0, L = Math.hypot(hx - fx, hy - fy); r.rod.scale.y = L; r.rod.position.set((hx + fx) / 2, (hy + fy) / 2, 0.075); r.rod.rotation.z = Math.atan2(fx - hx, hy - fy); });
            },
            // pointer arrives as a point on the puppet's own plane
            down(p) { const x = p.x - 0.1 - base[0], y = p.y - 0.92 - base[1], d = [Math.hypot(x - hand[0][0], y - hand[0][1]), Math.hypot(x - hand[1][0], y - hand[1][1]), Math.hypot(x, y - 1.05) * 0.8]; grab = d.indexOf(Math.min(...d)); if (d[grab] > 0.42) { grab = -1; return false; } move = null; this.drag(p); return true; },
            drag(p) { if (grab < 0) return; const x = p.x - 0.1, y = p.y - 0.92; if (grab === 2) { baseGoal[0] = clamp(x * 0.7, -0.5, 0.5); baseGoal[1] = clamp((y - 1.07) * 0.6, -0.1, 0.16); turnGoal[0] = clamp(x * 1.6, -0.9, 0.9); turnGoal[1] = clamp((1.07 - y) * 1.8, -0.35, 0.8); } else goal[grab] = [clamp(x - base[0], -0.62, 0.62), clamp(y - base[1], 0.28, 1.3)]; },
            up() { grab = -1; }, test: () => ({hand: hand.map(h => [...h]), base: [...base], grab}),
        };
    })();

    // ------------------------------------------------------------ Photography: real prints drying on the line
    const photography = (() => {
        const prints = [], PICK = 4; let openPrint = () => {};
        return {
            title: "Prints on the line", play: "See the prints", view: {eye: [1.55, 1.78, 1.75], at: [1.55, 1.68, -0.5], tall: [1.55, 1.85, 4.3]},
            make(g) {
                for (let i = 0; i < 3; i++) { const a = i * 2.094; put(g, Cyl(0.02, 0.02, 1.45, 6), DARK, Math.sin(a) * 0.24 - 0.6, 0.7, Math.cos(a) * 0.24, -Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33); } put(g, Box(0.34, 0.23, 0.18), DARK, -0.6, 1.5, 0); put(g, Cyl(0.08, 0.08, 0.2, 14), STEEL, -0.6, 1.5, 0.17, Math.PI / 2); put(g, Box(0.12, 0.07, 0.1), DARK, -0.6, 1.65, 0); for (const x of [0.1, 3.0]) put(g, Cyl(0.04, 0.05, 2.1), WOOD, x, 1.05, -0.5); put(g, Cyl(0.008, 0.008, 2.9, 4), CANVAS, 1.55, 2.0, -0.5, 0, 0, Math.PI / 2);
                const items = panelContent.photography.items.filter(i => (i.photos || []).some(p => p.src)).slice(0, PICK), fade = [["#e8b27a", "#3d6a7c"], ["#9fc0cc", "#4e6b3e"], ["#e6855a", "#4b3d5c"], ["#c7d6d2", "#2f5e5c"]];
                items.forEach((item, i) => {
                    const h = group(g, 0.5 + i * 0.7, 1.99, -0.49), photo = item.photos.find(p => p.src); put(h, Box(0.64, 0.5, 0.01), CANVAS, 0, -0.28, 0); for (const x of [-0.2, 0.2]) put(h, Box(0.03, 0.08, 0.03), WOOD, x, -0.02, 0.005);
                    const cv = Object.assign(document.createElement("canvas"), {width: 512, height: 384}), q = cv.getContext("2d"), s = q.createLinearGradient(0, 0, 0, 384); s.addColorStop(0, fade[i][0]); s.addColorStop(0.5, fade[i][0]); s.addColorStop(0.52, fade[i][1]); s.addColorStop(1, fade[i][1]); q.fillStyle = s; q.fillRect(0, 0, 512, 384);
                    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; const face = put(h, new THREE.PlaneGeometry(0.56, 0.42), solid("#ffffff", {map: tex, gain: 0.95, glow: 0.2}), 0, -0.28, 0.009);
                    if (location.protocol !== "file:") { const im = new Image(); im.onload = () => { const k = Math.max(512 / im.width, 384 / im.height), w = im.width * k, v = im.height * k; q.drawImage(im, (512 - w) / 2, (384 - v) / 2, w, v); tex.needsUpdate = true; }; im.src = versioned(photo.src); }
                    const media = item.photos.filter(p => p.src && !isPdf(p.src)).map(p => ({type: "image", src: p.src, caption: p.caption})); prints.push({h, i, name: item.label.split(/[,/]/)[0], open: () => openLightbox(media, 0)}); face.userData.print = prints[i]; h.children.forEach(o => { o.userData.print = prints[i]; });
                });
            },
            controls(box, talk, stat) { talk("Pick a print to see it full size, with the rest from that trip."); stat(""); prints.forEach(p => button(box, p.name, p.open)); },
            leave() {}, update(t) { if (!calm) prints.forEach(p => { p.h.rotation.x = Math.sin(t * 0.8 + p.i) * 0.05; }); }, test: () => ({n: prints.length}),
        };
    })();
    return {research, engineering, craft, photography};
}
return {build};
})();
