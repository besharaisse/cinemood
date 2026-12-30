const test = require("node:test");
const assert = require("node:assert/strict");
const { MOODS } = require("../js/films.js");
const F = require("../js/feelings.js");
const read = text => F.readFeeling(text, F.FEELINGS);
const at = id => MOODS.findIndex(m => m.id === id);
const lead = r => MOODS[r.mix.indexOf(Math.max(...r.mix))].id;

test("clear sentences land on the right mood", () => {
  assert.equal(lead(read("I just want to laugh")), "comedy");
  assert.equal(lead(read("scare me")), "horror");
  assert.equal(lead(read("explosions and chases")), "action");
  assert.equal(lead(read("date with my boyfriend")), "romantic");
});

test("two feelings raise two faders", () => {
  const { mix } = read("tired but I want to laugh");
  assert.ok(mix[at("comedy")] > 0 && mix[at("heartfelt")] > 0);
});

test("saying not to something lowers it", () => {
  assert.equal(read("a mystery but not scary").mix[at("horror")], 0);
  assert.equal(lead(read("a mystery but not scary")), "suspense");
});

test("unknown words give null instead of a guess", () => {
  assert.equal(read("xylophone quarterly"), null);
  assert.equal(read(""), null);
});

test("messages about self-harm are caught, and figures of speech are not", () => {
  assert.ok(F.needsSupport("I want to die"));
  assert.ok(!F.needsSupport("I want to die laughing"));
  assert.ok(!F.needsSupport("Die Hard"));
});

// Hide each phrase in turn, train on the rest, then see if it is labelled correctly.
test("accuracy on phrases it has not seen beats guessing by a wide margin", t => {
  let right = 0;
  let total = 0;
  for (const mood of Object.keys(F.PHRASES)) {
    for (const phrase of F.PHRASES[mood]) {
      const rest = { ...F.PHRASES, [mood]: F.PHRASES[mood].filter(p => p !== phrase) };
      const result = F.readFeeling(phrase, F.trainFeelings(rest));
      total += 1;
      if (result && lead(result) === mood) right += 1;
    }
  }
  t.diagnostic(`${right} of ${total} correct (${Math.round(100 * right / total)}%). Guessing would get 17%.`);
  assert.ok(right / total > 0.34);
});
