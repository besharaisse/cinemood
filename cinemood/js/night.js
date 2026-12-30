/* Movie night: two people set their moods, and pairRank() in engine.js finds a
   film that suits both. They can share one screen, or the first person can send
   a link that carries their mix. */

(function startNight() {
  const page = $("nightPage");
  const people = [{ name: "", mix: [0, 0, 0, 0, 0, 0] }, { name: "", mix: [0, 0, 0, 0, 0, 0] }];
  let place = 0;
  let short = false;

  // Links look like #night-0-0-80-0-0-20
  const invited = hashToMix(location.hash.replace("#night-", "#mix-"));
  if (location.hash.startsWith("#night-") && invited && invited.some(Boolean)) {
    people[0] = { name: "Your friend", mix: invited };
    ask(1);
  } else ask(0);

  const nameOf = i => people[i].name || ["Person one", "Person two"][i];

  function ask(who) {
    document.body.dataset.hue = who ? "blossom" : "moss";
    const person = people[who];
    const name = make("input", { id: "nightName", maxLength: 24, value: person.name, autocomplete: "off" });
    const faders = makeFaders("night", (i, value) => { person.mix[i] = value; faders.show(person.mix); status.textContent = ""; });
    faders.show(person.mix);
    const status = make("p", { className: "status", role: "status" });
    const ready = () => {
      person.name = name.value.trim();
      if (person.mix.some(Boolean)) return true;
      status.textContent = "Raise at least one fader first.";
      return false;
    };
    const friend = who === 1 && people[0].name === "Your friend";

    page.replaceChildren(make("section", { className: "band" }, make("div", { className: "wrap night" },
      make("div", {},
        make("h1", {}, who === 0 ? "One film, two moods" : friend ? "Your friend wants a movie night" : `Pass it over. ${nameOf(0)} is done`),
        make("p", { className: "intro" }, who === 0
          ? "Can't agree on what to watch? Each of you sets your mood in private. CineMood then finds the film that leaves neither of you miserable."
          : "Set your own mood now. Their picks stay hidden until you're both done, so be honest."),
        who === 0 ? make("div", { className: "films three" }, ...["warm-bodies", "mr-and-mrs-smith", "knives-out"].map(byId).map(f => filmCard(f))) : null),
      make("div", {},
        make("label", { htmlFor: "nightName" }, "Your name (optional)"), name,
        make("div", { className: "faders" }, ...faders.nodes),
        who === 1 ? make("label", { className: "check" }, make("input", { type: "checkbox", checked: short, onchange: e => { short = e.target.checked; } }), "2 hours or less") : null,
        status,
        make("div", { className: "row" },
          make("button", { type: "button", className: "solid", onclick: () => {
            if (!ready()) return;
            if (who === 0) ask(1); else { place = 0; reveal(); }
            scrollTo(0, 0);
          } }, who === 0 ? "Done, pass to person two" : "Find our film"),
          who === 0 ? make("button", { type: "button", onclick: async () => {
            if (!ready()) return;
            const link = location.href.split("#")[0] + mixToHash(person.mix).replace("#mix-", "#night-");
            try { await navigator.clipboard.writeText(link); toast("Invite copied. Send it to a friend"); }
            catch { location.hash = link.split("#")[1]; toast("The invite link is in your address bar"); }
          } }, "Copy an invite link instead") : null)))));
    if (who === 1) page.querySelector("h1").setAttribute("tabindex", "-1"), page.querySelector("h1").focus();
  }

  const fit = (name, score) => make("div", { className: "fit" },
    make("p", {}, make("span", {}, name), make("span", {}, percent(score))),
    make("div", {}, make("i", { style: { width: score * 100 + "%" } })));

  function verdict(a, b) {
    const low = Math.min(a, b);
    const gap = Math.abs(a - b);
    if (low >= 0.85) return "You barely needed help. This suits you both.";
    if (gap < 0.12) return "A fair deal. You each get about the same share of what you wanted.";
    const winner = nameOf(a > b ? 0 : 1);
    return low >= 0.6 ? `${winner} gets a little more of their way, but it works for both of you.` : `You're far apart tonight. ${winner} owes the other one the snacks.`;
  }

  function reveal() {
    const results = pairRank(people[0].mix, people[1].mix, FILMS, { maxMinutes: short ? 120 : Infinity });
    const { film, a, b } = results[place];
    document.body.dataset.hue = "deep";
    page.replaceChildren(
      make("section", { className: "band" }, make("div", { className: "wrap duo" },
        filmCard(film, `${film.year}, ${filmTime(film.minutes)}`),
        make("div", {},
          make("h1", { tabIndex: -1 }, film.title),
          make("p", { className: "line" }, film.line),
          fit(nameOf(0), a), fit(nameOf(1), b),
          make("p", {}, verdict(a, b)),
          make("div", { className: "row" },
            make("a", { className: "button solid", href: filmLink(film) }, "See the film"),
            make("button", { type: "button", onclick: () => { place = (place + 1) % Math.min(results.length, 12); reveal(); } }, "Not that one"),
            make("button", { type: "button", onclick: () => { people.forEach(p => { p.mix.fill(0); p.name = ""; }); location.hash = ""; ask(0); } }, "Start over"))))),
      make("section", { className: "band", hue: "almond" }, make("div", { className: "wrap" },
        make("h2", {}, "Runners-up"),
        make("div", { className: "films six" }, ...results.filter((_, i) => i !== place).slice(0, 6)
          .map(r => filmCard(r.film, `${nameOf(0)} ${Math.round(r.a * 100)}%, ${nameOf(1)} ${Math.round(r.b * 100)}%`))))));
    page.querySelector("h1").focus();
  }
})();
