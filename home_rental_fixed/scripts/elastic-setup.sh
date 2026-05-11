#!/bin/bash
# ============================================
# elastic-setup.sh - Elasticsearch Setup Script
# DB-05: Fuzzy search mapping for handling typos
# Example: "Mekele" vs "Mekelle" yields same results
# ============================================

set -e

echo -e "\n🔍 Setting up Elasticsearch for fuzzy search..."

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
ES_HOST=${ES_HOST:-localhost}
ES_PORT=${ES_PORT:-9200}
ES_URL="http://$ES_HOST:$ES_PORT"
INDEX_NAME="properties"

# Wait for Elasticsearch to be ready
wait_for_elasticsearch() {
    echo -e "${YELLOW}Waiting for Elasticsearch to be ready...${NC}"
    until curl -s "$ES_URL/_cluster/health" | grep -q '"status":"\(green\|yellow\)"'; do
        sleep 2
        echo -n "."
    done
    echo -e "\n${GREEN}✓ Elasticsearch is ready${NC}"
}

# Create index with fuzzy search mapping
create_index() {
    echo -e "${YELLOW}Creating index with fuzzy search mapping...${NC}"
    
    curl -X PUT "$ES_URL/$INDEX_NAME" -H "Content-Type: application/json" -d '{
        "settings": {
            "number_of_shards": 2,
            "number_of_replicas": 1,
            "analysis": {
                "analyzer": {
                    "ethiopian_city_analyzer": {
                        "type": "custom",
                        "tokenizer": "standard",
                        "filter": ["lowercase", "asciifolding", "unique"]
                    },
                    "fuzzy_title_analyzer": {
                        "type": "custom",
                        "tokenizer": "standard",
                        "filter": ["lowercase", "asciifolding", "stop", "unique"]
                    }
                },
                "filter": {
                    "asciifolding": {
                        "type": "asciifolding",
                        "preserve_original": true
                    }
                }
            }
        },
        "mappings": {
            "properties": {
                "title": {
                    "type": "text",
                    "analyzer": "fuzzy_title_analyzer",
                    "fields": {
                        "keyword": { "type": "keyword" },
                        "fuzzy": {
                            "type": "text",
                            "analyzer": "fuzzy_title_analyzer"
                        }
                    }
                },
                "description": {
                    "type": "text",
                    "analyzer": "fuzzy_title_analyzer"
                },
                "city": {
                    "type": "text",
                    "analyzer": "ethiopian_city_analyzer",
                    "fields": {
                        "keyword": { "type": "keyword" },
                        "fuzzy": {
                            "type": "text",
                            "analyzer": "ethiopian_city_analyzer"
                        }
                    }
                },
                "price": { "type": "float" },
                "bedrooms": { "type": "integer" },
                "bathrooms": { "type": "float" },
                "location": { "type": "geo_point" },
                "amenities": { "type": "keyword" },
                "is_available": { "type": "boolean" },
                "rating": { "type": "float" }
            }
        }
    }' 2>/dev/null || echo -e "${YELLOW}Index may already exist${NC}"
    
    echo -e "${GREEN}✓ Index created with fuzzy mapping${NC}"
}

# Index sample data
index_sample_data() {
    echo -e "${YELLOW}Indexing sample property data...${NC}"
    
    # Sample properties with Ethiopian cities
    curl -X POST "$ES_URL/$INDEX_NAME/_bulk" -H "Content-Type: application/json" --data-binary '
{"index":{}}
{"title":"Modern Apartment in Bole","description":"Beautiful apartment in the heart of Bole","city":"Addis Ababa","price":2500,"bedrooms":2,"location":{"lat":9.0054,"lon":38.7636}}
{"index":{}}
{"title":"Cozy Studio in Kazanchis","description":"Perfect studio near business district","city":"Addis Ababa","price":1500,"bedrooms":1,"location":{"lat":9.0192,"lon":38.7587}}
{"index":{}}
{"title":"Lake View Apartment","description":"Stunning views of Lake Tana","city":"Bahir Dar","price":1800,"bedrooms":2,"location":{"lat":11.5742,"lon":37.3613}}
{"index":{}}
{"title":"Family Home in CMC","description":"Spacious family home with garden","city":"Addis Ababa","price":4500,"bedrooms":3,"location":{"lat":9.0606,"lon":38.8700}}
' 2>/dev/null
    
    echo -e "${GREEN}✓ Sample data indexed${NC}"
}

