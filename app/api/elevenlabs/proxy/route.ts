import { NextRequest, NextResponse } from 'next/server';

/**
 * ElevenLabs API Proxy
 *
 * This endpoint proxies requests to ElevenLabs API while keeping your API key secure.
 * It prevents exposing your API key in the client-side code.
 *
 * Usage:
 * Instead of calling ElevenLabs directly from the client, the client calls this proxy:
 * fetch('/api/elevenlabs/proxy', { ... })
 */

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_API_URL = 'https://api.elevenlabs.io';

export async function POST(request: NextRequest) {
  try {
    // Verify API key is configured
    if (!ELEVENLABS_API_KEY) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not configured' },
        { status: 500 }
      );
    }

    // Get the request body
    const body = await request.json();
    const { endpoint, method = 'POST', data } = body;

    if (!endpoint) {
      return NextResponse.json(
        { error: 'Endpoint is required' },
        { status: 400 }
      );
    }

    // Make the request to ElevenLabs
    const response = await fetch(`${ELEVENLABS_API_URL}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': ELEVENLABS_API_KEY,
      },
      body: data ? JSON.stringify(data) : undefined,
    });

    const responseData = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: responseData },
        { status: response.status }
      );
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('ElevenLabs proxy error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify API key is configured
    if (!ELEVENLABS_API_KEY) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not configured' },
        { status: 500 }
      );
    }

    // Get the endpoint from query params
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint');

    if (!endpoint) {
      return NextResponse.json(
        { error: 'Endpoint query parameter is required' },
        { status: 400 }
      );
    }

    // Make the request to ElevenLabs
    const response = await fetch(`${ELEVENLABS_API_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('ElevenLabs proxy error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
