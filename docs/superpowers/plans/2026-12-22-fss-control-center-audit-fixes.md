# FSS Control Center Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Perbaiki temuan audit FSS Control Center dari yang paling berisiko sampai kosmetik, tanpa menghilangkan fitur yang sudah berjalan.

**Architecture:** Perbaikan dilakukan bertahap: batas upload dan pengamanan data dulu, lalu efisiensi backend, lalu perbaikan UI/notifikasi/scroll. Backend tetap FastAPI, frontend tetap React, dan semua perubahan mengikuti pola file yang sudah ada. Tidak ada framework atau dependency baru.

**Tech Stack:** Python FastAPI, openpyxl, pandas, xlwings, pytest, React 19, TypeScript, Vite.

**Spec:** Audit findings 2026-12-22 (laporan audit di percakapan; dokumen ini adalah rencana eksekusinya).

## Global Constraints

- Jangan ubah kode sebelum rencana disetujui pengguna.
- Jangan push atau upload perubahan ke GitHub. Commit hanya lokal.
- Pertahankan semua fitur yang sudah bekerja: Build Data FSS, Update Schedule DATA, Tanpa Rumus, riwayat Tanpa Rumus, dan pengaturan yang ada.
- Batas 100 MB hanya untuk Update Schedule. Batas 50 MB untuk Build FSS dan Tanpa Rumus tidak ikut diubah.
- Load yang diasumsikan: satu pengguna lokal di laptop Windows, sesekali 20 workbook besar.
- Jangan menambah dependency runtime baru untuk frontend. Gunakan library yang sudah terpasang.
- Simpan komentar lama yang tidak berkaitan dengan perubahan.
- Test backend memakai `pytest`; frontend diverifikasi dengan `npm run build` atau `npm run lint` dan pengecekan browser manual.
- Lingkungan test saat ini belum lengkap: TestClient membutuhkan `httpx2` di `.venv-build`, dan test Excel bisa memicu fatal exception Windows `0x800706ba`. Jalankan test yang ditargetkan; jangan mengklaim seluruh suite lulus sebelum lingkungan beres.

## Review Focus

1. File Update Schedule 100 MB harus diterima, file di atas 100 MB harus ditolak dengan pesan yang menyebut 100 MB, dan batas master diputuskan eksplisit.
2. User yang mengganti master atau daftar file saat review/build berjalan tidak boleh membuat preview lama mengizinkan file baru.
3. Workbook dengan baris judul sebelum header atau alias header rapat harus lolos validasi jika builder juga menerimanya.
4. Upload yang ditolak atau gagal diproses tidak boleh meninggalkan file sementara atau menahan seluruh isi di RAM.
5. Pada halaman panjang: error harus terlihat di dekat aksi, sukses selesai tidak menumpuk, pindah menu mulai dari atas, dan sidebar tetap bisa dipakai.

---

## Urutan Eksekusi

| Task | Prioritas | Isi | Alasan urutan |
|---|---|---|---|
| 1 | Krusial | Naikkan batas Update Schedule ke 100 MB | Permintaan eksplisit dan mengubah risiko memori |
| 2 | Krusial | Kunci pilihan file selama proses async | Mencegah update/build dengan file yang belum di-preview |
| 3 | Krusial | Streaming upload ke disk dan batas memori | 20 × 100 MB tidak boleh masuk RAM sekaligus |
| 4 | Krusial | Samakan validasi header FSS dengan builder | File valid tidak boleh ditolak frontend |
| 5 | Penting | Perbaiki status gagal dan notifikasi | User tidak boleh melihat sukses palsu atau error di luar layar |
| 6 | Penting | Reset scroll saat pindah halaman dan sidebar sticky | Navigasi halaman panjang |
| 7 | Penting | Kurangi re-render timer dan gantungkan polling health | Efisiensi selama proses Excel panjang |
| 8 | Penting | Offload kerja sync ke threadpool dan tambah log error | Backend tetap responsif dan masalah bisa dilacak |
| 9 | Penting | Preview FSS tanpa build penuh; baca Excel per sheet | Efisiensi Build FSS |
| 10 | Penting | Isi Dashboard dan Riwayat dari data nyata | Menghilangkan placeholder yang menyesatkan |
| 11 | Sedang | Samakan base URL API, download URL, dan pemuatan Tanpa Rumus | Stabilitas deployment dan UI |
| 12 | Biasa | Rapikan font, bahasa, timestamp, dan hapus kode mati | Polish dan lean |

---

### Task 1: Naikkan batas Update Schedule ke 100 MB

