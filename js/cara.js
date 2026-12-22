import { h, koma, tabel, waktu } from "./alat.js";

const MODEL = [
  ["EfficientNetV2B0", "EfficientNetV2B0", "Keras", "float16"], ["EfficientNetB0", "EfficientNetB0", "Keras", "float16"],
  ["MobileNetV3Small", "MobileNetV3Small", "Keras", "float16"], ["MobileNetV2", "MobileNetV2", "Keras", "float16"],
  ["teks_bert", "BERT", "PyTorch", "uint8"], ["teks", "DistilBERT", "PyTorch", "uint8"], ["teks_bert_nol", "BERT dari nol", "PyTorch", "uint8"],
  ["LightGBM", "LightGBM + DAE", "LightGBM + Keras", "float32"], ["XGBoost", "XGBoost + DAE", "XGBoost + Keras", "float32"],
  ["DAE_MLP", "DAE + MLP", "Keras", "float32"],
];

export function buka(wadah, info) {
  const langkah = (judul, isi) => h("li", {}, h("strong", {}, judul), " ", isi);
  const bagian  = (judul, ...isi) => h("section", { class: "bagian tumpuk" }, h("h2", {}, judul), isi);
  const kondisi = h("div", { class: "tumpuk" });

  function perbarui() {
    const ingatan = tf.memory();
    const detik = (ms) => (ms == null ? "belum dibuka" : ms >= 1000 ? `${koma(ms / 1000, 1)} detik` : `${koma(ms, 0)} ms`);
    kondisi.replaceChildren(
      h("p", {}, `Backend: ${tf.getBackend() ?? "belum aktif"}. Tensor di memori: ${ingatan.numTensors}, sekitar ${koma(ingatan.numBytes / 1e6, 0)} MB.`),
      tabel(["Model", "Lama memuat", "Lama satu prediksi"], MODEL.map(([k, n]) => [n, detik(waktu[k]?.muat), detik(waktu[k]?.prediksi)]), 1));
  }

  wadah.append(
    h("div", { class: "tumpuk" }, h("h1", {}, "Cara kerja"),
      h("p", {}, "Halaman ini hanya berisi HTML, CSS, JavaScript, dan file model. TensorFlow.js menghitung semua prediksi di browser, memakai GPU lewat WebGL kalau tersedia.")),

    bagian("Dari notebook ke browser", h("ol", { class: "langkah" },
      langkah("Latih.", "Saya melatih model di Python dengan Keras, PyTorch, LightGBM, dan XGBoost, lalu menyimpan yang terbaik."),
      langkah("Bekukan.", "Skrip ekspor_tfjs.py menjalankan tiap model sebagai fungsi TensorFlow, lalu menggabungkan bobot dan rumusnya jadi satu graph."),
      langkah("Kecilkan.", "Bobot citra disimpan sebagai float16. Bobot teks dibulatkan ke uint8 dengan skala terpisah untuk tiap neuron, supaya tebakannya hampir tidak berubah."),
      langkah("Kirim.", "Browser mengunduh model.json dan file .bin saat model itu pertama dipakai."),
      langkah("Siapkan masukan.", "JavaScript mengulang preprocessing dari Python: potong gambar, pecah kata, atau standarkan angka."),
      langkah("Prediksi.", "TensorFlow.js menjalankan graph itu. Hasilnya adalah peluang tiap kelas, lalu halaman menggambarnya."))),

    bagian("Ukuran model", tabel(["Model", "Asal", "Bobot di web", "Ukuran asli", "Ukuran web"],
      MODEL.map(([k, n, asal, bobot]) => [n, asal, bobot, ...info.ukuran[k].map((u) => `${koma(u, 1)} MB`)]), 3)),

    bagian("Tiga bagian yang tidak bisa langsung diubah", h("ol", { class: "langkah" },
      langkah("BERT dari PyTorch.", "TensorFlow.js tidak membaca model PyTorch. Saya menulis ulang rumus attention, GELU, dan layer normalization dengan operasi TensorFlow, lalu memasukkan bobot hasil latihan."),
      langkah("Pemecah kata.", "BERT menerima nomor kata, bukan huruf. File tokenizer.js memecah kata yang tidak ada di kamus menjadi potongan yang ada, misalnya earbuds menjadi ear, ##bu, dan ##ds."),
      langkah("Pohon keputusan.", "LightGBM dan XGBoost bukan neural network. Saya menulis jawaban semua percabangan sebagai deretan 0 dan 1, lalu mengalikannya dengan matriks jalur. " +
        "Daun yang hasil kalinya sama dengan jumlah belok kirinya adalah daun yang dituju. Dengan cara ini 300 pohon LightGBM dihitung sekaligus."))),

    bagian("Tiap halaman", h("ol", { class: "langkah" },
      langkah("Citra dan Other.", "Kamera dibaca lewat getUserMedia. Isi kotak hijau diubah ke 224 x 224 piksel, lalu peluangnya dirata-rata dengan frame sebelumnya supaya tidak berkedip."),
      langkah("Teks.", "Tombol \"Kata mana yang menentukan?\" menghapus kata satu per satu dan mengukur perubahan peluangnya."),
      langkah("Tabular.", "Isian menjadi 91 fitur, lalu encoder DAE menambah 64 fitur untuk LightGBM dan XGBoost."))),

    bagian("Kondisi browser sekarang", h("p", { class: "kecil" }, "Semua model sudah dilatih. Tabel ini hanya mencatat model yang sudah kamu buka sejak halaman dimuat, jadi \"belum dibuka\" berarti browser belum mengunduhnya. Prediksi pertama lebih lama, karena browser menyiapkan GPU dulu."), kondisi));
  perbarui();
  const jam = setInterval(perbarui, 1000);
  return () => clearInterval(jam);
}
