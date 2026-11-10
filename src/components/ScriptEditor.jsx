import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Undo2,
  Redo2,
  Copy,
  History,
  Check,
} from "lucide-react";
import { useState } from "react";
import { docText } from "../lib/model.js";
export default function ScriptEditor({ content, onChange, copy, notify }) {
  const [history, setHistory] = useState(false);
  const editor = useEditor({
    extensions: [StarterKit],
    content: content.script,
    editorProps: {
      attributes: { "aria-label": "Script editor", class: "script-editor" },
    },
    onUpdate: ({ editor }) =>
      onChange({ script: editor.getJSON(), scriptFinal: false }),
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
    [
      "Heading",
      Heading2,
      "heading",
      () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    ],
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
  function snapshot() {
    onChange({
      versions: [
        { at: new Date().toISOString(), doc: editor.getJSON() },
        ...(content.versions || []).slice(0, 3),
      ].slice(0, 3),
    });
    notify("Script version saved.");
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
          {toolbar.map(([label, Icon, active, run]) => (
            <button
              key={label}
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
        <button className="btn" onClick={() => copy(editor.getText())}>
          <Copy size={15} />
          Copy script
        </button>
        <button className="btn" onClick={() => setHistory(!history)}>
          <History size={15} />
          History ({Math.min(content.versions?.length || 0, 3)})
        </button>
        <button
          role="switch"
          aria-checked={content.scriptFinal}
          className={`btn final-toggle ${content.scriptFinal ? "green" : "purple"}`}
          disabled={!docText(content.script).trim()}
          onClick={() => onChange({ scriptFinal: !content.scriptFinal })}
        >
          <Check size={16} />
          {content.scriptFinal ? "Mark as draft" : "Mark as final"}
        </button>
        <button className="btn save-version ml-auto" onClick={snapshot}>
          Save version
        </button>
      </div>
      {history && (
        <section className="mt-5 space-y-2">
          <p className="text-sm text-stone-500">
            Last three versions. The current version is saved before restoring.
          </p>
          {!content.versions?.length && <p>No saved versions yet.</p>}
          {content.versions?.slice(0, 3).map((v, n) => (
            <div key={`${v.at}-${n}`} className="history-row">
              <span>{new Date(v.at).toLocaleString("en-GB")}</span>
              <button
                className="btn"
                onClick={() => {
                  const current = {
                    at: new Date().toISOString(),
                    doc: editor.getJSON(),
                  };
                  editor.commands.setContent(v.doc, { emitUpdate: false });
                  onChange({
                    script: v.doc,
                    scriptFinal: false,
                    versions: [current, ...content.versions].slice(0, 3),
                  });
                  notify("Version restored as draft.");
                }}
              >
                Restore
              </button>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
