/* Page code: reads the controls, asks engine.js for answers, draws the results.
   Every page loads this file. Each start function checks that its part of the
   page exists first, so no page runs code meant for another. */

const $ = id => document.getElementById(id);

/* ---------- Small helpers ---------- */

// Builds an element. Text always goes in as text, never as HTML, so something
// typed into a review can never run as code.
function make(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "style") for (const [k, v] of Object.entries(value)) node.style.setProperty(k, v);
    else if (key === "hue") node.dataset.hue = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child !== null && child !== false));
  return node;
}

// Saving in the browser can fail (private windows, full storage), so the site
// keeps working without it.
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem("cinemood." + key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("cinemood." + key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
  clear() {
    try { ["saved", "marks", "diary", "lists", "reviews", "profile"].forEach(k => localStorage.removeItem("cinemood." + k)); } catch { /* nothing stored */ }
  }
};

let toastTimer;
function toast(text) {
  let box = document.querySelector(".toast");
  if (!box) {
    box = make("div", { className: "toast", role: "status" });
    document.body.append(box);
  }
  box.textContent = text;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), 2600);
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const filmTime = m => `${Math.floor(m / 60)} h ${m % 60} min`;
const byId = id => FILMS.find(f => f.id === id);
const percent = score => Math.round(score * 100) + "% match";
const oneMood = i => MOODS.map((_, n) => (n === i ? 100 : 0));

/* ---------- What you have saved ----------
   saved    film ids on the watchlist
   marks    { filmId: { watched, liked, stars } }
   diary    [{ id, film, date, stars, liked, rewatch, text }]
   lists    [{ id, name, note, films }]
   profile  { name, moods, favorites } */

const changed = () => document.dispatchEvent(new Event("mychange"));
const marks = () => store.get("marks", {});
const mark = film => marks()[film.id] || {};
const diary = () => store.get("diary", []);
const myLists = () => store.get("lists", []);
const watchlist = () => store.get("saved", []).map(byId).filter(Boolean);
const onWatchlist = film => store.get("saved", []).includes(film.id);
const watchlistLabel = film => (onWatchlist(film) ? "Remove from watchlist" : "Add to watchlist");
const BLOCKED = "This browser is blocking storage, so that wasn't saved";

// Films that tell us about taste: liked, rated 4 or more, or on the watchlist.
const likedFilms = () => FILMS.filter(f => mark(f).liked || mark(f).stars >= 4 || onWatchlist(f));

function toggleSaved(film) {
  const list = store.get("saved", []);
  const adding = !list.includes(film.id);
  const ok = store.set("saved", adding ? [...list, film.id] : list.filter(id => id !== film.id));
  toast(!ok ? BLOCKED : adding ? `${film.title} added to your watchlist` : `${film.title} removed from your watchlist`);
  changed();
}

function setMark(film, change) {
  const next = { ...mark(film), ...change };
  delete next.sample; // you have changed it, so it is yours now
  if (change.stars) next.watched = true; // rating a film means you have seen it
  if (!store.set("marks", { ...marks(), [film.id]: next })) toast(BLOCKED);
  changed();
}

const localDate = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
const today = () => localDate(new Date());
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const niceDate = (date, options) => new Date(date + "T12:00").toLocaleDateString("en-US", options);

/* ---------- Drawing ---------- */