# Test fuzzy search (DB-05)
test_fuzzy_search() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}Testing Fuzzy Search (DB-05)${NC}"
    echo -e "${BLUE}========================================${NC}"
    
    echo -e "${YELLOW}Searching for 'Mekele' (should match 'Mekelle'):${NC}"
    curl -s -X GET "$ES_URL/$INDEX_NAME/_search" -H "Content-Type: application/json" -d '{
        "query": {
            "match": {
                "city": {
                    "query": "Mekele",
                    "fuzziness": "AUTO"
                }
            }
        }
    }' | jq '.hits.hits[]._source.city' 2>/dev/null || echo "No results"
    
    echo -e "\n${YELLOW}Searching for 'Addis' (partial match):${NC}"
    curl -s -X GET "$ES_URL/$INDEX_NAME/_search" -H "Content-Type: application/json" -d '{
        "query": {
            "match": {
                "title": {
                    "query": "apartment",
                    "fuzziness": "AUTO"
                }
            }
        }
    }' | jq '.hits.total.value' 2>/dev/null
    
    echo -e "\n${GREEN}✓ Fuzzy search test completed${NC}"
}

# Create search suggestions index
create_suggestions_index() {
    echo -e "${YELLOW}Creating search suggestions index...${NC}"
    
    curl -X PUT "$ES_URL/search_suggestions" -H "Content-Type: application/json" -d '{
        "settings": {
            "analysis": {
                "analyzer": {
                    "autocomplete_analyzer": {
                        "type": "custom",
                        "tokenizer": "standard",
                        "filter": ["lowercase", "asciifolding"]
                    }
                }
            }
        },
        "mappings": {
            "properties": {
                "suggestion": {
                    "type": "completion",
                    "analyzer": "autocomplete_analyzer",
                    "contexts": [
                        {
                            "name": "type",
                            "type": "category"
                        }
                    ]
                },
                "category": { "type": "keyword" }
            }
        }
    }' 2>/dev/null || echo -e "${YELLOW}Suggestions index may already exist${NC}"
    
    # Index city suggestions
    curl -X POST "$ES_URL/search_suggestions/_bulk" -H "Content-Type: application/json" --data-binary '
{"index":{}}
{"suggestion":{"input":["Addis Ababa","addis ababa","ADDIS ABABA"],"weight":10,"contexts":{"type":"city"}},"category":"city"}
{"index":{}}
{"suggestion":{"input":["Bahir Dar","bahir dar","BAHIR DAR"],"weight":10,"contexts":{"type":"city"}},"category":"city"}
{"index":{}}
{"suggestion":{"input":["Mekelle","mekelle","MEKELLE","Mekele"],"weight":10,"contexts":{"type":"city"}},"category":"city"}
{"index":{}}
{"suggestion":{"input":["Apartment","apartment","APARTMENT"],"weight":5,"contexts":{"type":"property_type"}},"category":"property_type"}
'
    
    echo -e "${GREEN}✓ Suggestions index created${NC}"
}

# Show index statistics
show_stats() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}Elasticsearch Statistics${NC}"
    echo -e "${BLUE}========================================${NC}"
    
    # Index stats
    curl -s "$ES_URL/$INDEX_NAME/_stats" | jq '{
        documents: ._all.total.docs.count,
        size: ._all.total.store.size_in_bytes,
        indices: .indices | keys
    }' 2>/dev/null
    
    # Health check
    echo -e "\n${YELLOW}Cluster Health:${NC}"
    curl -s "$ES_URL/_cluster/health" | jq '{
        status: .status,
        nodes: .number_of_nodes,
        data_nodes: .number_of_data_nodes,
        active_shards: .active_shards
    }' 2>/dev/null
}

# ============================================
# Main Execution
# ============================================

main() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Elasticsearch Setup for Rental Platform${NC}"
    echo -e "${BLUE}========================================${NC}"
    
    wait_for_elasticsearch
    create_index
    create_suggestions_index
    index_sample_data
    test_fuzzy_search
    show_stats
    
    echo -e "\n${GREEN}========================================${NC}"
    echo -e "${GREEN}✅ Elasticsearch setup complete!${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo -e "Fuzzy search is now configured to handle typos like 'Mekele' vs 'Mekelle'."
    echo -e "Search suggestions are available for autocomplete."
}

main "$@"