**Files:**
- Modify: `be/app/routers/schedule.py:20-31`
- Modify: `fe/src/pages/UpdateSCHDataPage.tsx:306`
- Test: `be/test/test_schedule_flexible_api.py`

**Interfaces:**
- Consumes: `_read_upload` dan `_check_schedule_count` yang sudah ada.
- Produces: `MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024`; pesan `413` berisi `"ukuran file melebihi batas 100 MB."`; label UI `"XLSX/XLSM · Maksimal 100 MB per file"`.

- [ ] **Step 1: Tambah test batas 100 MB**

Di `be/test/test_schedule_flexible_api.py`, tambah test:

```python
def test_schedule_upload_limit_is_100_mb(monkeypatch):
    from app.routers import schedule

    assert schedule.MAX_FILE_SIZE_BYTES == 100 * 1024 * 1024
    monkeypatch.setattr(schedule, "MAX_FILE_SIZE_BYTES", 16)
    client = _client()
    mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    response = client.post(
        "/api/schedule/validate",
        files=[("schedule_files", ("besar.xlsx", b"x" * 17, mime))],
    )
    assert response.status_code == 413
    assert "melebihi batas 100 MB" in response.json()["detail"]
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `..\.venv-build\Scripts\python.exe -m pytest test/test_schedule_flexible_api.py::test_schedule_upload_limit_is_100_mb -q` dari folder `be`.

Expected: FAIL karena konstanta masih 50 MB atau pesan masih 50 MB.

- [ ] **Step 3: Ubah konstanta dan pesan di router**

Di `be/app/routers/schedule.py`, ubah `MAX_FILE_SIZE_BYTES` menjadi `100 * 1024 * 1024`, dan ubah pesan `413` menjadi menyebut 100 MB. Jangan ubah file `main.py`, `fss_builder.py`, atau `tanpa_rumus.py`.

Catatan: konstanta ini juga dipakai untuk master file. Konfirmasi ke pengguna apakah master juga boleh 100 MB; jika tidak, pisahkan konstanta master di task ini sebelum eksekusi.

- [ ] **Step 4: Ubah label UI**

Di `fe/src/pages/UpdateSCHDataPage.tsx:306`, ubah teks menjadi `XLSX/XLSM · Maksimal 100 MB per file`. Tidak perlu validasi ukuran di client karena server tetap sumber kebenaran.

- [ ] **Step 5: Verifikasi**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_schedule_flexible_api.py -q`

Run dari `fe`: `npm run build`

Expected: test lulus; build frontend lulus.

- [ ] **Step 6: Commit lokal**

```bash
git add be/app/routers/schedule.py fe/src/pages/UpdateSCHDataPage.tsx be/test/test_schedule_flexible_api.py
git commit -m "fix: raise Update Schedule upload limit to 100 MB"
```

---

### Task 2: Kunci pilihan file selama proses async

**Files:**
- Modify: `fe/src/pages/UpdateSCHDataPage.tsx:71-86,266-299`
- Modify: `fe/src/pages/BuildFSSPage.tsx:81-159,375-395,434-484`

**Interfaces:**
- Consumes: state `isReviewing`, `isUpdating`, `isValidating`, `isBuilding`, `isPreviewing` yang sudah ada.
- Produces: semua handler perubahan file berhenti saat sibuk; input file, dropzone, tombol hapus, dan tombol kosongkan nonaktif saat sibuk.

- [ ] **Step 1: Kunci Update Schedule**

Di `UpdateSCHDataPage.tsx`, buat pemeriksaan `isReviewing || isUpdating` di awal `handleMasterChange` dan `handleScheduleFilesChange`. Tambahkan `disabled={isReviewing || isUpdating}` pada kedua input file di baris 267-271 dan 294-299. Pastikan `removeFile` juga menolak saat sibuk.

- [ ] **Step 2: Kunci Build FSS**

Di `BuildFSSPage.tsx`, buat `isBusy = isValidating || isBuilding || isPreviewing`. Tambahkan `disabled={isBusy}` pada input file, tombol pilih file, tombol hapus, tombol kosongkan, dan tombol kembali. Guard `handleSelectedFiles`, `handleDrop`, `removeFile`, dan `clearFiles` dengan `if (isBusy) return`. Dropzone tidak boleh memproses drop saat sibuk.

- [ ] **Step 3: Cek manual race**

Jalankan frontend dan backend, lalu:
1. Pilih file valid di Build, klik Lanjut ke Preview, dan saat masih memeriksa coba tambah/hapus file. Semua kontrol harus nonaktif dan daftar file tidak berubah.
2. Di Update Schedule, mulai Tinjau Pilihan dengan beberapa file, lalu coba ganti master atau pilih file baru. Semua kontrol harus nonaktif sampai selesai.

