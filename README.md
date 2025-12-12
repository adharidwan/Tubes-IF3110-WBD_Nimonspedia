# Nimonspedia - Platform E-Commerce

## Deskripsi Aplikasi

Nimonspedia adalah platform e-commerce berbasis web yang memungkinkan pengguna untuk melakukan transaksi jual beli produk secara online. Aplikasi ini dikembangkan menggunakan teknologi web modern dengan arsitektur hybrid (PHP untuk backend utama, Node.js untuk real-time features, React untuk SPA pages) dan dirancang untuk memberikan pengalaman berbelanja yang seamless dengan fitur-fitur modern seperti live chat, auction, dan push notifications.

Aplikasi ini memiliki tiga peran pengguna utama:

1. **Buyer (Pembeli)**: Dapat mencari dan membeli produk, mengelola keranjang belanja, melakukan checkout, melacak pesanan, berkomunikasi dengan seller via chat, berpartisipasi dalam auction, dan memberikan review.
2. **Seller (Penjual)**: Dapat mengelola toko, menambah dan mengedit produk, mengelola stok, memproses pesanan, balas chat dari buyer, membuat auction, dan membalas review.
3. **Admin**: Dapat mengelola user, memoderasi review (hide/unhide), mengelola feature flags global dan per-user.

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
- Detail Produk: informasi lengkap produk, foto, harga, stok, deskripsi HTML, kategori, informasi toko, form add to cart dengan quantity selector, tombol chat dengan seller, tombol lihat auction (jika ada), review & rating dengan foto, average rating, pagination review
- Detail Store: halaman public yang menampilkan profil toko dan katalog produk dari toko tertentu
- Shopping Cart: daftar produk di keranjang dengan grouping by store, quantity selector, subtotal, auto-increment untuk produk sama, cart persisten di database
- Checkout: ringkasan order grouped by store, validasi balance dan stok, hold balance, pengurangan stok otomatis, pembuatan order per toko dengan status waiting_approval
- Order History: daftar pembelian dengan berbagai status (waiting approval, approved, on delivery, received, rejected), filter per status, konfirmasi penerimaan barang, form review setelah order received
- Profile: edit nama, alamat, ubah password dengan validasi, top-up balance via Xendit, pengaturan push notification
- Live Chat: chat real-time dengan seller menggunakan WebSocket, typing indicator, read status, unread counter, infinite scroll untuk load pesan lama (50 per batch), send product preview, emoji support
- Auction List: daftar auction aktif dengan countdown timer, status (upcoming/active/ended), filter, search, pagination
- Auction Detail: detail auction dengan countdown timer real-time, current highest bid, bid history dengan WebSocket update, form place bid dengan validasi, notifikasi real-time saat outbid

**Halaman Seller**

- Dashboard: overview toko dengan quick stats (total produk, pending orders, stok menipis, total pendapatan), quick actions ke halaman lain
- Product Management: tabel produk dengan search, filter kategori, sort (nama, harga, stok), action edit/delete dengan confirmation, tombol create auction untuk produk
- Add Product: form tambah produk dengan rich text editor (Quill.js), upload foto (max 2MB), validasi client-side dan server-side
- Edit Product: form edit produk terisi data existing, replace foto, confirmation modal sebelum save
- Order Management: daftar order dengan filter status, approve/reject order dengan alasan, set delivery time untuk mengubah status ke on_delivery, refund otomatis jika reject, search by order ID atau nama buyer
- Profile: edit informasi toko (nama, deskripsi, logo) dan informasi pribadi seller
- Live Chat: chat real-time dengan buyer menggunakan WebSocket, typing indicator, online status, chat room list dengan unread badge, send product preview
- Auction Management: daftar auction yang dibuat seller, filter status, set start/end time, set starting price dan bid increment, monitor bids real-time, lihat pemenang auction
- Review Management: lihat semua review produk toko, balas review (seller reply), pagination review

**Halaman Admin**

