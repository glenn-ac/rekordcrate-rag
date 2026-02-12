"""
Rekordcrate LLM Backend API

This Flask application provides a RAG (Retrieval-Augmented Generation) workflow
for music discovery and recommendation queries using Google's Gemini AI
and ChromaDB for vector storage.

Features:
- Document retrieval from PDF files
- Conversation memory management
- Context-aware responses
- Vector similarity search
"""

from flask import Flask, request, jsonify
from dotenv import load_dotenv
from google import genai
from chromadb import HttpClient
from langchain.memory import ConversationBufferMemory
from dsrag.create_kb import KnowledgeBase
import os
import uuid


# Load environment variables
load_dotenv()


class WrappedCollection:
    """
    Wrapper class for ChromaDB collection to provide a consistent interface
    and additional functionality for the RAG workflow.
    """
    
    def __init__(self, collection):
        self.collection = collection
    
    def __getattr__(self, attr):
        """Delegate attribute access to the underlying collection"""
        return getattr(self.collection, attr)

    def to_dict(self):
        """Convert collection to dictionary representation"""
        return {"name": self.collection.name}

    def add_vectors(self, vectors, metadata):
        """
        Add vectors to the collection with auto-generated IDs
        
        Args:
            vectors: List of embedding vectors
            metadata: List of metadata dictionaries
        """
        ids = [str(uuid.uuid4()) for _ in range(len(vectors))]
        self.collection.add(
            ids=ids,
            embeddings=vectors,
            metadata=metadata
        )
    
    def search(self, query_vector, top_k, metadata_filter=None):
        """
        Search for similar vectors in the collection
        
        Args:
            query_vector: The query embedding vector
            top_k: Number of results to return
            metadata_filter: Optional filter for metadata
            
        Returns:
            List of search results with scores and metadata
        """
        if metadata_filter:
            raw_results = self.collection.query(
                query_embeddings=[query_vector],
                n_results=top_k,
                where=metadata_filter
            )
        else:
            raw_results = self.collection.query(
                query_embeddings=[query_vector],
                n_results=top_k,
            )

        # Process and format results
        results = []
        if raw_results["ids"] and raw_results["documents"]:
            for i in range(len(raw_results["ids"][0])):
                result = {
                    "id": raw_results["ids"][0][i],
                    "score": 1 - raw_results["distances"][0][i],
                    "text": raw_results["documents"][0][i],
                    "metadata": raw_results["metadatas"][0][i]
                }
                results.append(result)
        return results