Expected: pilihan tidak bisa berubah selama request berjalan.

- [ ] **Step 4: Verifikasi build/lint**

Run dari `fe`: `npm run build` lalu `npm run lint`.

Expected: tidak ada error TypeScript atau lint baru.

- [ ] **Step 5: Commit lokal**

```bash
git add fe/src/pages/UpdateSCHDataPage.tsx fe/src/pages/BuildFSSPage.tsx
git commit -m "fix: lock file selection during async processing"
```

---

### Task 3: Streaming upload ke disk dan batas memori

**Files:**
- Create: `be/app/services/upload_storage.py`
- Modify: `be/app/routers/schedule.py`
- Modify: `be/app/services/sch_validator.py:177-188`
- Modify: `be/app/services/sch_reconciliation.py:500-550,809`
- Modify: `be/app/services/sch_writer.py:853`
- Modify: `be/app/main.py:692-705`
- Modify: `be/app/services/fss_builder.py:187-230,299-321`
- Modify: `launcher/main.py:60-85`
- Test: `be/test/test_upload_storage.py` (baru), `be/test/test_schedule_flexible_api.py`

**Interfaces:**
- Consumes: `UploadFile` FastAPI dan signature service yang ada.
- Produces:
  - `copy_stream_limited(source: BinaryIO, destination: Path, max_bytes: int, chunk_size: int = 1024 * 1024) -> int`
  - `async def save_upload_to_temp(upload: UploadFile, destination: Path, max_bytes: int) -> Path`
  - Service schedule menerima `Path | bytes` supaya test lama tetap bisa memakai bytes.
  - `build_fss` menerima `list[tuple[str, Path | bytes]]`.

- [ ] **Step 1: Tulis test helper streaming**

Buat `be/test/test_upload_storage.py`:

```python
from io import BytesIO
from pathlib import Path
import pytest

from app.services.upload_storage import copy_stream_limited


def test_copy_stream_limited_copies_exact_limit(tmp_path: Path):
    destination = tmp_path / "input.xlsx"
    written = copy_stream_limited(BytesIO(b"abcd"), destination, max_bytes=4)
    assert written == 4
    assert destination.read_bytes() == b"abcd"


def test_copy_stream_limited_rejects_and_removes_partial(tmp_path: Path):
    destination = tmp_path / "input.xlsx"
    with pytest.raises(ValueError, match="melebihi batas"):
        copy_stream_limited(BytesIO(b"abcde"), destination, max_bytes=4)
    assert not destination.exists()
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_upload_storage.py -q`

Expected: FAIL karena modul belum ada.

- [ ] **Step 3: Implementasi helper streaming**

Buat `be/app/services/upload_storage.py` dengan `copy_stream_limited` dan wrapper async `save_upload_to_temp`. Helper membaca per chunk 1 MB, menulis ke path tujuan, menghapus file jika melewati batas atau gagal, dan memakai pesan error `"<filename>: ukuran file melebihi batas <label>."` yang diteruskan pemanggil.

- [ ] **Step 4: Pakai helper di Update Schedule**

Di `schedule.py`, ganti `_read_upload` menjadi penyimpanan ke `TemporaryDirectory` per request. `validate` memproses satu file lalu menghapusnya; `preview` menyimpan master dan semua schedule ke disk, tetapi service membaca satu schedule pada satu waktu; `update` sama. Ubah service schedule agar `load_workbook`/`ZipFile` bisa menerima `Path` untuk input, bukan `BytesIO(content)` yang memuat semuanya sekaligus. Pastikan folder sementara selalu dihapus di `finally`.

- [ ] **Step 5: Pakai helper di Build FSS build endpoint**

Di `main.py`, ganti `content = await file.read()` pada `build_fss_endpoint` dengan penyimpanan per file ke temp path memakai batas `MAX_FILE_SIZE_BYTES` 50 MB. `build_fss` membaca file satu per satu dari path. Jangan membaca semua bytes ke list `uploaded_files`.

- [ ] **Step 6: Stream proxy launcher**

Di `launcher/main.py`, ubah `_proxy` agar membaca body per chunk 1 MB dan mengirim langsung ke `HTTPConnection` alih-alih `self.rfile.read(length)`. Untuk request dengan `Content-Length` 0/tanpa body, perilaku lama dipertahankan. Jika `Content-Length` tidak ada pada request ber-body, kembalikan `411 Length Required` agar tidak membaca tanpa batas.

