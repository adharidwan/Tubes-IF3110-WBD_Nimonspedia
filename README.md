# Nimonspedia - Platform E-Commerce

## Deskripsi Aplikasi

Nimonspedia adalah platform e-commerce berbasis web yang memungkinkan pengguna untuk melakukan transaksi jual beli produk secara online. Aplikasi ini dikembangkan menggunakan teknologi web modern dengan arsitektur MVC (Model-View-Controller) mengikuti directory structure Laravel dan dirancang untuk memberikan pengalaman berbelanja yang seamless bagi pembeli serta kemudahan pengelolaan toko bagi penjual.

Aplikasi ini memiliki dua peran pengguna utama:

1. **Buyer (Pembeli)**: Dapat mencari dan membeli produk, mengelola keranjang belanja, melakukan checkout, dan melacak pesanan.
2. **Seller (Penjual)**: Dapat mengelola toko, menambah dan mengedit produk, mengelola stok, memproses pesanan, dan melihat statistik penjualan.

### Fitur Utama Aplikasi

**Halaman Autentikasi**

- Halaman Login untuk Buyer dan Seller dengan validasi format email dan password (minimal 8 karakter, mengandung huruf besar, huruf kecil, angka, dan simbol)
- Halaman Register dengan pilihan role, form informasi personal, dan form tambahan untuk seller (nama toko, deskripsi, logo)
- Password hashing untuk keamanan
- Session management untuk autentikasi pengguna
- Password visibility toggle
- Auto-redirect sesuai role setelah login/register

**Halaman Buyer**

- Product Discovery/Home: katalog produk dengan search (debounce 500ms), filter kategori dan harga, pagination, dapat diakses oleh guest user
- Detail Produk: informasi lengkap produk, foto, harga, stok, deskripsi HTML, kategori, informasi toko, form add to cart dengan quantity selector
- Detail Store: halaman public yang menampilkan profil toko dan katalog produk dari toko tertentu
- Shopping Cart: daftar produk di keranjang dengan grouping by store, quantity selector, subtotal, auto-increment untuk produk sama, cart persisten di database
- Checkout: ringkasan order grouped by store, validasi balance dan stok, hold balance, pengurangan stok otomatis, pembuatan order per toko dengan status waiting_approval
- Order History: daftar pembelian dengan berbagai status (waiting approval, approved, on delivery, received, rejected), filter per status, konfirmasi penerimaan barang
- Profile: edit nama, alamat, ubah password dengan validasi, top-up balance melalui modal

**Halaman Seller**

- Dashboard: overview toko dengan quick stats (total produk, pending orders, stok menipis, total pendapatan), quick actions ke halaman lain
- Product Management: tabel produk dengan search, filter kategori, sort (nama, harga, stok), action edit/delete dengan confirmation
- Add Product: form tambah produk dengan rich text editor (Quill.js), upload foto (max 2MB), validasi client-side dan server-side
- Edit Product: form edit produk terisi data existing, replace foto, confirmation modal sebelum save
- Order Management: daftar order dengan filter status, approve/reject order dengan alasan, set delivery time untuk mengubah status ke on_delivery, refund otomatis jika reject, search by order ID atau nama buyer
- Profile: edit informasi toko (nama, deskripsi, logo) dan informasi pribadi seller

**Fitur Keamanan**

- Validasi input client-side dan server-side
- Password hashing
- CSRF protection
- XSS prevention dengan HTML sanitization (HTMLPurifier)
- Rate limiting
- Role-based access control
- Secure file upload dengan validasi ekstensi dan ukuran

**Fitur Tambahan**

- Navigation bar dinamis sesuai role pengguna (guest/buyer/seller)
- Cart badge counter yang update otomatis
- Balance display dan top-up modal untuk buyer
- Store balance display untuk seller
- Toast notifications untuk feedback
- Loading indicators dan skeleton loaders
- Empty states untuk halaman kosong
- Responsive design (minimal untuk 1280x768 dan 400x800)
- Progressive Web App (PWA) support dengan service worker
- Pagination server-side
- Lazy loading images
- Debouncing untuk search dan quantity updates
- URL parameters untuk state management (search, filter, page)
- Advanced search dengan Elasticsearch
- Rich text editor menggunakan Quill.js
- File storage management di local file system

## Daftar Requirement

### Spesifikasi Sistem

**Client-Side:**

