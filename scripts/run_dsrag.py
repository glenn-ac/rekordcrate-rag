from dotenv import load_dotenv
from google import genai
from chromadb import HttpClient
import uuid
from dsrag.create_kb import KnowledgeBase
import os

load_dotenv()

class WrappedCollection:
    def __init__(self, collection):
        self.collection = collection
    
    def __getattr__(self, attr):
        return getattr(self.collection, attr)

    def to_dict(self):
        return {"name": self.collection.name}

    def add_vectors(self, vectors, metadata):
        ids = [str(uuid.uuid4()) for _ in range(len(vectors))]
        self.collection.add(
            ids=ids,
            embeddings=vectors,
            metadata=metadata
        )
    
    def search(self, query_vector, top_k, metadata_filter=None):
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
    def __init__(self, kb, llm):
        self.kb = kb
        self.llm = llm
        # self.update_kb()
    
    def get_documents(self, folder_path='../public/documents/'):
        documents = []
        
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
        if documents is None:
            documents = self.get_documents()
            self.kb.add_documents(
                documents=documents,
            )

    def get_context(self, search_query):
        results = self.kb.query([search_query])
        context = ""
        for segment in results:
            print("*********************************")
            print(segment['doc_id'])
            print(segment["text"])
            print("*********************************")
            context += segment["text"] + "\n"
        return context
    
    def get_prompt(self, question):
        context = self.get_context(question)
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
            # {
            #     "role": "assistant",
            #     "content": messages
            # },
            {
                "role": "user",
                "content": question
            }
        ]

        res_prompt = ""

        for msg in prompt:
            role = msg["role"].capitalize()
            content = msg["content"]
            res_prompt += f"{role}:\n{content}\n\n"
            # print(res_prompt)
        return res_prompt
    
    def generate_response(self, query):
        prompt = self.get_prompt(query)
        # print("generate_response prompt: " + prompt)
        response = self.llm.models.generate_content(
            model='gemini-2.0-flash',
            contents=prompt
        )

        print(response.text)

chroma_client = HttpClient(host="localhost", port=8000)
db = chroma_client.get_or_create_collection(name="ds_rag")

kb = KnowledgeBase(
    kb_id="test_kb_16",
    storage_directory="../public/knowledgebase/",
    vector_db=WrappedCollection(db)
)

llm = genai.Client(api_key=os.environ.get("GOOGLE_API_KEY"))

workflow = RAGWorkflow(kb=kb, llm=llm)

print("ask a question: ")
prompt = input().strip()
print()

workflow.generate_response(prompt)