- [ ] **Step 7: Verifikasi**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_upload_storage.py test/test_schedule_flexible_api.py -q`

Expected: semua test lulus. Cek manual bahwa satu request Update Schedule dengan beberapa file tetap berhasil dan folder temp tidak tersisa setelah selesai/gagal.

- [ ] **Step 8: Commit lokal**

```bash
git add be/app/services/upload_storage.py be/app/routers/schedule.py be/app/services/sch_validator.py be/app/services/sch_reconciliation.py be/app/services/sch_writer.py be/app/main.py be/app/services/fss_builder.py launcher/main.py be/test/test_upload_storage.py be/test/test_schedule_flexible_api.py
git commit -m "fix: stream uploads to disk with bounded memory"
```

---

### Task 4: Samakan validasi header FSS dengan builder

**Files:**
- Modify: `be/app/services/fss_builder.py`
- Modify: `be/app/main.py:56-236,276-472`
- Test: `be/test/test_fss_validation_parity.py` (baru)

**Interfaces:**
- Consumes: `_map_header`, `_find_header`, `_normal_header`, `HEADER_ALIASES`, dan `HEADER_SCAN_LIMIT` di `fss_builder.py`.
- Produces: `validate_fss_upload(filename: str, raw: bytes | Path) -> dict[str, Any]` di `fss_builder.py`; endpoint `/api/fss/validate` memakai fungsi ini.

- [ ] **Step 1: Tulis test paritas validasi dan build**

Buat `be/test/test_fss_validation_parity.py` dengan fixture workbook yang punya baris judul di baris 1 dan header FSS di baris 5. Header memakai alias rapat seperti `VendorCode` atau `RecvArea`. Test memanggil endpoint `/api/fss/validate` dan `build_fss`, lalu memastikan keduanya menerima file yang sama. Tambah juga kasus kolom tambahan yang tidak dikenal: validator harus memberi warning, bukan menolak, selama kolom wajib ada.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_fss_validation_parity.py -q`

Expected: FAIL karena validator lama menolak baris judul/alias rapat/kolom tambahan.

- [ ] **Step 3: Pindahkan aturan header ke builder**

Di `fss_builder.py`, tambah `validate_fss_upload` yang memakai scanner header, alias, aturan kolom wajib, dan aturan kolom tak dikenal yang sama dengan `_read_input`. Kembalikan field yang sudah dipakai frontend: `valid`, `format`, `size_bytes`, `detected_type`, `column_count`, `missing_columns`, `unknown_headers`, `duplicate_headers`, `row_preview`, `header_row`, `header_sheet`, `sheets`, `message`, `warnings`.

- [ ] **Step 4: Ganti logika validator di main.py**

Di `main.py`, hapus `HEADER_ALIASES`, `canonicalize_header`, dan `inspect_fss_header` jika sudah tidak dipakai. Endpoint `/api/fss/validate` tetap menangani ekstensi, ukuran, file kosong, dan format TSV/Excel, tetapi pemeriksaan header diserahkan ke `validate_fss_upload`.

