const { Client } = require('@elastic/elasticsearch');

const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://elasticsearch:9200',
  maxRetries: 3,
  requestTimeout: 30000
});

// DB-05: Create index with fuzzy search mapping
const createIndex = async () => {
  const exists = await esClient.indices.exists({ index: 'properties' });
  
  if (!exists) {
    await esClient.indices.create({
      index: 'properties',
      body: {
        mappings: {
          properties: {
            title: { type: 'text', analyzer: 'standard', fields: { keyword: { type: 'keyword' } } },
            description: { type: 'text', analyzer: 'standard' },
            city: { type: 'text', analyzer: 'standard', fields: { keyword: { type: 'keyword' } } },
            price: { type: 'float' },
            bedrooms: { type: 'integer' },
            location: { type: 'geo_point' }
          }
        },
        settings: {
          analysis: {
            analyzer: {
              standard_analyzer: { type: 'standard', stopwords: '_english_' }
            }
          }
        }
      }
    });
    console.log('Elasticsearch index created');
  }
};

module.exports = { esClient, createIndex };