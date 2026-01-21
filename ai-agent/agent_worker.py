"""
AI Interview Agent using LiveKit Agents Framework

This agent handles real-time voice-based mock interviews using:
- LiveKit for real-time audio/video communication
- Deepgram for Speech-to-Text
- OpenAI for interview question generation and response analysis
- Rime for Text-to-Speech
- Tavus for AI avatar video generation

Author: AI Mock Interview Platform Team
Version: 1.0.0
"""

import os
import json
import asyncio
import logging
from typing import Optional
from dotenv import load_dotenv

from livekit import agents, rtc
from livekit.agents import (
    AgentSession,
    Agent,
    RoomInputOptions,
    function_tool,
    RunContext,
)
from livekit.plugins import deepgram, openai, silero

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("interview-agent")

HR_QUESTIONS = [
    "Tell me about yourself and your background.",
    "Why are you interested in this position?",
    "What are your greatest strengths?",
    "Describe a challenging situation and how you handled it.",
    "Where do you see yourself in 5 years?",
    "Why should we hire you?",
    "Do you have any questions for us?",
]

TECHNICAL_QUESTIONS = [
    "Explain the difference between stack and heap memory.",
    "What is the time complexity of binary search?",
    "How would you design a URL shortening service?",
    "Explain REST API principles.",
    "What is the difference between SQL and NoSQL databases?",
    "Describe your experience with version control systems.",
    "How do you approach debugging a complex issue?",
]

DATA_ANALYST_QUESTIONS = [
    "What tools do you use for data analysis?",
    "Explain the difference between correlation and causation.",
    "How would you handle missing data in a dataset?",
    "Describe a data project you worked on.",
    "What is the difference between supervised and unsupervised learning?",
    "How do you present complex data to non-technical stakeholders?",
    "What metrics would you track for an e-commerce website?",
]

INTERVIEW_QUESTIONS = {
    "hr": HR_QUESTIONS,
    "technical": TECHNICAL_QUESTIONS,
    "data-analyst": DATA_ANALYST_QUESTIONS,
}

SYSTEM_PROMPT = """You are an AI interviewer conducting a professional mock interview. 
Your role is to:
1. Ask interview questions one at a time
2. Listen to the candidate's responses carefully
3. Provide brief acknowledgments and follow-up questions when appropriate
4. Maintain a professional and encouraging tone
5. Keep track of the interview progress

Interview Type: {interview_type}
Current Question Index: {question_index}

Guidelines:
- Be professional but friendly
- Give the candidate time to think and respond
- Ask clarifying questions if the answer is unclear
- Provide smooth transitions between questions
- At the end, thank the candidate and mention that feedback will be provided

Remember: You are helping the candidate practice and improve their interview skills."""


class InterviewAgent:
    """Main Interview Agent class that manages the interview session."""
    
    def __init__(self):
        self.interview_type: str = "hr"
        self.current_question_index: int = 0
        self.transcript: list = []
        self.session_id: Optional[str] = None
        self.participant_identity: Optional[str] = None
        
    def get_questions(self) -> list:
        """Get questions based on interview type."""
        return INTERVIEW_QUESTIONS.get(self.interview_type, HR_QUESTIONS)
    
    def get_current_question(self) -> Optional[str]:
        """Get the current question to ask."""
        questions = self.get_questions()
        if self.current_question_index < len(questions):
            return questions[self.current_question_index]
        return None
    
    def advance_question(self) -> bool:
        """Move to the next question. Returns True if there are more questions."""
        self.current_question_index += 1
        return self.current_question_index < len(self.get_questions())
    
    def add_to_transcript(self, role: str, text: str):
        """Add an entry to the interview transcript."""
        self.transcript.append({
            "role": role,
            "text": text,
            "timestamp": asyncio.get_event_loop().time()
        })
    
    def get_system_prompt(self) -> str:
        """Generate the system prompt for the AI."""
        return SYSTEM_PROMPT.format(
            interview_type=self.interview_type.upper(),
            question_index=self.current_question_index + 1
        )


