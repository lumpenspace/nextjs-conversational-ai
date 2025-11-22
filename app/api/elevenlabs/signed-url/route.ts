import { NextRequest, NextResponse } from 'next/server';

/**
 * ElevenLabs Signed URL Generator with Server-Side Authentication
 *
 * This endpoint demonstrates the SECURE authentication flow:
 * 1. Client is authenticated with YOUR system (session, JWT, etc.)
 * 2. This endpoint validates the user's authentication
 * 3. Agent ID and API key stay server-side (never exposed to client)
 * 4. Server requests signed URL from ElevenLabs
 * 5. Returns signed URL to authenticated client
 *
 * The client never knows the agent ID or API key - only gets a temporary signed URL.
 */

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID;

/**
 * Helper function to authenticate the user
 * Replace this with your actual authentication logic:
 * - Check session cookies
 * - Validate JWT tokens
 * - Query your database
 * - etc.
 */
async function authenticateUser(request: NextRequest): Promise<{ authenticated: boolean; userId?: string; error?: string }> {
  // EXAMPLE: Check for a session cookie or authorization header
  // const session = request.cookies.get('session');
  // const authHeader = request.headers.get('authorization');

  // TODO: Replace with your actual authentication logic
  // For now, we'll allow all requests (NOT PRODUCTION READY)
  // In production, you MUST implement real authentication here

  // Example of what you might do:
  // if (!session) {
  //   return { authenticated: false, error: 'No session found' };
  // }
  // const user = await validateSession(session.value);
  // if (!user) {
  //   return { authenticated: false, error: 'Invalid session' };
  // }
  // return { authenticated: true, userId: user.id };

  return { authenticated: true, userId: 'demo-user' };
}

export async function POST(request: NextRequest) {
  try {
    // 1. AUTHENTICATE THE USER FIRST
    const authResult = await authenticateUser(request);
    if (!authResult.authenticated) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. VERIFY SERVER CONFIGURATION
    if (!ELEVENLABS_API_KEY) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not configured. Please set ELEVENLABS_API_KEY in your .env.local file.' },
        { status: 500 }
      );
    }

    if (!ELEVENLABS_AGENT_ID) {
      return NextResponse.json(
        { error: 'ElevenLabs Agent ID not configured. Please set ELEVENLABS_AGENT_ID in your .env.local file.' },
        { status: 500 }
      );
    }

    // 3. OPTIONALLY: Get custom variables from the request body
    const body = await request.json().catch(() => ({}));
    const customVars = body.vars || {};

    // You can add user-specific data here
    const conversationVars = {
      ...customVars,
      userId: authResult.userId,
      timestamp: new Date().toISOString(),
    };

    // 4. REQUEST SIGNED URL FROM ELEVENLABS
    // Note: Agent ID comes from server environment, NOT from the client
    const response = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
      {
        method: 'GET',
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('ElevenLabs signed URL error:', errorData);
      return NextResponse.json(
        {
          error: errorData.detail || 'Failed to get signed URL from ElevenLabs',
          status: response.status
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    // 5. RETURN SIGNED URL TO AUTHENTICATED CLIENT
    return NextResponse.json({
      signedUrl: data.signed_url,
      // Optionally return the vars to be used by the client
      vars: conversationVars,
    });
  } catch (error) {
    console.error('Signed URL generation error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error while generating signed URL',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
