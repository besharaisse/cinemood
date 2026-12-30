/* The mood calendar (on the Diary page) and the Year in review page. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const mainMood = film => MOODS[film.moods.indexOf(Math.max(...film.moods))];

// The year with the most entries, so January doesn't open on an empty page.
function bestYear() {
  const counts = {};
  diary().forEach(e => { counts[e.date.slice(0, 4)] = (counts[e.date.slice(0, 4)] || 0) + 1; });
  return Number(Object.keys(counts).sort((a, b) => counts[b] - counts[a] || b - a)[0] || today().slice(0, 4));
}

// On a phone the calendar is wider than the screen, so start at the newest end.
const showLatest = () => document.querySelectorAll(".cal .scroll").forEach(box => { box.scrollLeft = box.scrollWidth; });

function moodCalendar(year) {
  const seen = new Map();
  diary().forEach(e => { if (byId(e.film)) seen.set(e.date, byId(e.film)); });
  const grid = make("div", { className: "days" });
  const day = new Date(year, 0, 1);
  let column = 1;
  while (day.getFullYear() === year) {
    const row = day.getDay() + 2; // row 1 holds the month names
    const spot = { "grid-row": String(row), "grid-column": String(column) };
    if (day.getDate() === 1) grid.append(make("span", { style: { "grid-column": String(column + (row > 2 ? 1 : 0)) } }, MONTHS[day.getMonth()]));
    const film = seen.get(localDate(day));
    if (film) {
      const label = `${niceDate(localDate(day), { month: "long", day: "numeric" })}: ${film.title}, ${mainMood(film).name}`;
      grid.append(make("a", { href: filmLink(film), title: label, "aria-label": label, style: { ...spot, "--gel": mainMood(film).color } }));
    } else grid.append(make("i", { style: spot }));
    if (day.getDay() === 6) column += 1;
    day.setDate(day.getDate() + 1);
  }
  return make("div", { className: "cal" },
    make("h2", {}, `${year} in moods`),
    make("div", { className: "scroll" }, grid),
    make("div", { className: "key" }, ...RAINBOW.map(i => make("span", { style: { "--gel": MOODS[i].color } }, MOODS[i].name))));
}

if ($("calendar")) {
  const draw = () => {
    $("calendar").replaceChildren(diary().length ? moodCalendar(bestYear()) : "");
    showLatest();
  };
  document.addEventListener("mychange", draw);
  draw();
}

/* ---------- The card: drawn on a canvas so it can be saved as a picture ---------- */

async function yearCard(stats, year, name) {
  const [W, H, art] = [1080, 1350, 560];
  const canvas = make("canvas", { width: W, height: H });
  const c = canvas.getContext("2d");
  await Promise.all([document.fonts.load('80px "Caprasimo"'), document.fonts.load('600 34px "Instrument Sans"')]);

  // Turn the collage into an image. It needs its own copy of the patterns.
  const picture = collage(stats.taste.map(n => (n < 0.08 ? 0 : n)), 1, W / 2, art / 2);
  picture.setAttribute("width", W);
  picture.setAttribute("height", art);
  picture.prepend(svg("defs", {}, ...patterns()));
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(picture));
  await image.decode();

  c.fillStyle = "#33232a";
  c.fillRect(0, 0, W, H);
  c.drawImage(image, 0, 0, W, art);

  const text = (words, x, y, font, color = "#fbf0e2", width = W - 140) => { c.font = font; c.fillStyle = color; c.fillText(words, x, y, width); };
  const display = size => `${size}px "Caprasimo", Georgia, serif`;
  const body = size => `600 ${size}px "Instrument Sans", sans-serif`;
  text(name ? `${name}'s ${year} in film` : `My ${year} in film`, 70, art + 120, display(84));

  [[stats.viewings, stats.viewings === 1 ? "film" : "films"], [stats.hours, "hours"], [stats.average ? stats.average.toFixed(1) : "–", "average"]].forEach(([value, label], i) => {
    text(String(value), 70 + i * 320, art + 265, display(108), "#e0bb72", 300);
    text(label, 70 + i * 320, art + 312, body(34), "#e1c2a4", 300);
  });

  const mood = MOODS[stats.taste.indexOf(Math.max(...stats.taste))];
  text(`Top mood: ${mood.name}`, 70, art + 410, body(42));
  stats.favorites.forEach((film, i) => text(film.title, 70, art + 500 + i * 66, display(46), "#e1c2a4"));
  text("CineMood", 70, H - 50, body(30), "#cb9182");
  return canvas;
}

