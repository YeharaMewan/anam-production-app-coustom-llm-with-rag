const EmbeddingService = require('./embeddingService');
const VectorStore = require('./vectorStore');

class DocumentRetriever {
  constructor() {
    this.embeddingService = new EmbeddingService();
    this.vectorStore = new VectorStore();
    this.initialized = false;
  }

  async initialize() {
    try {
      if (this.initialized) return;

      console.log('🚀 Initializing DocumentRetriever...');

      await this.vectorStore.initialize();

      // Check if vector store has documents
      const info = await this.vectorStore.getCollectionInfo();
      console.log(`📚 Vector store ready with ${info.document_count} documents`);

      this.initialized = true;
    } catch (error) {
      console.error('❌ Error initializing DocumentRetriever:', error);
      throw error;
    }
  }

  async retrieve(query, options = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const {
        topK = 5,
        scoreThreshold = 0.1,
        includeMetadata = true,
        maxContextLength = 3000,
      } = options;

      console.log(`🔍 Retrieving documents for query: "${query.substring(0, 100)}..."`);
      console.log(`   Settings: top_k=${topK}, threshold=${scoreThreshold}`);

      // Generate query embedding
      const queryEmbedding = await this.embeddingService.generateQueryEmbedding(query);

      // Search vector store
      const results = await this.vectorStore.search(queryEmbedding, topK, scoreThreshold);

      if (results.length === 0) {
        return {
          query,
          documents: [],
          context: '',
          total_results: 0,
          retrieval_info: {
            top_k: topK,
            score_threshold: scoreThreshold,
            max_context_length: maxContextLength,
          },
        };
      }

      // Sort by similarity score (highest first)
      results.sort((a, b) => b.similarity_score - a.similarity_score);

      // Build context string with length limit
      let context = '';
      const includedDocuments = [];

      for (const result of results) {
        const docText = result.content;

        // Check if adding this document would exceed context length
        if (context.length + docText.length + 2 > maxContextLength && context.length > 0) {
          console.log(`📏 Context length limit reached (${maxContextLength} chars)`);
          break;
        }

        context += docText + '\n\n';
        includedDocuments.push({
          id: result.id,
          content: result.content,
          similarity_score: result.similarity_score,
          rank: result.rank,
          metadata: includeMetadata ? result.metadata : null,
          preview: result.content.substring(0, 150) + '...',
        });
      }

      // Remove trailing newlines
      context = context.trim();

      console.log(`📄 Retrieved ${includedDocuments.length} documents`);
      console.log(`📝 Context length: ${context.length} characters`);
      console.log(`🎯 Top similarity score: ${results[0].similarity_score.toFixed(4)}`);

      return {
        query,
        documents: includedDocuments,
        context,
        total_results: results.length,
        included_in_context: includedDocuments.length,
        context_length: context.length,
        retrieval_info: {
          top_k: topK,
          score_threshold: scoreThreshold,
          max_context_length: maxContextLength,
          embedding_model: this.embeddingService.getModelInfo(),
        },
      };
    } catch (error) {
      console.error('❌ Error retrieving documents:', error);
      throw error;
    }
  }

  async getRelevantContext(query, options = {}) {
    try {
      const result = await this.retrieve(query, options);
      return result.context;
    } catch (error) {
      console.error('❌ Error getting relevant context:', error);
      return '';
    }
  }

  async searchSimilarDocuments(query, topK = 10) {
    try {
      const result = await this.retrieve(query, {
        topK,
        scoreThreshold: 0.0,
        includeMetadata: true
      });

      return result.documents.map(doc => ({
        id: doc.id,
        preview: doc.preview,
        similarity_score: doc.similarity_score,
        source: doc.metadata?.source || 'unknown',
        rank: doc.rank,
      }));
    } catch (error) {
      console.error('❌ Error searching similar documents:', error);
      return [];
    }
  }

  async healthCheck() {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const vectorStoreHealthy = await this.vectorStore.healthCheck();
      const embeddingModelInfo = this.embeddingService.getModelInfo();

      console.log('💚 DocumentRetriever health check:');
      console.log(`   Vector Store: ${vectorStoreHealthy ? 'Healthy' : 'Unhealthy'}`);
      console.log(`   Embedding Model: ${embeddingModelInfo.model} (${embeddingModelInfo.dimension}D)`);

      return vectorStoreHealthy;
    } catch (error) {
      console.error('💔 DocumentRetriever health check failed:', error);
      return false;
    }
  }
}

module.exports = DocumentRetriever;