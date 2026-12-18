// The one-minute tour. Edit the lines here. stay is how many seconds each stop gets; together they make 60.
// Stops dissolve slowly into one another. Nothing flies past and nothing flashes.
const HikeTour = (() => {
const STOPS = [
    {id: "research",    stay: 7.8, line: "Making quantum computing something you can see and touch, and electrodes for a self-healing wound patch."},
    {id: "engineering", stay: 7.4, line: "A sumo robot, a wind turbine, an egg drop capsule and a robotic end effector."},
    {id: "craft",       stay: 6.8, line: "A rod puppet for one of my best friends."},
    {id: "writing",     stay: 7.4, line: "Self-reflections and essays, including how to give abandoned airplanes a second life."},
    {id: "photography", stay: 7.2, line: "Beaches, hikes and cities, from Singing Beach to Orcas Island."},
    {id: "kuchipudi",   stay: 7.2, line: "Classical dance from South India. Watch two pieces I performed."},
    {id: "center",      stay: 7.6, line: "I'm an aspiring human-centered engineer who likes making things with their audience in mind."},
    {id: "lake",        stay: 8.6, title: "That's the trail", line: "Each star above the lake opens one of these sections."},
];
let t = 0; for (const s of STOPS) { s.from = t; t += s.stay; s.leave = t; }
const CREEP = 0.0036;             // how far the camera drifts toward each campsite while you read
return {
    STOPS, total: t,
    at(now, places) {
        let i = STOPS.findIndex(s => now < s.leave); if (i < 0) i = STOPS.length - 1; const s = STOPS[i], k = Math.min(1, Math.max(0, (now - s.from) / s.stay));
        return {i, P: Math.min(1, places[i] - CREEP * (1 - k) * (i === STOPS.length - 1 ? 0 : 1)), read: now - s.from > 0.5};
    },
};
})();
