<?php

namespace App\Helpers;

class Sanitizer {
    private static $purifier = null;
    
    public static function sanitizeRichText($html) {
        if (empty($html)) {
            return '';
        }
        
        self::initPurifier();
        
        if (self::$purifier !== null) {
            return self::$purifier->purify($html);
        }
        
        return self::basicSanitize($html);
    }
    
    private static function initPurifier() {
        if (self::$purifier !== null) {
            return;
        }
        
        $purifierPath = __DIR__ . '/../../vendor/htmlpurifier/library/HTMLPurifier.auto.php';
        
        if (!file_exists($purifierPath)) {
            return; 
        }
        
        require_once $purifierPath;
        
        $config = \HTMLPurifier_Config::createDefault();
        
        $cacheDir = __DIR__ . '/../../storage/cache/htmlpurifier';
        if (!is_dir($cacheDir)) {
            mkdir($cacheDir, 0755, true);
        }
        $config->set('Cache.SerializerPath', $cacheDir);
        
        $config->set('Core.Encoding', 'UTF-8');
        
        $config->set('HTML.Allowed', 'p,br,strong,em,u,s,del,ol,ul,li,blockquote,h1,h2,h3,a[href|title|target],span[style]');
        
        $config->set('CSS.AllowedProperties', 'color,background-color,font-size,font-weight,text-align,text-decoration');
        
        $config->set('AutoFormat.AutoParagraph', true);
        $config->set('AutoFormat.RemoveEmpty', true);
        
        $config->set('URI.AllowedSchemes', ['http' => true, 'https' => true, 'mailto' => true]);
        $config->set('Attr.AllowedFrameTargets', ['_blank']);
        $config->set('HTML.Nofollow', true);
        $config->set('URI.DisableExternalResources', true);
        
        self::$purifier = new \HTMLPurifier($config);
    }
    
    private static function basicSanitize($html) {
        $allowedTags = '<p><br><strong><em><u><s><del><ol><ul><li><blockquote><h1><h2><h3><a><span>';
        
        $cleaned = strip_tags($html, $allowedTags);
        
        $cleaned = preg_replace('/(<a[^>]+href=")(?:javascript|data|vbscript):[^"]*(")/i', '$1#$2', $cleaned);
        
        $cleaned = preg_replace('/(<[^>]+)\s+on\w+\s*=\s*["\'][^"\']*["\']/', '$1', $cleaned);
        
        $cleaned = preg_replace('/(<[^>]+)\s+style\s*=\s*["\'][^"\']*(?:expression|javascript|behavior)[^"\']*["\']/', '$1', $cleaned);
        
        return $cleaned;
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
            'image/jpeg' => ["\xFF\xD8\xFF"],
            'image/png' => ["\x89\x50\x4E\x47\x0D\x0A\x1A\x0A"],
            'image/gif' => ["GIF87a", "GIF89a"],
            'image/webp' => ["RIFF"]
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
    
    public static function isPurifierInstalled() {
        $purifierPath = __DIR__ . '/../../vendor/htmlpurifier/library/HTMLPurifier.auto.php';
        return file_exists($purifierPath);
    }
    
    public static function getSafeExtensionFromMime($mimeType) {
        $extensionMap = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/gif' => 'gif',
            'image/webp' => 'webp'
        ];
        
        return $extensionMap[$mimeType] ?? 'jpg';
    }
    
    public static function generateSafeFilename($prefix, $extension, $userId = null) {
        $uniqueId = uniqid('', true);
        $timestamp = time();
        
        $parts = [$prefix, $uniqueId];
        if ($userId) {
            $parts[] = $userId;
        }
        $parts[] = $timestamp;
        
        $filename = implode('_', $parts) . '.' . $extension;
        
        // Remove any potentially dangerous characters
        $filename = preg_replace('/[^a-zA-Z0-9._-]/', '', $filename);
        
        return $filename;
    }
}
