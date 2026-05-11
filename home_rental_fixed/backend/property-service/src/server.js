const express = require('express');
const propertyController = require('./controllers/propertyController');
const searchService = require('./services/searchService');
const db = require('./db/postgres');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'property-service' });
});

app.get('/properties', propertyController.getAll);
app.get('/properties/:id', propertyController.getById);
app.post('/properties', propertyController.create);
app.put('/properties/:id', propertyController.update);
app.delete('/properties/:id', propertyController.delete);

// DB-02 + DB-05: Geo-spatial + fuzzy search
app.get('/search', async (req, res) => {
  const results = await searchService.search(req.query);
  res.json({ success: true, data: results });
});

app.listen(PORT, () => {
  console.log(`Property Service running on port ${PORT}`);
  db.connect();
});