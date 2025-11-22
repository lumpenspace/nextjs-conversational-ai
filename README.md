# Next.JS Conversational AI

A minimal Next.js application demonstrating ElevenLabs Conversational AI with **complete server-side security**. Both your API key AND agent ID stay on the server - the client never sees them.

## Features

- ✅ Voice conversation with ElevenLabs AI agents
- ✅ Real-time transcripts
- ✅ Status tracking (idle, listening, speaking)
- ✅ **Maximum security** - Agent ID and API key stay server-side
- ✅ **Server-side authentication** - Add your own auth logic
- ✅ Error handling
- ✅ Custom variables support

## What's Different from Client-Side Only?

This project implements **complete server-side security** for production use:

| Feature | Client-Side Only | This Project |
|---------|-----------------|--------------|
| API Key Location | ⚠️ Exposed in browser | ✅ Server-side only |
| Agent ID Location | ⚠️ Exposed in browser | ✅ Server-side only |
| Authentication | ❌ None | ✅ Your own auth logic |
| Signed URL Generation | Client-side | ✅ Server-side proxy |
| Production Ready | ❌ | ✅ |

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Your Agent ID (server-side only - NEVER exposed to client)
ELEVENLABS_AGENT_ID=your-agent-id-here

# Your API Key (server-side only - NEVER exposed to client)
ELEVENLABS_API_KEY=your-api-key-here
```

**Important:** Neither variable uses `NEXT_PUBLIC_` prefix - they stay server-side only!

**Where to get these:**
1. Go to [elevenlabs.io](https://elevenlabs.io)
2. Navigate to **Conversational AI** → Create or select an agent → Copy **Agent ID**
3. Go to **Profile Settings** → Copy **API Key**

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
simple-ai-standalone/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Main example page
│   ├── globals.css             # Global styles
│   └── api/
│       └── elevenlabs/
│           ├── proxy/          # General API proxy
│           │   └── route.ts
│           └── signed-url/     # Signed URL generator
│               └── route.ts
├── components/
│   └── conversational-ai-simple.tsx  # Main conversation component
├── package.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

## How It Works

### Secure Authentication Architecture

```
┌─────────┐     ┌──────────────────────┐     ┌─────────────┐
│ Browser │────▶│ Next.js API Route    │────▶│ ElevenLabs  │
│         │     │ /api/elevenlabs/     │     │ API         │
│         │◀────│   signed-url         │◀────│             │
└─────────┘     └──────────────────────┘     └─────────────┘
                      │
                      ├─ 1. Authenticate user (YOUR logic)
                      ├─ 2. Agent ID stored here (server-side)
                      ├─ 3. API Key stored here (server-side)
                      └─ 4. Returns temporary signed URL only
```

### Authentication Flow

1. **User is authenticated** with YOUR system (session, JWT, etc.)
2. **Client** calls `POST /api/elevenlabs/signed-url` (no agent ID needed)
3. **Server** validates user authentication
4. **Server** uses server-side Agent ID + API key to request signed URL from ElevenLabs
5. **Server** returns temporary signed URL to authenticated client
6. **Client** uses signed URL to establish WebSocket connection
7. **Conversation** happens directly between browser and ElevenLabs

**Key Security Points:**
- Client never knows the Agent ID
- Client never knows the API Key
- Client only gets a temporary (15min) signed URL
- You control who can request signed URLs via authentication

## Component Usage

```tsx
import { useRef, useState } from 'react';
import { SimpleConversationalAI, SimpleConversationalAIRef } from '@/components/conversational-ai-simple';

