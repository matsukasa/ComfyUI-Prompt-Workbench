import re


_CLOSERS = dict(zip("([{<（［｛＜「『“‘", ")]}>）］｝＞」』”’"))
_SEPARATORS = ",，、；。．\r\n"
_COLOUR = re.compile(r"#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b", re.I | re.ASCII)
_URL = re.compile(r"""[a-z][a-z0-9+.-]*://[^\s,，、；。．<>()\[\]{}"']*""", re.I)
_BREAK = re.compile(r"(?<![^\s,，、；。．])BREAK(?![^\s,，、；。．])")
_LINE_COMMENT = re.compile(r"[^\r\n]*")


def _prompt_parts(text):
    """Read raw API input using the same protected spans as the editor."""
    closers = []
    quote = None
    buffer = []
    index = 0
    while index < len(text):
        char = text[index]
        if char == "\\":
            buffer.append(text[index:index + 2])
            index += 2
            continue
        apostrophe = char == "'" and index and re.match(r"[\w-]'[\w-]", text[index - 1:index + 2])
        if quote:
            if char == quote and not apostrophe:
                quote = None
        elif char in "\"'" and not apostrophe:
            quote = char
        elif char in _CLOSERS:
            closers.append(_CLOSERS[char])
        elif closers and char == closers[-1]:
            closers.pop()
        elif text.startswith("//", index) or (char == "#" and not _COLOUR.match(text, index)):
            index = _LINE_COMMENT.match(text, index).end()
            continue
        elif text.startswith("/*", index):
            end = text.find("*/", index + 2)
            if end >= 0:
                index = end + 2
                if buffer and buffer[-1].isspace():
                    while index < len(text) and text[index] in " \t":
                        index += 1
                continue
        elif (index == 0 or not text[index - 1].isalnum()) and (url := _URL.match(text, index)):
            buffer.append(url.group())
            index = url.end()
            continue
        elif not closers and (char in _SEPARATORS or _BREAK.match(text, index)):
            if part := "".join(buffer).strip():
                yield part
            buffer.clear()
            if char == "B":
                yield "BREAK"
                index += 5
            else:
                index += 1
            continue
        buffer.append(" " if char in "\r\n" else char)
        index += 1
    if part := "".join(buffer).strip():
        yield part


def normalize_output_prompt(prompt):
    lines = []
    tags = []
    for part in _prompt_parts("" if prompt is None else str(prompt)):
        if part == "BREAK":
            if tags:
                lines.append(", ".join(tags))
                tags.clear()
            lines.append("BREAK")
        else:
            tags.append(part)
    if tags:
        lines.append(", ".join(tags) + ",")
    return "\n".join(lines)


class PromptWorkbench:
    """Normalize the edited prompt before passing it to the next node."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "prompt": (
                    "STRING",
                    {"default": "", "multiline": True, "dynamicPrompts": True},
                ),
            }
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("prompt",)
    FUNCTION = "emit_prompt"
    CATEGORY = "prompt/Prompt Workbench"
    DESCRIPTION = "Output prompt text without comments, with BREAK on its own line."

    def emit_prompt(self, prompt=""):
        return (normalize_output_prompt(prompt),)


NODE_CLASS_MAPPINGS = {"PromptWorkbench": PromptWorkbench}
NODE_DISPLAY_NAME_MAPPINGS = {"PromptWorkbench": "Prompt Workbench"}
