// The one-minute tour. Edit the lines here.
// stay: seconds at the stop. fly: seconds spent getting there. The whole thing adds up to about 60.
const HikeTour = (() => {
const STOPS = [
    {id: "research",    fly: 2.8, stay: 4.2, line: "Making quantum computing something you can see and touch, and electrodes for a self-healing wound patch."},
    {id: "engineering", fly: 2.8, stay: 3.9, line: "A sumo robot, a wind turbine, an egg drop capsule and a robotic end effector."},
    {id: "craft",       fly: 3.3, stay: 3.5, line: "A rod puppet for one of my best friends."},
    {id: "writing",     fly: 2.5, stay: 3.9, line: "Self-reflections and essays, including how to give abandoned airplanes a second life."},
    {id: "photography", fly: 2.8, stay: 3.7, line: "Beaches, hikes and cities, from Singing Beach to Orcas Island."},
    {id: "kuchipudi",   fly: 3.5, stay: 3.7, line: "Classical dance from South India. Watch two pieces I performed."},
    {id: "center",      fly: 3.2, stay: 4.0, line: "I'm an aspiring human-centered engineer who likes making things with their audience in mind."},
    {id: "lake",        fly: 5.0, stay: 7.2, title: "That's the trail", line: "Each star above the lake opens one of these sections."},
];
let t0 = 0;
for (const s of STOPS) { s.from = t0; s.arrive = t0 + s.fly; s.leave = s.arrive + s.stay; t0 = s.leave; }
const DRIFT = 0.0016;             // keep creeping forward while the line is read, so the view never freezes
const ease = k => k * k * k * (k * (6 * k - 15) + 10);

return {
    STOPS, DRIFT, total: t0,
    // Where the camera is at second t. places[i] is each stop's spot on the trail, start is where the tour began.
    at(t, places, start) {
        let i = STOPS.findIndex(s => t < s.leave); if (i < 0) i = STOPS.length - 1;
        const s = STOPS[i], a = i ? places[i - 1] + DRIFT : start, b = places[i], last = i === STOPS.length - 1;
        if (t < s.arrive) { const k = (t - s.from) / s.fly, air = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) ** 2; return {i, P: a + (b - a) * ease(k), air: last ? air * 0.25 : air, span: b - a, k, read: t > s.arrive - 0.7}; }
        return {i, P: last ? b : b + DRIFT * Math.min(1, (t - s.arrive) / s.stay), air: 0, span: 0, k: 1, read: last || t < s.leave - 0.25};
    },
};
})();
