import assert from "node:assert/strict";
import test from "node:test";
import { createTag, outputPrompt, parsePrompt, serializeEditorPrompt } from "../web/prompt_parser.js";

const tags = text => parsePrompt(text).tags.filter(tag => tag.value);
const emit = text => outputPrompt(tags(text), "en", { trailingSeparator: true, stripLineBreaks: true });

test("comments survive editing but never reach the output", () => {
  const input = "a, // note, BREAK, x\nb, # note, y\nc, /* hidden,\n z */ d";
  const edited = serializeEditorPrompt(tags(input));
  assert.ok(edited.includes("// note, BREAK, x\n"));
  assert.ok(edited.includes("/* hidden,\n z */"));
  assert.equal(emit(edited), "a, b, c, d,");
  assert.equal(emit("// a, b\n# c\n/* d */"), "");
  assert.equal(emit("a /* test */ b, a/*x*/b"), "a b, ab,");
});

test("BREAK occupies its own line in the editor and in generated text", () => {
  for (const input of ["a, BREAK, b", "a BREAK b", "a\r\nBREAK\r\nb"]) {
    const edited = serializeEditorPrompt(tags(input));
    assert.equal(edited, "a\nBREAK\nb");
    assert.equal(emit(edited), "a\nBREAK\nb,");
  }
  assert.equal(emit("BREAK BREAK a, BREAK,"), "BREAK\nBREAK\na\nBREAK");
  assert.equal(outputPrompt([createTag("BREAK", { translation: "pause", translatedTo: "en" })]), "BREAK");
});

test("literal markers and nested syntax remain intact", () => {
  const input = '#abc, #abcd, #FF00aa, #ffeeddcc, https://example.org/a#b, "a // b", (a BREAK b:1.2), <lora:x:1>, __a__, {x|y}, breakfast, break, BREAK_fast';
  assert.equal(emit(input), input + ",");
  assert.equal(emit("a, /* open"), "a, /* open,");
});