const SVG = "http://www.w3.org/2000/svg";
function svg(tag, attrs, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

// One texture per mood, borrowed from things in that colour.
function patterns() {
  const shape = (fill, d, extra = {}) => svg("path", { fill, d, ...extra });
  const dot = (cx, cy, r, fill) => svg("circle", { cx, cy, r, fill });
  const petals = (cx, cy, size, fill) => [0, 72, 144, 216, 288].map(turn =>
    svg("ellipse", { cx, cy: cy - size * .55, rx: size * .36, ry: size * .55, fill, transform: `rotate(${turn} ${cx} ${cy})` }));
  const rays = Array.from({ length: 12 }, (_, i) =>
    shape("#e9c987", "M56 24 Q62 14 57 2 Q70 14 64 24Z", { transform: `rotate(${i * 30} 60 60)` }));
  const line = (stroke, d, width) => svg("path", { d, stroke, fill: "none", "stroke-width": width });
  const leaf = (x, y, turn, fill) => shape(fill, "M0 0 Q9 -10 22 0 Q9 10 0 0Z", { transform: `translate(${x} ${y}) rotate(${turn})` });
  const art = { // gilt patterns, like the spines of old books
    romantic: [90, "#c98880", ...petals(28, 30, 27, "#efc9bd"), dot(28, 30, 5, "#b98a3f"), ...petals(69, 70, 17, "#a8605f"), dot(69, 70, 4, "#e9c987")],
    action: [120, "#a9583b", ...rays, dot(60, 60, 29, "#e9c987"), dot(60, 60, 20, "#8a4030"), dot(60, 60, 10, "#e9c987")],
    comedy: [64, "#d2a552", dot(16, 16, 15, "#f3e3bd"), dot(48, 48, 15, "#e9cf95"), dot(16, 16, 7, "#d2a552"), dot(48, 48, 7, "#b98a3f")],
    heartfelt: [80, "#7d7a52", line("#d9b871", "M40 0 Q58 20 40 40 T40 80", 3),
      leaf(47, 12, -35, "#c9c492"), leaf(47, 28, 25, "#aba770"), leaf(33, 52, 215, "#c9c492"), leaf(33, 68, 155, "#aba770"), dot(16, 20, 4, "#d9b871"), dot(64, 60, 4, "#d9b871")],
    suspense: [80, "#54706f", ...[0, 20, 40, 60].map((y, i) =>
      line(["#d9b871", "#6f8c8a", "#b9cbc4", "#6f8c8a"][i], `M-40 ${y + 10} q10 -12 20 0 ${"t20 0 ".repeat(7)}`, i % 2 ? 9 : 3))],
    horror: [70, "#a28381", ...[[14, 14, 9, 6, 20], [44, 10, 7, 10, 50], [28, 36, 11, 7, -30], [58, 38, 8, 11, 15], [12, 56, 7, 9, 70], [42, 60, 11, 6, -15]].map(([cx, cy, rx, ry, turn]) =>
      svg("ellipse", { cx, cy, rx, ry, fill: cx % 4 ? "#4a3037" : "#6f4c5c", transform: `rotate(${turn} ${cx} ${cy})` }))]
  };
  return Object.entries(art).map(([mood, [size, ground, ...parts]]) =>
    svg("pattern", { id: "cloth-" + mood, width: size, height: size, patternUnits: "userSpaceOnUse" },
      svg("rect", { width: size, height: size, fill: ground }), ...parts));
}

// One shared copy of the patterns, for every picture on the page to use.
function addArt() {
  document.body.prepend(svg("svg", { width: 0, height: 0, style: "position:absolute", "aria-hidden": "true" },
    svg("defs", {}, ...patterns())));
}

// Patches of cloth sized by mood score. The seed keeps each film's layout its own.
function collage(moods, seed, width = 300, height = 450) {
  const items = moods.map((weight, key) => ({ key, weight })).filter(m => m.weight > 0).sort((a, b) => b.weight - a.weight);
  if (seed % 2) items.reverse();
  return svg("svg", { viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
    ...tile(items, 0, 0, width, height).map(t =>
      svg("g", { transform: `translate(${t.x} ${t.y})` },
        svg("rect", { width: t.w + .5, height: t.h + .5, fill: `url(#cloth-${MOODS[t.key].id})` }))));
}

const poster = (title, moods, seed) =>
  make("span", { className: "poster" }, collage(moods, seed), make("strong", {}, title));

// The patchwork is always there. A real poster covers it once it has loaded,
// so a missing image never leaves a hole.
function filmPoster(film) {
  const box = poster(film.title, film.moods, film.title.length + film.year);
  const sources = [film.poster, POSTERS[film.id]].filter(Boolean); // your own file first, then TMDB
  if (sources.length) {
    const image = make("img", { alt: "", loading: "lazy" });
    image.addEventListener("load", () => box.classList.add("real"));
    image.addEventListener("error", () => {
      if (sources.length) image.src = sources.shift();
      else image.remove();
    });
    image.src = sources.shift();
    box.append(image);
  }
  return box;
}

const filmLink = film => "film.html#" + film.id;
const mainHue = film => MOODS[film.moods.indexOf(Math.max(...film.moods))].hue;

const ICONS = {
  eye: "M12 5C6 5 2.500 9.500 1 12c1.500 2.500 5 7 11 7s9.500-4.500 11-7c-1.500-2.500-5-7-11-7Zm0 11.500a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9Z",
  heart: "M12 21 3.500 12.500a5.500 5.500 0 0 1 8-7.500l.5.600.5-.6a5.500 5.500 0 0 1 8 7.500Z",
  list: "M4 5h16v3H4zm0 6h16v3H4zm0 6h10v3H4z",
  again: "M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v4l6-5.500L12 0Z"
};
const icon = name => svg("svg", { viewBox: "0 0 24 24", class: "icon", "aria-hidden": "true" }, svg("path", { d: ICONS[name] }));

const starText = n => "★".repeat(Math.floor(n)) + (n % 1 ? "½" : "");
const stars = n => (n ? make("span", { className: "stars", role: "img", "aria-label": `${n} out of 5 stars` }, starText(n)) : null);

function filmCard(film, note = String(film.year)) {
  const mine = mark(film);
  const badge = mine.watched || mine.liked
    ? make("small", { className: "mine" }, mine.watched ? icon("eye") : null, " ", mine.liked ? icon("heart") : null, " ", stars(mine.stars),
        make("span", { className: "sr" }, `${mine.watched ? "Watched. " : ""}${mine.liked ? "Liked." : ""}`))
    : null;
  return make("a", { className: "film", href: filmLink(film) }, filmPoster(film), make("small", {}, note), badge);
}

function moodBars(levels) {
  return make("div", { className: "bars" }, ...RAINBOW.map(i =>
    make("div", { className: "bar" }, make("span", {}, MOODS[i].name),
      make("i", { role: "img", "aria-label": `${Math.round(levels[i] * 100)} out of 100` },
        levels[i] ? make("b", { style: { width: levels[i] * 100 + "%", "--gel": MOODS[i].color } }) : null))));
}

// Ten half-star choices. Works with a mouse, a finger, or the arrow keys.
function starPicker(name, start, onPick) {
  const box = make("div", { className: "pick", role: "radiogroup", "aria-label": "Your rating" });
  let value = start || 0;
  const show = n => labels.forEach((label, i) => label.classList.toggle("on", (i + 1) / 2 <= n));
  const set = n => { value = n; show(n); clear.hidden = !n; onPick?.(n); };
  const labels = [];
  const clear = make("button", { type: "button", onclick: () => { box.querySelectorAll("input").forEach(x => { x.checked = false; }); set(0); } }, "Clear");
  for (let half = 1; half <= 10; half++) {
    const id = `${name}-${half}`;
    const label = make("label", { htmlFor: id, className: half % 2 ? "" : "right", onmouseenter: () => show(half / 2) }, make("span", { "aria-hidden": "true" }, "★"));
    labels.push(label);
    box.append(make("input", { type: "radio", name, id, value: half / 2, checked: value === half / 2, "aria-label": `${half / 2} stars`, onchange: () => set(half / 2) }), label);
  }
  box.addEventListener("mouseleave", () => show(value));
  box.append(clear);
  clear.hidden = !value;
  show(value);
  return { node: box, get value() { return value; } };
}

/* ---------- Sample diary ----------
   Lets a visitor see the diary, calendar and stats full of data. Everything it
   adds is labelled "sample", so one click removes it and leaves real entries. */

const SAMPLE = `knives-out 3 4.5 1|paddington-2 6 5 1|the-shining 12 4 0|when-harry-met-sally 17 4.5 1|get-out 24 4.5 1|coco 31 5 1|scream 45 3.5 0|hereditary 52 4 0|the-conjuring 58 3 0|shaun-of-the-dead 63 4.5 1|before-sunrise 79 4 1|gone-girl 88 4 0|mad-max-fury-road 101 4.5 1|palm-springs 118 4 1|jurassic-park 131 4.5 1|jurassic-park 170 5 1|spider-verse 140 5 1|superbad 152 3.5 0|inception 163 4 0|lady-bird 185 4.5 1|parasite 199 5 1|mean-girls 214 4 1|the-notebook 226 3 0|inside-out 239 4.5 1|zodiac 252 4 0|se7en 266 4.5 1|about-time 283 4.5 1|pride-and-prejudice 297 5 1|crazy-rich-asians 311 3.5 0|whiplash 330 4.5 1`;

function addSample() {
  const entries = SAMPLE.split("|").map(row => {
    const [film, daysAgo, stars, liked] = row.split(" ");
    const day = new Date();
    day.setDate(day.getDate() - Number(daysAgo));
    return { id: newId(), film, date: localDate(day), stars: Number(stars), liked: liked === "1", rewatch: false, text: "", sample: true };
  });
  const all = marks();
  entries.forEach(e => { if (!all[e.film]) all[e.film] = { watched: true, liked: e.liked, stars: e.stars, sample: true }; });
  if (!store.set("diary", [...diary(), ...entries]) || !store.set("marks", all)) toast(BLOCKED);
  changed();
}

function clearSample() {
  store.set("diary", diary().filter(e => !e.sample));
  store.set("marks", Object.fromEntries(Object.entries(marks()).filter(([, m]) => !m.sample)));
  changed();
}

const sampleButton = () => make("button", { type: "button", onclick: addSample }, "Try it with a sample diary");
const sampleNote = () => (diary().some(e => e.sample)
  ? make("p", { className: "note" }, "You're looking at a sample diary. ", make("button", { type: "button", onclick: clearSample }, "Clear the sample"))
  : null);

/* ---------- Logging a film ---------- */

function openLog(film = null, entry = null) {
  $("logDialog")?.remove();
  const title = make("input", { id: "logFilm", value: film?.title || "", autocomplete: "off", required: true });
  title.setAttribute("list", "logTitles");
  const date = make("input", { type: "date", id: "logDate", value: entry?.date || today(), max: today(), required: true });
  const rating = starPicker("logStars", entry ? entry.stars : film && mark(film).stars);
  const liked = make("input", { type: "checkbox", checked: Boolean(entry ? entry.liked : film && mark(film).liked) });
  const rewatch = make("input", { type: "checkbox", checked: Boolean(entry?.rewatch) });
  const text = make("textarea", { id: "logText", rows: 4, maxLength: 1000, value: entry?.text || "" });
  const status = make("p", { className: "status", role: "status" });

  const form = make("form", { onsubmit: e => {
    e.preventDefault();
    const picked = FILMS.find(f => f.title.toLowerCase() === title.value.trim().toLowerCase());
    if (!picked) { status.textContent = "Choose a film from the list. Start typing to see titles."; title.focus(); return; }
    const saved = { id: entry?.id || newId(), film: picked.id, date: date.value, stars: rating.value, liked: liked.checked, rewatch: rewatch.checked, text: text.value.trim() };
    if (!store.set("diary", [...diary().filter(x => x.id !== saved.id), saved])) { status.textContent = BLOCKED; return; }
    setMark(picked, { watched: true, liked: saved.liked, ...(saved.stars ? { stars: saved.stars } : {}) });
    if (onWatchlist(picked)) { store.set("saved", store.get("saved", []).filter(id => id !== picked.id)); changed(); }
    dialog.close();
    toast(entry ? "Entry updated" : `${picked.title} logged`);
  } },
    make("label", { htmlFor: "logFilm" }, "Film"), title,
    make("datalist", { id: "logTitles" }, ...FILMS.map(f => make("option", { value: f.title }))),
    make("label", { htmlFor: "logDate" }, "Date watched"), date,
    make("fieldset", {}, make("legend", {}, "Rating"), rating.node),
    make("div", { className: "row" }, make("label", { className: "check" }, liked, "Liked it"), make("label", { className: "check" }, rewatch, "Seen it before")),
    make("label", { htmlFor: "logText" }, "Review (optional)"), text,
    status,
    make("button", { className: "solid", type: "submit" }, entry ? "Save changes" : "Log film"));

  const dialog = make("dialog", { id: "logDialog", hue: film ? mainHue(film) : "blossom", "aria-labelledby": "logTitle" },
    make("h2", { id: "logTitle" }, entry ? "Edit entry" : "Log a film"), form,
    make("button", { type: "button", className: "close", "aria-label": "Close", onclick: () => dialog.close() }, "×"));
  document.body.append(dialog);
  dialog.showModal();
  if (film) date.focus();
}

function deleteEntry(entry) {
  store.set("diary", diary().filter(x => x.id !== entry.id));
  changed();
  toast("Entry deleted");
}

const entryButtons = entry => make("div", { className: "row" },
  byId(entry.film) ? make("button", { type: "button", onclick: () => openLog(byId(entry.film), entry) }, "Edit") : null,
  make("button", { type: "button", onclick: () => deleteEntry(entry) }, "Delete"));

function entryRow(entry) {
  const film = byId(entry.film);
  return make("li", { className: "entry" },
    make("span", { className: "day" }, String(Number(entry.date.slice(8)))),
    film ? filmPoster(film) : make("span"),
    make("div", {},
      make("h3", {}, film ? make("a", { href: filmLink(film) }, film.title) : entry.title),
      make("p", {}, `${niceDate(entry.date, { weekday: "long" })} `, stars(entry.stars), " ", entry.liked ? icon("heart") : null, " ", entry.rewatch ? icon("again") : null,
        make("span", { className: "sr" }, `${entry.liked ? "Liked. " : ""}${entry.rewatch ? "Rewatch." : ""}`))),
    entryButtons(entry));
}

const emptyDiary = () => make("div", { className: "empty" },
  make("div", {},
    make("p", {}, "Log a film each time you watch one. Your dates, ratings and reviews build up here, and your profile turns them into stats."),
    make("button", { type: "button", className: "solid", onclick: () => openLog() }, "Log your first film"), " ", sampleButton()),
  make("div", { className: "films three" }, ...["the-princess-bride", "parasite", "coco"].map(byId).map(f => filmCard(f))));

function startDiary() {
  if (!$("diaryList")) return;
  const draw = () => $("diaryList").replaceChildren(sampleNote() || "", ...(diary().length
    ? byMonth(diary()).map(([month, entries]) => make("section", { className: "month" },
        make("h2", {}, niceDate(month + "-01", { month: "long", year: "numeric" })),
        make("ol", { className: "entries" }, ...entries.map(entryRow))))
    : [emptyDiary()]));
  document.addEventListener("mychange", draw);
  draw();
}

// Six mood sliders. Used on the home page and for movie night.
function makeFaders(prefix, onMove, onDone = () => {}) {
  const parts = MOODS.map((mood, i) => {
    const input = make("input", { type: "range", min: 0, max: 100, step: 5, id: `${prefix}-${mood.id}` });
    const output = make("output", { htmlFor: input.id });
    input.addEventListener("input", () => onMove(i, Number(input.value)));
    input.addEventListener("change", onDone);
    const node = make("div", { className: "fader", style: { "--gel": mood.color } },
      make("label", { htmlFor: input.id }, mood.name, output), input);
    return { input, output, node };
  });
  return {
    nodes: RAINBOW.map(i => parts[i].node),
    show(mix) {
      parts.forEach(({ input, output }, i) => {
        input.value = mix[i];
        output.textContent = mix[i];
        input.style.setProperty("--at", mix[i] + "%");
      });
    }
  };
}

/* ---------- Home: the mood desk ---------- */

const PRESETS = [
  ["Date night",       [0, 90, 60, 0, 0, 30]],
  ["Need a laugh",     [0, 0, 100, 0, 0, 30]],
  ["Good cry",         [0, 45, 0, 0, 0, 100]],
  ["Edge of my seat",  [40, 0, 0, 100, 25, 0]],
  ["Funny and scary",  [15, 0, 85, 0, 80, 0]]
];

function startDesk() {
  if (!$("stage")) return;

  const profile = store.get("profile", null);
  const usual = profile && MOODS.map(m => (profile.moods.includes(m.id) ? 75 : 0));
  let mix = hashToMix(location.hash) || (usual && usual.some(Boolean) ? usual : [0, 0, 70, 85, 0, 15]);
  let results = [];
  let place = 0; // which result is on the screen

  // Six bookmark ribbons, in the same order as the faders. A higher fader pulls its ribbon out further.
  const ribbons = MOODS.map(mood => make("i", { style: { "--gel": mood.color } }));
  $("ribbons").append(...RAINBOW.map(i => ribbons[i]));
  let shown = mix.map(() => 0);
  let frame;

  // Slide the ribbons from where they are to the new mix.
  function pull(levels, ms) {
    cancelAnimationFrame(frame);
    const from = shown;
    const start = performance.now();
    const step = now => {
      const t = ms ? Math.min(1, Math.max(0, now - start) / ms) : 1;
      const ease = 1 - (1 - t) ** 3;
      shown = levels.map((n, i) => from[i] + (n - from[i]) * ease);
      ribbons.forEach((ribbon, i) => { ribbon.style.height = (shown[i] ? 18 + shown[i] * 0.8 : 0) + "px"; });
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step(start);
  }

  const faders = makeFaders("fader", (i, value) => { mix[i] = value; update(0); }, announce);
  $("faders").append(...faders.nodes);

  function setMix(next) { mix = [...next]; update(calm.matches ? 0 : 500); announce(); }

  function update(ms) {
    faders.show(mix);
    pull(mix, ms);
    const liked = likedFilms();
    $("tasteLabel").hidden = liked.length === 0;
    $("unseenLabel").hidden = !FILMS.some(f => mark(f).watched);
    results = rank(mix, $("unseenOnly").checked ? FILMS.filter(f => !mark(f).watched) : FILMS, {
      maxMinutes: $("shortOnly").checked ? 120 : Infinity,
      taste: $("useTaste").checked ? tasteOf(liked) : null
    });
    place = 0;
    draw();
  }

  function because(film) {
    const words = reasons(mix, film).slice(0, 3).map(r => MOODS[r.mood].word);
    if (words.length < 2) return `matches on ${words[0] || "your taste"}`;
    return `matches mostly on ${words[0]}, then ${words.slice(1).join(" and ")}`;
  }

  function draw() {
    const top = results[place];
    ["featureOpen", "featureSave", "featureNext"].forEach(id => { $(id).hidden = !top; });
    if (!top) {
      $("featureTitle").textContent = "No mood set yet";
      $("featureFacts").textContent = "";
      $("featureWhy").textContent = "Raise a fader below to bring up a film.";
      $("alsoGood").replaceChildren(make("p", {}, "Matches appear here once a fader is up."));
      return;
    }
    $("featureTitle").textContent = top.film.title;
    $("featureFacts").textContent = `${percent(top.score)}, ${top.film.year}, ${filmTime(top.film.minutes)}`;
    $("featureWhy").textContent = `${top.film.line} It ${because(top.film)}.`;
    $("featureSave").textContent = watchlistLabel(top.film);
    $("alsoGood").replaceChildren(...results.filter((_, i) => i !== place).slice(0, 6)
      .map(r => filmCard(r.film, `${percent(r.score)}, ${because(r.film).replace("matches ", "").replace("on ", "")}`)));
  }

  function announce() {
    $("announce").textContent = results[place] ? `Now showing ${results[place].film.title}, ${percent(results[place].score)}` : "No mood set";
  }

  PRESETS.forEach(([name, levels]) =>
    $("presets").append(make("button", { type: "button", onclick: () => setMix(levels) }, name)));

  $("feelForm").addEventListener("submit", e => {
    e.preventDefault();
    const text = $("feelText").value;
    if (needsSupport(text)) {
      $("feelStatus").replaceChildren("That sounds really heavy, and a film isn't what matters right now. If you might be in danger, please reach out to someone today. In the US you can call or text 988 at any hour. Elsewhere, ",
        make("a", { href: "https://findahelpline.com" }, "findahelpline.com"), " lists free support in your country.");
      return;
    }
    const result = readFeeling(text, FEELINGS);
    if (!result) {
      $("feelStatus").textContent = text.trim() ? "I don't know those words yet. Try something like cozy, tense, romantic or silly." : "Type a few words about how you feel.";
      return;
    }
    setMix(result.mix);
    $("feelStatus").textContent = "Picked up on " + result.heard.map(h => `${h.wanted ? "" : "not "}${h.word} (${MOODS[h.mood].word})`).join(", ") + ". Adjust the faders if that's off.";
  });

  $("surprise").addEventListener("click", () => {
    // Borrow the mood of a random film, so the faders always land on something real.
    const others = FILMS.filter(f => f !== results[place]?.film && (!$("shortOnly").checked || f.minutes <= 120));
    const pick = others[Math.floor(Math.random() * others.length)];
    setMix(pick.moods.map(n => n * 10));
    const at = results.findIndex(r => r.film === pick);
    if (at > 0) { place = at; draw(); announce(); }
  });

  $("shortOnly").addEventListener("change", () => { update(0); announce(); });
  $("unseenOnly").addEventListener("change", () => { update(0); announce(); });
  $("useTaste").addEventListener("change", () => { update(0); announce(); });
  $("featureOpen").addEventListener("click", () => { location.href = filmLink(results[place].film); });
  $("featureSave").addEventListener("click", () => toggleSaved(results[place].film));
  $("featureNext").addEventListener("click", () => {
    place = (place + 1) % Math.min(results.length, 10);
    draw();
    announce();
  });
  document.addEventListener("mychange", () => {
    const current = results[place]?.film; // keep the same film up while the ranking shifts
    update(0);
    const at = results.findIndex(r => r.film === current);
    if (at > 0) { place = at; draw(); }
  });

  $("copyLink").addEventListener("click", async () => {
    const link = location.href.split("#")[0] + mixToHash(mix);
    try { await navigator.clipboard.writeText(link); toast("Link copied"); }
    catch { location.hash = mixToHash(mix); toast("The link is in your address bar"); }
  });
  addEventListener("hashchange", () => {
    const linked = hashToMix(location.hash);
    if (linked) setMix(linked);
  });

  const sound = $("cinemaSound");
  $("dim").addEventListener("click", () => {
    const dim = document.body.classList.toggle("dim");
    $("dim").setAttribute("aria-pressed", dim);
    $("dim").textContent = dim ? "Bring the lights back up" : "Dim the lights";
    if (dim) {
      sound.currentTime = 0;
      sound.volume = 0.5;
      sound.play().catch(() => { /* blocked or missing: the lights still dim */ });
      $("stage").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
    } else sound.pause();
  });

  update(calm.matches ? 0 : 900);

  $("movieSearch").addEventListener("input", find);
  function find() {
    const query = $("movieSearch").value.trim();
    const found = searchFilms(query, FILMS);
    $("searchStatus").textContent = !query ? "" : found.length ? `${found.length} found` : "Not in the catalogue yet. Try another title, director or actor.";
    $("searchHits").replaceChildren(...(query ? found : ["paddington-2", "zodiac", "clueless"].map(byId)).slice(0, 3).map(f => filmCard(f)));
  }
  find();

  $("homeLists").append(...LISTS.slice(1, 4).map(listCard));
  $("homeReviews").append(...HOUSE_REVIEWS.map(reviewCard));
  const recent = () => {
    const entries = byMonth(diary()).flatMap(m => m[1]);
    $("homeDiary").replaceChildren(entries.length
      ? make("ol", { className: "entries" }, ...entries.slice(0, 3).map(entryRow))
      : emptyDiary());
  };
  document.addEventListener("mychange", recent);
  recent();
}

/* ---------- Films: browse everything ---------- */

function startBrowse() {
  if (!$("browseGrid")) return;
  let mood = MOODS.findIndex(m => "#" + m.id === location.hash); // -1 means all

  const chips = [["All films", -1], ...RAINBOW.map(i => [MOODS[i].name, i])].map(([name, i]) => {
    const chip = make("button", { type: "button", onclick: () => { mood = i; draw(); } }, name);
    if (i >= 0) { chip.className = "chip"; chip.style.setProperty("--gel", MOODS[i].color); }
    $("moodFilters").append(chip);
    return [chip, i];
  });
  const decades = [...new Set(FILMS.map(f => Math.floor(f.year / 10) * 10))].sort((a, b) => b - a);
  $("browseDecade").append(...decades.map(d => make("option", { value: d }, `${d}s`)));

  const strongest = f => (mood < 0 ? Math.max(...toUnit(f.moods)) : similarity(oneMood(mood), f.moods));
  const sorts = {
    mood: (a, b) => strongest(b) - strongest(a),
    new: (a, b) => b.year - a.year,
    old: (a, b) => a.year - b.year,
    short: (a, b) => a.minutes - b.minutes,
    title: (a, b) => a.title.localeCompare(b.title),
    stars: (a, b) => (mark(b).stars || 0) - (mark(a).stars || 0)
  };

  function draw() {
    chips.forEach(([chip, i]) => chip.setAttribute("aria-pressed", i === mood));
    const query = $("browseSearch").value;
    const decade = Number($("browseDecade").value);
    const list = (query.trim() ? searchFilms(query, FILMS) : [...FILMS])
      .filter(f => mood < 0 || f.moods[mood] >= 5)
      .filter(f => !decade || (f.year >= decade && f.year < decade + 10))
      .filter(f => f.minutes <= Number($("browseLength").value))
      .filter(f => !$("browseUnseen").checked || !mark(f).watched)
      .sort(sorts[$("browseSort").value]);
    $("browseStatus").textContent = list.length ? `${list.length} ${list.length === 1 ? "film" : "films"}` : "No films fit all of those. Try taking one filter off.";
    $("browseGrid").replaceChildren(...list.map(f => filmCard(f, `${f.year}, ${filmTime(f.minutes)}`)));
  }
  ["browseSearch", "browseDecade", "browseLength", "browseSort", "browseUnseen"].forEach(id => $(id).addEventListener("input", draw));
  document.addEventListener("mychange", draw);
  draw();
}

/* ---------- One film ---------- */

function startFilm() {
  if (!$("filmPage")) return;

  function draw() {
    const film = byId(location.hash.slice(1));
    if (!film) {
      $("filmPage").replaceChildren(make("section", { className: "band" }, make("div", { className: "wrap" },
        make("h1", {}, "That film isn't in the catalogue"), make("a", { className: "button solid", href: "moods.html" }, "Browse all films"))));
      return;
    }
    document.title = `${film.title} (${film.year}): CineMood`;
    document.body.dataset.hue = mainHue(film);
    const mine = mark(film);
    const focused = document.activeElement.id; // redrawing would lose the keyboard's place

    const art = make("div", { className: "art" }, filmPoster(film));

    const toggle = (key, on, off) => make("button", { type: "button", id: "film-" + key, "aria-pressed": Boolean(mine[key]), onclick: () => setMark(film, { [key]: !mine[key] }) },
      icon(key === "liked" ? "heart" : "eye"), mine[key] ? on : off);
    const listChoice = make("select", { "aria-label": "Add to one of your lists", onchange: e => {
      const lists = myLists();
      const list = lists.find(l => l.id === e.target.value);
      if (list && !list.films.includes(film.id)) list.films.push(film.id);
      store.set("lists", lists);
      toast(`Added to ${list.name}`);
      changed();
    } }, make("option", { value: "" }, "Add to a list"), ...myLists().map(l => make("option", { value: l.id }, l.name)));

    const reviews = [...HOUSE_REVIEWS, ...myReviews()].filter(r => r.film === film.id);
    const inLists = [...LISTS, ...myLists()].filter(l => l.films.includes(film.id));
    const sameDirector = FILMS.filter(f => f !== film && f.director === film.director);

    const offers = typeof WATCH === "undefined" ? null : WATCH[film.id];
    const search = "https://www.justwatch.com/us/search?q=" + encodeURIComponent(film.title);
    const where = offers
      ? make("div", { className: "where" }, make("h3", {}, "Where to watch in the US"),
          ...[["stream", "Stream"], ["rent", "Rent"], ["buy", "Buy"]].filter(([key]) => offers[key]?.length).map(([key, name]) =>
            make("p", {}, make("b", {}, name + ": "), offers[key].join(", "))),
          make("p", {}, make("small", {}, `Checked ${niceDate(WATCH_DATE, { month: "long", day: "numeric", year: "numeric" })}. Data from `, make("a", { href: search }, "JustWatch"), " through TMDB.")))
      : make("p", {}, make("a", { href: search }, "Find where to watch on JustWatch"));

    $("filmPage").replaceChildren(
      make("div", { className: "backdrop" }, collage(film.moods, film.title.length, 1200, 260)),
      make("div", { className: "wrap sheet" }, art,
        make("div", { className: "about" },
          make("div", { className: "name" }, make("h1", {}, film.title),
            make("p", {}, `${film.year}, ${filmTime(film.minutes)}, directed by ${film.director}`)),
          make("p", { className: "line" }, film.line),
          make("p", {}, `With ${film.cast}`),
          moodBars(film.moods.map(n => n / 10)),
          where,
          inLists.length ? make("p", { className: "links" }, "On these lists:", ...inLists.map(l => make("a", { href: "top-picks.html#" + l.id }, l.name))) : ""),
        make("div", { className: "act" },
          starPicker("filmStars", mine.stars, n => setMark(film, { stars: n })).node,
          toggle("watched", "Watched", "Mark as watched"),
          toggle("liked", "Liked", "Like"),
          make("button", { type: "button", id: "film-watchlist", "aria-pressed": onWatchlist(film), onclick: () => toggleSaved(film) }, icon("list"), watchlistLabel(film)),
          make("button", { type: "button", className: "solid", onclick: () => openLog(film) }, "Log or review"),
          myLists().length ? listChoice : make("a", { href: "top-picks.html" }, "Make a list to add this to"))),
      reviews.length ? make("section", { className: "band", hue: mainHue(film) === "almond" ? "blossom" : "almond" }, make("div", { className: "wrap" },
        make("h2", {}, "Reviews"), make("div", { className: "reviews" }, ...reviews.map(reviewCard)))) : "",
      make("section", { className: "band", hue: mainHue(film) === "cream" ? "blackberry" : "cream" }, make("div", { className: "wrap" },
        make("h2", {}, "Feels most like"),
        make("div", { className: "films six" }, ...similarFilms(film, FILMS, 6).map(r => filmCard(r.film, percent(r.score)))))),
      sameDirector.length ? make("section", { className: "band", hue: mainHue(film) === "moss" ? "blossom" : "moss" }, make("div", { className: "wrap" },
        make("h2", {}, `More from ${film.director}`),
        make("div", { className: "films six" }, ...sameDirector.map(f => filmCard(f))))) : "");
    if (focused) $(focused)?.focus({ preventScroll: true });
  }
  addEventListener("hashchange", () => { draw(); scrollTo(0, 0); });
  document.addEventListener("mychange", draw);
  draw();
}

/* ---------- Lists ---------- */

function listCard(list) {
  const films = list.films.map(byId).filter(Boolean);
  const seen = films.filter(f => mark(f).watched).length;
  return make("a", { className: "list", href: "top-picks.html#" + list.id },
    make("div", { className: "fan" }, ...films.slice(0, 5).map(filmPoster)),
    make("h3", {}, list.name),
    make("p", {}, `${films.length} ${films.length === 1 ? "film" : "films"}${seen ? `, ${seen} watched` : ""}`),
    list.note ? make("p", {}, list.note) : null);
}

function startLists() {
  if (!$("listsPage")) return;
  const save = lists => { if (!store.set("lists", lists)) toast(BLOCKED); changed(); };

  function overview() {
    document.body.dataset.hue = "moss";
    const name = make("input", { id: "listName", maxLength: 60, required: true });
    const note = make("input", { id: "listNote", maxLength: 140 });
    const form = make("form", { onsubmit: e => {
      e.preventDefault();
      if (!name.value.trim()) return;
      const list = { id: "mine-" + newId(), name: name.value.trim(), note: note.value.trim(), films: [] };
      save([...myLists(), list]);
      location.hash = list.id;
    } }, make("label", { htmlFor: "listName" }, "List name"), name, make("label", { htmlFor: "listNote" }, "Note (optional)"), note,
      make("button", { className: "solid", type: "submit" }, "Create list"));
    const top = LISTS[0];
    return [
      make("section", { className: "band" }, make("div", { className: "wrap" },
        make("h1", {}, "Top picks"), make("p", { className: "intro" }, top.note),
        make("div", { className: "films three" }, ...top.films.map(byId).map(f => filmCard(f, f.line))))),
      make("section", { className: "band", hue: "blossom" }, make("div", { className: "wrap" },
        make("h2", {}, "More lists"), make("div", { className: "lists" }, ...LISTS.slice(1).map(listCard)))),
      make("section", { className: "band", hue: "blackberry" }, make("div", { className: "wrap halves" },
        make("div", {}, make("h2", {}, "Your lists"),
          myLists().length ? make("div", { className: "lists", style: { "grid-template-columns": "1fr" } }, ...myLists().map(listCard))
            : make("p", {}, "Make a list for anything: a birthday, a bad day, a film club.")),
        make("div", {}, make("h2", {}, "Start a list"), form)))
    ];
  }

  function single(list) {
    const mine = list.id.startsWith("mine-");
    document.body.dataset.hue = list.hue || "blackberry";
    const films = list.films.map(byId).filter(Boolean);
    const change = next => save(myLists().map(l => (l.id === list.id ? { ...l, films: next } : l)));
    const add = make("select", { id: "listAdd", onchange: e => { if (e.target.value) change([...list.films, e.target.value]); } },
      make("option", { value: "" }, "Choose a film"),
      ...FILMS.filter(f => !list.films.includes(f.id)).sort((a, b) => a.title.localeCompare(b.title)).map(f => make("option", { value: f.id }, f.title)));
    return [make("section", { className: "band" }, make("div", { className: "wrap" },
      make("p", {}, make("a", { href: "#all", onclick: () => scrollTo(0, 0) }, "All lists")),
      make("h1", {}, list.name),
      list.note ? make("p", { className: "intro" }, list.note) : null,
      films.length ? null : make("p", {}, "This list is empty. Add your first film below."),
      make("div", { className: "films" }, ...films.map(f => mine
        ? make("div", { className: "picked" }, filmCard(f), make("button", { type: "button", "aria-label": `Remove ${f.title}`, onclick: () => change(list.films.filter(id => id !== f.id)) }, "Remove"))
        : filmCard(f, `${f.year}, ${filmTime(f.minutes)}`))),
      mine ? make("div", { className: "row tools" },
        make("div", { className: "field" }, make("label", { htmlFor: "listAdd" }, "Add a film"), add),
        make("button", { type: "button", onclick: () => { save(myLists().filter(l => l.id !== list.id)); location.hash = "all"; toast("List deleted"); } }, "Delete list")) : null))];
  }

  function draw() {
    const list = [...LISTS, ...myLists()].find(l => "#" + l.id === location.hash);
    $("listsPage").replaceChildren(...(list ? single(list) : overview()));
  }
  addEventListener("hashchange", () => { draw(); scrollTo(0, 0); });
  document.addEventListener("mychange", draw);
  draw();
}

/* ---------- Reviews ---------- */

const HOUSE_REVIEWS = [
  { film: "gone-girl", stars: 5, text: "A suspenseful thriller about a missing woman and the secrets hidden inside a troubled marriage." },
  { film: "paddington-2", stars: 5, text: "A heartwarming and charming movie filled with humor and kindness." },
  { film: "the-dark-knight", stars: 5, text: "One of the greatest superhero movies ever made, with an unforgettable performance by the Joker." }
];

const myReviews = () => byMonth(diary()).flatMap(m => m[1]).filter(entry => entry.text);

function reviewCard(review) {
  const film = byId(review.film);
  return make("article", { className: "review" },
    film ? filmPoster(film) : make("span"),
    make("div", {},
      make("h3", {}, film ? make("a", { href: filmLink(film) }, film.title) : review.title),
      make("p", {}, stars(review.stars), " ", review.liked ? icon("heart") : null),
      make("p", {}, review.text),
      make("p", {}, make("small", {}, review.date ? `You, ${niceDate(review.date, { month: "long", day: "numeric", year: "numeric" })}` : "CineMood")),
      review.id ? entryButtons(review) : null));
}

function startReviews() {
  if (!$("houseReviews")) return;
  $("houseReviews").append(...HOUSE_REVIEWS.map(reviewCard));
  $("writeReview").addEventListener("click", () => openLog());
  const draw = () => $("userReviews").replaceChildren(...(myReviews().length ? myReviews().map(reviewCard)
    : [make("p", {}, "Reviews you write when you log a film appear here. Only you can see them.")]));
  document.addEventListener("mychange", draw);
  draw();
}

/* ---------- Profile ---------- */

function startProfile() {
  if (!$("profilePage")) return;

  function draw() {
    const profile = store.get("profile", null);
    const favorites = (profile?.favorites || []).map(byId).filter(Boolean);
    const stats = diaryStats(marks(), FILMS);
    const most = Math.max(...stats.histogram, 1);
    const number = (value, name) => make("div", {}, make("dt", {}, name), make("dd", {}, String(value)));
    const tally = rows => make("ul", { className: "tally" }, ...rows.slice(0, 5).map(([name, n]) => make("li", {}, make("span", {}, name), make("b", {}, String(n)))));
    const saved = watchlist();
    const top = stats.taste && stats.taste.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0]);

    $("profilePage").replaceChildren(
      make("section", { className: "band" }, make("div", { className: "wrap" },
        make("div", { className: "row spread" }, make("h1", {}, profile ? profile.name : "Your profile"),
          make("a", { className: "button", href: "signup.html" }, profile ? "Edit profile" : "Create your profile")),
        make("dl", { className: "numbers" }, number(stats.watched, "films watched"), number(stats.hours, "hours"),
          number(diary().filter(e => e.date.startsWith(today().slice(0, 4))).length, "logged this year"),
          number(stats.average ? stats.average.toFixed(1) : "–", "average rating")),
        stats.watched ? make("p", { className: "after" }, make("a", { className: "button solid", href: "year.html" }, "See your year in review")) : make("p", { className: "after" }, sampleButton()),
        sampleNote())),
      favorites.length ? make("section", { className: "band", hue: "almond" }, make("div", { className: "wrap" },
        make("h2", {}, "Favorite films"), make("div", { className: "films six" }, ...favorites.map(f => filmCard(f))))) : "",
      make("section", { className: "band", hue: "cream" }, make("div", { className: "wrap" },
        make("h2", {}, "Watchlist"),
        saved.length ? make("div", { className: "films" }, ...saved.map(f => filmCard(f)))
          : make("p", {}, "Nothing here yet. Use Add to watchlist on any film. ", make("a", { href: "moods.html" }, "Browse films")))),
      stats.watched ? make("section", { className: "band", hue: "moss" }, make("div", { className: "wrap halves" },
        make("div", {}, make("h2", {}, "Your ratings"), make("br"),
          make("div", { className: "histo", role: "img", "aria-label": stats.histogram.map((n, i) => `${(i + 1) / 2} stars: ${n}`).join(", ") },
            ...stats.histogram.map(n => make("i", { style: { height: (n / most) * 78 + "%" } }, n ? make("span", {}, String(n)) : ""))),
          make("div", { className: "row spread" }, make("span", {}, "½"), make("span", {}, "★★★★★"))),
        make("div", {}, make("h2", {}, `You lean towards ${MOODS[top[0][1]].word}, then ${MOODS[top[1][1]].word}`), moodBars(stats.taste)),
        make("div", {}, make("h2", {}, "Most watched directors"), tally(stats.directors)),
        make("div", {}, make("h2", {}, "By decade"), tally(stats.decades)))) : "");
  }
  document.addEventListener("mychange", draw);
  draw();
}

/* ---------- Sign up ---------- */

function startSignup() {
  if (!$("signupForm")) return;
  const profile = store.get("profile", null);
  $("signupMoods").append(...RAINBOW.map(i => make("label", { className: "check" },
    make("input", { type: "checkbox", name: "mood", value: MOODS[i].id, checked: Boolean(profile?.moods.includes(MOODS[i].id)) }), MOODS[i].name)));
  const titles = [...FILMS].sort((a, b) => a.title.localeCompare(b.title));
  const choices = [0, 1, 2, 3].map(n => {
    const select = make("select", { id: "favorite" + n, "aria-label": `Favorite film ${n + 1}` },
      make("option", { value: "" }, "Choose a film"), ...titles.map(f => make("option", { value: f.id }, f.title)));
    select.value = profile?.favorites?.[n] || "";
    return select;
  });
  $("signupFavorites").append(...choices);
  if (profile) { $("firstName").value = profile.name; $("signupTitle").textContent = "Edit your profile"; }

  $("signupForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("firstName").value.trim();
    if (!name) { $("signupStatus").textContent = "Enter your first name."; return; }
    const favorites = [...new Set(choices.map(c => c.value).filter(Boolean))];
    const ok = store.set("profile", { name, moods: new FormData(e.target).getAll("mood"), favorites });
    greet();
    $("signupStatus").replaceChildren(...(ok ? ["Profile saved. ", make("a", { href: "profile.html" }, "See your profile")] : [BLOCKED]));
  });

  $("clearData").addEventListener("click", e => {
    const button = e.currentTarget;
    if (!button.dataset.sure) { // ask once before deleting
      button.dataset.sure = "yes";
      button.textContent = "Yes, delete everything";
      $("signupStatus").textContent = "This deletes your profile, diary, ratings, lists and watchlist. It can't be undone.";
      return;
    }
    store.clear();
    $("firstName").value = "";
    document.querySelectorAll("[name=mood]").forEach(box => { box.checked = false; });
    choices.forEach(c => { c.value = ""; });
    delete button.dataset.sure;
    button.textContent = "Delete my CineMood data";
    greet();
    $("signupStatus").textContent = "Everything CineMood kept in this browser is deleted.";
  });
}

