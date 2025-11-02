<?php

namespace App\Services;

use App\Helpers\ElasticsearchClient;

/**
 * Product Search Service using Elasticsearch
 * Provides advanced search capabilities with fuzzy matching, synonyms, and autocomplete
 */
class ProductSearchService
{
    private $es;
    private $indexName = 'products';
    
    // Brand synonyms for smart search
    private $brandSynonyms = [
        'laptop' => ['macbook', 'asus', 'lenovo', 'acer', 'hp', 'dell', 'msi', 'thinkpad', 
                     'vivobook', 'ideapad', 'pavilion', 'chromebook', 'ultrabook', 'notebook'],
        'smartphone' => ['iphone', 'samsung', 'xiaomi', 'oppo', 'vivo', 'realme', 'huawei', 
                        'nokia', 'oneplus', 'galaxy', 'redmi', 'poco'],
        'komputer' => ['laptop', 'pc', 'desktop', 'workstation'],
        'handphone' => ['smartphone', 'hp', 'ponsel', 'telepon'],
        'baju' => ['kaos', 'kemeja', 'dress', 'blouse', 'sweater'],
        'celana' => ['jeans', 'chino', 'cargo', 'jogger'],
        'sepatu' => ['sneakers', 'nike', 'adidas', 'converse', 'vans'],
        'tas' => ['backpack', 'slingbag', 'totebag', 'ransel']
    ];
    
    public function __construct()
    {
        $this->es = new ElasticsearchClient();
    }
    
    /**
     * Initialize Elasticsearch index with mappings
     */
    public function initializeIndex()
    {
        $mappings = [
            'properties' => [
                'product_id' => ['type' => 'integer'],
                'product_name' => [
                    'type' => 'text',
                    'analyzer' => 'indonesian_analyzer',
                    'fields' => [
                        'keyword' => ['type' => 'keyword'],
                        'ngram' => ['type' => 'text', 'analyzer' => 'ngram_analyzer'],
                        'suggest' => ['type' => 'completion']
                    ]
                ],
                'description' => [
                    'type' => 'text',
                    'analyzer' => 'indonesian_analyzer'
                ],
                'price' => ['type' => 'integer'],
                'stock' => ['type' => 'integer'],
                'main_image_path' => ['type' => 'keyword'],
                'store_id' => ['type' => 'integer'],
                'store_name' => [
                    'type' => 'text',
                    'analyzer' => 'indonesian_analyzer',
                    'fields' => [
                        'keyword' => ['type' => 'keyword']
                    ]
                ],
                'categories' => ['type' => 'keyword'],
                'created_at' => ['type' => 'date'],
                'brands' => ['type' => 'keyword'], // For brand matching
                'search_terms' => ['type' => 'text', 'analyzer' => 'indonesian_analyzer'] // Combined search field
            ]
        ];
        
        return $this->es->createIndex($this->indexName, $mappings);
    }
    
    /**
     * Extract brand names from product name
     */
    private function extractBrands($productName)
    {
        $brands = [];
        $nameLower = strtolower($productName);
        
        foreach ($this->brandSynonyms as $category => $brandList) {
            foreach ($brandList as $brand) {
                if (strpos($nameLower, strtolower($brand)) !== false) {
                    $brands[] = $brand;
                    $brands[] = $category; // Add category as well
                }
            }
        }
        
        return array_unique($brands);
    }
    
    /**
     * Get synonym expansions for a search term
     */
    private function getSynonyms($term)
    {
        $termLower = strtolower(trim($term));
        $synonyms = [$termLower];
        
        // Check if term is a category
        if (isset($this->brandSynonyms[$termLower])) {
            $synonyms = array_merge($synonyms, $this->brandSynonyms[$termLower]);
        }
        
        // Check if term is a brand
        foreach ($this->brandSynonyms as $category => $brands) {
            if (in_array($termLower, $brands)) {
                $synonyms[] = $category;
                break;
            }
        }
        
        return array_unique($synonyms);
    }
    
    /**
     * Index a product document
     */
    public function indexProduct($product)
    {
        $brands = $this->extractBrands($product['product_name']);
        
        // Combine all searchable text
        $searchTerms = implode(' ', [
            $product['product_name'],
            $product['description'] ?? '',
            $product['store_name'] ?? '',
            implode(' ', $brands)
        ]);
        
        $document = [
            'product_id' => $product['product_id'],
            'product_name' => $product['product_name'],
            'description' => $product['description'] ?? '',
            'price' => (int)$product['price'],
            'stock' => (int)$product['stock'],
            'main_image_path' => $product['main_image_path'] ?? '',
            'store_id' => (int)$product['store_id'],
            'store_name' => $product['store_name'] ?? '',
            'categories' => isset($product['categories']) ? explode(', ', $product['categories']) : [],
            'brands' => $brands,
            'search_terms' => $searchTerms,
            'created_at' => $product['created_at'] ?? date('Y-m-d\TH:i:s')
        ];
        
        return $this->es->index($this->indexName, $product['product_id'], $document);
    }
    
