const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const TextSplitter = require('../utils/textSplitter');

class PDFProcessor {
  constructor(pdfDirectory = '../../pdf') {
    this.pdfDirectory = path.resolve(__dirname, pdfDirectory);
    this.textSplitter = new TextSplitter(1000, 200);
  }

  async processPDF(pdfPath) {
    try {
      console.log(`📖 Processing PDF: ${path.basename(pdfPath)}`);

      // Read PDF file
      const pdfBuffer = fs.readFileSync(pdfPath);

      // Extract text from PDF
      const data = await pdfParse(pdfBuffer);

      console.log(`📄 Extracted ${data.numpages} pages from ${path.basename(pdfPath)}`);
      console.log(`📝 Total text length: ${data.text.length} characters`);

      // Create document object
      const document = {
        content: data.text,
        metadata: {
          source: path.basename(pdfPath),
          source_path: pdfPath,
          file_type: 'pdf',
          total_pages: data.numpages,
          processing_date: new Date().toISOString(),
          text_length: data.text.length,
        },
      };

      return document;
    } catch (error) {
      console.error(`❌ Error processing PDF ${pdfPath}:`, error);
      throw error;
    }
  }

  async processAllPDFs() {
    try {
      console.log(`🔍 Looking for PDFs in: ${this.pdfDirectory}`);

      if (!fs.existsSync(this.pdfDirectory)) {
        throw new Error(`PDF directory does not exist: ${this.pdfDirectory}`);
      }

      const files = fs.readdirSync(this.pdfDirectory);
      const pdfFiles = files.filter(file => file.toLowerCase().endsWith('.pdf'));

      if (pdfFiles.length === 0) {
        console.log('⚠️ No PDF files found in directory');
        return [];
      }

      console.log(`📁 Found ${pdfFiles.length} PDF file(s): ${pdfFiles.join(', ')}`);

      const documents = [];

      for (const pdfFile of pdfFiles) {
        const pdfPath = path.join(this.pdfDirectory, pdfFile);
        const document = await this.processPDF(pdfPath);
        documents.push(document);
      }

      console.log(`✅ Successfully processed ${documents.length} PDF files`);
      return documents;
    } catch (error) {
      console.error('❌ Error processing PDFs:', error);
      throw error;
    }
  }

  async processAndSplit() {
    try {
      // Process all PDFs
      const documents = await this.processAllPDFs();

      if (documents.length === 0) {
        return [];
      }

      // Split documents into chunks
      const chunks = this.textSplitter.splitDocuments(documents);

      // Add unique IDs to chunks
      chunks.forEach((chunk, index) => {
        chunk.id = `chunk_${index}_${Date.now()}`;
      });

      console.log(`🔄 Total chunks created: ${chunks.length}`);

      // Show example chunk
      if (chunks.length > 0) {
        console.log(`📋 Example chunk:`);
        console.log(`   Content preview: ${chunks[0].content.substring(0, 150)}...`);
        console.log(`   Metadata: ${JSON.stringify(chunks[0].metadata, null, 2)}`);
      }

      return chunks;
    } catch (error) {
      console.error('❌ Error in processAndSplit:', error);
      throw error;
    }
  }
}

module.exports = PDFProcessor;