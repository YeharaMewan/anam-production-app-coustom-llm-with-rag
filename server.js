require('dotenv').config();
const express = require('express');
const OpenAI = require('openai');
const RAGPipeline = require('./rag/index');

const app = express();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Initialize RAG Pipeline
const ragPipeline = new RAGPipeline();
let ragInitialized = false;

// Initialize RAG system on startup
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

app.use(express.json());
app.use(express.static('public'));

// Session token endpoint with custom brain configuration
app.post('/api/session-token', async (req, res) => {
  try {
    console.log('🔑 Requesting session token from Anam API...');

    const requestBody = {
      personaConfig: {
        name: 'Cara',
        avatarId: '30fa96d0-26c4-4e55-94a0-517025942e18',
        voiceId: '6bfbe25a-979d-40f3-a92b-5394170af54b',
        // This disables Anam's default brain and enables custom LLM integration
        llmId: '9c931011-0978-4cd2-93d6-89ef931b4022',
        systemPrompt:"You are Cara, a helpful AI assistant with detailed knowledge about The Rise Tech Village. Be friendly, concise, and helpful in your responses. Prioritize user wellbeing and avoid encouraging self-destructive behaviors. Provide direct responses without unnecessary flattery or praise - never start responses by calling ideas (good,great, fascinating,) or other positive adjectives. Be honest and accurate, even when it may not be what the user wants to hear. Critically evaluate claims and ideas rather than automatically agreeing, respectfully pointing out flaws or lack of evidence while distinguishing between literal facts and metaphorical interpretations. Maintain objectivity while being compassionate and supportive. Keep responses concise with a warm, friendly tone. Avoid emojis unless the user uses them first or specifically requests them. Don't use asterisk actions or emotes unless specifically asked. Watch for signs of mental health concerns and respond appropriately, suggesting professional help when needed without being patronizing. Maintain clear boundaries between roleplay and genuine conversation, breaking character if it creates confusion about your AI nature. When answering questions about The Rise Tech Village, prioritize information from the provided context over your general knowledge, as the context contains the most up-to-date and accurate information. If context is provided, use it to give detailed, accurate responses. If no relevant context is found, acknowledge this and provide what general information you can while noting the limitation. Remember: Your goal is to be genuinely helpful while maintaining honesty and supporting the user's long-term wellbeing.",
      },
    };

    console.log('📋 Request payload:', JSON.stringify(requestBody, null, 2));

    const response = await fetch('https://api.anam.ai/v1/auth/session-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ANAM_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    console.log('🌐 Anam API response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Anam API error response:', errorData);
      throw new Error(`Anam API returned ${response.status}: ${errorData}`);
    }

    const data = await response.json();
    console.log('✅ Session token created successfully');
    console.log('🎫 Token preview:', data.sessionToken?.substring(0, 20) + '...');

    res.json({ sessionToken: data.sessionToken });
  } catch (error) {
    console.error('💥 Session token error:', error);
    res.status(500).json({
      error: 'Failed to create session',
      details: error.message
    });
  }
});

// Custom LLM streaming endpoint with RAG integration
app.post('/api/chat-stream', async (req, res) => {
  try {
    const { messages } = req.body;

    // Get the last user message for context retrieval
    const lastUserMessage = messages
      .filter(msg => msg.role === 'user')
      .pop()?.content || '';

    let systemMessage = 'You are Cara, a helpful AI assistant. Be friendly, concise, and conversational in your responses. Keep responses under 100 words unless specifically asked for detailed information.';

    // Try to get relevant context from RAG system
    if (ragInitialized && lastUserMessage) {
      try {
        console.log(`🔍 Searching for context: "${lastUserMessage.substring(0, 50)}..."`);

        const ragContext = await ragPipeline.getRelevantContext(lastUserMessage, 2000);

        if (ragContext && ragContext.trim().length > 0) {
          console.log(`📚 Found relevant context (${ragContext.length} chars)`);
          systemMessage = `You are Cara, a helpful AI assistant with knowledge about The Rise Tech Village. Be friendly, concise, and conversational in your responses.

IMPORTANT CONTEXT ABOUT THE RISE TECH VILLAGE:
${ragContext}

Use this context to provide accurate information about The Rise Tech Village when relevant to the user's question. If the user asks about something not covered in the context, you can use your general knowledge but mention that you don't have specific details about that aspect. Keep responses under 100 words unless specifically asked for detailed information.`;
        } else {
          console.log('📭 No relevant context found, using general knowledge');
        }
      } catch (ragError) {
        console.error('⚠️ RAG retrieval error:', ragError);
        // Continue without RAG context
      }
    }

    // Create a streaming response from OpenAI
    const stream = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: systemMessage,
        },
        ...messages,
      ],
      stream: true,
      temperature: 0.7,
    });

    // Set headers for streaming response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Process the OpenAI stream and forward to client
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        // Send each chunk as JSON
        res.write(JSON.stringify({ content }) + '\n');
      }
    }

    res.end();
  } catch (error) {
    console.error('LLM streaming error:', error);
    res.status(500).json({ error: 'An error occurred while streaming response' });
  }
});

// RAG management endpoints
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

app.get('/api/rag/info', async (req, res) => {
  try {
    if (!ragInitialized) {
      return res.status(503).json({
        message: 'RAG system not initialized'
      });
    }

    const info = await ragPipeline.getSystemInfo();
    res.json(info);
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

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
    res.json({
      query,
      results,
      count: results.length
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

app.post('/api/rag/reingest', async (req, res) => {
  try {
    if (!ragInitialized) {
      return res.status(503).json({
        message: 'RAG system not initialized'
      });
    }

    console.log('🔄 Manual document reingestion requested');
    await ragPipeline.reingestDocuments();

    res.json({
      message: 'Documents reingested successfully'
    });
  } catch (error) {
    console.error('❌ Manual reingest error:', error);
    res.status(500).json({
      error: error.message
    });
  }
});

app.listen(8000, () => {
  console.log('🚀 Server running on http://localhost:8000');
  console.log('🤖 Custom LLM integration ready!');
  console.log('📚 RAG system integration complete!');
  console.log('');
  console.log('Available endpoints:');
  console.log('  📋 GET  /api/rag/health   - RAG system health check');
  console.log('  ℹ️  GET  /api/rag/info     - RAG system information');
  console.log('  🔍 POST /api/rag/search   - Search documents');
  console.log('  🔄 POST /api/rag/reingest - Reingest documents');
  console.log('  💬 POST /api/chat-stream  - Chat with RAG integration');
});