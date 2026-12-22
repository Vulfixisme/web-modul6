// Suit lawan komputer. Aturannya sama dengan halaman Other di versi Streamlit.
import { h, koma, muatDenganTampilan, persen, radio } from "./alat.js";
import { GAMBAR, KELAS, MODEL_CITRA, tebakTangan } from "./citra.js";
import { nyalakan } from "./kamera.js";

const HITUNG_MUNDUR = 3;     // detik
const LAMA_BACA     = 0.7;   // detik kamera membaca tangan setelah hitung mundur
const MENGALAHKAN   = [1, 2, 0];   // kertas > batu, batu > gunting, gunting > kertas
const skor = { Kamu: 0, Komputer: 0, Seri: 0 };

export function buka(wadah, info) {
  let nama = "EfficientNetV2B0", kamera = null, sesi = 0;
  const kanan = h("div", { class: "tumpuk" });
  const papan = h("div", { class: "skor" });
  const mulai = h("button", { class: "utama", type: "button", onclick: main }, "Mulai");
  const awal  = () => kanan.replaceChildren(h("p", { class: "kotak" }, "Belum ada ronde. Tekan Mulai untuk main."));
  const tulisSkor = () => papan.replaceChildren(...Object.entries(skor).map(([k, v]) => h("div", {}, h("span", { class: "label" }, k), h("b", {}, String(v)))));
  const foto  = (gambar, tulisan) => h("figure", { gaya: "margin:0" }, gambar, h("figcaption", { class: "kecil" }, tulisan));

  function berhenti() {
    sesi++;
    kamera?.matikan();
    kamera = null;
    mulai.disabled = false;
  }

  async function main() {
    const ini = ++sesi, dipakai = nama;
    const komputer = Math.floor(Math.random() * 3);   // diundi sebelum hitung mundur
    mulai.disabled = true;
    const hitung = h("div", { class: "hitung" }), layar = h("canvas", { class: "layar", width: 640, height: 480 });
    try {
      const k = await nyalakan();
      if (ini !== sesi) return k.matikan();
      kamera = k;
      await muatDenganTampilan(dipakai, kanan, `Memuat ${dipakai}...`);
      if (ini !== sesi) return;
      kanan.replaceChildren(hitung, layar);
      await tebakTangan(dipakai, kamera.ambil(layar));   // pemanasan, supaya hitung mundur tidak tersendat

      const awalWaktu = performance.now(), total = [0, 0, 0];
      let jumlah = 0, potongan;
      while (true) {
        const sisa = HITUNG_MUNDUR - (performance.now() - awalWaktu) / 1000;
        if (ini !== sesi) return;
        potongan = kamera.ambil(layar);
        hitung.textContent = sisa > 0 ? Math.ceil(sisa) : "Suit!";
        if (sisa <= 0) {
          (await tebakTangan(dipakai, potongan)).forEach((p, i) => { total[i] += p; });
          jumlah++;
          if (sisa < -LAMA_BACA) break;
        }
        await tf.nextFrame();
      }
      if (ini !== sesi) return;
      berhenti();
      hasilRonde(total.map((t) => t / jumlah), komputer, potongan, dipakai);
    } catch (e) {
      if (ini !== sesi) return;
      berhenti();
      kanan.replaceChildren(h("p", { class: "kotak salah" }, e.message));
    }
  }

  function hasilRonde(p, komputer, potongan, dipakai) {
    const kamu = p.indexOf(Math.max(...p));
    potongan.style.width = "100%";
    if (p[kamu] < 0.7) {
      potongan.style.width = "300px";
      return kanan.replaceChildren(h("p", { class: "kotak salah" }, "Tanganmu belum terbaca jelas, jadi ronde ini tidak dihitung. Coba lagi."),
        foto(potongan, `Yang dilihat ${dipakai}`));
    }
    const pemenang = kamu === komputer ? "Seri" : MENGALAHKAN[kamu] === komputer ? "Kamu" : "Komputer";
    skor[pemenang]++;
    tulisSkor();
    kanan.replaceChildren(h("h2", {}, pemenang === "Seri" ? "Seri" : `${pemenang} menang`),
      h("div", { class: "dua sama", gaya: "gap:1rem" },
        h("div", { class: "tumpuk rapat" }, foto(potongan, `Yang dilihat ${dipakai}`),
          h("p", {}, "Kamu: ", h("strong", {}, KELAS[kamu]), ` (keyakinan ${persen(p[kamu], 1)})`)),
        h("div", { class: "tumpuk rapat" },
          foto(h("img", { src: `gambar/${GAMBAR[komputer]}.png`, alt: KELAS[komputer], gaya: "width:100%;border-radius:4px;background:#fff" }), "Pilihan komputer"),
          h("p", {}, "Komputer: ", h("strong", {}, KELAS[komputer])))));
  }

  const dengan = (n) => `${n} (${koma(info.ukuran[n][1], 1)} MB)`;
  wadah.append(h("div", { class: "tumpuk" },
    h("h1", {}, "Suit lawan komputer"),
    h("p", {}, "Tekan Mulai, masukkan tangan ke dalam kotak, lalu tahan bentuknya saat hitungan habis. Komputer mengundi pilihannya sebelum hitung mundur."),
    h("div", { class: "dua" },
      h("div", { class: "tumpuk" },
        radio("Model yang membaca tanganmu", Object.fromEntries(MODEL_CITRA.map((n) => [n, dengan(n)])), nama, (n) => { nama = n; }),
        h("div", { class: "baris" }, mulai, h("button", { type: "button", onclick: () => {
          berhenti();
          Object.keys(skor).forEach((k) => { skor[k] = 0; });
          tulisSkor();
          awal();
        } }, "Ulang dari nol")),
        papan,
        h("p", { class: "kecil" }, "Pakai latar polos dan dekatkan tangan ke kotak. EfficientNetV2B0 paling akurat, MobileNetV3Small paling ringan. Gunting masih sering salah terbaca di semua model.")),
      kanan)));
  tulisSkor();
  awal();
  return berhenti;
}