    /**
     * Bulk index products
     */
    public function bulkIndexProducts($products)
    {
        $operations = [];
        
        foreach ($products as $product) {
            $brands = $this->extractBrands($product['product_name']);
            $searchTerms = implode(' ', [
                $product['product_name'],
                $product['description'] ?? '',
                $product['store_name'] ?? '',
                implode(' ', $brands)
            ]);
            
            // Format date for Elasticsearch (ISO 8601)
            $createdAt = $product['created_at'] ?? date('Y-m-d\TH:i:s');
            if (strpos($createdAt, ' ') !== false) {
                $createdAt = str_replace(' ', 'T', $createdAt);
            }
            
            $operations[] = [
                'action' => [
                    'index' => [
                        '_index' => $this->indexName,
                        '_id' => $product['product_id']
                    ]
                ],
                'document' => [
                    'product_id' => $product['product_id'],
                    'product_name' => $product['product_name'],
                    'description' => $product['description'] ?? '',
                    'price' => (int)$product['price'],
                    'stock' => (int)$product['stock'],
                    'main_image_path' => $product['main_image_path'] ?? '',
                    'store_id' => (int)$product['store_id'],
                    'store_name' => $product['store_name'] ?? '',
                    'categories' => isset($product['categories']) ? explode(', ', $product['categories']) : [],
                    'brands' => $brands,
                    'search_terms' => $searchTerms,
                    'created_at' => $createdAt
                ]
            ];
        }
        
        if (empty($operations)) {
            return ['success' => true, 'indexed' => 0];
        }
        
        $result = $this->es->bulk($operations);
        
        return [
            'success' => !isset($result['errors']) || !$result['errors'],
            'indexed' => count($operations),
            'errors' => $result['errors'] ?? false,
            'response' => $result
        ];
    }
    
    /**
     * Smart search with fuzzy matching and synonyms
     */
    public function search($query, $filters = [])
    {
        if (empty($query)) {
            return $this->listAll($filters);
        }
        
        // Get synonyms for the query
        $synonyms = $this->getSynonyms($query);
        
        // Build multi-match query with different strategies
        $must = [
            [
                'bool' => [
                    'should' => [
                        // Exact match on product name (highest priority)
                        [
                            'match_phrase' => [
                                'product_name' => [
                                    'query' => $query,
                                    'boost' => 10
                                ]
                            ]
                        ],
                        // Fuzzy match on product name (typo tolerance)
                        [
                            'match' => [
                                'product_name' => [
                                    'query' => $query,
                                    'fuzziness' => 'AUTO',
                                    'boost' => 5
                                ]
                            ]
                        ],
                        // N-gram matching for partial matches
                        [
                            'match' => [
                                'product_name.ngram' => [
                                    'query' => $query,
                                    'boost' => 3
                                ]
                            ]
                        ],
                        // Description matching
                        [
                            'match' => [
                                'description' => [
                                    'query' => $query,
                                    'fuzziness' => 'AUTO',
                                    'boost' => 2
                                ]
                            ]
                        ],
                        // Store name matching
                        [
                            'match' => [
                                'store_name' => [
                                    'query' => $query,
                                    'boost' => 2
                                ]
                            ]
                        ],
                        // Brand matching
                        [
                            'terms' => [
                                'brands' => $synonyms,
                                'boost' => 8
                            ]
                        ],
                        // Combined search terms
                        [
                            'match' => [
                                'search_terms' => [
                                    'query' => implode(' ', $synonyms),
                                    'boost' => 4
                                ]
                            ]
                        ]
                    ],
                    'minimum_should_match' => 1
                ]
            ]
        ];
        
        // Apply filters
        $filter = [];
        
        if (isset($filters['category_ids']) && !empty($filters['category_ids'])) {
            $filter[] = [
                'terms' => ['categories' => $filters['category_ids']]
            ];
        }
        
        if (isset($filters['min_price'])) {
            $filter[] = [
                'range' => ['price' => ['gte' => (int)$filters['min_price']]]
            ];
        }
        
        if (isset($filters['max_price'])) {
            $filter[] = [
                'range' => ['price' => ['lte' => (int)$filters['max_price']]]
            ];
        }
        
        if (isset($filters['store_id'])) {
            $filter[] = [
                'term' => ['store_id' => (int)$filters['store_id']]
            ];
        }
        
        // Build the full query
        $esQuery = [
            'query' => [
                'bool' => [
                    'must' => $must
                ]
            ],
            'sort' => [
                '_score' => ['order' => 'desc'],
                'created_at' => ['order' => 'desc']
            ]
        ];
        
        if (!empty($filter)) {
            $esQuery['query']['bool']['filter'] = $filter;
        }
        
        // Add pagination if specified
        if (isset($filters['from'])) {
            $esQuery['from'] = (int)$filters['from'];
        }
        
        if (isset($filters['size'])) {
            $esQuery['size'] = (int)$filters['size'];
        }
        
        $result = $this->es->search($this->indexName, $esQuery);
        
        return $this->formatSearchResults($result);
    }
    
