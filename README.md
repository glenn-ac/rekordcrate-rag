# Rekordcrate LLM

A modern web application that provides an AI-powered chat interface for providing music reccomendations. Built with Next.js, React, and Python Flask, this application uses Retrieval-Augmented Generation (RAG) to provide contextually relevant responses.

## Features

- **AI-Powered Chat Interface**: Interactive chat with Google's Gemini AI model
- **Document Retrieval**: Automatic retrieval of relevant documents based on user queries
- **Conversation Memory**: Maintains context within a conversation session
- **Markdown Support**: Rich text formatting in responses
- **Typewriter Effect**: Animated text display for assistant responses
- **Responsive Design**: Modern UI with backdrop blur effects
- **Real-time Processing**: Live loading states and error handling

##  Architecture

### Frontend (Next.js 15 + React 19)
- **Framework**: Next.js with App Router
- **UI Library**: React with TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Markdown**: React Markdown with GitHub Flavored Markdown support

### Backend (Python Flask)
- **Framework**: Flask API server
- **AI Model**: Google Gemini 2.0 Flash
- **Vector Database**: ChromaDB for document embeddings
- **Memory Management**: LangChain ConversationBufferMemory
- **Document Processing**: Custom RAG workflow with dsRAG integration

### Key Components

```
app/
├── components/
│   ├── TextInput.tsx      # Chat input with auto-expand textarea
│   ├── MessageArea.tsx    # Message display with reverse chronological order
│   └── TextBubble.tsx     # Individual message rendering with markdown
├── layout.tsx            # Root layout with fonts and background
└── page.tsx              # Main chat interface
```

```
api/
└── index.py              # Flask backend with RAG workflow
```

```
lib/
└── types.ts              # TypeScript type definitions
```

##  Stack

### Frontend
- **Next.js 15.3.2** - React framework with App Router
- **React 19.0.0** - UI library
- **TypeScript 5** - Type safety
- **Tailwind CSS 4** - Utility-first CSS framework
- **Lucide React** - Icon library
- **React Markdown** - Markdown rendering

### Backend
- **Flask 3.0.3** - Python web framework
- **Google GenAI** - Gemini AI integration
- **ChromaDB** - Vector database for embeddings
- **LangChain** - Memory and workflow management
- **dsRAG** - Custom RAG implementation

## Prerequisites

Choose one of the following setup methods:

### Option 1: Docker Setup (Recommended for Windows)
- **Docker Desktop** with Docker Compose
- **Google AI API Key** for Gemini access

### Option 2: Local Development Setup
- **Node.js 18+** and **npm/pnpm**
- **Python 3.8+** and **pip**
- **ChromaDB** running locally on port 8000
- **Google AI API Key** for Gemini access

## Getting Started

### Docker Setup (Recommended)

#### 1. Clone and Setup Environment

```bash
# Copy the environment template
cp env.example .env

# Edit .env and add your Google AI API key
GOOGLE_API_KEY=your_google_ai_api_key_here
```

#### 2. Add Documents

Place your music context PDF documents in the `public/documents/` directory. The application will automatically scan and index these documents on startup. **Note:** Only `.pdf` files are processed; other file types (e.g. `.txt`) will be ignored by the backend.

#### 3. Run with Docker Compose

```bash
# Build and start all services (ChromaDB, Backend, Frontend)
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

#### 4. Access the Application

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5328
- **ChromaDB**: http://localhost:8000

#### 5. Managing Docker Services

```bash
# Stop all services
docker-compose down

# View logs
docker-compose logs

# Rebuild a specific service
docker-compose build backend
docker-compose up backend

# Remove all data (reset)
docker-compose down -v
```

### Local Development Setup

#### 1. Install Dependencies

```bash
# Install Node.js dependencies
pnpm install

# Install Python dependencies
pip install -r requirements.txt
```

#### 2. Environment Setup

Create a `.env` file in the root directory:

```env
GOOGLE_API_KEY=your_google_ai_api_key_here
```

#### 3. Start ChromaDB

Ensure ChromaDB is running on localhost:8000:

```bash
# If using Docker
docker run -p 8000:8000 chromadb/chroma

# Or if installed locally
chroma run --host localhost --port 8000
```

#### 4. Add Documents

Place your music context PDF documents in the `public/documents/` directory. The application will automatically scan and index these documents on startup. **Note:** Only `.pdf` files are processed; other file types (e.g. `.txt`) will be ignored by the backend.

#### 5. Run the Application

```bash
# Start both frontend and backend concurrently
pnpm dev

