<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tentang Kami - Nimonspedia</title>
    <meta name="description" content="Pelajari lebih lanjut tentang Nimonspedia, platform jual beli online terpercaya di Indonesia yang menghubungkan pembeli dan penjual.">
    <meta name="theme-color" content="#4F46E5">
    
    <link rel="manifest" href="/manifest.json">
    <link rel="icon" type="image/png" href="/image/logo.png">
    
    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/home.css">
    <style>
        .about-container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 80px 20px;
        }

        .about-hero {
            text-align: center;
            margin-bottom: 80px;
        }

        .about-hero h1 {
            font-size: 3rem;
            color: #1f2937;
            margin-bottom: 20px;
            font-weight: 700;
        }

        .about-hero p {
            font-size: 1.25rem;
            color: #6b7280;
            max-width: 800px;
            margin: 0 auto;
            line-height: 1.8;
        }

        .about-content {
            display: grid;
            gap: 60px;
            margin-bottom: 80px;
        }

        .about-section {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            align-items: center;
        }

        .about-section:nth-child(even) {
            direction: rtl;
        }

        .about-section:nth-child(even) > * {
            direction: ltr;
        }

        .about-text h2 {
            font-size: 2rem;
            color: #1f2937;
            margin-bottom: 20px;
            font-weight: 600;
        }

        .about-text p {
            font-size: 1.125rem;
            color: #4b5563;
            line-height: 1.8;
            margin-bottom: 15px;
        }

        .about-image {
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            border-radius: 20px;
            padding: 60px;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 300px;
        }

        .about-image svg {
            width: 120px;
            height: 120px;
            color: white;
        }

        .about-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 30px;
            margin: 80px 0;
        }

        .stat-card {
            background: white;
            border: 2px solid #e5e7eb;
            border-radius: 16px;
            padding: 40px 30px;
            text-align: center;
            transition: all 0.3s ease;
        }

        .stat-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
            border-color: #2563eb;
        }

        .stat-number {
            font-size: 3rem;
            font-weight: 700;
            color: #2563eb;
            margin-bottom: 10px;
        }

        .stat-label {
            font-size: 1.125rem;
            color: #6b7280;
            font-weight: 500;
        }

        .about-values {
            background: #f9fafb;
            border-radius: 20px;
            padding: 60px;
            margin: 80px 0;
        }

        .about-values h2 {
            text-align: center;
            font-size: 2.5rem;
            color: #1f2937;
            margin-bottom: 50px;
            font-weight: 700;
        }

        .values-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 30px;
        }

        .value-card {
            background: white;
            border-radius: 16px;
            padding: 30px;
            text-align: center;
        }

        .value-icon {
            width: 80px;
            height: 80px;
            margin: 0 auto 20px;
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .value-icon svg {
            width: 40px;
            height: 40px;
            color: white;
        }

        .value-card h3 {
            font-size: 1.5rem;
            color: #1f2937;
            margin-bottom: 15px;
            font-weight: 600;
        }

        .value-card p {
            font-size: 1rem;
            color: #6b7280;
            line-height: 1.6;
        }

        .about-cta {
            text-align: center;
            padding: 80px 20px;
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            border-radius: 20px;
            color: white;
        }

        .about-cta h2 {
            font-size: 2.5rem;
            margin-bottom: 20px;
            font-weight: 700;
        }

        .about-cta p {
            font-size: 1.25rem;
            margin-bottom: 40px;
            opacity: 0.95;
        }

        .about-cta .btn {
            background: white;
            color: #2563eb;
            font-weight: 600;
            padding: 15px 40px;
            border-radius: 10px;
            text-decoration: none;
            display: inline-block;
            transition: all 0.3s ease;
        }

        .about-cta .btn:hover {
            background: #2563eb;
            color: white;
            transform: translateY(-2px);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        }

        @media (max-width: 768px) {
            .about-hero h1 {
                font-size: 2rem;
            }

            .about-hero p {
                font-size: 1rem;
            }

            .about-section {
                grid-template-columns: 1fr;
            }

            .about-section:nth-child(even) {
                direction: ltr;
            }

            .about-text h2 {
                font-size: 1.5rem;
            }

            .about-text p {
                font-size: 1rem;
            }

            .about-values {
                padding: 40px 20px;
            }

            .about-values h2 {
                font-size: 2rem;
            }

            .about-cta h2 {
                font-size: 2rem;
            }

            .about-cta p {
                font-size: 1rem;
            }
        }
    </style>
</head>
<body>
    <!-- Guest Navbar -->
    <nav class="home-nav">
        <div class="home-nav-container">
            <a href="/" class="home-nav-logo">
                <img src="/image/logo.png" alt="Nimonspedia Logo">
                <span>Nimonspedia</span>
            </a>
            
            <div class="home-nav-actions">
                <a href="/login" class="btn btn-outline" aria-label="Masuk ke akun">Masuk</a>
                <a href="/register" class="btn btn-primary" aria-label="Daftar akun baru">Daftar</a>
            </div>
        </div>
    </nav>

    <main class="about-container">
        <!-- Hero Section -->
        <section class="about-hero">
            <h1>Tentang Nimonspedia</h1>
            <p>
                Platform jual beli online terpercaya yang menghubungkan ribuan pembeli dan penjual di Indonesia. 
                Kami berkomitmen untuk memberikan pengalaman berbelanja dan berjualan yang aman, mudah, dan menguntungkan.
            </p>
        </section>

        <!-- Content Sections -->
        <div class="about-content">
            <!-- Misi -->
            <div class="about-section">
                <div class="about-text">
                    <h2>Misi Kami</h2>
                    <p>
                        Nimonspedia hadir dengan misi untuk memberdayakan UMKM Indonesia melalui platform digital yang mudah digunakan. 
                        Kami percaya bahwa setiap orang berhak mendapatkan akses ke pasar online tanpa hambatan teknis dan biaya yang mahal.
                    </p>
                    <p>
                        Dengan sistem yang transparan dan aman, kami memastikan setiap transaksi dilindungi dengan teknologi terkini 
                        dan memberikan kepercayaan penuh kepada pembeli dan penjual.
                    </p>
                </div>
                <div class="about-image">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                </div>
            </div>

            <!-- Visi -->
            <div class="about-section">
                <div class="about-text">
                    <h2>Visi Kami</h2>
                    <p>
                        Menjadi platform e-commerce pilihan utama di Indonesia yang dikenal dengan keamanan, kemudahan, 
                        dan komitmen terhadap pertumbuhan ekonomi digital lokal.
                    </p>
                    <p>
                        Kami ingin menciptakan ekosistem digital yang berkelanjutan di mana setiap pelaku usaha, 
                        dari individu hingga bisnis berskala besar, dapat berkembang dan mencapai potensi maksimal mereka.
                    </p>
                </div>
                <div class="about-image">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                </div>
            </div>

            <!-- Keunggulan -->
            <div class="about-section">
                <div class="about-text">
                    <h2>Keunggulan Kami</h2>
                    <p>
                        <strong>Sistem Balance Holding:</strong> Dana pembeli ditahan hingga barang diterima dengan baik, 
                        memberikan perlindungan maksimal untuk kedua belah pihak.
                    </p>
                    <p>
                        <strong>Buka Toko Gratis:</strong> Tanpa biaya berlangganan bulanan. Mulai berjualan dengan mudah 
                        dan kelola toko Anda melalui dashboard yang intuitif.
                    </p>
                    <p>
                        <strong>Dukungan 24/7:</strong> Tim support kami siap membantu Anda kapan saja untuk memastikan 
                        pengalaman berbelanja dan berjualan yang lancar.
                    </p>
                </div>
                <div class="about-image">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                </div>
            </div>
        </div>

        <!-- Statistics -->
        <div class="about-stats">
            <div class="stat-card">
                <div class="stat-number">1000+</div>
                <div class="stat-label">Produk Terjual</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">500+</div>
                <div class="stat-label">Toko Terdaftar</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">99%</div>
                <div class="stat-label">Kepuasan Pelanggan</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">24/7</div>
                <div class="stat-label">Customer Support</div>
            </div>
        </div>

        <!-- Values -->
        <div class="about-values">
            <h2>Nilai-Nilai Kami</h2>
            <div class="values-grid">
                <div class="value-card">
                    <div class="value-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                    </div>
                    <h3>Keamanan</h3>
                    <p>Melindungi setiap transaksi dengan teknologi enkripsi terkini dan sistem balance holding yang terpercaya.</p>
                </div>

                <div class="value-card">
                    <div class="value-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    </div>
                    <h3>Transparansi</h3>
                    <p>Memberikan informasi yang jelas dan transparan dalam setiap proses transaksi dan kebijakan platform.</p>
                </div>

                <div class="value-card">
                    <div class="value-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                            <circle cx="9" cy="7" r="4"></circle>
                            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                        </svg>
                    </div>
                    <h3>Komunitas</h3>
                    <p>Membangun komunitas yang solid antara pembeli dan penjual untuk pertumbuhan bersama.</p>
                </div>

                <div class="value-card">
                    <div class="value-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                        </svg>
                    </div>
                    <h3>Inovasi</h3>
                    <p>Terus berinovasi untuk memberikan fitur-fitur terbaru yang memudahkan pengalaman pengguna.</p>
                </div>
            </div>
        </div>

        <!-- CTA -->
        <div class="about-cta">
            <h2>Siap Bergabung?</h2>
            <p>Mulai perjalanan jual beli online Anda bersama Nimonspedia hari ini!</p>
            <a href="/register" class="btn">Daftar Sekarang</a>
        </div>
    </main>

    <!-- Footer -->
    <footer class="footer">
        <div class="footer-container">
            <div class="footer-content">
                <div class="footer-section">
                    <h3>Nimonspedia</h3>
                    <p>Platform jual beli online terpercaya di Indonesia</p>
                </div>
                
                <div class="footer-section">
                    <h4>Informasi</h4>
                    <ul>
                        <li><a href="/about" aria-label="Tentang Kami">Tentang Kami</a></li>
                    </ul>
                </div>
                
                <div class="footer-section">
                    <h4>Hubungi Kami</h4>
                    <ul>
                        <li>Email: info@nimonspedia.com</li>
                        <li>Telepon: (021) 1234-5678</li>
                    </ul>
                </div>
            </div>
            
            <div class="footer-bottom">
                <p>&copy; 2025 Nimonspedia. Semua hak cipta dilindungi.</p>
            </div>
        </div>
    </footer>

    <script>
        // Register Service Worker
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js')
                    .then(registration => console.log('SW registered'))
                    .catch(err => console.log('SW registration failed'));
            });
        }
    </script>
</body>
</html>
