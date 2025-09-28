const PDFProcessor = require('./services/pdfProcessor');
const EmbeddingService = require('./services/embeddingService');
const VectorStore = require('./services/vectorStore');
const DocumentRetriever = require('./services/retriever');

class RAGPipeline {
  constructor() {
    this.pdfProcessor = new PDFProcessor();
    this.embeddingService = new EmbeddingService();
    this.vectorStore = new VectorStore();
    this.retriever = new DocumentRetriever();
    this.isInitialized = false;
  }

  async initialize() {
    try {
      console.log('🚀 Initializing RAG Pipeline...');

      await this.vectorStore.initialize();
      await this.retriever.initialize();

      // Check if we need to ingest documents
      const info = await this.vectorStore.getCollectionInfo();

      if (info.document_count === 0) {
        console.log('📭 Vector store is empty. Starting document ingestion...');
        await this.ingestDocuments();
      } else {
        console.log(`📚 Vector store already contains ${info.document_count} documents`);
      }

      this.isInitialized = true;
      console.log('✅ RAG Pipeline initialized successfully');

      return this;
    } catch (error) {
      console.error('❌ Error initializing RAG Pipeline:', error);
      throw error;
    }
  }

  async ingestDocuments() {
    try {
      console.log('📥 Starting document ingestion pipeline...');

      // Step 1: Process PDFs and create chunks
      console.log('1️⃣ Processing PDFs...');
      const chunks = await this.pdfProcessor.processAndSplit();

      if (chunks.length === 0) {
        throw new Error('No documents found to ingest');
      }

      // Step 2: Generate embeddings
      console.log('2️⃣ Generating embeddings...');
      const texts = chunks.map(chunk => chunk.content);
      const embeddings = await this.embeddingService.generateEmbeddings(texts);

      // Step 3: Store in vector database
      console.log('3️⃣ Storing in vector database...');
      const result = await this.vectorStore.addDocuments(chunks, embeddings);

      console.log('✅ Document ingestion completed successfully');
      console.log(`   📄 Processed documents: ${result.added}`);
      console.log(`   📊 Total documents in store: ${result.total}`);

      return result;
    } catch (error) {
      console.error('❌ Error during document ingestion:', error);
      throw error;
    }
  }

  async query(userQuery, options = {}) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      console.log(`💬 Processing query: "${userQuery}"`);

      // Retrieve relevant documents
      const retrievalResult = await this.retriever.retrieve(userQuery, options);

      if (retrievalResult.documents.length === 0) {
        return {
          query: userQuery,
          hasContext: false,
          context: '',
          sources: [],
          message: 'No relevant documents found for this query.',
        };
      }

      // Prepare sources information
      const sources = retrievalResult.documents.map(doc => ({
        source: doc.metadata?.source || 'unknown',
        chunk_index: doc.metadata?.chunk_index,
        similarity_score: doc.similarity_score,
        preview: doc.preview,
      }));

      console.log(`✅ Query processed successfully`);
      console.log(`   📄 Retrieved ${retrievalResult.documents.length} relevant chunks`);
      console.log(`   📝 Context length: ${retrievalResult.context_length} characters`);

      return {
        query: userQuery,
        hasContext: true,
        context: retrievalResult.context,
        sources: sources,
        total_results: retrievalResult.total_results,
        retrieval_info: retrievalResult.retrieval_info,
      };
    } catch (error) {
      console.error('❌ Error processing query:', error);
      throw error;
    }
  }

  async getRelevantContext(userQuery, maxLength = 3000) {
    try {
      const result = await this.query(userQuery, {
        maxContextLength: maxLength,
        topK: 5,
        scoreThreshold: 0.1,
      });

      return result.hasContext ? result.context : '';
    } catch (error) {
      console.error('❌ Error getting relevant context:', error);
      return '';
    }
  }

  async searchDocuments(userQuery, limit = 10) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      return await this.retriever.searchSimilarDocuments(userQuery, limit);
    } catch (error) {
      console.error('❌ Error searching documents:', error);
      return [];
    }
  }

  async reingestDocuments() {
    try {
      console.log('🔄 Reingesting documents...');

      // Clear existing documents
      await this.vectorStore.deleteAll();

      // Reingest all documents
      await this.ingestDocuments();

      console.log('✅ Documents reingested successfully');
    } catch (error) {
      console.error('❌ Error reingesting documents:', error);
      throw error;
    }
  }

  async healthCheck() {
    try {
      console.log('🔍 Running RAG Pipeline health check...');

      const retrieverHealthy = await this.retriever.healthCheck();
      const embeddingModelInfo = this.embeddingService.getModelInfo();

      const health = {
        status: retrieverHealthy ? 'healthy' : 'unhealthy',
        initialized: this.isInitialized,
        embedding_model: embeddingModelInfo,
        vector_store: await this.vectorStore.getCollectionInfo(),
      };

      console.log('📋 Health Check Results:', JSON.stringify(health, null, 2));

      return health;
    } catch (error) {
      console.error('❌ Health check failed:', error);
      return {
        status: 'unhealthy',
        error: error.message,
      };
    }
  }

  async getSystemInfo() {
    try {
      const embeddingInfo = this.embeddingService.getModelInfo();
      const vectorStoreInfo = await this.vectorStore.getCollectionInfo();

      return {
        rag_pipeline: {
          version: '1.0.0',
          initialized: this.isInitialized,
        },
        embedding_service: embeddingInfo,
        vector_store: vectorStoreInfo,
      };
    } catch (error) {
      console.error('❌ Error getting system info:', error);
      return { error: error.message };
    }
  }
}

module.exports = RAGPipeline;