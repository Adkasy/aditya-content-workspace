import { makeThumbnail } from "../lib/storage.js";
import { uuid } from "../lib/model.js";
export default function CarouselSlides({ content, onChange, notify }) {
  const slides = content.slides || [];
  function move(index, dir) {
    const next = [...slides];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    onChange({ slides: next });
  }
  return (
    <section className="slides-panel">
      <h3>Carousel · urutan slide</h3>
      <p>
        Preview opsional. File final tetap di folder yang lo tautkan. Perubahan
        urutan di sini tidak mengubah Drive.
      </p>
      <div className="slides-grid">
        {slides.map((s, n) => (
          <div className="slide-card" key={s.id}>
            <img src={s.image} alt={`Slide ${n + 1}`} />
            <strong>{String(n + 1).padStart(2, "0")}</strong>
            <input
              aria-label={`Judul slide ${n + 1}`}
              value={s.title}
              onChange={(e) =>
                onChange({
                  slides: slides.map((x) =>
                    x.id === s.id ? { ...x, title: e.target.value } : x,
                  ),
                })
              }
            />
            <div className="flex gap-2">
              <button
                className="btn"
                disabled={n === 0}
                onClick={() => move(n, -1)}
                aria-label="Geser slide ke kiri"
              >
                ←
              </button>
              <button
                className="btn"
                disabled={n === slides.length - 1}
                onClick={() => move(n, 1)}
                aria-label="Geser slide ke kanan"
              >
                →
              </button>
              <button
                className="btn"
                onClick={() =>
                  onChange({ slides: slides.filter((x) => x.id !== s.id) })
                }
              >
                Hapus
              </button>
            </div>
            <button
              className="text-link"
              onClick={() => onChange({ thumbnail: s.image })}
            >
              Jadikan cover
            </button>
          </div>
        ))}
      </div>
      <label className="btn cursor-pointer">
        Tambah preview slide
        <input
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={async (e) => {
            try {
              const added = [];
              for (const file of e.target.files) {
                added.push({
                  id: uuid(),
                  title: file.name,
                  image: await makeThumbnail(file),
                });
              }
              onChange({
                slides: [...slides, ...added],
                ...(!content.thumbnail && added[0]
                  ? { thumbnail: added[0].image }
                  : {}),
              });
            } catch (error) {
              notify(error.message);
            }
            e.target.value = "";
          }}
        />
      </label>
    </section>
  );
}
