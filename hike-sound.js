// Nature soundscape, generated in the browser so there are no audio files to load.
const HikeSound = (() => {
    let ctx, master, wind, river, heli, fire, night, timers = [], on = false;
    let state = {day: 0, river: 0, heli: 0, fire: 0};

    function noiseLoop(seconds, brown) {
        const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < d.length; i++) {
            const w = Math.random() * 2 - 1;
            d[i] = brown ? (last = (last + 0.03 * w) / 1.03) * 3.2 : w;
        }
        for (let i = 0, f = 4000; i < f; i++) d[i] = d[i] * (i / f) + d[d.length - f + i] * (1 - i / f);
        const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = seconds - 4000 / ctx.sampleRate; s.start();
        return s;
    }
    function layer(source, type, freq, q = 0.5) {
        const f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
        source.connect(f).connect(g).connect(master);
        return {f, g};
    }
    function wobble(param, rate, depth) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(param); o.start();
    }
    function tone(freq, start, length, level, bend = 1, type = "sine") {
        const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
        o.type = type; o.frequency.setValueAtTime(freq, start); o.frequency.exponentialRampToValueAtTime(freq * bend, start + length);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(level, start + length * 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, start + length);
        p.pan.value = Math.random() * 1.6 - 0.8;
        o.connect(g).connect(p).connect(master); o.start(start); o.stop(start + length + 0.05);
        return g;
    }
    // The varied thrush: one long, eerie note at a time. A very Pacific Northwest sound.
    function thrush() {
        const f = [2350, 2900, 3300, 3800][Math.floor(Math.random() * 4)], t = ctx.currentTime;
        wobble(tone(f, t, 1.7, 0.035).gain, 62, 0.012);
    }
    function wren() {
        let t = ctx.currentTime;
        for (let i = 0, n = 8 + Math.random() * 14; i < n; i++, t += 0.07)
            tone(4200 + Math.random() * 2400, t, 0.06, 0.012, 0.7 + Math.random() * 0.6);
    }
    function frog() {
        const t = ctx.currentTime;
        for (let i = 0; i < 2; i++) tone(820 + i * 260, t + i * 0.17, 0.14, 0.016, 1.15, "sawtooth");
    }
    function splash(level, freq, length) {
        const s = ctx.createBufferSource(), n = ctx.sampleRate * length | 0, buf = ctx.createBuffer(1, n, ctx.sampleRate), c = buf.getChannelData(0), f = ctx.createBiquadFilter(), g = ctx.createGain();
        for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4) * Math.min(1, i / (n * 0.08));
        s.buffer = buf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = level; s.connect(f).connect(g).connect(master); s.start();
    }
    // One-off sounds: animals, and the paddle going in
    const CUES = {
        step: () => splash(0.045 + Math.random() * 0.02, 700 + Math.random() * 500, 0.11),
        paddle: () => splash(0.16, 650, 0.45),
        splash: () => splash(0.3, 1100, 0.6),
        heron: () => { const t = ctx.currentTime; for (let i = 0; i < 2; i++) wobble(tone(210, t + i * 0.45, 0.34, 0.05, 0.7, "sawtooth").gain, 48, 0.03); },
        wood: () => { splash(0.22, 420, 0.07); tone(262, ctx.currentTime, 0.22, 0.03, 0.98); },
        thud: () => splash(0.35, 170, 0.28),
        marmot: () => tone(3050, ctx.currentTime, 0.75, 0.04, 0.93),
        eagle: () => { const t = ctx.currentTime; [3000, 2850, 3250, 3050, 2800, 2600].forEach((f, i) => tone(f, t + i * 0.16, 0.13, 0.025, 0.8)); },
        owl: () => { const t = ctx.currentTime; [0, 0.28, 0.62, 0.86, 1.7, 1.98, 2.32, 2.6].forEach((d, i) => tone(i === 7 ? 400 : 350, t + d, i === 7 ? 0.7 : 0.2, 0.075, i === 7 ? 0.72 : 0.94)); },
        loon: () => { const t = ctx.currentTime; tone(610, t, 0.7, 0.05, 1.45); tone(885, t + 0.6, 1.5, 0.06, 1.03); tone(905, t + 2.0, 0.8, 0.045, 0.68); },
    };
    function build() {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
        wind = layer(noiseLoop(7, true), "lowpass", 420); wobble(wind.f.frequency, 0.09, 190);
        river = layer(noiseLoop(5, false), "bandpass", 900, 0.4); wobble(river.f.frequency, 0.31, 160);
        fire = layer(noiseLoop(4, true), "highpass", 500);
        const blades = noiseLoop(3, true); heli = layer(blades, "lowpass", 260);
        night = ctx.createGain(); night.gain.value = 0; night.connect(master);
        const cricket = ctx.createOscillator(), am = ctx.createGain(), trim = ctx.createGain();
        cricket.frequency.value = 4350; am.gain.value = 0.5; trim.gain.value = 0.012;
        wobble(am.gain, 17, 0.5); cricket.connect(am).connect(trim).connect(night); cricket.start(); wobble(trim.gain, 0.6, 0.01);
        const chop = ctx.createGain(); chop.gain.value = 0.5; wobble(chop.gain, 11, 0.5);
        heli.g.disconnect(); heli.g.connect(chop).connect(master);
        const loop = (fn, min, max, when) => {
            const next = () => timers.push(setTimeout(() => { if (on && when()) fn(); next(); }, 1000 * (min + Math.random() * (max - min))));
            next();
        };
        loop(thrush, 4, 10, () => state.day < 0.7 && !state.heli);
        loop(wren, 7, 18, () => state.day < 0.6 && !state.heli);
        loop(frog, 1.5, 5, () => state.day > 0.85);
        loop(() => tone(1800 + Math.random() * 2500, ctx.currentTime, 0.02, 0.05 * state.fire + 0.0002, 0.5, "square"), 0.1, 0.7, () => state.fire > 0.05);
    }
    function apply() {
        if (!ctx) return;
        const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.5);
        set(wind.g.gain, 0.16 + 0.22 * Math.max(0, state.day - 0.6)); set(river.g.gain, 0.085 * state.river);
        set(heli.g.gain, 1.1 * state.heli); set(fire.g.gain, 0.10 * state.fire); set(night.gain, state.day > 0.84 ? 1 : 0);
    }
    return {
        get on() { return on; },
        toggle(want = !on) {
            if (want && !ctx) { try { build(); } catch (e) { return false; } }
            on = want;
            if (ctx) { ctx.resume(); master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.4); apply(); }
            return on;
        },
        cue(name) { if (on && ctx && CUES[name]) CUES[name](); },
        update(s) { Object.assign(state, s); if (on) apply(); },
    };
})();
