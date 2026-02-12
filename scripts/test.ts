import { OpenAI } from "openai";
import { ChromaClient } from "chromadb";

const openai = new OpenAI({ });
const chroma = new ChromaClient({ path: "http://localhost:8000" });

const collection = await chroma.getOrCreateCollection({ name: "pdf_paragraphs" });

const embedding = await openai.embeddings.create({
  model: "text-embedding-3-small",
  input: "what encryption standard do we follow?",
//   encoding_format: "float"
});

const queryEmbedding = embedding.data[0].embedding;

const results = await collection.query({
  queryEmbeddings: [queryEmbedding],
  nResults: 3
});

console.log(results.documents);
