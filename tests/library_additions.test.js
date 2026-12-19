import test from "node:test";
import assert from "node:assert/strict";
import { buildTagLibrary } from "../web/tag_library.js";
import { buildTagSetLibrary } from "../web/tag_sets.js";
import { mergeAdditions, saveAddition } from "../web/library_additions.js";
import { containNodeContextMenu, libraryAdditionCandidate } from "../web/prompt_editor.js";

test("custom node suppresses native context menus even on editable controls", () => {
  const listeners = {};
  containNodeContextMenu({ addEventListener: (type, listener, options) => {
    (listeners[type] ||= []).push({ listener, options });
  } });
  let stopped = 0;
  let prevented = 0;
  listeners.pointerdown[0].listener({ button: 2, stopPropagation: () => { stopped += 1; } });
  const dispatchContextMenu = (target) => {
    const event = {
      target,
      stopPropagation: () => { stopped += 1; },
      preventDefault: () => { prevented += 1; },
    };
    for (const { listener, options } of listeners.contextmenu.filter(({ options }) => options?.capture)) listener(event);
    for (const { listener, options } of listeners.contextmenu.filter(({ options }) => !options?.capture)) listener(event);
  };
  dispatchContextMenu({ closest: () => null });
  dispatchContextMenu({ closest: () => ({ tagName: "INPUT" }) });
  dispatchContextMenu({ closest: () => ({ tagName: "TEXTAREA" }) });
  dispatchContextMenu({ closest: () => ({ isContentEditable: true }) });
  assert.equal(listeners.contextmenu.some(({ options }) => options?.capture), true);
  assert.equal(prevented, 4);
  assert.equal(stopped, 5);
});

test("right-click offers only unregistered tags or ordered selected sets", () => {
  const tags = [
    { value: "(Blue_hair:1.2)", selected: true },
    { value: "cat" },
    { value: "red eyes", selected: true },
  ];
  const library = { tags: [{ prompt: "blue hair" }], sets: [] };
  assert.deepEqual(libraryAdditionCandidate(tags, 1, library), { kind: "tag", tags: ["cat"] });
  const pair = ["(Blue_hair:1.2)", "red eyes"];
  assert.deepEqual(libraryAdditionCandidate(tags, 2, library), { kind: "set", tags: pair });
  library.sets.push({ tags: ["(blue hair:1.20)", "red_eyes"] });
  assert.equal(libraryAdditionCandidate(tags, 0, library), null);
  tags[2].selected = false;
  assert.equal(libraryAdditionCandidate(tags, 0, library), null);
  tags[0].value = "(new_tag:1.3)";
  assert.deepEqual(libraryAdditionCandidate(tags, 0, library), { kind: "tag", tags: ["new_tag"] });
  tags[0].value = "";
  assert.equal(libraryAdditionCandidate(tags, 0, library), null);
});

function memoryStorage() {
  const data = new Map();
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
}

test("single tags reuse the unset path, ignore weight and stay local to one file", () => {
  const storage = memoryStorage();
  const source = { major_categories: [{ id: "existing", label_ja: "未設定", medium_categories: [] }] };
  assert.equal(saveAddition("tag", "first", ["(blue_hair:1.2)"], "", storage), true);
  assert.equal(saveAddition("tag", "first", [" BLUE hair "], "", storage), false);
  assert.equal(mergeAdditions(source, "tag", "other", storage), source);
  const merged = mergeAdditions(source, "tag", "first", storage);
  assert.equal(source.major_categories[0].medium_categories.length, 0);
  const library = buildTagLibrary(merged);
  assert.deepEqual(library.categories.map(item => item.ja), ["未設定", "未設定", "未設定"]);
  assert.deepEqual(library.tags.map(item => item.prompt), ["blue_hair"]);
  assert.equal(mergeAdditions(merged, "tag", "first", storage), merged);
  const legacy = buildTagLibrary(mergeAdditions({ categories: [] }, "tag", "first", storage));
  assert.equal(legacy.tags[0].prompt, "blue_hair");
  assert.equal(legacy.categories.at(-1).ja, "未設定");
});

test("sets preserve prompt order and weights and do not repeat on reload", () => {
  const storage = memoryStorage();
  const source = { schema_version: 1, major_categories: [] };
  const tags = ["(blue hair:1.2)", "red eyes"];
  assert.equal(saveAddition("set", "", tags, "A", storage), true);
  assert.equal(saveAddition("set", "", tags, "B", storage), false);
  assert.equal(saveAddition("set", "", ["(Blue_hair:1.20)", "red eyes"], "B", storage), false);
  assert.equal(saveAddition("set", "", [...tags].reverse(), "C", storage), true);
  assert.equal(saveAddition("set", "", ["blue hair", "red eyes"], "D", storage), true);
  const merged = mergeAdditions(source, "set", "", storage);
  const library = buildTagSetLibrary(merged);
  assert.deepEqual(library.categories.map(item => item.ja), ["未設定", "未設定", "未設定"]);
  assert.deepEqual(library.sets.map(item => item.name), ["A", "C", "D"]);
  assert.deepEqual(library.sets[0].tags, tags);
  assert.equal(mergeAdditions(merged, "set", "", storage), merged);
  assert.equal(source.major_categories.length, 0);
});

test("damaged storage does not block reading the original library or allow overwriting", () => {
  const source = { major_categories: [] };
  let writes = 0;
  const storage = { getItem: () => "broken", setItem: () => writes++ };
  assert.equal(mergeAdditions(source, "tag", "", storage), source);
  assert.throws(() => saveAddition("tag", "", ["sky"], "", storage), SyntaxError);
  assert.equal(writes, 0);
});
