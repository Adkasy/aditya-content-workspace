import { createContext, useContext, useEffect, useRef, useState } from "react";
import { X, ArrowLeft, Check } from "lucide-react";
export const ModalContext = createContext({});
export default function Modal({
  title,
  subtitle,
  children,
  onClose,
  wide = false,
}) {
  const ref = useRef(null),
    pointer = useRef(false);
  const ctx = useContext(ModalContext);
  const [discard, setDiscard] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = before;
    };
  }, []);
  async function save() {
    const form = ref.current.querySelector("form");
    if (form) {
      form.requestSubmit();
      return;
    }
    setBusy(true);
    try {
      if ((await ctx.save?.()) !== false) onClose();
    } finally {
      setBusy(false);
    }
  }
  async function close() {
    const form = ref.current.querySelector("form");
    if (
      form &&
      [...new FormData(form).values()].some((v) => String(v).trim())
    ) {
      setDiscard(true);
      return;
    }
    if (!form) {
      await save();
      return;
    }
    onClose();
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onPointerDown={(e) => {
        pointer.current = e.target === ref.current;
      }}
      onClick={(e) => {
        if (e.target === ref.current && pointer.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className={`modal ${wide ? "wide" : ""} ${ctx.type === "script" ? "script-modal" : ""}`}
    >
      <header className="modal-head">
        {ctx.back && (
          <button
            className="icon-btn"
            aria-label="Back ke detail konten"
            onClick={ctx.back}
          >
            <ArrowLeft size={19} />
          </button>
        )}
        <div className="flex-1">
          <p className="eyebrow">{subtitle}</p>
          <h2 id="modal-title">{title}</h2>
        </div>
        <button
          className="icon-btn close-button"
          aria-label="Tutup modal"
          onClick={close}
        >
          <X size={20} />
        </button>
      </header>
      <div className="modal-body">{children}</div>
      <footer className="modal-footer">
        {discard ? (
          <>
            <span>Ide belum disimpan.</span>
            <button className="btn" onClick={() => setDiscard(false)}>
              Lanjut edit
            </button>
            <button className="btn" onClick={onClose}>
              Buang
            </button>
          </>
        ) : (
          <span role="status">
            {ctx.status === "saved"
              ? "✓ Tersimpan di browser"
              : ctx.status === "error"
                ? "Gagal menyimpan. Coba lagi."
                : "Menyimpan perubahan…"}
          </span>
        )}
        <button className="btn primary" disabled={busy} onClick={save}>
          <Check size={16} />
          {busy ? "Saving…" : "Save & close"}
        </button>
      </footer>
    </dialog>
  );
}
