/* Accounts, shared reviews and follows, using Supabase.
   The rules about who can do what live in the database (supabase/schema.sql),
   because anything in this file could be changed by a visitor. */

const LIBRARY = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";

const loadScript = src => new Promise((done, fail) => {
  document.head.append(make("script", { src, onload: done, onerror: () => fail(new Error("The account service didn't load. Check your connection and refresh.")) }));
});

(async function startCommunity() {
  const page = $("communityPage");
  const section = (hue, ...children) => make("section", { className: "band", hue }, make("div", { className: "wrap" }, ...children));

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    page.replaceChildren(section("almond", make("h1", {}, "Community isn't open yet"),
      make("p", { className: "intro" }, "Accounts are switched off on this copy of CineMood. Your own diary, lists and reviews work without one."),
      make("a", { className: "button solid", href: "diary.html" }, "Open your diary")));
    return;
  }

  try {
    if (!window.supabase) await loadScript(LIBRARY);
  } catch (error) {
    page.replaceChildren(section("almond", make("h1", {}, "Community"), make("p", {}, error.message)));
    return;
  }

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  let user = null;
  let username = "";
  let following = new Set();
  let onlyFollowing = false;
  let signingUp = false;

  // Every request goes through here, so a failure always says something useful.
  async function ask(request) {
    const { data, error } = await request;
    if (!error) return data;
    const message = /duplicate|saving new user/i.test(error.message) ? "That username may be taken. Try another."
      : /rate limit/i.test(error.message) ? "Too many tries for now. Wait a while and try again."
      : error.message;
    throw new Error(message);
  }
  const attempt = async work => { try { await work(); } catch (error) { toast(error.message); } };

  async function refresh() {
    const { data } = await db.auth.getSession();
    user = data.session?.user || null;
    following = new Set();
    username = "";
    if (user) {
      const [me, follows] = await Promise.all([
        ask(db.from("profiles").select("username").eq("id", user.id).maybeSingle()),
        ask(db.from("follows").select("followed"))
      ]);
      username = me?.username || "";
      following = new Set(follows.map(f => f.followed));
    }
    let query = db.from("reviews").select("id, author, film_id, stars, body, created_at, profiles(username)").order("created_at", { ascending: false }).limit(50);
    if (onlyFollowing) query = query.in("author", [...following]);
    draw(await ask(query));
  }

  function accountBox() {
    if (user) {
      const remove = make("button", { type: "button", onclick: () => attempt(async () => {
        if (!remove.dataset.sure) { remove.dataset.sure = "yes"; remove.textContent = "Yes, delete my account and shared reviews"; return; }
        await ask(db.rpc("delete_account"));
        await db.auth.signOut({ scope: "local" });
        toast("Account deleted");
        await refresh();
      }) }, "Delete account");
      return make("div", {}, make("h2", {}, `Signed in as ${username}`),
        make("div", { className: "row" }, make("button", { type: "button", onclick: () => attempt(async () => { await db.auth.signOut(); onlyFollowing = false; await refresh(); }) }, "Sign out"), remove));
    }

    const status = make("p", { className: "status", role: "status" });
    const name = make("input", { id: "accountName", pattern: "[A-Za-z0-9_]{3,20}", title: "3 to 20 letters, numbers or underscores", autocomplete: "username", required: true });
    const email = make("input", { type: "email", id: "accountEmail", autocomplete: "email", required: true });
    const password = make("input", { type: "password", id: "accountPassword", minLength: 8, autocomplete: signingUp ? "new-password" : "current-password", required: true });
    return make("form", { onsubmit: async e => {
      e.preventDefault();
      status.textContent = "One moment";
      try {
        const login = { email: email.value.trim(), password: password.value };
        if (signingUp) {
          const result = await ask(db.auth.signUp({ ...login, options: { data: { username: name.value.trim().toLowerCase() }, emailRedirectTo: location.href.split("#")[0] } }));
          if (!result.session) { status.textContent = "Check your email for a link to confirm your account."; return; }
        } else await ask(db.auth.signInWithPassword(login));
        await refresh();
      } catch (error) { status.textContent = error.message; }
    } },
      make("h2", {}, signingUp ? "Create an account" : "Sign in"),
      ...(signingUp ? [make("label", { htmlFor: "accountName" }, "Username (public)"), name] : []),
      make("label", { htmlFor: "accountEmail" }, "Email"), email,
      make("label", { htmlFor: "accountPassword" }, "Password (at least 8 characters)"), password,
      status,
      make("div", { className: "row" },
        make("button", { type: "submit", className: "solid" }, signingUp ? "Create account" : "Sign in"),
        make("button", { type: "button", onclick: () => { signingUp = !signingUp; attempt(refresh); } }, signingUp ? "I have an account" : "I'm new here")));
  }

  function shareBox(shared) {
    const mine = myReviews().filter(r => byId(r.film) && !shared.some(s => s.author === user.id && s.film_id === r.film && s.body === r.text));
    return make("div", {}, make("h2", {}, "Share a review"),
      mine.length ? make("p", {}, "These are only on this device. Sharing one makes it public.") : make("p", {}, "Write a review in your diary and you can share it here."),
      make("ul", { className: "tally" }, ...mine.slice(0, 8).map(r => make("li", {}, make("span", {}, byId(r.film).title),
        make("button", { type: "button", onclick: () => attempt(async () => {
          await ask(db.from("reviews").insert({ film_id: r.film, stars: r.stars || null, body: r.text }));
          toast("Review shared");
          await refresh();
        }) }, "Share")))));
  }

  function post(review) {
    const film = byId(review.film_id);
    const mine = user && review.author === user.id;
    const follows = following.has(review.author);
    return make("article", { className: "review" }, film ? filmPoster(film) : make("span"),
      make("div", {},
        make("h3", {}, film ? make("a", { href: filmLink(film) }, film.title) : review.film_id),
        make("p", {}, stars(Number(review.stars))),
        make("p", {}, review.body),
        make("p", {}, make("small", {}, `${review.profiles?.username || "Someone"}, ${new Date(review.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`)),
        user ? make("div", { className: "row" }, ...(mine
          ? [make("button", { type: "button", onclick: () => attempt(async () => { await ask(db.from("reviews").delete().eq("id", review.id)); await refresh(); }) }, "Delete")]
          : [make("button", { type: "button", "aria-pressed": follows, onclick: () => attempt(async () => {
              await ask(follows ? db.from("follows").delete().eq("followed", review.author) : db.from("follows").insert({ followed: review.author }));
              await refresh();
            }) }, follows ? "Following" : "Follow"),
            make("button", { type: "button", onclick: () => attempt(async () => { await ask(db.from("reports").insert({ review: review.id })); toast("Reported. Thank you"); }) }, "Report")])) : null));
  }

  function draw(reviews) {
    const tab = (label, value) => make("button", { type: "button", "aria-pressed": onlyFollowing === value, onclick: () => { onlyFollowing = value; attempt(refresh); } }, label);
    page.replaceChildren(
      section("almond", make("h1", {}, "Community"),
        user ? make("div", { className: "row" }, tab("Everyone", false), tab("People I follow", true)) : null, make("br"),
        reviews.length ? make("div", { className: "reviews" }, ...reviews.map(post))
          : make("p", {}, onlyFollowing ? "Nothing here yet. Follow someone from the Everyone tab." : "No reviews yet. Share the first one.")),
      section("blackberry", make("div", { className: "halves" }, accountBox(), user ? shareBox(reviews) : make("div", {}, make("h2", {}, "Why join?"), make("p", {}, "Share your reviews and follow people whose taste you trust. Your diary stays private unless you share something from it.")))));
  }

  try { await refresh(); }
  catch (error) { page.replaceChildren(section("almond", make("h1", {}, "Community"), make("p", {}, "Reviews couldn't load: " + error.message))); }
})();