- [ ] **Step 5: Verifikasi**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_fss_validation_parity.py test/test_fss_builder.py -q`

Expected: semua lulus.

- [ ] **Step 6: Commit lokal**

```bash
git add be/app/services/fss_builder.py be/app/main.py be/test/test_fss_validation_parity.py
git commit -m "fix: use one FSS header rule for validation and build"
```

---

### Task 5: Perbaiki status gagal dan notifikasi

**Files:**
- Modify: `fe/src/pages/UpdateSCHDataPage.tsx:116-148,334-345`
- Modify: `fe/src/services/taskStatus.ts:76-124`
- Modify: `fe/src/pages/TanpaRumusPage.tsx:641`
- Modify: `fe/src/App.css:1-40`

**Interfaces:**
- Consumes: `startAppTask`, `TaskHandle.complete`, `TaskHandle.fail`, dan `dismissAppTask`.
- Produces: `AUTO_DISMISS_MS = 6000`; completed task otomatis ditutup setelah 6 detik; failed tetap sampai ditutup manual.

- [ ] **Step 1: Ganti status gagal menjadi `task.fail`**

Di `UpdateSCHDataPage.tsx`, tiga cabang gagal (validasi struktur, rekonsiliasi, master ambigu) memanggil `task.fail(...)` dengan pesan singkat. `task.complete` hanya dipanggil saat semua siap.

- [ ] **Step 2: Tambah auto-dismiss completed**

Di `taskStatus.ts`, setelah `publishHistory(completedTask)` jadwalkan `window.setTimeout(() => dismissAppTask(id), AUTO_DISMISS_MS)`. Jangan auto-dismiss `failed`. Tidak perlu timer baru di `App.tsx`.

- [ ] **Step 3: Pastikan error terlihat**

Di `UpdateSCHDataPage.tsx`, beri `ref` pada alert error/sukses. Saat `error` atau `success` berubah, panggil `scrollIntoView({ block: 'nearest' })` pada elemen alert. Di `TanpaRumusPage.tsx:641`, gunakan `role="alert"` untuk `error`/`warning` dan `role="status"` untuk info/sukses.

- [ ] **Step 4: Cek manual**

1. Jalankan review yang gagal; banner harus merah dan tetap ada sampai ditutup.
2. Jalankan proses sukses; banner hijau hilang sekitar 6 detik, riwayat tetap tersimpan.
3. Klik update gagal di bagian bawah halaman; pesan error harus terlihat tanpa perlu scroll manual jauh ke atas.

- [ ] **Step 5: Verifikasi build**

Run dari `fe`: `npm run build`

- [ ] **Step 6: Commit lokal**

```bash
git add fe/src/pages/UpdateSCHDataPage.tsx fe/src/services/taskStatus.ts fe/src/pages/TanpaRumusPage.tsx fe/src/App.css
git commit -m "fix: show failed tasks correctly and reduce notification clutter"
```

---

### Task 6: Reset scroll saat pindah halaman dan sidebar sticky

**Files:**
- Modify: `fe/src/App.tsx:323-331`
- Modify: `fe/src/App.css:66-75`

**Interfaces:**
- Consumes: `navigateToPage(page: PageKey)` yang sudah ada.
- Produces: setiap navigasi memanggil `window.scrollTo({ top: 0, left: 0 })`; sidebar tetap terlihat saat halaman panjang di-scroll.

- [ ] **Step 1: Tambah reset scroll**

Di `App.tsx`, panggil `window.scrollTo({ top: 0, left: 0 })` di dalam `navigateToPage` setelah `setActivePage(page)`. Jangan reset state halaman lain supaya form dan proses yang berjalan tidak hilang.

- [ ] **Step 2: Buat sidebar sticky**

Di `App.css`, ubah `.sidebar` menjadi `position: sticky; top: 0; align-self: flex-start; height: 100vh; overflow-y: auto;` sambil mempertahankan lebar dan gaya yang ada.

- [ ] **Step 3: Cek manual**

1. Scroll ke bawah halaman Tanpa Rumus, lalu klik Build Data FSS. Halaman harus mulai dari atas.
2. Di halaman Update Schedule yang panjang, scroll ke bawah. Menu sidebar harus tetap terlihat dan bisa diklik.

- [ ] **Step 4: Verifikasi build**

Run dari `fe`: `npm run build`

- [ ] **Step 5: Commit lokal**

```bash
git add fe/src/App.tsx fe/src/App.css
git commit -m "fix: reset page scroll and keep sidebar visible"
```

---

### Task 7: Kurangi re-render timer dan gantungkan polling health

**Files:**
- Create: `fe/src/components/GlobalTaskList.tsx`
- Create: `fe/src/components/ElapsedDuration.tsx`
- Modify: `fe/src/App.tsx:319-360,384-416`
- Modify: `fe/src/pages/TanpaRumusPage.tsx:101-134,640-703`
- Modify: `fe/src/services/api.ts:74-85`

**Interfaces:**
- Consumes: `subscribeTaskStatus`, `getTaskStatusSnapshot`, `formatTaskDuration` yang sudah ada.
- Produces:
  - `GlobalTaskList()` tanpa props; memiliki state jam sendiri dan interval 1 detik hanya saat ada task running.
  - `ElapsedDuration({ startedAt, active }: { startedAt: number; active: boolean })`.
  - `getBackendHealth(signal?: AbortSignal): Promise<BackendHealth | null>`.

- [ ] **Step 1: Pindahkan clock task ke komponen kecil**

Buat `GlobalTaskList.tsx` berisi daftar banner dan state `clockNow`. Hapus state `tasks`, `hasRunningTasks`, `clockNow`, dan efek interval 500 ms dari `App.tsx`. Render `<GlobalTaskList />` di posisi yang sama.

- [ ] **Step 2: Pisahkan timer elapsed Tanpa Rumus**

Buat `ElapsedDuration.tsx` yang menghitung durasi dari `startedAt` dengan interval 1 detik ketika `active`. Ganti `reviewElapsed` dan `processElapsed` state di `TanpaRumusPage.tsx` dengan komponen ini di tombol dan panel status.

- [ ] **Step 3: Perbaiki polling health**

Di `api.ts`, tambah parameter opsional `signal` ke `getBackendHealth` dan teruskan ke `fetch`. Di `App.tsx`, gunakan `AbortSignal.timeout(3000)` dan jadwalkan pengecekan berikutnya 5 detik setelah request selesai, bukan interval tetap. Jangan biarkan dua request health berjalan bersamaan.

- [ ] **Step 4: Verifikasi**

Run dari `fe`: `npm run build` lalu `npm run lint`.

Cek manual: mulai proses Tanpa Rumus atau Build, buka Performance/React DevTools bila ada, pastikan hanya banner/status kecil yang berubah tiap detik. Matikan backend sementara; status harus berubah offline dalam sekitar 3 detik.

- [ ] **Step 5: Commit lokal**

```bash
git add fe/src/components/GlobalTaskList.tsx fe/src/components/ElapsedDuration.tsx fe/src/App.tsx fe/src/pages/TanpaRumusPage.tsx fe/src/services/api.ts
git commit -m "perf: isolate task timers and bound health polling"
```

---

### Task 8: Offload kerja sync ke threadpool dan tambah log error

**Files:**
- Modify: `be/app/routers/schedule.py:62-115`
- Modify: `be/app/main.py:276-472,531-578,659-666,672-710,754-770`
- Test: `be/test/test_schedule_flexible_api.py`, `be/test/test_fss_validation_parity.py`

**Interfaces:**
- Consumes: `run_in_threadpool` dari `starlette.concurrency`; pola di `be/app/routers/tanpa_rumus.py:89,125,179`.
- Produces: handler async tidak memanggil parsing Excel sync langsung di event loop; catch `Exception` FSS mencatat `logger.exception`.

- [ ] **Step 1: Bungkus validasi dan preview schedule**

Di `schedule.py`, panggil `await run_in_threadpool(inspect_sch_workbook, ...)` untuk tiap file validate, dan `await run_in_threadpool(preview_schedule_reconciliation, ...)` untuk preview. Pertahankan urutan hasil dan pesan error.

- [ ] **Step 2: Bungkus validasi/preview/build FSS**

Di `main.py`, bungkus `load_workbook`/`inspect` pada validate, `build_fss` pada preview/build, dan operasi Excel sync lain dengan `run_in_threadpool`. Jangan memindahkan pembacaan upload streaming ke threadpool jika sudah async.

- [ ] **Step 3: Tambah logger**

Di `main.py`, import `logging` dan buat `logger = logging.getLogger("fss.main")`. Di catch `Exception` pada validate, preview, dan build, panggil `logger.exception("...")` sebelum mengembalikan pesan generik. Pertahankan pesan user yang ramah.

- [ ] **Step 4: Verifikasi**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_schedule_flexible_api.py test/test_fss_validation_parity.py -q`

