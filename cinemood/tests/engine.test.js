// Run with:  node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { MOODS, RAINBOW, FILMS, LISTS } = require("../js/films.js");
const E = require("../js/engine.js");
const film = id => FILMS.find(f => f.id === id);

test("every film has a unique id and six scores from 0 to 10", () => {
  assert.equal(new Set(FILMS.map(f => f.id)).size, FILMS.length);
  FILMS.forEach(f => {
    assert.equal(f.moods.length, MOODS.length, f.title);
    assert.ok(f.moods.every(n => n >= 0 && n <= 10), f.title);
  });
});

test("similarity is 1 for the same blend and 0 for nothing in common", () => {
  assert.ok(Math.abs(E.similarity([1, 2, 0], [2, 4, 0]) - 1) < 1e-9);
  assert.equal(E.similarity([1, 0], [0, 1]), 0);
});

test("a comedy and horror mix puts horror comedies on top", () => {
  const top = E.rank([0, 0, 90, 0, 80, 0], FILMS).slice(0, 2).map(r => r.film.id).sort();
  assert.deepEqual(top, ["shaun-of-the-dead", "what-we-do-in-the-shadows"]);
});

test("faders all at zero give no results", () => {
  assert.deepEqual(E.rank([0, 0, 0, 0, 0, 0], FILMS), []);
});

test("the time limit removes long films", () => {
  const list = E.rank([50, 0, 0, 90, 0, 0], FILMS, { maxMinutes: 120 });
  assert.ok(list.length > 0 && list.every(r => r.film.minutes <= 120));
});

test("saved films pull similar films up the ranking", () => {
  const mix = [0, 0, 100, 0, 0, 0];
  const place = opts => E.rank(mix, FILMS, opts).findIndex(r => r.film.id === "how-to-lose-a-guy");
  const taste = E.tasteOf([film("pride-and-prejudice"), film("the-notebook")]);
  assert.ok(place({ taste }) < place({}));
});

test("reasons add up and lead with the strongest mood", () => {
  const r = E.reasons([0, 0, 40, 90, 0, 0], film("knives-out"));
  assert.equal(MOODS[r[0].mood].id, "suspense");
});

test("search ignores punctuation, knows Seven, and an empty search finds nothing", () => {
  assert.equal(E.searchFilms("mr and mrs", FILMS)[0].id, "mr-and-mrs-smith");
  assert.equal(E.searchFilms("seven", FILMS)[0].id, "se7en");
  assert.deepEqual(E.searchFilms("   ", FILMS), []);
});

test("a mix survives the trip through a link, and bad links are ignored", () => {
  const mix = [80, 0, 40, 5, 0, 100];
  assert.deepEqual(E.hashToMix(E.mixToHash(mix)), mix);
  assert.equal(E.hashToMix("#mix-999-0-0-0-0-0"), null);
  assert.equal(E.hashToMix("#about"), null);
});

test("every list points at real films, and the colour order uses each mood once", () => {
  LISTS.forEach(l => l.films.forEach(id => assert.ok(film(id), `${l.name}: ${id}`)));
  assert.deepEqual([...RAINBOW].sort(), MOODS.map((_, i) => i));
});

test("lists keep the promise in their name", () => {
  const inList = id => LISTS.find(l => l.id === id).films.map(film);
  assert.ok(inList("under-100").every(f => f.minutes < 100));
  assert.ok(inList("fincher").every(f => f.director === "David Fincher"));
  assert.ok(inList("nineties").every(f => f.year >= 1990 && f.year < 2000));
});

test("diary stats count, average and group correctly", () => {
  const s = E.diaryStats({ "se7en": { watched: true, stars: 5 }, "zodiac": { watched: true, stars: 4 }, "up": { watched: true }, "coco": { liked: true } }, FILMS);
  assert.equal(s.watched, 3);
  assert.equal(s.average, 4.5);
  assert.equal(s.histogram[9], 1);
  assert.equal(s.histogram[7], 1);
  assert.deepEqual(s.directors[0], ["David Fincher", 2]);
  assert.equal(E.diaryStats({}, FILMS).average, null);
});

test("diary entries group by month, newest first", () => {
  const months = E.byMonth([{ date: "2026-11-30" }, { date: "2026-12-01" }, { date: "2026-12-29" }]);
  assert.deepEqual(months.map(m => m[0]), ["2026-12", "2026-11"]);
  assert.equal(months[0][1][0].date, "2026-12-29");
});

test("collage tiles fill the box in proportion to the weights", () => {
  const tiles = E.tile([{ key: "a", weight: 6 }, { key: "b", weight: 3 }, { key: "c", weight: 1 }], 0, 0, 300, 400);
  const area = key => { const t = tiles.find(x => x.key === key); return t.w * t.h; };
  assert.ok(Math.abs(area("a") - 72000) < 1e-6);
  assert.ok(Math.abs(area("a") + area("b") + area("c") - 120000) < 1e-6);
});

test("movie night protects the less happy person", () => {
  const comedyFan = [0, 0, 100, 0, 0, 0];
  const horrorFan = [0, 0, 0, 0, 100, 0];
  const top = E.pairRank(comedyFan, horrorFan, FILMS)[0];
  assert.ok(Math.min(top.a, top.b) > 0.4, top.film.title);
  const swapped = E.pairRank(horrorFan, comedyFan, FILMS)[0];
  assert.equal(top.film.id, swapped.film.id); // order of people must not matter
  assert.deepEqual(E.pairRank([0, 0, 0, 0, 0, 0], horrorFan, FILMS), []);
});

test("year stats count rewatches and ignore other years", () => {
  const s = E.yearStats([
    { film: "se7en", date: "2026-03-01", stars: 5 }, { film: "se7en", date: "2026-03-09", stars: 4.5 },
    { film: "zodiac", date: "2026-07-01", stars: 0 }, { film: "up", date: "2025-12-31", stars: 5 }, { film: null, date: "2026-01-01" }
  ], FILMS, 2026);
  assert.equal(s.viewings, 3);
  assert.equal(s.busiest, 2);
  assert.equal(s.average, 4.75);
  assert.deepEqual(s.favorites.map(f => f.id), ["se7en"]);
  assert.deepEqual(s.director, ["David Fincher", 2]);
  assert.equal(E.yearStats([], FILMS, 2026).busiest, null);
});
