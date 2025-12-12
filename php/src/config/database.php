<?php

class Database {
    private $host;
    private $db_name;
    private $username;
    private $password;
    private $port;
    private $conn;

    public function __construct() {
        $databaseUrl = getenv('DATABASE_URL');
        
        $parsed = parse_url($databaseUrl);
        $this->host = $parsed['host'] ?? 'db';
        $this->username = $parsed['user'] ?? 'postgres';
        $this->password = $parsed['pass'] ?? 'postgres';
        $this->db_name = ltrim($parsed['path'] ?? '/nimonspedia', '/');
        $this->port = $parsed['port'] ?? '5432';
    }

    public function getConnection() {
        $this->conn = null;

        try {
            $dsn = "pgsql:host=" . $this->host . 
                   ";port=" . $this->port . 
                   ";dbname=" . $this->db_name;
            
            $this->conn = new \PDO($dsn, $this->username, $this->password);
            $this->conn->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
            $this->conn->setAttribute(\PDO::ATTR_DEFAULT_FETCH_MODE, \PDO::FETCH_ASSOC);
            
            $this->conn->exec("SET timezone TO 'Asia/Jakarta'");
            // Prevent long stalls / stuck transactions
            $this->conn->exec("SET lock_timeout TO '5s'");
            $this->conn->exec("SET statement_timeout TO '10s'");
            $this->conn->exec("SET idle_in_transaction_session_timeout TO '15s'");
        } catch(\PDOException $e) {
            error_log("Connection error: " . $e->getMessage());
            throw new Exception("Database connection failed");
        }

        return $this->conn;
    }

    public function closeConnection() {
        $this->conn = null;
    }
}
