import test from "node:test";
import assert from "node:assert/strict";
import { buildTagLibrary } from "../web/tag_library.js";
import { buildTagSetLibrary } from "../web/tag_sets.js";
import { createAddition, mergeAdditions } from "../web/library_additions.js";
import { containNodeContextMenu, libraryAdditionCandidate, PromptEditor, upsertCatalogCopy } from "../web/prompt_editor.js";

function additionEditor() {
  const calls = [];
  const editor = Object.assign(Object.create(PromptEditor.prototype), {
    settings: { libraryFile: "tag_catalog", tagSetFile: "" },
    visibleLibrary: { tags: [], sets: [] },
    api: { async fetchApi(path, options) {
      calls.push([path, JSON.parse(options.body)]);
      return { ok: true, json: async () => ({ added: true }) };
    } },
    async loadExampleData() {}, async loadTagSetData() {},
    refreshExamplesPanel() { this.refreshed = "tag"; },
    refreshTagSetsPanel() { this.refreshed = "set"; },
    setStatus(message, error) { this.message = message; this.error = error; },
  });
  return { editor, calls };
}

test("right-click appends to the active catalogue and refreshes it", async () => {
  const { editor, calls } = additionEditor();
  await editor.addToLibrary({ kind: "tag", tags: ["cloud"] });
  assert.equal(calls.length, 1);
  const [path, body] = calls[0];
  assert.equal(path, "/prompt_workbench/library/add");
  assert.equal(body.file, "tag_catalog");
  assert.deepEqual(body.tags, ["cloud"]);
  assert.equal(editor.refreshed, "tag");
});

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

function legacyStorage(kind, file, entries) {
  const key = "prompt-workbench.additions.v1:" + JSON.stringify([kind, file]);
  return { getItem: requested => requested === key ? JSON.stringify(entries) : null };
}

test("single tags reuse the unset path, ignore weight and stay local to one file", () => {
  const storage = legacyStorage("tag", "first", [createAddition("tag", ["(blue_hair:1.2)"])]);
  const source = { major_categories: [{ id: "existing", label_ja: "未設定", medium_categories: [] }] };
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
  const source = { schema_version: 1, major_categories: [] };
  const tags = ["(blue hair:1.2)", "red eyes"];
  const storage = legacyStorage("set", "", [
    createAddition("set", tags, "A"), createAddition("set", [...tags].reverse(), "C"),
    createAddition("set", ["blue hair", "red eyes"], "D"),
  ]);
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
  assert.equal(writes, 0);
});

test("right-click writes the selected set JSON and keeps its image metadata", async () => {
  const { editor, calls } = additionEditor();
  editor.settings.tagSetFile = "custom";
  let contents = JSON.stringify({ schema_version: 1, major_categories: [], images: ["sky.png"] }, null, 2).replace(/\n/g, "\r\n");
  const handle = {
    getFile: async () => new File([contents], "custom.json", { lastModified: 1 }),
    createWritable: async () => ({ write: async text => { contents = text; }, close: async () => {} }),
  };
  editor.selectedSetSource = { file: "custom", handle, snapshot: await handle.getFile() };
  const previous = globalThis.window;
  globalThis.window = { prompt: () => "Sky" };
  try {
    const tags = ["(cloud:1.2)", "sun"];
    await editor.addToLibrary({ kind: "set", tags });
    assert.equal(calls[0][1].file, "custom");
    assert.equal(editor.refreshed, "set");
    assert.ok(contents.includes("\r\n"));
    const data = JSON.parse(contents);
    assert.deepEqual(data.images, ["sky.png"]);
    const added = data.major_categories[0].medium_categories[0].small_categories[0].sets[0];
    assert.deepEqual(added, { id: calls[0][1].id, name: "Sky", tags });
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test("failed server writes leave the original and the visible library alone", async () => {
  const { editor } = additionEditor();
  let writes = 0;
  editor.settings.libraryFile = "custom";
  editor.selectedTagSource = { file: "custom", handle: { createWritable() { writes++; } } };
  editor.api.fetchApi = async () => ({ ok: false, json: async () => ({ error: "missing" }) });
  await editor.addToLibrary({ kind: "tag", tags: ["cloud"] });
  assert.equal(writes, 0);
  assert.equal(editor.error, true);
  assert.equal(editor.refreshed, undefined);
});

test("a selected tag_catalog.json never aliases the built-in catalogue or replaces another copy", async () => {
  const api = { async fetchApi(path, options) {
    const data = options ? JSON.parse(options.body) : { files: ["tag_catalog_imported"] };
    if (options) assert.equal(options.method, "POST");
    return { ok: true, status: 200, json: async () => data };
  } };
  const result = await upsertCatalogCopy(api, "tag_catalog.json", {});
  assert.equal(result.name, "tag_catalog_imported_2");
});

test("a denied or externally edited original is not overwritten", async () => {
  for (const denied of [true, false]) {
    const { editor } = additionEditor();
    let writes = 0;
    editor.settings.libraryFile = "custom";
    editor.selectedTagSource = {
      file: "custom", snapshot: { lastModified: 1, size: 10 },
      handle: {
        requestPermission: async () => denied ? "denied" : "granted",
        getFile: async () => new File(['{"major_categories":[]}'], "custom.json", { lastModified: 2 }),
        createWritable() { writes++; },
      },
    };
    await editor.addToLibrary({ kind: "tag", tags: ["sky"] });
    assert.equal(writes, 0);
    assert.equal(editor.refreshed, "tag");
    assert.match(editor.message, /コピー|copy/i);
  }
});