    /**
     * Get autocomplete suggestions
     */
    public function suggest($query, $limit = 10)
    {
        $esQuery = [
            'suggest' => [
                'product-suggest' => [
                    'prefix' => $query,
                    'completion' => [
                        'field' => 'product_name.suggest',
                        'size' => $limit,
                        'fuzzy' => [
                            'fuzziness' => 'AUTO'
                        ]
                    ]
                ]
            ]
        ];
        
        $result = $this->es->search($this->indexName, $esQuery);
        
        $suggestions = [];
        if (isset($result['suggest']['product-suggest'][0]['options'])) {
            foreach ($result['suggest']['product-suggest'][0]['options'] as $option) {
                $suggestions[] = $option['text'];
            }
        }
        
        return array_unique($suggestions);
    }
    
    /**
     * List all products with optional filters
     */
    public function listAll($filters = [])
    {
        $esQuery = [
            'query' => [
                'match_all' => new \stdClass()
            ],
            'sort' => [
                'created_at' => ['order' => 'desc']
            ]
        ];
        
        // Apply filters
        if (!empty($filters)) {
            $filter = [];
            
            if (isset($filters['category_ids']) && !empty($filters['category_ids'])) {
                $filter[] = ['terms' => ['categories' => $filters['category_ids']]];
            }
            
            if (isset($filters['min_price'])) {
                $filter[] = ['range' => ['price' => ['gte' => (int)$filters['min_price']]]];
            }
            
            if (isset($filters['max_price'])) {
                $filter[] = ['range' => ['price' => ['lte' => (int)$filters['max_price']]]];
            }
            
            if (isset($filters['store_id'])) {
                $filter[] = ['term' => ['store_id' => (int)$filters['store_id']]];
            }
            
            if (!empty($filter)) {
                $esQuery['query'] = [
                    'bool' => ['filter' => $filter]
                ];
            }
        }
        
        if (isset($filters['from'])) {
            $esQuery['from'] = (int)$filters['from'];
        }
        
        if (isset($filters['size'])) {
            $esQuery['size'] = (int)$filters['size'];
        }
        
        $result = $this->es->search($this->indexName, $esQuery);
        
        return $this->formatSearchResults($result);
    }
    
    /**
     * Format search results
     */
    private function formatSearchResults($result)
    {
        $products = [];
        
        if (isset($result['hits']['hits'])) {
            foreach ($result['hits']['hits'] as $hit) {
                $product = $hit['_source'];
                $product['relevance_score'] = $hit['_score'];
                $products[] = $product;
            }
        }
        
        return [
            'products' => $products,
            'total' => $result['hits']['total']['value'] ?? 0,
            'max_score' => $result['hits']['max_score'] ?? 0
        ];
    }
    
    /**
     * Delete product from index
     */
    public function deleteProduct($productId)
    {
        return $this->es->delete($this->indexName, $productId);
    }
    
    /**
     * Check if Elasticsearch is available
     */
    public function isAvailable()
    {
        return $this->es->ping();
    }
    
    /**
     * Get product count
     */
    public function count($filters = [])
    {
        $query = [];
        
        if (!empty($filters)) {
            $filter = [];
            
            if (isset($filters['category_ids']) && !empty($filters['category_ids'])) {
                $filter[] = ['terms' => ['categories' => $filters['category_ids']]];
            }
            
            if (!empty($filter)) {
                $query = [
                    'query' => [
                        'bool' => ['filter' => $filter]
                    ]
                ];
            }
        }
        
        return $this->es->count($this->indexName, $query);
    }
}
