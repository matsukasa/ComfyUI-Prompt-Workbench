import assert from "node:assert/strict";
import test from "node:test";
import { createTag, normalizePromptTags, outputPrompt, parsePrompt, serializeEditorPrompt } from "../web/prompt_parser.js";

const tags = text => parsePrompt(text).tags.filter(tag => tag.value);
const emit = text => outputPrompt(tags(text), "en", { trailingSeparator: true, stripLineBreaks: true });

test("formatting and duplicate removal preserve repeated syntax in order", () => {
  const syntax = ["BREAK", "AND", "// note", "# note", "/* note */", "<lora:x:1>",
    "<lyco:y:1>", "embedding:z", "__animal__", "{red|blue}"];
  const input = ["break", "and", "cat", ...syntax, ...syntax, "break", "and", "(cat:1.2)", "dog"]
    .map(value => createTag(value));
  assert.deepEqual(normalizePromptTags(input), input);
  assert.deepEqual(normalizePromptTags(input, { removeDuplicates: true }),
    [...input.slice(0, -4), input.at(-1)]);
});

test("duplicate removal keeps consecutive BREAK lines and compares normal tags across them", () => {
  const result = normalizePromptTags(tags("cat BREAK BREAK cat, dog"), { removeDuplicates: true });
  assert.equal(serializeEditorPrompt(result), "cat\nBREAK\nBREAK\ndog");
});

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
