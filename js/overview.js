import { h, koma, persen, tabel, urutan } from "./alat.js";
import { GAMBAR, KELAS, MODEL_CITRA as CITRA } from "./citra.js";

const LABEL_TEKS = { negative: "Negatif", neutral: "Netral", positive: "Positif" };
// Dari model.summary() di notebook: base ImageNet ditambah kepala Dense tiga kelas
const PARAMETER = { EfficientNetV2B0: 5923155, EfficientNetB0: 4053414, MobileNetV3Small: 940851, MobileNetV2: 2261827 };

// Batang accuracy. baris: [nama, accuracy, F1 (boleh null), bisa dicoba]. asal = accuracy kalau selalu menebak kelas terbanyak.
function grafik(baris, asal, data = "data test") {
  return h("div", { class: "tumpuk rapat" },
    h("p", { class: "kecil" }, h("span", { class: "petak" }), "bisa dicoba di sini", h("span", { class: "petak pembanding" }), "pembanding"),
    h("div", { class: "grafik" }, baris.map(([nama, acc, f1, ada]) => h("div", { class: ada ? null : "pembanding" },
      h("div", { class: "atas" }, h("span", {}, nama),
        h("span", {}, persen(acc), f1 == null ? null : h("span", { class: "kecil" }, `F1 ${koma(f1)}`))),
      h("div", { class: "jalur", title: `${nama}: accuracy ${persen(acc)}` + (f1 == null ? "" : `, F1 ${koma(f1)}`) },
        h("div", { class: "isi", gaya: `width:${acc * 100}%` }),
        h("div", { class: "batas", gaya: `left:${asal * 100}%` }))))),
    h("p", { class: "kecil" }, `Accuracy di ${data}. Garis oranye: ${persen(asal, 1)}, hasil kalau selalu menebak satu kelas terbanyak.`));
}

// Empat model citra di web, lalu dua versi Modul 5 yang hanya dilatih dengan latar putih
function tabelCitra(info) {
  const b = info.banding_citra;
  const baris = [...CITRA.map((n) => [n, `${koma(info.ukuran[n][1], 1)} MB`, b[`${n} baru`], false]),
                 ...["EfficientNetB0", "MobileNetV2"].map((n) => [n, "–", b[`${n} lama`], true])];
  return h("div", { class: "gulir" }, h("table", { class: "lebar" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Model"),
      ["Parameter", "Ukuran web", "Test", "Latar acak"].map((k) => h("th", { scope: "col", class: "angka" }, k)))),
    h("tbody", {}, baris.map(([n, ukuran, d, lama]) => h("tr", { class: lama ? "pembanding" : null },
      h("th", { scope: "row" }, lama ? `${n}, latar putih` : n),
      [`${koma(PARAMETER[n] / 1e6, 2)} jt`, ukuran, persen(d["test asli"]), persen(d["test latar acak"])].map((s) => h("td", { class: "angka" }, s)))))));
}

function matriks(d) {
  return h("div", { class: "gulir" }, h("table", { class: "matriks" },
    h("thead", {}, h("tr", {}, h("th", {}, "Asli \\ Tebakan"), d.kelas.map((k) => h("th", {}, k)))),
    h("tbody", {}, d.matriks.map((baris, i) => {
      const jumlah = baris.reduce((a, b) => a + b, 0) || 1;
      return h("tr", {}, h("th", {}, d.kelas[i]), baris.map((n, j) => h("td", {
        title: `Aslinya ${d.kelas[i]}, ditebak ${d.kelas[j]}: ${n} (${persen(n / jumlah, 1)})`,
        gaya: `background:color-mix(in srgb, var(--tinta) ${Math.round(n / jumlah * 100)}%, var(--jalur));${n / jumlah > 0.5 ? "color:var(--latar)" : ""}`,
      }, String(n))));
    }))));
}

function kekeliruan(d, banyak) {
  const semua = d.matriks.flatMap((b, i) => b.map((n, j) => [i === j ? 0 : n, d.kelas[i], d.kelas[j]])).sort((a, b) => b[0] - a[0]);
  if (!semua[0][0]) return "Tidak ada tebakan yang salah di data test.";
  return "Kekeliruan terbanyak: " + semua.slice(0, banyak).map(([n, a, b]) => `aslinya ${a.toLowerCase()}, ditebak ${b.toLowerCase()} (${n} kali)`).join("; ") + ".";
}

