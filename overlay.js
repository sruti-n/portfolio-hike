// Project panels, gallery and lightbox. Used by both index.html (2D) and hike.html (3D).

const escapeAttr = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function youTubeId(url) {
    const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : null;
}

const isLocalVideo = src => /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(src);
const isPdf = src => /\.pdf([?#].*)?$/i.test(src);

// Adds ?v=MEDIA_VERSION to local image paths only; external URLs and PDFs are left alone
function versioned(src) {
    if (!src || /^([a-z][\w+.-]*:|\/\/)/i.test(src) || isPdf(src)) return src;
    const [path, hash] = src.split("#");
    return `${path}${path.includes("?") ? "&" : "?"}v=${MEDIA_VERSION}${hash !== undefined ? "#" + hash : ""}`;
}

// Accepts share/watch links and converts them to embeddable URLs
function toEmbedUrl(url) {
    let m;
    const ytId = youTubeId(url);
    if (ytId) {
        return `https://www.youtube.com/embed/${ytId}`;
    }
    if ((m = url.match(/docs\.google\.com\/presentation\/d\/(?:e\/)?([\w-]+)/)) && !url.includes("/embed")) {
        const published = url.includes("/d/e/");
        return `https://docs.google.com/presentation/d/${published ? "e/" : ""}${m[1]}/embed?start=false&loop=false`;
    }
    if ((m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) {
        return `https://drive.google.com/file/d/${m[1]}/preview`;
    }
    return url;
}

// Media lists for the galleries in the open overlay, indexed by data-media-set
let mediaSets = [];

function renderThumb(media, index) {
    const label = media.label ? `<span class="media-badge">${media.label}</span>` : "";
    const name = escapeAttr([media.label, media.caption].filter(Boolean).join(": ") || (media.type === "video" ? "Play video" : "View photo"));
    let preview;
    if (media.type === "image") {
        preview = `<img src="${escapeAttr(versioned(media.src))}" alt="" loading="lazy">`;
    } else if (youTubeId(media.src)) {
        preview = `<img src="https://img.youtube.com/vi/${youTubeId(media.src)}/hqdefault.jpg" alt="" loading="lazy">`;
    } else if (isLocalVideo(media.src)) {
        preview = `<video src="${escapeAttr(media.src)}#t=0.1" preload="metadata" muted playsinline></video>`;
    } else {
        preview = `<span class="thumb-placeholder"></span>`;
    }
    const play = media.type === "video" ? `<span class="play-icon"></span>` : "";
    return `<button class="media-thumb ${media.type === "video" ? "is-video" : ""}" data-media-index="${index}" aria-label="${name}">${preview}${play}${label}</button>`;
}

function renderItemBody(item) {
    let bodyHtml = "";

    if (item.description) {
        const paragraphs = Array.isArray(item.description) ? item.description : [item.description];
        paragraphs.forEach(para => {
            if (para && Array.isArray(para.list)) {
                const tag = para.ordered ? "ol" : "ul";
                bodyHtml += `<${tag} class="project-list">${para.list.map(li => `<li>${li}</li>`).join("")}</${tag}>`;
            } else {
                bodyHtml += `<p class="project-description">${para}</p>`;
            }
        });
    }

    // Each entry is a URL string or {title, description, url} (src works in place of url)
    [].concat(item.slides || []).forEach(entry => {
        const deck = typeof entry === "string" ? {url: entry} : (entry || {});
        const url = deck.url || deck.src;
        if (!url) return;
        const embed = `
            <div class="slides-embed">
                <iframe src="${toEmbedUrl(url)}" title="${escapeAttr(deck.title || "Presentation")}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
            </div>`;
        if (!deck.title && !deck.description) {
            bodyHtml += embed;
            return;
        }
        bodyHtml += `
            <figure class="slides-block">
                ${deck.title ? `<h4 class="slides-title">${deck.title}</h4>` : ""}
                ${deck.description ? `<p class="slides-description">${deck.description}</p>` : ""}
                ${embed}
            </figure>`;
    });

    const photos = (item.photos || []).filter(p => p.src);
    const media = [
        ...photos.filter(p => !isPdf(p.src)).map(p => ({type: "image", src: p.src, caption: p.caption})),
        ...(item.videos || []).filter(v => v.src || v.url)
            .map(v => ({type: "video", src: v.src || v.url, caption: v.caption, label: v.label})),
    ];
    if (media.length > 0) {
        // Keep the media list in JS; the grid only stores which set it belongs to
        const setIndex = mediaSets.push(media) - 1;
        bodyHtml += `<div class="media-grid" data-media-set="${setIndex}">${media.map(renderThumb).join("")}</div>`;
    }

    // PDFs listed among the photos open as documents in a new tab
    const documents = photos.filter(p => isPdf(p.src))
        .map(p => ({label: p.caption || p.src, url: p.src, external: true}));
    const itemLinks = [...documents, ...(item.links || []).filter(l => l.url)];
    if (itemLinks.length > 0) {
        bodyHtml += `<div class="project-links">`;
        itemLinks.forEach(link => {
            const target = link.external ? 'target="_blank" rel="noopener"' : '';
            const download = !link.external && !link.url.startsWith("mailto:") ? 'download' : '';
            bodyHtml += `<a href="${escapeAttr(link.url)}" class="project-link" ${target} ${download}>${link.label || link.url}</a>`;
        });
        bodyHtml += `</div>`;
    }

    return bodyHtml;
}

// First photo goes full height on the left; everything else sits in the column beside it
function renderSplit(items) {
    const [first, ...rest] = items;
    const photos = (first.photos || []).filter(p => p.src);
    const hero = photos.find(p => !isPdf(p.src));
    const body = [
        renderItemBody({...first, photos: photos.filter(p => p !== hero)}),
        ...rest.map(renderItemBody),
    ].join("");
    const figure = hero ? `
        <figure class="split-photo">
            <img src="${escapeAttr(versioned(hero.src))}" alt="${escapeAttr(hero.caption)}">
            ${hero.caption ? `<figcaption>${hero.caption}</figcaption>` : ""}
        </figure>` : "";
    return `<div class="split-layout">${figure}<div class="split-body">${body || '<p class="project-description">Coming soon.</p>'}</div></div>`;
}

const overlay = document.getElementById("overlay");

// Lets the split photo stick right below the sticky header
function updateOverlayHeaderHeight() {
    const header = overlay.querySelector(".overlay-header");
    overlay.style.setProperty("--overlay-header-h", header.offsetHeight + "px");
}
window.addEventListener("resize", updateOverlayHeaderHeight);

function openOverlay(nodeId) {
    const content = panelContent[nodeId];
    if  (!content) return;

    const overlayTitle = document.getElementById("overlay-title");
    const overlayContent = document.getElementById("overlay-content");

    overlayTitle.textContent = content.title;

    mediaSets = [];
    let html = "";

    const split = content.layout === "split";
    overlay.classList.toggle("layout-split", split);

    if (split) {
        html = renderSplit(content.items);
    } else {
        content.items.forEach(item => {
            const bodyHtml = renderItemBody(item);
            html += `
                <div class="project-card">
                    <button class="project-card-header" onclick="toggleCard(this)">
                        ${item.label}
                        <span class="arrow">▶</span>
                    </button>
                    <div class="project-card-body">
                        ${bodyHtml || '<p class="project-description">Coming soon.</p>'}
                    </div>
                </div>`;
        });
    }

    overlayContent.innerHTML = html;
    overlay.scrollTop = 0;
    overlay.classList.add("open");
    updateOverlayHeaderHeight();
}

function toggleCard(button) {
    button.classList.toggle("open");
    button.nextElementSibling.classList.toggle("open");
}

document.getElementById("overlay-back").addEventListener("click", () => {
    overlay.classList.remove("open");
    // Clear embeds once the slide-out finishes so videos stop playing
    setTimeout(() => {
        if (!overlay.classList.contains("open")) {
            document.getElementById("overlay-content").innerHTML = "";
        }
    }, 400);
});

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");

// Holds the YouTube iframe or <video> when the current item is a video
const lightboxVideo = document.createElement("div");
lightboxVideo.className = "lightbox-video";
lightboxVideo.hidden = true;
lightboxImg.after(lightboxVideo);

let currentMedia = [];
let currentMediaIndex = 0;

function openLightbox(media, index) {
    currentMedia = media;
    currentMediaIndex = index;
    showLightboxMedia();
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeLightbox() {
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
    // Removing the player stops playback
    lightboxVideo.innerHTML = "";
    lightboxImg.removeAttribute("src");
}

// Next viewable index in the given direction, skipping images that failed to load
function neighborIndex(delta) {
    for (let i = currentMediaIndex + delta; i >= 0 && i < currentMedia.length; i += delta) {
        if (!currentMedia[i].broken) return i;
    }
    return -1;
}

function showLightboxMedia() {
    const media = currentMedia[currentMediaIndex];
    lightboxVideo.innerHTML = "";

    if (media.type === "image") {
        lightboxImg.src = versioned(media.src);
        lightboxImg.alt = media.caption || "";
        lightboxImg.hidden = false;
        lightboxVideo.hidden = true;
    } else {
        lightboxImg.removeAttribute("src");
        lightboxImg.hidden = true;
        lightboxVideo.hidden = false;
        lightboxVideo.classList.toggle("is-vertical", /youtube\.com\/shorts\//.test(media.src));
        if (isLocalVideo(media.src)) {
            const video = document.createElement("video");
            video.src = media.src;
            video.controls = true;
            video.autoplay = true;
            video.playsInline = true;
            lightboxVideo.append(video);
        } else {
            const iframe = document.createElement("iframe");
            const embed = toEmbedUrl(media.src);
            iframe.src = youTubeId(media.src) ? embed + "?autoplay=1&rel=0" : embed;
            iframe.title = media.label || media.caption || "Video";
            iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
            iframe.referrerPolicy = "strict-origin-when-cross-origin";
            iframe.allowFullscreen = true;
            lightboxVideo.append(iframe);
        }
    }

    lightboxCaption.textContent = "";
    if (media.label) {
        const label = document.createElement("strong");
        label.className = "lightbox-label";
        label.textContent = media.label;
        lightboxCaption.append(label, media.caption ? " " : "");
    }
    if (media.caption) lightboxCaption.append(media.caption);
    lightboxCaption.style.display = media.label || media.caption ? "" : "none";
    lightboxCaption.scrollTop = 0;

    document.getElementById("lightbox-prev").style.visibility = neighborIndex(-1) >= 0 ? "visible" : "hidden";
    document.getElementById("lightbox-next").style.visibility = neighborIndex(1) >= 0 ? "visible" : "hidden";
}

function stepLightbox(delta) {
    const next = neighborIndex(delta);
    if (next < 0) return;
    currentMediaIndex = next;
    showLightboxMedia();
}

const overlayContent = document.getElementById("overlay-content");

// One delegated listener covers every gallery the overlay renders
overlayContent.addEventListener("click", (e) => {
    const thumb = e.target.closest(".media-thumb");
    if (!thumb) return;
    const set = mediaSets[thumb.closest(".media-grid").dataset.mediaSet];
    if (set) openLightbox(set, Number(thumb.dataset.mediaIndex));
});

// Hide photos whose file is missing so visitors never see a broken image
overlayContent.addEventListener("error", (e) => {
    const thumb = e.target.closest && e.target.closest(".media-thumb:not(.is-video)");
    if (!thumb) return;
    const set = mediaSets[thumb.closest(".media-grid").dataset.mediaSet];
    const media = set && set[Number(thumb.dataset.mediaIndex)];
    if (media) {
        media.broken = true;
        console.warn("Image not found:", media.src);
    }
    thumb.hidden = true;
}, true);

document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
document.getElementById("lightbox-prev").addEventListener("click", () => stepLightbox(-1));
document.getElementById("lightbox-next").addEventListener("click", () => stepLightbox(1));

// Clicking the dark backdrop (not the media, caption or buttons) closes it
lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
});

// Swipe left/right to navigate on touch screens
let touchStartX = null;
let touchStartY = null;
lightbox.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, {passive: true});
lightbox.addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        stepLightbox(dx < 0 ? 1 : -1);
    }
});

document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
    if (e.key === "Escape") closeLightbox();
});