- Wajib menggunakan JavaScript, HTML, dan CSS murni tanpa framework
- Tidak boleh menggunakan framework CSS (Bootstrap, Tailwind) atau framework JS (jQuery, lodash)
- CSS harus berada di file terpisah dengan HTML menggunakan CSS selector
- Tidak diperbolehkan memanipulasi CSS secara programmatic
- Minimal 3 penggunaan basic form handling dan 3 penggunaan AJAX untuk request ke server

**Server-Side:**

- Wajib menggunakan PHP murni tanpa framework (Laravel, CodeIgniter)
- Implementasi HTTP method yang tepat sesuai best practices (GET, POST, PUT, DELETE)
- Hanya boleh menggunakan library untuk query database dan Quill.js untuk rich text editor
- Implementasi autentikasi menggunakan PHP SESSION
- Validasi data client-side dan server-side
- Error handling yang informatif
- State indicators (loading, success, error)

**Database:**

- Wajib menggunakan PostgreSQL, MySQL, atau MariaDB (Relational Database)
- Tidak diperbolehkan menggunakan ORM
- Tidak boleh menyimpan blob atau binary file di database
- File binary (foto produk, logo toko) disimpan di local file system
- Database hanya menyimpan path file
- Password wajib di-hash

**Keamanan:**

- Validasi input client-side (required field, regex, format)
- Validasi data server-side (integritas data, data unik, keberadaan data, logika)
- Password hashing dengan algoritma yang aman
- Role-based access control
- Secure file upload
- XSS prevention
- CSRF protection

**Deployment:**

- Aplikasi harus dapat dijalankan menggunakan Docker
- Dockerfile dan docker-compose.yml harus functional
- Aplikasi dapat berjalan tanpa kakas apapun selain Docker

### Software Requirements

- **Docker**: versi 20.10 atau lebih baru
- **Docker Compose**: versi 2.0 atau lebih baru
- **Web Browser**: Chrome, Firefox, Safari, atau Edge versi terbaru
- **Git**: untuk cloning repository

### Technology Stack

- **Backend**:
  - PHP 8.3
  - Apache Web Server
  - PostgreSQL 17
  - Elasticsearch 8.11.0
- **Frontend**:
  - HTML5
  - CSS3 (Vanilla CSS dengan CSS Variables)
  - JavaScript (Vanilla JS)
- **Dependencies**:
  - HTMLPurifier (untuk sanitasi input)

### Fitur Navigation Bar

Setiap halaman memiliki navigation bar kecuali halaman login dan register. Isi navbar disesuaikan dengan role pengguna:

**Guest (belum login):**

- Logo (link ke Product Discovery)
- Link Login
- Link Daftar

**Buyer (sudah login):**

- Logo/Home (link ke Product Discovery)
- Cart icon dengan badge counter item unik - clickable ke Shopping Cart
- Balance display (format: "Balance: Rp 1.250.000") - clickable untuk buka modal top-up
- Dropdown user menu:
  - Profile
  - Order History
  - Logout

**Seller (sudah login):**

- Logo/Home (link ke Dashboard)
- Navigation menu:
  - Dashboard
  - Produk (link ke Product Management)
  - Orders (link ke Order Management)
- Store balance display (format: "Balance: Rp 5.000.000") - read-only
- Dropdown user menu:
  - Profile
  - Logout

### Fitur Pagination

- Wajib di Halaman Product Discovery dan Order Management
- Pagination dilakukan secara server-side
- Navigasi halaman (previous, next, atau tautan angka halaman)
- Opsi jumlah item per halaman: 4, 8, 12, dan 20 item
- Alternatif: infinite scroll (dengan tetap ada satu halaman yang menggunakan pagination manual)

### Responsivitas

- Minimal Halaman Product Discovery dan Detail Produk harus responsif
- Support minimal 2 ukuran layar: 1280 x 768 dan 400 x 800
- Navigation bar juga harus responsif
- Gunakan CSS @media queries

## Cara Instalasi

1. **Clone Repository**

```bash
git clone https://github.com/Labpro-22/milestone-1-tugas-besar-if-3110-web-based-development-k02-20.git
cd milestone-1-tugas-besar-if-3110-web-based-development-k02-20
```

2. **Setup Environment**

Pastikan Docker dan Docker Compose sudah terinstall di sistem Anda. Verifikasi instalasi dengan menjalankan:

```bash
docker --version
docker-compose --version
```