- Admin Login: halaman login khusus admin dengan autentikasi JWT
- Admin Dashboard: kelola user (list, search dengan debounce 300ms, filter by role, pagination), kelola feature flags global (checkout, chat, auction), kelola feature flags per-user (override global flags), moderasi review (view all, hide/unhide review), toast notification success/error, loading states, empty states

**Fitur Keamanan**

- Validasi input client-side dan server-side
- Password hashing
- XSS prevention dengan HTML sanitization (HTMLPurifier)
- Rate limiting
- Role-based access control
- Secure file upload dengan validasi ekstensi dan ukuran

**Fitur Tambahan**

- Navigation bar dinamis sesuai role pengguna (guest/buyer/seller/admin)
- Cart badge counter yang update otomatis
- Balance display dan top-up modal untuk buyer
- Store balance display untuk seller
- Toast notifications untuk feedback
- Loading indicators dan skeleton loaders
- Empty states untuk halaman kosong
- Responsive design (minimal untuk 1280x768 dan 400x800)
- Progressive Web App (PWA) support dengan service worker dan offline page
- Pagination server-side
- Lazy loading images
- Debouncing untuk search (300ms admin, 500ms user) dan quantity updates
- URL parameters untuk state management (search, filter, page)
- Advanced search dengan Elasticsearch (fuzzy search, synonym, partial matching, relevance scoring)
- Rich text editor menggunakan Quill.js
- File storage management di local file system
- Real-time communication dengan WebSocket (Socket.io)
- Push Notifications untuk chat dan auction events
- Payment Gateway integration dengan Xendit (top-up balance, webhook callback, idempotency)
- Redis caching untuk session dan data caching
- Feature flags untuk enable/disable fitur per user atau global
- Review & rating system dengan foto upload, average rating, pagination, admin moderation
- Live auction dengan countdown timer, auto-end, real-time bid updates, winner determination

## Daftar Requirement

### Spesifikasi Sistem

**Client-Side (Milestone 1 - Vanilla JS/HTML/CSS):**

- Wajib menggunakan JavaScript, HTML, dan CSS murni tanpa framework
- Tidak boleh menggunakan framework CSS (Bootstrap, Tailwind) atau framework JS (jQuery, lodash)
- CSS harus berada di file terpisah dengan HTML menggunakan CSS selector
- Tidak diperbolehkan memanipulasi CSS secara programmatic
- Minimal 3 penggunaan basic form handling dan 3 penggunaan AJAX untuk request ke server

**Client-Side (Milestone 2 - React SPA):**

- Wajib menggunakan React dengan TypeScript untuk halaman: Chat, Auction, Admin Dashboard, Seller Reviews
- Folder structure terorganisir: components/, pages/, hooks/, api/, types/
- Custom hooks untuk logic extraction (useWebSocket, useAuctionSocket, useChatSocket)
- Reusable components (Modal, Card, Navbar)
- React optimization dengan useMemo, useCallback
- Proper cleanup di useEffect (disconnect socket, clear timers)
- No index as key dalam map

**Server-Side (PHP):**

- Wajib menggunakan PHP murni tanpa framework (Laravel, CodeIgniter)
- Implementasi HTTP method yang tepat sesuai best practices (GET, POST, PUT, DELETE)
- Hanya boleh menggunakan library untuk query database dan Quill.js untuk rich text editor
- Implementasi autentikasi menggunakan PHP SESSION (dengan Redis backend)
- Validasi data client-side dan server-side
- Error handling yang informatif
- State indicators (loading, success, error)
- Prepared statements untuk prevent SQL injection
- Transactions untuk atomic operations

**Server-Side (Node.js - Milestone 2):**

- Wajib menggunakan Node.js dengan Fastify framework
- Modular structure: modules/ (chat, auction, payment, push, admin)
- WebSocket authentication dengan session/JWT verification
- Feature flags enforcement di backend
- Rate limiting untuk API endpoints
- WebSocket rooms untuk grouping connections
- Auto-reconnect handling
- Proper error handling dan logging

