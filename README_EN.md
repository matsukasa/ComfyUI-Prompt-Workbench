# ComfyUI-Prompt-Workbench

[日本語](README.md) | [English](README_EN.md)

[![Tests](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/actions/workflows/test.yml/badge.svg)](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/actions/workflows/test.yml)
[![Publish to Comfy Registry](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/actions/workflows/publish.yml/badge.svg)](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/actions/workflows/publish.yml)
[![Version](https://img.shields.io/badge/dynamic/toml?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmatsukasa%2FComfyUI-Prompt-Workbench%2Fmain%2Fpyproject.toml&query=%24.project.version&label=version)](https://registry.comfy.org/nodes/prompt-workbench)
[![ComfyUI Registry](https://img.shields.io/badge/ComfyUI-Registry-6a5acd)](https://registry.comfy.org/nodes/prompt-workbench)
[![Registry Downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.comfy.org%2Fnodes%2Fprompt-workbench&query=%24.downloads&label=Registry%20Downloads)](https://registry.comfy.org/nodes/prompt-workbench)
[![License: MIT](https://img.shields.io/github/license/matsukasa/ComfyUI-Prompt-Workbench)](LICENSE)
[![Python](https://img.shields.io/badge/python-%3E%3D3.9-blue)](pyproject.toml)
[![Stars](https://img.shields.io/github/stars/matsukasa/ComfyUI-Prompt-Workbench)](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/stargazers)
[![Bluesky Followers](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fpublic.api.bsky.app%2Fxrpc%2Fapp.bsky.actor.getProfile%3Factor%3Dmatsukasa0608.bsky.social&query=%24.followersCount&label=Bluesky%20Followers&logo=bluesky)](https://bsky.app/profile/matsukasa0608.bsky.social)
[![Last Commit](https://img.shields.io/github/last-commit/matsukasa/ComfyUI-Prompt-Workbench)](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/commits)

A ComfyUI custom node for editing prompts as individual tags. It helps you reorder, disable, weight, translate, search, and manage prompt tags while still outputting a normal ComfyUI `STRING`.

The runtime source of truth remains the standard multiline `STRING` widget. Prompt Workbench adds a tag editing interface on top of it, so saved workflows can still output the stored `STRING` when the browser UI is unavailable.

Enter a prompt in the main text area, choose `Apply to tags`, and connect `prompt` to the next node's `STRING` input. Comments and disabled tags stay out of the output.

## User Data And Backups

Settings, favourites, and edited tag data are saved in the following files. In this table, `data/` is relative to this node's installation directory, and `prompt_workbench/` is inside the ComfyUI user directory.

| File | Contents and saving method |
| --- | --- |
| `data/default_settings.json` | Default colours, display preferences, and selected data files. Saved through `Save changes` in Settings. |
| `data/tag_catalog.json` and `data/tag_sets.json` | Default tags and tag sets. When you use these files, right-click additions go directly into the corresponding JSON file. |
| `prompt_workbench/tag_catalogs/*.json` | Copies of loaded catalogues and named catalogues saved inside Prompt Workbench. |
| `prompt_workbench/tag_sets/*.json` | Copies of loaded tag sets. |
| `prompt_workbench/favorites.json` | Shared tag and tag set favourites. Saved automatically when you add or remove a favourite. |
| Sort preferences and usage counts | The browser stores separate sort preferences for tags and tag sets. Usage counts are specific to each file. |
| Saved workflow JSON files and `prompt_workbench_state.json` | Each node's prompt, settings, and editing state. Saved with the workflow or through `Export state JSON`. |

After editing, and before updating, reinstalling, or moving to another environment, back up the files you use to a location outside the installation directory. If you use local images, include those images in the backup.

## Demo

<video src="docs/assets/comfyui_prompt_workbench_intro.mp4" controls></video>

If GitHub does not display the video, open [`docs/assets/comfyui_prompt_workbench_intro.mp4`](docs/assets/comfyui_prompt_workbench_intro.mp4).

![Prompt Workbench node UI](docs/assets/prompt-workbench-main-node.png)

> [!IMPORTANT]
> This project is not an official ComfyUI version of
> [sd-webui-prompt-all-in-one](https://github.com/Physton/sd-webui-prompt-all-in-one),
> created by [Physton](https://github.com/Physton).
> We sincerely thank Physton for making such an intuitive and powerful prompt editing experience available.
> This node studies that experience and independently redesigns it for ComfyUI.

## Features

- Edit one prompt and output it as a general-purpose `STRING`.
- Reorder tags by dragging, and enable or disable tags by clicking.
- Inline tag editing, deletion, copying, duplicate detection, multi-selection, and bulk actions.
- Tag weight, LoRA, and LyCORIS strength controls with `0.05`, `0.1`, or `0.25` steps.
- Filtering by original text, translation, state, type, duplicates, and blocklist matches.
- Search and add tags from a fully local hierarchical tag catalogue.
- Search classified tag sets and add grouped tags at once.
- Tag set favourites, search, image display, and adjustable tag set list height.
- Sort tags and tag sets by their default order or by the number of times their buttons added them to the prompt. Tags can also be sorted alphabetically by their English names.
- The main prompt pane and tag-add tab pane can be collapsed.
- Translation through the local dictionary, MyMemory, LibreTranslate, DeepL, or an OpenAI-compatible API.
- Display the original text, the selected translation, or both. Choose the output language separately.
- Right-click prompt tags to save individual tags or tag sets to JSON.
- Recognition of LoRA, LyCORIS, Embedding, Wildcard, Dynamic Prompt, and `BREAK` syntax.
- TXT and state JSON Import / Export.
- ComfyUI light and dark theme integration, with configurable colours for each tag state.

Tag parsing uses a state-machine parser that tracks brackets, quotes, and escapes. Inside the node, ComfyUI's standard right-click menu is suppressed, while the tag-specific menu and native text editing menus in input fields are preserved.

## Installation

### GitHub Clone (Recommended)

GitHub clone is the recommended installation method when you want the latest version.
ComfyUI Manager releases can be older than the GitHub version because they depend on Comfy Registry review and update timing.
Immediately after a new release, Manager may also fail to resolve `prompt-workbench@latest`.

```powershell
Set-Location ComfyUI/custom_nodes
git clone https://github.com/matsukasa/ComfyUI-Prompt-Workbench.git
```

On macOS or Linux, use the same `custom_nodes` location from a shell:

```bash
cd /path/to/ComfyUI/custom_nodes
git clone https://github.com/matsukasa/ComfyUI-Prompt-Workbench.git
```

Restart ComfyUI after cloning. No additional dependencies are required.

### ComfyUI Manager

1. Start ComfyUI and open `Manager`.
2. Open `Custom Nodes Manager`.
3. Search for `ComfyUI Prompt Workbench` or `prompt-workbench`.
4. Select `Install` in the search result.
5. Restart ComfyUI after installation completes.

The Registry listing is available at [ComfyUI Prompt Workbench](https://registry.comfy.org/nodes/prompt-workbench). No additional dependencies are required.

If Manager cannot find or install the node, use the GitHub clone method above.

### Add Tag Data To A Registry Installation

Installation through Comfy Registry does not include the tag catalogue file `tag_catalog.json` or the tag set file `tag_sets.json`. Download both files from GitHub. They contain the full data, including adult tags.

- [Download tag_catalog.json](https://raw.githubusercontent.com/matsukasa/ComfyUI-Prompt-Workbench/main/data/tag_catalog.json)
- [Download tag_sets.json](https://raw.githubusercontent.com/matsukasa/ComfyUI-Prompt-Workbench/main/data/tag_sets.json)

Place the downloaded files at these locations in your installation, then restart ComfyUI:

```text
ComfyUI/custom_nodes/ComfyUI-Prompt-Workbench/data/tag_catalog.json
ComfyUI/custom_nodes/ComfyUI-Prompt-Workbench/data/tag_sets.json
```

If your browser displays the JSON text, save the linked content as a file. Both files are included when you clone the repository from GitHub.

### Standard ComfyUI

Place this folder at the following location, then restart ComfyUI:

```text
ComfyUI/custom_nodes/ComfyUI-Prompt-Workbench/
```

Translation HTTP requests use the `aiohttp` package included with ComfyUI.

### ComfyUI Portable

For the Portable build, place this folder under the Portable ComfyUI `custom_nodes` directory:

```text
ComfyUI_windows_portable/ComfyUI/custom_nodes/ComfyUI-Prompt-Workbench/
```

Then restart ComfyUI using your usual launcher, such as `run_nvidia_gpu.bat` on Windows or your normal shell command on macOS/Linux.

### Stability Matrix

Stability Matrix has a separate `custom_nodes` directory for each package. Install the node into the package you actually run.

1. Open the target ComfyUI package in Stability Matrix.
2. Open the package data folder.
3. Place this folder under `ComfyUI/custom_nodes/`.
4. Restart ComfyUI from Stability Matrix.

## Basic Usage

1. Add `Prompt Workbench` from the node search.
2. Enter tags in the main text area or the add field at the bottom.
3. Choose `Apply to tags` or press `Ctrl+Enter` (`Cmd+Enter` on Mac). In the add field, press `Enter` to add tags or `Shift+Enter` to start a new line.
4. Drag tag buttons to reorder them.
5. Click a tag button to enable or disable it.
6. Double-click a tag to edit it inline.
7. Use Ctrl / Cmd or Shift + click for multi-selection.
8. Use the right-click menu for weight, translation, copy, move, and delete actions.
9. Use `Display` to show the original text, the translation, or both. The middle button shows the selected language.
10. Choose `Translate` to replace non-English tags with English equivalents and add translations to English tags. See [Translation](#translation) for language settings.
11. Open `Add tags` to search by category, English name, or Japanese name.
12. Open the `Tag sets` tab to search classified tag sets and add grouped tags.
13. Connect the `prompt` output to any node that accepts a `STRING` input.

Disabling a tag immediately removes it from the main prompt text and `STRING` output. It remains in the tag list below, and enabling it again restores it to the prompt in the current list order. Bulk actions behave the same way. Disabling every tag leaves the prompt text empty.

Editing the prompt text and choosing `Apply to tags` preserves disabled tags, including their weights and translations. Each disabled tag is placed before the first tag that followed it in the previous list and survives the text edit. If none survives, it remains at the end of the list. Typing the same text as a disabled tag creates a separate enabled tag. Disabled tags are saved in workflows and state JSON, and can be restored with Undo / Redo.

## Comments and `BREAK`

| Syntax | Behaviour |
| --- | --- |
| `// note` or `# note` | The comment runs to the end of the line. Start the next tag on a new line. |
| `/* note */` | Use this within a tag or across several lines. The closing `*/` is required. |
| `#fff`, `#112233aa`, or `https://example.com` | URLs and hexadecimal colour codes with 3, 4, 6, or 8 digits pass through unchanged. |
| `BREAK` | Use a separate uppercase word outside brackets and quotes. The editor treats `break` and `BREAK_fast` as ordinary text. |

Enter `sky, BREAK, sea, // background` and choose `Apply to tags`. Both the text area and the tag buttons show `BREAK` on its own line. The text area retains the comment.

```text
sky
BREAK
sea, // background
```

The node output, `Copy prompt`, and `Export TXT` produce the following text.

```text
sky
BREAK
sea,
```

Ordinary line breaks between tags become commas. The output ends with a comma if the last item is an ordinary tag. No commas surround `BREAK`. The same rules apply to API requests. The effect of `BREAK` depends on the receiving node.

To keep comments and disabled tags, apply your edits and save the workflow or choose `Export state JSON`.

## Saving tags and tag sets from the context menu

- **Single tag** — Right-click an unregistered tag and choose `Add to tags`. For example, `(blue_hair:1.2)` is saved as `blue_hair`.
- **Tag set** — Select multiple tags, right-click one of them, choose `Add to tag sets`, and enter a name. The set retains the prompt order and weights.

New entries appear under `未設定` (Unassigned) in the active file. The menu hides the action for an existing tag or a set with the same tags, order, and weights.

With the default files, additions go directly into `data/tag_catalog.json` or `data/tag_sets.json`. Back up edited files outside the installation directory before updating or reinstalling.

To update your own JSON file, open it with the file picker before adding entries and grant write access when prompted. Prompt Workbench updates both the selected file and the ComfyUI copy. If you open an external `tag_catalog.json`, the copy is named `tag_catalog_imported.json` to keep it separate from the default catalogue. A number is added if that name is already in use.

A message tells you if only the copy was saved, for example after a page reload or a change to the original file in another application. Entries stored in the browser by older versions remain visible without automatic migration to JSON.

## Tag Sorting And Usage Counts

The `Add tags` list supports the following orders:

- `Default`: the order defined by the catalogue
- `Most used`: the number of times a tag button added the tag to the prompt
- `Alphabetical`: the English tag name

The `Tag sets` list supports the following orders:

- `Default`: the order defined by the tag-set file
- `Most used`: the number of times a tag-set button added the set to the prompt

`Most used` is not based on image-generation runs, external post counts, or `postCount`. It counts only additions made from a tag or tag-set button to the current prompt. Manually typing into the prompt, running a ComfyUI generation, and enabling or disabling an existing tag do not increase the count.

Usage counts and sort preferences are saved. Counts are scoped to the catalogue file or tag-set file and use the file name together with the tag name or tag-set ID. Counts from different files are therefore kept separate. The item order in the source JSON is not rewritten.

## Tag Catalogue And Tag Sets

Prompt Workbench uses two local data sources.

- Tag catalogue: a dictionary for adding individual tags.
- Tag sets: classified groups of tags for adding common prompt patterns at once.

The tag catalogue is stored in `data/tag_catalog.json`, and tag sets are stored in `data/tag_sets.json`. After a Registry installation, follow the [tag data setup instructions](#add-tag-data-to-a-registry-installation).

Browsing, searching, and adding catalogue tags never contacts an external tag service. Tag sets are also loaded from local JSON.

The GitHub tag data is treated as Factory Default. Load your own JSON files to extend the available content.

Some bundled tag sets include a selection of publicly posted prompts created by [Alice Youfukuten (@AliceLavli)](https://x.com/AliceLavli), included with kind permission. Thank you very much for allowing Prompt Workbench to include them. They are wonderfully expressive and practical references for outfits, mood, and prompt composition, and I am deeply grateful for the opportunity to include them as tag sets here.

### Using The Tag Catalogue

Open `Add tags` to use the tag catalogue. Search covers English names, aliases, and Japanese top-level, middle-level, and subcategory names. Tag buttons display the English name and Japanese translation.

To use another catalogue, load it from Prompt Workbench Settings -> Files -> `Choose and load a file`. The loaded file is saved as a named catalogue under the ComfyUI user directory at:

```text
prompt_workbench/tag_catalogs/
```

Catalogue JSON files can be loaded when they are 4 MB or smaller and use either `schema_version: 1` or the older flat `prompt-workbench/tag-catalog` version 1 format.

### Using Tag Sets

Open the `Tag sets` tab to search classified tag sets and add them to the prompt. Tag sets are presets for groups of tags that are often used together, such as outfits, hairstyles, composition, poses, and atmosphere. You can insert a whole group with one click instead of typing every detail by hand.

A tag set can include a name, Japanese name, English name, author, reference URL, image URL, image path, description, and tag contents. The UI can show the image, name, description, tags, author, and reference URL before insertion. Insertion goes through the normal tag-add flow, so duplicate handling, translated display, blocklist marking, and widget synchronisation work the same way as individual tag additions.

Tag sets expand into individual tags when added. Enable/disable, reordering, and weight changes apply to each tag separately. Files support up to 2,000 sets, 500 categories, and 100 tags per set within 4 MB. Oversized input is rejected instead of silently truncated. Duplicate IDs in older files keep the first occurrence unchanged and receive `:duplicate:2` (or the next available suffix) on subsequent occurrences. Existing favorites continue to refer to the first set.

Right-click a tag set and choose `Add to favourites` to mark it as a favourite. Favourite sets display a star; use the same menu to remove them from favourites. Favourites are saved in node settings as `favoriteTagSets`. The tag set list can be resized, and its height is saved as `tagSetListHeight`.
Search covers tag set names, English names, descriptions, tag contents, and category names.

The default tag set file is `data/tag_sets.json`. To use another tag set JSON file, load it from Prompt Workbench Settings -> Files. The loaded file is saved as a named file under the ComfyUI user directory at:

```text
prompt_workbench/tag_sets/
```

This lets you switch between purpose-specific tag set JSON files without editing the bundled defaults directly.

Tag set JSON files can be loaded when they are 4 MB or smaller and use `schema_version: 1`.

## Editing The Catalogue In Prompt Workbench

Prompt Workbench's `Tag manager` screen can edit tags and categories inside ComfyUI. Drag the `⋮⋮` handle at the left of a tag row to reorder tags within the current subcategory. To keep catalogue edits, use `Save as` or `Overwrite` at the bottom of the Tag manager.

Use `Save as` for edits to the default catalogue in `Tag manager`. The `Overwrite` button cannot replace it. The `Add to tags` context menu can still append entries to it. Named catalogues are saved in the following directory.

```text
prompt_workbench/tag_catalogs/
```

Saved JSON uses `schema_version: 1`. It stores top-level categories, middle-level categories, subcategories, and tags as `major_categories -> medium_categories -> small_categories -> tags`. The older flat `prompt-workbench/tag-catalog` version 1 format remains readable.

## Full Editing In Tag Editor

For larger catalogue or tag set maintenance, use the dedicated local web application:
[ComfyUI Prompt Workbench Tag Editor](https://github.com/matsukasa/ComfyUI-Prompt-Workbench-Tag-Editor).

![ComfyUI Prompt Workbench Tag Editor UI](docs/assets/prompt-workbench-tag-editor.png)

Tag Editor supports:

- Editing top-level, middle-level, and subcategories in the tag catalogue.
- Editing top-level, middle-level, and subcategories in tag sets.
- Dragging, reordering, and directly editing tags and tag sets.
- Multi-selection, Undo / Redo, search, and duplicate detection.
- Save preview, overwrite, and Save As.
- A dropdown for selecting which page image to fetch.
- Differential ZIP Import / Export.

Import / Export is available from the gear menu in the top-right of Tag Editor. `Export diff` packages only the difference between Factory Default and the current edited state. If Factory Default cannot be loaded, the loaded state is used as the comparison base. Export targets are `Export tag catalogue only`, `Export tag sets only`, and `Export both`.

During Import, Tag Editor previews manifest validation, patch validation, Import target selection, repeated Import detection, conflict detection, change counts, errors, and progress phases before applying changes. When conflicts exist, you can stop while keeping the current settings, apply the Import-side data for conflicting entries, or skip only the conflicting entries for this Import. Top-level, middle-level, and subcategories added by another user are imported for both the tag catalogue and tag sets. Delete operations are not included in shared diffs, and old ZIP files that contain delete operations are ignored on Import. Default-origin items deleted by the current user are recorded in `prompt_workbench_meta`, so importing a later diff ZIP does not revive those deleted Default items.

Bundled `data/tag_catalog.json` and `data/tag_sets.json` entries are treated as Factory Default. Items added in Tag Editor are treated as `Local`; items brought in from a diff ZIP are treated as `Imported`. Hover over a row to check its origin. Before applying an Import, Tag Editor writes the current JSON files as a backup ZIP. If applying the Import fails, the in-memory editing state is restored to the pre-Import state.

Tag Editor runs independently from ComfyUI, so you can edit `data/tag_catalog.json` and `data/tag_sets.json` without starting ComfyUI.

## State JSON And Favourites

`Export state JSON` saves Prompt Workbench state as `prompt_workbench_state.json`. Tag catalogue favourites are included in `settings.favorites`. Tag set favourites are included in `settings.favoriteTagSets`.

Favorites are also shared through the ComfyUI user directory. Each addition or removal is saved as an operation, so another node cannot overwrite unrelated changes. Nodes in the same page update together; other windows refresh approximately every five seconds. Workflow favorites seed the shared file only when it does not yet exist. Opening an older workflow does not resurrect removed favorites. Explicitly importing state JSON adds its favorites to the shared list.

Translation requests are split into batches of at most 100 tags and bounded request sizes, with progress updates. Results follow tag IDs across reordering; stale results for edited or deleted tags are discarded. Weight changes remain effective when outputting a translation, and directly editing a tag clears its old translation.

For the files and locations to back up, see [User Data And Backups](#user-data-and-backups).

Loading a catalogue or tag set file with `favorite: true` also adds those entries to the shared favourites. Favourite actions in the UI update shared data and the current editing state; they do not automatically overwrite the original catalogue or tag set JSON.

## Saving Settings

`Save changes` in Settings applies settings to the current node and saves defaults for new nodes in `data/default_settings.json`. Workflows with saved editor state retain their own settings. UI language is saved separately in the browser.

Open Settings -> `Button colours` to change top-level category colours and tag state colours, such as disabled or duplicate tags. The category colour picker and HEX input stay in sync, with a button preview on each row. Choose `Save changes` to apply the colours; closing without saving discards the colour changes.
`Reset to default` and `Reset all category colours` reset only these colour preferences. You can also change the colour for unclassified or unknown items. Colours are saved in user settings and are not written to the tag catalogue or tag set JSON files.

## Translation

`Translation language` and `Output language` support English, Japanese, Simplified Chinese, and Traditional Chinese. The defaults are Japanese for translations and English for output.

`Translate` replaces non-English tags with English equivalents. For English tags, it uses the translation language when output is English and the output language otherwise. If a matching translation is unavailable, the output uses the original text. Translation skips the `BREAK` keyword and tags containing `#`, `//`, or `/*`.

The default `Free translation (dictionary -> MyMemory)` mode sends only missing items to MyMemory. Select `Local dictionary only` if you do not want external requests.

All providers check the built-in dictionary and saved Japanese translations first when translating into Japanese. For English, the default free translation mode and local dictionary mode check the dictionary first.

Google Cloud Translation offers a free tier, but it is not the default because it requires a Google Cloud project and authentication configuration.

API keys are not stored in nodes, workflows, or browser settings. Configure them as environment variables for the process that starts ComfyUI.

| Provider | Environment variables |
| --- | --- |
| Local dictionary | None |
| LibreTranslate | `PROMPT_WORKBENCH_LIBRE_URL`; optionally `PROMPT_WORKBENCH_LIBRE_API_KEY` |
| DeepL | `PROMPT_WORKBENCH_DEEPL_API_KEY`; optionally `PROMPT_WORKBENCH_DEEPL_URL` |
| OpenAI-compatible | `PROMPT_WORKBENCH_OPENAI_API_KEY`, `PROMPT_WORKBENCH_OPENAI_MODEL`; optionally `PROMPT_WORKBENCH_OPENAI_BASE_URL` |

PowerShell example that configures only the current process. Do not display or commit the value.

```powershell
$env:PROMPT_WORKBENCH_DEEPL_API_KEY = "your-key"
```

Start ComfyUI from the same PowerShell session after setting the variable. The implementation includes input-size limits, a timeout of at most 30 seconds, concurrency limits, basic rate limiting, and an in-memory cache. See [Translation providers](docs/translation-providers.md) for details.

## UI Language

Choose Japanese or English under Settings -> General -> UI language. The selection is stored only in the current browser, not in the workflow, and takes effect after reloading ComfyUI.

UI locale files are stored under `web/locales/`. `en.json` is the template containing every translation key. `ja.json` can override the Japanese source text. `data/translations.json` is a prompt-tag dictionary and is not used for UI localisation.

## Input And Synchronisation

Tag buttons and add actions are immediately synchronised to the corresponding standard `STRING` widget. Direct edits in the main text area require an explicit apply action to avoid parsing text during IME composition. If text edits are pending when you toggle a tag, change its weight, or perform a bulk action, the editor applies the text first. The editor also detects and reparses `STRING` changes caused by workflow loading or external operations.

Complete tag state is stored in the versioned `node.properties.promptWorkbenchState`, separately from the executable `STRING`.

## Security

- User strings are rendered through form values or `textContent`, never passed to `innerHTML`.
- API keys are read only from server-process environment variables.
- Catalogue and tag set JSON files are validated for schema, item counts, string lengths, and the 4 MB limit. State JSON import has a 1 MB limit.
- Regular expressions have length limits and a basic rejection check for dangerous nested quantifiers.
- Translation URLs must be HTTP(S) environment-variable values configured by the server administrator.
- No `eval`, `new Function`, or arbitrary code execution mechanism is used.

## Known Limitations

- ComfyUI model-list formats vary by configuration. Editing remains available if lookup fails, but LoRA / Embedding existence warnings may be unavailable.
- A bare Embedding name cannot be reliably distinguished from a normal tag. Use `embedding:name` for explicit identification.
- Large prompts are progressively displayed in batches of 250 tags. This is not full virtual scrolling.
- DeepL, LibreTranslate, and OpenAI-compatible providers are not automatically live-tested because valid user configuration is unavailable.
- AI prompt generation is outside the scope of this node.
- Migration to the V3 node schema will be considered after stable APIs and compatibility requirements are reevaluated.

## Troubleshooting

### Node Not Found

Confirm the location of `custom_nodes/ComfyUI-Prompt-Workbench/__init__.py`, and check the ComfyUI startup log for import errors.

### UI Not Displayed

Force-reload the browser. If it still does not appear, confirm that `WEB_DIRECTORY = "./web"` is loaded. `STRING` output continues to work without the UI.

### Editor Or Node Size Is Incorrect In ComfyUI Desktop

On 5 October 2026, we fixed the editor narrowing after interaction in the ComfyUI Desktop new UI ([Issue #6](https://github.com/matsukasa/ComfyUI-Prompt-Workbench/issues/6)) and the lower tag browser extending beyond the node boundary.
The editor width follows the node width, and the outer node grows as needed when category rows wrap or list heights change.
The node does not automatically shrink when content becomes shorter, preserving any larger size set by the user.

After updating to a version containing these fixes, press `Ctrl+R` in ComfyUI Desktop to reload the interface.

### Translation Fails

Check the configured provider environment variables, URL, and usage limits, then retry from the tag translation button.

### Incorrect Model-Missing Warning

Confirm that ComfyUI can serve `/object_info` or `/embeddings`. The warning does not block execution.

### Tag Sets Not Displayed

Check the tag set file status in Settings -> Files. Corrupt JSON or unsupported schemas produce a load error. If no tag set file is selected, Prompt Workbench uses `data/tag_sets.json` in the installation. For Registry installations, follow the [tag data setup instructions](#add-tag-data-to-a-registry-installation).

## Uninstallation

Stop ComfyUI, move `custom_nodes/ComfyUI-Prompt-Workbench` to another location or delete it, then restart ComfyUI. Existing workflows retain an unregistered node, so copy the `STRING` to another node before uninstalling if necessary.

## License

This project is licensed under the MIT License. See [Third-party notices](THIRD_PARTY_NOTICES.md) for attribution and licensing of derived data.
