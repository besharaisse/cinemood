/* The command line version of the poster tool. The weekly GitHub update uses it.
   To do it by hand, opening tools/get-posters.html in a browser is easier.

     node tools/get-posters.js

   It asks for your TMDB key, uses it while it runs, and never saves it. */

const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { FILMS } = require("../js/films.js");
const { findEverything, postersFile, useApi } = require("./tmdb.js");

const OUTPUT = process.env.POSTERS_OUT || path.join(__dirname, "../js/posters.js");
if (process.env.TMDB_API) useApi(process.env.TMDB_API); // for testing

async function main() {
  let key = process.env.TMDB_KEY;
  if (!key) {
    const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
    key = await ask.question("Paste your TMDB key, then press Enter: ");
    ask.close();
  }
  key = key.trim();
  if (!key) throw new Error("No key given.");

  const result = await findEverything(FILMS, key, (film, poster) => process.stdout.write(poster ? "." : "x"));
  fs.writeFileSync(OUTPUT, postersFile(result));
  console.log(`\nFound ${Object.keys(result.posters).length} of ${FILMS.length} posters.`);
  if (result.missing.length) console.log("These keep their patchwork: " + result.missing.join(", "));
}

main().catch(error => { console.error("\n" + error.message); process.exitCode = 1; });