**Database:**

- Wajib menggunakan PostgreSQL, MySQL, atau MariaDB (Relational Database)
- Tidak diperbolehkan menggunakan ORM
- Tidak boleh menyimpan blob atau binary file di database
- File binary (foto produk, logo toko, foto review, foto chat) disimpan di local file system
- Database hanya menyimpan path file
- Password wajib di-hash dengan bcrypt
- Indexes pada foreign keys dan search fields untuk performa
- Prepared statements untuk semua queries

**Keamanan:**

- Validasi input client-side (required field, regex, format)
- Validasi data server-side (integritas data, data unik, keberadaan data, logika)
- Password hashing dengan algoritma yang aman
- Role-based access control
- Secure file upload
- XSS prevention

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
  - PHP 8.3 (Apache Web Server)
  - Node.js 20 (Fastify framework)
  - PostgreSQL 17
  - Redis 7 (Session storage & caching)
  - Elasticsearch 8.11.0
  - Nginx (Reverse proxy & load balancer)
- **Frontend**:
  - HTML5
  - CSS3 (Vanilla CSS dengan CSS Variables)
  - JavaScript (Vanilla JS untuk Milestone 1 pages)
  - React 18 + TypeScript (untuk Milestone 2 SPA pages)
  - Vite (Build tool untuk React)
- **Real-time & Push**:
  - Socket.io (WebSocket untuk chat & auction)
  - Web Push API (Push notifications)
  - Service Worker (PWA & offline support)
- **Payment**:
  - Xendit API (Payment gateway)
- **Dependencies**:
  - HTMLPurifier (sanitasi HTML)
  - Quill.js (Rich text editor)
  - JWT (Admin authentication)

### Fitur Navigation Bar

Setiap halaman memiliki navigation bar kecuali halaman login dan register. Isi navbar disesuaikan dengan role pengguna:

**Guest (belum login):**

- Logo (link ke Product Discovery)
- Link Login
- Link Daftar

**Buyer (sudah login):**

- Logo/Home (link ke Product Discovery)
- Cart icon dengan badge counter item unik - clickable ke Shopping Cart
- Chat icon - clickable ke Chat Page
- Auction icon - clickable ke Auction List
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
  - Chat (link ke Chat Page)
  - Auctions (link ke Seller Auctions)
  - Reviews (link ke Seller Reviews)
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
- Build image Docker untuk Node.js
- Build image Docker untuk React
- Build image Docker untuk Nginx
- Pull image PostgreSQL 17
- Pull image Redis 7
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
- Node.js API: http://localhost:3000
- Elasticsearch: http://localhost:9200
- Redis: localhost:6379

**Environment Variables**

Buat file `.env` di root project dengan isi:

```env
# Database
DB_HOST=db
DB_PORT=5432
DB_NAME=nimonspedia
DB_USER=postgres
DB_PASSWORD=postgres

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_ADMIN_SECRET=your_admin_jwt_secret

# Xendit
XENDIT_API_KEY=your_xendit_api_key
XENDIT_WEBHOOK_TOKEN=your_xendit_webhook_token

# Push Notifications
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_SUBJECT=mailto:admin@nimonspedia.com

# Elasticsearch
ELASTICSEARCH_HOST=elasticsearch
ELASTICSEARCH_PORT=9200
```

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

**Akun Admin:**

- Email: `admin@nimonspedia.com`
- Password: `Admin123!`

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

![Halaman Seller Products](assets/product-management.png)

Halaman manajemen produk seller. Menampilkan tabel produk dengan kolom thumbnail, nama, kategori, harga, stok, status, dan aksi (Edit, Delete). Terdapat fitur search, filter kategori, sorting, dan tombol "Tambah Produk Baru" di bagian atas.

### 13. Halaman Seller - Product Form (Add/Edit)

![Halaman Seller Product Form](assets/add-product.png)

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