function greet() {
  const name = store.get("profile", null)?.name;
  $("signupLink").textContent = name || "Sign Up";
  $("signupLink").href = name ? "profile.html" : "signup.html";
  if ($("profilePage")) $("signupLink").setAttribute("aria-current", "page");
}

/* ---------- About: a worked example with live numbers ---------- */

function startAbout() {
  if (!$("worked")) return;
  $("tmdbCredit").hidden = Object.keys(POSTERS).length === 0; // TMDB asks sites to credit it
  const mix = [0, 0, 70, 90, 0, 0];
  const row = (tag, name, cells) => make("tr", {}, make("th", { scope: "row" }, name), ...cells.map(c => make(tag, {}, String(c))));
  const films = ["knives-out", "gone-girl", "the-notebook"].map(byId);
  $("worked").append(
    make("thead", {}, row("th", "", [...RAINBOW.map(i => MOODS[i].name), "Match"])),
    make("tbody", {}, row("td", "Your faders", [...RAINBOW.map(i => mix[i]), ""]),
      ...films.map(f => row("td", f.title, [...RAINBOW.map(i => f.moods[i]), Math.round(similarity(mix, f.moods) * 100) + "%"]))));
  $("workedNote").textContent = "Knives Out wins because it has both moods in similar amounts. Gone Girl has the suspense but little comedy. The Notebook shares almost nothing with this mix.";
  $("colorKey").append(...RAINBOW.map(i => make("div", { className: "film" }, poster(MOODS[i].name, oneMood(i), i))));
}

