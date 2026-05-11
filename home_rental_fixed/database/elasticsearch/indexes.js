// ============================================
// Elasticsearch Index Configuration
// DB-05: Fuzzy search mapping for handling typos
// Example: "Mekele" vs "Mekelle" returns same results
// ============================================

const { Client } = require('@elastic/elasticsearch');

const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://elasticsearch:9200',
  maxRetries: 3,
  requestTimeout: 30000
});

// Index names
const PROPERTIES_INDEX = 'properties';
const SEARCH_SUGGESTIONS_INDEX = 'search_suggestions';

// Property index mapping with fuzzy search configuration
const propertyIndexMapping = {
  index: PROPERTIES_INDEX,
  body: {
    settings: {
      number_of_shards: 2,
      number_of_replicas: 1,
      analysis: {
        analyzer: {
          // Custom analyzer for Ethiopian city names (handles common typos)
          ethiopian_city_analyzer: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding', 'unique']
          },
          // Fuzzy search analyzer for property titles
          fuzzy_title_analyzer: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding', 'stop', 'unique']
          }
        },
        filter: {
          // Custom filter for common Ethiopian city name variations
          asciifolding: {
            type: 'asciifolding',
            preserve_original: true
          }
        }
      }
    },
    mappings: {
      properties: {
        // Title field with fuzzy search (DB-05)
        title: {
          type: 'text',
          analyzer: 'fuzzy_title_analyzer',
          fields: {
            keyword: { type: 'keyword' },
            fuzzy: {
              type: 'text',
              analyzer: 'fuzzy_title_analyzer',
              fields: {
                trigram: {
                  type: 'text',
                  analyzer: 'fuzzy_title_analyzer'
                }
              }
            }
          }
        },
        // Description field
        description: {
          type: 'text',
          analyzer: 'fuzzy_title_analyzer',
          fields: {
            keyword: { type: 'keyword' }
          }
        },
        // City field with special handling for Ethiopian cities
        city: {
          type: 'text',
          analyzer: 'ethiopian_city_analyzer',
          fields: {
            keyword: { type: 'keyword' },
            // For fuzzy matching on city names
            fuzzy: {
              type: 'text',
              analyzer: 'ethiopian_city_analyzer',
              fields: {
                trigram: {
                  type: 'text',
                  analyzer: 'ethiopian_city_analyzer'
                }
              }
            }
          }
        },
        sub_city: {
          type: 'text',
          analyzer: 'standard'
        },
        // Numeric fields
        price: { type: 'float' },
        bedrooms: { type: 'integer' },
        bathrooms: { type: 'float' },
        area_sqm: { type: 'integer' },
        // Geo-spatial field (DB-02)
        location: { type: 'geo_point' },
        // Array fields
        amenities: { type: 'keyword' },
        property_type: { type: 'keyword' },
        // Boolean fields
        is_available: { type: 'boolean' },
        is_featured: { type: 'boolean' },
        // Metadata
        rating: { type: 'float' },
        view_count: { type: 'integer' },
        created_at: { type: 'date' }
      }
    }
  }
};

// Search suggestions index for autocomplete
const suggestionsIndexMapping = {
  index: SEARCH_SUGGESTIONS_INDEX,
  body: {
    settings: {
      analysis: {
        analyzer: {
          autocomplete_analyzer: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding']
          }
        }
      }
    },
    mappings: {
      properties: {
        suggestion: {
          type: 'completion',
          analyzer: 'autocomplete_analyzer',
          contexts: [
            {
              name: 'type',
              type: 'category'
            }
          ]
        },
        weight: { type: 'integer' },
        category: { type: 'keyword' }
      }
    }
  }
};

