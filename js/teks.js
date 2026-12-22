import { h, koma, muatDenganTampilan, peluang, persen, pesanGagal, prediksi, radio, tabel } from "./alat.js";
import { token } from "./tokenizer.js";

export const LABEL = ["Negatif", "Netral", "Positif"];   // urutan keluaran model
export const MODEL = { teks_bert: "BERT", teks: "DistilBERT", teks_bert_nol: "BERT dari nol" };

export async function tebakTeks(nama, teks) {
  const id = await token(teks.toLowerCase().replace(/\s+/g, " ").trim());
  // Panjangnya dibulatkan ke 16, 32, 64, atau 128, supaya GPU tidak menyiapkan program baru untuk tiap panjang ulasan
  const panjang = [16, 32, 64, 128].find((n) => n >= id.length);
  const isi = [...Array(panjang).keys()];
  return prediksi(nama, () => ({
    token: tf.tensor1d(isi.map((i) => id[i] ?? 0), "int32"),
    posisi: tf.tensor1d(isi, "int32"),
    tutup: tf.tensor3d(isi.map((i) => (i < id.length ? 0 : -10000)), [1, 1, panjang]),
  }));
}

function kesimpulan(tebakan) {
  const jumlah = LABEL.map((l) => tebakan.filter((t) => t === l).length);
  const banyak = Math.max(...jumlah), sentimen = LABEL[jumlah.indexOf(banyak)];
  if (banyak === 3) return `Ketiga model sepakat: ${sentimen}`;
  return banyak === 2 ? `2 dari 3 model menebak ${sentimen}` : "Ketiga model berbeda pendapat";
}

