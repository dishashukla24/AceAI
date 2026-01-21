# AI Interview Agent

This directory contains the Python-based AI interview agent that powers the real-time mock interview experience.

## Overview

The AI Interview Agent uses the LiveKit Agents framework to create an intelligent interviewer that:
- Conducts real-time voice-based mock interviews
- Asks structured interview questions based on the selected type
- Listens to candidate responses using speech-to-text
- Generates follow-up questions and acknowledgments
- Maintains conversation context throughout the interview

## Technology Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| Real-time Communication | LiveKit | Audio/video streaming |
| Speech-to-Text | Deepgram | Convert speech to text |
| LLM Intelligence | OpenAI GPT-4o | Question generation, response analysis |
| Text-to-Speech | OpenAI TTS | Generate natural speech |
| Voice Activity Detection | Silero VAD | Detect when user is speaking |

## Setup Instructions

### 1. Prerequisites

- Python 3.10 or higher
- pip (Python package manager)
- Virtual environment (recommended)

### 2. Install Dependencies

```bash
# Navigate to ai-agent directory
cd ai-agent

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configure Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your actual credentials
nano .env  # or use any text editor
```

Required environment variables:
- `LIVEKIT_URL`: Your LiveKit Cloud WebSocket URL
- `LIVEKIT_API_KEY`: LiveKit API key
- `LIVEKIT_API_SECRET`: LiveKit API secret
- `OPENAI_API_KEY`: OpenAI API key
- `DEEPGRAM_API_KEY`: Deepgram API key

### 4. Run the Agent

```bash
# Run the agent worker
python agent_worker.py
```

The agent will connect to your LiveKit server and wait for interview rooms to join.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js)                          │
│  - User Interface                                               │
│  - LiveKit React SDK for audio/video                            │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    LiveKit Server                               │
│  - WebRTC media routing                                         │
│  - Room management                                              │
└───────────┬─────────────────────────────────────────┬───────────┘
            │                                         │
            ▼                                         ▼
┌───────────────────────────┐       ┌─────────────────────────────┐
│   Candidate (Browser)     │       │    AI Agent (Python)        │
│   - Camera/Microphone     │       │    - agent_worker.py        │
│   - LiveKit Room SDK      │◄─────►│    - Deepgram STT           │
│                           │       │    - OpenAI LLM             │
└───────────────────────────┘       │    - OpenAI TTS             │
                                    └─────────────────────────────┘
```

## Interview Types

The agent supports three interview types:

### HR Interview
- Behavioral questions
- Situational scenarios
- Soft skills assessment

### Technical Interview
- Coding concepts
- System design
- Problem-solving approach

### Data Analyst Interview
- Data tools and techniques
- Analytical thinking
- Statistical concepts

## Code Structure

```
ai-agent/
├── agent_worker.py      # Main agent implementation
├── requirements.txt     # Python dependencies
├── .env.example         # Environment variables template
└── README.md            # This file
```

## Key Components

### InterviewAgent Class
Manages interview state including:
- Current interview type
- Question progression
- Transcript recording

### Function Tools
- `get_next_question`: Retrieves the next interview question
- `advance_interview`: Moves to the next question
- `acknowledge_response`: Provides appropriate feedback

### Event Handlers
- `on_user_speech`: Records candidate responses
- `on_agent_speech`: Logs agent utterances

## Customization

### Adding New Interview Types

1. Define questions in `INTERVIEW_QUESTIONS` dictionary
2. Update room name detection in `entrypoint()` function
3. Adjust system prompt as needed

### Changing AI Behavior

Modify `SYSTEM_PROMPT` to adjust:
- Interview tone
- Follow-up question style
- Feedback approach

## Troubleshooting

### Common Issues

1. **Agent not connecting to room**
   - Verify LiveKit credentials
   - Check WebSocket URL format

2. **Speech recognition not working**
   - Confirm Deepgram API key is valid
   - Check microphone permissions in browser

3. **No audio output**
   - Verify OpenAI API key
   - Check browser audio settings

### Logging

Set `LOG_LEVEL=DEBUG` in `.env` for detailed logs.

## Future Enhancements

- [ ] Tavus AI avatar integration for visual presence
- [ ] Rime TTS for higher quality speech
- [ ] Real-time sentiment analysis
- [ ] Adaptive questioning based on response quality
- [ ] Multi-language support
