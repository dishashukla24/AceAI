# Backend API Routes

This directory contains the structure for a dedicated backend server (optional).

> **Note**: The primary backend is implemented using Next.js API routes in the `src/app/api` directory. This structure is provided for projects that need a separate Express.js backend.

## Current Implementation

The backend functionality is currently handled by Next.js API routes:

```
src/app/api/
├── auth/
│   ├── login/route.ts      # User login
│   └── register/route.ts   # User registration
├── livekit/
│   └── token/route.ts      # LiveKit token generation
├── sessions/
│   └── route.ts            # Interview session management
└── feedback/
    └── route.ts            # Feedback generation and retrieval
```

## Optional Express.js Backend

If you need to migrate to a dedicated Express.js server, use this directory structure:

```
backend/
├── routes/
│   ├── auth.routes.js      # Authentication routes
│   ├── session.routes.js   # Session management routes
│   └── feedback.routes.js  # Feedback routes
├── controllers/
│   ├── auth.controller.js  # Auth logic
│   ├── session.controller.js
│   └── feedback.controller.js
├── services/
│   ├── auth.service.js     # Business logic
│   ├── livekit.service.js
│   └── openai.service.js
├── models/
│   ├── user.model.js       # Data models
│   ├── session.model.js
│   └── feedback.model.js
├── middleware/
│   └── auth.middleware.js  # Authentication middleware
├── app.js                  # Express app setup
└── server.js               # Server entry point
```

## API Endpoints Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |

### Sessions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sessions?userId={id}` | Get user sessions |
| POST | `/api/sessions` | Create new session |
| PATCH | `/api/sessions` | Update session status |

### Feedback

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/feedback?userId={id}` | Get user feedback history |
| GET | `/api/feedback?sessionId={id}` | Get specific feedback |
| POST | `/api/feedback` | Generate new feedback |

### LiveKit

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/livekit/token` | Generate room token |

## Environment Variables

```env
# Database (if using MongoDB)
MONGODB_URI=mongodb://localhost:27017/interview-ai

# JWT (for authentication)
JWT_SECRET=your_jwt_secret_key

# LiveKit
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret

# OpenAI (for feedback generation)
OPENAI_API_KEY=your_openai_key
```