export default function MyPage() {
  const conversationRef = useRef<SimpleConversationalAIRef>(null);
  const [transcripts, setTranscripts] = useState<Array<{
    speaker: 'user' | 'agent';
    text: string;
  }>>([]);

  const handleStart = () => {
    conversationRef.current?.start();
  };

  const handleStop = () => {
    conversationRef.current?.stop();
  };

  const handleTranscript = (text: string, speaker: 'user' | 'agent') => {
    setTranscripts(prev => [...prev, { speaker, text }]);
  };

  return (
    <div>
      <button onClick={handleStart}>Start</button>
      <button onClick={handleStop}>Stop</button>

      <div>
        {transcripts.map((t, i) => (
          <div key={i}>
            <strong>{t.speaker}:</strong> {t.text}
          </div>
        ))}
      </div>

      <SimpleConversationalAI
        ref={conversationRef}
        // NO agentId prop! It's configured server-side for security
        vars={{ userName: 'Alice' }}  // Optional: Pass user context
        onTranscript={handleTranscript}
        onError={(error) => console.error(error)}
        onStatusChange={(status) => console.log('Status:', status)}
      />
    </div>
  );
}
```

## Component Props

### `SimpleConversationalAIProps`

| Prop | Type | Description |
|------|------|-------------|
| `vars` | `Record<string, any>?` | Variables to pass to the agent (e.g., userName, context) |
| `onTranscript` | `(text: string, speaker: 'user' \| 'agent') => void` | Callback for transcripts |
| `onError` | `(error: Error) => void` | Callback for errors |
| `onStatusChange` | `(status: 'idle' \| 'listening' \| 'speaking') => void` | Callback for status changes |
| `className` | `string?` | Custom CSS class |

**Note:** No `agentId` prop needed! The agent ID is configured server-side in the environment variable.

### Ref Methods

```tsx
interface SimpleConversationalAIRef {
  start: () => void;      // Start the conversation
  stop: () => void;       // Stop the conversation
  isActive: boolean;      // Whether conversation is active
}
```

## API Endpoints

### `POST /api/elevenlabs/signed-url`

Generates a signed URL for secure conversation access. The agent ID is stored server-side.

**Request Body:**
```json
{
  "vars": {
    "userName": "Alice",
    "context": "support"
  }
}
```

**Response:**
```json
{
  "signedUrl": "wss://...",
  "vars": {
    "userName": "Alice",
    "context": "support",
    "userId": "demo-user",
    "timestamp": "2025-01-22T..."
  }
}
```

**Authentication:**
The endpoint includes a `authenticateUser()` function where you can add your own authentication logic:
- Check session cookies
- Validate JWT tokens
- Query your database
- etc.

See [app/api/elevenlabs/signed-url/route.ts](simple-ai-standalone/app/api/elevenlabs/signed-url/route.ts) to customize.

### `POST /api/elevenlabs/proxy`

General proxy for ElevenLabs API requests.

**Body:**
```json
{
  "endpoint": "/v1/...",
  "method": "POST",
  "data": {}
}
```

## Environment Variables

### Server-Side Only (Both Variables)

```bash
# Agent ID - Server-side only
ELEVENLABS_AGENT_ID=your-agent-id

# API Key - Server-side only
ELEVENLABS_API_KEY=your-api-key
```

**Important:**
- **Never** prefix either with `NEXT_PUBLIC_`
- Both stay on the server
- Used ONLY by API proxy endpoints
- Client never sees these values

## Common Errors

### "ElevenLabs API key not configured"

Make sure `ELEVENLABS_API_KEY` is set in `.env.local` (without `NEXT_PUBLIC_` prefix).

### "Microphone permission denied"

The user needs to allow microphone access when prompted by the browser.

### "Agent does not exist"

The Agent ID is incorrect or the agent was deleted. Check the ElevenLabs dashboard.

### HTTPS Required

Microphone access requires HTTPS in production. Use localhost for development or deploy to a secure domain.

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project to Vercel
3. Add environment variables in Vercel dashboard:
   - `ELEVENLABS_AGENT_ID` (server-side only)
   - `ELEVENLABS_API_KEY` (server-side only)
4. Optionally: Customize authentication in `app/api/elevenlabs/signed-url/route.ts`
5. Deploy

### Other Platforms

Make sure your platform:
- Supports Next.js API routes
- Allows setting environment variables
- Provides HTTPS (required for microphone access)

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Security Best Practices

✅ **DO:**
- Keep both Agent ID and API Key in `.env.local` (never commit to git)
- Both variables are server-side only (no `NEXT_PUBLIC_` prefix)
- Add your own authentication in `app/api/elevenlabs/signed-url/route.ts`
- Validate user sessions/tokens before generating signed URLs
- Use environment variables in deployment platforms

❌ **DON'T:**
- Never prefix `ELEVENLABS_AGENT_ID` or `ELEVENLABS_API_KEY` with `NEXT_PUBLIC_`
- Never commit `.env.local` to version control
- Never send agent ID or API key to the client
- Never skip authentication in production (the demo allows all requests)

## Adding Your Own Authentication

Edit [app/api/elevenlabs/signed-url/route.ts](simple-ai-standalone/app/api/elevenlabs/signed-url/route.ts):

```typescript
async function authenticateUser(request: NextRequest) {
  // Example: Check session cookie
  const session = request.cookies.get('session');
  if (!session) {
    return { authenticated: false, error: 'No session found' };
  }

  // Example: Validate JWT
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  const user = await validateJWT(token);
  if (!user) {
    return { authenticated: false, error: 'Invalid token' };
  }

  return { authenticated: true, userId: user.id };
}
```

## Troubleshooting

### TypeScript Errors

Make sure you have the latest packages:

```bash
npm install @elevenlabs/react@latest
```

### No Audio

1. Check browser console for errors
2. Verify microphone permissions
3. Test with a different browser
4. Ensure you're using HTTPS (or localhost)

### API Proxy Not Working

1. Check `.env.local` has both variables set
2. Restart the dev server after changing environment variables
3. Check server console for error messages

## Resources

- [ElevenLabs Conversational AI Docs](https://elevenlabs.io/docs/conversational-ai/introduction)
- [ElevenLabs React SDK](https://github.com/elevenlabs/elevenlabs-react)
- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js API Routes](https://nextjs.org/docs/api-routes/introduction)

## License

MIT