Cek manual: saat preview berjalan, `/api/health` tetap merespons.

- [ ] **Step 5: Commit lokal**

```bash
git add be/app/routers/schedule.py be/app/main.py be/test/test_schedule_flexible_api.py be/test/test_fss_validation_parity.py
git commit -m "perf: offload Excel work and log FSS failures"
```

---

### Task 9: Preview FSS tanpa build penuh dan baca Excel per sheet

**Files:**
- Modify: `be/app/services/fss_builder.py:105-230,299-443`
- Modify: `be/app/main.py:531-578`
- Test: `be/test/test_fss_builder.py`

**Interfaces:**
- Consumes: `ParsedInput`, `_read_input`, `_rows_to_frame_data`.
- Produces: `preview_fss(files: list[tuple[str, bytes | Path]], release_date: str) -> dict[str, Any]`; `_read_excel` hanya membaca penuh sheet yang dipilih setelah header ditemukan.

- [ ] **Step 1: Tulis test preview tidak menulis workbook**

Di `be/test/test_fss_builder.py`, tambah test yang memanggil `preview_fss` dengan fixture Firm + Forecast dan memastikan hasil berisi `columns`, maksimal 5 baris Firm, maksimal 5 baris Forecast, serta jumlah baris. Monkeypatch `Workbook.save` agar raise jika dipanggil; test harus lulus.

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_fss_builder.py -k preview -q`

Expected: FAIL karena `preview_fss` belum ada.

- [ ] **Step 3: Implementasi preview ringan**

Di `fss_builder.py`, tambah `preview_fss` yang memakai parser input, pengurutan/filter yang sama, lalu mengambil sampel 5 baris Firm dan 5 baris Forecast tanpa membuat `Workbook`. `main.py` `/api/fss/preview` memanggil fungsi ini, bukan `build_fss` + reload.

- [ ] **Step 4: Optimalkan `_read_excel`**

Ubah `_read_excel` agar untuk setiap sheet hanya membaca 30 baris awal untuk mencari kandidat header, lalu membaca sisa baris hanya untuk sheet kandidat terbaik. Jangan mengubah aturan pemilihan sheet dengan jumlah baris terbanyak. Tambah test fungsional untuk workbook dengan sheet sampah besar dan sheet tabel valid.

- [ ] **Step 5: Verifikasi**

Run dari `be`: `..\.venv-build\Scripts\python.exe -m pytest test/test_fss_builder.py test/test_fss_validation_parity.py -q`

Expected: semua lulus.

- [ ] **Step 6: Commit lokal**

```bash
git add be/app/services/fss_builder.py be/app/main.py be/test/test_fss_builder.py
git commit -m "perf: add lightweight FSS preview and stream sheet reads"
```

---

### Task 10: Isi Dashboard dan Riwayat dari data nyata

**Files:**
- Modify: `fe/src/pages/HistoryPage.tsx`
- Modify: `fe/src/App.tsx:35-53,98-254`
- Modify: `fe/src/services/taskStatus.ts` (hanya jika perlu tipe/format)
- Modify: `fe/src/App.css` (pakai gaya `.history-*` yang sudah ada bila cocok)

**Interfaces:**
- Consumes: `subscribeTaskStatus`, `getTaskHistorySnapshot`, tipe `AppTask`.
- Produces: `HistoryPage` menampilkan daftar `AppTask` dari localStorage; Dashboard menampilkan proses terakhir dan maksimal 5 aktivitas terbaru.

- [ ] **Step 1: Tampilkan riwayat nyata**

Di `HistoryPage.tsx`, gunakan `useSyncExternalStore(subscribeTaskStatus, getTaskHistorySnapshot, getTaskHistorySnapshot)`. Tampilkan status, nama fitur, pesan, waktu mulai, dan durasi. Tampilkan empty state hanya jika daftar kosong. Format tanggal memakai `Intl.DateTimeFormat('id-ID')`.

- [ ] **Step 2: Dashboard memakai sumber yang sama**

Di `App.tsx`, buat `DashboardPage` membaca riwayat tugas yang sama. Isi kartu "Master FSS terakhir" dari task Build Data FSS terakhir yang sukses, isi "Proses terakhir" dari task terbaru, dan tampilkan maksimal 5 item di panel Aktivitas terbaru.

- [ ] **Step 3: Cek manual**

1. Sebelum ada proses, Dashboard dan Riwayat menampilkan empty state.
2. Jalankan Build FSS atau Tanpa Rumus sampai selesai, lalu buka Dashboard dan Riwayat. Kedua halaman harus menampilkan proses tersebut setelah reload.

- [ ] **Step 4: Verifikasi build**

Run dari `fe`: `npm run build`

- [ ] **Step 5: Commit lokal**

```bash
git add fe/src/pages/HistoryPage.tsx fe/src/App.tsx fe/src/services/taskStatus.ts fe/src/App.css
git commit -m "feat: show real task history on dashboard and history page"
```

---

### Task 11: Samakan base URL API, amankan download, dan pemuatan Tanpa Rumus

**Files:**
- Modify: `fe/src/services/api.ts:63`
- Modify: `fe/src/services/UpdateSchApi.ts:98`
- Modify: `fe/src/pages/BuildFSSPage.tsx:198-208`
- Modify: `fe/src/pages/TanpaRumusPage.tsx:164-181`

**Interfaces:**
- Consumes: `import.meta.env.VITE_API_BASE_URL`.
- Produces: `export const API_BASE_URL` di `api.ts`; `UpdateSchApi.ts` mengimpor konstanta yang sama; semua service memakai env atau default `http://127.0.0.1:8000`.