Aplikasi menggunakan 17 tabel utama:

**Core Tables (Milestone 1):**

1. **users**: Menyimpan informasi pengguna (buyer, seller, admin)
2. **stores**: Menyimpan informasi toko milik seller
3. **products**: Menyimpan informasi produk
4. **categories**: Menyimpan kategori produk
5. **category_items**: Junction table untuk relasi many-to-many antara products dan categories
6. **cart_items**: Menyimpan item dalam keranjang belanja
7. **orders**: Menyimpan informasi pesanan
8. **order_items**: Menyimpan item dalam setiap pesanan

**Milestone 2 Tables:** 9. **reviews**: Menyimpan review & rating produk dengan foto 10. **messages**: Menyimpan chat messages antara buyer dan seller 11. **auctions**: Menyimpan informasi auction 12. **auction_bids**: Menyimpan bid history untuk auction 13. **payment_transactions**: Menyimpan transaksi top-up balance via Xendit 14. **push_subscriptions**: Menyimpan push notification subscriptions 15. **feature_flags**: Menyimpan global feature flags 16. **user_feature_flags**: Menyimpan per-user feature flag overrides 17. **notification_preferences**: Menyimpan preferensi notifikasi user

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

### 5. Progressive Web App (PWA)

Implementasi PWA dengan fitur-fitur:

**Service Worker:**

- Cache static assets (HTML, CSS, JS, images)
- Offline fallback page
- Background sync untuk data synchronization
- Push notification support

**Manifest:**

- App name, short name, description
- Icons (192x192, 512x512)
- Theme color dan background color
- Display mode: standalone
- Start URL

**Features:**

- Install prompt untuk add to home screen
- Offline indicator
- Graceful degradation ketika offline
- Cache-first strategy untuk assets
- Network-first strategy untuk API calls

**Browser Support:**

- Chrome/Edge (full support)
- Firefox (full support)
- Safari (partial support)

### 6. Review & Rating System

Sistem review lengkap dengan fitur:

**Buyer Side:**

- Form review dengan rating 1-5 stars, text area, photo upload
- Hanya bisa review setelah order status "RECEIVED"
- Photo upload max 2MB (JPG/PNG)
- Review text minimal 10 karakter
- Tampil di Product Detail dengan pagination (10 per page)
- Average rating calculation dan display

**Seller Side:**

- Lihat semua review produk toko
- Reply ke review (seller reply)
- Filter review by rating
- Search review by buyer name atau product name

**Admin Side:**

- View all reviews across all stores
- Hide review yang tidak pantas
- Unhide review
- Review moderation dengan reason

### 7. Live Chat (WebSocket)

Real-time chat system dengan teknologi WebSocket:

**Features:**

- Real-time message delivery (< 1 second)
- Typing indicator ("User is typing...")
- Read status & unread counter
- Online/offline status indicator
- Infinite scroll untuk load pesan lama (50 per batch)
- Send product preview/share
- Image sharing
- Emoji support
- Auto-reconnect jika connection lost
- Message persistence (save ke database)
- Chat room list dengan preview pesan terakhir

**Security:**

- WebSocket authentication via session/JWT
- Room-based isolation (buyer hanya bisa chat dengan seller terkait)
- Feature flag enforcement
- Rate limiting

### 8. Live Auction (WebSocket)

Real-time auction system dengan countdown timer:

**Features:**

- Create auction dari Product Management
- Set start time, end time, starting price, bid increment
- Real-time countdown timer (auto-update setiap detik)
- Real-time bid updates via WebSocket
- Bid validation (minimum increment, higher than current)
- Auto-end auction saat countdown = 0
- Winner determination (highest bidder)
- Outbid notification real-time
- Bid history dengan timestamp
- Auction status (upcoming, active, ended)
- Filter dan search auction

**Concurrent Bid Handling:**

- Transaction untuk atomic bid operations
- Prevent race condition
- First bid wins jika simultaneous bids

