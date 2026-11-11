import { CalendarDays } from "lucide-react";
import { formatDisplayDate } from "../lib/model.js";

export default function DateInput({ value, onChange }) {
  return (
    <span className="date-input">
      <span className={value ? "date-input-value" : "date-input-placeholder"} aria-hidden="true">
        {formatDisplayDate(value) || "Select date"}
      </span>
      <CalendarDays size={16} aria-hidden="true" />
      <input
        type="date"
        lang="en-GB"
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => {
          try { event.currentTarget.showPicker?.(); } catch { /* Native picker unavailable. */ }
        }}
      />
    </span>
  );
}
