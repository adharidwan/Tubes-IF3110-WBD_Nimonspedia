## Setup

```bash
# Clone
git clone https://github.com/Labpro-22/milestone-1-tugas-besar-if-3110-web-based-development-k02-20.git
cd milestone-1-tugas-besar-if-3110-web-based-development-k02-20

# Start Docker
docker-compose up -d

# Akses
# Web: http://localhost:8080
# DB:  localhost:5432
```

## Development

### Start/Stop
```bash
docker-compose up -d      # Start
docker-compose down       # Stop
docker-compose logs -f    # Lihat logs
```

### Reset Database
```bash
docker-compose down -v && docker-compose up -d
```

### Struktur
```
php/src/
├── index.php          # Router (entry point)
├── .htaccess         # Routing config
├── config/           # Database config
├── controllers/      # Business logic
├── models/          # Database operations
├── views/           # HTML templates
├── utils/           # Helper classes
└── public/          # Static assets (CSS, JS, images)
    ├── css/
    ├── js/
    └── uploads/
```

### Database (PostgreSQL)

**Environment Variable:**
```bash
# .env
DATABASE_URL=postgresql://{user}:{password}@db:5432/nimonspedia

```

**Connect dengan DBeaver/pgAdmin:**
```
Host: localhost
Port: 5432
Database: nimonspedia
User: postgres
Pass: postgres
```

**8 Tabel:** users, stores, products, categories, category_items, cart_items, orders, order_items  
**Detail schema:** `database/init.sql`

### Mulai Development

**1. Buat route di `index.php`:**
```php
if ($requestUri === '/login') {
    require __DIR__ . '/views/login.php';
    exit;
}
```

**2. Buat view di `views/`:**
```php
<?php
// views/login.php
?>
<h1>Login</h1>
<form method="POST" action="/login">
    <!-- form here -->
</form>
```

**3. Buat controller (optional):**
```php
// controllers/AuthController.php
class AuthController {
    public function login() {
        // logic here
    }
}
```

**4. Query database:**
```php
// Get database connection
$db = require __DIR__ . '/config/database.php';

// Execute query with prepared statement
$stmt = $db->prepare("SELECT * FROM users WHERE email = ?");
$stmt->execute([$email]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
```