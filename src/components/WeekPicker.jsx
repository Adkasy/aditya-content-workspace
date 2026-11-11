import { addDays, mondayOf, dateKey } from "../lib/model.js";
import Dropdown from "./Dropdown.jsx";
export default function WeekPicker({ value, onChange }) {
  const year = Number(value.slice(0, 4));
  const start = mondayOf(`${year}-01-01`);
  const weeks = Array.from({ length: 54 }, (_, n) =>
    addDays(start, n * 7),
  ).filter(
    (d) =>
      d.slice(0, 4) === String(year) ||
      addDays(d, 6).slice(0, 4) === String(year),
  );
  const fmt = (d) =>
    new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  return (
    <div className="week-picker">
      <Dropdown
        label="Calendar year"
        value={String(year)}
        onChange={(selected) => onChange(mondayOf(`${selected}-01-07`))}
        options={Array.from(
          { length: 21 },
          (_, n) => Number(dateKey().slice(0, 4)) - 10 + n,
        ).map((y) => ({ value: String(y), label: String(y) }))}
      />
      <Dropdown
        label="Choose week"
        value={value}
        onChange={onChange}
        options={[...new Set([value, ...weeks])].sort().map((w) => ({
          value: w,
          label: `${fmt(w)} – ${fmt(addDays(w, 6))}`,
        }))}
      />
      <button className="btn" onClick={() => onChange(mondayOf())}>
        This week
      </button>
    </div>
  );
}
