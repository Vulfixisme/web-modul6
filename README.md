# web-modul6

Dashboard Modul 6 yang menampilkan model dari tugas Modul 5 (transfer learning). Ada tiga tugas:
- menebak batu, gunting, atau kertas dari foto tangan;
- membaca sentimen ulasan produk berbahasa Inggris;
- memperkirakan penghasilan dari data sensus.

Semua model sudah diubah ke TensorFlow.js, jadi prediksinya dihitung di browser pengunjung. Server hanya mengirim file statis, sehingga foto dari kamera dan teks yang diketik tidak dikirim ke mana pun.

## Halaman

| Halaman | Isi |
|---|---|
| Overview | Ringkasan semua model: accuracy, F1, confusion matrix, dan catatan cara melatihnya |
| Citra | Tebak batu, gunting, atau kertas dari kamera live, foto yang di-upload, atau gambar contoh |
| Teks | Sentimen ulasan (negatif, netral, positif) dengan satu model atau semua model sekaligus |
| Tabular | Isi data seseorang, lalu model memperkirakan apakah penghasilannya di atas $50.000 per tahun |
| Other | Main batu-gunting-kertas melawan komputer dengan tanganmu di depan kamera |
| Cara kerja | Daftar model, ukuran file, dan status pemuatannya di browser |

## Model dan hasil di data test

### Citra

Dataset Rock Paper Scissors: 3 kelas, gambar 224x224.

| Model | Parameter | Ukuran di web | Accuracy test | Accuracy test latar acak |
|---|---|---|---|---|
| EfficientNetV2B0 | 5,92 juta | 12,1 MB | 99,74% | 99,21% |
| MobileNetV2 | 2,26 juta | 4,7 MB | 98,68% | 97,62% |
| EfficientNetB0 | 4,05 juta | 8,4 MB | 96,03% | 98,94% |
| MobileNetV3Small | 0,94 juta | 2,1 MB | 94,97% | 97,88% |

Semua model citra memakai bobot awal ImageNet. Gambar asli dataset ini berlatar putih, jadi selama latihan:
- latarnya diganti acak;
- ukuran, putaran, cahaya, dan warna kulit tangan juga diubah-ubah.

Kolom terakhir diukur pada data test yang latarnya ikut diganti acak. Tujuannya melihat apakah model masih mengenali tangan di luar latar putih.

Sebagai pembanding, versi yang dilatih dengan latar putih saja mendapat 100% di test asli, tetapi di test latar acak turun ke:
- 88,89% untuk MobileNetV2;
- 91,27% untuk EfficientNetB0.

### Teks

Sentimen ulasan produk berbahasa Inggris, 3 kelas.

| Model | Ukuran di web | Accuracy | F1 macro |
|---|---|---|---|
| BERT (bert-base-uncased) | 110,5 MB | 89,69% | 84,07% |
| DistilBERT (distilbert-base-uncased) | 67,6 MB | 88,93% | 83,38% |
| BERT tanpa pretraining (bobot acak) | 110,5 MB | 81,37% | 72,86% |

### Tabular

Dataset Adult Income, 2 kelas.

| Model | Ukuran di web | Accuracy | F1 macro | ROC AUC |
|---|---|---|---|---|
| LightGBM + fitur DAE | 0,4 MB | 85,30% | 77,58% | 0,909 |
| XGBoost + fitur DAE | 0,3 MB | 84,98% | 77,53% | 0,906 |
| DAE + MLP | 0,3 MB | 84,20% | 78,99% | 0,901 |

DAE (denoising autoencoder) belajar dari 33.129 baris tanpa label. Fitur hasil DAE lalu dipakai oleh model yang dilatih di 2.000 baris berlabel.

## Keterbatasan

- Dataset citra berisi tangan CGI berlatar putih. Pada foto webcam asli, model lebih sering salah, terutama untuk gunting.
- Model teks cukup besar (68 sampai 111 MB), jadi pemuatan pertamanya agak lama. Setelah itu browser menyimpannya di cache.
- Dashboard butuh browser yang mendukung WebGL. Kamera hanya bisa dipakai lewat https atau localhost.

## Isi repo

```
index.html, gaya.css    halaman dan tampilan
js/                     satu file per halaman, plus tokenizer WordPiece untuk BERT
lib/tf.min.js           TensorFlow.js
models/                 model hasil ekspor (graph model, bobot citra float16)
info.json               angka evaluasi yang ditampilkan di Overview
gambar/                 gambar contoh untuk halaman Citra
Dockerfile, nginx.conf  untuk menjalankannya sebagai container
```

## Menjalankan sendiri

Dashboard ini cukup dijalankan dengan server file statis biasa, misalnya:

```
python -m http.server 8000
```

Setelah itu buka http://localhost:8000.

Bisa juga dengan Docker:

```
docker build -t web-modul6 .
docker run -p 8080:80 web-modul6
```

Setelah itu buka http://localhost:8080.
