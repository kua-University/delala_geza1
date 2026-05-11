// DB-02: Geo-spatial + DB-05: Fuzzy search
const { Client } = require('@elastic/elasticsearch');
const db = require('../db/postgres');

const esClient = new Client({ node: process.env.ELASTICSEARCH_URL || 'http://elasticsearch:9200' });

class SearchService {
  // DB-02: Geo-spatial search with PostGIS
  async geoSearch(lat, lng, radiusKm = 5, filters = {}) {
    const query = `
      SELECT *, ST_Distance(
        location, 
        ST_SetSRID(ST_MakePoint($1, $2), 4326)
      ) as distance
      FROM properties
      WHERE ST_DWithin(
        location, 
        ST_SetSRID(ST_MakePoint($1, $2), 4326), 
        $3 * 1000
      )
      ${filters.minPrice ? 'AND price >= $4' : ''}
      ${filters.maxPrice ? `AND price <= $${filters.minPrice ? 5 : 4}` : ''}
      ORDER BY distance
      LIMIT 50
    `;
    
    const params = [lng, lat, radiusKm];
    if (filters.minPrice) params.push(filters.minPrice);
    if (filters.maxPrice) params.push(filters.maxPrice);
    
    const result = await db.query(query, params);
    return result.rows;
  }
  
  // DB-05: Fuzzy search with Elasticsearch (handles typos: "Mekele" vs "Mekelle")
  async fuzzySearch(query, filters = {}) {
    const esQuery = {
      index: 'properties',
      body: {
        query: {
          bool: {
            must: [
              {
                multi_match: {
                  query: query,
                  fields: ['title^3', 'description', 'city^2'],
                  fuzziness: 'AUTO',
                  operator: 'and'
                }
              }
            ],
            filter: []
          }
        }
      }
    };
    
    if (filters.minPrice) {
      esQuery.body.query.bool.filter.push({ range: { price: { gte: filters.minPrice } } });
    }
    if (filters.maxPrice) {
      esQuery.body.query.bool.filter.push({ range: { price: { lte: filters.maxPrice } } });
    }
    if (filters.bedrooms) {
      esQuery.body.query.bool.filter.push({ term: { bedrooms: filters.bedrooms } });
    }
    
    const result = await esClient.search(esQuery);
    return result.hits.hits.map(hit => hit._source);
  }
  
  // Combined search: geo-spatial + fuzzy
  async search({ q, lat, lng, radius = 5, minPrice, maxPrice, bedrooms }) {
    let results = [];
    
    // If location provided, do geo-spatial search
    if (lat && lng) {
      results = await this.geoSearch(lat, lng, radius, { minPrice, maxPrice });
    }
    
    // If text query provided, do fuzzy search
    if (q && q.length >= 2) {
      const fuzzyResults = await this.fuzzySearch(q, { minPrice, maxPrice, bedrooms });
      
      // Merge results, prioritizing exact matches
      const merged = [...results];
      for (const item of fuzzyResults) {
        if (!merged.find(m => m.id === item.id)) {
          merged.push(item);
        }
      }
      results = merged;
    }
    
    return {
      count: results.length,
      results,
      search_mode: `${lat && lng ? 'geo' : ''}${q ? 'fuzzy' : ''}`
    };
  }
}

module.exports = new SearchService();