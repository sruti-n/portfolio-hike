// The 2D node graph. Content lives in content.js; panels and lightbox live in overlay.js.

const nodes = [
    {id: "center", label: "Sruti Nallakukkala", type: "center"},
    {id: "research", label: "Research", type: "main"},
    {id: "engineering", label: "Engineering", type: "main"},
    {id: "craft", label: "Craft", type: "main"},
    {id: "writing", label: "Writing", type: "main"},
    {id: "photography", label: "Photography", type: "main"},
    {id: "kuchipudi", label: "Kuchipudi", type: "main"},
];

const links = nodes
    .filter(n => n.type === "main")
    .map(n => ({source: "center", target: n.id}));

const nodeColors = {
    center:      {fill: "#10150f", stroke: "#b5a584"},
    research:    {fill: "#0d1511", stroke: "#3f5c47"},
    engineering: {fill: "#15100b", stroke: "#6e5034"},
    craft:       {fill: "#13110a", stroke: "#5f5431"},
    writing:     {fill: "#0d1214", stroke: "#3d4c53"},
    photography: {fill: "#0c1311", stroke: "#2f5049"},
    kuchipudi:   {fill: "#150d0d", stroke: "#6b3b32"},
};

// Seeded randomness so each node keeps the same hand-drawn shape across reloads
function seededRandom(seedString) {
    let seed = 0;
    for (const ch of seedString) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    return function() {
        seed = (seed + 0x6D2B79F5) >>> 0;
        let t = seed;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function wobblyCircle(radius, seedString, roughness = 1) {
    const rand = seededRandom(seedString);
    const harmonics = [2, 3, 5].map(k => ({
        k,
        amp: (0.008 + rand() * 0.012) * roughness,
        phase: rand() * Math.PI * 2,
    }));
    const count = 32;
    const points = [];
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.04;
        let r = radius * (1 + (rand() - 0.5) * 0.012 * roughness);
        harmonics.forEach(h => { r += radius * h.amp * Math.sin(h.k * angle + h.phase); });
        points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
    return d3.line().curve(d3.curveCatmullRomClosed.alpha(0.5))(points);
}

const width = window.innerWidth;
const height = Math.max(400, window.innerHeight - document.querySelector("header").offsetHeight);

const svg = d3.select("#graph")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

const simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id( d=> d.id).distance(220))
    .force("charge", d3.forceManyBody().strength(-350))
    .force("collide", d3.forceCollide(d => d.type === "center" ? 95 : 68))
    .force("center", d3.forceCenter(width / 2, (height / 2) + 40));

const defs = svg.append("defs");

const fullRect = (parent = svg) => parent.append("rect")
    .attr("width", width)
    .attr("height", height)
    .attr("pointer-events", "none");

function radialGradient(id, stops, r = "70%", cx = "50%", cy = "50%") {
    const g = defs.append("radialGradient")
        .attr("id", id)
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", r);
    stops.forEach(([offset, color, opacity = 1]) => {
        g.append("stop")
            .attr("offset", offset)
            .attr("stop-color", color)
            .attr("stop-opacity", opacity);
    });
    return `url(#${id})`;
}

function noiseFilter(id, frequency, octaves, seed, matrix) {
    const filter = defs.append("filter")
        .attr("id", id)
        .attr("x", 0).attr("y", 0).attr("width", "100%").attr("height", "100%");
    filter.append("feTurbulence")
        .attr("type", "fractalNoise")
        .attr("baseFrequency", frequency)
        .attr("numOctaves", octaves)
        .attr("seed", seed)
        .attr("result", "noise");
    if (matrix) filter.append("feColorMatrix").attr("values", matrix);
    return filter;
}

// Faint earthy undertones pooling at the edges of the night sky
function drawEarthyTints(forestOpacity, leatherOpacity) {
    fullRect().attr("fill", radialGradient("forest-tint",
        [["0%", "#1d3324", forestOpacity], ["100%", "#1d3324", 0]], "55%", "15%", "85%"));
    fullRect().attr("fill", radialGradient("leather-tint",
        [["0%", "#3b2818", leatherOpacity], ["100%", "#3b2818", 0]], "55%", "88%", "18%"));
}

function drawLinenSky() {
    fullRect().attr("fill", radialGradient("bg-gradient", [["0%", "#17161d"], ["100%", "#0a0a0d"]]));

    // Uneven dye, darker and lighter patches across the cloth
    noiseFilter("dye-mottle", 0.004, 3, 14,
        "0 0 0 0 0.02  0 0 0 0 0.02  0 0 0 0 0.04  2.4 0 0 0 -1.05");
    fullRect().attr("filter", "url(#dye-mottle)").attr("opacity", 0.5);

    drawEarthyTints(0.14, 0.16);

    // Plain weave: each thread passes over one crossing thread, then under the next
    const weave = defs.append("pattern")
        .attr("id", "linen-weave")
        .attr("width", 6)
        .attr("height", 6)
        .attr("patternUnits", "userSpaceOnUse");
    [[0, 0.6, 3, 1.8], [3, 3.6, 3, 1.8]].forEach(([x, y, w, h]) => {
        weave.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h)
            .attr("fill", "#d8ccb4").attr("rx", 0.8);
    });
    [[3.6, 0, 1.8, 3], [0.6, 3, 1.8, 3]].forEach(([x, y, w, h]) => {
        weave.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h)
            .attr("fill", "#b9ae98").attr("rx", 0.8);
    });
    fullRect().attr("fill", "url(#linen-weave)").attr("opacity", 0.045);

    // Slubs: thicker and thinner stretches along the warp and weft threads
    noiseFilter("weft-slubs", "0.006 0.55", 2, 2,
        "0 0 0 0 0.85  0 0 0 0 0.8  0 0 0 0 0.7  2.2 0 0 0 -1.15");
    noiseFilter("warp-slubs", "0.55 0.006", 2, 9,
        "0 0 0 0 0.85  0 0 0 0 0.8  0 0 0 0 0.7  2.2 0 0 0 -1.15");
    fullRect().attr("filter", "url(#weft-slubs)").attr("opacity", 0.07);
    fullRect().attr("filter", "url(#warp-slubs)").attr("opacity", 0.05);

    fullRect().attr("fill", radialGradient("cloth-shadow",
        [["50%", "#040405", 0], ["100%", "#040405", 0.6]], "75%"));
}

