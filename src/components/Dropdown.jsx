import { useEffect, useRef } from "react";

export default function Dropdown({
  label,
  value,
  options,
  onChange,
  className = "",
}) {
  const ref = useRef(null);
  useEffect(() => {
    const close = (event) => {
      if (!ref.current?.contains(event.target)) ref.current.open = false;
    };
    const escape = (event) => {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const selected = options.find((option) => option.value === value);
  return (
    <details className={`dropdown ${className}`} ref={ref}>
      <summary aria-label={label}>{selected?.label ?? value}</summary>
      <div className="dropdown-options" role="listbox" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === value}
            onClick={() => {
              onChange(option.value);
              ref.current.open = false;
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </details>
  );
}
