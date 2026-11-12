import { useEffect, useRef, useState } from "react";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import { Plugin } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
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
  Highlighter,
  RotateCcw,
} from "lucide-react";
import { docText } from "../lib/model.js";
const textColors = [
  ["Purple", "var(--script-purple, #81539e)"],
  ["Orange", "var(--script-orange, #a65225)"],
  ["Teal", "var(--script-teal, #246f65)"],
  ["Blue", "var(--script-blue, #2c6398)"],
  ["Rose", "var(--script-rose, #9f4764)"],
];
const highlightColors = [
  ["Yellow", "var(--script-highlight-yellow, #fff0b8)"],
  ["Lavender", "var(--script-highlight-lavender, #eadbff)"],
  ["Mint", "var(--script-highlight-mint, #d7f1ea)"],
  ["Peach", "var(--script-highlight-peach, #ffe0ce)"],
  ["Sky", "var(--script-highlight-sky, #dceafe)"],
];
const markdownSyntax =
  /(^|\s)(\*\*[^*\n]+\*\*|\*[^*\n]+\*|_[^_\n]+_)(?=\s|[.,!?;:]|$)|^(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)|\[[^\]]+\]\([^)]+\)/m;
const richHtml = /<(strong|b|em|i|u|h[1-6]|ul|ol|li|blockquote|pre|code|mark)\b|<span\b[^>]*style=["'][^"']*(?:color|background)/i;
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
  const [openPalette, setOpenPalette] = useState(null);
  const toolbarRef = useRef(null);
  const editor = useEditor({
    extensions: [StarterKit, TextStyle, Color, Highlight.configure({ multicolor: true }), Markdown, PasteMarkdown],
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
  const activeColors = useEditorState({
    editor,
    selector: ({ editor }) => ({
      text: editor?.getAttributes("textStyle").color || null,
      highlight: editor?.getAttributes("highlight").color || null,
    }),
  });
  useEffect(() => {
    if (!openPalette) return;
    const onPointerDown = (event) => {
      if (!toolbarRef.current?.contains(event.target)) setOpenPalette(null);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpenPalette(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [openPalette]);
  if (!editor) return null;
  const chooseColor = (value) => {
    if (openPalette === "text") {
      if (value) editor.chain().focus().setColor(value).run();
      else editor.chain().focus().unsetColor().run();
    } else if (value) editor.chain().focus().setHighlight({ color: value }).run();
    else editor.chain().focus().unsetHighlight().run();
    setOpenPalette(null);
  };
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
        <div className="toolbar" ref={toolbarRef}>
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
          <span className="toolbar-divider" aria-hidden="true" />
          <button
            type="button"
            className="color-trigger"
            aria-label="Text color"
            title="Text color"
            aria-expanded={openPalette === "text"}
            onClick={() => setOpenPalette(openPalette === "text" ? null : "text")}
          >
            <span className="color-letter" style={{ "--swatch": activeColors?.text || "var(--script-purple)" }}>A</span>
          </button>
          <button
            type="button"
            className="color-trigger"
            aria-label="Highlight color"
            title="Highlight color"
            aria-expanded={openPalette === "highlight"}
            onClick={() => setOpenPalette(openPalette === "highlight" ? null : "highlight")}
          >
            <Highlighter size={17} />
            <span className="highlight-indicator" style={{ "--swatch": activeColors?.highlight || "var(--script-highlight-yellow)" }} />
          </button>
          {openPalette && (
            <div className="color-panel" role="group" aria-label={openPalette === "text" ? "Text colors" : "Highlight colors"}>
              <span className="color-panel-label">{openPalette === "text" ? "Text color" : "Highlight"}</span>
              <div className="color-swatches">
                <button type="button" className="color-reset" aria-label={openPalette === "text" ? "Reset text color" : "Remove highlight"} title={openPalette === "text" ? "Default text color" : "No highlight"} onClick={() => chooseColor(null)}>
                  <RotateCcw size={14} />
                </button>
                {(openPalette === "text" ? textColors : highlightColors).map(([name, value]) => (
                  <button
                    key={name}
                    type="button"
                    className="color-swatch"
                    style={{ "--swatch": value }}
                    aria-label={`${name} ${openPalette === "text" ? "text" : "highlight"}`}
                    aria-pressed={(openPalette === "text" ? activeColors?.text : activeColors?.highlight) === value}
                    title={name}
                    onClick={() => chooseColor(value)}
                  />
                ))}
              </div>
            </div>
          )}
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