3. **Build dan Start Container**

```bash
docker-compose up -d
```

Perintah ini akan:

- Build image Docker untuk PHP Apache
- Pull image PostgreSQL 17
- Pull image Elasticsearch 8.11.0
- Create dan start semua container
- Setup network dan volumes

4. **Inisialisasi Database**

Database akan otomatis dibuat saat container pertama kali dijalankan. Untuk mengisi database dengan data dummy:

```bash
docker compose exec php php database/seeders/DatabaseSeeder.php
```

5. **Verifikasi Instalasi**

Akses aplikasi melalui browser:

- Web Application: http://localhost:8080
- Elasticsearch: http://localhost:9200

## Cara Menjalankan Server

### Menjalankan Server

Untuk menjalankan aplikasi, gunakan perintah:

```bash
docker-compose up -d
```

Flag `-d` menjalankan container dalam mode detached (background).

### Menghentikan Server

Untuk menghentikan aplikasi:

```bash
docker-compose down
```

Untuk menghentikan dan menghapus semua data (termasuk database):

```bash
docker-compose down -v
```

### Melihat Logs

Untuk melihat logs dari semua container:

```bash
docker-compose logs -f
```

Untuk melihat logs spesifik container:

```bash
docker-compose logs -f php
docker-compose logs -f db
docker-compose logs -f elasticsearch
```

### Restart Container

Jika perlu restart container tertentu:

```bash
docker-compose restart php
docker-compose restart db
```

### Reset Database

Untuk reset database dan memulai dari awal:

```bash
docker-compose down -v
docker-compose up -d
docker compose exec php php database/seeders/DatabaseSeeder.php
```

### Akses Database

Untuk mengakses database menggunakan client PostgreSQL (DBeaver, pgAdmin, atau psql):

```
Host: localhost
Port: 5433
Database: nimonspedia
Username: postgres
Password: postgres
```

### Testing Akun

Setelah seeding database, Anda dapat login dengan akun berikut:

**Akun Buyer:**

- Email: `buyer1@test.com`
- Password: `Password123!`

**Akun Seller:**

- Email: `seller1@test.com`
- Password: `Password123!`

## Tangkapan Layar Aplikasi

### 1. Halaman Landing Page / Home (Guest)

![Halaman Landing Page](assets/home.png)

Halaman utama yang menampilkan daftar produk, fitur pencarian, dan navigasi ke halaman lainnya. Pengguna guest dapat melihat produk-produk yang tersedia dan melakukan pencarian produk. Terdapat tombol "Masuk" dan "Daftar" di navigation bar untuk pengguna yang belum login.

### 2. Halaman Login

![Halaman Login](assets/login.png)

Halaman autentikasi untuk pengguna masuk ke sistem. Mendukung login untuk buyer dan seller dengan validasi email dan password. Terdapat fitur password visibility toggle dan link ke halaman register untuk pengguna baru.

### 3. Halaman Register

![Halaman Register](assets/register.png)

Halaman pendaftaran akun baru dengan pilihan role sebagai buyer atau seller. Form mencakup nama lengkap, email, alamat, password, dan konfirmasi password. Terdapat validasi untuk memastikan data yang diinput sesuai kriteria (minimal 8 karakter, mengandung huruf besar, huruf kecil, angka, dan simbol).

### 4. Halaman Product Detail

![Halaman Product Detail](assets/product-detail.png)

Halaman detail produk yang menampilkan informasi lengkap produk termasuk gambar, nama produk, harga, informasi toko, deskripsi toko, stok tersedia, dan kategori. Buyer dapat memilih quantity dan menambahkan produk ke keranjang dengan tombol "Tambah ke Keranjang".

### 5. Halaman Buyer - Home

![Halaman Buyer Home](assets/buyer-home.png)

Dashboard buyer yang menampilkan produk-produk dalam grid layout dengan fitur search bar (dengan debounce), filter, dan pagination. Setiap produk card menampilkan gambar, nama produk, harga, nama toko, dan informasi stok. Navigation bar menampilkan balance, cart icon dengan badge counter, dan user menu.

### 6. Halaman Buyer - Cart

![Halaman Buyer Cart](assets/cart.png)

Halaman keranjang belanja yang menampilkan daftar produk yang akan dibeli dengan grouping by store. Setiap item menampilkan checkbox untuk seleksi, gambar produk, nama, harga, quantity selector (+/-), dan tombol hapus. Panel ringkasan belanja di sebelah kanan menampilkan total harga dan tombol "Beli" untuk checkout.