export function buka(wadah, info) {
  let pilihan = "teks", sesi = 0;
  const kosong = () => h("p", { class: "kotak" }, "Ketik ulasan, lalu tekan Prediksi.");
  const hasil  = h("div", { class: "tumpuk", "aria-live": "polite" }, kosong());
  const kotak  = h("textarea", { id: "ulasan", placeholder: "Contoh: this mouse is amazing, battery lasts for weeks",
                                 onkeydown: (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) jalankan(); } });
  const ukuran = (n) => `${koma(info.ukuran[n][1], 0)} MB`;

  async function jalankan() {
    const teks = kotak.value.trim(), ini = ++sesi;
    if (!teks) return hasil.replaceChildren(kosong());
    const semua = pilihan === "semua", daftar = semua ? Object.keys(MODEL) : [pilihan], jawaban = [];
    try {
      for (const n of daftar) {
        await muatDenganTampilan(n, hasil, `Memuat ${MODEL[n]} (${ukuran(n)}), hanya sekali...`);
        if (ini !== sesi) return;
        jawaban.push(await tebakTeks(n, teks));
      }
    } catch (e) {
      return hasil.replaceChildren(pesanGagal(e));
    }
    if (ini !== sesi) return;
    const tebakan = jawaban.map((p) => LABEL[p.indexOf(Math.max(...p))]);
    if (semua) {
      return hasil.replaceChildren(h("h2", {}, kesimpulan(tebakan)),
        tabel(["Model", "Sentimen", ...LABEL], daftar.map((n, i) => [MODEL[n], tebakan[i], ...jawaban[i].map((p) => persen(p, 1))]), 2));
    }
    const kata   = h("div", { class: "tumpuk" });
    const tombol = h("button", { type: "button", onclick: () => { tombol.disabled = true; jelaskan(daftar[0], teks, jawaban[0], kata, ini); } },
      "Kata mana yang menentukan?");
    hasil.replaceChildren(h("div", {}, h("span", { class: "label" }, "Sentimen"), h("div", { class: "hasil" }, tebakan[0])),
      peluang(LABEL.map((l, i) => ({ nama: l, p: jawaban[0][i] }))), h("div", {}, tombol), kata);
  }

  // Hapus satu kata bergantian, lalu lihat berapa peluang tebakan tadi berubah
  async function jelaskan(nama, teks, asli, tempat, ini) {
    const kata = teks.split(/\s+/).slice(0, 40), i = asli.indexOf(Math.max(...asli));
    if (kata.length < 2) return tempat.replaceChildren(h("p", { class: "kecil" }, "Butuh minimal dua kata."));
    const dasar = kata.length < 40 ? asli : await tebakTeks(nama, kata.join(" ")), selisih = [];
    for (let k = 0; k < kata.length; k++) {
      tempat.replaceChildren(h("p", { class: "kecil" }, `Mencoba tanpa kata ke-${k + 1} dari ${kata.length}...`));
      selisih.push(dasar[i] - (await tebakTeks(nama, kata.filter((_, j) => j !== k).join(" ")))[i]);
      if (ini !== sesi) return;
    }
    const besar = Math.max(...selisih.map(Math.abs), 1e-6);
    tempat.replaceChildren(
      h("p", { class: "kata" }, kata.flatMap((w, k) => [h("span", {
        title: `Tanpa kata ini, peluang ${LABEL[i]} ${selisih[k] >= 0 ? "turun" : "naik"} ${koma(Math.abs(selisih[k]) * 100, 1)} poin`,
        gaya: `background:color-mix(in srgb, var(${selisih[k] >= 0 ? "--dukung" : "--lawan"}) ${Math.round(Math.abs(selisih[k]) / besar * 55)}%, transparent)`,
      }, w), " "])),
      h("p", { class: "kecil" }, `Saya menghapus kata satu per satu dan mengukur perubahannya. Biru: kata itu mendukung ${LABEL[i]}. ` +
        `Oranye: kata itu melawannya. Warna paling pekat setara ${koma(besar * 100, 1)} poin. Arahkan kursor ke kata untuk melihat angkanya.`));
  }

  const CONTOH = ["this mouse is amazing, battery lasts for weeks", "stopped working after two days, waste of money",
                  "it works ok but the scroll wheel is a bit noisy"];
  wadah.append(h("div", { class: "tumpuk" },
    h("h1", {}, "Sentimen ulasan produk"),
    h("p", {}, "Ketik ulasan dalam bahasa Inggris. Model menebak apakah isinya negatif, netral, atau positif."),
    h("div", { class: "dua sama" },
      h("div", { class: "tumpuk" },
        radio("Model", { teks: `DistilBERT (${ukuran("teks")})`, teks_bert: `BERT (${ukuran("teks_bert")})`,
                         teks_bert_nol: `BERT dari nol (${ukuran("teks_bert_nol")})`, semua: "Semua model" }, pilihan,
          (n) => { pilihan = n; if (kotak.value.trim()) jalankan(); }),
        h("div", {}, h("label", { class: "label", for: "ulasan" }, "Ketik ulasan"), kotak),
        h("div", { class: "baris" }, h("button", { class: "utama", type: "button", onclick: jalankan }, "Prediksi"),
          h("span", { class: "kecil" }, "atau Ctrl + Enter")),
        h("div", { class: "tumpuk rapat" }, h("span", { class: "label" }, "Coba salah satu"),
          CONTOH.map((t) => h("button", { class: "contoh", type: "button", onclick: () => { kotak.value = t; jalankan(); } }, t)))),
      hasil),
    h("div", { class: "bagian tumpuk" }, h("h2", {}, "Perbandingan model"),
      tabel(["Model", "Accuracy", "F1 macro", ...LABEL.map((l) => `F1 ${l}`)], Object.entries(MODEL).map(([k, n]) => {
        const d = info.teks[k];
        return [n, persen(d.accuracy), koma(d.f1_macro), ...d.per_kelas.map((p) => koma(p.f1))];
      }), 1),
      h("p", { class: "kecil" }, "Diukur pada 1.310 ulasan test dengan model asli. Versi browser memakai bobot uint8 yang ukurannya seperempat, " +
        "dan 99,4 sampai 99,9% tebakannya sama."))));
  return () => { sesi++; };
}