drawLinenSky();

const starsGroup = svg.append("g");
for (let i = 0; i < 120; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const opacity = Math.random() * 0.5 + 0.2;
    // Cross-stitched stars in gold and cream thread
    const size = 0.8 + Math.random() * Math.random() * 2.6;
    starsGroup.append("path")
        .attr("d", `M${-size},${-size}L${size},${size}M${-size},${size}L${size},${-size}`)
        .attr("transform", `translate(${x},${y}) rotate(${(Math.random() - 0.5) * 16})`)
        .attr("stroke", Math.random() < 0.55 ? "#d9b46a" : "#e6dcc4")
        .attr("stroke-width", 0.9)
        .attr("stroke-linecap", "round")
        .attr("opacity", opacity + 0.15)
        .attr("class", "star");
}

starsGroup.selectAll(".star")
    .style("animation-duration", () => (Math.random() * 3 + 2) +"s")
    .style("animation-delay", () => (Math.random() * 3) + "s");

const linkGroup = svg.append("g");
const nodeGroup = svg.append("g");

links.forEach((link, i) => {
    const rand = seededRandom(link.target.id + "-link");
    link.bend = (i % 2 === 0 ? 1 : -1) * (0.07 + rand() * 0.07);
});

linkGroup.selectAll("path")
    .data(links)
    .join("path")
    .attr("fill", "none")
    .attr("stroke", "#8a7a5c")
    .attr("stroke-width", 1.4)
    .attr("stroke-dasharray", "7 5")
    .attr("stroke-linecap", "round")
    .attr("class", "connection-line")
    .style("--i", (d, i) => i);

function curvedLinkPath(d) {
    const sx = d.source.x, sy = d.source.y;
    const tx = d.target.x, ty = d.target.y;
    const dx = tx - sx, dy = ty - sy;
    const len = Math.hypot(dx, dy) || 1;
    const offset = d.bend * len;
    const cx = (sx + tx) / 2 - (dy / len) * offset;
    const cy = (sy + ty) / 2 + (dx / len) * offset;
    return `M${sx},${sy} Q${cx},${cy} ${tx},${ty}`;
}

const nodeEnter = nodeGroup.selectAll("g")
  .data(nodes)
  .join("g")
  .attr("cursor", "pointer")
  .call(d3.drag()
    .on("start", (event, d) => {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    })
    .on("drag", (event, d) => {
      d.fx = event.x;
      d.fy = event.y;
    })
    .on("end", (event, d) => {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    })
  )
  .on("click", (event, d) => {
    if (d.type === "main" || d.type === "center") {
      openOverlay(d.id);
    }
  });

const nodeRadius = d => d.type === "center" ? 80 : 55;
const colorsFor = d => nodeColors[d.id] || {fill: "#0f1210", stroke: "#3d382c"};

nodeEnter.append("path")
    .attr("d", d => wobblyCircle(nodeRadius(d), d.id))
    .attr("fill", d => colorsFor(d).fill)
    .attr("stroke", d => colorsFor(d).stroke)
    .attr("stroke-width", d => d.type === "center" ? 1.5 : 1.1)
    .attr("stroke-linejoin", "round");

// A running stitch around each node
nodeEnter.append("path")
    .attr("d", d => wobblyCircle(nodeRadius(d) + 5, d.id + "-stitch", 1.6))
    .attr("fill", "none")
    .attr("stroke", d => colorsFor(d).stroke)
    .attr("stroke-width", 1.2)
    .attr("stroke-dasharray", "4 3")
    .attr("stroke-linecap", "round")
    .attr("opacity", 0.8)
    .attr("pointer-events", "none");

nodeEnter.append("path")
    .attr("d", d => wobblyCircle(d.type === "center" ? 90 : 64, d.id + "-glow", 1.3))
    .attr("fill", "none")
    .attr("stroke", d => d.type === "center" ? "#8a7d62" : colorsFor(d).stroke)
    .attr("stroke-width", 1)
    .attr("opacity", 0)
    .attr("class", "node-glow");

nodeEnter
    .on("mouseenter", function() {
        d3.select(this).select(".node-glow")
            .attr("opacity", 0.75);
    })
    .on("mouseleave", function() {
        d3.select(this).select(".node-glow")
            .attr("opacity", 0);
    });

nodeEnter.append("text")
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "central")
    .attr("fill", d => d.type === "center" ? "#d6cdbb" : "#b3a68d")
    .attr("font-size", d => d.type === "center" ? "14px" : "13.5px")
    .attr("font-family", "Lora, Georgia, serif")
    .attr("font-style", d => d.type === "center" ? "normal" : "italic")
    .attr("pointer-events", "none")
    .text(d => d.label);

simulation.on("tick", () => {
  linkGroup.selectAll("path")
    .attr("d", curvedLinkPath);

  nodeGroup.selectAll("g")
    .attr("transform", d => `translate(${d.x}, ${d.y})`);
});