/* ---------- Start ---------- */

// Show the logo image, or the name in text if the image is missing.
function startLogo() {
  const image = $("logoImage");
  const useText = () => { image.hidden = true; $("logoText").hidden = false; };
  if (image.complete && image.naturalWidth === 0) useText();
  image.addEventListener("error", useText);
}

// Bring along anything saved by earlier versions of the site.
function keepOldData() {
  try {
    const old = FILMS.find(f => f.title === localStorage.getItem("favoriteMovie"));
    if (old && !onWatchlist(old)) store.set("saved", [...store.get("saved", []), old.id]);
    localStorage.removeItem("favoriteMovie");
    const reviews = store.get("reviews", []); // these used to be separate from the diary
    if (reviews.length) {
      const moved = reviews.map(r => ({ id: newId(), film: FILMS.find(f => f.title === r.movie)?.id || null, title: r.movie, date: today(), stars: r.stars, liked: false, rewatch: false, text: r.text }));
      if (store.set("diary", [...diary(), ...moved])) localStorage.removeItem("cinemood.reviews");
    }
  } catch { /* storage blocked */ }
}

// The Community link only shows once accounts are set up in config.js.
if (typeof SUPABASE_URL !== "undefined" && SUPABASE_URL && SUPABASE_KEY) {
  const link = make("a", { href: "community.html" }, "Community");
  if ($("communityPage")) link.setAttribute("aria-current", "page");
  $("signupLink").before(link);
}

startLogo();
keepOldData();
greet();
addArt();
$("logButton").addEventListener("click", () => openLog());
startDesk();
startBrowse();
startFilm();
startLists();
startDiary();
startReviews();
startProfile();
startSignup();
startAbout();
