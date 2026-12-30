# CineMood

A movie site with the feel of an old library. You raise six mood faders and CineMood ranks 72 films by how well they match. Then you can log, rate and review what you watch.

## Features

- **Mood mixing:** blend six moods and see ranked matches, with the reason for each
- **Explained results:** each match says which moods earned it
- **Taste nudge:** films you like gently steer later results
- **Film pages:** mood breakdown, reviews, similar films and more by the same director
- **Diary:** log films with a date, half-star rating, like, rewatch and review
- **Watchlist and lists:** ten ready-made lists, plus your own
- **Profile and stats:** four favorites, hours watched, rating chart, top directors
- **Posters:** real posters from TMDB, or a patchwork drawn from the film's mood scores
- **Shareable mixes:** a link carries the fader positions

Everything personal is kept in the browser with localStorage.

- **Say how you feel:** a naive Bayes classifier turns a sentence into fader levels
- **Movie night:** two people set moods and get one film that suits both, on one screen or by link
- **Year in review:** stats and a picture card you can save
- **Mood calendar:** every day of the year, colored by what you watched
- **Accounts (optional):** share reviews and follow people, with Supabase

## How the feelings reader works

`js/feelings.js` holds about 300 short example phrases, sorted by mood. It counts which words appear under which mood, then uses those counts to score a new sentence.

The test hides one phrase at a time, trains on the rest and checks the answer. Run `node --test` to see the score. REMEMBER: one person wrote all the phrases, so they share a style. Real sentences will be harder, and it only knows words it has seen.

## How matching works

1. Each film has six scores from 0 to 10 (`js/films.js`). They are set by hand.
2. Your faders make a list of six numbers too.
3. Cosine similarity compares the shape of the two lists. 100% means the same blend.

| | Comedy | Suspense | Result |
|---|---|---|---|
| Your mix | 70 | 90 | |
| Knives Out | 7 | 9 | Same shape, high match |
| Gone Girl | 1 | 10 | Suspense only, lower match |

REMEMBER: it compares the *balance* of moods, not the amount. A mix of 35 and 45 gives the same results as 70 and 90.

## Adding movie posters

Posters come from [TMDB](https://www.themoviedb.org), which is free for non-commercial projects that give credit.

1. Make a TMDB account, open your account settings, and choose "API" to get a key.
2. Open `tools/get-posters.html` in your browser, paste the key and press **Find posters**. Save `posters.js` and move it into the `js` folder. (Or run `node tools/get-posters.js`.)
3. Download a TMDB logo from their "Logos & Attribution" page and save it as `images/tmdb.svg`. The credit on the About page appears by itself.

REMEMBER: never put the key in a file. The tool uses it once and forgets it.

Keep it fresh: add your key as a GitHub Actions secret called `TMDB_KEY`, and `.github/workflows/update-films.yml` refreshes posters and where to watch every Monday.

## Turning on accounts

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the SQL editor, paste in `supabase/schema.sql` and run it.
3. Copy the project URL and the **publishable** key into `js/config.js`.
4. In the authentication settings, add your site's address to the allowed redirect URLs.
5. Set up a custom email sender (SMTP). Supabase's built-in one only emails your own project team, so visitors can't confirm their accounts without this.

REMEMBER: the publishable key is meant to be public. The secret key is not, so never copy it here. Reports go to the `reports` table in your dashboard, so check it if you invite real people. Free projects pause after about a week without use.

## Files

| File | Job |
|---|---|
| `js/films.js` | The data: moods, films and lists |
| `js/posters.js` | Poster links, written by `tools/get-posters.js` |
| `js/engine.js` | The maths: ranking, search, diary stats, collage layout. Never touches the page |
| `js/feelings.js` | The feelings classifier and its examples |
| `js/night.js` | Movie night |
| `js/year.js` | Mood calendar and year in review |
| `js/community.js` | Accounts, shared reviews and follows |
| `js/config.js` | Your Supabase address and public key |
| `supabase/schema.sql` | Database tables and security rules |
| `js/script.js` | The page: reads controls and draws results |
| `tests/engine.test.js` | Checks the maths |

## Run it

Open `index.html` in a browser. To run the tests (needs Node 18 or newer): `node --test`

## Limits

- Mood scores are one person's opinion, and the catalogue is small.
- Diaries, lists and profiles stay in the browser that made them. Only shared reviews reach the database.
