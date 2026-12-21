# RimbunID — Deteksi Kesehatan Tanaman Berbasis AI (Web & PWA)

**RimbunID** adalah aplikasi web dan Progressive Web App (PWA) untuk mendeteksi kesehatan serta penyakit tanaman dari foto menggunakan **Google Gemini AI** (`gemini-2.5-flash`). Aplikasi ini bersifat *responsive* (menyesuaikan layar HP, tablet, laptop, dan PC) serta mendukung penyimpanan riwayat analisis secara lokal di browser.

---

## Fitur Utama

- **Deteksi Foto Tanaman**:
  - **HP / Tablet**: Tombol *Ambil Foto dari Kamera* langsung membuka kamera perangkat, dan *Upload dari Galeri* membuka galeri foto.
  - **Laptop / PC**: Tombol *Ambil Foto dari Kamera* membuka live webcam di browser, dan *Upload dari Galeri* membuka file explorer.
- **Hasil Analisis Terstruktur**: Menampilkan nama tanaman, status (`Sehat` / `Perlu Perawatan` / `Kritis`), persentase kesehatan (`0–100%`), ringkasan, kemungkinan penyakit, penyebab, langkah penanganan, dan tips perawatan.
- **Riwayat Offline (IndexedDB)**: Menyimpan hasil scan beserta foto di browser pengguna dan dapat dibuka kembali kapan saja.
- **PWA (Progressive Web App)**: Dapat diinstal di HP maupun desktop serta mendukung *service worker caching* (Workbox).

---

## Struktur Proyek

Proyek ini menggunakan monorepo **pnpm workspace**:

```text
rimbunid-web/
├── apps/
│   ├── api/            # Backend Fastify 5 (validasi gambar, rate limit, cache, Gemini API)
│   └── web/            # Frontend React 19 + Vite + PWA + IndexedDB
├── packages/
│   └── shared/         # Skema validasi Zod & prompt bersama (@rimbunid/shared)
├── package.json
└── pnpm-workspace.yaml
```

---

## Prasyarat

- **Node.js** versi `>= 22`
- **pnpm** versi `12.x` (atau aktifkan via `corepack enable`)
- **Gemini API Key** dari [Google AI Studio](https://aistudio.google.com/)

---

## Cara Install

1. Clone repository atau masuk ke folder proyek:
   ```bash
   git clone https://github.com/Erlangga-Aditya/RimbunID.git
   cd RimbunID
   ```
2. Install seluruh dependensi monorepo:
   ```bash
   pnpm install
   ```

---

## Cara Setting API Key

1. Salin file contoh konfigurasi `apps/api/.env.example` menjadi `apps/api/.env`:
   - **Windows PowerShell**:
     ```powershell
     Copy-Item apps\api\.env.example apps\api\.env
     ```
   - **Linux / macOS / Git Bash**:
     ```bash
     cp apps/api/.env.example apps/api/.env
     ```
2. Buka `apps/api/.env` dan isi `GEMINI_API_KEY`:
   ```env
   NODE_ENV=development
   PORT=8787
   CORS_ORIGINS=http://localhost:5173,http://localhost:4321
   GEMINI_API_KEY=MASUKKAN_API_KEY_GEMINI_ANDA_DI_SINI
   GEMINI_MODEL=gemini-2.5-flash
   ```
   > **Catatan:** Pada `NODE_ENV=development`, jika `GEMINI_API_KEY` dikosongkan, API otomatis berjalan dalam **mode mock** untuk pengujian tanpa kuota AI. Pada `NODE_ENV=production`, `GEMINI_API_KEY` wajib diisi.

---

## Cara Menjalankan & Menggunakan

### 1. Mode Development (Disarankan untuk Pengembangan & Demo Lokal)
Jalankan API dan Web secara bersamaan:
```bash
pnpm dev
```
Buka browser ke alamat yang muncul di terminal (default: `http://localhost:5173/`).

### 2. Mode Produksi / Uji PWA (Service Worker & Install App)
Build seluruh paket terlebih dahulu:
```bash
pnpm build
```
Lalu jalankan di dua terminal terpisah:
- **Terminal 1 (Backend API)**:
  ```bash
  pnpm --filter @rimbunid/api start
  ```
- **Terminal 2 (Frontend PWA Preview)**:
  ```bash
  pnpm --filter @rimbunid/web preview
  ```
Buka URL yang muncul di Terminal 2 (umumnya `http://localhost:4173/`).

### 3. Alur Penggunaan Aplikasi
1. Pada halaman beranda (**Home**), pilih **Ambil Foto dari Kamera** atau **Upload dari Galeri**.
2. Periksa foto di halaman **Pratinjau Gambar**, lalu klik **Kirim** untuk memulai analisis AI.
3. Lihat hasil diagnosis di halaman **Hasil Analisis**, lalu klik ikon **Simpan** di kanan atas jika ingin menyimpannya ke riwayat.
4. Buka ikon **Riwayat** di halaman beranda untuk melihat atau menghapus hasil scan sebelumnya.

---

## Perintah Pengujian & Kualitas Kode

```bash
pnpm build       # Build shared, api, dan web (termasuk service worker PWA)
pnpm typecheck   # Cek tipe TypeScript di seluruh paket
pnpm lint        # Cek aturan ESLint di seluruh paket
pnpm test        # Jalankan seluruh unit & integration test (Vitest)
```
