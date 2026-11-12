import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import { Plugin } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Copy,
  Check,
} from "lucide-react";
import { docText } from "../lib/model.js";
const markdownSyntax =
  /(^|\s)(\*\*[^*\n]+\*\*|\*[^*\n]+\*|_[^_\n]+_)(?=\s|[.,!?;:]|$)|^(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)|\[[^\]]+\]\([^)]+\)/m;
const richHtml = /<(strong|b|em|i|u|h[1-6]|ul|ol|li|blockquote|pre|code)\b/i;
const PasteMarkdown = Extension.create({
  name: "pasteMarkdown",
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        props: {
          handlePaste(_view, event) {
            const text = event.clipboardData?.getData("text/plain") || "";
            const html = event.clipboardData?.getData("text/html") || "";
            if (!markdownSyntax.test(text) || richHtml.test(html)) return false;
            editor.commands.insertContent(editor.markdown.parse(text));
            return true;
          },
        },
      }),
    ];
  },
});
export default function ScriptEditor({ content, onChange, copy, notify }) {
  const editor = useEditor({
    extensions: [StarterKit, Markdown, PasteMarkdown],
    content: content.script,
    editorProps: {
      attributes: { "aria-label": "Script editor", class: "script-editor" },
    },
    onUpdate: ({ editor }) =>
      onChange({ script: editor.getJSON(), scriptFinal: false }),
  });
  const headingLevel = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return "paragraph";
      for (let level = 1; level <= 6; level++)
        if (editor.isActive("heading", { level })) return String(level);
      return "paragraph";
    },
  });
  if (!editor) return null;
  const toolbar = [
    ["Bold", Bold, "bold", () => editor.chain().focus().toggleBold().run()],
    [
      "Italic",
      Italic,
      "italic",
      () => editor.chain().focus().toggleItalic().run(),
    ],
    ["Underline", Underline, "underline", () => editor.chain().focus().toggleUnderline().run()],
    [
      "Bullet list",
      List,
      "bulletList",
      () => editor.chain().focus().toggleBulletList().run(),
    ],
    [
      "Numbered list",
      ListOrdered,
      "orderedList",
      () => editor.chain().focus().toggleOrderedList().run(),
    ],
    ["Undo", Undo2, "", () => editor.chain().focus().undo().run()],
    ["Redo", Redo2, "", () => editor.chain().focus().redo().run()],
  ];
  async function copyScript() {
    try {
      if (!navigator.clipboard.write || !window.ClipboardItem) throw Error();
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([editor.getHTML()], { type: "text/html" }),
          "text/plain": new Blob([editor.getText()], { type: "text/plain" }),
        }),
      ]);
      notify("Script copied with formatting.");
    } catch {
      copy(editor.getText());
    }
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <span className={`status ${content.scriptFinal ? "green" : "purple"}`}>
          {content.scriptFinal ? "Final script" : "Draft script"}
        </span>
        <span className="text-xs text-stone-500">
          Editing a final script returns it to Draft.
        </span>
      </div>
      {content.format === "Carousel" && (
        <p className="text-xs text-stone-500 mb-3">
          Use headings for Slide 01 · Hook, Slide 02 · Main points, and Last
          slide · Closing. Arrange assets in Upload materials.
        </p>
      )}
      <div className="editor-shell">
        <div className="toolbar">
          <select
            aria-label="Text style"
            title="Text style"
            value={headingLevel || "paragraph"}
            onChange={(event) => {
              const level = Number(event.target.value);
              if (level) editor.chain().focus().setHeading({ level }).run();
              else editor.chain().focus().setParagraph().run();
            }}
          >
            <option value="paragraph">Normal text</option>
            {[1, 2, 3, 4, 5, 6].map((level) => (
              <option key={level} value={level}>Heading {level}</option>
            ))}
          </select>
          {toolbar.map(([label, Icon, active, run]) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={!!active && editor.isActive(active)}
              onClick={run}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
        <div className="editor-scroll">
          <EditorContent editor={editor} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mt-4">
        <button className="btn" onClick={copyScript}>
          <Copy size={15} />
          Copy script
        </button>
        <button
          role="switch"
          aria-checked={content.scriptFinal}
          className={`btn final-toggle ${content.scriptFinal ? "purple" : "green"}`}
          disabled={!docText(content.script).trim()}
          onClick={() => onChange({ scriptFinal: !content.scriptFinal })}
        >
          <Check size={16} />
          {content.scriptFinal ? "Mark as draft" : "Mark as final"}
        </button>
      </div>
    </>
  );
}
