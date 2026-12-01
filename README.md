# PALMTWIN — Simulasi Sistem & 3D Digital Twin Pengolahan Kelapa Sawit (TBS → CPO)

Aplikasi simulasi sistem berbasis web interaktif untuk mata kuliah **Pemodelan Sistem (Teknik Industri)** yang memodelkan aliran proses pengolahan **Tandan Buah Segar (TBS) menjadi Crude Palm Oil (CPO)** dengan fokus pada **kinerja 8 unit mesin industri**.

## Fitur Utama
- **3D Plant Floor Interaktif (GLB-Style Three.js):** Visualisasi 3D pabrik kelapa sawit dari *Loading Ramp*, *Horizontal Sterilizer* (dengan partikel uap 3 bar), *Hoisting Crane*, *Rotary Drum Thresher*, *Digester*, *Twin Screw Press*, *Vibrating Screen*, hingga *Continuous Settling Tank (CST) & Tangki CPO*.
- **Simulasi "Kalau Begini Maka Begini" (*What-If Analysis*):**
  - Peningkatan laju input produksi TBS ($\lambda$ dari 15 hingga 65 Ton/jam) untuk mendeteksi pergeseran *bottleneck* ($\rho = \lambda / \mu$).
  - Kenaikan jam kerja harian ($H$ dari 8 hingga 24 jam/hari) beserta dampaknya terhadap *thermal fatigue*, penurunan *MTBF/Availability*, dan kenaikan kadar *FFA*.
  - Pengaturan kecepatan RPM / tekanan *Twin Screw Press* (75%–130%) terhadap konsumsi daya kW dan *oil losses*.
  - Simulasi gangguan mendadak (*Inject Machine Breakdown*) pada mesin kritis untuk mengamati efek antrean WIP.
- **Pencatat Eksperimen & Ekspor CSV:** Bandingkan beberapa skenario simulasi secara berdampingan dan unduh datanya ke format `.csv` untuk laporan kuliah.

## Struktur File
```text
pks-cpo-machine-simulation/
├── index.html      # Struktur dashboard, kontrol skenario, dan tab analisis
├── style.css       # Desain antarmuka responsif (desktop & mobile)
├── scene3d.js      # Engine visualisasi 3D pabrik PKS & animasi aliran material
├── app.js          # Model matematis antrean, OEE, keandalan mesin, & grafik
└── README.md       # Dokumentasi proyek
```

## Cara Pasang ke GitHub Pages
1. Buat repository baru di GitHub (misalnya `simulasi-mesin-pks-cpo`).
2. Upload seluruh file (`index.html`, `style.css`, `scene3d.js`, `app.js`, `README.md`) langsung ke bagian **root** repository (pastikan seluruh nama file menggunakan **huruf kecil** persis seperti aslinya).
3. Masuk ke menu **Settings → Pages**.
4. Pada bagian **Build and deployment**, pilih **Deploy from a branch**, lalu pilih branch **`main`** dan folder **`/ (root)`**, kemudian klik **Save**.
5. Tunggu 1–2 menit hingga indikator hijau muncul dan buka tautan GitHub Pages Anda.
