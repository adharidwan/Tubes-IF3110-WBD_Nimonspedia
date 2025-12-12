<?php

namespace App\Helpers;

class PushNotifier {
    private static function endpoint()
    {
        $envUrl = getenv('PUSH_SERVICE_URL');
        if ($envUrl) {
            return rtrim($envUrl, '/');
        }

        // Default docker service name, fallback to localhost for local dev
        return 'http://node:3000';
    }

    private static function token()
    {
        return getenv('PUSH_INTERNAL_TOKEN') ?: 'dev-push-token';
    }

    /**
     * Send push notification via Node internal endpoint.
     *
     * @param int|array $userIds
     * @param array $payload [title, body, url, tag?, data?]
     * @param string $category chat|auction|order|general
     */
    public static function send($userIds, array $payload, string $category = 'general'): void
    {
        $ids = is_array($userIds) ? $userIds : [$userIds];
        $ids = array_values(array_filter(array_unique($ids), 'is_numeric'));

        if (empty($ids)) {
            return;
        }

        if (empty($payload['title']) || empty($payload['body']) || empty($payload['url'])) {
            error_log('[PUSH] Invalid payload, missing mandatory fields');
            return;
        }

        $endpoint = self::endpoint() . '/api/push/internal/notify';

        $ch = curl_init($endpoint);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'X-Internal-Token: ' . self::token(),
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 5);

        $body = [
            'user_ids' => $ids,
            'payload' => [
                'title' => $payload['title'],
                'body' => $payload['body'],
                'url' => $payload['url'],
                'tag' => $payload['tag'] ?? null,
                'data' => $payload['data'] ?? null,
            ],
            'category' => $category,
        ];

        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));

        $response = curl_exec($ch);

        if (curl_errno($ch)) {
            error_log('[PUSH] cURL error: ' . curl_error($ch));
        } else {
            $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            if ($status >= 400) {
                error_log("[PUSH] Failed with status {$status}. Response: {$response}");
            }
        }

        curl_close($ch);
    }
}