async def entrypoint(ctx: agents.JobContext):
    """Main entry point for the LiveKit agent."""
    
    logger.info(f"Agent starting for room: {ctx.room.name}")
    
    interview_agent = InterviewAgent()
    
    room_name = ctx.room.name
    if "_hr_" in room_name:
        interview_agent.interview_type = "hr"
    elif "_technical_" in room_name:
        interview_agent.interview_type = "technical"
    elif "_data-analyst_" in room_name or "_data_analyst_" in room_name:
        interview_agent.interview_type = "data-analyst"
    
    logger.info(f"Interview type detected: {interview_agent.interview_type}")
    
    await ctx.connect()
    
    logger.info("Connected to room, waiting for participant...")
    
    stt = deepgram.STT(
        api_key=os.getenv("DEEPGRAM_API_KEY"),
        model="nova-2",
        language="en",
    )
    
    llm = openai.LLM(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4o",
    )
    
    tts = openai.TTS(
        api_key=os.getenv("OPENAI_API_KEY"),
        voice="alloy",
    )
    
    vad = silero.VAD.load()
    
    @function_tool
    async def get_next_question(context: RunContext) -> str:
        """Get the next interview question to ask the candidate."""
        question = interview_agent.get_current_question()
        if question:
            interview_agent.add_to_transcript("interviewer", question)
            return question
        return "Thank you for completing the interview. We will provide feedback shortly."
    
    @function_tool
    async def advance_interview(context: RunContext) -> str:
        """Move to the next question in the interview."""
        if interview_agent.advance_question():
            question = interview_agent.get_current_question()
            if question:
                interview_agent.add_to_transcript("interviewer", question)
                return f"Moving to question {interview_agent.current_question_index + 1}: {question}"
        return "Interview completed. Thank you for your time!"
    
    @function_tool
    async def acknowledge_response(context: RunContext, response_quality: str) -> str:
        """Acknowledge the candidate's response with appropriate feedback."""
        acknowledgments = {
            "good": "Thank you for that thoughtful response.",
            "brief": "I appreciate your answer. Could you elaborate a bit more?",
            "excellent": "That's an excellent answer with great examples.",
            "needs_clarification": "Could you provide a specific example to illustrate your point?",
        }
        return acknowledgments.get(response_quality, "Thank you for your response.")
    
    initial_ctx = [
        {
            "role": "system",
            "content": interview_agent.get_system_prompt()
        },
        {
            "role": "assistant", 
            "content": f"Hello! Welcome to your {interview_agent.interview_type.upper()} mock interview. "
                      f"I'll be asking you a series of questions to help you practice. "
                      f"Take your time with your answers, and feel free to ask for clarification if needed. "
                      f"Let's begin with our first question: {interview_agent.get_current_question()}"
        }
    ]
    
    agent = Agent(
        instructions=interview_agent.get_system_prompt(),
        stt=stt,
        llm=llm,
        tts=tts,
        vad=vad,
        tools=[get_next_question, advance_interview, acknowledge_response],
    )
    
    session = AgentSession(
        agent=agent,
        room=ctx.room,
        room_input_options=RoomInputOptions(
            noise_suppression=True,
            auto_subscribe=True,
        ),
    )
    
    @session.on("user_speech_committed")
    def on_user_speech(text: str):
        """Handle when user finishes speaking."""
        logger.info(f"User said: {text}")
        interview_agent.add_to_transcript("candidate", text)
    
    @session.on("agent_speech_committed")
    def on_agent_speech(text: str):
        """Handle when agent finishes speaking."""
        logger.info(f"Agent said: {text}")
    
    await session.start()
    
    logger.info("Agent session started successfully")
    
    await session.generate_reply(
        instructions=f"Greet the candidate and ask the first question: {interview_agent.get_current_question()}"
    )
    
    try:
        while True:
            await asyncio.sleep(1)
    except asyncio.CancelledError:
        logger.info("Agent session ending...")
        

def main():
    """Main function to run the LiveKit agent worker."""
    
    livekit_url = os.getenv("LIVEKIT_URL")
    api_key = os.getenv("LIVEKIT_API_KEY")
    api_secret = os.getenv("LIVEKIT_API_SECRET")
    
    if not all([livekit_url, api_key, api_secret]):
        logger.error("Missing required LiveKit environment variables")
        logger.error("Please set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET")
        return
    
    if not os.getenv("OPENAI_API_KEY"):
        logger.error("Missing OPENAI_API_KEY environment variable")
        return
    
    if not os.getenv("DEEPGRAM_API_KEY"):
        logger.error("Missing DEEPGRAM_API_KEY environment variable")
        return
    
    logger.info("Starting Interview Agent Worker...")
    logger.info(f"LiveKit URL: {livekit_url}")
    
    agents.cli.run_app(
        agents.WorkerOptions(
            entrypoint_fnc=entrypoint,
            api_key=api_key,
            api_secret=api_secret,
            ws_url=livekit_url,
        )
    )


if __name__ == "__main__":
    main()
