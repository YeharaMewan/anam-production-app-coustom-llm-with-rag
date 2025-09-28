# RAG System for ANAM Project

This RAG (Retrieval Augmented Generation) system enables Cara to provide informed responses about The Rise Tech Village using documents from the `/pdf` folder.

## Architecture

```
PDF Documents → Text Chunking → OpenAI Embeddings → ChromaDB → Document Retrieval → Chat Integration
```

## Components

- **PDF Processor**: Extracts text from PDFs and splits into chunks
- **Embedding Service**: Generates embeddings using OpenAI's `text-embedding-3-small`
- **Vector Store**: Manages ChromaDB for persistent vector storage
- **Document Retriever**: Handles similarity search and context retrieval
- **RAG Pipeline**: Main controller orchestrating the entire process

## Setup

1. Install dependencies:
```bash
npm install chromadb pdf-parse uuid
```

2. Ensure your `.env` file contains:
```
OPENAI_API_KEY=your_openai_api_key_here
```

3. Place PDF documents in the `/pdf` folder

4. Start the server - RAG will initialize automatically:
```bash
node server.js
```

## API Endpoints

### Chat with RAG Integration
```bash
POST /api/chat-stream
```
The existing chat endpoint now automatically includes relevant context from The Rise Tech Village documents.

### RAG Management Endpoints

#### Health Check
```bash
GET /api/rag/health
```
Returns the health status of the RAG system.

#### System Information
```bash
GET /api/rag/info
```
Returns detailed information about the RAG system configuration.

#### Document Search
```bash
POST /api/rag/search
{
  "query": "your search query",
  "limit": 5
}
```
Search for similar documents without generating a chat response.

#### Reingest Documents
```bash
POST /api/rag/reingest
```
Reprocess and reingest all PDF documents (useful after adding new PDFs).

## How It Works

1. **Document Ingestion**: PDFs are processed, text is extracted and split into ~1000 character chunks
2. **Embedding Generation**: Each chunk is converted to a 1536-dimensional vector using OpenAI
3. **Vector Storage**: Embeddings are stored in ChromaDB with metadata
4. **Query Processing**: User queries are embedded and matched against stored documents
5. **Context Injection**: Relevant context is injected into Cara's system prompt
6. **Response Generation**: OpenAI generates responses using the retrieved context

## Features

- **Automatic Initialization**: RAG system starts with the server
- **Graceful Degradation**: If RAG fails, chat continues without context
- **Streaming Support**: Maintains real-time conversation flow
- **Context Relevance**: Only includes context above similarity threshold
- **Metadata Tracking**: Preserves source information and document structure
- **Error Handling**: Comprehensive error logging and recovery

## Configuration

Key parameters can be adjusted in the respective service files:

- **Chunk Size**: 1000 characters (in `textSplitter.js`)
- **Chunk Overlap**: 200 characters
- **Similarity Threshold**: 0.1 (configurable in retrieval)
- **Max Context Length**: 2000 characters
- **Embedding Model**: `text-embedding-3-small`

## File Structure

```
/rag
├── config/
│   └── database.js          # ChromaDB configuration
├── services/
│   ├── pdfProcessor.js      # PDF text extraction and chunking
│   ├── embeddingService.js  # OpenAI embeddings integration
│   ├── vectorStore.js       # ChromaDB operations
│   └── retriever.js         # Document retrieval logic
├── utils/
│   └── textSplitter.js      # Text chunking utilities
├── data/
│   └── vectorstore/         # ChromaDB persistent storage
├── index.js                 # Main RAG pipeline controller
└── README.md               # This file
```

## Troubleshooting

- **No context found**: Check if PDFs are in `/pdf` folder and system has ingested them
- **Embedding errors**: Verify OpenAI API key is set correctly
- **ChromaDB issues**: Check write permissions for `/rag/data/vectorstore` directory
- **Memory issues**: Reduce chunk size or context length for large documents

## Monitoring

Check the console logs for:
- 🚀 RAG system initialization
- 📄 Document processing progress
- 🔍 Context retrieval attempts
- ❌ Error messages and warnings

The RAG system provides detailed logging to help monitor performance and troubleshoot issues.