class RAGWorkflow:
    """
    Main RAG workflow class that orchestrates document retrieval,
    conversation management, and response generation.
    """
    
    def __init__(self, kb, llm):
        """
        Initialize the RAG workflow
        
        Args:
            kb: Knowledge base instance for document storage
            llm: Language model client for response generation
        """
        self.kb = kb
        self.llm = llm
        self.memory_store = {}  # Store conversation memory by thread ID
        self.update_kb()
    
    def get_memory(self, thread_id):
        """
        Get or create conversation memory for a specific thread
        
        Args:
            thread_id: Unique identifier for the conversation thread
            
        Returns:
            ConversationBufferMemory instance
        """
        if thread_id not in self.memory_store:
            self.memory_store[thread_id] = ConversationBufferMemory(return_messages=True)
        return self.memory_store[thread_id]
    
    def get_documents(self, folder_path=None):
        """
        Scan for PDF documents in the specified folder
        
        Args:
            folder_path: Path to folder containing PDF documents
            
        Returns:
            List of document metadata dictionaries
        """
        if folder_path is None:
            # Use container-compatible path for documents
            folder_path = os.environ.get("DOCUMENTS_DIR", "/app/public/documents/")
        
        documents = []
        # Check if directory exists before trying to list files
        if os.path.exists(folder_path):
            for filename in os.listdir(folder_path):
                if filename.endswith(".pdf"):
                    pdf_path = os.path.join(folder_path, filename)
                    curr_file = {
                        "file_path": pdf_path,
                        "doc_id": filename, 
                        "metadata": {"source": filename}
                    }
                    documents.append(curr_file)
        return documents

    def update_kb(self, documents=None):
        """
        Update the knowledge base with new documents
        
        Args:
            documents: List of documents to add (uses default folder if None)
        """
        if documents is None:
            documents = self.get_documents()
            self.kb.add_documents(documents=documents)

    def get_context(self, search_query):
        """
        Retrieve relevant context from the knowledge base
        
        Args:
            search_query: The user's query to search for relevant documents
            
        Returns:
            Concatenated relevant text from retrieved documents
        """
        results = self.kb.query([search_query])
        context = ""
        for segment in results:
            context += segment["text"] + "\n"
        return context
    
    def get_prompt(self, thread_id, question):
        """
        Build the complete prompt for the language model
        
        Args:
            thread_id: Conversation thread identifier
            question: User's current question
            
        Returns:
            Formatted prompt string for the language model
        """
        memory = self.get_memory(thread_id)
        history = memory.load_memory_variables({})["history"]

        # Get relevant context from documents
        context = self.get_context(question)
        
        # Build system prompt with context and instructions
        prompt = [
            {
                "role": "system",
                "content": f"""You are a helpful AI assistant with access to documents and conversation history.

                INSTRUCTIONS:
                1. First, evaluate if the provided context is relevant to answering the current question
                2. Consider the conversation history to provide contextual responses
                3. If the context IS relevant and helpful:
                - Use the context to provide a comprehensive answer
                - Base your response primarily on the provided information
                - You may supplement with your general knowledge if it adds value
                4. If the context is NOT relevant or doesn't help answer the question:
                - Ignore the context completely
                - Answer the question using your general knowledge and conversation history
                - Be transparent that you're not using the provided context

                CONTEXT RELEVANCE CRITERIA:
                - Context is relevant if it directly addresses the question topic
                - Context is relevant if it provides supporting information for the question
                - Context is NOT relevant if it's about completely different topics
                - Context is NOT relevant if it's too vague or generic to be useful

                Retrieved Context:
                {context}

                Remember: Your goal is to provide the most helpful answer possible while maintaining conversation continuity."""
            },
        ]

        # Add conversation history
        for msg in history:
            prompt.append({
                "role": "user" if msg.type == "human" else "assistant",
                "content": msg.content
            })
        
        # Add current question
        prompt.append({
            "role": "user",
            "content": question
        })

        # Format prompt as string
        res_prompt = ""
        for msg in prompt:
            role = msg["role"].capitalize()
            content = msg["content"]
            res_prompt += f"{role}:\n{content}\n\n"
        
        return res_prompt
    
    def generate_response(self, thread_id, query):
        """
        Generate a response using the RAG workflow
        
        Args:
            thread_id: Conversation thread identifier
            query: User's question
            
        Returns:
            Generated response text
        """
        prompt = self.get_prompt(thread_id, query)
        
        # Generate response using Gemini
        response = self.llm.models.generate_content(
            model='gemini-2.0-flash',
            contents=prompt
        )

        print(f"Generated response: {response.text}")

        # Update conversation memory
        memory = self.get_memory(thread_id)
        memory.chat_memory.add_user_message(query)
        memory.chat_memory.add_ai_message(response.text)

        return response.text


# Initialize ChromaDB client and collection
# Use environment variables for containerized deployment compatibility
chroma_host = os.environ.get("CHROMADB_HOST", "localhost")
chroma_port = int(os.environ.get("CHROMADB_PORT", "8000"))
chroma_client = HttpClient(host=chroma_host, port=chroma_port)
db = chroma_client.get_or_create_collection(name="ds_rag")

# Initialize knowledge base
# Use container-compatible path for knowledge base storage
storage_dir = os.environ.get("KB_STORAGE_DIR", "/app/public/knowledgebase/")
kb = KnowledgeBase(
    kb_id="test_kb_16",
    storage_directory=storage_dir,
    vector_db=WrappedCollection(db),
    # Use dummy reranker to avoid Cohere dependency
)

# Initialize Google Gemini client
llm = genai.Client(api_key=os.environ.get("GOOGLE_API_KEY"))

# Create RAG workflow instance
workflow = RAGWorkflow(kb=kb, llm=llm)

# Initialize Flask application
app = Flask(__name__)


@app.route('/api/python', methods=['POST'])
def handle_post():
    """
    Main API endpoint for handling chat queries
    
    Expected JSON payload:
    {
        "messages": "user query string",
        "conversationId": "optional thread identifier"
    }
    
    Returns:
    {
        "answer": "generated response",
        "received": "original request data"
    }
    """
    data = request.get_json()
    
    print(f"Received request: {data}")
    
    prompt = data['messages']
    thread_id = str(data.get("conversationId", "default"))

    # Generate response using RAG workflow
    res = workflow.generate_response(thread_id, prompt)
    
    return jsonify({"answer": res, "received": data}), 200