<?php

namespace App\Helpers;

/**
 * Simple Rate Limiter
 * Prevents abuse by limiting request frequency
 */
class RateLimiter {
    private static $requests = [];
    
    /**
     * Check if request is allowed
     * @param string $key - Unique identifier (e.g., user_id, ip_address)
     * @param int $maxRequests - Maximum requests allowed
     * @param int $timeWindow - Time window in seconds
     * @return bool
     */
    public static function isAllowed($key, $maxRequests = 60, $timeWindow = 60) {
        $now = time();
        
        // Clean up old entries
        if (isset(self::$requests[$key])) {
            self::$requests[$key] = array_filter(self::$requests[$key], function($timestamp) use ($now, $timeWindow) {
                return ($now - $timestamp) < $timeWindow;
            });
        } else {
            self::$requests[$key] = [];
        }
        
        // Check if limit exceeded
        if (count(self::$requests[$key]) >= $maxRequests) {
            return false;
        }
        
        // Add current request
        self::$requests[$key][] = $now;
        
        return true;
    }
    
    /**
     * Get remaining requests
     * @param string $key - Unique identifier
     * @param int $maxRequests - Maximum requests allowed
     * @param int $timeWindow - Time window in seconds
     * @return int
     */
    public static function getRemaining($key, $maxRequests = 60, $timeWindow = 60) {
        $now = time();
        
        if (!isset(self::$requests[$key])) {
            return $maxRequests;
        }
        
        // Count valid requests
        $validRequests = array_filter(self::$requests[$key], function($timestamp) use ($now, $timeWindow) {
            return ($now - $timestamp) < $timeWindow;
        });
        
        return max(0, $maxRequests - count($validRequests));
    }
    
    /**
     * Clear rate limit for a key
     * @param string $key - Unique identifier
     */
    public static function clear($key) {
        unset(self::$requests[$key]);
    }
    
    /**
     * Get retry-after time in seconds
     * @param string $key - Unique identifier
     * @param int $timeWindow - Time window in seconds
     * @return int
     */
    public static function getRetryAfter($key, $timeWindow = 60) {
        if (!isset(self::$requests[$key]) || empty(self::$requests[$key])) {
            return 0;
        }
        
        $oldestRequest = min(self::$requests[$key]);
        $elapsed = time() - $oldestRequest;
        
        return max(0, $timeWindow - $elapsed);
    }
}
