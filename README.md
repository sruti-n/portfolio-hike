# Sruti Nallakukkala — Portfolio

A node-graph portfolio built with HTML, CSS and D3.js.

**3D hike:** https://sruti-n.github.io/portfolio-hike/hike.html

**2D map:** https://sruti-n.github.io/portfolio-hike/

## Features

- **Interactive node graph:** each area of work is a hand-drawn node on an embroidered night sky. Nodes can be dragged and glow on hover.
- **Full-screen overlays:** clicking a node slides in a panel of expandable project cards. The About page uses a split layout with the photo on the left.
- **Gallery and lightbox:** photos and videos share one thumbnail grid. Thumbnails open a lightbox with arrow-key, swipe and prev/next navigation.
- **Embedded slides and videos:** Google Slides and YouTube links are converted to embeds automatically.
- **Mobile-friendly navigation:** on small screens the graph is replaced by a list of buttons.

## Project structure

```
.
├── index.html          2D map: page structure, mobile nav, overlay and lightbox markup
├── hike.html           3D hike: the same sections as campsites on a trail
├── content.js          All content (panelContent), used by both versions
├── overlay.js          Project panels, gallery and lightbox, used by both versions
├── script.js           The 2D node graph
├── style.css           Styles for the graph, overlays, gallery and lightbox
├── hike.js             The 3D world: land, forest, campsites, time of day, helicopter
├── hike-play.js        Playable projects: qubit clock, robot sumo, rod puppet, photo prints
├── hike-tour.js        The one-minute tour: its lines and timing
├── hike-river.js       The canoe and kayak, and how they handle
├── hike-wildlife.js    The animals and the field journal
├── hike-sound.js       Nature soundscape, generated in the browser
├── hike.css            Hike lettering, boards and trail menu
├── lib/three.js        Three.js r170, bundled so the page opens without a server
├── fonts/              National Park typeface (SIL Open Font License)
├── resume.pdf          Linked from the Resume button
├── README.md
└── media/
    ├── documents/      PDFs (paper, poster, write-ups, essays)
    └── pictures/       Photos and CAD renders
```

## Adding or editing content

All content lives in the `panelContent` object in `content.js`. Both the 2D map and the 3D hike read it, so one edit updates both. Each top-level key matches a node `id`, and each section has a `title` and a list of `items` (one card per item):

```js
"engineering": {
    title: "Engineering",
    items: [
        {
            id: "sumo",
            label: "Sumo Robot",
            description: "One paragraph.",   // or an array, one entry per paragraph (see below)
            photos: [
                { src: "media/pictures/sumo_robot_concept_1.1.png", caption: "Isometric CAD view." },
                { src: "media/documents/write-up.pdf", caption: "Project write-up" }  // PDFs show as links
            ],
            videos: [
                { src: "https://youtu.be/VIDEO_ID", caption: "Test run.", label: "Milestone 1" }  // label is optional
            ],
            slides: "https://docs.google.com/presentation/d/.../edit",  // a string or an array of URLs
            links: [
                { label: "Code on GitHub", url: "https://github.com/...", external: true }
            ]
        }
    ]
}
```

- `description` can be an array. Strings become paragraphs and `{ list, ordered }` objects become lists (`ordered: true` for numbered, otherwise bullets):

  ```js
  description: [
      "The requirements are as follows:",
      { ordered: true, list: ["First rule.", "Second rule."] }
  ]
  ```

- A `slides` entry can also be an object with a title and an optional description shown above the embed (`src` works in place of `url`). Strings and objects can be mixed in one array:

  ```js
  slides: [
      { title: "Exit Presentation", description: "What I presented at the end.", url: "https://docs.google.com/presentation/d/.../edit" },
      "https://docs.google.com/presentation/d/.../edit"
  ]
  ```

- Photos appear first in the gallery, then videos. A video's `label` shows as a badge on its thumbnail.
- Entries with an empty `src` or `url` are skipped, so placeholders can stay until the media is ready. A card with no content shows "Coming soon."
- Links with `external: true` open in a new tab. Other local links download the file.
- Adding `layout: "split"` to a section (used by About Me) shows its first photo full height beside the text.

## The 3D hike

Scroll, use the arrow keys or tap a name on the trail menu to walk. Drag to look around. Add a section id to link straight to a stop, for example `hike.html#engineering`.

The route is at the top of `hike.js`. Each entry in `STOPS` sets where a campsite sits, which side of the trail it's on, the time of day and the tent colour. `PROPS` holds the objects at each camp. The wildflowers are drawn in the section marked `wildflowers`, and `FOREST`, `RIVER` and `MEADOW` set which kinds grow where. `LAKE` sets the position and size of the lake at the end.

**One-minute tour:** share `hike.html#tour` to open straight into it. The line and timing for each stop are at the top of `hike-tour.js`.

**Playable projects:** four campsites have something to try up close. Each lives in its own block in `hike-play.js`. The prints on the line use the first photo from each of the first four Photography sections in `content.js`.

**Photosensitivity:** lights stay steady, long trips rise through mist and cross above the treetops instead of rushing past trees, walking has a top speed, and bright flowers grow a few steps off the path. Keep new effects to three flashes a second at most, and avoid anything that blinks. Visitors who set their device to reduce motion get still scenes.

**Boats:** at the River stop, visitors can take a canoe or a kayak. Scroll or hold Paddle to move, and steer with the arrow keys. `BOATS` in `hike-river.js` sets each boat's speed and turning.

**Wildlife:** `SPECIES` in `hike-wildlife.js` lists each animal with its place on the trail, its fact and how close you must be to spot it. The models are in `M`, below it.

## Media guidelines

- Use JPG, PNG or WebP. Browsers can't display HEIC.
- Resize photos to about 1800px on the long side to keep pages fast.
- File names are case-sensitive on GitHub Pages: `photo.JPG` and `photo.jpg` are different files. Match the path in `content.js` exactly.
- Host videos as unlisted YouTube links rather than committing large files. GitHub warns at 50 MB and rejects files over 100 MB.
- Set Google Slides sharing to "Anyone with the link can view", or the embed shows a sign-in page.

## Running locally

Open `index.html` in a browser, or serve the folder with a simple local server:

```sh
python3 -m http.server
```

Then visit http://localhost:8000. YouTube embeds can fail when the page is opened as a local file, so the server is the better option.

## Deploying

The site is served by GitHub Pages from the `main` branch. Each push to `main` updates the live site within a minute or two.

## Tech and credits

- [D3.js v7](https://d3js.org/) for the force-directed graph and dragging
- [Lora](https://fonts.google.com/specimen/Lora) via Google Fonts
- [Three.js](https://threejs.org/) r170 for the hike
- [National Park](https://nationalparktypeface.com/) typeface, SIL Open Font License, for the hike's signs
- Plain HTML, CSS and JavaScript, with no build step
