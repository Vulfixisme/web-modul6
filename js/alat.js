// Fungsi bersama: membuat elemen, format angka, memuat model, dan menggambar batang peluang.

export function h(tag, atribut = {}, ...isi) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "gaya") el.style.cssText = v;
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...isi.flat().filter((x) => x != null));
  return el;
}

export const koma   = (n, desimal = 4) => n.toFixed(desimal).replace(".", ",");
export const persen = (n, desimal = 2) => koma(n * 100, desimal) + "%";
export const ribuan = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
export const urutan = (p) => [...p.keys()].sort((a, b) => p[b] - p[a]);   // indeks dari peluang terbesar

// ------------------------------------------------------------ Model
// Ukuran tensor dikirim ke GPU sebagai angka, bukan ditulis ke dalam program. Satu program GPU jadi bisa dipakai
// untuk banyak ukuran, sehingga prediksi pertama tiap model 2 sampai 4 kali lebih cepat.
tf.env().set("WEBGL_USE_SHAPES_UNIFORMS", true);

const model = {};          // nama: Promise model yang sudah atau sedang dimuat
const pelapor = {};        // nama: fungsi yang ingin tahu kemajuan unduhan
export const waktu = {};   // nama: { muat, prediksi } dalam milidetik

// Di komputer sendiri model dan foto contoh dibaca dari folder lokal. Di hosting, keduanya diambil dari GitHub:
// server Skalo memakai HTTP/3, dan lewat HTTP/3 file biner seperti model dan PNG bisa tertahan beberapa menit.
const LOKAL  = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const GITHUB = "https://raw.githubusercontent.com/Vulfixisme/web-modul6/main/";
export const ASAL_MODEL  = LOKAL ? "models/" : `${GITHUB}models/`;
export const ASAL_GAMBAR = LOKAL ? "gambar/" : `${GITHUB}gambar/`;

export function muat(nama, lapor) {
  if (lapor) (pelapor[nama] ??= new Set()).add(lapor);
  model[nama] ??= (async () => {
    await tf.ready();
    const mulai = performance.now();
    const m = await tf.loadGraphModel(`${ASAL_MODEL}${nama}/model.json`, { onProgress: (f) => pelapor[nama]?.forEach((l) => l(f)) });
    waktu[nama] = { muat: performance.now() - mulai };
    // Pemanasan: prediksi pertama menyusun program GPU (shader) dan bisa makan beberapa detik.
    // Dikerjakan di sini dengan masukan nol, supaya jedanya tertutup tanda "Memuat" dan tebakan pertama langsung cepat.
    const awal = performance.now();
    const nol = Object.fromEntries(m.inputs.map((i) => [i.name, tf.zeros(i.shape.map((d) => (d > 0 ? d : 16)), i.dtype)]));
    const hasil = m.predict(nol);
    await hasil.data();
    tf.dispose([hasil, ...Object.values(nol)]);
    waktu[nama].panas = performance.now() - awal;
    return m;
  })().catch((e) => { delete model[nama]; throw e; });
  return model[nama];
}

// buat() mengembalikan tensor masukan. Hasilnya array peluang biasa.
export async function prediksi(nama, buat) {
  const m = await muat(nama);
  const mulai = performance.now();
  const keluar = tf.tidy(() => m.predict(buat()));
  const p = Array.from(await keluar.data());
  keluar.dispose();
  waktu[nama].prediksi = performance.now() - mulai;
  return p;
}

// Muat model sambil menampilkan kemajuan unduhan di dalam wadah
export async function muatDenganTampilan(nama, wadah, tulisan) {
  if (waktu[nama]) return;
  const batang = h("progress", { max: 1, value: 0, "aria-label": tulisan });
  wadah.replaceChildren(h("p", { class: "kecil" }, tulisan), batang);
  await muat(nama, (f) => { batang.value = f; });
}

export const pesanGagal = (e) => h("p", { class: "kotak salah" }, `Model gagal dijalankan: ${e.message}. Muat ulang halaman, lalu coba lagi.`);

// ------------------------------------------------------------ Tampilan
// Batang peluang. baris: [{ nama, p, batas }], batas digambar sebagai garis tegak.
export function peluang(baris) {
  return h("div", { class: "peluang" }, baris.map((b) => h("div", {},
    h("div", { class: "atas" }, h("span", {}, b.nama), h("span", {}, persen(b.p, 1))),
    h("div", { class: "jalur" }, h("div", { class: "isi", gaya: `width:${b.p * 100}%` }),
      b.batas != null ? h("div", { class: "batas", gaya: `left:${b.batas * 100}%`, title: `Batas ${persen(b.batas, 0)}` }) : null))));
}

// Kolom mulai dari indeks kananMulai berisi angka dan ditulis rata kanan
export function tabel(kepala, baris, kananMulai = 99) {
  const kelas = (i) => (i >= kananMulai ? { class: "angka" } : {});
  return h("div", { class: "gulir" }, h("table", {},
    h("thead", {}, h("tr", {}, kepala.map((k, i) => h("th", kelas(i), k)))),
    h("tbody", {}, baris.map((b) => h("tr", {}, b.map((sel, i) => h("td", kelas(i), sel)))))));
}

let nomor = 0;
export function radio(judul, pilihan, awal, saatGanti) {
  const nama = `radio${nomor++}`;
  return h("fieldset", {}, h("legend", {}, judul), h("div", { class: "pilihan" }, Object.entries(pilihan).map(([nilai, tulisan]) =>
    h("label", {}, h("input", { type: "radio", name: nama, value: nilai, checked: nilai === awal, onchange: () => saatGanti(nilai) }), tulisan))));
}