if ($("yearPage")) {
  let year = Number(location.hash.slice(1)) || bestYear();
  let turn = 0; // ignores a slow drawing if a newer one has started

  async function draw() {
    const mine = ++turn;
    const entries = diary();
    const years = [...new Set(entries.map(e => Number(e.date.slice(0, 4))))].sort((a, b) => b - a);
    if (!years.includes(year) && years.length) year = bestYear();
    const stats = yearStats(entries, FILMS, year);
    if (!stats.viewings) {
      $("yearPage").replaceChildren(make("section", { className: "band" }, make("div", { className: "wrap" }, make("h1", {}, "Your year in review"), emptyDiary())));
      return;
    }
    const name = store.get("profile", null)?.name;
    const canvas = await yearCard(stats, year, name);
    if (mine !== turn) return;
    const source = canvas.toDataURL("image/png");
    const most = Math.max(...stats.months);
    const topMoods = stats.taste.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0]);
    const picker = make("select", { id: "yearPick", onchange: e => { year = Number(e.target.value); draw(); } }, ...years.map(y => make("option", { value: y }, String(y))));
    picker.value = year;

    $("yearPage").replaceChildren(
      make("section", { className: "band" }, make("div", { className: "wrap year" },
        make("div", {},
          make("img", { className: "card", src: source, alt: `${year} in film: ${stats.viewings} films, ${stats.hours} hours. Favorites: ${stats.favorites.map(f => f.title).join(", ")}` }),
          // Pages inside Claude can't start downloads, so the button is only for the real site.
          window.claude ? null : make("p", { className: "after" }, make("a", { className: "button solid", href: source, download: `cinemood-${year}.png` }, "Save the card"))),
        make("div", {},
          make("h1", {}, `Your ${year} in film`),
          sampleNote(),
          years.length > 1 ? make("p", {}, make("label", { htmlFor: "yearPick" }, "Year"), picker) : null,
          make("p", { className: "line" }, `You spent ${stats.hours} hours watching ${stats.viewings} films. ${niceDate(`${year}-${String(stats.busiest + 1).padStart(2, "0")}-01`, { month: "long" })} was your busiest month.`),
          make("p", { className: "line" }, `Mostly you went for ${MOODS[topMoods[0][1]].word}, with ${MOODS[topMoods[1][1]].word} close behind.`),
          stats.director ? make("p", { className: "line" }, `You kept coming back to ${stats.director[0]}, with ${stats.director[1]} different films.`) : null,
          make("div", { className: "months", role: "img", "aria-label": stats.months.map((n, i) => `${MONTHS[i]} ${n}`).join(", ") },
            ...stats.months.map((n, i) => make("div", {}, n ? String(n) : "", make("i", { style: { height: (n / most) * 100 + "px" } }), MONTHS[i].slice(0, 1))))))),
      make("section", { className: "band", hue: "almond" }, make("div", { className: "wrap" }, moodCalendar(year))),
      make("section", { className: "band", hue: "moss" }, make("div", { className: "wrap" },
        make("h2", {}, "Your favorites"),
        make("div", { className: "films three" }, ...stats.favorites.map(f => filmCard(f))))));
    showLatest();
  }
  document.addEventListener("mychange", draw);
  draw();
}
