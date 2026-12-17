# HematMenu
Aplikasi optimasi menu harian berdasarkan target kalori dan anggaran dengan algoritma greedy.

## Instalasi
Butuh Node.js 18+.
```
npm install
npm start
```
Buka http://localhost:3000. Database SQLite dan data contoh dibuat otomatis.

## Algoritma (CPMK-1)
1. Skor dinormalisasi (dibagi nilai maksimum):
   - Hemat: `(kalori/harga) / maks`
   - Seimbang: `0,5 x normal(kalori/harga) + 0,5 x normal(protein/harga)`
2. Urutkan makanan dari skor tertinggi.
3. Ambil satu item pokok, lauk, dan sayur.
4. Tambah item skor tertinggi yang layak sampai target tercapai.

Batasan: harga <= anggaran, kalori <= 110% target, maks 2 porsi per makanan, ada batas porsi per kategori.
Greedy cepat, tetapi tidak menjamin solusi paling optimal.

## Teknologi (CPMK-2)
Sequelize ORM (query, transaksi), async/await dan Promise.all, baca/tulis file `data/riwayat.log`, EJS dengan layout.ejs.
Kode dibuat dengan bantuan AI (Claude).

## Diagram class
```mermaid
classDiagram
  class GreedyPlanner { target; anggaran; nama; skor(); bisaDiambil(); ambil(); susun() }
  GreedyPlanner <|-- HematPlanner
  GreedyPlanner <|-- SeimbangPlanner
```

## ERD
```mermaid
erDiagram
  Kategori ||--o{ Makanan : memiliki
  Makanan ||--o{ RencanaItem : ""
  Rencana ||--o{ RencanaItem : berisi
```

Catatan: harga dan nilai gizi adalah perkiraan contoh; cek ulang dengan sumber resmi (mis. TKPI).
