'use client';

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { useConversation } from '@elevenlabs/react';

/**
 * Simple Conversational AI Component
 *
 * This is a minimal example showing how to use ElevenLabs Conversational AI
 * in a React application with API proxying for secure API key management.
 *
 * Features:
 * - Connecting to an ElevenLabs agent via signed URL (API key stays server-side)
 * - Starting/stopping voice conversations
 * - Receiving transcripts from user and agent
 * - Basic error handling
 */

type Message = {
  source: 'user' | 'agent';
  message: string;
};

export interface SimpleConversationalAIProps {
  /** Callback when transcripts are received */
  onTranscript?: (text: string, speaker: 'user' | 'agent') => void;
  /** Callback for errors */
  onError?: (error: Error) => void;
  /** Callback when connection status changes */
  onStatusChange?: (status: 'idle' | 'listening' | 'speaking') => void;
  /** Variables to pass to the agent (e.g., user name, context) */
  vars?: Record<string, any>;
  /** Custom styling */
  className?: string;
}

export interface SimpleConversationalAIRef {
  start: () => void;
  stop: () => void;
  isActive: boolean;
}

export const SimpleConversationalAI = forwardRef<SimpleConversationalAIRef, SimpleConversationalAIProps>(({
  onTranscript,
  onError,
  onStatusChange,
  vars = {},
  className = '',
}, ref) => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'listening' | 'speaking'>('idle');
  const [signedUrl, setSignedUrl] = useState<string | null>(null);

  // Configure the ElevenLabs conversation hook
  const conversationConfig = useMemo(() => ({
    // Use signed URL for secure API key management
    signedUrl: signedUrl || undefined,

    // Pass custom variables to your agent
    vars: vars,

    // Called when successfully connected
    onConnect: () => {
      console.log('✅ Connected to ElevenLabs');
      setStatus('listening');
      onStatusChange?.('listening');
    },

    // Called when disconnected
    onDisconnect: () => {
      console.log('👋 Disconnected from ElevenLabs');
      setStatus('idle');
      onStatusChange?.('idle');
    },

    // Called when messages are received (from user or agent)
    onMessage: (message: Message) => {
      console.log('💬 Message:', message.source, message.message);
      const speaker = message.source === 'user' ? 'user' : 'agent';
      onTranscript?.(message.message, speaker);
    },

    // Called when errors occur
    onError: (error: any) => {
      console.error('❌ Conversation error:', error);
      const errorObj = error as any;

      // Extract error message from various error formats
      let errorMessage = 'Unknown error';
      if (typeof errorObj === 'string') {
        errorMessage = errorObj;
      } else if (errorObj?.reason) {
        errorMessage = errorObj.reason;
      } else if (errorObj?.message) {
        errorMessage = errorObj.message;
      }

      onError?.(new Error(errorMessage));
    },
  }), [signedUrl, vars, onTranscript, onError, onStatusChange]);

  // Initialize the conversation hook
  const conversation = useConversation(conversationConfig as any);

  // Fetch signed URL from our API proxy
  // Agent ID is stored server-side - client never knows it
  const fetchSignedUrl = useCallback(async (vars?: Record<string, any>): Promise<{ signedUrl: string; vars?: Record<string, any> }> => {
    const response = await fetch('/api/elevenlabs/signed-url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vars }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get signed URL');
    }

    const data = await response.json();
    return {
      signedUrl: data.signedUrl,
      vars: data.vars,
    };
  }, []);

  // Start a conversation
  const startConversation = useCallback(async () => {
    try {
      console.log('🎤 Starting conversation...');

      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({ audio: true });

      // Get signed URL from our proxy (agent ID is server-side)
      console.log('🔑 Fetching signed URL from server...');
      const { signedUrl: url, vars: serverVars } = await fetchSignedUrl(vars);
      setSignedUrl(url);

      // Start the ElevenLabs session
      const sessionConfig: any = {
        signedUrl: url,
      };

      // Use vars from server (which may include user ID, etc.)
      if (serverVars && Object.keys(serverVars).length > 0) {
        sessionConfig.vars = serverVars;
      }

      await conversation.startSession(sessionConfig);
      setIsActive(true);

    } catch (error) {
      console.error('Failed to start conversation:', error);
      setStatus('idle');
      onStatusChange?.('idle');

      // Handle common errors
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          onError?.(new Error('Microphone permission denied. Please allow microphone access.'));
        } else if (error.name === 'NotFoundError') {
          onError?.(new Error('No microphone found. Please connect a microphone.'));
        } else {
          onError?.(error);
        }
      }
    }
  }, [conversation, vars, fetchSignedUrl, onStatusChange, onError]);

  // Stop the conversation
  const stopConversation = useCallback(async () => {
    try {
      console.log('🛑 Stopping conversation...');
      await conversation.endSession();
      setIsActive(false);
      setStatus('idle');
      setSignedUrl(null);
      onStatusChange?.('idle');
    } catch (error) {
      console.error('Failed to stop conversation:', error);
      onError?.(error as Error);
    }
  }, [conversation, onStatusChange, onError]);

  // Update status based on whether agent is speaking
  useEffect(() => {
    if (conversation.isSpeaking) {
      setStatus('speaking');
      onStatusChange?.('speaking');
    } else if (isActive && !conversation.isSpeaking) {
      setStatus('listening');
      onStatusChange?.('listening');
    }
  }, [conversation.isSpeaking, isActive, onStatusChange]);

  // Expose methods to parent components
  useImperativeHandle(ref, () => ({
    start: startConversation,
    stop: stopConversation,
    isActive,
  }));

  return (
    <div className={`conversational-ai-simple ${className}`}>
      {/* This component handles audio only - no visual UI */}
      {/* Current status: {status} */}
    </div>
  );
});

SimpleConversationalAI.displayName = "SimpleConversationalAI";

/**
 * USAGE EXAMPLE:
 *
 * import { SimpleConversationalAI, SimpleConversationalAIRef } from '@/components/conversational-ai-simple';
 *
 * function MyApp() {
 *   const conversationRef = useRef<SimpleConversationalAIRef>(null);
 *   const [transcripts, setTranscripts] = useState<string[]>([]);
 *
 *   const handleStart = () => {
 *     conversationRef.current?.start();
 *   };
 *
 *   const handleStop = () => {
 *     conversationRef.current?.stop();
 *   };
 *
 *   const handleTranscript = (text: string, speaker: 'user' | 'agent') => {
 *     setTranscripts(prev => [...prev, `${speaker}: ${text}`]);
 *   };
 *
 *   return (
 *     <div>
 *       <button onClick={handleStart}>Start Conversation</button>
 *       <button onClick={handleStop}>Stop Conversation</button>
 *
 *       <SimpleConversationalAI
 *         ref={conversationRef}
 *         vars={{ userName: "Alice", context: "customer support" }}
 *         onTranscript={handleTranscript}
 *         onError={(error) => console.error(error)}
 *         onStatusChange={(status) => console.log('Status:', status)}
 *       />
 *
 *       <div>
 *         {transcripts.map((t, i) => (
 *           <p key={i}>{t}</p>
 *         ))}
 *       </div>
 *     </div>
 *   );
 * }
 *
 * NOTE: No agent ID is needed in the component props!
 * The agent ID is configured server-side in ELEVENLABS_AGENT_ID environment variable.
 * This ensures maximum security - the client never sees the agent ID.
 */
