import { addDays, mondayOf, dateKey } from "../lib/model.js";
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
    new Date(d + "T12:00:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  return (
    <div className="week-picker">
      <select
        aria-label="Tahun kalender"
        value={year}
        onChange={(e) => onChange(mondayOf(`${e.target.value}-01-07`))}
      >
        {Array.from(
          { length: 21 },
          (_, n) => Number(dateKey().slice(0, 4)) - 10 + n,
        ).map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
      <select
        aria-label="Pilih minggu"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {[...new Set([value, ...weeks])].sort().map((w) => (
          <option key={w} value={w}>
            {fmt(w)} – {fmt(addDays(w, 6))}
          </option>
        ))}
      </select>
      <button className="btn" onClick={() => onChange(mondayOf())}>
        Minggu ini
      </button>
    </div>
  );
}
