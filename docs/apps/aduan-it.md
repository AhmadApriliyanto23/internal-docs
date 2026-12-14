# Dokumentasi Alur Bisnis & UML — Permintaan SIMRS RSAB

Dokumen ini memetakan **alur bisnis**, **halaman (Blade)**, dan **aksi tiap halaman menuju route/controller** pada aplikasi web.
Diagram ditulis dengan [Mermaid](https://mermaid.js.org) sehingga langsung ter-render di Gitea, GitHub, dan VS Code (ekstensi *Markdown Preview Mermaid Support*).

> Dipetakan dari kode di branch `feature/rest-api` (routes/web.php, app/Http/Controllers, resources/views).
> REST API `/api/v1` dirangkum di [bagian 9](#9-rest-api-v1-ringkas).

## Daftar isi
1. [Aktor & modul](#1-aktor--modul)
2. [Use case diagram](#2-use-case-diagram)
3. [Peta navigasi halaman](#3-peta-navigasi-halaman)
4. [Halaman → aksi → route](#4-halaman--aksi--route)
5. [Alur bisnis komplain (activity & state)](#5-alur-bisnis-komplain)
6. [Alur bisnis permintaan aplikasi/data](#6-alur-bisnis-permintaan-aplikasidata)
7. [Sequence diagram](#7-sequence-diagram)
8. [Class diagram (model & tabel)](#8-class-diagram-model--tabel)
9. [REST API v1 (ringkas)](#9-rest-api-v1-ringkas)
10. [Temuan saat pemetaan](#10-temuan-saat-pemetaan)

---

## 1. Aktor & modul

| Aktor | Keterangan | Login |
|---|---|---|
| **Pelapor / User unit** | Pegawai unit kerja yang membuat komplain hardware/jaringan atau permintaan aplikasi/data | Tidak (captcha) |
| **Teknisi** | User `is_teknisi = 1`. Menerima penugasan, memproses, menyelesaikan komplain | Ya (session) |
| **Admin IT** | User `is_teknisi = 0`. Menugaskan teknisi, mengelola permintaan, master data, tools | Ya (session) |
| **Sistem eksternal** | SMART v1 (DB `dbSmartv1`), S3 (file), SMTP (email), layanan Serenic | – |

| Modul | Halaman utama |
|---|---|
| Komplain hardware/jaringan | `form_komplain`, `Dashboard_user`, `admin/permintaan/index` (tab Komplain) |
| Permintaan aplikasi/data | `form`, `cek_status`, `admin/permintaan/index` (tab Permintaan) |
| Dashboard & laporan | `admin/permintaan/dashboard_komplain`, `admin/permintaan/LaporanKomplain`, `LaporanKomplainWebView` |
| Katalog aplikasi SIMRS | `list_aplikasi`, `admin/aplikasi/index` |
| Monitoring | `admin/monitoring_smartv1/index`, `admin/serenic/index` |
| Tools & master | `admin/tools/selesai_backdate`, `admin/user/index` |

---

## 2. Use case diagram

> Mermaid belum punya notasi use case resmi, jadi digambarkan dengan flowchart: **aktor** → **use case** (kapsul).

```mermaid
flowchart LR
    P(["👤 Pelapor / User unit"])
    T(["🛠️ Teknisi"])
    A(["👔 Admin IT"])

    subgraph Publik["Sistem — area publik (tanpa login)"]
        UC1(["Buat komplain"])
        UC2(["Lihat dashboard komplain"])
        UC3(["Selesaikan komplain sendiri"])
        UC4(["Beri rating & ulasan"])
        UC5(["Buat permintaan aplikasi/data"])
        UC6(["Cek status permintaan"])
        UC7(["Batalkan permintaan"])
        UC8(["Lihat katalog aplikasi"])
    end

    subgraph Admin["Sistem — area admin (login)"]
        UC10(["Login / logout"])
        UC11(["Lihat dashboard komplain"])
        UC12(["Tugaskan teknisi"])
        UC13(["Proses komplain"])
        UC14(["Pending / batal / selesai komplain"])
        UC15(["Kelola permintaan aplikasi"])
        UC16(["Laporan & export Excel"])
        UC17(["Kelola katalog aplikasi"])
        UC18(["Monitoring SMART & Serenic"])
        UC19(["Selesai tiket backdate"])
        UC20(["Lihat daftar user"])
    end

    P --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8
    T --- UC10 & UC11 & UC13 & UC14 & UC16 & UC18
    A --- UC10 & UC11 & UC12 & UC14 & UC15 & UC16 & UC17 & UC18 & UC19 & UC20
```

---

## 3. Peta navigasi halaman

Kotak = halaman Blade (dengan route GET yang merendernya). Panah = navigasi (link, redirect, atau menu).

```mermaid
flowchart LR
    classDef pub fill:#e8f4ff,stroke:#3b82f6,color:#111
    classDef adm fill:#fff4e5,stroke:#f59e0b,color:#111
    classDef ext fill:#f3f4f6,stroke:#9ca3af,color:#111,stroke-dasharray: 4 3

    subgraph PUB["Area publik — layout: template.layout"]
        HOME["home<br/>GET /"]:::pub
        FORMK["form_komplain<br/>GET /form_komplain"]:::pub
        DASHU["Dashboard_user<br/>GET /Dashboard_user"]:::pub
        FORMP["form<br/>GET /form"]:::pub
        INFO["info<br/>GET /info"]:::pub
        CEK["cek_status<br/>GET /cek_status"]:::pub
        LISTAPP["list_aplikasi<br/>GET /list-aplikasi"]:::pub
        LOGIN["auth.login<br/>GET /login"]:::pub
        WV["LaporanKomplainWebView<br/>GET /LaporanKomplainWebView<br/>(webview.only)"]:::pub
    end

    subgraph ADM["Area admin — middleware ceklogin, layout: template.layout_admin"]
        DK["dashboard_komplain<br/>GET /admin/dashboard_komplain"]:::adm
        LP["permintaan/index<br/>GET /admin/list_permintaan<br/>tab Komplain + tab Permintaan"]:::adm
        LK["permintaan/komplain<br/>GET /admin/list_komplain<br/>(khusus teknisi, tidak di menu)"]:::adm
        LAP["permintaan/LaporanKomplain<br/>GET /admin/LaporanKomplain"]:::adm
        MS["monitoring_smartv1/index<br/>GET /admin/monitoring_smart"]:::adm
        SER["serenic/index<br/>GET /admin/monitoring_serenic"]:::adm
        USR["user/index<br/>GET /admin/list_user"]:::adm
        APP["aplikasi/index<br/>GET /admin/list_aplikasi"]:::adm
        TOOL["tools/selesai_backdate<br/>GET /admin/finish_backdate<br/>(menu hanya non-teknisi)"]:::adm
    end

    HOME -->|Request Permintaan Baru| FORMP
    HOME -->|Cek Status Permintaan| CEK
    HOME -->|Permintaan Komplain Hardware| FORMK
    HOME -->|Dashboard Permintaan| DASHU
    FORMK -->|submit POST /store_komplain → redirect| DASHU
    FORMK -->|link| DASHU
    DASHU -->|Buat komplain| FORMK
    FORMP -->|submit POST /store_request → redirect| INFO
    FORMP -->|kembali| HOME
    INFO -->|kembali| HOME
    CEK -->|kembali| HOME

    LOGIN -->|POST /do_login → redirect| DK
    DK --- LP & LAP & MS & SER & USR & APP & TOOL
    ADM -.->|GET /logout| LOGIN
    ADM -.->|session habis: ceklogin redirect| LOGIN
```

**Menu sidebar admin** (`template/layout_admin.blade.php`): Dashboard Komplain · List Permintaan · Monitoring Smart · Monitoring Serenic · Laporan Komplain · Master › User · Master › Aplikasi SIMRS · Tools › Selesai Tiket (hanya jika `session('is_teknisi') == 0`) · Logout.

---

## 4. Halaman → aksi → route

Kolom **Aksi** adalah apa yang dilakukan user di halaman. **Route** adalah request yang dikirim (form submit, AJAX, atau link). Kolom **Auth**: 🌐 publik, 🔒 `ceklogin`, 📱 `webview.only`.

### 4.1 Area publik

#### `home.blade.php` — `GET /` → `FormController@index`
| Aksi | Route | Controller |
|---|---|---|
| Klik *Request Permintaan Baru* | `GET /form` | `FormController@form` |
| Klik *Cek Status Permintaan* | `GET /cek_status` | `FormController@cek_status` |
| Klik *Permintaan Komplain Hardware* | `GET /form_komplain` | `FormKomplainController@formKomplain` |
| Klik *Dashboard Permintaan* | `GET /Dashboard_user` | `DashboardUserController@dashboard_user` |

#### `form_komplain.blade.php` — `GET /form_komplain` → `FormKomplainController@formKomplain`
Data awal: daftar unit kerja dari **SMART v1**, ruangan dari `ruangan.json`, angka captcha di session.

| Aksi | Route | Controller | Auth |
|---|---|---|---|
| Pilih unit kerja → isi dropdown ruangan | `POST /get_ruangan_by_unit` (AJAX) | `FormKomplainController@get_ruangan` | 🌐 |
| Pilih unit kerja → isi dropdown pegawai (PIC) | `POST /get_pegawai_by_unit` (AJAX) | `FormKomplainController@get_pegawai` | 🌐 |
| Validasi captcha | `POST /check-captcha-v2` (AJAX) | closure di `web.php` | 🌐 |
| Muat ulang captcha | `GET /reload-captcha` | closure di `web.php` | 🌐 |
| **Kirim komplain** | `POST /store_komplain` (form) → redirect `/Dashboard_user` | `FormKomplainController@store` | 🌐 |

#### `Dashboard_user.blade.php` — `GET /Dashboard_user` → `DashboardUserController@dashboard_user`
| Aksi | Route | Controller | Auth |
|---|---|---|---|
| Tabel komplain (DataTables, filter status/unit/tanggal) | `POST /admin/get_list_komplain` | `AdminPermintaanController@get_list_komplain` | 🌐 |
| Lihat teknisi yang ditugaskan | `GET /admin/get_teknisi/{id}` | `AdminPermintaanController@get_teknisi` | 🔒 ⚠️ |
| **Selesaikan sendiri** (verifikasi 4 digit akhir no. HP, status → 7) | `POST /admin/update_user` | `AdminPermintaanController@update_user` | 🌐 |
| **Beri ulasan** (rating 1–5 + kategori + komentar) | `POST /submit_ulasan` | `DashboardUserController@submit_ulasan` | 🌐 |
| Buat komplain baru | `GET /form_komplain` | – | 🌐 |

#### `form.blade.php` — `GET /form` → `FormController@form`
| Aksi | Route | Controller |
|---|---|---|
| Validasi captcha | `POST /check-captcha` | closure di `web.php` (mews/captcha) |
| Muat ulang captcha | `GET /reload-captcha` | closure |
| **Kirim permintaan** (multipart, lampiran ke S3, kirim email) | `POST /store_request` → redirect `/info` | `FormController@store` |

#### `info.blade.php` — `GET /info` → `FormController@info_setelah_submit`
Menampilkan nomor tiket dari flash session. Aksi: kembali ke `/`.

#### `cek_status.blade.php` — `GET /cek_status` → `FormController@cek_status`
| Aksi | Route | Controller | Auth |
|---|---|---|---|
| Validasi captcha | `POST /check-captcha` | closure | 🌐 |
| **Cari tiket** → detail + riwayat | `POST /get_status` | `FormController@get_status` | 🌐 |
| Lihat lampiran | `GET /file_upload/{path}` | `AdminPermintaanController@show_file` | 🌐 |
| **Batalkan permintaan** (status_form = 5) | `POST /update_permintaan` | `AdminPermintaanController@update_permintaan` | 🌐 ⚠️ |
| Kirim ulang email notifikasi | `POST /send_email` | `AdminPermintaanController@send_email` | 🌐 |

#### `list_aplikasi.blade.php` — `GET /list-aplikasi` → `AplikasiController@index`
| Aksi | Route | Controller |
|---|---|---|
| Muat kartu aplikasi + cari + paginasi | `GET /list-aplikasi/data?search=&page=` | `AplikasiController@get_list_public` |
| Lihat gambar / unduh juknis | `GET /preview-dokumen/{filename}` | `AplikasiController@previewDokumen` |

#### `auth/login.blade.php` — `GET /login` → `AuthController@login`
| Aksi | Route | Controller |
|---|---|---|
| **Login** (username, password; user harus `is_active = 1`) | `POST /do_login` → session → redirect `/admin/dashboard_komplain` | `AuthController@do_login` |

#### `LaporanKomplainWebView.blade.php` — `GET /LaporanKomplainWebView` 📱
Versi laporan untuk WebView aplikasi mobile (host harus termasuk daftar `WebViewOnly`).

| Aksi | Route | Controller |
|---|---|---|
| Kartu rekap | `POST /api/get_rekap_komplain` | `LaporanKomplainController@get_rekap_komplain` |
| Tabel komplain | `POST /api/get_list_komplain` | `AdminPermintaanController@get_list_komplain` |
| Export Excel | `GET /export-komplain?...` | `AdminPermintaanController@export` |

### 4.2 Area admin (🔒 `ceklogin`)

#### `admin/permintaan/dashboard_komplain.blade.php` — `GET /admin/dashboard_komplain`
| Aksi | Route | Controller |
|---|---|---|
| Pilih bulan (filter statistik, performa & ranking teknisi) | `GET /admin/dashboard_komplain?bulan=YYYY-MM` | `AdminPermintaanController@dashboard_komplain` |

#### `admin/permintaan/index.blade.php` — `GET /admin/list_permintaan` → `AdminPermintaanController@index`
Halaman utama kerja admin/teknisi. Terdiri dari 2 tab; tab **Komplain** di-*include* dari `komplain/komplain.blade.php` + `komplain_js.blade.php`.

**Tab Komplain** — sub-tab *Open*, *Ditugaskan*, *Proses*, *Histori*:

| Aksi | Route | Controller |
|---|---|---|
| Badge jumlah komplain baru | `GET /admin/get_total` | `AdminPermintaanController@get_total` |
| Badge jumlah tugas saya | `GET /admin/get_total_tugas` | `AdminPermintaanController@get_total_tugas` |
| Tabel *Open* (status 1) | `POST /admin/get_list_komplain` | `…@get_list_komplain` |
| Tabel *Ditugaskan* (tugas saya hari ini, belum diproses) | `POST /admin/get_list_komplain_ditugaskan` | `…@get_list_komplain_ditugaskan` |
| Tabel *Proses* (sedang saya kerjakan hari ini) | `POST /admin/get_list_komplain_proses` | `…@get_list_komplain_proses` |
| Tabel *Histori* (status 3–7) | `POST /admin/get_list_komplain` (`status=[3..7]`) | `…@get_list_komplain` |
| Lihat teknisi pada tiket | `GET /admin/get_teknisi/{id}` | `…@get_teknisi` |
| **Penugasan** (modal, pilih teknisi → status 8) | `POST /admin/update_permintaan_komplain` | `…@update_permintaan_komplain` |
| **Proses** (tombol di tab Ditugaskan → status 2) | `POST /admin/update_permintaan_komplain` | sda |
| **Selesai** (modal → status 4) | `POST /admin/update_permintaan_komplain` | sda |
| **Pending** (modal → status 3) | `POST /admin/update_permintaan_komplain` | sda |
| **Batal** (modal → status 5) | `POST /admin/update_permintaan_komplain` | sda |

**Tab Permintaan** (permintaan aplikasi/data):

| Aksi | Route | Controller |
|---|---|---|
| Tabel permintaan (filter tanggal & status) | `POST /admin/get_list_permintaan` | `…@get_list_permintaan` |
| Buka modal *Ubah Status* (ambil detail) | `POST /admin/get_permintaan` | `…@get_permintaan` |
| **Simpan status** (+ ETA, keterangan, lampiran ke S3) | `POST /admin/update_permintaan` | `…@update_permintaan` |
| Lihat riwayat | `POST /admin/get_history` | `…@get_history` |
| Kirim email notifikasi per riwayat | `POST /admin/send_email` | `…@send_email` |
| Lihat lampiran | `GET /admin/list_permintaan/file_upload/{path}`, `GET /file_upload/{path}` | `…@show_file` |

#### `admin/permintaan/komplain.blade.php` — `GET /admin/list_komplain` (khusus teknisi)
Versi lama daftar komplain (tidak ada di menu). Aksi: `GET /admin/get_total`, `POST /admin/get_list_komplain`, `GET /admin/get_teknisi/{id}`, `POST /admin/update_permintaan_komplain`.

#### `admin/permintaan/LaporanKomplain.blade.php` — `GET /admin/LaporanKomplain` → `LaporanKomplainController@index_LaporanKomplain`
| Aksi | Route | Controller |
|---|---|---|
| Kartu rekap (hari, minggu, bulan, selesai <15/<30 menit, rata-rata) | `POST /admin/get_rekap_komplain` | `LaporanKomplainController@get_rekap_komplain` |
| Tabel laporan (filter tanggal, status, kategori, ruangan, teknisi) | `POST /admin/get_list_komplain` | `AdminPermintaanController@get_list_komplain` |
| **Export Excel** | `GET /export-komplain?...` | `AdminPermintaanController@export` |

#### `admin/monitoring_smartv1/index.blade.php` — `GET /admin/monitoring_smart`
| Aksi | Route | Controller |
|---|---|---|
| Daftar query aktif DB SMART v1 (auto refresh) | `GET /admin/monitoring` | `MonitoringSmartV1Controller@monitoringSmartV1` |
| Cancel 1 query | `POST /admin/cancel/{pid}` | `…@cancelConnection` |
| Cancel query > N detik | `POST /admin/monitoring-cancel-twomin` | `…@cancelConnectionTwoMin` |
| Cancel semua query aktif | `POST /admin/monitoring-cancel-all` | `…@cancelAllConnection` |
| Health check aplikasi | `GET /admin/monitoring-smartv1` | `…@cekHealthApps` |

#### `admin/serenic/index.blade.php` — `GET /admin/monitoring_serenic`
| Aksi | Route | Controller |
|---|---|---|
| Rekap log integrasi per service per tanggal | `GET /admin/data_serenic` | `SerenicController@data` |
| Detail log | `GET /admin/detail_serenic` | `…@detail` |
| Daftar encounter belum terkirim | `GET /admin/serenic/unsent-encounters` | `…@unsentEncounters` |
| Kirim encounter baru (maks 20) | `POST /admin/serenic/post-encounter` | `…@postEncounter` |
| Update encounter | `POST /admin/serenic/update-encounter` | `…@postUpdateEncounter` |
| Tombol *Prerequisites / New / Completed encounter* | `POST /admin/serenic/send/{action}` | `…@send` |

#### `admin/aplikasi/index.blade.php` — `GET /admin/list_aplikasi`
| Aksi | Route | Controller |
|---|---|---|
| Tabel aplikasi | `POST /admin/get_list_aplikasi` | `AplikasiController@get_list_aplikasi` |
| Tambah (bisa banyak sekaligus, upload gambar & juknis) | `POST /admin/aplikasi/store` | `…@store` |
| Buka modal edit | `GET /admin/aplikasi/{id}` | `…@show` |
| Simpan edit | `POST /admin/aplikasi/update/{id}` | `…@update` |
| Hapus | `DELETE /admin/aplikasi/delete/{id}` | `…@destroy` |

#### `admin/user/index.blade.php` — `GET /admin/list_user`
| Aksi | Route | Controller |
|---|---|---|
| Tabel user | `POST /admin/get_list_user` | `AdminUserController@get_list_user` |

Tombol *Reset Password* / *Non Aktif* hanya tampilan — belum ada route untuk aksinya.

#### `admin/tools/selesai_backdate.blade.php` — `GET /admin/finish_backdate`
| Aksi | Route | Controller |
|---|---|---|
| Tabel penugasan yang belum ditutup | `POST /admin/get_list_komplain_proses_history` | `AdminPermintaanController@get_list_komplain_proses_history` |
| **Selesai** (komplain status 2 → 4, penugasan `is_end = 1`) | `POST /admin/finish_backdate/update` | `ToolsController@selesai_action` |

---

## 5. Alur bisnis komplain

### 5.1 Activity diagram (end-to-end)

```mermaid
flowchart TD
    S((Mulai)) --> A1["Pelapor buka /form_komplain"]
    A1 --> A2["Pilih unit kerja → ruangan & PIC (SMART v1)"]
    A2 --> A3["Isi kategori, no. HP, extension, kerusakan, keterangan"]
    A3 --> A4{"Captcha benar?"}
    A4 -- Tidak --> A3
    A4 -- Ya --> A5["POST /store_komplain<br/>tiket D######## dibuat, status 1 = Dibuat<br/>+ history_permintaan_komplain"]
    A5 --> A6["Redirect ke /Dashboard_user"]

    A6 --> B0{"Masalah sudah<br/>selesai sendiri?"}
    B0 -- Ya --> B1["Pelapor klik Selesai + 4 digit akhir no. HP<br/>POST /admin/update_user → status 7"]
    B1 --> Z((Selesai))

    B0 -- Tidak --> C1["Admin lihat tab Open<br/>/admin/list_permintaan"]
    C1 --> C2{"Keputusan admin"}
    C2 -- Tugaskan --> C3["Modal Penugasan: pilih teknisi<br/>status 8 = Ditugaskan<br/>assign_komplains dibuat ulang"]
    C2 -- Batal --> X["status 5 = Batal"] --> Z

    C3 --> D1["Teknisi lihat tab Ditugaskan"]
    D1 --> D2["Klik Proses → status 2<br/>assign_komplains.proses_at = now"]
    D2 --> D3{"Hasil pekerjaan"}
    D3 -- Tertunda --> D4["Pending → status 3"] --> D2
    D3 -- Tidak bisa --> X
    D3 -- Beres --> D5["Selesai → status 4<br/>assign.is_end = 1, selesai_at"]

    D5 --> E1["Pelapor di /Dashboard_user<br/>klik Beri Ulasan"]
    E1 --> E2["POST /submit_ulasan<br/>rating & ulasan disimpan ke komplain<br/>dan ke penugasan yang is_end = 1"]
    E2 --> Z
```

### 5.2 State diagram status komplain

Kode status dari `update_permintaan_komplain` (admin/teknisi) dan `update_user` (pelapor). Label tampilan diambil dari tabel `status_permintaan_komplain`.

```mermaid
stateDiagram-v2
    [*] --> Dibuat: Pelapor submit form (1)

    Dibuat --> Ditugaskan: Admin tugaskan teknisi (8)
    Dibuat --> Proses: Teknisi proses langsung (2)
    Dibuat --> Pending: (3)
    Dibuat --> Batal: (5)
    Dibuat --> SelesaiUser: Pelapor selesaikan sendiri (7)

    Ditugaskan --> Proses: Teknisi klik Proses (2)
    Ditugaskan --> Ditugaskan: Tugaskan ulang

    Proses --> Pending: (3)
    Proses --> Selesai: (4)
    Proses --> Batal: (5)
    Pending --> Proses: (2)
    Pending --> Selesai: (4)
    Pending --> Batal: (5)

    Selesai --> Selesai: Teknisi lain menutup tugasnya / salin ulasan
    Selesai --> [*]: Pelapor beri ulasan
    SelesaiUser --> [*]
    Batal --> [*]: Final, tidak bisa diubah

    state "1 Dibuat" as Dibuat
    state "8 Ditugaskan" as Ditugaskan
    state "2 Proses" as Proses
    state "3 Pending" as Pending
    state "4 Selesai (teknisi)" as Selesai
    state "5 Batal" as Batal
    state "7 Selesai oleh user" as SelesaiUser
```

Aturan penting:
- Status **5 (Batal)** tidak bisa diubah lagi.
- Selain penugasan (8), hanya **teknisi yang ditugaskan** yang boleh mengubah status.
- Ulasan hanya bisa diberikan **sekali** dan hanya saat status **4**.
- Selesai mandiri oleh pelapor hanya saat status **1** dan wajib cocok 4 digit akhir no. HP.

---

## 6. Alur bisnis permintaan aplikasi/data

### 6.1 Activity diagram

```mermaid
flowchart TD
    S((Mulai)) --> P1["Pemohon buka /form"]
    P1 --> P2["Isi unit kerja, jenis permintaan,<br/>PIC, email, no. telp, keterangan, lampiran"]
    P2 --> P3{"Captcha benar?"}
    P3 -- Tidak --> P2
    P3 -- Ya --> P4["POST /store_request<br/>lampiran → S3, tiket A/R/D########<br/>history status 1"]
    P4 --> P5["Kirim email ke pemohon (gagal → email_error_logs)"]
    P5 --> P6["Redirect /info: tampilkan nomor tiket"]

    P6 --> Q1["Admin: tab Permintaan di /admin/list_permintaan"]
    Q1 --> Q2["Ubah status + ETA + keterangan + lampiran<br/>POST /admin/update_permintaan → history baru"]
    Q2 --> Q3["Kirim email per riwayat<br/>POST /admin/send_email"]
    Q3 --> Q4{"Status masih 1/2?"}
    Q4 -- Ya --> Q2
    Q4 -- Tidak --> Z((Selesai))

    P6 -.-> R1["Pemohon buka /cek_status, masukkan tiket<br/>POST /get_status → detail & riwayat"]
    R1 -.-> R2["Opsional: batalkan<br/>POST /update_permintaan (status 5)"]
    R2 -.-> Z
```

Kode tiket: `A` = Pembuatan Aplikasi Baru, `R` = Pengembangan Aplikasi, `D` = Permintaan Data. Status hanya bisa diubah selama masih **1 atau 2**; nama status ada di tabel `status_permintaans`.

---

## 7. Sequence diagram

### 7.1 Pelapor membuat komplain

```mermaid
sequenceDiagram
    autonumber
    actor P as Pelapor
    participant B as Browser<br/>form_komplain.blade
    participant W as Laravel (web.php)
    participant FK as FormKomplainController
    participant S as DB SMART v1
    participant DB as DB aplikasi

    P->>B: Buka /form_komplain
    B->>W: GET /form_komplain
    W->>FK: formKomplain()
    FK->>S: unit kerja aktif
    FK-->>B: view + captcha (session)
    P->>B: Pilih unit kerja
    B->>W: POST /get_ruangan_by_unit, /get_pegawai_by_unit
    W->>FK: get_ruangan(), get_pegawai()
    FK->>S: ruangan & pegawai per unit
    FK-->>B: JSON dropdown
    P->>B: Isi form + captcha, klik Kirim
    B->>W: POST /check-captcha-v2
    W-->>B: status true
    B->>W: POST /store_komplain
    W->>FK: store()
    FK->>DB: insert permintaan_komplains (status 1, tiket)
    FK->>DB: insert history_permintaan_komplain
    FK-->>B: redirect /Dashboard_user
```

### 7.2 Penugasan → proses → selesai → ulasan

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin
    actor T as Teknisi
    actor P as Pelapor
    participant UI as permintaan/index.blade<br/>(komplain_js)
    participant DU as Dashboard_user.blade
    participant APC as AdminPermintaanController
    participant DUC as DashboardUserController
    participant DB as DB aplikasi

    A->>UI: Tab Open → modal Penugasan, pilih teknisi
    UI->>APC: POST /admin/update_permintaan_komplain (status 8, assign_to[])
    APC->>DB: update status = 8, hapus & buat ulang assign_komplains
    APC-->>UI: Data berhasil diupdate

    T->>UI: Tab Ditugaskan (POST /admin/get_list_komplain_ditugaskan)
    T->>UI: Klik Proses
    UI->>APC: POST /admin/update_permintaan_komplain (status 2, assign_id)
    APC->>DB: status 2, proses_at, assign.proses_at = now

    T->>UI: Tab Proses → modal Selesai
    UI->>APC: POST /admin/update_permintaan_komplain (status 4, keterangan_selesai)
    APC->>DB: status 4, selesai_at, assign.is_end = 1

    P->>DU: Buka /Dashboard_user → Beri Ulasan
    DU->>DUC: POST /submit_ulasan (rating, kategori, ulasan)
    DUC->>DB: simpan ulasan di komplain & assign (is_end = 1)
    DUC-->>DU: Terima kasih, ulasan tersimpan
```

### 7.3 Login admin

```mermaid
sequenceDiagram
    autonumber
    actor U as Admin/Teknisi
    participant L as auth/login.blade
    participant AC as AuthController
    participant MW as Middleware ceklogin
    participant DB as DB aplikasi

    U->>L: GET /login
    U->>L: Isi username & password
    L->>AC: POST /do_login (+ _token CSRF)
    AC->>DB: users where username & is_active = 1
    alt password cocok
        AC->>AC: Session::put(user_id, name, username, email, role_id, is_teknisi)
        AC-->>U: redirect /admin/dashboard_komplain
        U->>MW: GET /admin/*
        MW-->>U: lanjut (session username ada)
    else salah / nonaktif
        AC-->>U: redirect back + "Username dan password salah!!"
    end
```

---

## 8. Class diagram (model & tabel)

```mermaid
classDiagram
    direction LR

    class User {
        <<users>>
        +id
        +name
        +username
        +email
        +password
        +role_id
        +is_active
        +is_teknisi
        +unit_kerja
        +ruangan
        +telephone
        +extension
    }
    class Permintaan_komplain {
        <<permintaan_komplains>>
        +id
        +ticket_no
        +unit_kerja
        +permintaan
        +pic
        +no_telepon
        +extension
        +kerusakan
        +keterangan_*
        +status_id
        +proses_at / pending_at / selesai_at / batal_at
        +rating
        +ulasan
        +ulasan_at
    }
    class Assign_Komplain {
        <<assign_komplains>>
        +id
        +permintaan_id
        +user_id
        +status
        +proses_at
        +selesai_at
        +is_end
        +rating
        +ulasan
        +ulasan_at
    }
    class History_permintaan_komplain {
        <<history_permintaan_komplain>>
        +permintaan_id
        +status_id
        +keterangan
        +user_input
    }
    class status_permintaan_komplain {
        <<status_permintaan_komplain>>
        +id
        +status
    }
    class Permintaan {
        <<permintaans>>
        +id
        +ticket_no
        +unit_kerja
        +permintaan
        +pic
        +email
        +no_telpon
        +file_dukung
        +status_id
        +tanggal_estimasi
    }
    class History_permintaan {
        <<history_permintaans>>
        +permintaan_id
        +status_id
        +keterangan
        +file
        +is_send_email
        +user_input
    }
    class Status_permintaan {
        <<status_permintaans>>
        +id
        +status
    }
    class Email_error_log {
        <<email_error_logs>>
        +email_tujuan
        +history_id
        +error
    }
    class AplikasiSimrs {
        <<aplikasi_simrs>>
        +nama_aplikasi
        +url
        +keterangan
        +gambar
        +file_juknis
    }
    class MRuangan {
        <<m_ruangan>>
        +id
        +name
        +is_active
    }
    class MUnitKerja {
        <<m_unit_kerja>>
        +id
        +name
        +is_active
    }

    Permintaan_komplain "1" --> "0..*" Assign_Komplain : ditugaskan ke
    User "1" --> "0..*" Assign_Komplain : teknisi
    Permintaan_komplain "*" --> "1" status_permintaan_komplain : status
    Permintaan_komplain "1" --> "0..*" History_permintaan_komplain : riwayat
    History_permintaan_komplain "*" --> "0..1" User : user_input
    Permintaan "*" --> "1" Status_permintaan : status
    Permintaan "1" --> "0..*" History_permintaan : riwayat
    History_permintaan "*" --> "1" Status_permintaan : status
    History_permintaan "*" --> "0..1" User : user_input
    History_permintaan "1" --> "0..*" Email_error_log : gagal kirim
    User "*" --> "0..1" MRuangan : ruangan
```

Catatan: `unit_kerja` dan `ruangan` di `permintaan_komplains` / `permintaans` disimpan sebagai **teks nama**, bukan foreign key.

---

## 9. REST API v1 (ringkas)

Prefix `/api/v1`, format `{ status, data, msg, meta? }`. Endpoint admin memakai token Sanctum (`Authorization: Bearer …`). Daftar lengkap: `php artisan route:list --path=api/v1`.

| Kelompok | Endpoint | Setara halaman web |
|---|---|---|
| Auth & profil | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `GET/PUT /profile` | `/login`, `/do_login`, `/logout` |
| Master (publik) | `/master/*`, `/ruangan`, `/unit-kerja` | dropdown form komplain & laporan |
| Komplain (publik) | `GET/POST /komplain`, `GET /komplain/status/{tiket}`, `POST /komplain/{id}/ulasan`, `POST /komplain/{id}/selesai` | `form_komplain`, `Dashboard_user` |
| Permintaan (publik) | `POST /permintaan`, `GET /permintaan/status/{tiket}` | `form`, `cek_status` |
| Admin komplain | `/admin/komplain` (+ `tugas/*`, `dashboard`, `export`, `{id}/status`, `selesai-backdate`) | `admin/permintaan/index`, `dashboard_komplain`, `tools/selesai_backdate` |
| Admin lainnya | `/admin/laporan-komplain/rekap`, `/admin/permintaan`, `/admin/users`, `/admin/aplikasi`, `/admin/monitoring/*`, `/admin/serenic/*` | halaman admin terkait |

---

## 10. Temuan saat pemetaan

Hal-hal berikut ditemukan saat memetakan route ↔ halaman. **Belum diperbaiki** — perlu keputusan tim.

| # | Temuan | Dampak |
|---|---|---|
| 1 | `POST /update_permintaan`, `POST /send_email`, `POST /admin/update_user`, `POST /admin/get_list_komplain*`, `GET /export-komplain` berada **di luar** middleware `ceklogin` | Bisa dipanggil tanpa login (mis. mengubah status permintaan siapa pun, membaca seluruh daftar komplain) |
| 2 | `Dashboard_user` (publik) memanggil `GET /admin/get_teknisi/{id}` yang **di dalam** `ceklogin` | Untuk pelapor yang tidak login, request di-redirect ke `/login` sehingga daftar teknisi tidak tampil |
| 3 | Route `GET /create_pw` dan `GET/POST /upload_komplain` terbuka publik | Utilitas development; `upload_komplain` bisa mengimpor Excel komplain tanpa login |
| 4 | `POST /admin/LaporanKomplain` menunjuk `AdminPermintaanController@get_list_laporan` yang tidak ada; `POST /admin/Laporan_Komplain` merender view `admin.laporan.index` yang tidak ada | Error 500 bila dipanggil |
| 5 | Kategori form komplain dikirim sebagai `permintaan`, tetapi kode prefix tiket membaca `permintaan_komplain` | Semua tiket komplain berprefix `D` |
| 6 | `assign_komplains.selesai_at` tidak pernah diisi | Kolom "proses < 30 menit" di dashboard selalu 0 |
| 7 | Halaman admin *User*: tombol *Reset Password* / *Non Aktif* belum punya route | Tombol tidak berfungsi |
| 8 | `AuthController@do_login`, `AdminPermintaanController@update_permintaan_komplain` & `@update_permintaan`, `AplikasiController@update`, `ToolsController@selesai_action`, `FormKomplainController@get_ruangan` & `@get_pegawai` memanggil `dd()` di blok `catch` | Saat error, halaman menampilkan dump debug, bukan respons JSON |
