import importlib.util
import unittest
from pathlib import Path


spec = importlib.util.spec_from_file_location("prompt_nodes", Path(__file__).resolve().parents[1] / "nodes.py")
nodes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nodes)


class PromptSyntaxTests(unittest.TestCase):
    def test_output_discards_comments_before_flattening(self):
        emit = nodes.PromptWorkbench().emit_prompt
        self.assertEqual(emit("a, // x, BREAK\r\nb, # y\n/* x,\nBREAK */ c"), ("a, b, c,",))
        self.assertEqual(emit("// x, y\n# test\n/* ignored */"), ("",))
        self.assertEqual(emit("a, /* unfinished"), ("a, /* unfinished,",))

    def test_output_preserves_literal_prompt_syntax(self):
        prompt = (
            r'#fff, #abcd, #112233, #112233AA, https://example.org/path#part, '
            r'(red BREAK blue:1.1), <lora:foo:1>, __hair__, {x|BREAK}, '
            r'"a // b", \#note, a\,b, break, BREAKFAST'
        )
        self.assertEqual(nodes.PromptWorkbench().emit_prompt(prompt), (prompt + ",",))

    def test_output_breaks_are_standalone_and_idempotent(self):
        emit = nodes.PromptWorkbench().emit_prompt
        for source, expected in [
            ("a, BREAK, b", "a\nBREAK\nb,"),
            ("a BREAK b, c", "a\nBREAK\nb, c,"),
            ("BREAK, BREAK, b, BREAK,", "BREAK\nBREAK\nb\nBREAK"),
            ("BREAK", "BREAK"),
        ]:
            with self.subTest(source=source):
                self.assertEqual(emit(source), (expected,))
                self.assertEqual(emit(expected), (expected,))

    def test_inline_comments_preserve_surrounding_text(self):
        emit = nodes.PromptWorkbench().emit_prompt
        self.assertEqual(emit("a /* note */ b, a/*note*/b"), ("a b, ab,",))
        self.assertEqual(emit("(red//note\nblue:1.2)"), ("(red blue:1.2),",))


if __name__ == "__main__":
    unittest.main()
