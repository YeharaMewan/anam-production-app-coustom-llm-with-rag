const { v4: uuidv4 } = require('uuid');
const FileVectorStore = require('../config/database');

class VectorStore {
  constructor() {
    this.fileStore = new FileVectorStore();
    this.collection = null;
  }

  async initialize() {
    try {
      this.collection = await this.fileStore.initialize();
      return this.collection;
    } catch (error) {
      console.error('❌ Error initializing VectorStore:', error);
      throw error;
    }
  }

  async addDocuments(documents, embeddings) {
    try {
      if (!this.collection) {
        await this.initialize();
      }

      if (documents.length !== embeddings.length) {
        throw new Error(`Mismatch: ${documents.length} documents vs ${embeddings.length} embeddings`);
      }

      console.log(`💾 Adding ${documents.length} documents to vector store...`);

      // Add documents to collection
      documents.forEach((doc, index) => {
        const docId = doc.id || `doc_${uuidv4()}`;

        const docData = {
          id: docId,
          content: doc.content,
          embedding: embeddings[index],
          metadata: {
            ...doc.metadata,
            doc_index: index,
            added_at: new Date().toISOString(),
          },
        };

        this.collection.documents.push(docData);
      });

      // Save to file
      await this.fileStore.save();

      console.log(`✅ Successfully added ${documents.length} documents to vector store`);
      console.log(`📊 Total documents in collection: ${this.collection.documents.length}`);

      return {
        added: documents.length,
        total: this.collection.documents.length,
        ids: this.collection.documents.slice(-documents.length).map(d => d.id),
      };
    } catch (error) {
      console.error('❌ Error adding documents to vector store:', error);
      throw error;
    }
  }

  async search(queryEmbedding, topK = 5, scoreThreshold = 0.0) {
    try {
      if (!this.collection) {
        await this.initialize();
      }

      console.log(`🔍 Searching vector store (top_k=${topK}, threshold=${scoreThreshold})`);

      if (this.collection.documents.length === 0) {
        console.log('📭 No documents found');
        return [];
      }

      // Calculate similarities
      const results = [];

      for (const doc of this.collection.documents) {
        const similarity = this.fileStore.cosineSimilarity(queryEmbedding, doc.embedding);

        if (similarity >= scoreThreshold) {
          results.push({
            id: doc.id,
            content: doc.content,
            metadata: doc.metadata,
            similarity_score: similarity,
            distance: 1 - similarity, // Convert similarity to distance
          });
        }
      }

      // Sort by similarity score (highest first) and limit results
      results.sort((a, b) => b.similarity_score - a.similarity_score);
      const topResults = results.slice(0, topK);

      // Add rank to results
      topResults.forEach((result, index) => {
        result.rank = index + 1;
      });

      console.log(`📄 Retrieved ${topResults.length} documents (after filtering)`);

      return topResults;
    } catch (error) {
      console.error('❌ Error searching vector store:', error);
      throw error;
    }
  }

  async getCollectionInfo() {
    try {
      if (!this.collection) {
        await this.initialize();
      }

      return {
        name: this.fileStore.collectionName,
        document_count: this.collection.documents.length,
        persist_path: this.fileStore.persistPath,
        data_file: this.fileStore.dataFile,
      };
    } catch (error) {
      console.error('❌ Error getting collection info:', error);
      throw error;
    }
  }

  async deleteAll() {
    try {
      if (!this.collection) {
        await this.initialize();
      }

      await this.fileStore.reset();
      console.log('🗑️ All documents deleted from vector store');
    } catch (error) {
      console.error('❌ Error deleting documents:', error);
      throw error;
    }
  }

  async healthCheck() {
    try {
      const info = await this.getCollectionInfo();
      console.log('💚 Vector store health check passed');
      console.log(`   Collection: ${info.name}`);
      console.log(`   Documents: ${info.document_count}`);
      console.log(`   Path: ${info.persist_path}`);
      return true;
    } catch (error) {
      console.error('💔 Vector store health check failed:', error);
      return false;
    }
  }
}

module.exports = VectorStore;