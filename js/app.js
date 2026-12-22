// Menu, tema, dan perpindahan halaman. Tiap halaman punya fungsi buka(wadah, info) yang boleh mengembalikan fungsi penutup.
import { h } from "./alat.js";
import * as overview from "./overview.js";
import * as citra from "./citra.js";
import * as teks from "./teks.js";
import * as tabular from "./tabular.js";
import * as other from "./other.js";
import * as cara from "./cara.js";

const HALAMAN = { overview: ["Overview", overview], citra: ["Citra", citra], teks: ["Teks", teks], tabular: ["Tabular", tabular],
                  other: ["Other", other], cara: ["Cara kerja", cara] };
const wadah = document.getElementById("halaman");
const menu  = document.getElementById("menu");
const tema  = document.getElementById("tema");
const info  = await (await fetch("info.json")).json();
let tutup;

function buka() {
  const kunci = location.hash.slice(2) in HALAMAN ? location.hash.slice(2) : "overview";
  tutup?.();   // misalnya mematikan kamera
  menu.replaceChildren(...Object.entries(HALAMAN).map(([k, [judul]]) =>
    h("a", { href: `#/${k}`, "aria-current": k === kunci ? "page" : null }, judul)));
  menu.querySelector("[aria-current]").scrollIntoView({ inline: "center", block: "nearest" });   // menu bisa digeser di layar kecil
  document.title = `${HALAMAN[kunci][0]} | Dashboard Modul 6`;
  const isi = h("div");
  wadah.replaceChildren(isi);
  tutup = HALAMAN[kunci][1].buka(isi, info);
  scrollTo(0, 0);
}

function tulisTema() {
  tema.textContent = document.documentElement.dataset.tema === "gelap" ? "Mode terang" : "Mode gelap";
}
tema.addEventListener("click", () => {
  const baru = document.documentElement.dataset.tema === "gelap" ? "terang" : "gelap";
  document.documentElement.dataset.tema = baru;
  localStorage.setItem("tema", baru);
  tulisTema();
});

tulisTema();
addEventListener("hashchange", buka);
buka();
