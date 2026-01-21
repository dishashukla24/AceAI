# AI Mock Interview Platform

A production-ready, AI-powered mock interview platform built as a final year engineering project. Practice interviews with an intelligent AI interviewer that provides real-time feedback and personalized coaching.

## Problem Statement

Job interviews are stressful, and many candidates lack proper preparation resources. Traditional interview preparation involves:
- Reading generic tips online
- Practicing with friends (inconsistent feedback)
- Expensive professional coaching
- No real-time, adaptive practice environment

**Our Solution**: An AI-powered platform that provides realistic mock interviews with instant, personalized feedback, accessible 24/7.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERFACE                                  │
│                        Next.js 15 + Tailwind CSS                            │
│  ┌─────────┐  ┌─────────────┐  ┌───────────────┐  ┌────────────────────┐   │
│  │ Landing │  │    Login    │  │   Dashboard   │  │  Interview Room    │   │
│  │  Page   │  │    Page     │  │ (Type Select) │  │ (Live Interview)   │   │
│  └─────────┘  └─────────────┘  └───────────────┘  └────────────────────┘   │
│                                                              │               │
│                                                              ▼               │
│                                                   ┌────────────────────┐    │
│                                                   │   Feedback Page    │    │
│                                                   │ (Scores + Analysis)│    │
│                                                   └────────────────────┘    │
└──────────────────────────────────┬──────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND LAYER                                   │
│                         Next.js API Routes                                   │
│  ┌────────────────┐  ┌────────────────┐  ┌──────────────────────────────┐  │
│  │ Auth Routes    │  │ Session Routes │  │ LiveKit Token Generation     │  │
│  │ /api/auth/*    │  │ /api/sessions  │  │ /api/livekit/token           │  │
│  └────────────────┘  └────────────────┘  └──────────────────────────────┘  │
└──────────────────────────────────┬──────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           LIVEKIT SERVER                                     │
│                    Real-time Audio/Video Communication                       │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ WebRTC Media Routing | Room Management | Participant Handling        │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└───────────┬─────────────────────────────────────────────────┬───────────────┘
            │                                                 │
            ▼                                                 ▼
┌───────────────────────────────┐         ┌───────────────────────────────────┐
│      CANDIDATE CLIENT         │         │        AI INTERVIEW AGENT         │
│                               │         │         (Python Backend)          │
│  • Browser Microphone         │◄───────►│                                   │
│  • LiveKit React SDK          │         │  ┌─────────────────────────────┐  │
│  • Real-time Audio/Video      │         │  │ Deepgram STT (Speech→Text) │  │
│                               │         │  └─────────────────────────────┘  │
└───────────────────────────────┘         │  ┌─────────────────────────────┐  │
                                          │  │ OpenAI GPT-4 (Intelligence) │  │
                                          │  └─────────────────────────────┘  │
                                          │  ┌─────────────────────────────┐  │
                                          │  │ OpenAI TTS (Text→Speech)    │  │
                                          │  └─────────────────────────────┘  │
                                          │  ┌─────────────────────────────┐  │
                                          │  │ Silero VAD (Voice Detect)   │  │
                                          │  └─────────────────────────────┘  │
                                          └───────────────────────────────────┘
```

## Technology Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| Next.js 15 | React framework with App Router |
| TypeScript | Type-safe JavaScript |
| Tailwind CSS | Utility-first CSS framework |
| Framer Motion | Animations and transitions |
| LiveKit React SDK | Real-time video/audio integration |
| Shadcn/UI | UI component library |

### Backend
| Technology | Purpose |
|------------|---------|
| Next.js API Routes | REST API endpoints |
| LiveKit Server SDK | Token generation |
| In-memory storage | Session/user data (demo) |

### AI/Real-Time Layer
| Technology | Purpose |
|------------|---------|
| LiveKit Agents | Real-time AI framework |
| Deepgram | Speech-to-Text conversion |
| OpenAI GPT-4o | Interview intelligence |
| OpenAI TTS | Text-to-Speech generation |
| Silero VAD | Voice activity detection |

### Optional (Future Enhancement)
| Technology | Purpose |
|------------|---------|
| Tavus | AI avatar video generation |
| Rime | Alternative TTS provider |
| MongoDB | Persistent data storage |

## Project Structure

```
ai-mock-interview-platform/
│
├── src/                          # Next.js source code
│   ├── app/                      # App Router pages
│   │   ├── page.tsx              # Landing page
│   │   ├── login/page.tsx        # Authentication
│   │   ├── dashboard/page.tsx    # Interview selection
│   │   ├── interview/page.tsx    # Live interview room
│   │   ├── feedback/page.tsx     # Results and analysis
│   │   ├── layout.tsx            # Root layout
│   │   ├── globals.css           # Global styles
│   │   └── api/                  # API routes
│   │       ├── auth/             # Authentication endpoints
│   │       ├── sessions/         # Session management
│   │       ├── feedback/         # Feedback generation
│   │       └── livekit/          # Token generation
│   │
│   └── components/               # React components
│       ├── Navbar.tsx            # Navigation bar
│       ├── InterviewCard.tsx     # Interview type card
│       ├── AvatarPanel.tsx       # AI avatar display
│       ├── FeedbackCard.tsx      # Score display card
│       └── ui/                   # Shadcn/UI components
│
├── ai-agent/                     # Python AI agent
│   ├── agent_worker.py           # Main agent code
│   ├── requirements.txt          # Python dependencies
│   ├── .env.example              # Environment template
│   └── README.md                 # Agent documentation
│
├── backend/                      # Optional Express backend
│   ├── routes/                   # API routes (if needed)
│   ├── controllers/              # Business logic
│   ├── services/                 # Service layer
│   ├── models/                   # Data models
│   └── README.md                 # Backend documentation
│
├── public/                       # Static assets
├── package.json                  # Node dependencies
└── MAIN_README.md                # This file
```

## Interview Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           INTERVIEW FLOW                                  │
└──────────────────────────────────────────────────────────────────────────┘

1. USER LOGIN                    2. SELECT INTERVIEW TYPE
   ┌─────────────┐                  ┌─────────────────────────────────┐
   │   Email     │                  │  ┌─────┐  ┌─────┐  ┌─────────┐ │
   │   Password  │ ───────────────► │  │ HR  │  │Tech │  │Data Ana.│ │
   │   [Login]   │                  │  └─────┘  └─────┘  └─────────┘ │
   └─────────────┘                  └─────────────────────────────────┘
                                                    │
                                                    ▼
3. JOIN INTERVIEW ROOM           4. ANSWER QUESTIONS
   ┌─────────────────────┐          ┌─────────────────────────────────┐
   │  ┌───────────────┐  │          │  AI: "Tell me about yourself"   │
   │  │  AI Avatar    │  │          │                                 │
   │  │   🤖          │  │          │  User: [Speaking...]            │
   │  └───────────────┘  │          │                                 │
   │  [Start Interview]  │          │  AI: "Great! Next question..."  │
   └─────────────────────┘          └─────────────────────────────────┘
                                                    │
                                                    ▼
5. INTERVIEW ENDS                6. VIEW FEEDBACK
   ┌─────────────────────┐          ┌─────────────────────────────────┐
   │                     │          │  Overall Score: 78/100          │
   │  Interview          │          │  ┌──────────────────────────┐   │
   │  Completed!         │ ───────► │  │ Communication: 82        │   │
   │                     │          │  │ Confidence: 75           │   │
   │  Generating         │          │  │ Technical: 80            │   │
   │  feedback...        │          │  └──────────────────────────┘   │
   └─────────────────────┘          │  Strengths | Weaknesses | Tips  │
                                    └─────────────────────────────────┘
```

## Feedback Generation Process

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        FEEDBACK GENERATION                                  │
└────────────────────────────────────────────────────────────────────────────┘

                        ┌─────────────────────┐
                        │  Interview Ends     │
                        └──────────┬──────────┘
                                   │
                                   ▼
                ┌──────────────────────────────────┐
                │  Collect Interview Data           │
                │  • Full transcript                │
                │  • Question/answer pairs          │
                │  • Interview duration             │
                │  • Interview type                 │
                └──────────────────┬───────────────┘
                                   │
                                   ▼
                ┌──────────────────────────────────┐
                │  LLM Analysis (OpenAI GPT-4)     │
                │  • Analyze response quality      │
                │  • Evaluate communication        │
                │  • Assess technical accuracy     │
                │  • Check answer structure        │
                └──────────────────┬───────────────┘
                                   │
                                   ▼
                ┌──────────────────────────────────┐
                │  Generate Feedback               │
                │  ┌────────────────────────────┐  │
                │  │ Scores (0-100)             │  │
                │  │ • Overall                  │  │
                │  │ • Communication            │  │
                │  │ • Confidence               │  │
                │  │ • Technical                │  │
                │  │ • Clarity                  │  │
                │  └────────────────────────────┘  │
                │  ┌────────────────────────────┐  │
                │  │ Qualitative                │  │
                │  │ • Strengths list           │  │
                │  │ • Weaknesses list          │  │
                │  │ • Improvement suggestions  │  │
                │  └────────────────────────────┘  │
                └──────────────────┬───────────────┘
                                   │
                                   ▼
                ┌──────────────────────────────────┐
                │  Display Results to User         │
                └──────────────────────────────────┘
```

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- Python 3.10+
- npm or bun package manager
- LiveKit Cloud account (or self-hosted)
- OpenAI API key
- Deepgram API key

### 1. Frontend Setup

```bash
# Clone the repository
git clone <repository-url>
cd ai-mock-interview-platform

# Install dependencies
npm install

# Create environment file
cp .env.example .env.local

# Add your environment variables
# NEXT_PUBLIC_LIVEKIT_URL=wss://your-project.livekit.cloud
# LIVEKIT_API_KEY=your_key
# LIVEKIT_API_SECRET=your_secret

# Run development server
npm run dev
```

### 2. AI Agent Setup

```bash
# Navigate to ai-agent directory
cd ai-agent

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or .\venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Create environment file
cp .env.example .env
# Fill in your API keys

# Run the agent
python agent_worker.py
```

### 3. Environment Variables

Create `.env.local` in the root directory:

```env
# LiveKit
NEXT_PUBLIC_LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Deepgram
DEEPGRAM_API_KEY=your_deepgram_api_key
```

## Usage

### Demo Credentials

For quick testing:
- Email: `demo@example.com`
- Password: `demo123`

### Running an Interview

1. Open `http://localhost:3000`
2. Click "Get Started" or "Login"
3. Enter demo credentials or register
4. Select an interview type (HR, Technical, Data Analyst)
5. Click "Start Interview"
6. Answer questions when prompted
7. Click "End" to finish and view feedback

## API Reference

### Authentication

```typescript
// POST /api/auth/register
{
  email: string,
  password: string,
  name: string
}

// POST /api/auth/login
{
  email: string,
  password: string
}
```

### Sessions

```typescript
// POST /api/sessions
{
  userId: string,
  type: "hr" | "technical" | "data-analyst"
}

// GET /api/sessions?userId={userId}
// PATCH /api/sessions { sessionId, status }
```

### Feedback

```typescript
// POST /api/feedback
{
  sessionId: string,
  userId: string,
  transcript: Array<{ role: string, text: string }>,
  interviewType: string
}

// GET /api/feedback?userId={userId}
// GET /api/feedback?sessionId={sessionId}
```

### LiveKit Token

```typescript
// POST /api/livekit/token
{
  room: string,
  username: string
}
```

## Future Scope

1. **AI Avatar Integration** - Integrate Tavus for realistic AI video avatars
2. **Multi-language Support** - Add support for interviews in different languages
3. **Custom Question Banks** - Allow users to upload company-specific questions
4. **Interview Recording** - Save and replay interview sessions
5. **Progress Tracking** - Long-term improvement metrics and trends
6. **Peer Practice Mode** - Practice with other users
7. **Mobile Application** - iOS and Android native apps
8. **Enterprise Features** - Bulk user management for institutions
9. **Advanced Analytics** - ML-based insights on interview patterns
10. **Integration with Job Boards** - Direct application preparation

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Authors

AI Mock Interview Platform Team - Final Year Engineering Project

---

**Built with love for helping candidates succeed in their interviews**
