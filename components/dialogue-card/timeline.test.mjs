import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BEATS,
  LOOP_A,
  LOOP_AB,
  STATIC_FRAME_MS,
  frameAt,
  loopLength,
  selectedFrames,
} from "./timeline.ts";

/* The numbers below are TIMELINE.md's tables, typed out on purpose: the code
   derives them from its constants, this file checks the derivation. */

test("scene A beat starts equal TIMELINE.md", () => {
  assert.deepEqual(
    { ...BEATS.a },
    {
      poster: 0,
      enter: 1600,
      hoverUnsure: 2160,
      pressUnsure: 2420,
      openUnsure: 2580,
      quoteIn: 2680,
      unsureSettled: 2920,
      move: 5180,
      hoverFriday: 5660,
      pressFriday: 5920,
      openFriday: 6080,
      clear: 8440,
      exit: 8520,
      tail: 8960,
    },
  );
  assert.equal(LOOP_A, 9200);
  assert.equal(loopLength("a"), 9200);
});

test("scene B beat starts equal TIMELINE.md", () => {
  assert.deepEqual(
    { ...BEATS.b },
    {
      aOut: 8960,
      bodyIn: 9140,
      dotNew: 9300,
      dotRepeat: 9390,
      valueNew: 9820,
      valueRepeat: 9910,
      read: 10070,
      enter: 11270,
      hover: 11830,
      exit: 13730,
      hoverRelease: 13800,
      bodyOut: 14170,
      aIn: 14350,
    },
  );
  assert.equal(LOOP_AB, 14590);
  assert.equal(loopLength("ab"), 14590);
});

for (const scenes of ["a", "ab"]) {
  test(`${scenes}: the loop wraps to an identical frame`, () => {
    assert.deepEqual(frameAt(loopLength(scenes), scenes), frameAt(0, scenes));
  });

  test(`${scenes}: the last frame before the wrap already reads as the poster`, () => {
    const last = frameAt(loopLength(scenes) - 1, scenes);
    const first = frameAt(0, scenes);
    assert.equal(last.scene, "a");
    assert.equal(last.side, first.side);
    assert.equal(last.people, first.people);
    assert.equal(last.cursor, null);
    assert.ok(last.bodyA.opacity > 0.999);
    assert.ok(Math.abs(last.bodyA.y) < 0.01);
  });

  /* "Exactly one full frame": never two, and exactly one whenever a side is
     open or pressed. With nothing chosen (poster, clear, tail) there is none. */
  test(`${scenes}: one full selection frame at every 10ms step`, () => {
    for (let t = 0; t < loopLength(scenes); t += 10) {
      const f = frameAt(t, scenes);
      const expected = f.side !== "none" || f.press ? 1 : 0;
      assert.equal(selectedFrames(f).length, expected, `t=${t}`);
    }
  });
}

test("the full frame is held without a gap from first press to the clear", () => {
  for (let t = BEATS.a.pressUnsure; t < BEATS.a.clear; t += 10) {
    assert.equal(selectedFrames(frameAt(t)).length, 1, `t=${t}`);
  }
  assert.deepEqual(selectedFrames(frameAt(BEATS.a.pressFriday - 1)), ["unsure"]);
  assert.deepEqual(selectedFrames(frameAt(BEATS.a.pressFriday)), ["friday"]);
});

test("the reduced-motion still is Friday open and settled", () => {
  const f = frameAt(STATIC_FRAME_MS, "a");
  assert.equal(f.side, "friday");
  assert.equal(f.people, "friday");
  assert.equal(f.hover, null);
  assert.equal(f.press, null);
  assert.equal(f.chips, 1);
  assert.equal(f.quote, 1);
  assert.equal(f.clear, 0);
});
