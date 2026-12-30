/* The recommendation engine.
   Nothing in this file touches the page, so every function can be tested alone.

   A mood mix is a list of six numbers, and so is a film. Think of each list as
   an arrow. Cosine similarity asks how closely two arrows point the same way:
   1 means the same blend of moods, 0 means nothing in common. */

const TASTE_WEIGHT = 0.2; // how strongly saved films nudge the results

function length(v) {
  return Math.sqrt(v.reduce((sum, n) => sum + n * n, 0));
}

function toUnit(v) {
  const len = length(v);
  return len === 0 ? v.map(() => 0) : v.map(n => n / len);
}

function similarity(a, b) {
  const unitA = toUnit(a);
  const unitB = toUnit(b);
  return unitA.reduce((sum, n, i) => sum + n * unitB[i], 0);
}

// The average mood of a list of films, or null when the list is empty.
function tasteOf(films) {
  if (films.length === 0) return null;
  const total = [0, 0, 0, 0, 0, 0];
  films.forEach(film => toUnit(film.moods).forEach((n, i) => { total[i] += n; }));
  return toUnit(total);
}

// Best match first. Returns [{ film, score }], or [] when every fader is at zero.
function rank(mix, films, { maxMinutes = Infinity, taste = null } = {}) {
  if (length(mix) === 0) return [];
  let target = toUnit(mix);
  if (taste) target = target.map((n, i) => n + taste[i] * TASTE_WEIGHT);
  return films
    .filter(film => film.minutes <= maxMinutes)
    .map(film => ({ film, score: similarity(target, film.moods) }))
    .sort((a, b) => b.score - a.score || a.film.title.localeCompare(b.film.title));
}

// Which moods earned the match? Returns mood positions, biggest share first.
function reasons(mix, film) {
  const parts = mix.map((n, i) => n * film.moods[i]);
  const total = parts.reduce((a, b) => a + b, 0);
  if (total === 0) return [];
  return parts
    .map((n, i) => ({ mood: i, share: n / total }))
    .filter(part => part.share >= 0.12)
    .sort((a, b) => b.share - a.share);
}

function similarFilms(film, films, count = 3) {
  return rank(film.moods, films.filter(f => f.id !== film.id)).slice(0, count);
}

function searchFilms(query, films) {
  const clean = text => text.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9 ]/g, "").trim();
  const q = clean(query);
  if (!q) return [];
  return films.filter(f => clean(`${f.title} ${f.alias || ""} ${f.director} ${f.cast}`).includes(q));
}

// A mix travels in the link as #mix-80-0-40-0-0-20
function mixToHash(mix) {
  return "#mix-" + mix.map(Math.round).join("-");
}

function hashToMix(hash) {
  const match = /^#mix((?:-\d{1,3}){6})$/.exec(hash);
  if (!match) return null;
  const mix = match[1].slice(1).split("-").map(Number);
  return mix.every(n => n <= 100) ? mix : null;
}

/* ---------- Diary numbers ---------- */

// marks looks like { "get-out": { watched: true, liked: true, stars: 4.5 } }
function diaryStats(marks, films) {
  const seen = films.filter(f => marks[f.id]?.watched);
  const rated = seen.filter(f => marks[f.id].stars > 0);
  const tally = getKey => {
    const counts = new Map();
    seen.forEach(f => counts.set(getKey(f), (counts.get(getKey(f)) || 0) + 1));
    return [...counts].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  };
  const histogram = Array(10).fill(0); // half a star, one star, up to five
  rated.forEach(f => { histogram[marks[f.id].stars * 2 - 1] += 1; });
  return {
    watched: seen.length,
    hours: Math.round(seen.reduce((sum, f) => sum + f.minutes, 0) / 60),
    average: rated.length ? rated.reduce((sum, f) => sum + marks[f.id].stars, 0) / rated.length : null,
    histogram,
    directors: tally(f => f.director),
    decades: tally(f => Math.floor(f.year / 10) * 10 + "s"),
    taste: tasteOf(seen)
  };
}

// Newest first, grouped by month: [["2026-12", [entry, entry]], ...]
function byMonth(entries) {
  const months = new Map();
  [...entries].sort((a, b) => b.date.localeCompare(a.date)).forEach(entry => {
    const month = entry.date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(entry);
  });
  return [...months];
}

/* ---------- Collage layout ---------- */

// Fills a w by h box with tiles whose areas match the weights.
// Splits the weights into two near-equal halves, cuts the box, and repeats.
function tile(items, x, y, w, h) {
  if (items.length === 0) return [];
  if (items.length === 1) return [{ key: items[0].key, x, y, w, h }];
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let left = items[0].weight;
  let cut = 1;
  while (cut < items.length - 1 && left + items[cut].weight / 2 < total / 2) left += items[cut++].weight;
  const part = left / total;
  const a = items.slice(0, cut);
  const b = items.slice(cut);
  return w > h
    ? [...tile(a, x, y, w * part, h), ...tile(b, x + w * part, y, w * (1 - part), h)]
    : [...tile(a, x, y, w, h * part), ...tile(b, x, y + h * part, w, h * (1 - part))];
}

/* ---------- Movie night ---------- */

// Ranks films for two people. The less happy person counts most, so a film both
// quite like beats a film that one loves and the other can't stand.
function pairRank(mixA, mixB, films, { maxMinutes = Infinity } = {}) {
  if (length(mixA) === 0 || length(mixB) === 0) return [];
  return films
    .filter(film => film.minutes <= maxMinutes)
    .map(film => {
      const a = similarity(mixA, film.moods);
      const b = similarity(mixB, film.moods);
      return { film, a, b, score: 0.7 * Math.min(a, b) + 0.3 * (a + b) / 2 };
    })
    .sort((x, y) => y.score - x.score || x.film.title.localeCompare(y.film.title));
}

/* ---------- Year in review ---------- */

// Every viewing counts here, including rewatches.
function yearStats(entries, films, year) {
  const mine = entries
    .filter(e => e.date.startsWith(year + "-"))
    .map(e => ({ ...e, film: films.find(f => f.id === e.film) }))
    .filter(e => e.film);
  const months = Array(12).fill(0);
  mine.forEach(e => { months[Number(e.date.slice(5, 7)) - 1] += 1; });
  const rated = mine.filter(e => e.stars > 0);
  const directors = new Map();
  new Set(mine.map(e => e.film)).forEach(f => directors.set(f.director, (directors.get(f.director) || 0) + 1));
  const best = [...rated].sort((a, b) => b.stars - a.stars || Number(b.liked) - Number(a.liked) || b.date.localeCompare(a.date));
  return {
    entries: mine,
    viewings: mine.length,
    hours: Math.round(mine.reduce((sum, e) => sum + e.film.minutes, 0) / 60),
    average: rated.length ? rated.reduce((sum, e) => sum + e.stars, 0) / rated.length : null,
    months,
    busiest: mine.length ? months.indexOf(Math.max(...months)) : null,
    taste: tasteOf(mine.map(e => e.film)),
    favorites: [...new Set(best.map(e => e.film))].slice(0, 3),
    director: [...directors].filter(d => d[1] > 1).sort((a, b) => b[1] - a[1])[0] || null
  };
}

if (typeof module !== "undefined") {
  module.exports = { similarity, tasteOf, rank, reasons, similarFilms, searchFilms, mixToHash, hashToMix, diaryStats, byMonth, tile, pairRank, yearStats };
}