### 7. Halaman Buyer - Checkout

![Halaman Checkout](assets/checkout.png)

Halaman checkout untuk menyelesaikan pembelian. Menampilkan ringkasan pesanan grouped by store, alamat pengiriman (editable), validasi balance, dan total pembayaran. User dapat mengkonfirmasi pesanan dengan saldo yang tersedia.

### 8. Halaman Buyer - Orders

![Halaman Buyer Orders](assets/order-buyer.png)

Halaman daftar pesanan buyer dengan berbagai status. Terdapat filter tab (Semua, Menunggu Persetujuan, Disetujui, Sedang Dikirim, Selesai, Ditolak). Setiap order card menampilkan order ID, tanggal, nama toko, daftar produk dengan thumbnail, total harga, status badge, dan tombol "Lihat Detail".

### 9. Halaman Buyer - Profile

![Halaman Buyer Profile](assets/profile-buyer.png)

Halaman profil buyer untuk melihat dan mengedit informasi pribadi. Menampilkan nama lengkap (editable), email (read-only), dan alamat (editable). Terdapat section terpisah untuk ubah password dengan validasi keamanan.

### 10. Halaman Store Detail

![Halaman Store Detail](assets/store-detail.png)

Halaman detail toko yang menampilkan logo toko, nama toko, deskripsi toko, jumlah produk, dan tanggal bergabung. Di bawahnya terdapat katalog lengkap produk dari toko tersebut dengan layout grid, search bar, filter, dan pagination.

### 11. Halaman Seller - Dashboard

![Halaman Seller Dashboard](assets/seller-dashboard.png)

Dashboard seller yang menampilkan informasi toko (nama, deskripsi, balance) dengan tombol "Edit Toko". Quick stats cards menampilkan Total Produk Unik, Pending Orders, Produk Stok Menipis, dan Total Pendapatan. Section "Aksi Cepat" menyediakan shortcut ke Kelola Produk, Lihat Orders, dan Tambah Produk Baru. Terdapat tombol "Export Data" untuk export laporan.

### 12. Halaman Seller - Products

![Halaman Seller Products]()

_[Screenshot akan ditambahkan]_

Halaman manajemen produk seller. Menampilkan tabel produk dengan kolom thumbnail, nama, kategori, harga, stok, status, dan aksi (Edit, Delete). Terdapat fitur search, filter kategori, sorting, dan tombol "Tambah Produk Baru" di bagian atas.

### 13. Halaman Seller - Product Form (Add/Edit)

![Halaman Seller Product Form]()

_[Screenshot akan ditambahkan]_

Halaman form untuk menambah atau mengedit produk. Form mencakup nama produk, deskripsi dengan rich text editor (Quill.js), kategori dropdown, harga, stok, dan upload foto produk. Terdapat preview foto yang sudah di-upload dengan tombol "Ganti Foto". Tombol "Simpan" dan "Batal" di bagian bawah form.

### 14. Halaman Seller - Orders

![Halaman Seller Orders](assets/order-management.png)

Halaman manajemen pesanan untuk seller. Menampilkan filter tab berdasarkan status (Semua, Menunggu Persetujuan, Disetujui, Sedang Dikirim, Selesai, Ditolak). Terdapat search bar untuk mencari order berdasarkan Order ID atau nama buyer. Setiap order menampilkan informasi pembeli, daftar produk, total harga, status, dan tombol "Lihat Detail".

### 15. Halaman Seller - Profile

![Halaman Seller Profile](assets/profile-seller.png)

Halaman profil seller untuk mengedit informasi toko dan informasi pribadi. Section "Informasi Toko" menampilkan logo toko (dengan upload), nama toko (max 100 karakter), dan deskripsi toko dengan rich text editor. Terdapat tombol "Edit Toko" untuk menyimpan perubahan.

### 16. Modal Top-up Balance

![Modal Top-up Balance](assets/top-up-modal.png)

Modal popup untuk top-up saldo buyer. Menampilkan input jumlah top-up dengan validasi minimal Rp 10.000 dan maksimal Rp 10.000.000. Terdapat quick selection buttons (Rp 50.000, Rp 100.000, Rp 500.000, Rp 1.000.000) dan tombol "Top-up Sekarang" untuk konfirmasi.

