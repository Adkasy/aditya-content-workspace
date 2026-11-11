import { addDays, mondayOf, dateKey } from "../lib/model.js";
import Dropdown from "./Dropdown.jsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
export default function WeekPicker({ value, onChange, navigation = false }) {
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
  const shortRange = (start) => {
    const end = addDays(start, 6);
    return start.slice(0, 7) === end.slice(0, 7)
      ? `${Number(start.slice(8))}–${Number(end.slice(8))} ${fmt(end).split(" ")[1]}`
      : `${fmt(start)}–${fmt(end)}`;
  };
  return (
    <div className={`week-picker ${navigation ? "has-navigation" : ""}`}>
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
          label: navigation ? shortRange(w) : `${fmt(w)} – ${fmt(addDays(w, 6))}`,
        }))}
      />
      {navigation ? (
        <div className="week-nav" role="group" aria-label="Calendar week navigation">
          <button className="week-arrow" type="button" aria-label="Previous week" onClick={() => onChange(addDays(value, -7))}>
            <ChevronLeft size={17} />
          </button>
          <button className="btn week-today" type="button" onClick={() => onChange(mondayOf())}>This week</button>
          <button className="week-arrow" type="button" aria-label="Next week" onClick={() => onChange(addDays(value, 7))}>
            <ChevronRight size={17} />
          </button>
        </div>
      ) : (
        <button className="btn" type="button" onClick={() => onChange(mondayOf())}>This week</button>
      )}
    </div>
  );
}