// Panel "Detail tiap model" dengan satu tab per model. daftar: [[nama, detail, catatan]]
function rincian(daftar) {
  const isi = h("div", { class: "tumpuk", role: "tabpanel", gaya: "margin-top:1.2rem" });
  const tab = daftar.map(([nama], i) => h("button", { type: "button", role: "tab", onclick: () => pilih(i) }, nama));
  function pilih(i) {
    const [, d, c] = daftar[i];
    tab.forEach((t, j) => t.setAttribute("aria-selected", String(i === j)));
    const banyak = d.kelas.length > 5;
    const urut   = banyak ? urutan(d.per_kelas.map((p) => p.f1)) : [...d.kelas.keys()];
    const perKelas = (idx) => tabel(["Kelas", "Precision", "Recall", "F1", "Data"], idx.map((k) => {
      const p = d.per_kelas[k];
      return [d.kelas[k], koma(p.precision), koma(p.recall), koma(p.f1), String(p.jumlah)];
    }), 1);
    isi.replaceChildren(
      h("div", { class: "dua sama", gaya: "gap:2rem" },
        perKelas(banyak ? urut.slice(0, 10) : urut), banyak ? perKelas(urut.slice(10)) : matriks(d)),
      h("p", { class: "kecil" }, "Precision: dari yang ditebak kelas ini, berapa yang benar. Recall: dari yang aslinya kelas ini, berapa yang ketemu."),
      h("p", {}, h("strong", {}, "Cara melatih. "), c.latih),
      h("p", {}, h("strong", {}, "Catatan. "), `${c.catatan} ${kekeliruan(d, banyak ? 3 : 1)}`));
  }
  pilih(0);
  return h("details", {}, h("summary", {}, "Detail tiap model"), h("div", { class: "isi-detail" }, h("div", { class: "tab", role: "tablist" }, tab), isi));
}

// Satu bagian Overview: teks dan tombol di kiri, tabel atau grafik di kanan, panel detail di bawah
function bagian(judul, isi, tombol, tujuan, kanan, detail) {
  return h("section", { class: "bagian" },
    h("div", { class: "dua lebar" },
      h("div", { class: "tumpuk" }, h("h2", {}, judul), isi, h("div", {}, h("a", { class: "tombol", href: `#/${tujuan}` }, tombol))),
      h("div", { class: "tumpuk" }, kanan)),
    detail);
}

