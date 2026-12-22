// Kamera browser dengan kotak panduan. Ukuran dan letak kotaknya sama dengan potong_tangan() di alat.py.
const KOTAK = 0.55;

const PESAN = {
  NotAllowedError: "Browser belum diberi izin memakai kamera. Klik ikon kamera di bilah alamat, izinkan, lalu coba lagi.",
  NotFoundError: "Kamera tidak ditemukan di perangkat ini.",
  NotReadableError: "Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.",
};

// Nyalakan kamera dan kembalikan { ambil, matikan }. ambil(layar) menggambar frame dan mengembalikan isi kotak 224 x 224.
export async function nyalakan() {
  if (!navigator.mediaDevices) throw new Error("Browser hanya mengizinkan kamera di localhost atau alamat https.");
  let aliran;
  try {
    aliran = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
  } catch (e) {
    throw new Error(PESAN[e.name] ?? `Kamera gagal dinyalakan (${e.name}).`);
  }
  const video = document.createElement("video");
  Object.assign(video, { srcObject: aliran, muted: true, playsInline: true });
  await video.play();

  return {
    ambil(layar) {
      const l = layar.width = video.videoWidth, t = layar.height = video.videoHeight;
      const c = layar.getContext("2d");
      c.setTransform(-1, 0, 0, 1, l, 0);   // dicerminkan
      c.drawImage(video, 0, 0);
      c.setTransform(1, 0, 0, 1, 0, 0);
      const sisi = Math.floor(t * KOTAK), kiri = l - sisi - Math.floor(l * 0.04), atas = Math.floor((t - sisi) / 2);
      const potongan = kecilkan(layar, kiri, atas, sisi);   // dipotong sebelum garis digambar
      c.strokeStyle = "#12b886";
      c.lineWidth = 4;
      c.strokeRect(kiri - 2, atas - 2, sisi + 4, sisi + 4);
      return potongan;
    },
    matikan() { aliran.getTracks().forEach((t) => t.stop()); },
  };
}

// Potong persegi dari gambar, lalu ubah ukurannya ke 224 x 224
export function kecilkan(gambar, kiri, atas, sisi) {
  const hasil = document.createElement("canvas");
  hasil.width = hasil.height = 224;
  const c = hasil.getContext("2d", { willReadFrequently: true });
  c.imageSmoothingQuality = "high";
  c.drawImage(gambar, kiri, atas, sisi, sisi, 0, 0, 224, 224);
  return hasil;
}

// Piksel tetap 0-255, karena normalisasinya sudah ada di dalam model
export const keTensor = (canvas) => tf.browser.fromPixels(canvas).toFloat().expandDims(0);
