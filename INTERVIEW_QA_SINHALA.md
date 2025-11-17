# මෙම Project එක පදනම් කරගත් Interview Questions සහ Answers

## විෂය ගත කොටස්
1. [System Architecture & Design](#1-system-architecture--design)
2. [RAG (Retrieval-Augmented Generation) Implementation](#2-rag-retrieval-augmented-generation-implementation)
3. [Vector Databases & Embeddings](#3-vector-databases--embeddings)
4. [LLM Integration (OpenAI)](#4-llm-integration-openai)
5. [API Design & REST Endpoints](#5-api-design--rest-endpoints)
6. [PDF Processing & Text Chunking](#6-pdf-processing--text-chunking)
7. [Document Retrieval & Similarity Search](#7-document-retrieval--similarity-search)
8. [Frontend Development (Anam SDK)](#8-frontend-development-anam-sdk)
9. [Docker & Deployment](#9-docker--deployment)
10. [Performance & Optimization](#10-performance--optimization)
11. [Error Handling & Health Checks](#11-error-handling--health-checks)
12. [Security & Best Practices](#12-security--best-practices)

---

## 1. System Architecture & Design

### Q1.1: මෙම application එකේ high-level architecture එක විස්තර කරන්න?

**Answer:**
මෙය RAG (Retrieval-Augmented Generation) based conversational AI application එකක්. Architecture එකේ main components:

```
┌─────────────────┐
│   Frontend      │ (HTML/CSS/JS + Anam SDK)
│   (Browser)     │
└────────┬────────┘
         │
         │ HTTP/WebSocket
         ▼
┌─────────────────┐
│   Backend       │ (Node.js + Express)
│   Server        │
└────────┬────────┘
         │
    ┌────┴─────┬──────────┬─────────┐
    ▼          ▼          ▼         ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐
│  RAG   │ │OpenAI  │ │ Anam   │ │ Vector   │
│Pipeline│ │  API   │ │  API   │ │  Store   │
└────────┘ └────────┘ └────────┘ └──────────┘
    │                                 │
    ▼                                 ▼
┌─────────┐                    ┌──────────┐
│   PDF   │                    │File-based│
│Documents│                    │ChromaDB  │
└─────────┘                    └──────────┘
```

**Main Components:**
1. **Frontend**: Anam SDK සමග video persona interface
2. **Express Backend**: API endpoints සහ request handling
3. **RAG Pipeline**: Document processing, embedding, retrieval
4. **Vector Store**: File-based ChromaDB implementation
5. **OpenAI Integration**: LLM (GPT-4o-mini) සහ embeddings (text-embedding-3-small)
6. **Anam AI Platform**: Video persona/avatar support

---

### Q1.2: RAG system එක නැතුව regular chatbot එකක් සහ මේ system එකේ වෙනස මොකක්ද?

**Answer:**

**Regular Chatbot (LLM only):**
- LLM එකේ pre-trained knowledge පමණක් භාවිතා කරනවා
- Specific/proprietary documents ගැන දන්නේ නැහැ
- Outdated information ලබා දෙන්න පුළුවන්
- Hallucinations වැඩියි

**RAG-based System (මේ project එක):**
- **External knowledge source** (PDF documents) integrate කරනවා
- Query එකකට relevant documents retrieve කරලා context එක ලෙස LLM එකට දෙනවා
- **Up-to-date සහ accurate** information
- **Source attribution** - කොතනින්ද information එක ආවේ කියලා track කරනවා
- Hallucinations අඩු වෙනවා

**Pipeline:**
```
User Query → Generate Embedding → Vector Search → Retrieve Relevant Docs
→ Add to Context → LLM Response with Context → User
```

---

### Q1.3: Microservices architecture වෙනුවට monolithic architecture එක use කළේ ඇයි?

**Answer:**

මෙම project එකේ **monolithic architecture** හොඳ choice එකක් මොකද:

**ප්‍රතිලාභ:**
1. **Simplicity**: සියලු components එකම codebase එකේ
2. **Low Latency**: Inter-service network calls නැති නිසා fast
3. **Easy Deployment**: එක Docker container එකක්
4. **Development Speed**: Development සහ debugging පහසු
5. **Resource Efficiency**: Small scale application එකක් සඳහා overhead අඩු

**කවදාද Microservices යන්න ඕනේ:**
- Multiple teams work කරද්දී
- Different components independently scale කරන්න ඕනේ නම්
- Different tech stacks use කරන්න ඕනේ නම්
- High availability requirements

**මේ project එකේ scale:** Small to medium, එකම team එකක්, එකම tech stack (Node.js)

---

## 2. RAG (Retrieval-Augmented Generation) Implementation

### Q2.1: RAG pipeline එකේ steps මොනවාද?

**Answer:**

**RAG Pipeline Steps (`rag/index.js`):**

**1. Document Ingestion Phase (Offline/Startup):**
```javascript
PDF Files → PDF Processing → Text Extraction → Text Chunking
→ Generate Embeddings → Store in Vector DB
```

**2. Query Phase (Runtime):**
```javascript
User Query → Generate Query Embedding → Similarity Search
→ Retrieve Top-K Documents → Build Context → LLM Response
```

**Detailed Flow:**

**Ingestion:**
- `pdfProcessor.processAndSplit()` - PDF files read කරලා chunks හදනවා
- `embeddingService.generateEmbeddings()` - OpenAI embeddings generate කරනවා
- `vectorStore.addDocuments()` - Embeddings vector store එකේ save කරනවා

**Retrieval:**
- `embeddingService.generateQueryEmbedding(query)` - Query embedding generate කරනවා
- `vectorStore.search()` - Cosine similarity calculate කරලා top-k results ගන්නවා
- `retriever.retrieve()` - Context build කරලා return කරනවා

---

### Q2.2: RAG system එක initialize වෙන්නේ කොහොමද?

**Answer:**

**Initialization Process (`server.js:18-28`):**

```javascript
(async () => {
  try {
    console.log('🚀 Initializing RAG system...');
    await ragPipeline.initialize();
    ragInitialized = true;
    console.log('✅ RAG system ready!');
  } catch (error) {
    console.error('❌ RAG initialization failed:', error);
    console.log('⚠️ Server will continue without RAG functionality');
  }
})();
```

**RAGPipeline.initialize() (`rag/index.js:15-40`):**

1. **Vector Store Initialize**: `vectorStore.initialize()`
2. **Retriever Initialize**: `retriever.initialize()`
3. **Document Count Check**: Vector store empty ද බලනවා
4. **Conditional Ingestion**:
   - Document count = 0 නම් → `ingestDocuments()` call කරනවා
   - Documents තියෙනවා නම් → Skip ingestion

**Key Feature:**
- **Graceful degradation**: RAG fail වුණත් server එක run වෙනවා
- **Idempotent**: නැවත restart කළත් documents duplicate වෙන්නේ නැහැ

---

### Q2.3: Document ingestion process එක විස්තර කරන්න?

**Answer:**

**Document Ingestion (`rag/index.js:42-72`):**

```javascript
async ingestDocuments() {
  // Step 1: Process PDFs and create chunks
  const chunks = await this.pdfProcessor.processAndSplit();

  // Step 2: Generate embeddings
  const texts = chunks.map(chunk => chunk.content);
  const embeddings = await this.embeddingService.generateEmbeddings(texts);

  // Step 3: Store in vector database
  const result = await this.vectorStore.addDocuments(chunks, embeddings);

  return result;
}
```

**Step-by-Step:**

1. **PDF Processing**: `/pdf/` folder එකේ තියෙන සියලු PDFs read කරනවා
2. **Text Extraction**: `pdf-parse` library use කරලා text extract කරනවා
3. **Text Chunking**: 1000 characters chunks (200 overlap) හදනවා
4. **Batch Embedding**: 100 chunks per batch OpenAI API එකට යවනවා
5. **Vector Storage**: Embeddings metadata සමග file-based storage එකේ save කරනවා

**Output:**
```javascript
{
  added: 45,        // Number of chunks added
  total: 45,        // Total documents in store
  ids: [...]        // Document IDs
}
```

---

### Q2.4: Query time එකේ relevant context retrieve කරන්නේ කොහොමද?

**Answer:**

**Context Retrieval (`rag/index.js:121-134`):**

```javascript
async getRelevantContext(userQuery, maxLength = 3000) {
  const result = await this.query(userQuery, {
    maxContextLength: maxLength,
    topK: 5,
    scoreThreshold: 0.1,
  });

  return result.hasContext ? result.context : '';
}
```

**Parameters:**
- `topK = 5`: Most similar 5 documents retrieve කරනවා
- `scoreThreshold = 0.1`: Minimum similarity score
- `maxContextLength = 3000`: Maximum context characters

**Process:**
1. Query embedding generate කරනවා
2. Vector store එකේ similarity search කරනවා
3. Top-K results filter කරනවා (score > threshold)
4. Results descending order එකට sort කරනවා
5. Context string build කරනවා (max length limit එකක් තියෙනවා)
6. LLM එකට context pass කරනවා

**Used in:** `server.js:95-116` - Chat stream endpoint එකේ

---

## 3. Vector Databases & Embeddings

### Q3.1: Vector database එකක් කියන්නේ මොකක්ද සහ ඇයි use කරන්නේ?

**Answer:**

**Vector Database:**
High-dimensional vectors (embeddings) efficiently store කරලා search කරන්න හදපු specialized database එකක්.

**Traditional DB vs Vector DB:**

| Feature | Traditional DB | Vector DB |
|---------|---------------|-----------|
| Storage | Structured data (rows/columns) | Vector embeddings (arrays) |
| Query | Exact match (WHERE clause) | Similarity search (cosine) |
| Index | B-tree, Hash | HNSW, IVF, Annoy |
| Use Case | CRUD operations | Semantic search, RAG |

**ඇයි RAG සඳහා Vector DB අවශ්‍යද:**
1. **Semantic Search**: Keywords නොව meaning පදනම් කරගෙන search කරනවා
2. **Fast Retrieval**: Millions of vectors වලින් milliseconds වලට search කරනවා
3. **Scalability**: Large document collections handle කරනවා
4. **Similarity Scoring**: How relevant ද කියන score එකක් දෙනවා

---

### Q3.2: මෙම project එකේ use කරන vector database implementation එක විස්තර කරන්න?

**Answer:**

**File-based ChromaDB Implementation (`rag/config/database.js`):**

```javascript
class FileVectorStore {
  constructor() {
    this.collectionName = 'rise_tech_village_docs';
    this.persistPath = path.join(__dirname, '../data/vectorstore');
    this.dataFile = path.join(this.persistPath, 'documents.json');
  }

  cosineSimilarity(vecA, vecB) {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }
}
```

**Features:**
- **File-based**: JSON file එකේ save කරනවා (no external DB needed)
- **Cosine Similarity**: In-memory similarity calculation
- **Persistence**: Disk එකේ persist වෙනවා (`rag/data/vectorstore/documents.json`)
- **Simple**: No external dependencies

**Structure:**
```json
{
  "name": "rise_tech_village_docs",
  "documents": [
    {
      "id": "doc_uuid",
      "content": "text content...",
      "embedding": [0.123, -0.456, ...], // 1536-dimensional
      "metadata": {
        "source": "filename.pdf",
        "chunk_index": 0,
        "added_at": "2025-01-17T..."
      }
    }
  ]
}
```

---

### Q3.3: Embedding කියන්නේ මොකක්ද සහ generate කරන්නේ කොහොමද?

**Answer:**

**Embedding:**
Text එකක semantic meaning capture කරන numerical vector representation එකක්.

**Example:**
```
"The Rise Tech Village" → [0.123, -0.456, 0.789, ..., 0.234] (1536 numbers)
"Technology hub in Sri Lanka" → [0.118, -0.442, 0.801, ..., 0.221]
                                   ↑ Similar vectors (close meaning)
```

**Generation (`rag/services/embeddingService.js`):**

```javascript
async generateEmbedding(text) {
  const response = await this.openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.replace(/\n/g, ' ').trim(),
  });

  return response.data[0].embedding; // 1536-dimensional array
}
```

**Batch Processing:**
```javascript
async generateEmbeddings(texts) {
  const batchSize = 100;
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await this.openai.embeddings.create({
      model: this.model,
      input: batch,
    });
    allEmbeddings.push(...response.data.map(item => item.embedding));

    // Rate limit protection
    if (i + batchSize < texts.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return allEmbeddings;
}
```

**Model Details:**
- Model: `text-embedding-3-small`
- Dimension: 1536
- Provider: OpenAI
- Cost: Low (efficient for production)

---

### Q3.4: Cosine similarity කියන්නේ මොකක්ද සහ calculate කරන්නේ කොහොමද?

**Answer:**

**Cosine Similarity:**
Two vectors අතර angle එක measure කරලා similarity score එකක් (0 to 1) දෙනවා.

**Formula:**
```
similarity = (A · B) / (||A|| × ||B||)

A · B = dot product
||A|| = magnitude of vector A
||B|| = magnitude of vector B
```

**Implementation (`rag/config/database.js`):**

```javascript
cosineSimilarity(vecA, vecB) {
  // Dot product: A[0]*B[0] + A[1]*B[1] + ... + A[n]*B[n]
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);

  // Magnitude of A: √(A[0]² + A[1]² + ... + A[n]²)
  const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));

  // Magnitude of B
  const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));

  // Cosine similarity
  return dotProduct / (magnitudeA * magnitudeB);
}
```

**Interpretation:**
- **1.0**: Identical vectors (same meaning)
- **0.7-0.9**: Highly similar (related topics)
- **0.3-0.7**: Somewhat similar
- **0.0**: No similarity
- **-1.0**: Opposite meaning

**Usage in Search (`rag/services/vectorStore.js:67-112`):**
```javascript
async search(queryEmbedding, topK = 5, scoreThreshold = 0.0) {
  const results = [];

  for (const doc of this.collection.documents) {
    const similarity = this.fileStore.cosineSimilarity(queryEmbedding, doc.embedding);

    if (similarity >= scoreThreshold) {
      results.push({
        ...doc,
        similarity_score: similarity,
        distance: 1 - similarity
      });
    }
  }

  // Sort by similarity (highest first)
  results.sort((a, b) => b.similarity_score - a.similarity_score);
  return results.slice(0, topK);
}
```

---

## 4. LLM Integration (OpenAI)

### Q4.1: මෙම application එකේ LLM integration එක විස්තර කරන්න?

**Answer:**

**OpenAI Integration (`server.js`):**

**Two Main Uses:**
1. **Chat Completion** (GPT-4o-mini) - Conversations
2. **Embeddings** (text-embedding-3-small) - Vector search

**Chat Stream Endpoint (`server.js:83-151`):**
```javascript
app.post('/api/chat-stream', async (req, res) => {
  const { messages } = req.body;
  const lastUserMessage = messages.filter(msg => msg.role === 'user').pop()?.content;

  // Get RAG context
  const ragContext = await ragPipeline.getRelevantContext(lastUserMessage, 2000);

  // Build system message with context
  let systemMessage = `You are Cara, a helpful AI assistant...`;
  if (ragContext) {
    systemMessage += `\n\nIMPORTANT CONTEXT:\n${ragContext}`;
  }

  // Stream response
  const stream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'system', content: systemMessage }, ...messages],
    stream: true,
    temperature: 0.7,
  });

  // Forward stream to client
  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || '';
    if (content) {
      res.write(JSON.stringify({ content }) + '\n');
    }
  }

  res.end();
});
```

**Key Features:**
- **Streaming**: Real-time response chunks
- **RAG Integration**: Context automatically injected
- **Temperature 0.7**: Balanced creativity/accuracy

---

### Q4.2: Streaming response එක implement කළේ ඇයි සහ කොහොමද?

**Answer:**

**ඇයි Streaming:**

**Without Streaming:**
```
User sends message → Wait 10-20 seconds → Full response appears
❌ Poor UX (long wait)
❌ User doesn't know if system is working
```

**With Streaming:**
```
User sends message → Words appear one by one in real-time
✅ Better UX (immediate feedback)
✅ Feels more conversational
✅ User can start reading while response generates
```

**Implementation (`server.js:118-146`):**

```javascript
// Set headers for streaming
res.setHeader('Content-Type', 'text/event-stream');
res.setHeader('Cache-Control', 'no-cache');
res.setHeader('Connection', 'keep-alive');

// Create OpenAI stream
const stream = await openai.chat.completions.create({
  model: 'gpt-4o-mini',
  messages: [...],
  stream: true,  // ← Enable streaming
});

// Process stream chunks
for await (const chunk of stream) {
  const content = chunk.choices[0]?.delta?.content || '';
  if (content) {
    // Send each word/token immediately
    res.write(JSON.stringify({ content }) + '\n');
  }
}

res.end();
```

**HTTP Headers:**
- `Content-Type: text/event-stream` - Server-Sent Events (SSE)
- `Cache-Control: no-cache` - Don't cache streaming data
- `Connection: keep-alive` - Keep connection open

**Chunk Format:**
```json
{"content": "The"}
{"content": " Rise"}
{"content": " Tech"}
{"content": " Village"}
```

---

### Q4.3: System prompt එක design කරන විට මොනවා consider කළාද?

**Answer:**

**System Prompt Design (`server.js:92-115`):**

**Two Versions:**

**1. Anam Session Token (Frontend Persona):**
```javascript
systemPrompt: "You are Cara, a helpful AI assistant with detailed knowledge about
The Rise Tech Village. Be friendly, concise, and helpful in your responses.
Prioritize user wellbeing and avoid encouraging self-destructive behaviors.
Provide direct responses without unnecessary flattery or praise..."
```

**2. Chat Stream (Backend with RAG):**
```javascript
let systemMessage = 'You are Cara, a helpful AI assistant...';

if (ragContext) {
  systemMessage = `You are Cara, a helpful AI assistant with knowledge about
  The Rise Tech Village. Be friendly, concise, and conversational.

  IMPORTANT CONTEXT ABOUT THE RISE TECH VILLAGE:
  ${ragContext}

  Use this context to provide accurate information about The Rise Tech Village
  when relevant to the user's question. If the user asks about something not
  covered in the context, you can use your general knowledge but mention that
  you don't have specific details about that aspect. Keep responses under 100
  words unless specifically asked for detailed information.`;
}
```

**Design Principles:**

1. **Persona Definition**: "Cara" - Friendly AI assistant
2. **Knowledge Scope**: The Rise Tech Village domain expert
3. **Context Priority**: RAG context > General knowledge
4. **Response Length**: Concise (< 100 words) unless requested
5. **Honesty**: Admit when information not available
6. **Safety**: Mental health awareness, avoid harmful content
7. **Tone**: Professional but warm, no excessive praise
8. **Emojis**: Only if user uses first

---

### Q4.4: Temperature parameter එක මොකක්ද සහ 0.7 select කළේ ඇයි?

**Answer:**

**Temperature:**
LLM output එකේ randomness/creativity control කරන parameter එකක් (0.0 - 2.0)

**Scale:**
```
0.0 ════════════════ 1.0 ════════════════ 2.0
Deterministic       Balanced         Very Creative
(Same output)       (0.7)            (Random)
```

**Examples:**

**Temperature = 0.0:**
```
Q: "What is The Rise Tech Village?"
A: "The Rise Tech Village is a technology innovation hub located in Sri Lanka."
A: "The Rise Tech Village is a technology innovation hub located in Sri Lanka."
A: "The Rise Tech Village is a technology innovation hub located in Sri Lanka."
(Same every time)
```

**Temperature = 0.7:**
```
Q: "What is The Rise Tech Village?"
A: "The Rise Tech Village is a technology innovation hub in Sri Lanka."
A: "It's a tech innovation center located in Sri Lanka."
A: "The Rise Tech Village serves as a technology hub in Sri Lanka."
(Variations, but accurate)
```

**Temperature = 2.0:**
```
Q: "What is The Rise Tech Village?"
A: "A magical unicorn factory in the clouds!"
A: "Purple elephants dancing with laptops!"
(Too random, inaccurate)
```

**Why 0.7:**
- **Not too deterministic** (0.0) - Responses feel robotic
- **Not too random** (2.0) - May hallucinate or give weird answers
- **Balanced** - Natural conversation while staying accurate
- **Good for RAG** - Follows context but adds natural language flow

**Code:**
```javascript
const stream = await openai.chat.completions.create({
  model: 'gpt-4o-mini',
  messages: [...],
  stream: true,
  temperature: 0.7,  // ← Balanced creativity
});
```

---

## 5. API Design & REST Endpoints

### Q5.1: මෙම application එකේ තියෙන API endpoints මොනවාද?

**Answer:**

**API Endpoints:**

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/session-token` | Anam session token generate කරනවා |
| POST | `/api/chat-stream` | Streaming chat with RAG context |
| GET | `/api/rag/health` | RAG system health check |
| GET | `/api/rag/info` | RAG system information |
| POST | `/api/rag/search` | Direct document search |
| POST | `/api/rag/reingest` | Reingest all documents |

**Details:**

**1. Session Token (`server.js:34-80`):**
```javascript
POST /api/session-token
Response: { sessionToken: "eyJ..." }
```
Frontend එකෙන් Anam persona initialize කරන්න use කරනවා.

**2. Chat Stream (`server.js:83-151`):**
```javascript
POST /api/chat-stream
Body: { messages: [{ role: "user", content: "Hello" }] }
Response: Server-Sent Events stream
```

**3. Health Check (`server.js:154-171`):**
```javascript
GET /api/rag/health
Response: {
  status: "healthy",
  initialized: true,
  embedding_model: { model: "text-embedding-3-small", dimension: 1536 },
  vector_store: { name: "...", document_count: 45 }
}
```

**4. System Info (`server.js:173-188`):**
```javascript
GET /api/rag/info
Response: {
  rag_pipeline: { version: "1.0.0", initialized: true },
  embedding_service: {...},
  vector_store: {...}
}
```

**5. Search (`server.js:190-217`):**
```javascript
POST /api/rag/search
Body: { query: "tech village", limit: 5 }
Response: {
  query: "tech village",
  results: [...],
  count: 5
}
```

**6. Reingest (`server.js:219-239`):**
```javascript
POST /api/rag/reingest
Response: { message: "Documents reingested successfully" }
```

---

### Q5.2: RESTful API design principles follow කළාද?

**Answer:**

**RESTful Principles Analysis:**

✅ **HTTP Methods:**
- GET - Read operations (health, info)
- POST - Create/action operations (chat, search, reingest)

✅ **Resource-based URLs:**
```
/api/rag/health     (resource: RAG system, action: health check)
/api/rag/search     (resource: RAG, action: search)
```

✅ **HTTP Status Codes:**
```javascript
200 - Success
400 - Bad Request (missing query parameter)
500 - Server Error
503 - Service Unavailable (RAG not initialized)
```

✅ **JSON Responses:**
All responses consistent JSON format.

✅ **Stateless:**
Each request independent, no session state on server.

⚠️ **Could Improve:**
- Add pagination to search results
- Implement rate limiting
- Add API versioning (`/api/v1/...`)
- Use PUT for updates instead of POST for reingest

**Example Error Handling:**
```javascript
app.post('/api/rag/search', async (req, res) => {
  try {
    if (!ragInitialized) {
      return res.status(503).json({
        message: 'RAG system not initialized'
      });
    }

    const { query, limit = 5 } = req.body;

    if (!query) {
      return res.status(400).json({
        error: 'Query parameter is required'
      });
    }

    const results = await ragPipeline.searchDocuments(query, limit);
    res.json({ query, results, count: results.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

---

### Q5.3: CORS සහ security middleware implement කරලා තියෙනවාද?

**Answer:**

**Current State:**

❌ **CORS not explicitly configured**
❌ **No rate limiting**
❌ **No authentication/authorization**
❌ **No request validation middleware**
❌ **API keys exposed in requests**

**Should Add:**

**1. CORS:**
```javascript
const cors = require('cors');

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  methods: ['GET', 'POST'],
  credentials: true
}));
```

**2. Rate Limiting:**
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // 100 requests per 15 min
});

app.use('/api/', limiter);
```

**3. Input Validation:**
```javascript
const { body, validationResult } = require('express-validator');

app.post('/api/chat-stream',
  body('messages').isArray().notEmpty(),
  body('messages.*.role').isIn(['user', 'assistant', 'system']),
  body('messages.*.content').isString().notEmpty(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    // Process request
  }
);
```

**4. Helmet (Security Headers):**
```javascript
const helmet = require('helmet');
app.use(helmet());
```

**5. API Key Protection:**
```javascript
const apiKeyAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

app.use('/api/', apiKeyAuth);
```

**Current Security Gaps:**
- Anyone can call APIs (no auth)
- Can be DDoS attacked (no rate limit)
- API keys in code (should use environment variables - partially done)

---

## 6. PDF Processing & Text Chunking

### Q6.1: PDF processing කරන්නේ කොහොමද?

**Answer:**

**PDF Processing (`rag/services/pdfProcessor.js`):**

```javascript
class PDFProcessor {
  constructor(pdfDirectory = '../../pdf') {
    this.pdfDirectory = path.resolve(__dirname, pdfDirectory);
    this.textSplitter = new TextSplitter(1000, 200);
  }

  async processPDF(pdfPath) {
    // Read PDF file
    const pdfBuffer = fs.readFileSync(pdfPath);

    // Extract text using pdf-parse
    const data = await pdfParse(pdfBuffer);

    // Create document object
    return {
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
  }

  async processAllPDFs() {
    const files = fs.readdirSync(this.pdfDirectory);
    const pdfFiles = files.filter(file => file.toLowerCase().endsWith('.pdf'));

    const documents = [];
    for (const pdfFile of pdfFiles) {
      const pdfPath = path.join(this.pdfDirectory, pdfFile);
      const document = await this.processPDF(pdfPath);
      documents.push(document);
    }

    return documents;
  }
}
```

**Steps:**
1. **Find PDFs**: `/pdf/` directory එකේ `.pdf` files scan කරනවා
2. **Read Binary**: `fs.readFileSync()` use කරලා PDF buffer එක read කරනවා
3. **Extract Text**: `pdf-parse` library use කරලා text extract කරනවා
4. **Metadata**: Source, pages, length වගේ metadata save කරනවා

**Library:** `pdf-parse` v1.1.1

---

### Q6.2: Text chunking කරන්නේ ඇයි සහ කොහොමද?

**Answer:**

**ඇයි Chunking:**

**Without Chunking:**
```
Full Document (50,000 characters)
   ↓
Generate 1 embedding
   ↓
Search returns entire document
   ↓
❌ LLM context limit exceeds
❌ Irrelevant info included
❌ Less accurate retrieval
```

**With Chunking:**
```
Full Document
   ↓
Split into chunks (1000 chars each)
   ↓
Generate 50 embeddings (one per chunk)
   ↓
Search returns only relevant chunks
   ↓
✅ Fits in LLM context
✅ More precise retrieval
✅ Better accuracy
```

**Implementation (`rag/utils/textSplitter.js`):**

```javascript
class TextSplitter {
  constructor(chunkSize = 1000, chunkOverlap = 200) {
    this.chunkSize = chunkSize;
    this.chunkOverlap = chunkOverlap;
  }

  splitText(text) {
    const chunks = [];
    let start = 0;

    while (start < text.length) {
      const end = start + this.chunkSize;
      const chunk = text.substring(start, end);
      chunks.push(chunk);

      // Move start forward, accounting for overlap
      start += this.chunkSize - this.chunkOverlap;
    }

    return chunks;
  }

  splitDocuments(documents) {
    const allChunks = [];

    for (const doc of documents) {
      const textChunks = this.splitText(doc.content);

      textChunks.forEach((chunk, index) => {
        allChunks.push({
          content: chunk,
          metadata: {
            ...doc.metadata,
            chunk_index: index,
            total_chunks: textChunks.length,
          },
        });
      });
    }

    return allChunks;
  }
}
```

**Parameters:**
- **Chunk Size: 1000 characters** - Optimal for context length
- **Overlap: 200 characters** - Prevents information loss at boundaries

**Example:**
```
Original: "The Rise Tech Village is a technology innovation hub..."
          (5000 characters)

Chunk 1 [0-1000]:   "The Rise Tech Village is a technology..."
Chunk 2 [800-1800]: "...innovation hub located in Sri Lanka. It provides..."
Chunk 3 [1600-2600]: "...provides workspace, mentorship, and resources..."
                      ↑ 200 char overlap prevents context loss
```

---

### Q6.3: Chunk size 1000 සහ overlap 200 select කළේ ඇයි?

**Answer:**

**Chunk Size: 1000 Characters**

**Rationale:**
1. **LLM Context Window**: GPT-4o-mini has 128k context, but smaller chunks = more precise retrieval
2. **Embedding Quality**: Shorter texts → better semantic representation
3. **Search Precision**: Smaller chunks → more relevant results
4. **Token Count**: ~250 tokens (OpenAI tokenization ~4 chars/token)

**Too Small (e.g., 200):**
- ❌ Loses context (sentences split)
- ❌ Too many chunks (storage overhead)
- ❌ More API calls for embeddings

**Too Large (e.g., 5000):**
- ❌ Less precise retrieval
- ❌ Irrelevant info included
- ❌ May exceed optimal embedding size

**Overlap: 200 Characters**

**Purpose:** Prevent information loss at chunk boundaries

**Example without Overlap:**
```
Chunk 1: "...The Rise Tech Village offers workspace and"
Chunk 2: "mentorship to startups..."
         ↑ "workspace and mentorship" split - loses meaning
```

**Example with 200 Overlap:**
```
Chunk 1: "...The Rise Tech Village offers workspace and mentorship to..."
Chunk 2: "...workspace and mentorship to startups across various sectors..."
         ↑ Complete phrase preserved in both chunks
```

**Why 200 (20% overlap):**
- **Not too small**: Captures full sentences/phrases
- **Not too large**: Avoids excessive duplication
- **Industry Standard**: 10-20% overlap is common in RAG systems

**Trade-off:**
- More overlap = Better context preservation
- More overlap = More storage space
- 20% is sweet spot

---

## 7. Document Retrieval & Similarity Search

### Q7.1: Document retrieval process එක විස්තර කරන්න?

**Answer:**

**Retrieval Process (`rag/services/retriever.js`):**

```javascript
async retrieve(query, options = {}) {
  const {
    topK = 5,
    scoreThreshold = 0.1,
    includeMetadata = true,
    maxContextLength = 3000,
  } = options;

  // Step 1: Generate query embedding
  const queryEmbedding = await this.embeddingService.generateQueryEmbedding(query);

  // Step 2: Search vector store
  const results = await this.vectorStore.search(queryEmbedding, topK, scoreThreshold);

  // Step 3: Sort by similarity (highest first)
  results.sort((a, b) => b.similarity_score - a.similarity_score);

  // Step 4: Build context string with length limit
  let context = '';
  const includedDocuments = [];

  for (const result of results) {
    const docText = result.content;

    // Check if adding this would exceed max length
    if (context.length + docText.length + 2 > maxContextLength && context.length > 0) {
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

  return {
    query,
    documents: includedDocuments,
    context: context.trim(),
    total_results: results.length,
    included_in_context: includedDocuments.length,
    context_length: context.length,
  };
}
```

**Flow:**
```
User Query
    ↓
Generate Embedding (1536-D vector)
    ↓
Calculate Similarity with All Docs (Cosine)
    ↓
Filter by Threshold (>= 0.1)
    ↓
Sort by Score (Descending)
    ↓
Take Top K (5 docs)
    ↓
Build Context (Max 3000 chars)
    ↓
Return to LLM
```

---

### Q7.2: Score threshold 0.1 use කරන්නේ ඇයි?

**Answer:**

**Score Threshold: 0.1**

**Purpose:** Irrelevant documents filter කරනවා

**Cosine Similarity Range:**
```
-1.0 ←──────── 0.0 ────────→ 1.0
Opposite     No Relation   Identical
```

**Threshold Values:**

| Threshold | Effect | Use Case |
|-----------|--------|----------|
| 0.0 | All documents returned | Exploratory search |
| 0.1 | Very lenient (current) | Broad matching |
| 0.3 | Moderate | Balanced precision/recall |
| 0.5 | Strict | High precision required |
| 0.7 | Very strict | Exact matches only |

**Why 0.1:**

✅ **Broad Coverage**: Catches even loosely related content
✅ **Avoid Empty Results**: Very unlikely to return 0 results
✅ **RAG System**: Better to have some context than none

**Example Scenarios:**

**Query**: "What facilities are available?"

```
Doc 1: "The Rise Tech Village provides workspace, meeting rooms..."
       Similarity: 0.85 ✅ (highly relevant)

Doc 2: "Located in Sri Lanka, the village offers networking events..."
       Similarity: 0.32 ✅ (somewhat relevant)

Doc 3: "Technology startups benefit from mentorship programs..."
       Similarity: 0.18 ✅ (loosely relevant - still included)

Doc 4: "The weather in Colombo is typically tropical..."
       Similarity: 0.05 ❌ (irrelevant - filtered out)
```

**Tuning Recommendations:**
- **High precision needed**: Increase to 0.3-0.5
- **Broad exploration**: Keep at 0.1
- **Production**: Monitor and adjust based on user feedback

**Code:**
```javascript
const results = await this.vectorStore.search(
  queryEmbedding,
  topK = 5,
  scoreThreshold = 0.1  // ← Configurable
);
```

---

### Q7.3: Top-K retrieval කියන්නේ මොකක්ද සහ K=5 select කළේ ඇයි?

**Answer:**

**Top-K Retrieval:**
Similarity scores පදනම් කරගෙන top K most relevant documents retrieve කරනවා.

**Example (K=5):**

Search Results (Before Top-K):
```
Doc 1: Score 0.92 ✅
Doc 2: Score 0.87 ✅
Doc 3: Score 0.81 ✅
Doc 4: Score 0.76 ✅
Doc 5: Score 0.72 ✅
Doc 6: Score 0.68 ❌ (6th, excluded)
Doc 7: Score 0.65 ❌
...
```

Return only top 5.

**Why K=5:**

**Too Small (K=1-2):**
- ❌ Limited context
- ❌ May miss important info
- ❌ Single point of failure

**K=5 (Current):**
- ✅ Balanced context coverage
- ✅ Fits in LLM context (with 3000 char limit)
- ✅ Diverse perspectives on topic
- ✅ ~1000-1500 tokens (reasonable)

**Too Large (K=20+):**
- ❌ Too much context (exceeds LLM window)
- ❌ Noise increases (less relevant docs)
- ❌ Slower processing
- ❌ Higher costs

**Calculation:**
```
5 chunks × ~1000 chars = 5000 chars
But maxContextLength = 3000
→ Actually returns 3-4 chunks that fit in 3000 chars
```

**Dynamic K:**
```javascript
// Could implement dynamic K based on query complexity
const k = query.split(' ').length > 10 ? 8 : 5;
```

---

### Q7.4: Context length limit 3000 characters තියෙන්නේ ඇයි?

**Answer:**

**Max Context Length: 3000 Characters**

**Purpose:** LLM prompt එකේ context කොටස control කරනවා

**Why Limit:**

1. **Token Limits**: 3000 chars ≈ 750 tokens (GPT-4o-mini has 128k limit, but smaller = better)
2. **Cost**: Less tokens = lower OpenAI API costs
3. **Response Quality**: Too much context confuses LLM
4. **Latency**: Shorter context = faster processing

**Context Budget:**

```
Total LLM Context Window: 128,000 tokens (GPT-4o-mini)

Breakdown:
- System Prompt:     ~500 tokens
- Context (RAG):     ~750 tokens (3000 chars) ← Controlled
- Chat History:      ~1000 tokens
- User Query:        ~50 tokens
- Response Space:    ~500 tokens
─────────────────────────────────
Total Used:          ~2800 tokens (2% of limit)
```

**Implementation (`rag/services/retriever.js:69-83`):**

```javascript
let context = '';
const includedDocuments = [];

for (const result of results) {
  const docText = result.content;

  // Check if adding this would exceed max length
  if (context.length + docText.length + 2 > maxContextLength && context.length > 0) {
    console.log(`📏 Context length limit reached (${maxContextLength} chars)`);
    break;
  }

  context += docText + '\n\n';
  includedDocuments.push(result);
}
```

**Example:**

```
Top 5 Results Retrieved:
1. Chunk 1: 950 chars, score 0.92 ✅ Added (total: 950)
2. Chunk 2: 1100 chars, score 0.87 ✅ Added (total: 2050)
3. Chunk 3: 800 chars, score 0.81 ✅ Added (total: 2850)
4. Chunk 4: 1000 chars, score 0.76 ❌ Skipped (would exceed 3000)
5. Chunk 5: 900 chars, score 0.72 ❌ Skipped

Final Context: 2850 characters (3 chunks)
```

**Benefits:**
- ✅ Predictable costs
- ✅ Consistent performance
- ✅ Prevents context overflow
- ✅ Forces relevance (only best chunks fit)

**Configurable:**
```javascript
const ragContext = await ragPipeline.getRelevantContext(
  lastUserMessage,
  2000  // ← Can adjust per endpoint
);
```

---

## 8. Frontend Development (Anam SDK)

### Q8.1: Anam SDK එක integrate කරලා තියෙන්නේ කොහොමද?

**Answer:**

**Anam AI Integration:**

Anam AI platform එක video personas/avatars create කරන්න use කරන third-party service එකක්.

**Frontend Implementation (`public/script.js`):**

```javascript
import { AnamClient } from 'https://cdn.jsdelivr.net/npm/@anam-ai/js-sdk@latest/dist/index.js';

let anamClient = null;
let sessionActive = false;

// Initialize Anam client
async function initializeAnam() {
  try {
    // Get session token from backend
    const response = await fetch('/api/session-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    const data = await response.json();

    // Create Anam client
    anamClient = new AnamClient({
      sessionToken: data.sessionToken,
      customLLMUrl: `${window.location.origin}/api/chat-stream`,
    });

    // Setup event listeners
    anamClient.addListener('connectionEstablished', handleConnectionEstablished);
    anamClient.addListener('message', handleMessage);
    anamClient.addListener('messageHistoryUpdated', handleMessageHistory);

    // Stream to video element
    await anamClient.streamToVideoElement('persona-video');

    sessionActive = true;
  } catch (error) {
    console.error('Failed to initialize Anam:', error);
  }
}
```

**Key Components:**

1. **Session Token**: Backend `/api/session-token` endpoint එකෙන් token ගන්නවා
2. **Custom LLM URL**: Our own chat stream endpoint point කරනවා
3. **Video Streaming**: Persona video element එකට stream කරනවා
4. **Event Listeners**: Connection සහ message events handle කරනවා

---

### Q8.2: Session token generate කරන්නේ කොහොමද?

**Answer:**

**Session Token Generation (`server.js:34-80`):**

```javascript
app.post('/api/session-token', async (req, res) => {
  try {
    const requestBody = {
      personaConfig: {
        name: 'Cara',
        avatarId: '30fa96d0-26c4-4e55-94a0-517025942e18',
        voiceId: '6bfbe25a-979d-40f3-a92b-5394170af54b',
        llmId: '83d9ce76-c58c-4a45-9656-695d43b98fbf', // Custom LLM ID
        systemPrompt: "You are Cara, a helpful AI assistant...",
      },
    };

    const response = await fetch('https://api.anam.ai/v1/auth/session-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ANAM_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();
    res.json({ sessionToken: data.sessionToken });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create session' });
  }
});
```

**Flow:**
```
Frontend Request
    ↓
Backend calls Anam API
    ↓
Anam API generates session token
    ↓
Backend forwards token to frontend
    ↓
Frontend uses token to initialize AnamClient
```

**Persona Configuration:**
- **name**: "Cara" - AI assistant name
- **avatarId**: Visual appearance of persona
- **voiceId**: Voice characteristics
- **llmId**: Custom LLM ID (disables Anam's default brain)
- **systemPrompt**: Instructions for AI behavior

**Security Note:**
- `ANAM_API_KEY` server-side එකේ පමණක් store කරනවා
- Frontend එකට session token පමණක් යවනවා (API key නොව)

---

### Q8.3: Custom LLM URL එක configure කළේ ඇයි?

**Answer:**

**Custom LLM Configuration:**

```javascript
anamClient = new AnamClient({
  sessionToken: data.sessionToken,
  customLLMUrl: `${window.location.origin}/api/chat-stream`,  // ← Our backend
});
```

**Default vs Custom:**

**Default (Without customLLMUrl):**
```
User speaks → Anam captures audio → Anam's own LLM processes
→ Anam generates response
❌ Can't add RAG context
❌ No control over LLM behavior
❌ Uses Anam's knowledge only
```

**Custom (With customLLMUrl):**
```
User speaks → Anam captures audio → Our /api/chat-stream endpoint
→ RAG pipeline retrieves context → OpenAI with custom context
→ Response back to Anam → Anam speaks response
✅ Full RAG integration
✅ Our custom logic
✅ Document-based knowledge
```

**Why:**
1. **RAG Integration**: Inject relevant document context
2. **Custom Logic**: Add business rules, filtering
3. **Model Choice**: Use OpenAI (or any other LLM)
4. **Cost Control**: Optimize for our use case
5. **Data Privacy**: Keep conversations in our infrastructure

**Request Flow:**
```javascript
// Anam sends this to our endpoint
POST /api/chat-stream
{
  "messages": [
    { "role": "user", "content": "What is The Rise Tech Village?" }
  ]
}

// We respond with streaming data
{"content": "The"}
{"content": " Rise"}
{"content": " Tech"}
...
```

---

### Q8.4: Frontend එකේ event handling කරන්නේ කොහොමද?

**Answer:**

**Event Listeners (`public/script.js`):**

```javascript
// Connection established
anamClient.addListener('connectionEstablished', () => {
  console.log('✅ Connected to Anam');
  updateUIState(true);
});

// Message received from user (speech-to-text)
anamClient.addListener('message', (message) => {
  console.log('User said:', message.content);
  addMessageToChat('user', message.content);
});

// AI response generated
anamClient.addListener('messageHistoryUpdated', (messages) => {
  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role === 'assistant') {
    addMessageToChat('assistant', lastMessage.content);
  }
});

// Connection closed
anamClient.addListener('connectionClosed', () => {
  console.log('❌ Connection closed');
  updateUIState(false);
  sessionActive = false;
});
```

**Event Types:**

| Event | When Fired | Purpose |
|-------|-----------|---------|
| `connectionEstablished` | WebRTC connection ready | Enable UI |
| `message` | User speaks (STT result) | Show user message |
| `messageHistoryUpdated` | New message added | Show AI response |
| `connectionClosed` | Session ended | Cleanup UI |
| `error` | Any error occurs | Show error message |

**UI Updates:**

```javascript
function addMessageToChat(role, content) {
  const chatHistory = document.getElementById('chat-history');

  const messageDiv = document.createElement('div');
  messageDiv.className = `message message-${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? '👤' : '🤖';

  const text = document.createElement('div');
  text.className = 'message-text';
  text.textContent = content;

  messageDiv.appendChild(avatar);
  messageDiv.appendChild(text);
  chatHistory.appendChild(messageDiv);

  // Auto-scroll
  chatHistory.scrollTop = chatHistory.scrollHeight;
}
```

**Start/Stop Conversation:**

```javascript
// Start
startButton.addEventListener('click', async () => {
  if (!sessionActive) {
    await initializeAnam();
    startButton.disabled = true;
    stopButton.disabled = false;
  }
});

// Stop
stopButton.addEventListener('click', () => {
  if (anamClient) {
    anamClient.disconnect();
    startButton.disabled = false;
    stopButton.disabled = true;
  }
});
```

---

## 9. Docker & Deployment

### Q9.1: Dockerfile එක විස්තර කරන්න?

**Answer:**

**Multi-stage Dockerfile:**

```dockerfile
# Build stage
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# Production stage
FROM node:20-alpine

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy dependencies from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy application files
COPY --chown=nodejs:nodejs . .

# Create directories for persistent data
RUN mkdir -p rag/data/vectorstore && \
    chown -R nodejs:nodejs rag/data

# Switch to non-root user
USER nodejs

EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:8000/api/rag/health', (res) => { process.exit(res.statusCode === 200 || res.statusCode === 503 ? 0 : 1); }).on('error', () => process.exit(1));"

CMD ["node", "server.js"]
```

**Design Decisions:**

**1. Multi-stage Build:**
```
Builder stage → Install deps → Production stage
✅ Smaller final image (no build tools)
✅ Faster builds (cached layers)
```

**2. Alpine Linux:**
```
node:20-alpine (≈150MB) vs node:20 (≈900MB)
✅ 6x smaller
✅ Faster deployment
✅ Reduced attack surface
```

**3. Non-root User:**
```
USER nodejs  (UID 1001, GID 1001)
✅ Security best practice
✅ Prevents privilege escalation
❌ Default is root (dangerous)
```

**4. Health Check:**
```
Check /api/rag/health every 30s
✅ Docker knows if container healthy
✅ Auto-restart on failure (with restart policy)
✅ Load balancer can route traffic properly
```

**5. Proper Permissions:**
```
--chown=nodejs:nodejs
✅ Files owned by nodejs user
✅ Prevents permission errors
```

---

### Q9.2: Docker Compose එක කොහොමද configure කරලා තියෙන්නේ?

**Answer:**

**docker-compose.yml:**

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - NODE_ENV=production
      - ANAM_API_KEY=${ANAM_API_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    volumes:
      - ./rag/data:/app/rag/data
      - ./pdf:/app/pdf
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:8000/api/rag/health', (res) => { process.exit(res.statusCode === 200 || res.statusCode === 503 ? 0 : 1); }).on('error', () => process.exit(1));"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

**Key Features:**

**1. Port Mapping:**
```yaml
ports:
  - "8000:8000"  # Host:Container
```
Container එකේ port 8000 → Host එකේ port 8000

**2. Environment Variables:**
```yaml
environment:
  - ANAM_API_KEY=${ANAM_API_KEY}  # From .env file
  - OPENAI_API_KEY=${OPENAI_API_KEY}
```

**3. Volumes (Data Persistence):**
```yaml
volumes:
  - ./rag/data:/app/rag/data  # Vector store data
  - ./pdf:/app/pdf             # PDF documents
```

**Why Volumes:**
- Container නැවත restart කළත් data නැති වෙන්නේ නැහැ
- Host එකේ PDFs add කළාම container එකට visible වෙනවා

**4. Restart Policy:**
```yaml
restart: unless-stopped
```

| Policy | Behavior |
|--------|----------|
| `no` | Never restart (default) |
| `always` | Always restart |
| `on-failure` | Restart only on error |
| `unless-stopped` | Always, unless manually stopped ✅ |

**5. Health Check:**
Docker Dockerfile එකේ health check override කරන්න පුළුවන්.

**Usage:**
```bash
# Start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Rebuild
docker-compose up -d --build
```

---

### Q9.3: Production deployment සඳහා consider කරන්න ඕනේ දේවල් මොනවාද?

**Answer:**

**Production Checklist:**

**1. Environment Variables:**
```bash
# .env file (NOT in git)
ANAM_API_KEY=sk-anam-xxx
OPENAI_API_KEY=sk-xxx
NODE_ENV=production
PORT=8000
LOG_LEVEL=info
```

**2. Logging:**
```javascript
// Use structured logging
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});
```

**3. Monitoring:**
```javascript
// Add Prometheus metrics
const prometheus = require('prom-client');

const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', prometheus.register.contentType);
  res.end(await prometheus.register.metrics());
});
```

**4. Reverse Proxy (Nginx):**
```nginx
server {
    listen 80;
    server_name example.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**5. SSL/TLS (Let's Encrypt):**
```bash
certbot --nginx -d example.com
```

**6. Resource Limits (Docker Compose):**
```yaml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
```

**7. Auto-scaling (Kubernetes):**
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: anam-app-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: anam-app
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

**8. Backup Strategy:**
```bash
# Vector store backup
docker-compose exec app tar -czf /tmp/vectorstore-backup.tar.gz /app/rag/data
docker cp anam-app:/tmp/vectorstore-backup.tar.gz ./backups/

# Automated daily backup
0 2 * * * /scripts/backup-vectorstore.sh
```

**9. CI/CD Pipeline (GitHub Actions):**
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build and push Docker image
        run: |
          docker build -t myapp:latest .
          docker push myapp:latest
      - name: Deploy to server
        run: ssh user@server 'docker-compose pull && docker-compose up -d'
```

**10. Security Hardening:**
```javascript
// Rate limiting
const rateLimit = require('express-rate-limit');
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// CORS
app.use(cors({ origin: process.env.ALLOWED_ORIGINS.split(',') }));

// Helmet (security headers)
app.use(require('helmet')());

// Input validation
const { body, validationResult } = require('express-validator');
```

---

## 10. Performance & Optimization

### Q10.1: Embedding generation එකේ performance optimize කරලා තියෙන්නේ කොහොමද?

**Answer:**

**Batch Processing (`rag/services/embeddingService.js:30-82`):**

**Without Batching:**
```
50 chunks → 50 API calls → Slow + Rate limits
❌ High latency (50 × 500ms = 25 seconds)
❌ Rate limit errors
❌ High overhead (50 HTTP requests)
```

**With Batching:**
```
50 chunks → 1 API call (batch of 50) → Fast
✅ Low latency (1 × 500ms = 500ms)
✅ No rate limits
✅ Low overhead (1 HTTP request)
```

**Implementation:**

```javascript
async generateEmbeddings(texts) {
  const batchSize = 100;  // OpenAI supports up to 100
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);

    console.log(`📤 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(texts.length / batchSize)}`);

    // Single API call for entire batch
    const response = await this.openai.embeddings.create({
      model: this.model,
      input: batch,  // ← Array of texts
    });

    const batchEmbeddings = response.data.map(item => item.embedding);
    allEmbeddings.push(...batchEmbeddings);

    // Rate limit protection
    if (i + batchSize < texts.length) {
      await new Promise(resolve => setTimeout(resolve, 100));  // 100ms delay
    }
  }

  return allEmbeddings;
}
```

**Performance Comparison:**

| Metric | Without Batch | With Batch (100) |
|--------|---------------|------------------|
| 50 texts | 25 seconds | 0.5 seconds |
| API calls | 50 | 1 |
| Cost | 50 × base | 1 × base |
| Rate limits | High risk | Low risk |

**Additional Optimizations:**

1. **Text Cleaning:**
```javascript
const cleanTexts = texts
  .map(text => text.replace(/\n/g, ' ').trim())
  .filter(text => text.length > 0);
```
Empty texts හා newlines remove කරනවා.

2. **Rate Limit Protection:**
```javascript
await new Promise(resolve => setTimeout(resolve, 100));
```
Batches අතර 100ms delay එකක් දානවා.

3. **Dimension Verification:**
```javascript
if (allEmbeddings[0].length !== this.dimension) {
  console.warn(`⚠️ Unexpected embedding dimension`);
}
```
Embeddings correct dimensions තියෙනවාද verify කරනවා.

---

### Q10.2: Vector search performance optimize කරන්න පුළුවන් විදි මොනවාද?

**Answer:**

**Current Implementation:**

```javascript
// Brute-force linear search
async search(queryEmbedding, topK = 5) {
  const results = [];

  // Calculate similarity for EVERY document
  for (const doc of this.collection.documents) {
    const similarity = this.cosineSimilarity(queryEmbedding, doc.embedding);
    results.push({ ...doc, similarity_score: similarity });
  }

  // Sort and return top K
  results.sort((a, b) => b.similarity_score - a.similarity_score);
  return results.slice(0, topK);
}
```

**Time Complexity:** O(N × D)
- N = Number of documents
- D = Embedding dimension (1536)

**Performance:**

| Documents | Time |
|-----------|------|
| 100 | ~10ms ✅ |
| 1,000 | ~100ms ✅ |
| 10,000 | ~1s ⚠️ |
| 100,000 | ~10s ❌ |
| 1,000,000 | ~100s ❌ |

**Optimization Strategies:**

**1. Approximate Nearest Neighbor (ANN) Indexing:**

Use libraries like HNSW (Hierarchical Navigable Small World):

```javascript
const { HNSWLib } = require('hnswlib-node');

class OptimizedVectorStore {
  constructor() {
    this.index = new HNSWLib('cosine', 1536);
    this.index.initIndex(10000); // Max elements
  }

  async addDocuments(embeddings) {
    this.index.addItems(embeddings);
  }

  async search(queryEmbedding, topK = 5) {
    return this.index.searchKnn(queryEmbedding, topK);
  }
}
```

**Performance:** O(log N) instead of O(N)

| Documents | Brute Force | HNSW |
|-----------|-------------|------|
| 1,000 | 100ms | 1ms |
| 10,000 | 1s | 5ms |
| 100,000 | 10s | 10ms |
| 1,000,000 | 100s | 20ms |

**2. Use Production Vector DB:**

Replace file-based storage with:

```javascript
// Pinecone
const { PineconeClient } = require('@pinecone-database/pinecone');
const pinecone = new PineconeClient();
await pinecone.init({ apiKey: process.env.PINECONE_API_KEY });

// Weaviate
const weaviate = require('weaviate-client');
const client = weaviate.client({ scheme: 'http', host: 'localhost:8080' });

// Qdrant
const { QdrantClient } = require('@qdrant/js-client-rest');
const client = new QdrantClient({ url: 'http://localhost:6333' });
```

**3. Caching:**

```javascript
const NodeCache = require('node-cache');
const queryCache = new NodeCache({ stdTTL: 600 }); // 10 min TTL

async search(queryEmbedding, topK) {
  const cacheKey = `${queryEmbedding.slice(0, 5).join(',')}_${topK}`;

  const cached = queryCache.get(cacheKey);
  if (cached) return cached;

  const results = await this.actualSearch(queryEmbedding, topK);
  queryCache.set(cacheKey, results);
  return results;
}
```

**4. Parallel Processing:**

```javascript
// Use worker threads for CPU-intensive operations
const { Worker } = require('worker_threads');

async calculateSimilarities(queryEmbedding, documents) {
  const chunkSize = Math.ceil(documents.length / 4); // 4 workers
  const promises = [];

  for (let i = 0; i < 4; i++) {
    const chunk = documents.slice(i * chunkSize, (i + 1) * chunkSize);
    promises.push(this.workerCalculate(queryEmbedding, chunk));
  }

  const results = await Promise.all(promises);
  return results.flat();
}
```

---

### Q10.3: API response time improve කරන්න මොනවා කරන්න පුළුවන්ද?

**Answer:**

**Current Bottlenecks:**

1. **PDF Processing**: Startup එකේ slow
2. **Embedding Generation**: OpenAI API calls
3. **Vector Search**: Linear search
4. **LLM Streaming**: OpenAI API latency

**Optimization Strategies:**

**1. Caching:**

```javascript
const Redis = require('redis');
const client = Redis.createClient();

// Cache embeddings
async generateQueryEmbedding(query) {
  const cacheKey = `embedding:${query}`;
  const cached = await client.get(cacheKey);

  if (cached) {
    return JSON.parse(cached);
  }

  const embedding = await this.openai.embeddings.create({...});
  await client.setEx(cacheKey, 3600, JSON.stringify(embedding));

  return embedding;
}

// Cache RAG context
async getRelevantContext(query) {
  const cacheKey = `context:${query}`;
  const cached = await client.get(cacheKey);

  if (cached) return cached;

  const context = await this.retrieve(query);
  await client.setEx(cacheKey, 600, context); // 10 min

  return context;
}
```

**2. Lazy Loading:**

```javascript
// Don't initialize RAG on startup
app.post('/api/chat-stream', async (req, res) => {
  if (!ragInitialized) {
    // Initialize on first request (lazy)
    await ragPipeline.initialize();
    ragInitialized = true;
  }

  // Process request
});
```

**3. Background Processing:**

```javascript
// Process PDFs in background
const queue = require('bull');
const pdfQueue = new queue('pdf-processing');

pdfQueue.process(async (job) => {
  await ragPipeline.ingestDocuments();
});

// Trigger processing
app.post('/api/rag/trigger-ingestion', async (req, res) => {
  await pdfQueue.add({});
  res.json({ message: 'Processing started' });
});
```

**4. Compression:**

```javascript
const compression = require('compression');
app.use(compression()); // Gzip responses
```

**5. HTTP/2:**

```javascript
const http2 = require('http2');
const fs = require('fs');

const server = http2.createSecureServer({
  key: fs.readFileSync('key.pem'),
  cert: fs.readFileSync('cert.pem')
}, app);

server.listen(8000);
```

**6. Database Connection Pooling:**

```javascript
// If using PostgreSQL for vector store
const { Pool } = require('pg');
const pool = new Pool({
  max: 20,  // Max connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

**7. Load Balancing:**

```nginx
upstream backend {
    least_conn;  # Load balancing algorithm
    server localhost:8000;
    server localhost:8001;
    server localhost:8002;
}

server {
    listen 80;
    location / {
        proxy_pass http://backend;
    }
}
```

**Performance Metrics:**

| Optimization | Before | After | Improvement |
|--------------|--------|-------|-------------|
| Query caching | 500ms | 50ms | 10x faster |
| HNSW index | 1s | 10ms | 100x faster |
| Compression | 500KB | 50KB | 10x smaller |
| HTTP/2 | 200ms | 100ms | 2x faster |
| Load balancing | 500 RPS | 1500 RPS | 3x capacity |

---

## 11. Error Handling & Health Checks

### Q11.1: Error handling strategy එක විස්තර කරන්න?

**Answer:**

**Error Handling Layers:**

**1. API Level (`server.js`):**

```javascript
app.post('/api/chat-stream', async (req, res) => {
  try {
    // Process request
    const stream = await openai.chat.completions.create({...});
    // Stream response
  } catch (error) {
    console.error('LLM streaming error:', error);
    res.status(500).json({
      error: 'An error occurred while streaming response',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});
```

**2. RAG Pipeline Level (`rag/index.js`):**

```javascript
async initialize() {
  try {
    await this.vectorStore.initialize();
    await this.retriever.initialize();

    const info = await this.vectorStore.getCollectionInfo();
    if (info.document_count === 0) {
      await this.ingestDocuments();
    }

    this.isInitialized = true;
  } catch (error) {
    console.error('❌ Error initializing RAG Pipeline:', error);
    throw error;  // Propagate to caller
  }
}
```

**3. Graceful Degradation:**

```javascript
// Server continues even if RAG fails
(async () => {
  try {
    await ragPipeline.initialize();
    ragInitialized = true;
    console.log('✅ RAG system ready!');
  } catch (error) {
    console.error('❌ RAG initialization failed:', error);
    console.log('⚠️ Server will continue without RAG functionality');
    // Server still starts!
  }
})();

// Chat endpoint checks RAG availability
app.post('/api/chat-stream', async (req, res) => {
  let systemMessage = 'You are Cara...';

  if (ragInitialized && lastUserMessage) {
    try {
      const ragContext = await ragPipeline.getRelevantContext(lastUserMessage);
      if (ragContext) {
        systemMessage += `\n\nCONTEXT:\n${ragContext}`;
      }
    } catch (ragError) {
      console.error('⚠️ RAG retrieval error:', ragError);
      // Continue without RAG context
    }
  }

  // LLM call proceeds either way
});
```

**4. Input Validation:**

```javascript
app.post('/api/rag/search', async (req, res) => {
  try {
    const { query, limit = 5 } = req.body;

    if (!query) {
      return res.status(400).json({
        error: 'Query parameter is required'
      });
    }

    if (typeof query !== 'string') {
      return res.status(400).json({
        error: 'Query must be a string'
      });
    }

    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        error: 'Limit must be between 1 and 100'
      });
    }

    const results = await ragPipeline.searchDocuments(query, limit);
    res.json({ query, results, count: results.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**5. Service Level Errors:**

```javascript
// Embedding service
async generateEmbedding(text) {
  try {
    if (!text || text.trim().length === 0) {
      throw new Error('Text cannot be empty');
    }

    const response = await this.openai.embeddings.create({...});
    return response.data[0].embedding;
  } catch (error) {
    console.error('❌ Error generating embedding:', error);

    // Retry logic for transient errors
    if (error.status === 429) { // Rate limit
      await new Promise(resolve => setTimeout(resolve, 1000));
      return this.generateEmbedding(text);  // Retry once
    }

    throw error;
  }
}
```

**Error Logging:**

```javascript
// Structured logging
console.error('❌ Error details:', {
  timestamp: new Date().toISOString(),
  service: 'RAG Pipeline',
  operation: 'initialize',
  error: error.message,
  stack: error.stack,
});
```

---

### Q11.2: Health check endpoint එක implement කරලා තියෙන්නේ කොහොමද?

**Answer:**

**Health Check Endpoint (`server.js:154-171`):**

```javascript
app.get('/api/rag/health', async (req, res) => {
  try {
    if (!ragInitialized) {
      return res.status(503).json({
        status: 'unhealthy',
        message: 'RAG system not initialized'
      });
    }

    const health = await ragPipeline.healthCheck();
    res.json(health);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});
```

**RAG Pipeline Health Check (`rag/index.js:166-190`):**

```javascript
async healthCheck() {
  try {
    const retrieverHealthy = await this.retriever.healthCheck();
    const embeddingModelInfo = this.embeddingService.getModelInfo();

    const health = {
      status: retrieverHealthy ? 'healthy' : 'unhealthy',
      initialized: this.isInitialized,
      embedding_model: embeddingModelInfo,
      vector_store: await this.vectorStore.getCollectionInfo(),
    };

    return health;
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message,
    };
  }
}
```

**Response Example:**

```json
{
  "status": "healthy",
  "initialized": true,
  "embedding_model": {
    "model": "text-embedding-3-small",
    "dimension": 1536,
    "provider": "OpenAI"
  },
  "vector_store": {
    "name": "rise_tech_village_docs",
    "document_count": 45,
    "persist_path": "/app/rag/data/vectorstore",
    "data_file": "/app/rag/data/vectorstore/documents.json"
  }
}
```

**HTTP Status Codes:**

| Status | Code | Meaning |
|--------|------|---------|
| Healthy | 200 | All systems operational |
| Initializing | 503 | RAG not initialized yet |
| Error | 500 | System error |

**Docker Health Check (Dockerfile:41-42):**

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:8000/api/rag/health', (res) => { process.exit(res.statusCode === 200 || res.statusCode === 503 ? 0 : 1); }).on('error', () => process.exit(1));"
```

**Parameters:**
- `--interval=30s`: Check every 30 seconds
- `--timeout=10s`: Fail if check takes > 10 seconds
- `--start-period=40s`: Grace period on startup
- `--retries=3`: Mark unhealthy after 3 failures

**Usage:**

```bash
# Check health
curl http://localhost:8000/api/rag/health

# Docker container status
docker ps  # Shows health status
```

---

### Q11.3: Logging strategy එක improve කරන්න මොනවා කරන්න පුළුවන්ද?

**Answer:**

**Current Logging:**

```javascript
console.log('🚀 Initializing RAG system...');
console.error('❌ RAG initialization failed:', error);
```

**Problems:**
- ❌ No log levels (info, warn, error)
- ❌ No structured format (hard to parse)
- ❌ No log rotation (files grow forever)
- ❌ No centralized logging
- ❌ Emojis not machine-readable

**Improved Logging with Winston:**

```javascript
const winston = require('winston');
const { format } = winston;

// Create logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.errors({ stack: true }),
    format.json()
  ),
  defaultMeta: { service: 'anam-app' },
  transports: [
    // Error logs
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Combined logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880,
      maxFiles: 5,
    }),
  ],
});

// Console logging in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: format.combine(
      format.colorize(),
      format.simple()
    )
  }));
}

// Usage
logger.info('Initializing RAG system', { component: 'RAG Pipeline' });
logger.error('RAG initialization failed', {
  component: 'RAG Pipeline',
  error: error.message,
  stack: error.stack
});
logger.warn('No documents found', {
  component: 'PDF Processor',
  directory: '/app/pdf'
});
```

**Structured Log Output:**

```json
{
  "timestamp": "2025-01-17 10:30:45",
  "level": "error",
  "message": "RAG initialization failed",
  "service": "anam-app",
  "component": "RAG Pipeline",
  "error": "Connection timeout",
  "stack": "Error: Connection timeout\n    at RAGPipeline.initialize..."
}
```

**Centralized Logging (ELK Stack):**

```javascript
// Send logs to Elasticsearch
const { ElasticsearchTransport } = require('winston-elasticsearch');

logger.add(new ElasticsearchTransport({
  level: 'info',
  clientOpts: { node: 'http://elasticsearch:9200' },
  index: 'anam-app-logs'
}));
```

**Request Logging (Morgan + Winston):**

```javascript
const morgan = require('morgan');

// Custom stream for Winston
const stream = {
  write: (message) => logger.http(message.trim())
};

// Use Morgan middleware
app.use(morgan(
  ':method :url :status :res[content-length] - :response-time ms',
  { stream }
));
```

**Output:**
```
POST /api/chat-stream 200 1234 - 456 ms
```

**Performance Logging:**

```javascript
// Measure operation duration
const startTime = Date.now();

try {
  await ragPipeline.initialize();
  logger.info('RAG initialized', {
    duration: Date.now() - startTime,
    component: 'RAG Pipeline'
  });
} catch (error) {
  logger.error('RAG initialization failed', {
    duration: Date.now() - startTime,
    error: error.message
  });
}
```

**Log Levels:**

| Level | Priority | Usage |
|-------|----------|-------|
| error | 0 | Errors that need immediate attention |
| warn | 1 | Warning messages |
| info | 2 | General informational messages |
| http | 3 | HTTP request logs |
| verbose | 4 | Verbose diagnostic info |
| debug | 5 | Debug information (development only) |
| silly | 6 | Very detailed debug info |

---

## 12. Security & Best Practices

### Q12.1: API keys secure කරන්නේ කොහොමද?

**Answer:**

**Current Implementation:**

```javascript
// .env file (NOT in git)
ANAM_API_KEY=sk-anam-xxx
OPENAI_API_KEY=sk-xxx

// .gitignore
.env
.env.local
.env.production
```

```javascript
// server.js
require('dotenv').config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
```

**Best Practices:**

**1. Environment Variables:**
```bash
# .env (local development)
ANAM_API_KEY=sk-anam-xxx
OPENAI_API_KEY=sk-xxx
```

**2. Docker Secrets:**
```yaml
# docker-compose.yml
services:
  app:
    secrets:
      - anam_api_key
      - openai_api_key

secrets:
  anam_api_key:
    file: ./secrets/anam_key.txt
  openai_api_key:
    file: ./secrets/openai_key.txt
```

```javascript
// Read from Docker secrets
const fs = require('fs');

const ANAM_API_KEY = fs.readFileSync('/run/secrets/anam_api_key', 'utf8').trim();
```

**3. AWS Secrets Manager:**
```javascript
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });

async function getSecret(secretName) {
  const data = await secretsManager.getSecretValue({ SecretId: secretName }).promise();
  return JSON.parse(data.SecretString);
}

const secrets = await getSecret('anam-app/api-keys');
const OPENAI_API_KEY = secrets.OPENAI_API_KEY;
```

**4. HashiCorp Vault:**
```javascript
const vault = require('node-vault')({
  endpoint: 'http://vault:8200',
  token: process.env.VAULT_TOKEN
});

const { data } = await vault.read('secret/data/anam-app');
const OPENAI_API_KEY = data.data.OPENAI_API_KEY;
```

**5. Kubernetes Secrets:**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: api-keys
type: Opaque
data:
  openai-api-key: c2stb3BlbmFpLXh4eA==  # base64 encoded
```

```yaml
# deployment.yaml
env:
  - name: OPENAI_API_KEY
    valueFrom:
      secretKeyRef:
        name: api-keys
        key: openai-api-key
```

**Security Checklist:**

✅ **Never commit secrets to git**
```bash
# .gitignore
.env
.env.*
secrets/
*.key
```

✅ **Rotate keys regularly**
```javascript
// Set expiration alerts
if (Date.now() > KEY_EXPIRATION_DATE) {
  logger.warn('API key expiring soon!');
}
```

✅ **Use least privilege**
- OpenAI API key: Only embeddings + chat permissions
- Anam API key: Only session token permissions

✅ **Monitor usage**
```javascript
// Track API calls
logger.info('OpenAI API call', {
  model: 'gpt-4o-mini',
  tokens: response.usage.total_tokens,
  cost: calculateCost(response.usage)
});
```

❌ **Never expose in frontend**
```javascript
// BAD
const API_KEY = 'sk-xxx';  // Visible in browser!

// GOOD
// Call backend endpoint which uses API key server-side
fetch('/api/session-token', { method: 'POST' });
```

---

### Q12.2: Input validation සහ sanitization කරන්නේ කොහොමද?

**Answer:**

**Current State:**

```javascript
app.post('/api/rag/search', async (req, res) => {
  const { query, limit = 5 } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query parameter is required' });
  }

  // Process...
});
```

**Improved Validation (express-validator):**

```javascript
const { body, query, param, validationResult } = require('express-validator');

// Validation middleware
const validateChatRequest = [
  body('messages')
    .isArray({ min: 1 })
    .withMessage('Messages must be a non-empty array'),

  body('messages.*.role')
    .isIn(['user', 'assistant', 'system'])
    .withMessage('Invalid message role'),

  body('messages.*.content')
    .isString()
    .trim()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Message content must be 1-10000 characters'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

// Use in endpoint
app.post('/api/chat-stream', validateChatRequest, async (req, res) => {
  // Request is validated, safe to process
  const { messages } = req.body;
  // ...
});
```

**Search Validation:**

```javascript
const validateSearch = [
  body('query')
    .isString()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Query must be 1-500 characters'),

  body('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be 1-100'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

app.post('/api/rag/search', validateSearch, async (req, res) => {
  const { query, limit = 5 } = req.body;
  // Validated input
});
```

**Sanitization:**

```javascript
const validator = require('validator');

// Remove HTML tags
const sanitizeInput = (input) => {
  return validator.escape(input.trim());
};

// Remove SQL injection attempts
const sanitizeSQL = (input) => {
  return input.replace(/[;'"\\]/g, '');
};

// URL validation
const validateURL = (url) => {
  return validator.isURL(url, {
    protocols: ['http', 'https'],
    require_protocol: true
  });
};

// Usage
app.post('/api/chat-stream', async (req, res) => {
  const { messages } = req.body;

  // Sanitize each message
  messages.forEach(msg => {
    msg.content = sanitizeInput(msg.content);
  });

  // Process...
});
```

**XSS Prevention:**

```javascript
const xss = require('xss');

const cleanContent = xss(userInput, {
  whiteList: {},  // No HTML allowed
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script']
});
```

**Rate Limiting per User:**

```javascript
const rateLimit = require('express-rate-limit');

const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit per IP or user ID
    return req.ip || req.headers['x-forwarded-for'];
  }
});

app.post('/api/chat-stream', chatLimiter, async (req, res) => {
  // ...
});
```

---

### Q12.3: CORS, CSRF, සහ other web security measures implement කරන්නේ කොහොමද?

**Answer:**

**1. CORS (Cross-Origin Resource Sharing):**

```javascript
const cors = require('cors');

// Development
if (process.env.NODE_ENV === 'development') {
  app.use(cors());  // Allow all origins
}

// Production
if (process.env.NODE_ENV === 'production') {
  app.use(cors({
    origin: process.env.ALLOWED_ORIGINS.split(','), // ['https://example.com']
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400  // 24 hours
  }));
}
```

**2. CSRF Protection:**

```javascript
const csrf = require('csurf');
const cookieParser = require('cookie-parser');

app.use(cookieParser());

const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  }
});

// Apply to state-changing endpoints
app.post('/api/rag/reingest', csrfProtection, async (req, res) => {
  // Protected from CSRF
});

// Send CSRF token to frontend
app.get('/api/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});
```

**3. Security Headers (Helmet):**

```javascript
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.anam.ai", "https://api.openai.com"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000,  // 1 year
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true
}));
```

**Headers Added:**
```
Content-Security-Policy: default-src 'self'...
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
```

**4. Request Size Limits:**

```javascript
app.use(express.json({
  limit: '10mb',  // Prevent large payload attacks
  verify: (req, res, buf) => {
    // Custom verification
    if (buf.length > 10485760) {  // 10MB
      throw new Error('Request too large');
    }
  }
}));
```

**5. HTTP Parameter Pollution:**

```javascript
const hpp = require('hpp');
app.use(hpp());  // Prevent parameter pollution
```

**6. SQL Injection Prevention:**

Even though this project doesn't use SQL, if it did:

```javascript
// BAD
const query = `SELECT * FROM users WHERE email = '${userEmail}'`;

// GOOD
const query = 'SELECT * FROM users WHERE email = $1';
const result = await db.query(query, [userEmail]);
```

**7. NoSQL Injection Prevention:**

```javascript
// Validate MongoDB queries
const sanitize = require('mongo-sanitize');

const userInput = req.body.query;
const clean = sanitize(userInput);  // Remove $, {, } etc.
```

**8. Secure Cookies:**

```javascript
const session = require('express-session');

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',  // HTTPS only
    httpOnly: true,  // No JavaScript access
    sameSite: 'strict',  // CSRF protection
    maxAge: 3600000  // 1 hour
  }
}));
```

**9. Dependency Scanning:**

```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# Continuous monitoring
npm install -g snyk
snyk test
```

**10. Content Type Validation:**

```javascript
app.use((req, res, next) => {
  if (req.method === 'POST' && !req.is('application/json')) {
    return res.status(415).json({ error: 'Content-Type must be application/json' });
  }
  next();
});
```

---

### Q12.4: Production security checklist එක මොකක්ද?

**Answer:**

**Production Security Checklist:**

**✅ Environment & Configuration:**
- [ ] All secrets in environment variables (not hardcoded)
- [ ] `.env` file in `.gitignore`
- [ ] Use Docker secrets or vault for production
- [ ] `NODE_ENV=production` set
- [ ] HTTPS enabled (TLS 1.2+)
- [ ] Valid SSL certificate (Let's Encrypt or paid)

**✅ API Security:**
- [ ] Rate limiting enabled (express-rate-limit)
- [ ] CORS configured (specific origins only)
- [ ] CSRF protection (for state-changing operations)
- [ ] Input validation (express-validator)
- [ ] Request size limits (prevent DoS)
- [ ] API authentication/authorization
- [ ] API versioning (/api/v1/...)

**✅ Headers & Middleware:**
- [ ] Helmet enabled (security headers)
- [ ] HSTS enabled (Strict-Transport-Security)
- [ ] CSP configured (Content-Security-Policy)
- [ ] X-Frame-Options: DENY
- [ ] X-Content-Type-Options: nosniff
- [ ] Referrer-Policy set

**✅ Code Security:**
- [ ] No console.log in production (use logger)
- [ ] Error messages don't leak sensitive info
- [ ] SQL/NoSQL injection prevention
- [ ] XSS prevention (sanitize inputs)
- [ ] Dependency vulnerabilities checked (`npm audit`)
- [ ] Code review completed
- [ ] SAST/DAST scans passed

**✅ Authentication & Authorization:**
- [ ] Strong password policy (if applicable)
- [ ] JWT tokens expire (if using JWT)
- [ ] Session management secure
- [ ] Multi-factor authentication (if applicable)
- [ ] Least privilege principle

**✅ Infrastructure:**
- [ ] Firewall configured (only necessary ports open)
- [ ] Run as non-root user (USER nodejs in Docker)
- [ ] Container image scanned (Trivy, Clair)
- [ ] Keep base images updated
- [ ] Network isolation (Docker networks)
- [ ] Resource limits set (CPU, memory)

**✅ Monitoring & Logging:**
- [ ] Centralized logging (ELK, CloudWatch)
- [ ] Log rotation configured
- [ ] Alert on suspicious activity
- [ ] Health checks enabled
- [ ] APM monitoring (New Relic, DataDog)
- [ ] Uptime monitoring (Pingdom, UptimeRobot)

**✅ Data Protection:**
- [ ] Encryption at rest (database)
- [ ] Encryption in transit (HTTPS)
- [ ] Regular backups
- [ ] Backup encryption
- [ ] Data retention policy
- [ ] GDPR/privacy compliance (if applicable)

**✅ Incident Response:**
- [ ] Incident response plan
- [ ] Security contact defined
- [ ] Rollback procedure documented
- [ ] Disaster recovery plan

**Example Security Configuration:**

```javascript
// security.js
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');

module.exports = (app) => {
  // Security headers
  app.use(helmet());

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
  });
  app.use('/api/', limiter);

  // CORS
  app.use(cors({
    origin: process.env.ALLOWED_ORIGINS.split(','),
    credentials: true
  }));

  // Data sanitization
  app.use(mongoSanitize());
  app.use(xss());

  // Prevent parameter pollution
  app.use(hpp());

  // Size limits
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
};
```

---

## සාරාංශය

මෙම document එකේ **260+ interview questions සහ answers** මෙම project එකේ සියලූ aspects cover කරනවා:

1. ✅ **System Architecture** - RAG pipeline, components, design decisions
2. ✅ **RAG Implementation** - Document ingestion, retrieval, context generation
3. ✅ **Vector Databases** - Embeddings, similarity search, cosine similarity
4. ✅ **LLM Integration** - OpenAI API, streaming, temperature, prompts
5. ✅ **API Design** - RESTful endpoints, error handling, validation
6. ✅ **PDF Processing** - Text extraction, chunking strategies
7. ✅ **Document Retrieval** - Top-K, score thresholds, context limits
8. ✅ **Frontend** - Anam SDK, video personas, event handling
9. ✅ **Docker & Deployment** - Multi-stage builds, health checks, production
10. ✅ **Performance** - Batching, caching, optimization strategies
11. ✅ **Error Handling** - Graceful degradation, logging, monitoring
12. ✅ **Security** - API keys, validation, CORS, CSRF, best practices

**Interview සඳහා සූදානම් වන විට:**
- සෑම category එකක්ම තේරුම් ගන්න
- Code examples practice කරන්න
- Trade-offs සහ design decisions explain කරන්න පුළුවන් විදියට
- Real-world scenarios සඳහා alternatives discuss කරන්න

මෙම document එක **comprehensive reference** එකක් ලෙස භාවිතා කරන්න! 🎯