### 9. Payment Gateway Integration (Xendit)

Integrasi dengan Xendit untuk top-up balance:

**Features:**

- Create payment invoice via Xendit API
- Redirect ke Xendit payment page
- Webhook callback untuk payment status
- Idempotency handling (prevent double credit)
- Payment verification dengan signature
- Transaction logging
- Refund support (untuk rejected orders)

**Payment Flow:**

1. User klik top-up balance
2. Input amount (min Rp 10.000, max Rp 10.000.000)
3. Create Xendit invoice
4. Redirect ke Xendit payment page
5. User bayar (test mode: test card)
6. Xendit send webhook callback
7. Verify signature dan update balance
8. Redirect user back to app

### 10. Push Notifications

Web Push Notifications untuk event penting:

**Triggers:**

- New chat message (saat user tidak di chat page)
- Outbid notification (saat ada bid lebih tinggi)
- Auction ending soon (5 menit sebelum berakhir)
- Order status update

**Features:**

- Permission request prompt
- Subscribe/unsubscribe
- Notification preferences (per-event enable/disable)
- Service Worker untuk handle notifications
- Click action (navigate to relevant page)
- VAPID authentication

**Browser Support:**

- Chrome/Edge: full support
- Firefox: full support
- Safari: limited support

### 11. Redis Caching & Session

Redis untuk performa dan session management:

**Session Storage:**

- Store PHP sessions di Redis (bukan file system)
- Faster session retrieval
- Session persistence across server restarts
- Distributed session (untuk horizontal scaling)

**Data Caching:**

- Cache product list (TTL: 5-10 minutes)
- Cache category list
- Cache store info
- Cache invalidation on data change

**Features:**

- Configurable TTL per cache key
- Cache warming strategies
- Cache hit/miss monitoring

### 12. Feature Flags

Dynamic feature enable/disable:

**Global Flags:**

- checkout_enabled
- chat_enabled
- auction_enabled

**Per-User Flags:**

- Override global flags
- Enable feature untuk specific user meski global disabled
- Disable feature untuk specific user meski global enabled

**Admin Control:**

- Toggle global flags via Admin Dashboard
- Set per-user flags via User Management
- View current flag status
- Reason field untuk dokumentasi

**Backend Enforcement:**

- Check flags di setiap API call
- Return 403 jika feature disabled
- Consistent error messages

### 13. Google Lighthouse Optimization

Optimasi website untuk mencapai skor Google Lighthouse yang tinggi:

**Target Skor:**

- Performance: > 80
- Best Practices: > 90
- Accessibility: > 90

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

## 1. Homepage Guest

**Desktop:**
<img width="2546" height="1350" alt="Homepage Guest Desktop" src="https://github.com/user-attachments/assets/33654429-5b03-4393-a760-334400a4b76a" />

**Mobile:**
<img width="400" alt="Homepage Guest Mobile" src="https://github.com/user-attachments/assets/97e6bcdd-2d91-4014-a362-807400541a41" />

## 2. Homepage Buyer

**Desktop:**
<img width="2552" height="1344" alt="Homepage Buyer Desktop" src="https://github.com/user-attachments/assets/0235d825-f5f6-4eb0-916c-d447ec287d50" />

**Mobile:**
<img width="400" alt="Homepage Buyer Mobile" src="https://github.com/user-attachments/assets/8550485e-0c8d-4085-bc48-1f3f87faab95" />

## 3. Login

**Desktop:**
<img width="2546" height="1310" alt="Login Desktop" src="https://github.com/user-attachments/assets/8fd734f2-b35a-4df4-a8e5-df0e43a841fc" />

**Mobile:**
<img width="400" alt="Login Mobile" src="https://github.com/user-attachments/assets/275d0d97-47b2-406b-872a-f6fd94a4615e" />

## 4. Register

**Desktop:**
<img width="2552" height="1351" alt="Register Desktop" src="https://github.com/user-attachments/assets/ee65a2a6-6ec4-45b8-8c42-cbf2dda33f41" />

