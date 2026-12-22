import { h, koma, muat, peluang, persen, pesanGagal, prediksi, tabel } from "./alat.js";

export const MODEL = { LightGBM: "LightGBM", XGBoost: "XGBoost", DAE_MLP: "DAE + MLP" };
const PENDIDIKAN = ["Preschool", "1st-4th", "5th-6th", "7th-8th", "9th", "10th", "11th", "12th", "HS-grad", "Some-college",
                    "Assoc-voc", "Assoc-acdm", "Bachelors", "Masters", "Prof-school", "Doctorate"];
const NAMA  = { workclass: "Jenis pekerjaan", "marital-status": "Status pernikahan", occupation: "Bidang kerja",
                relationship: "Hubungan keluarga", race: "Ras", gender: "Gender", "native-country": "Negara asal" };
const AWAL  = { workclass: "Private", "marital-status": "Married-civ-spouse", occupation: "Exec-managerial", relationship: "Husband",
                race: "White", gender: "Male", "native-country": "United-States" };
const ANGKA = { age: ["Umur", 17, 90, 40], "hours-per-week": ["Jam kerja per minggu", 1, 99, 40],
                "capital-gain": ["Capital gain (dolar)", 0, 99999, 0], "capital-loss": ["Capital loss (dolar)", 0, 4356, 0] };
const KOSONG = "Tidak diketahui";

// Preprocessing yang sama dengan scikit-learn: 5 angka distandarkan, 7 kategori jadi one-hot. Hasilnya 91 fitur.
export function fitur(baris, aturan) {
  const x = Object.entries(aturan.angka).map(([k, a]) => ((a.log ? Math.log1p(baris[k]) : baris[k]) - a.rata) / a.skala);
  for (const [k, daftar] of Object.entries(aturan.kategori)) x.push(...daftar.map((c) => +(c === (baris[k] ?? "Unknown"))));
  return x;
}

export const skor = async (nama, x) => (await prediksi(nama, () => tf.tensor2d(x, [1, 91])))[0];

export function buka(wadah, info) {
  const aturan = info.preprocessing, isian = {};
  let sesi = 0;
  const hasil = h("div", { class: "tumpuk", "aria-live": "polite" }, h("p", { class: "kecil" }, "Memuat model..."));

  async function hitung() {
    const ini = ++sesi, baris = {};
    for (const [k, el] of Object.entries(isian)) {
      if (k in ANGKA) baris[k] = Math.min(Math.max(Number(el.value) || 0, ANGKA[k][1]), ANGKA[k][2]);
      else baris[k] = el.value === KOSONG ? null : el.value;
    }
    baris["educational-num"] = PENDIDIKAN.indexOf(baris.pendidikan) + 1;
    try {
      const x = fitur(baris, aturan), p = {};
      for (const n of Object.keys(MODEL)) p[n] = await skor(n, x);
      if (ini !== sesi) return;
      const atas = Object.keys(MODEL).filter((n) => p[n] >= aturan.batas[n]).length;
      hasil.replaceChildren(
        h("div", {}, h("span", { class: "label" }, "Prediksi penghasilan"),
          h("div", { class: "hasil" }, atas >= 2 ? "Di atas $50.000" : "Sampai $50.000"),
          h("p", { class: "kecil" }, atas % 3 === 0 ? "Ketiga model sepakat." : `${atas} dari 3 model menebak di atas $50.000.`)),
        peluang(Object.entries(MODEL).map(([n, nama]) =>
          ({ nama: `${nama}: ${p[n] >= aturan.batas[n] ? "di atas" : "sampai"} $50.000`, p: p[n], batas: aturan.batas[n] }))),
        h("p", { class: "kecil" }, `Garis tegak adalah batas tiap model: 50% untuk LightGBM dan XGBoost, ${persen(aturan.batas.DAE_MLP, 0)} untuk DAE + MLP. ` +
          "Skor yang mencapai garis berarti di atas $50.000."));
    } catch (e) {
      hasil.replaceChildren(pesanGagal(e));
    }
  }

  const kolom = (nama, el) => h("label", {}, h("span", { class: "label" }, nama), el);
  const pilih = (kunci, daftar, awal) => (isian[kunci] = h("select", { onchange: hitung }, daftar.map((d) => h("option", { selected: d === awal }, d))));
  const angka = (k) => kolom(ANGKA[k][0], isian[k] = h("input", { type: "number", min: ANGKA[k][1], max: ANGKA[k][2], value: ANGKA[k][3], oninput: hitung }));

  wadah.append(h("div", { class: "tumpuk" },
    h("h1", {}, "Penghasilan di atas $50.000"),
    h("p", {}, "Isi data satu orang. Ketiga model menghitung ulang setiap kali kamu mengubah isian."),
    h("div", { class: "dua sama" },
      h("div", { class: "isian" },
        angka("age"), kolom("Pendidikan", pilih("pendidikan", PENDIDIKAN, "Bachelors")),
        angka("hours-per-week"), angka("capital-gain"), angka("capital-loss"),
        Object.keys(NAMA).map((k) => kolom(NAMA[k], pilih(k,
          [...aturan.pilihan[k], ...(["workclass", "occupation", "native-country"].includes(k) ? [KOSONG] : [])], AWAL[k])))),
      hasil),
    h("div", { class: "bagian tumpuk" }, h("h2", {}, "Perbandingan model"),
      tabel(["Model", "Accuracy", "F1", "ROC-AUC", "Batas"], Object.entries(MODEL).map(([k, n]) => {
        const d = info.tabular[k];
        return [n, persen(d.accuracy), koma(d.per_kelas[1].f1), koma(d.roc_auc), persen(aturan.batas[k], 0)];
      }), 1),
      h("p", { class: "kecil" }, "Diukur pada 8.783 orang. Datanya dari sensus lama, jadi tebakan model ikut membawa biasnya, misalnya soal gender dan status pernikahan."))));
  Promise.all(Object.keys(MODEL).map((n) => muat(n))).then(hitung, (e) => hasil.replaceChildren(pesanGagal(e)));
  return () => { sesi++; };
}
