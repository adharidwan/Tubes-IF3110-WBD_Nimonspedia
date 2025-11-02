<?php

namespace App\Helpers;

/**
 * Elasticsearch Client Helper
 * Simple HTTP client for Elasticsearch operations
 */
class ElasticsearchClient
{
    private $host;
    private $port;
    private $baseUrl;
    
    public function __construct($host = 'nimonspedia-elasticsearch', $port = 9200)
    {
        $this->host = $host;
        $this->port = $port;
        $this->baseUrl = "http://{$host}:{$port}";
    }
    
    /**
     * Send HTTP request to Elasticsearch
     */
    private function request($method, $path, $data = null)
    {
        $url = $this->baseUrl . $path;
        
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 5);
        
        if ($method !== 'GET') {
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
        }
        
        if ($data !== null) {
            $json = json_encode($data);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $json);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Content-Length: ' . strlen($json)
            ]);
        }
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            throw new \Exception("Elasticsearch request failed: " . $error);
        }
        
        $result = json_decode($response, true);
        
        if ($httpCode >= 400) {
            $errorMsg = isset($result['error']['reason']) 
                ? $result['error']['reason'] 
                : 'Unknown error';
            throw new \Exception("Elasticsearch error ({$httpCode}): " . $errorMsg);
        }
        
        return $result;
    }
    
    /**
     * Check if Elasticsearch is available
     */
    public function ping()
    {
        try {
            $result = $this->request('GET', '/');
            return isset($result['version']);
        } catch (\Exception $e) {
            return false;
        }
    }
    
    /**
     * Create or update index with mappings
     */
    public function createIndex($indexName, $mappings)
    {
        try {
            // Delete index if exists
            $this->request('DELETE', "/{$indexName}");
        } catch (\Exception $e) {
            // Index doesn't exist, continue
        }
        
        return $this->request('PUT', "/{$indexName}", [
            'settings' => [
                'number_of_shards' => 1,
                'number_of_replicas' => 0,
                'analysis' => [
                    'analyzer' => [
                        'indonesian_analyzer' => [
                            'type' => 'custom',
                            'tokenizer' => 'standard',
                            'filter' => ['lowercase', 'indonesian_stop', 'indonesian_stemmer']
                        ],
                        'ngram_analyzer' => [
                            'type' => 'custom',
                            'tokenizer' => 'standard',
                            'filter' => ['lowercase', 'ngram_filter']
                        ]
                    ],
                    'filter' => [
                        'indonesian_stop' => [
                            'type' => 'stop',
                            'stopwords' => '_indonesian_'
                        ],
                        'indonesian_stemmer' => [
                            'type' => 'stemmer',
                            'language' => 'indonesian'
                        ],
                        'ngram_filter' => [
                            'type' => 'edge_ngram',
                            'min_gram' => 2,
                            'max_gram' => 15
                        ]
                    ]
                ]
            ],
            'mappings' => $mappings
        ]);
    }
    
    /**
     * Index a document
     */
    public function index($indexName, $id, $document)
    {
        return $this->request('PUT', "/{$indexName}/_doc/{$id}", $document);
    }
    
    /**
     * Bulk index documents
     */
    public function bulk($operations)
    {
        $body = '';
        foreach ($operations as $op) {
            $body .= json_encode($op['action']) . "\n";
            if (isset($op['document'])) {
                $body .= json_encode($op['document']) . "\n";
            }
        }
        
        $url = $this->baseUrl . '/_bulk';
        
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'POST');
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/x-ndjson',
            'Content-Length: ' . strlen($body)
        ]);
        
        $response = curl_exec($ch);
        curl_close($ch);
        
        return json_decode($response, true);
    }
    
    /**
     * Search documents
     */
    public function search($indexName, $query)
    {
        return $this->request('POST', "/{$indexName}/_search", $query);
    }
    
    /**
     * Delete a document
     */
    public function delete($indexName, $id)
    {
        return $this->request('DELETE', "/{$indexName}/_doc/{$id}");
    }
    
    /**
     * Get document count
     */
    public function count($indexName, $query = [])
    {
        $result = $this->request('GET', "/{$indexName}/_count", empty($query) ? null : $query);
        return $result['count'] ?? 0;
    }
    
    /**
     * Refresh index
     */
    public function refresh($indexName)
    {
        return $this->request('POST', "/{$indexName}/_refresh");
    }
}
