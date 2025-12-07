<?php

namespace App\Helpers;

use SessionHandlerInterface;
use Redis;
use Exception;

class RedisSessionHandler implements SessionHandlerInterface
{
    private $redis;
    private $ttl;
    private $prefix = 'sess:';
    private $maxRetries = 3;

    public function __construct()
    {
        $this->redis = new Redis();
        $this->ttl = (int) (getenv('PHP_SESSION_LIFETIME') ?: 3600);
        $this->connect();
    }

    private function connect()
    {
        $host = getenv('REDIS_HOST') ?: 'redis';
        $port = (int) (getenv('REDIS_PORT') ?: 6379);
        $password = getenv('REDIS_PASSWORD') ?: null;

        $attempts = 0;
        $connected = false;

        while ($attempts < $this->maxRetries && !$connected) {
            try {
                $this->redis->connect($host, $port, 2.5);
                
                if ($password) {
                    $this->redis->auth($password);
                }
                
                $this->redis->ping();
                $connected = true;
                error_log("Redis session handler connected");
            } catch (Exception $e) {
                $attempts++;
                error_log("Redis connection attempt {$attempts} failed: " . $e->getMessage());
                
                if ($attempts < $this->maxRetries) {
                    usleep(500000);
                }
            }
        }

        if (!$connected) {
            throw new Exception("Failed to connect to Redis after {$this->maxRetries} attempts");
        }
    }

    public function open($path, $name): bool
    {
        return true;
    }

    public function close(): bool
    {
        return true;
    }

    public function read($id): string|false
    {
        try {
            $key = $this->prefix . $id;
            $data = $this->redis->get($key);
            
            if ($data === false) {
                return '';
            }
            
            $this->redis->expire($key, $this->ttl);
            return $data;
        } catch (Exception $e) {
            error_log("Redis read error: " . $e->getMessage());
            return '';
        }
    }

    public function write($id, $data): bool
    {
        try {
            $key = $this->prefix . $id;
            return $this->redis->setex($key, $this->ttl, $data);
        } catch (Exception $e) {
            error_log("Redis write error: " . $e->getMessage());
            return false;
        }
    }

    public function destroy($id): bool
    {
        try {
            $key = $this->prefix . $id;
            $this->redis->del($key);
            return true;
        } catch (Exception $e) {
            error_log("Redis destroy error: " . $e->getMessage());
            return false;
        }
    }

    public function gc($max_lifetime): int|false
    {
        return 0;
    }
}
