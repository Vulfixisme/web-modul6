import { ASAL_GAMBAR, h, koma, muatDenganTampilan, peluang, pesanGagal, prediksi, radio } from "./alat.js";
import { kecilkan, keTensor, nyalakan } from "./kamera.js";

export const KELAS  = ["Kertas", "Batu", "Gunting"];   // urutan keluaran model
export const GAMBAR = ["paper", "rock", "scissors"];
// Foto contoh. crossorigin dipasang sebelum src, supaya isi foto dari GitHub tetap boleh dibaca model.
export const alamatFoto = (g) => `${ASAL_GAMBAR}${g}.png`;
export const fotoContoh = (g, atribut = {}) => h("img", { crossorigin: "anonymous", src: alamatFoto(g), ...atribut });
export const MODEL_CITRA = ["EfficientNetV2B0", "EfficientNetB0", "MobileNetV3Small", "MobileNetV2"];   // urut dari accuracy latar acak tertinggi

export const tebakTangan = (nama, canvas) => prediksi(nama, () => keTensor(canvas));

export function buka(wadah, info) {
  let nama = "EfficientNetV2B0", kamera = null, sesi = 0, terakhir = null;
  const layar = h("canvas", { class: "layar", width: 640, height: 480, hidden: true });
  const hasil = h("div", { class: "tumpuk" });
  const alat  = h("div", { class: "tumpuk" });
  const petunjuk = (t) => hasil.replaceChildren(h("p", { class: "kotak" }, t));

  function berhenti() {
    sesi++;
    kamera?.matikan();
    kamera = null;
    layar.hidden = true;
  }

  function tampilkan(p, gambar) {
    const i = p.indexOf(Math.max(...p));
    hasil.replaceChildren(
      h("div", {}, h("span", { class: "label" }, "Prediksi"), h("div", { class: "hasil" }, p[i] >= 0.7 ? KELAS[i] : "Belum yakin")),
      peluang(KELAS.map((k, j) => ({ nama: k, p: p[j] }))));
    if (gambar) hasil.append(h("figure", { gaya: "margin:0" }, gambar, h("figcaption", { class: "kecil" }, "Gambar yang dilihat model")));
  }

  async function kameraLive(tombol) {
    if (kamera) {
      berhenti();
      tombol.textContent = "Nyalakan kamera";
      return petunjuk("Nyalakan kamera untuk mulai.");
    }
    const ini = ++sesi;
    tombol.disabled = true;
    try {
      const k = await nyalakan();
      if (ini !== sesi) return k.matikan();   // halaman sudah ditutup saat izin kamera ditanyakan
      kamera = k;
      layar.hidden = false;
      tombol.textContent = "Matikan kamera";
      tombol.disabled = false;
      let rata = null, dipakai = null;
      while (ini === sesi) {
        const potongan = kamera.ambil(layar);
        if (dipakai !== nama) {
          const n = nama;
          await muatDenganTampilan(n, hasil, `Memuat ${n}...`);
          dipakai = n;
          rata = null;
          if (ini !== sesi) break;
        }
        const p = await tebakTangan(dipakai, potongan);
        if (ini !== sesi) break;
        rata = rata ? rata.map((r, i) => 0.7 * r + 0.3 * p[i]) : p;   // dirata-rata supaya tebakan tidak berkedip
        tampilkan(rata);
        await tf.nextFrame();
      }
    } catch (e) {
      if (ini !== sesi) return;
      berhenti();
      tombol.disabled = false;
      tombol.textContent = "Nyalakan kamera";
      hasil.replaceChildren(h("p", { class: "kotak salah" }, e.message));
    }
  }

  async function dariGambar(alamat) {
    const ini = ++sesi;
    terakhir = alamat;
    const img = new Image();
    img.crossOrigin = "anonymous";   // foto contoh bisa berasal dari GitHub
    img.src = alamat;
    try {
      await img.decode();
    } catch {
      return petunjuk("File ini tidak bisa dibaca sebagai gambar. Coba foto lain.");
    }
    try {
      const sisi  = Math.min(img.naturalWidth, img.naturalHeight);
      const kotak = kecilkan(img, (img.naturalWidth - sisi) / 2, (img.naturalHeight - sisi) / 2, sisi);
      await muatDenganTampilan(nama, hasil, `Memuat ${nama}...`);
      const p = await tebakTangan(nama, kotak);
      if (ini === sesi) tampilkan(p, kotak);
    } catch (e) {
      hasil.replaceChildren(pesanGagal(e));
    }
  }

  function gantiSumber(sumber) {
    berhenti();
    terakhir = null;
    if (sumber === "kamera") {
      const tombol = h("button", { class: "utama", type: "button", onclick: () => kameraLive(tombol) }, "Nyalakan kamera");
      alat.replaceChildren(h("div", {}, tombol), h("p", {}, "Pakai latar polos dan masukkan tangan ke dalam kotak."));
      petunjuk("Nyalakan kamera untuk mulai.");
    } else if (sumber === "upload") {
      alat.replaceChildren(h("label", {}, h("span", { class: "label" }, "Pilih foto"),
        h("input", { type: "file", accept: "image/*", onchange: (e) => e.target.files[0] && dariGambar(URL.createObjectURL(e.target.files[0])) })));
      petunjuk("Belum ada gambar.");
    } else {
      alat.replaceChildren(h("div", { class: "foto" }, GAMBAR.map((g, i) =>
        h("button", { type: "button", gaya: "padding:.3rem", "aria-label": `Contoh ${KELAS[i]}`, onclick: () => dariGambar(alamatFoto(g)) },
          fotoContoh(g, { alt: "" })))));
      petunjuk("Pilih salah satu foto.");
    }
  }

  const dengan = (n) => `${n} (${koma(info.ukuran[n][1], 1)} MB)`;
  wadah.append(h("div", { class: "tumpuk" },
    h("h1", {}, "Batu, gunting, atau kertas"),
    h("p", {}, "Tunjukkan tanganmu ke kamera. Tebakan model berubah mengikuti gerakanmu, dan gambarnya tidak keluar dari komputermu."),
    h("div", { class: "dua sama" },
      h("div", { class: "tumpuk" },
        radio("Model", Object.fromEntries(MODEL_CITRA.map((n) => [n, dengan(n)])), nama,
          (n) => { nama = n; if (terakhir) dariGambar(terakhir); }),
        radio("Sumber gambar", { kamera: "Kamera live", upload: "Upload", contoh: "Contoh" }, "kamera", gantiSumber),
        alat,
        h("p", { class: "kecil" }, "Pilihan model cuma tiga bentuk ini, jadi ia tetap menebak walau tidak ada tangan di layar.")),
      h("div", { class: "tumpuk" }, hasil, layar))));
  gantiSumber("kamera");
  return berhenti;
}
