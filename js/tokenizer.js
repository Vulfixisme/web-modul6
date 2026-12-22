// Tokenizer WordPiece milik BERT, ditulis ulang dalam JavaScript.
import { ASAL_MODEL } from "./alat.js";
let kamus;

function muatKamus() {
  kamus ??= fetch(`${ASAL_MODEL}kamus.txt`).then((r) => r.text()).then((t) => new Map(t.split("\n").map((k, i) => [k, i])));
  return kamus;
}

export async function token(teks, maksimal = 128) {
  const k = await muatKamus();
  const kata = teks.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "")
    .replace(/[\u0000\ufffd]|(?![\t\n\r])\p{C}/gu, "")                 // karakter kontrol dibuang
    .replace(/[\p{P}$+<=>^`|~\u3400-\u9fff\uf900-\ufaff]/gu, " $& ")   // tanda baca berdiri sendiri
    .split(/\s+/).filter(Boolean);
  const id = [];
  for (const w of kata) id.push(...potong(w, k));
  return [k.get("[CLS]"), ...id.slice(0, maksimal - 2), k.get("[SEP]")];
}

// Ambil potongan terpanjang yang ada di kamus, lalu ulangi untuk sisanya: "earbuds" jadi "ear" + "##bu" + "##ds"
function potong(kata, k) {
  const huruf = [...kata], hasil = [];
  if (huruf.length > 100) return [k.get("[UNK]")];
  for (let awal = 0; awal < huruf.length;) {
    let akhir = huruf.length, id;
    for (; akhir > awal; akhir--) {
      id = k.get((awal ? "##" : "") + huruf.slice(awal, akhir).join(""));
      if (id !== undefined) break;
    }
    if (id === undefined) return [k.get("[UNK]")];
    hasil.push(id);
    awal = akhir;
  }
  return hasil;
}
