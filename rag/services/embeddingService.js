const OpenAI = require('openai');

class EmbeddingService {
  constructor(apiKey = null) {
    this.openai = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY,
    });
    this.model = 'text-embedding-3-small';
    this.dimension = 1536; // text-embedding-3-small dimension
  }

  async generateEmbedding(text) {
    try {
      if (!text || text.trim().length === 0) {
        throw new Error('Text cannot be empty');
      }

      const response = await this.openai.embeddings.create({
        model: this.model,
        input: text.replace(/\n/g, ' ').trim(),
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('❌ Error generating single embedding:', error);
      throw error;
    }
  }

  async generateEmbeddings(texts) {
    try {
      console.log(`🔢 Generating embeddings for ${texts.length} texts using ${this.model}...`);

      if (!texts || texts.length === 0) {
        throw new Error('Texts array cannot be empty');
      }

      // Clean texts and filter out empty ones
      const cleanTexts = texts
        .map(text => text.replace(/\n/g, ' ').trim())
        .filter(text => text.length > 0);

      if (cleanTexts.length === 0) {
        throw new Error('No valid texts to process after cleaning');
      }

      // OpenAI API has a limit on batch size, so we'll process in chunks
      const batchSize = 100;
      const allEmbeddings = [];

      for (let i = 0; i < cleanTexts.length; i += batchSize) {
        const batch = cleanTexts.slice(i, i + batchSize);

        console.log(`📤 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(cleanTexts.length / batchSize)} (${batch.length} texts)`);

        const response = await this.openai.embeddings.create({
          model: this.model,
          input: batch,
        });

        const batchEmbeddings = response.data.map(item => item.embedding);
        allEmbeddings.push(...batchEmbeddings);

        // Add small delay to avoid rate limits
        if (i + batchSize < cleanTexts.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      console.log(`✅ Generated ${allEmbeddings.length} embeddings (${this.dimension}D)`);

      // Verify embedding dimensions
      if (allEmbeddings.length > 0 && allEmbeddings[0].length !== this.dimension) {
        console.warn(`⚠️ Unexpected embedding dimension: ${allEmbeddings[0].length} (expected ${this.dimension})`);
      }

      return allEmbeddings;
    } catch (error) {
      console.error('❌ Error generating embeddings:', error);
      throw error;
    }
  }

  async generateQueryEmbedding(query) {
    try {
      console.log(`🔍 Generating query embedding: "${query.substring(0, 50)}..."`);

      const embedding = await this.generateEmbedding(query);

      console.log(`✅ Query embedding generated (${embedding.length}D)`);
      return embedding;
    } catch (error) {
      console.error('❌ Error generating query embedding:', error);
      throw error;
    }
  }

  getModelInfo() {
    return {
      model: this.model,
      dimension: this.dimension,
      provider: 'OpenAI',
    };
  }
}

module.exports = EmbeddingService;