- [ ] **Step 1: Satukan base URL**

Di `api.ts`, ubah konstanta menjadi `export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')`. Hapus konstanta duplikat di `UpdateSchApi.ts` dan impor dari `api.ts`.

- [ ] **Step 2: Samakan revoke URL download**

Di `BuildFSSPage.tsx`, ganti `URL.revokeObjectURL(url)` langsung menjadi `window.setTimeout(() => URL.revokeObjectURL(url), 30_000)`, sama seperti `TanpaRumusPage.tsx:70-79`.

- [ ] **Step 3: Pisahkan pemuatan kelompok dan riwayat**

Di `TanpaRumusPage.tsx`, ganti `Promise.all` dengan dua pemanggilan terpisah. Kegagalan riwayat hanya menampilkan pesan error di panel riwayat; daftar kelompok tetap dimuat. `groupsLoading` dan `historyLoading` selesai sendiri-sendiri.

- [ ] **Step 4: Verifikasi**

Run dari `fe`: `npm run build` dan `npm run lint`.

Cek manual: build FSS dengan file besar, pastikan unduhan selesai sebelum URL dicabut. Matikan sementara endpoint riwayat (atau ubah URL test) dan pastikan kelompok tetap tampil.

- [ ] **Step 5: Commit lokal**

```bash
git add fe/src/services/api.ts fe/src/services/UpdateSchApi.ts fe/src/pages/BuildFSSPage.tsx fe/src/pages/TanpaRumusPage.tsx
git commit -m "fix: share API base URL and harden frontend loading"
```

