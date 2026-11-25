import { addDays, dateKey, mondayOf, newContent, seed } from "./model.js";

const script = (title, body) => ({
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: title }],
    },
    { type: "paragraph", content: [{ type: "text", text: body }] },
  ],
});

export function createDemoWorkspace(today = dateKey()) {
  const week = mondayOf(today);
  const timestamp = (day) => new Date(`${day}T10:00:00+07:00`).toISOString();
  const ideas = [
    [
      "Kenapa ide terbaik muncul saat jalan kaki?",
      "Cerita tentang memberi pikiran ruang sebelum memaksa diri mencari ide.",
      "Talking head santai dengan contoh kecil dari rutinitas harian.",
    ],
    [
      "Belajar mulai sebelum merasa siap",
      "Eksperimen kecil lebih membantu daripada menunggu semua terasa sempurna.",
      "Buka dengan kejadian yang relatable, lalu tunjukkan satu langkah praktis.",
    ],
    [
      "Di balik satu video 60 detik",
      "Proses kreatif sering lebih panjang daripada hasil yang terlihat.",
      "Carousel yang memperlihatkan tahapan dari ide sampai tayang.",
    ],
    [
      "Ritual sederhana buat konsisten bikin konten",
      "Bangun sistem yang ringan supaya proses berkarya tetap terasa menyenangkan.",
      "Video singkat tentang tiga kebiasaan kecil dalam seminggu.",
    ],
    [
      "Cara menemukan sudut cerita yang personal",
      "Topik yang sama bisa terasa baru jika berangkat dari pengalaman sendiri.",
      "Gunakan satu topik dan bandingkan tiga sudut pandang.",
    ],
    [
      "Apa yang berubah setelah 30 hari mencoba?",
      "Refleksi jujur tentang hasil kecil yang terkumpul dari proses konsisten.",
      "Talking head reflektif dengan penutup yang memberi ruang untuk mencoba.",
    ],
    [
      "Ide cadangan untuk hari yang sibuk",
      "Kumpulkan format sederhana yang bisa dibuat tanpa persiapan panjang.",
      "Eksplorasi beberapa contoh format sebelum memilih satu.",
    ],
  ].map(([title, angle, concept], index) => ({
    id: `demo-idea-${index + 1}`,
    code: `IDEA-${String(index + 1).padStart(3, "0")}`,
    title,
    angle,
    concept,
    reference: "",
    createdAt: timestamp(addDays(week, -20 + index * 2)),
    updatedAt: timestamp(addDays(week, -6 + index)),
  }));

  const contents = [];
  const addPost = (ideaIndex, details) => {
    const idea = ideas[ideaIndex];
    const post = newContent(idea, contents);
    const releaseDate = addDays(week, details.day);
    contents.push({
      ...post,
      id: `demo-post-${contents.length + 1}`,
      title: details.title || idea.title,
      format: details.format || "Video",
      status: details.status,
      releaseDate,
      completedAt: details.completed
        ? details.published
          ? releaseDate
          : today
        : "",
      publishedAt: details.published ? releaseDate : "",
      script: details.script || post.script,
      scriptFinal: Boolean(details.scriptFinal),
      uploadTitle: details.uploadTitle || "",
      caption: details.caption || "",
      createdAt: timestamp(addDays(releaseDate, -9)),
      updatedAt: timestamp(addDays(releaseDate, -2)),
    });
  };

  addPost(0, { day: 4, status: "Planned" });
  addPost(1, {
    day: 2,
    status: "Scripting",
    script: script(
      "Hook",
      "Aku kira harus siap dulu sebelum mulai. Ternyata satu percobaan kecil justru bikin langkah berikutnya lebih jelas.",
    ),
  });
  addPost(3, { day: 3, status: "Shooting" });
  addPost(4, { day: 5, status: "Editing" });
  addPost(2, { day: 6, status: "Review", format: "Carousel" });
  addPost(5, {
    day: 7,
    status: "Ready",
    completed: true,
    scriptFinal: true,
    script: script(
      "Refleksi",
      "Tiga puluh hari ini nggak selalu mulus. Tapi ternyata muncul lebih sering membuatku belajar lebih banyak daripada menunggu hasil yang sempurna.",
    ),
    uploadTitle: "Apa yang berubah setelah 30 hari mencoba?",
    caption: "Proses kecil juga layak dirayakan. ✨",
  });
  addPost(0, {
    day: 1,
    status: "Published",
    completed: true,
    published: true,
    scriptFinal: true,
    script: script(
      "Cerita",
      "Kadang ide datang justru ketika kita berhenti menatap layar sebentar dan membiarkan pikiran berjalan.",
    ),
    uploadTitle: "Jalan kaki dan ide baru",
    caption: "Ide nggak selalu lahir di depan laptop.",
  });
  addPost(1, {
    day: -5,
    status: "Published",
    completed: true,
    published: true,
    scriptFinal: true,
    script: script(
      "Mulai",
      "Aku mulai dari versi sederhana dulu, lalu memperbaikinya satu langkah setiap kali.",
    ),
    uploadTitle: "Mulai sebelum siap",
    caption: "Mulai kecil tetap berarti mulai.",
  });

  return {
    ...seed(),
    workspaceName: "Creator Studio",
    profileName: "Demo Creator",
    avatar: 4,
    avatarBg: "#c8dfd8",
    ideas,
    contents,
  };
}
