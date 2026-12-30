/* The film catalogue.
   Each film has six mood scores from 0 (none) to 10 (loads), always in the
   same order as MOODS. The scores are hand-set opinions, not outside data:
   change them and the recommendations change with them. */

const MOODS = [
  { id: "action",    name: "Action",    word: "action",   hue: "almond", color: "#c46a45" },
  { id: "romantic",  name: "Romantic",  word: "romance",  hue: "blossom",    color: "#d98a84" },
  { id: "comedy",    name: "Comedy",    word: "comedy",   hue: "cream", color: "#dcb25e" },
  { id: "suspense",  name: "Suspense",  word: "suspense", hue: "blackberry",   color: "#7f9a9a" },
  { id: "horror",    name: "Horror",    word: "horror",   hue: "deep", color: "#8d6480" },
  { id: "heartfelt", name: "Heartfelt", word: "heart",    hue: "moss",  color: "#a3a06c" }
];

// Positions in MOODS, in the order the colours are shown.
const RAINBOW = [1, 0, 2, 5, 3, 4];

// moods: action, romantic, comedy, suspense, horror, heartfelt
const FILMS = [
  { id: "mad-max-fury-road", title: "Mad Max: Fury Road", year: 2015, minutes: 120, director: "George Miller", cast: "Tom Hardy, Charlize Theron", moods: [10, 1, 1, 6, 2, 2], line: "A desert chase that barely stops to breathe." },
  { id: "john-wick", title: "John Wick", year: 2014, minutes: 101, director: "Chad Stahelski", cast: "Keanu Reeves, Michael Nyqvist", moods: [10, 0, 1, 5, 1, 2], line: "A retired hitman goes back to work over a stolen car and a dog." },
  { id: "the-dark-knight", title: "The Dark Knight", year: 2008, minutes: 152, director: "Christopher Nolan", cast: "Christian Bale, Heath Ledger, Aaron Eckhart", moods: [9, 1, 1, 9, 2, 3], line: "Batman faces a criminal who only wants to watch Gotham come apart.", poster: "images/TheDarkKnight.jpeg" },
  { id: "gladiator", title: "Gladiator", year: 2000, minutes: 155, director: "Ridley Scott", cast: "Russell Crowe, Joaquin Phoenix, Connie Nielsen", moods: [9, 2, 0, 4, 1, 7], line: "A betrayed Roman general fights his way back to the emperor." },
  { id: "about-time", title: "About Time", year: 2013, minutes: 123, director: "Richard Curtis", cast: "Domhnall Gleeson, Rachel McAdams, Bill Nighy", moods: [0, 9, 5, 0, 0, 9], line: "A young man who can revisit his own past learns what is worth repeating." },
  { id: "pride-and-prejudice", title: "Pride & Prejudice", year: 2005, minutes: 127, director: "Joe Wright", cast: "Keira Knightley, Matthew Macfadyen", moods: [0, 10, 3, 0, 0, 6], line: "Elizabeth Bennet and Mr. Darcy misjudge each other beautifully." },
  { id: "la-la-land", title: "La La Land", year: 2016, minutes: 128, director: "Damien Chazelle", cast: "Ryan Gosling, Emma Stone", moods: [0, 9, 4, 0, 0, 7], line: "An actress and a jazz pianist fall in love while chasing separate dreams." },
  { id: "the-notebook", title: "The Notebook", year: 2004, minutes: 123, director: "Nick Cassavetes", cast: "Ryan Gosling, Rachel McAdams", moods: [0, 10, 1, 0, 0, 9], line: "A summer romance that two people spend a lifetime returning to." },
  { id: "superbad", title: "Superbad", year: 2007, minutes: 113, director: "Greg Mottola", cast: "Jonah Hill, Michael Cera, Christopher Mintz-Plasse", moods: [1, 2, 10, 0, 0, 4], line: "Two best friends, one party, and a very long night." },
  { id: "the-hangover", title: "The Hangover", year: 2009, minutes: 100, director: "Todd Phillips", cast: "Bradley Cooper, Ed Helms, Zach Galifianakis", moods: [2, 0, 10, 3, 0, 1], line: "Three groomsmen retrace a night in Las Vegas that none of them remember." },
  { id: "bridesmaids", title: "Bridesmaids", year: 2011, minutes: 125, director: "Paul Feig", cast: "Kristen Wiig, Maya Rudolph, Melissa McCarthy", moods: [0, 4, 10, 0, 0, 5], line: "A maid of honor falls apart while planning someone else's big day." },
  { id: "school-of-rock", title: "School of Rock", year: 2003, minutes: 110, director: "Richard Linklater", cast: "Jack Black, Joan Cusack", moods: [0, 0, 9, 0, 0, 6], line: "A failed guitarist fakes his way into teaching and starts a class band." },
  { id: "gone-girl", title: "Gone Girl", year: 2014, minutes: 149, director: "David Fincher", cast: "Ben Affleck, Rosamund Pike", moods: [1, 1, 1, 10, 4, 1], line: "A wife disappears and the marriage she left behind starts to talk.", poster: "images/GoneGirl.jpeg" },
  { id: "shutter-island", title: "Shutter Island", year: 2010, minutes: 138, director: "Martin Scorsese", cast: "Leonardo DiCaprio, Mark Ruffalo, Ben Kingsley", moods: [2, 0, 0, 10, 5, 3], line: "A marshal looks for a missing patient on an island that hides more." },
  { id: "prisoners", title: "Prisoners", year: 2013, minutes: 153, director: "Denis Villeneuve", cast: "Hugh Jackman, Jake Gyllenhaal", moods: [3, 0, 0, 10, 4, 4], line: "Two girls go missing and a father takes the search into his own hands." },
  { id: "se7en", title: "Se7en", alias: "seven", year: 1995, minutes: 127, director: "David Fincher", cast: "Brad Pitt, Morgan Freeman", moods: [3, 0, 0, 10, 7, 1], line: "Two detectives follow a killer working through the seven deadly sins." },
  { id: "the-conjuring", title: "The Conjuring", year: 2013, minutes: 112, director: "James Wan", cast: "Vera Farmiga, Patrick Wilson, Lili Taylor", moods: [0, 0, 0, 6, 10, 2], line: "Two investigators try to help a family whose farmhouse is not empty." },
  { id: "hereditary", title: "Hereditary", year: 2018, minutes: 127, director: "Ari Aster", cast: "Toni Collette, Alex Wolff, Milly Shapiro", moods: [0, 0, 0, 7, 10, 3], line: "After a death, a family starts to learn what it has inherited." },
  { id: "the-babadook", title: "The Babadook", year: 2014, minutes: 94, director: "Jennifer Kent", cast: "Essie Davis, Noah Wiseman", moods: [0, 0, 0, 5, 9, 5], line: "A mother and son find a pop-up book that will not stay closed." },
  { id: "get-out", title: "Get Out", year: 2017, minutes: 104, director: "Jordan Peele", cast: "Daniel Kaluuya, Allison Williams", moods: [2, 1, 3, 9, 8, 1], line: "Meeting his girlfriend's parents goes wrong in ways he could not guess." },
  { id: "paddington-2", title: "Paddington 2", year: 2017, minutes: 103, director: "Paul King", cast: "Ben Whishaw, Hugh Grant, Sally Hawkins", moods: [2, 0, 8, 1, 0, 10], line: "A small, polite bear is framed for theft and wins over a prison.", poster: "images/Paddington2.jpeg" },
  { id: "how-to-lose-a-guy", title: "How to Lose a Guy in 10 Days", year: 2003, minutes: 116, director: "Donald Petrie", cast: "Kate Hudson, Matthew McConaughey", moods: [0, 9, 8, 0, 0, 3], line: "She is trying to get dumped. He has bet that he can make her stay.", poster: "images/howtoloseaguy.jpg" },
  { id: "dead-poets-society", title: "Dead Poets Society", year: 1989, minutes: 128, director: "Peter Weir", cast: "Robin Williams, Ethan Hawke, Robert Sean Leonard", moods: [0, 2, 2, 1, 0, 10], line: "A new English teacher shows a strict boarding school how to speak up.", poster: "images/deadpoetssociety.jpg" },
  { id: "shaun-of-the-dead", title: "Shaun of the Dead", year: 2004, minutes: 99, director: "Edgar Wright", cast: "Simon Pegg, Nick Frost", moods: [4, 2, 9, 2, 7, 3], line: "A man with no plans has to save everyone from zombies, via the pub." },
  { id: "warm-bodies", title: "Warm Bodies", year: 2013, minutes: 98, director: "Jonathan Levine", cast: "Nicholas Hoult, Teresa Palmer", moods: [3, 8, 6, 1, 5, 5], line: "A zombie falls for a living girl and starts to thaw." },
  { id: "mr-and-mrs-smith", title: "Mr. & Mrs. Smith", year: 2005, minutes: 120, director: "Doug Liman", cast: "Brad Pitt, Angelina Jolie", moods: [9, 7, 5, 3, 0, 1], line: "A bored couple find out they are both assassins, hired to kill each other." },
  { id: "knives-out", title: "Knives Out", year: 2019, minutes: 130, director: "Rian Johnson", cast: "Ana de Armas, Daniel Craig, Chris Evans", moods: [1, 0, 7, 9, 0, 3], line: "A famous novelist is dead and every relative had a reason." },
  { id: "good-will-hunting", title: "Good Will Hunting", year: 1997, minutes: 126, director: "Gus Van Sant", cast: "Matt Damon, Robin Williams, Minnie Driver", moods: [0, 5, 3, 0, 0, 10], line: "A janitor with a gift for maths meets a therapist who will not be shaken off." },
  { id: "everything-everywhere", title: "Everything Everywhere All at Once", year: 2022, minutes: 139, director: "Daniel Kwan and Daniel Scheinert", cast: "Michelle Yeoh, Ke Huy Quan, Stephanie Hsu", moods: [8, 3, 7, 2, 1, 9], line: "A laundromat owner fights across universes and tries to do her taxes." },
  { id: "train-to-busan", title: "Train to Busan", year: 2016, minutes: 118, director: "Yeon Sang-ho", cast: "Gong Yoo, Ma Dong-seok, Jung Yu-mi", moods: [8, 0, 0, 7, 9, 7], line: "A father and daughter are on a fast train when the outbreak boards it." },
  { id: "parasite", title: "Parasite", year: 2019, minutes: 132, director: "Bong Joon Ho", cast: "Song Kang-ho, Choi Woo-shik, Park So-dam", moods: [2, 0, 5, 9, 4, 4], line: "A poor family talks its way, one by one, into jobs with a rich one." },
  { id: "whiplash", title: "Whiplash", year: 2014, minutes: 106, director: "Damien Chazelle", cast: "Miles Teller, J.K. Simmons", moods: [2, 1, 0, 8, 1, 6], line: "A young drummer meets a teacher who treats cruelty as a method." },
  { id: "spider-verse", title: "Spider-Man: Into the Spider-Verse", year: 2018, minutes: 117, director: "Bob Persichetti, Peter Ramsey and Rodney Rothman", cast: "Shameik Moore, Hailee Steinfeld, Jake Johnson", moods: [9, 1, 6, 2, 0, 8], line: "Miles Morales learns the job from several Spider-People at once." },
  { id: "the-princess-bride", title: "The Princess Bride", year: 1987, minutes: 98, director: "Rob Reiner", cast: "Cary Elwes, Robin Wright, Mandy Patinkin", moods: [5, 8, 9, 1, 0, 6], line: "A farm boy, a giant and a swordsman with a score to settle." },
  { id: "when-harry-met-sally", title: "When Harry Met Sally", year: 1989, minutes: 96, director: "Rob Reiner", cast: "Billy Crystal, Meg Ryan", moods: [0, 9, 8, 0, 0, 5], line: "Two friends spend years arguing about whether they can be friends." },
  { id: "before-sunrise", title: "Before Sunrise", year: 1995, minutes: 101, director: "Richard Linklater", cast: "Ethan Hawke, Julie Delpy", moods: [0, 10, 2, 0, 0, 7], line: "Two strangers get off a train and talk through one night in Vienna." },
  { id: "titanic", title: "Titanic", year: 1997, minutes: 194, director: "James Cameron", cast: "Leonardo DiCaprio, Kate Winslet", moods: [4, 10, 1, 4, 0, 8], line: "A romance across the class divide on a ship that will not arrive." },
  { id: "crazy-rich-asians", title: "Crazy Rich Asians", year: 2018, minutes: 120, director: "Jon M. Chu", cast: "Constance Wu, Henry Golding, Michelle Yeoh", moods: [0, 9, 7, 0, 0, 6], line: "Meeting the family turns out to mean meeting a dynasty." },
  { id: "10-things", title: "10 Things I Hate About You", year: 1999, minutes: 97, director: "Gil Junger", cast: "Julia Stiles, Heath Ledger", moods: [0, 8, 8, 0, 0, 4], line: "Shakespeare's Shrew goes to high school and is not impressed." },
  { id: "moonlight", title: "Moonlight", year: 2016, minutes: 111, director: "Barry Jenkins", cast: "Trevante Rhodes, Mahershala Ali, Naomie Harris", moods: [0, 6, 0, 2, 0, 10], line: "Three chapters in the life of a boy growing up in Miami." },
  { id: "lady-bird", title: "Lady Bird", year: 2017, minutes: 94, director: "Greta Gerwig", cast: "Saoirse Ronan, Laurie Metcalf", moods: [0, 3, 6, 0, 0, 9], line: "A Sacramento senior fights with her mother and plans her escape." },
  { id: "little-women", title: "Little Women", year: 2019, minutes: 135, director: "Greta Gerwig", cast: "Saoirse Ronan, Florence Pugh, Timothée Chalamet", moods: [0, 6, 3, 0, 0, 10], line: "Four sisters work out what kind of life each of them wants." },
  { id: "coco", title: "Coco", year: 2017, minutes: 105, director: "Lee Unkrich", cast: "Anthony Gonzalez, Gael García Bernal", moods: [2, 0, 5, 1, 1, 10], line: "A boy who loves music follows it into the Land of the Dead." },
  { id: "up", title: "Up", year: 2009, minutes: 96, director: "Pete Docter", cast: "Ed Asner, Jordan Nagai", moods: [4, 3, 6, 1, 0, 10], line: "A widower ties balloons to his house and takes a stowaway along." },
  { id: "inside-out", title: "Inside Out", year: 2015, minutes: 95, director: "Pete Docter", cast: "Amy Poehler, Phyllis Smith", moods: [1, 0, 7, 1, 0, 10], line: "The feelings in a girl's head lose control of the controls." },
  { id: "spirited-away", title: "Spirited Away", year: 2001, minutes: 125, director: "Hayao Miyazaki", cast: "Rumi Hiiragi, Miyu Irino", moods: [3, 2, 2, 4, 3, 9], line: "A girl takes a job in a bathhouse for spirits to save her parents." },
  { id: "grand-budapest-hotel", title: "The Grand Budapest Hotel", year: 2014, minutes: 99, director: "Wes Anderson", cast: "Ralph Fiennes, Tony Revolori", moods: [3, 2, 9, 3, 0, 6], line: "A concierge and his lobby boy are chased over a stolen painting." },
  { id: "clueless", title: "Clueless", year: 1995, minutes: 97, director: "Amy Heckerling", cast: "Alicia Silverstone, Paul Rudd", moods: [0, 6, 9, 0, 0, 5], line: "A Beverly Hills matchmaker is the last to notice her own match." },
  { id: "mean-girls", title: "Mean Girls", year: 2004, minutes: 97, director: "Mark Waters", cast: "Lindsay Lohan, Rachel McAdams, Tina Fey", moods: [0, 3, 10, 1, 0, 3], line: "A new girl goes undercover with the popular crowd and stays too long." },
  { id: "booksmart", title: "Booksmart", year: 2019, minutes: 102, director: "Olivia Wilde", cast: "Kaitlyn Dever, Beanie Feldstein", moods: [0, 3, 10, 0, 0, 6], line: "Two top students try to fit four years of fun into one night." },
  { id: "what-we-do-in-the-shadows", title: "What We Do in the Shadows", year: 2014, minutes: 86, director: "Taika Waititi and Jemaine Clement", cast: "Jemaine Clement, Taika Waititi, Jonny Brugh", moods: [1, 1, 10, 1, 5, 2], line: "Vampire flatmates in Wellington argue about the washing-up." },
  { id: "palm-springs", title: "Palm Springs", year: 2020, minutes: 90, director: "Max Barbakow", cast: "Andy Samberg, Cristin Milioti", moods: [1, 8, 9, 1, 0, 5], line: "Two wedding guests are stuck in the same day, together." },
  { id: "the-matrix", title: "The Matrix", year: 1999, minutes: 136, director: "Lana and Lilly Wachowski", cast: "Keanu Reeves, Laurence Fishburne, Carrie-Anne Moss", moods: [10, 2, 0, 7, 2, 2], line: "A hacker learns that the world is a program, and that he can bend it." },
  { id: "inception", title: "Inception", year: 2010, minutes: 148, director: "Christopher Nolan", cast: "Leonardo DiCaprio, Joseph Gordon-Levitt, Elliot Page", moods: [9, 2, 0, 9, 0, 4], line: "A thief who works inside dreams is hired to plant an idea." },
  { id: "die-hard", title: "Die Hard", year: 1988, minutes: 132, director: "John McTiernan", cast: "Bruce Willis, Alan Rickman", moods: [10, 1, 4, 7, 0, 2], line: "One barefoot cop, one tower, and a very well-dressed robbery." },
  { id: "alien", title: "Alien", year: 1979, minutes: 117, director: "Ridley Scott", cast: "Sigourney Weaver, Tom Skerritt", moods: [3, 0, 0, 9, 10, 0], line: "A cargo crew answers a signal and brings something back." },
  { id: "aliens", title: "Aliens", year: 1986, minutes: 137, director: "James Cameron", cast: "Sigourney Weaver, Michael Biehn", moods: [10, 0, 1, 8, 8, 4], line: "Ripley goes back, this time with marines." },
  { id: "jurassic-park", title: "Jurassic Park", year: 1993, minutes: 127, director: "Steven Spielberg", cast: "Sam Neill, Laura Dern, Jeff Goldblum", moods: [8, 1, 3, 8, 4, 4], line: "The dinosaurs are real. So is the power cut." },
  { id: "black-panther", title: "Black Panther", year: 2018, minutes: 134, director: "Ryan Coogler", cast: "Chadwick Boseman, Michael B. Jordan, Lupita Nyong'o", moods: [9, 2, 3, 3, 0, 6], line: "A new king of Wakanda faces a rival with a real grievance." },
  { id: "mission-impossible-fallout", title: "Mission: Impossible - Fallout", year: 2018, minutes: 147, director: "Christopher McQuarrie", cast: "Tom Cruise, Henry Cavill, Rebecca Ferguson", moods: [10, 2, 1, 8, 0, 2], line: "Missing plutonium, a helicopter chase, and a lot of running." },
  { id: "the-silence-of-the-lambs", title: "The Silence of the Lambs", year: 1991, minutes: 118, director: "Jonathan Demme", cast: "Jodie Foster, Anthony Hopkins", moods: [1, 0, 0, 10, 8, 2], line: "A trainee agent asks one killer to help her catch another." },
  { id: "zodiac", title: "Zodiac", year: 2007, minutes: 157, director: "David Fincher", cast: "Jake Gyllenhaal, Mark Ruffalo, Robert Downey Jr.", moods: [0, 0, 1, 10, 4, 1], line: "A cartoonist cannot stop looking for a killer who writes letters." },
  { id: "rear-window", title: "Rear Window", year: 1954, minutes: 112, director: "Alfred Hitchcock", cast: "James Stewart, Grace Kelly", moods: [0, 4, 2, 10, 1, 1], line: "A photographer with a broken leg sees too much from his window." },
  { id: "psycho", title: "Psycho", year: 1960, minutes: 109, director: "Alfred Hitchcock", cast: "Anthony Perkins, Janet Leigh", moods: [0, 0, 0, 10, 8, 0], line: "A woman on the run picks the wrong motel." },
  { id: "memento", title: "Memento", year: 2000, minutes: 113, director: "Christopher Nolan", cast: "Guy Pearce, Carrie-Anne Moss", moods: [2, 1, 0, 10, 1, 3], line: "A man who cannot form memories hunts a killer, told in reverse." },
  { id: "arrival", title: "Arrival", year: 2016, minutes: 116, director: "Denis Villeneuve", cast: "Amy Adams, Jeremy Renner", moods: [0, 3, 0, 7, 1, 8], line: "A linguist is asked to talk to visitors before someone shoots." },
  { id: "a-quiet-place", title: "A Quiet Place", year: 2018, minutes: 90, director: "John Krasinski", cast: "Emily Blunt, John Krasinski, Millicent Simmonds", moods: [3, 0, 0, 9, 9, 6], line: "A family stays alive by never making a sound." },
  { id: "it-follows", title: "It Follows", year: 2014, minutes: 100, director: "David Robert Mitchell", cast: "Maika Monroe, Keir Gilchrist", moods: [1, 2, 0, 8, 10, 1], line: "Something is walking towards her, and it never stops." },
  { id: "us", title: "Us", year: 2019, minutes: 116, director: "Jordan Peele", cast: "Lupita Nyong'o, Winston Duke", moods: [3, 0, 2, 8, 9, 2], line: "A family on holiday is visited by itself." },
  { id: "the-shining", title: "The Shining", year: 1980, minutes: 146, director: "Stanley Kubrick", cast: "Jack Nicholson, Shelley Duvall", moods: [0, 0, 0, 8, 10, 0], line: "A winter job at an empty hotel gives a writer too much quiet." },
  { id: "midsommar", title: "Midsommar", year: 2019, minutes: 148, director: "Ari Aster", cast: "Florence Pugh, Jack Reynor", moods: [0, 1, 1, 6, 9, 4], line: "A couple coming apart visits a festival in endless daylight." },
  { id: "scream", title: "Scream", year: 1996, minutes: 111, director: "Wes Craven", cast: "Neve Campbell, Courteney Cox, David Arquette", moods: [2, 1, 5, 8, 8, 1], line: "A killer has seen as many scary films as the victims have." }
];

