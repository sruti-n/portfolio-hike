// The one-minute tour. Edit the lines here.
// walk: seconds spent walking on through the mist to get there. stay: seconds at the stop. Together they make 60.
const HikeTour = (() => {
const STOPS = [
    {id: "research",    walk: 3.8, stay: 4.0, line: "Making quantum computing something you can see and touch, and electrodes for a self-healing wound patch."},
    {id: "engineering", walk: 3.6, stay: 3.7, line: "A sumo robot, a wind turbine, an egg drop capsule and a robotic end effector."},
    {id: "craft",       walk: 4.0, stay: 3.0, line: "A rod puppet for one of my best friends."},
    {id: "writing",     walk: 3.6, stay: 3.7, line: "Self-reflections and essays, including how to give abandoned airplanes a second life."},
    {id: "photography", walk: 3.6, stay: 3.5, line: "Beaches, hikes and cities, from Singing Beach to Orcas Island."},
    {id: "kuchipudi",   walk: 4.2, stay: 3.5, line: "Classical dance from South India. Watch two pieces I performed."},
    {id: "center",      walk: 4.0, stay: 3.8, line: "I'm an aspiring human-centered engineer who likes making things with their audience in mind."},
    {id: "lake",        walk: 4.4, stay: 3.6, title: "That's the trail", line: "Each star above the lake opens one of these sections."},
];
let t = 0; for (const s of STOPS) { s.from = t; s.arrive = t + s.walk; s.leave = t = s.arrive + s.stay; }
const CREEP = 0.0016;             // how far the camera drifts forward while you read
return {
    STOPS, CREEP, total: t,
    // Where the tour is at second now: i is the stop, k runs 0 to 1 while walking to it.
    at(now, places) {
        let i = STOPS.findIndex(s => now < s.leave); if (i < 0) i = STOPS.length - 1; const s = STOPS[i], k = Math.min(1, (now - s.from) / s.walk), last = i === STOPS.length - 1;
        return {i, k, P: Math.min(1, places[i] + (last ? 0 : CREEP * Math.max(0, (now - s.arrive) / s.stay))), read: now > s.arrive - 0.8 && (last || now < s.leave - 0.2)};
    },
};
})();
