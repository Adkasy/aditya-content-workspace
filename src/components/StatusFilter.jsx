import { useEffect, useRef } from "react";
export default function StatusFilter({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const outside = (e) => {
      if (ref.current && !ref.current.contains(e.target))
        ref.current.open = false;
    };
    const escape = (e) => {
      if (e.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary").focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details ref={ref} className="status-filters">
      {children}
    </details>
  );
}
