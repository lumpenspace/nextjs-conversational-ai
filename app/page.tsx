'use client';

import React, { useRef, useState } from 'react';
import { SimpleConversationalAI, SimpleConversationalAIRef } from '@/components/conversational-ai-simple';

/**
 * Simple Conversational AI Example
 *
 * This page demonstrates how to use the SimpleConversationalAI component
 * to create voice conversations with an ElevenLabs agent.
 */

export default function HomePage() {
  const conversationRef = useRef<SimpleConversationalAIRef>(null);
  const [transcripts, setTranscripts] = useState<Array<{ speaker: 'user' | 'agent'; text: string }>>([]);
  const [status, setStatus] = useState<'idle' | 'listening' | 'speaking'>('idle');
  const [error, setError] = useState<string | null>(null);

  const handleStart = () => {
    setError(null);
    conversationRef.current?.start();
  };

  const handleStop = () => {
    conversationRef.current?.stop();
  };

  const handleTranscript = (text: string, speaker: 'user' | 'agent') => {
    setTranscripts(prev => [...prev, { speaker, text }]);
  };

  const handleError = (err: Error) => {
    setError(err.message);
  };

  const handleStatusChange = (newStatus: 'idle' | 'listening' | 'speaking') => {
    setStatus(newStatus);
  };

  const getStatusEmoji = () => {
    switch (status) {
      case 'idle': return '⚪';
      case 'listening': return '🎤';
      case 'speaking': return '🔊';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'idle': return 'bg-gray-500';
      case 'listening': return 'bg-green-500';
      case 'speaking': return 'bg-blue-500';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl">
          <h1 className="text-4xl font-bold text-white mb-2">
            Simple Conversational AI
          </h1>
          <p className="text-white/70 mb-8">
            A minimal implementation of ElevenLabs Conversational AI with secure API proxying
          </p>

          {/* Status Indicator */}
          <div className="flex items-center gap-3 mb-6 p-4 bg-white/5 rounded-lg">
            <div className={`w-4 h-4 rounded-full ${getStatusColor()} animate-pulse`} />
            <span className="text-white font-medium">
              {getStatusEmoji()} Status: <span className="capitalize">{status}</span>
            </span>
          </div>

          {/* Controls */}
          <div className="flex gap-4 mb-8">
            <button
              onClick={handleStart}
              disabled={conversationRef.current?.isActive}
              className="px-6 py-3 bg-green-500 hover:bg-green-600 disabled:bg-gray-500
                       disabled:cursor-not-allowed text-white font-semibold rounded-lg
                       transition-colors shadow-lg hover:shadow-xl"
            >
              🎤 Start Conversation
            </button>
            <button
              onClick={handleStop}
              disabled={!conversationRef.current?.isActive}
              className="px-6 py-3 bg-red-500 hover:bg-red-600 disabled:bg-gray-500
                       disabled:cursor-not-allowed text-white font-semibold rounded-lg
                       transition-colors shadow-lg hover:shadow-xl"
            >
              🛑 Stop Conversation
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg">
              <p className="text-red-200">
                <strong>Error:</strong> {error}
              </p>
            </div>
          )}

          {/* Setup Instructions */}
          <div className="mb-6 p-4 bg-blue-500/20 border border-blue-500/50 rounded-lg">
            <p className="text-blue-200 text-sm">
              <strong>🔒 Secure Setup:</strong> This app keeps your credentials server-side for maximum security.
            </p>
            <ul className="text-blue-200 text-sm mt-2 ml-4 list-disc">
              <li>
                <code className="bg-black/30 px-2 py-1 rounded">ELEVENLABS_AGENT_ID</code> - Stored server-side only (never exposed to browser)
              </li>
              <li>
                <code className="bg-black/30 px-2 py-1 rounded">ELEVENLABS_API_KEY</code> - Stored server-side only (never exposed to browser)
              </li>
            </ul>
            <p className="text-blue-200 text-xs mt-2">
              See <code className="bg-black/30 px-2 py-1 rounded">.env.example</code> for setup instructions
            </p>
          </div>

          {/* Transcripts */}
          <div className="bg-black/30 rounded-lg p-6 max-h-96 overflow-y-auto">
            <h2 className="text-xl font-semibold text-white mb-4">
              💬 Conversation Transcript
            </h2>
            {transcripts.length === 0 ? (
              <p className="text-white/50 italic">
                No messages yet. Start a conversation to see transcripts here.
              </p>
            ) : (
              <div className="space-y-3">
                {transcripts.map((transcript, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg ${
                      transcript.speaker === 'user'
                        ? 'bg-green-500/20 border-l-4 border-green-500'
                        : 'bg-blue-500/20 border-l-4 border-blue-500'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white/70 mb-1">
                      {transcript.speaker === 'user' ? '👤 You' : '🤖 Agent'}
                    </div>
                    <div className="text-white">{transcript.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-8 p-6 bg-white/5 rounded-lg border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-3">
              📚 How to Use
            </h3>
            <ol className="text-white/80 space-y-2 list-decimal list-inside">
              <li>Get your Agent ID and API key from <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">ElevenLabs</a></li>
              <li>Add both to <code className="bg-black/30 px-2 py-1 rounded">.env.local</code> (server-side only, no NEXT_PUBLIC prefix)</li>
              <li>Optionally: Add your own authentication in <code className="bg-black/30 px-2 py-1 rounded">app/api/elevenlabs/signed-url/route.ts</code></li>
              <li>Click "Start Conversation" and allow microphone access</li>
              <li>Speak naturally - the agent will respond with voice</li>
              <li>Watch the transcripts appear in real-time</li>
              <li>Click "Stop Conversation" when done</li>
            </ol>
          </div>
        </div>

        {/* Code Example */}
        <div className="mt-8 bg-gray-900 rounded-2xl p-6 shadow-2xl">
          <h3 className="text-lg font-semibold text-white mb-3">
            💻 Component Usage
          </h3>
          <pre className="text-green-400 text-sm overflow-x-auto">
            <code>{`import { SimpleConversationalAI } from '@/components/conversational-ai-simple';

<SimpleConversationalAI
  ref={conversationRef}
  vars={{ userName: "Alice" }}
  onTranscript={handleTranscript}
  onError={handleError}
  onStatusChange={handleStatusChange}
/>

// No agentId prop needed! It's configured server-side.`}</code>
          </pre>
        </div>

        {/* Features */}
        <div className="mt-8 bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl">
          <h3 className="text-lg font-semibold text-white mb-3">
            ✨ Features
          </h3>
          <ul className="text-white/80 space-y-2">
            <li>✅ <strong>Secure credentials</strong> - Agent ID & API key never exposed to browser</li>
            <li>✅ <strong>Server-side authentication</strong> - Add your own auth logic</li>
            <li>✅ Real-time voice conversation</li>
            <li>✅ Live transcripts</li>
            <li>✅ Status indicators (idle, listening, speaking)</li>
            <li>✅ Error handling</li>
            <li>✅ Custom variables support</li>
          </ul>
        </div>
      </div>

      {/* Hidden Component */}
      <SimpleConversationalAI
        ref={conversationRef}
        vars={{
          source: 'simple-example'
        }}
        onTranscript={handleTranscript}
        onError={handleError}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