// Function to create indexes
async function createIndexes() {
  try {
    // Check if properties index exists
    const propertiesExists = await esClient.indices.exists({ index: PROPERTIES_INDEX });
    
    if (!propertiesExists) {
      await esClient.indices.create(propertyIndexMapping);
      console.log(`✅ Index '${PROPERTIES_INDEX}' created with fuzzy search mapping`);
    } else {
      console.log(`ℹ️ Index '${PROPERTIES_INDEX}' already exists`);
    }
    
    // Check if suggestions index exists
    const suggestionsExists = await esClient.indices.exists({ index: SEARCH_SUGGESTIONS_INDEX });
    
    if (!suggestionsExists) {
      await esClient.indices.create(suggestionsIndexMapping);
      console.log(`✅ Index '${SEARCH_SUGGESTIONS_INDEX}' created`);
    } else {
      console.log(`ℹ️ Index '${SEARCH_SUGGESTIONS_INDEX}' already exists`);
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error creating Elasticsearch indexes:', error);
    return false;
  }
}

// Function to index a property
async function indexProperty(property) {
  try {
    const result = await esClient.index({
      index: PROPERTIES_INDEX,
      id: property.id.toString(),
      body: {
        title: property.title,
        description: property.description,
        city: property.city,
        sub_city: property.sub_city,
        price: property.price,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        area_sqm: property.area_sqm,
        location: property.latitude && property.longitude 
          ? { lat: property.latitude, lon: property.longitude }
          : null,
        amenities: property.amenities,
        property_type: property.property_type,
        is_available: property.is_available,
        is_featured: property.is_featured,
        rating: property.rating,
        view_count: property.view_count,
        created_at: property.created_at
      }
    });
    
    console.log(`📄 Indexed property ${property.id}: ${property.title}`);
    return result;
  } catch (error) {
    console.error(`❌ Error indexing property ${property.id}:`, error);
    return null;
  }
}

// Function to bulk index properties
async function bulkIndexProperties(properties) {
  const body = [];
  
  for (const property of properties) {
    body.push({ index: { _index: PROPERTIES_INDEX, _id: property.id.toString() } });
    body.push({
      title: property.title,
      description: property.description,
      city: property.city,
      sub_city: property.sub_city,
      price: property.price,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area_sqm: property.area_sqm,
      location: property.latitude && property.longitude 
        ? { lat: property.latitude, lon: property.longitude }
        : null,
      amenities: property.amenities,
      property_type: property.property_type,
      is_available: property.is_available,
      rating: property.rating,
      created_at: property.created_at
    });
  }
  
  try {
    const result = await esClient.bulk({ body });
    console.log(`✅ Bulk indexed ${properties.length} properties`);
    return result;
  } catch (error) {
    console.error('❌ Bulk indexing failed:', error);
    return null;
  }
}

// Function to search properties with fuzzy matching (DB-05)
async function searchProperties({ query, city, minPrice, maxPrice, bedrooms, lat, lng, radius = 5 }) {
  const must = [];
  const filter = [];
  
  // Fuzzy search on title and description
  if (query) {
    must.push({
      multi_match: {
        query: query,
        fields: ['title^3', 'description', 'city^2'],
        fuzziness: 'AUTO',  // Handles typos: "Mekele" vs "Mekelle"
        operator: 'and'
      }
    });
  }
  
  // City filter with fuzzy support
  if (city) {
    must.push({
      match: {
        city: {
          query: city,
          fuzziness: 'AUTO',
          operator: 'and'
        }
      }
    });
  }
  
  // Price range filter
  if (minPrice || maxPrice) {
    const range = {};
    if (minPrice) range.gte = minPrice;
    if (maxPrice) range.lte = maxPrice;
    filter.push({ range: { price: range } });
  }
  
  // Bedrooms filter
  if (bedrooms) {
    filter.push({ term: { bedrooms: parseInt(bedrooms) } });
  }
  
  // Geo-spatial filter (DB-02)
  if (lat && lng) {
    filter.push({
      geo_distance: {
        distance: `${radius}km`,
        location: { lat: parseFloat(lat), lon: parseFloat(lng) }
      }
    });
  }
  
  const searchBody = {
    query: {
      bool: {
        must: must.length > 0 ? must : [{ match_all: {} }],
        filter: filter
      }
    },
    sort: [
      { rating: { order: 'desc' } },
      { view_count: { order: 'desc' } }
    ],
    size: 50
  };
  
  try {
    const result = await esClient.search({
      index: PROPERTIES_INDEX,
      body: searchBody
    });
    
    return result.hits.hits.map(hit => ({
      id: hit._id,
      score: hit._score,
      ...hit._source
    }));
  } catch (error) {
    console.error('Search failed:', error);
    return [];
  }
}

// Function to get search suggestions (autocomplete)
async function getSearchSuggestions(prefix, type = 'city') {
  try {
    const result = await esClient.search({
      index: SEARCH_SUGGESTIONS_INDEX,
      body: {
        suggest: {
          suggestions: {
            prefix: prefix,
            completion: {
              field: 'suggestion',
              size: 10,
              contexts: { type: [type] }
            }
          }
        }
      }
    });
    
    const suggestions = result.suggest?.suggestions[0]?.options || [];
    return suggestions.map(s => ({ text: s.text, score: s._score }));
  } catch (error) {
    console.error('Suggestion failed:', error);
    return [];
  }
}

// Function to index search suggestions (cities, property types)
async function indexSearchSuggestions() {
  const cities = [
    'Addis Ababa', 'Bahir Dar', 'Dire Dawa', 'Mekelle', 'Gondar', 
    'Hawassa', 'Jimma', 'Adama', 'Dessie', 'Harar', 'Debre Birhan'
  ];
  
  const body = [];
  
  for (const city of cities) {
    body.push({ index: { _index: SEARCH_SUGGESTIONS_INDEX } });
    body.push({
      suggestion: {
        input: [city, city.toLowerCase(), city.toUpperCase()],
        weight: 10,
        contexts: { type: 'city' }
      },
      category: 'city'
    });
  }
  
  // Add property types as suggestions
  const propertyTypes = ['apartment', 'house', 'condo', 'villa', 'studio', 'commercial'];
  for (const type of propertyTypes) {
    body.push({ index: { _index: SEARCH_SUGGESTIONS_INDEX } });
    body.push({
      suggestion: {
        input: [type, type + 's'],
        weight: 5,
        contexts: { type: 'property_type' }
      },
      category: 'property_type'
    });
  }
  
  try {
    await esClient.bulk({ body });
    console.log(`✅ Indexed ${cities.length + propertyTypes.length} search suggestions`);
  } catch (error) {
    console.error('Failed to index suggestions:', error);
  }
}

// Function to delete index
async function deleteIndex(indexName) {
  try {
    await esClient.indices.delete({ index: indexName });
    console.log(`🗑️ Index '${indexName}' deleted`);
    return true;
  } catch (error) {
    console.error(`Failed to delete index '${indexName}':`, error);
    return false;
  }
}

// Function to get index stats
async function getIndexStats() {
  try {
    const stats = await esClient.indices.stats({ index: PROPERTIES_INDEX });
    return {
      total_documents: stats.indices[PROPERTIES_INDEX]?.total?.docs?.count || 0,
      total_size: stats.indices[PROPERTIES_INDEX]?.total?.store?.size_in_bytes || 0,
      total_shards: stats.indices[PROPERTIES_INDEX]?.shards?.total || 0
    };
  } catch (error) {
    console.error('Failed to get index stats:', error);
    return {};
  }
}

// Initialize Elasticsearch
async function initializeElasticsearch() {
  await createIndexes();
  await indexSearchSuggestions();
  const stats = await getIndexStats();
  console.log(`📊 Elasticsearch stats:`, stats);
}

// Example: Fuzzy search query for "Mekele" (should match "Mekelle")
async function testFuzzySearch() {
  console.log('\n🔍 Testing fuzzy search...');
  console.log('Searching for "Mekele" (should match "Mekelle"):');
  
  const results = await searchProperties({ query: 'Mekele' });
  console.log(`Found ${results.length} results:`, results.map(r => r.city));
}

module.exports = {
  esClient,
  PROPERTIES_INDEX,
  createIndexes,
  indexProperty,
  bulkIndexProperties,
  searchProperties,
  getSearchSuggestions,
  indexSearchSuggestions,
  deleteIndex,
  getIndexStats,
  initializeElasticsearch,
  testFuzzySearch
};

// Run initialization if executed directly
if (require.main === module) {
  initializeElasticsearch().then(() => {
    console.log('\n✅ Elasticsearch setup complete!');
    process.exit(0);
  }).catch(err => {
    console.error('❌ Setup failed:', err);
    process.exit(1);
  });
}