---

### Task 12: Rapikan UI kecil dan hapus kode mati

**Files:**
- Modify: `fe/index.html:2,9`
- Modify: `fe/src/App.css` (ukuran font dan gaya terkait)
- Modify: `fe/src/pages/UpdateSCHDataPage.css:48,58`
- Modify: `fe/src/pages/TanpaRumusPage.css:107,134,192,351`
- Modify: `fe/src/pages/TanpaRumusPage.tsx:732`
- Modify: `fe/src/App.tsx:257-303,425-427`
- Delete: `fe/src/pages/UpdateSchedulePage.tsx`

**Interfaces:**
- Consumes: class CSS yang sudah ada.
- Produces: `lang="id"`, teks isi minimal 12px, timestamp riwayat terformat, tanpa `PlaceholderPage` dan re-export lama.

- [ ] **Step 1: Perbaiki bahasa dan font eksternal**

Di `fe/index.html`, ubah `lang="en"` menjadi `lang="id"`. Ganti link Google Fonts dengan system font stack atau font lokal yang sudah ada; jangan menambah request jaringan baru saat aplikasi offline. Jika tetap ingin Poppins, simpan file font di aset lokal dan pakai `@font-face`.

- [ ] **Step 2: Naikkan ukuran font terkecil**

Naikkan teks isi dari 9–10px menjadi minimal 12px dan teks meta menjadi minimal 11px pada selector yang disebut di daftar file. Jangan ubah layout grid atau breakpoint.

- [ ] **Step 3: Format timestamp riwayat**

Di `TanpaRumusPage.tsx:732`, format `run.createdAt` dengan `Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })`. Tangani nilai kosong dengan aman.

- [ ] **Step 4: Hapus kode mati**

Hapus `PlaceholderPage` dan cabang fallback di `App.tsx:257-303,425-427`. Hapus `fe/src/pages/UpdateSchedulePage.tsx` setelah memastikan tidak ada import di seluruh repo.

- [ ] **Step 5: Verifikasi**

Run dari `fe`: `npm run build` dan `npm run lint`.

Cek manual di browser pada zoom 100%: teks tetap terbaca, tidak ada horizontal overflow baru, dan riwayat Tanpa Rumus menampilkan tanggal lokal.

- [ ] **Step 6: Commit lokal**

```bash
git add fe/index.html fe/src/App.css fe/src/pages/UpdateSCHDataPage.css fe/src/pages/TanpaRumusPage.css fe/src/pages/TanpaRumusPage.tsx fe/src/App.tsx
git rm fe/src/pages/UpdateSchedulePage.tsx
git commit -m "chore: polish UI text and remove dead page code"
```

---

## Final Verification

- [ ] Jalankan test backend yang ditargetkan setelah lingkungan test siap:
  - `be/test/test_schedule_flexible_api.py`
  - `be/test/test_upload_storage.py`
  - `be/test/test_fss_validation_parity.py`
  - `be/test/test_fss_builder.py`
  - test Tanpa Rumus yang tidak memanggil Excel bila memungkinkan
- [ ] Jalankan `npm run build` dan `npm run lint` di `fe`.
- [ ] Uji manual alur utama:
  - Build FSS dengan file normal dan file dengan baris judul.
  - Update Schedule dengan file kecil, file mendekati 100 MB, dan file di atas 100 MB.
  - Tanpa Rumus dengan kelompok dan riwayat.
  - Pindah halaman setelah scroll, notifikasi sukses/gagal, dan sidebar di halaman panjang.
- [ ] Pastikan tidak ada file sementara upload tertinggal.
- [ ] Jangan push ke GitHub.
