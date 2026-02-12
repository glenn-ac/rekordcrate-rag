import fs from 'fs';
import pdf from 'pdf-parse';
import { ChromaClient } from 'chromadb';
import { GoogleGenAI } from "@google/genai";

const headers = ['Introduction', 'Overview', 'Details', 'Summary'];
const path = './public/documents/';
const files = fs.readdirSync(path);

function cleanText(text) {
  return text
    .replace(/Page\s*\t?\s*\d+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}



async function chunkText(ai, text) {
  // console.log(text)
 const response = await ai.models.generateContent({
  model: 'gemini-2.0-flash',
  contents: [
    {
      role: 'user',
      parts: [{
        text: `TASK: Split the following text into semantic chunks. 

CRITICAL REQUIREMENTS:
- Use the EXACT original text - do NOT rewrite, paraphrase, or modify anything
- Do NOT create new paragraphs or sentences
- Do NOT improve or enhance the text
- Simply COPY the existing text and divide it at natural break points
- Each chunk should be 100-500 words of VERBATIM original text
- Group related paragraphs/concepts together

OUTPUT FORMAT:
Return ONLY the original text chunks separated by "---CHUNK---"

EXAMPLE:
[Exact original paragraph 1 from the PDF]

---CHUNK---

[Exact original paragraph 2 and 3 from the PDF that are related]

---CHUNK---

[And so on...]

TEXT TO SPLIT (use exact wording):

${text}`
      }]
    }
  ]
});
  console.log(response.text)
  const sentences = text.split(/(?<=[.?!])\s+/);
  // console.log(sentences)
  const chunks = [];
  
  for (let i = 0; i < sentences.length; i++) {
    const chunk = sentences[i];
    chunks.push(chunk);
  }
  
  return chunks;
}

async function embedText(ai, text) {
    const response = await ai.models.embedContent({
        model: 'gemini-embedding-exp-03-07',
        contents: text,
        config: {
            taskType: 'retrieval_document'
        }
    });
    // console.log(response.embeddings)
  return response.embeddings;
}

async function processFile(fileName, ai, chromaCollection) {
  const dataBuffer = fs.readFileSync(path + fileName);
  const data = await pdf(dataBuffer);
  const cleanData = cleanText(data.text);
  
  // Split into big chunks by headers
  const headerChunks = [];
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    const start = cleanData.indexOf(header) + header.length;
    const end = i < headers.length - 1
      ? cleanData.indexOf(headers[i + 1])
      : cleanData.length;

    if (start !== -1 && end !== -1) {
      const chunk = cleanData.slice(start, end);
      headerChunks.push({ section: header, text: chunk });
    }
  }

  // Sub-chunk each header chunk and embed + push to Chroma
  for (const { section, text } of headerChunks) {
    const smallerChunks = await chunkText(ai, text);
    // for (let i = 0; i < smallerChunks.length; i++) {
    //   const chunk = smallerChunks[i];
    //   const embedding = await embedText(ai, chunk);
    // //   console.log(embedding[0].values)
    //   await chromaCollection.add({
    //     ids: [`${fileName}-${section}-${i}`],
    //     embeddings: embedding[0].values,
    //     documents: [chunk],
    //     metadatas: [{ fileName, section }],
    //   });
    //   console.log("processed chunk")
    //   await sleep(12000);
    // }
  }
}

async function main() {
  const ai = new GoogleGenAI({ apiKey:'AIzaSyBzPIGdzq2xxI6Egg1hQWb2d67lsqwMwng' });
//   const genAIModel = genAI.getGenerativeModel({ model: 'gemini-embedding-exp-03-07' });

  const chroma = new ChromaClient({ path: "http://localhost:8000" });
  const collection = await chroma.getOrCreateCollection({ name: 'document_chunks' });

  for (const file of files) {
    console.log(`Processing ${file}...`);
    await processFile(file, ai, collection);
  }

  console.log('All files processed and embedded into Chroma!');
}

main().catch(console.error);
