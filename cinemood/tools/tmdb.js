/* Asks TMDB for posters and where to watch. Used by both get-posters.html and
   get-posters.js, so they always give the same answer. */

let API = "https://api.themoviedb.org/3";
const IMAGES = "https://image.tmdb.org/t/p/w500";
const REGION = "US";

const plain = text => text.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

async function askTmdb(route, key, options = {}) {
  const url = new URL(API + route);
  Object.entries(options).forEach(([name, value]) => url.searchParams.set(name, value));
  const headers = { accept: "application/json" };
  if (key.length > 40) headers.authorization = "Bearer " + key; // the long "read access token"
  else url.searchParams.set("api_key", key);                    // the short API key

  const reply = await fetch(url, { headers });
  if (reply.status === 401) throw new Error("TMDB didn't accept that key. Copy it again and retry.");
  if (!reply.ok) throw new Error(`TMDB answered with error ${reply.status}. Try again in a minute.`);
  return reply.json();
}

async function findFilm(film, key) {
  const { results } = await askTmdb("/search/movie", key, { query: film.title });

  // Release years can differ by one between countries. A wrong poster is worse
  // than none, so anything further out is skipped.
  const near = results.filter(r => r.poster_path && Math.abs(Number((r.release_date || "").slice(0, 4)) - film.year) <= 1);
  const match = near.find(r => plain(r.title) === plain(film.title)) || near[0];
  return match || null;
}

// TMDB gets this list from JustWatch.
async function findOffers(id, key) {
  const here = (await askTmdb(`/movie/${id}/watch/providers`, key)).results?.[REGION] || {};
  const names = list => [...new Set((list || []).map(p => p.provider_name).filter(Boolean))].slice(0, 5);
  return { stream: names(here.flatrate), rent: names(here.rent), buy: names(here.buy) };
}

// Looks up every film. onFilm is called after each one so the caller can show progress.
async function findEverything(films, key, onFilm = () => {}) {
  const posters = {};
  const offers = {};
  const missing = [];
  for (const film of films) {
    const match = await findFilm(film, key);
    if (match) {
      posters[film.id] = IMAGES + match.poster_path;
      const where = await findOffers(match.id, key);
      if (where.stream.length || where.rent.length || where.buy.length) offers[film.id] = where;
    } else missing.push(film.title);
    onFilm(film, posters[film.id] || null);
  }
  return { posters, offers, missing };
}

// The text of js/posters.js.
function postersFile({ posters, offers }) {
  return `/* Poster links from TMDB, and where to watch from JustWatch. Made by the poster tool: run it again instead of editing this. */
const POSTERS = ${JSON.stringify(posters, null, 2)};
const WATCH = ${JSON.stringify(offers, null, 2)};
const WATCH_DATE = "${new Date().toISOString().slice(0, 10)}";
`;
}

if (typeof module !== "undefined") module.exports = { findEverything, postersFile, useApi: url => { API = url; } };
