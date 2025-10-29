<?php

namespace App\Helpers;

class Sanitizer {
    public static function sanitizeRichText($html) {
        if (empty($html)) {
            return '';
        }
        
        $allowedTags = '<p><br><strong><em><u><s><ol><ul><li><blockquote><h1><h2><h3><a>';
        
        $cleaned = strip_tags($html, $allowedTags);
        
        $cleaned = preg_replace('/(<a[^>]+href=")(?:javascript|data):[^"]*(")/i', '$1#$2', $cleaned);
        
        $cleaned = preg_replace('/(<[^>]+)\s+on\w+\s*=\s*["\'][^"\']*["\']/', '$1', $cleaned);
        
        $cleaned = self::sanitizeAttributes($cleaned);
        
        return $cleaned;
    }
    
    private static function sanitizeAttributes($html) {
        return htmlspecialchars($html, ENT_QUOTES | ENT_HTML5, 'UTF-8', false);
    }
    
    public static function escape($string) {
        return htmlspecialchars($string, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
    
    public static function sanitizeFilename($filename) {
        $filename = basename($filename);
        
        $filename = preg_replace('/[^a-zA-Z0-9._-]/', '', $filename);
        
        $filename = preg_replace('/\.+/', '.', $filename);
        
        $prefix = uniqid() . '_';
        
        return $prefix . $filename;
    }
    
    public static function validateImageMagicBytes($filepath) {
        if (!file_exists($filepath)) {
            return false;
        }
        
        $handle = fopen($filepath, 'rb');
        $bytes = fread($handle, 12);
        fclose($handle);
        
        $signatures = [
            'image/jpeg' => [
                "\xFF\xD8\xFF"
            ],
            'image/png' => [
                "\x89\x50\x4E\x47\x0D\x0A\x1A\x0A"
            ],
            'image/gif' => [
                "GIF87a",
                "GIF89a"
            ],
            'image/webp' => [
                "RIFF" 
            ]
        ];
        
        foreach ($signatures as $type => $sigs) {
            foreach ($sigs as $sig) {
                if (strpos($bytes, $sig) === 0) {
                    if ($type === 'image/webp') {
                        if (substr($bytes, 8, 4) === 'WEBP') {
                            return $type;
                        }
                    } else {
                        return $type;
                    }
                }
            }
        }
        
        return false;
    }
    
    public static function sanitizeInput($data) {
        if (is_array($data)) {
            return array_map([self::class, 'sanitizeInput'], $data);
        }
        
        return htmlspecialchars(trim($data), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
}