**Mobile:**
<img width="400" alt="Register Mobile" src="https://github.com/user-attachments/assets/0bfd3d1a-c5ba-409d-8378-f87e30016d57" />

## 5. Cart

**Desktop:**
<img width="2546" height="1338" alt="Cart Desktop" src="https://github.com/user-attachments/assets/8ffcdd47-3cc3-4ea5-81cf-e22899dabf80" />

**Mobile:**
<img width="400" alt="Cart Mobile" src="https://github.com/user-attachments/assets/6eb6387f-568e-45f4-8f2e-4beea59eda41" />

## 6. Checkout

**Desktop:**
<img width="2556" height="1344" alt="Checkout Desktop" src="https://github.com/user-attachments/assets/18387d07-dc9f-49bf-8efa-74ecf81d241d" />

**Mobile:**
<img width="400" alt="Checkout Mobile" src="https://github.com/user-attachments/assets/6c863ba1-e50a-4d38-8512-c5a6f530e065" />

## 7. Order History

**Desktop:**
<img width="2543" height="1291" alt="Order History Desktop" src="https://github.com/user-attachments/assets/fa45418b-4199-4bd2-9256-deab05f22ad8" />

**Mobile:**
<img width="400" alt="Order History Mobile" src="https://github.com/user-attachments/assets/a7e710d3-30db-4aa8-b92e-c97a557cfe8a" />

## 8. Profile

**Desktop:**
<img width="2548" height="1353" alt="Profile Desktop" src="https://github.com/user-attachments/assets/488713ce-58bf-4029-983d-3602ced53481" />

**Mobile:**
<img width="400" alt="Profile Mobile" src="https://github.com/user-attachments/assets/0385e5ca-38f0-4a57-8df8-b387d38192a0" />

## 9. Product Detail

**Desktop:**
<img width="2547" height="1354" alt="Product Detail Desktop" src="https://github.com/user-attachments/assets/772e758e-8cad-4f8f-b714-7bd911c1b5f6" />

**Mobile:**
<img width="400" alt="Product Detail Mobile" src="https://github.com/user-attachments/assets/725f228f-b48b-4394-820a-e7816ee7b13e" />

## 10. Store Detail

**Desktop:**
<img width="2552" height="1349" alt="Store Detail Desktop" src="https://github.com/user-attachments/assets/0a5855d1-96aa-4a35-9cf0-96f163dd1710" />

**Mobile:**
<img width="400" alt="Store Detail Mobile" src="https://github.com/user-attachments/assets/bec6d944-e6a7-4126-b815-878f521e53c9" />

## 11. Dashboard Seller

**Desktop:**
<img width="2549" height="1343" alt="Dashboard Seller Desktop" src="https://github.com/user-attachments/assets/d119bbf4-8b86-448d-93a0-718c463fda2a" />

**Mobile:**
<img width="400" alt="Dashboard Seller Mobile" src="https://github.com/user-attachments/assets/ba033805-b0bd-47cb-b50f-fcfbba6b7b85" />

## 12. Product Management

**Desktop:**
<img width="2548" height="1354" alt="Product Management Desktop" src="https://github.com/user-attachments/assets/9833b6a7-0fef-470a-94a7-8aa33b0e80c0" />

**Mobile:**
<img width="400" alt="Product Management Mobile" src="https://github.com/user-attachments/assets/dbe0aa98-7781-451f-8b7e-3aec80a4bbe1" />

## 13. Add Product

**Desktop:**
<img width="2541" height="1348" alt="Add Product Desktop" src="https://github.com/user-attachments/assets/7d15cac4-3067-418e-b74c-0b024456da0d" />

**Mobile:**
<img width="400" alt="Add Product Mobile" src="https://github.com/user-attachments/assets/ff46e78c-0285-452b-817f-8ec0bb0fd68d" />

## 14. Edit Product