## Struktur Direktori

```
.
├── database/
│   └── init.sql                    # Database schema initialization
├── docker-compose.yml              # Docker services configuration
├── Dockerfile                      # PHP Apache container definition
├── php/
│   ├── php.ini                     # PHP configuration
│   └── src/
│       ├── index.php               # Application entry point
│       ├── .htaccess              # Apache rewrite rules
│       ├── app/
│       │   ├── Helpers/           # Utility classes
│       │   │   ├── CSRF.php
│       │   │   ├── ElasticsearchClient.php
│       │   │   ├── RateLimiter.php
│       │   │   ├── Sanitizer.php
│       │   │   ├── Session.php
│       │   │   └── Validation.php
│       │   ├── Http/
│       │   │   ├── Controllers/   # Business logic controllers
│       │   │   └── Middleware/    # Request middleware
│       │   ├── Models/            # Database models
│       │   │   ├── Cart.php
│       │   │   ├── Category.php
│       │   │   ├── Order.php
│       │   │   ├── Product.php
│       │   │   ├── Store.php
│       │   │   └── User.php
│       │   └── Services/          # Business logic services
│       │       └── ProductSearchService.php
│       ├── bootstrap/
│       │   └── app.php            # Application bootstrap
│       ├── config/
│       │   └── database.php       # Database configuration
│       ├── database/
│       │   └── seeders/
│       │       └── DatabaseSeeder.php  # Data seeding
│       ├── public/                # Public assets
│       │   ├── css/               # Stylesheets
│       │   ├── js/                # JavaScript files
│       │   ├── image/             # Static images
│       │   └── uploads/           # User uploaded files
│       ├── resources/
│       │   └── views/             # PHP templates
│       │       ├── auth/          # Authentication views
│       │       ├── buyer/         # Buyer views
│       │       ├── seller/        # Seller views
│       │       ├── product/       # Product views
│       │       ├── components/    # Reusable components
│       │       └── partials/      # Partial templates
│       ├── routes/
│       │   └── web.php            # Route definitions
│       ├── storage/               # Application storage
│       └── vendor/                # Third-party libraries
└── scripts/                       # Utility scripts
```

## Database Schema

Aplikasi menggunakan 8 tabel utama:

1. **users**: Menyimpan informasi pengguna (buyer dan seller)
2. **stores**: Menyimpan informasi toko milik seller
3. **products**: Menyimpan informasi produk
4. **categories**: Menyimpan kategori produk
5. **category_items**: Junction table untuk relasi many-to-many antara products dan categories
6. **cart_items**: Menyimpan item dalam keranjang belanja
7. **orders**: Menyimpan informasi pesanan
8. **order_items**: Menyimpan item dalam setiap pesanan

Detail lengkap schema dapat dilihat di file `database/init.sql`.

## Fitur Bonus

### 1. Responsive Web Design (All Pages)

Semua tampilan dibuat responsif untuk minimal 2 ukuran layar:

- Desktop: 1280 x 768
- Mobile: 400 x 800

Tampilan akan menyesuaikan ukuran layar menggunakan CSS @media queries tanpa framework CSS.

### 2. UI/UX Seperti Tokopedia

Membuat UI/UX yang serupa dengan tampilan website Tokopedia dengan desain yang konsisten dan responsif untuk setiap halaman. Implementasi meliputi:

- Layout dan struktur halaman mirip Tokopedia
- Color scheme dan typography yang konsisten
- Component design yang familiar
- User flow yang intuitif
- Micro-interactions dan animations

### 3. Data Export (Seller)

Fitur untuk seller mengunduh data performa toko ke dalam format CSV yang komprehensif. Dapat diakses melalui tombol "Export Data" di halaman Dashboard Seller.

**Data yang di-export meliputi:**

1. **Ringkasan Toko**

   - Nama toko dan saldo toko
   - Tanggal dan waktu export

2. **Metrik Performa**

   - Total produk unik
   - Jumlah produk dengan stok menipis (< 10)
   - Jumlah pesanan pending
   - Total pendapatan dari pesanan completed

3. **Statistik Pesanan**

   - Breakdown jumlah pesanan per status (waiting approval, approved, on delivery, received, rejected)

4. **Inventori Produk**

   - Daftar lengkap produk dengan ID, nama, kategori, harga, stok, dan status
   - Indikator stok menipis untuk produk dengan stok < 10

