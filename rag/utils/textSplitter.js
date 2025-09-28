class TextSplitter {
  constructor(chunkSize = 1000, chunkOverlap = 200) {
    this.chunkSize = chunkSize;
    this.chunkOverlap = chunkOverlap;
    this.separators = ['\n\n', '\n', '. ', '! ', '? ', ' ', ''];
  }

  splitText(text) {
    if (!text || typeof text !== 'string') {
      return text ? [text.toString()] : [];
    }

    if (text.length <= this.chunkSize) {
      return [text];
    }

    const chunks = [];
    let start = 0;

    while (start < text.length) {
      let end = Math.min(start + this.chunkSize, text.length);

      // If we're at the end of the text, take everything
      if (end >= text.length) {
        const finalChunk = text.slice(start).trim();
        if (finalChunk.length > 0) {
          chunks.push(finalChunk);
        }
        break;
      }

      // Try to split at a natural boundary
      let actualEnd = this.findBestSplit(text, start, end);
      const chunk = text.slice(start, actualEnd).trim();

      if (chunk.length > 0) {
        chunks.push(chunk);
      }

      // Set next start position with overlap
      start = Math.max(actualEnd - this.chunkOverlap, start + 1);
    }

    return chunks.filter(chunk => chunk && chunk.length > 0);
  }

  findBestSplit(text, start, end) {
    // Try each separator in order of preference
    for (const separator of this.separators) {
      const lastIndex = text.lastIndexOf(separator, end);
      if (lastIndex > start) {
        return lastIndex + separator.length;
      }
    }

    // If no good separator found, split at the chunk size
    return end;
  }

  splitDocuments(documents) {
    if (!documents || !Array.isArray(documents)) {
      console.log('⚠️ No documents provided for splitting');
      return [];
    }

    const splitDocs = [];

    documents.forEach((doc, docIndex) => {
      if (!doc || !doc.content) {
        console.log(`⚠️ Skipping document ${docIndex}: no content`);
        return;
      }

      try {
        const chunks = this.splitText(doc.content);

        if (chunks && chunks.length > 0) {
          chunks.forEach((chunk, chunkIndex) => {
            if (chunk && chunk.trim().length > 0) {
              splitDocs.push({
                content: chunk,
                metadata: {
                  ...doc.metadata,
                  chunk_index: chunkIndex,
                  total_chunks: chunks.length,
                  doc_index: docIndex,
                  content_length: chunk.length,
                },
              });
            }
          });
        }
      } catch (error) {
        console.error(`❌ Error splitting document ${docIndex}:`, error);
      }
    });

    console.log(`📄 Split ${documents.length} documents into ${splitDocs.length} chunks`);
    return splitDocs;
  }
}

module.exports = TextSplitter;