**Desktop:**
<img width="2550" height="1353" alt="Edit Product Desktop" src="https://github.com/user-attachments/assets/0e0f0417-f540-4fca-b803-8704422adbf7" />

**Mobile:**
<img width="400" alt="Edit Product Mobile" src="https://github.com/user-attachments/assets/a59a5745-a812-4840-9c68-9a22c6bf9746" />

## 15. Order Management

**Desktop:**
<img width="2556" height="1343" alt="Order Management Desktop" src="https://github.com/user-attachments/assets/6c395434-61ef-47c2-8292-b7b293e4acef" />

**Mobile:**
<img width="400" alt="Order Management Mobile" src="https://github.com/user-attachments/assets/4ffd10bf-d3ac-4cc3-aeb6-0f0b8d386ac2" />

## 16. Seller Store & Profile

**Desktop:**
<img width="2557" height="1342" alt="Seller Store & Profile Desktop" src="https://github.com/user-attachments/assets/925bea47-3980-4b05-9345-b9efc69c9cb2" />

**Mobile:**
<img width="400" alt="Seller Store & Profile Mobile" src="https://github.com/user-attachments/assets/763ba1dd-0356-442a-a1e2-89d4678f340b" />

## Pembagian Tugas

Setiap anggota kelompok mengerjakan bagian server-side (PHP) dan client-side (HTML, CSS, JS), dengan rincian sebagai berikut (dibagi menjadi per fitur atau halaman)

### Server-side (PHP)

| Fitur/Halaman             | NIM Pengerjaan     |
| ------------------------- | ------------------ |
| Login                     | 13523008           |
| Register                  | 13523008           |
| Product Discovery/Home    | 13523098           |
| Product Detail            | 13523098           |
| Store Detail              | 13523098           |
| Shopping Cart             | 13523098           |
| Checkout                  | 13523098           |
| Order History (Buyer)     | 13523098           |
| Profile (Buyer)           | 13523008           |
| Top-up Balance            | 13523008           |
| Dashboard (Seller)        | 13523012           |
| Product Management        | 13523012, 13523098 |
| Add/Edit Product          | 13523012, 13523098 |
| Order Management (Seller) | 13523008, 13523012 |
| Profile (Seller)          | 13523008, 13523012 |
| Search & Filter           | 13523008           |
| Elasticsearch Integration | 13523008           |
| Data Export (CSV)         | 13523008           |
| Authentication & Session  | 13523008           |
| Database Operations       | 13523008           |

### Client-side (HTML, CSS, JavaScript)

| Fitur/Halaman                       | NIM Pengerjaan               |
| ----------------------------------- | ---------------------------- |
| Login                               | 13523008                     |
| Register                            | 13523008                     |
| Product Discovery/Home              | 13523008, 13523098           |
| Product Detail                      | 13523098                     |
| Store Detail                        | 13523008, 13523098           |
| Shopping Cart                       | 13523008, 13523098           |
| Checkout                            | 13523008, 13523098           |
| Order History (Buyer)               | 13523098                     |
| Profile (Buyer)                     | 13523008                     |
| Top-up Modal                        | 13523008                     |
| Dashboard (Seller)                  | 13523008, 13523012           |
| Product Management                  | 13523008, 13523012, 13523098 |
| Add/Edit Product Form               | 13523008, 13523012, 13523098 |
| Order Management (Seller)           | 13523008, 13523012           |
| Profile (Seller)                    | 13523008, 13523012           |
| Navigation Bar (Guest/Buyer/Seller) | 13523008, 13523012, 13523098 |
| Search & Filter UI                  | 13523008, 13523098           |
| Cart Badge Counter                  | 13523008, 13523098           |
| Loading Indicators                  | 13523008                     |
| Toast Notifications                 | 13523008                     |
| Modal Components                    | 13523008                     |
| Responsive Design                   | 13523008, 13523012 13523098  |
| PWA Implementation                  | 13523008                     |

---
