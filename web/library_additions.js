import { parseExplicitWeight, promptBody } from "./prompt_parser.js";
import { buildTagLibrary, libraryToStoredCatalog } from "./tag_library.js";

const UNSET = "未設定";

export function additionKey(kind, tags) {
  const normalize = value => value.trim().toLocaleLowerCase().replace(/[\s_]+/gu, " ");
  if (kind === "tag") return normalize(promptBody(tags[0]));
  return JSON.stringify(tags.map(value => {
    const weighted = parseExplicitWeight(value);
    return weighted ? [normalize(weighted.body), weighted.weight] : [normalize(value), 1];
  }));
}

function storageKey(kind, file) {
  return "prompt-workbench.additions.v1:" + JSON.stringify([kind, file || ""]);
}

function readEntries(storage, key) {
  const entries = JSON.parse(storage.getItem(key) ?? "[]");
  if (!Array.isArray(entries) || entries.some(item => !item?.id || !Array.isArray(item.tags)
      || !item.tags.length || item.tags.some(tag => typeof tag !== "string"))) {
    throw new Error("Invalid library additions");
  }
  return entries;
}

export function createAddition(kind, tags, name) {
  const values = kind === "tag" ? [promptBody(tags[0])] : tags.map(tag => tag.trim());
  if (!values.length || values.length > 100 || values.some(tag => !tag || [...tag].length > 10000)
      || (kind === "set" && (!name?.trim() || [...name.trim()].length > 200))) {
    throw new Error("Invalid library addition");
  }
  const id = "local-" + Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  return { id, tags: values, name: kind === "set" ? name.trim() : values[0] };
}

function categoryId(level, ids) {
  const base = "local-unset-" + level;
  let id = base;
  let suffix = 2;
  while (ids.has(id)) id = base + "-" + suffix++;
  ids.add(id);
  return id;
}

function mergeStored(source, entries) {
  const catalog = Array.isArray(source.tags) && Array.isArray(source.categories)
    ? { categories: [...source.categories], tags: [...source.tags] }
    : libraryToStoredCatalog(buildTagLibrary(source));
  const existing = new Set(catalog.tags.map(tag => additionKey("tag", [tag.prompt])));
  const pending = entries.filter(item => !existing.has(additionKey("tag", item.tags)));
  if (!pending.length) return source;
  const ids = new Set(catalog.categories.map(category => category.id));
  let parentId = "";
  for (const level of ["large", "medium", "small"]) {
    let category = catalog.categories.find(item => item.parentId === parentId && item.level === level && item.ja === UNSET);
    if (!category) {
      category = { id: categoryId(level, ids), parentId, level, ja: UNSET, en: "Unset" };
      catalog.categories.push(category);
    }
    parentId = category.id;
  }
  for (const item of pending) catalog.tags.push({ id: item.id, categoryId: parentId, prompt: item.name });
  return { ...source, ...catalog };
}

export function mergeAdditions(source, kind, file, storage) {
  let entries;
  try {
    entries = readEntries(storage ?? globalThis.localStorage, storageKey(kind, file));
  } catch {
    return source;
  }
  return mergeEntries(source, kind, entries);
}

function mergeEntries(source, kind, entries) {
  if (!entries.length) return source;
  if (kind === "tag" && !Array.isArray(source.major_categories)) return mergeStored(source, entries);

  const field = kind === "tag" ? "tags" : "sets";
  const ids = new Set();
  const existing = new Set();
  for (const major of source.major_categories || []) {
    ids.add(major.id);
    for (const medium of major.medium_categories || []) {
      ids.add(medium.id);
      for (const small of medium.small_categories || []) {
        ids.add(small.id);
        for (const item of small[field] || []) {
          existing.add(additionKey(kind, kind === "tag" ? [item.name] : item.tags));
        }
      }
    }
  }
  const pending = entries.filter(item => !existing.has(additionKey(kind, item.tags)));
  if (!pending.length) return source;
  const result = { ...source };
  if (source.stats) result.stats = { ...source.stats };
  let parent = result;
  for (const level of ["major_categories", "medium_categories", "small_categories"]) {
    const children = [...(parent[level] || [])];
    parent[level] = children;
    const index = children.findIndex(item => item.label_ja === UNSET);
    if (index < 0 && Number.isInteger(result.stats?.[level])) result.stats[level]++;
    const category = index < 0 ? { id: categoryId(level, ids), label_ja: UNSET } : { ...children[index] };
    children[index < 0 ? children.length : index] = category;
    parent = category;
  }
  parent[field] = [...(parent[field] || []), ...pending.map(item =>
    kind === "tag" ? { id: item.id, name: item.name, translation_ja: "" } : item)];
  if (Number.isInteger(result.stats?.[field])) result.stats[field] += pending.length;
  return result;
}

// The browser handle refers to the original file, not the server's imported copy.
export async function appendToSelectedFile(selection, kind, entry) {
  const { handle, snapshot } = selection;
  const file = await handle.getFile();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const source = JSON.parse(text);
  const updated = mergeEntries(source, kind, [entry]);
  if (updated === source) return;
  if (snapshot && (snapshot.lastModified !== file.lastModified || snapshot.size !== file.size)) {
    throw new Error("File changed since import");
  }
  const bom = bytes[0] === 0xef ? "\uFEFF" : "";
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const indent = text.match(/\n([ \t]+)"/u)?.[1] || "";
  const output = bom + JSON.stringify(updated, null, indent).replace(/\n/gu, newline)
    + (text.endsWith("\n") ? newline : "");
  if (new Blob([output]).size > 4 * 1024 * 1024) throw new Error("File exceeds 4 MB");
  const writable = await handle.createWritable();
  try {
    await writable.write(output);
    await writable.close();
    selection.snapshot = await handle.getFile();
  } catch (error) {
    await writable.abort?.().catch(() => {});
    throw error;
  }
}
