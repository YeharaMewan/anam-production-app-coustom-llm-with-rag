const fs = require('fs');
const path = require('path');

class FileVectorStore {
  constructor() {
    this.collection = null;
    this.collectionName = 'rise_tech_village_docs';
    this.persistPath = path.join(__dirname, '../data/vectorstore');
    this.dataFile = path.join(this.persistPath, 'documents.json');
  }

  async initialize() {
    try {
      console.log('🔌 Initializing File Vector Store...');

      // Ensure directory exists
      if (!fs.existsSync(this.persistPath)) {
        fs.mkdirSync(this.persistPath, { recursive: true });
        console.log(`📁 Created directory: ${this.persistPath}`);
      }

      // Initialize collection data structure
      this.collection = {
        name: this.collectionName,
        documents: [],
        metadata: {
          description: 'Rise Tech Village document embeddings for RAG',
          created_at: new Date().toISOString(),
        },
      };

      // Load existing data if available
      if (fs.existsSync(this.dataFile)) {
        const data = fs.readFileSync(this.dataFile, 'utf8');
        this.collection = JSON.parse(data);
        console.log(`📚 Loaded existing collection: ${this.collectionName}`);
      }

      console.log(`✅ File Vector Store initialized. Collection: ${this.collectionName}`);
      console.log(`📊 Existing documents: ${this.collection.documents.length}`);

      return this.collection;
    } catch (error) {
      console.error('❌ Error initializing File Vector Store:', error);
      throw error;
    }
  }

  async save() {
    try {
      fs.writeFileSync(this.dataFile, JSON.stringify(this.collection, null, 2));
    } catch (error) {
      console.error('❌ Error saving vector store:', error);
      throw error;
    }
  }

  async getCollection() {
    if (!this.collection) {
      await this.initialize();
    }
    return this.collection;
  }

  async reset() {
    try {
      this.collection.documents = [];
      await this.save();
      console.log('🗑️ Collection reset successfully');
    } catch (error) {
      console.error('❌ Error resetting collection:', error);
      throw error;
    }
  }

  // Utility function to calculate cosine similarity
  cosineSimilarity(vectorA, vectorB) {
    if (vectorA.length !== vectorB.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      normA += vectorA[i] * vectorA[i];
      normB += vectorB[i] * vectorB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (normA * normB);
  }
}

module.exports = FileVectorStore;