# Or run them separately:
# Frontend only
pnpm next-dev

# Backend only
pnpm flask-dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5328

## Project Structure

```
rekordcrate-rag/
├── app/                    # Next.js application
│   ├── components/         # React components
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Main page
│   └── globals.css        # Global styles
├── api/                   # Python Flask backend
│   └── index.py           # Main API server
├── lib/                   # Shared utilities
│   └── types.ts           # TypeScript types
├── public/                # Static assets
│   ├── documents/         # PDF documents for indexing
│   └── knowledgebase/     # Knowledge base storage
├── scripts/               # Development and utility scripts
├── requirements.txt       # Python dependencies
├── package.json           # Node.js dependencies
└── README.md             # This file
```

##  Configuration

### Docker Architecture

The Docker setup includes three main services:

1. **ChromaDB Service** (`chromadb:8000`)
   - Handles vector storage and similarity search
   - Data persisted in `chromadb-data` volume
   - Health checks ensure service readiness

2. **Backend Service** (`backend:5328`)
   - Python Flask API with RAG workflow
   - Connects to ChromaDB via internal network
   - Knowledge base data persisted in `knowledge-base` volume

3. **Frontend Service** (`frontend:3000`)
   - Next.js web application
   - Communicates with backend via internal network
   - Serves the chat interface

### Environment Variables

Key environment variables for Docker deployment:

- `GOOGLE_API_KEY`: Required for Gemini AI access
- `CHROMADB_HOST`: ChromaDB service hostname (default: `chromadb`)
- `CHROMADB_PORT`: ChromaDB service port (default: `8000`)
- `KB_STORAGE_DIR`: Knowledge base storage path
- `DOCUMENTS_DIR`: PDF documents directory path

### Frontend Configuration

The frontend uses Next.js configuration in `next.config.ts` and Tailwind CSS via `postcss.config.mjs`.

### Backend Configuration

Key configuration options in `api/index.py`:

- **ChromaDB**: Configure host/port via environment variables
- **Knowledge Base**: Modify `kb_id` and `storage_directory` paths
- **Model**: Change Gemini model version in `generate_response()`

##  Usage

1. **Start a Conversation**: Type your question in the chat input
2. **Get Contextual Responses**: The AI will search through your documents and provide relevant answers
3. **Continue Conversations**: The system maintains context within your conversation session
4. **Rich Formatting**: Responses support markdown formatting for better readability

##  How It Works

### RAG Workflow

1. **Document Ingestion**: PDF documents are processed and chunked into searchable segments
2. **Vector Embedding**: Document chunks are converted to vector embeddings using dsRAG's default embedding model
3. **Query Processing**: User queries are embedded and used to search for relevant document chunks
4. **Context Retrieval**: The most relevant document chunks are retrieved from ChromaDB
5. **Response Generation**: Gemini AI generates responses using the retrieved context and conversation history
6. **Memory Management**: Conversation history is maintained for contextual continuity

### Frontend-Backend Communication

1. User types a message in the React frontend
2. Message is sent to Flask backend via `/api/python` endpoint
3. Backend processes the query through the RAG workflow
4. Response is returned to frontend and displayed with typewriter effect

##  Troubleshooting

### Common Issues

1. **ChromaDB Connection Error**
   - Ensure ChromaDB is running on localhost:8000
   - Check if the collection "ds_rag" exists

2. **Google API Key Error**
   - Verify your API key is set in the `.env` file
   - Ensure the key has access to Gemini models

3. **Document Loading Issues**
   - Check that PDF files are in `public/documents/`
   - Verify file permissions and format

4. **Port Conflicts**
   - Frontend: Change port in `package.json` scripts
   - Backend: Modify port in `api/index.py`

### Debug Mode

Enable debug logging by setting environment variables:

```bash
export FLASK_DEBUG=1
export PYTHONPATH="${PYTHONPATH}:$(pwd)"
```

##  License
This project is licensed under the MIT License - see the LICENSE file for details.

##  Acknowledgments

- **Google AI** for Gemini models
- **ChromaDB** for vector database
- **LangChain** for memory management
- **Next.js** for the React framework
- **Tailwind CSS** for styling utilities