export function buka(wadah, info) {
  const c = info.catatan, m = info.metrik_tabular, b = info.banding_citra;
  const teks  = (k) => [info.teks[k].accuracy, info.teks[k].f1_macro];
  const angka = (acc) => [koma(acc * 100, 2), h("small", {}, "%")];

  wadah.append(
    h("section", { class: "pembuka" },
      h("div", { class: "tumpuk", gaya: "gap:1.25rem" },
        h("h1", {}, "Sepuluh model, semuanya berjalan di browsermu."),
        h("p", { class: "pengantar" }, "Tugas praktikum Machine Learning, Modul 6. Saya mengubah delapan model dari Modul 5 ke TensorFlow.js, " +
          "lalu menambah dua model citra baru: MobileNetV3Small dan EfficientNetV2B0."),
        h("p", {}, "Foto dari kamera dan ulasan yang kamu ketik diproses di browser ini, tidak dikirim ke server."),
        h("div", { class: "baris", gaya: "margin-top:.75rem" },
          h("a", { class: "tombol utama besar", href: "#/other" }, "Main suit lawan komputer"),
          h("a", { class: "tombol besar", href: "#/cara" }, "Baca cara kerjanya"))),
      h("div", { class: "tumpuk rapat" },
        h("nav", { class: "ringkas", "aria-label": "Hasil terbaik tiap tugas" }, [
          ["citra", "Batu, gunting, atau kertas", "EfficientNetV2B0", info.citra.EfficientNetV2B0.accuracy],
          ["teks", "Sentimen ulasan produk", "BERT", info.teks.teks_bert.accuracy],
          ["tabular", "Penghasilan di atas $50.000", "LightGBM + DAE", m.LightGBM.acc_val],
        ].map(([k, tugas, model, acc]) => h("a", { href: `#/${k}` },
          h("span", { class: "tugas" }, tugas), h("span", { class: "nilai" }, angka(acc)), h("span", { class: "model" }, model)))),
        h("p", { class: "kecil" }, "Accuracy terbaik tiap tugas di data test. Angka citra belum berlaku untuk kamera, alasannya ada di bagian akhir halaman ini."))),

    bagian("Batu, gunting, atau kertas",
      [h("p", {}, "Data berisi 2.520 foto tangan buatan komputer, semuanya berlatar putih. Keempat model sudah mengenal gambar umum dari ImageNet: " +
         "MobileNetV2 dan EfficientNetB0 dari Modul 5, ditambah MobileNetV3Small dan EfficientNetV2B0."),
       h("p", {}, "Supaya tahan terhadap latar webcam, latar tiap foto saya ganti acak setiap epoch. Saya melatih kepalanya dulu, lalu membuka lapisan teratas base."),
       h("div", { class: "foto" }, GAMBAR.map((g, i) => h("img", { src: `gambar/${g}.png`, alt: KELAS[i] })))],
      "Coba dengan kamera", "citra",
      [tabelCitra(info),
       h("p", { class: "kecil" }, "Test: 378 foto test berlatar putih. Latar acak: foto yang sama, latarnya diganti acak. " +
         "Dua baris terakhir adalah versi Modul 5 yang saya latih hanya dengan latar putih. Versi itu tidak dipasang di web.")],
      rincian(CITRA.map((n) => [n, info.citra[n], c[n]]))),

    bagian("Sentimen ulasan produk",
      h("p", {}, "Dari 17.340 ulasan berbahasa Inggris, tersisa 13.100 setelah saya membuang duplikat dan teks kosong. Saya melatih BERT dan DistilBERT yang sudah pre-trained. " +
        "Satu BERT lagi saya latih dari bobot acak, untuk mengukur manfaat transfer learning."),
      "Coba ketik ulasan", "teks",
      [tabel(["Contoh ulasan", "Label"], info.contoh.teks.map((b) => [b.cleaned_review, LABEL_TEKS[b.sentiments]])),
       grafik([["BERT", ...teks("teks_bert"), true], ["DistilBERT", ...teks("teks"), true], ["BERT dari nol", ...teks("teks_bert_nol"), true],
               ["TF-IDF + LogReg", 0.7939, 0.6905, false]], 750 / 1310)],
      rincian([["BERT", info.teks.teks_bert, c.teks_bert], ["DistilBERT", info.teks.teks, c.teks], ["BERT dari nol", info.teks.teks_bert_nol, c.teks_bert_nol]])),

    bagian("Penghasilan di atas $50.000",
      h("p", {}, "Data Adult Income berisi 43.957 orang. Saya melatih autoencoder (DAE) dengan 33.129 baris tanpa label, lalu memakai encoder-nya di tiga model. " +
        "Setelah itu ketiganya belajar dari 2.000 baris berlabel."),
      "Coba isi kasus", "tabular",
      [tabel(["Umur", "Pendidikan", "Bidang kerja", "Jam/minggu", "Label"], info.contoh.tabular.map((b) =>
        [String(b.age), b.education, b.occupation, String(b["hours-per-week"]), b["income_>50K"] ? "> $50.000" : "≤ $50.000"])),
       grafik([["LightGBM + DAE", m.LightGBM.acc_val, m.LightGBM.f1_val, true], ["XGBoost + DAE", m.XGBoost.acc_val, m.XGBoost.f1_val, true],
               ["DAE + MLP", m.B.acc_val, m.B.f1_val, true], ["TabNet", m.TabNet.acc_val, m.TabNet.f1_val, false],
               ["MLP dari nol", m.A["acc_0.5"], m.A["f1_0.5"], false],
               ["LightGBM dari nol", m["LightGBM dari nol"].acc_val, m["LightGBM dari nol"].f1_val, false],
               ["XGBoost dari nol", m["XGBoost dari nol"].acc_val, m["XGBoost dari nol"].f1_val, false]], 6680 / 8783)],
      rincian([["LightGBM", info.tabular.LightGBM, c.LightGBM], ["XGBoost", info.tabular.XGBoost, c.XGBoost], ["DAE + MLP", info.tabular.DAE_MLP, c.DAE_MLP]])),

    h("section", { class: "bagian tumpuk", gaya: "gap:1.5rem" }, h("h2", {}, "Sebelum percaya angkanya"),
      h("ul", { class: "temuan" }, [
        ["Citra di atas 95% belum berarti kamera lancar.", `Semua fotonya tangan buatan komputer berlatar putih. Latar acak menaikkan MobileNetV2 dari ` +
         `${persen(b["MobileNetV2 lama"]["test latar acak"])} ke ${persen(b["MobileNetV2 baru"]["test latar acak"])} di foto berlatar acak, ` +
         "tapi di empat foto webcam asli semua model hanya benar dua. Gunting masih sering terbaca batu."],
        ["Transfer learning paling terasa di teks.", `Accuracy BERT ${persen(info.teks.teks_bert.accuracy)}, sedangkan BERT dari nol ${persen(info.teks.teks_bert_nol.accuracy)}.`],
        ["Transfer learning belum tentu menang di tabular.", `ROC-AUC DAE + MLP naik dari ${koma(m.A.auc)} ke ${koma(m.B.auc)}. LightGBM dan XGBoost justru turun tipis dibanding versi dari nol.`],
        ["Jangan bandingkan antar tugas.", "Datanya berbeda, begitu juga jumlah kelasnya."],
      ].map(([a, b]) => h("li", {}, h("strong", {}, a), b))),
      h("p", { class: "kecil" }, "F1 citra dan teks: rata-rata semua kelas. F1 tabular: kelas di atas $50.000.")));
}