5. **Performa Penjualan per Produk**

   - Total unit terjual per produk
   - Total pendapatan per produk

6. **Pesanan Terbaru**

   - 50 pesanan terakhir dengan detail order ID, tanggal, nama pembeli, total, status
   - Informasi tanggal konfirmasi dan estimasi tiba (jika ada)

7. **Produk Terlaris**

   - Top 10 produk dengan penjualan tertinggi
   - Ranking berdasarkan jumlah unit terjual dan total pendapatan

8. **Tren Pendapatan Bulanan**
   - Statistik pendapatan 6 bulan terakhir
   - Total pesanan dan pendapatan per bulan

File CSV yang dihasilkan terstruktur dengan section headers yang jelas, memudahkan analisis data menggunakan spreadsheet software seperti Excel atau Google Sheets.

### 4. Advanced Search dengan Elasticsearch

Implementasi algoritma smart searching yang lebih canggih dari substring matching biasa.

**Fitur Advanced Search:**

- Fuzzy search: menemukan produk meski ada typo atau salah eja
- Synonym search: mencari "laptop" juga menampilkan "notebook", "macbook", "asus"
- Partial matching: pencarian "lap" menemukan "laptop", "lapto gaming"
- Relevance scoring: hasil paling relevan ditampilkan lebih dulu
- Multi-field search: mencari di nama produk, deskripsi, kategori, nama toko
- Search suggestions: autocomplete saat mengetik

**Contoh Kasus:**

- User search "laptop" → tampil Macbook, Asus, Lenovo, Acer, Notebook
- User search "hp" → tampil "handphone", "smartphone", "iPhone", "Samsung"
- User search "sepatu lari" → tampil "sepatu running", "running shoes", "sepatu olahraga"

### 5. Google Lighthouse Optimization

Optimasi website untuk mencapai skor Google Lighthouse yang tinggi:

**Target Skor:**

- Performance: > 80
- Best Practices: > 90
- Accessibility: > 90
- SEO: > 90

**Optimasi yang Dilakukan:**

- Image optimization (compression, lazy loading, proper sizing)
- Minification CSS dan JavaScript
- Caching strategy
- Reduce render-blocking resources
- Semantic HTML untuk accessibility
- Proper heading hierarchy
- Alt text untuk images
- ARIA labels untuk interactive elements
- Color contrast ratio yang memadai
- Keyboard navigation support

**Dokumentasi:**

## Pembagian Tugas

Setiap anggota kelompok mengerjakan bagian server-side (PHP) dan client-side (HTML, CSS, JS), dengan rincian sebagai berikut (dibagi menjadi per fitur atau halaman)

### Server-side (PHP)

| Fitur/Halaman             | NIM Pengerjaan |
| ------------------------- | -------------- |
| Login                     |                |
| Register                  |                |
| Product Discovery/Home    |                |
| Product Detail            |                |
| Store Detail              |                |
| Shopping Cart             |                |
| Checkout                  |                |
| Order History (Buyer)     |                |
| Profile (Buyer)           |                |
| Top-up Balance            |                |
| Dashboard (Seller)        |                |
| Product Management        |                |
| Add/Edit Product          |                |
| Order Management (Seller) |                |
| Profile (Seller)          |                |
| Search & Filter           |                |
| Elasticsearch Integration |                |
| Data Export (CSV)         |                |
| Authentication & Session  |                |
| Database Operations       |                |

### Client-side (HTML, CSS, JavaScript)

| Fitur/Halaman                       | NIM Pengerjaan |
| ----------------------------------- | -------------- |
| Login                               |                |
| Register                            |                |
| Product Discovery/Home              |                |
| Product Detail                      |                |
| Store Detail                        |                |
| Shopping Cart                       |                |
| Checkout                            |                |
| Order History (Buyer)               |                |
| Profile (Buyer)                     |                |
| Top-up Modal                        |                |
| Dashboard (Seller)                  |                |
| Product Management                  |                |
| Add/Edit Product Form               |                |
| Order Management (Seller)           |                |
| Profile (Seller)                    |                |
| Navigation Bar (Guest/Buyer/Seller) |                |
| Search & Filter UI                  |                |
| Cart Badge Counter                  |                |
| Loading Indicators                  |                |
| Toast Notifications                 |                |
| Modal Components                    |                |
| Responsive Design                   |                |
| PWA Implementation                  |                |

---