const LISTS = [
  { id: "top-picks", name: "Top picks", note: "Three films to start with when you can't decide.", hue: "blossom", films: ["dead-poets-society", "about-time", "gone-girl"] },
  { id: "scared-laughing", name: "Scared, but laughing", note: "Horror for people who watch through their fingers.", hue: "blackberry", films: ["shaun-of-the-dead", "what-we-do-in-the-shadows", "warm-bodies", "scream", "get-out"] },
  { id: "bring-tissues", name: "Bring tissues", note: "You will feel better afterwards. Eventually.", hue: "moss", films: ["coco", "up", "dead-poets-society", "good-will-hunting", "about-time", "moonlight", "little-women", "the-notebook"] },
  { id: "trust-nobody", name: "Trust nobody", note: "Mysteries and mind games. Put your phone away.", hue: "deep", films: ["knives-out", "memento", "shutter-island", "rear-window", "parasite", "gone-girl", "prisoners"] },
  { id: "loud-and-fast", name: "Loud and fast", note: "For the biggest screen in the house.", hue: "almond", films: ["mad-max-fury-road", "john-wick", "the-matrix", "mission-impossible-fallout", "die-hard", "aliens"] },
  { id: "under-100", name: "Under 100 minutes", note: "A whole film and still in bed on time.", hue: "cream", films: ["what-we-do-in-the-shadows", "palm-springs", "a-quiet-place", "lady-bird", "the-babadook", "inside-out", "when-harry-met-sally", "up"] },
  { id: "women-directing", name: "Directed by women", note: "Six very different films, six sharp points of view.", hue: "blossom", films: ["lady-bird", "little-women", "clueless", "booksmart", "the-babadook", "the-matrix"] },
  { id: "animated", name: "Animated, not just for kids", note: "Drawn, painted and rendered.", hue: "moss", films: ["spirited-away", "spider-verse", "coco", "up", "inside-out"] },
  { id: "fincher", name: "A David Fincher night", note: "Rain, obsession and very bad news.", hue: "deep", films: ["se7en", "zodiac", "gone-girl"] },
  { id: "nineties", name: "Made in the nineties", note: "Ten years, eight ways to spend an evening.", hue: "cream", films: ["clueless", "the-matrix", "titanic", "before-sunrise", "10-things", "jurassic-park", "scream", "se7en"] }
];

// Lets the test file load this in Node. Browsers skip it.
if (typeof module !== "undefined") module.exports = { MOODS, RAINBOW, FILMS, LISTS };
