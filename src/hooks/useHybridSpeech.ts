import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * useHybridSpeech Hook
 * 
 * Provides text-to-speech functionality using the browser's Web Speech API.
 * This is a client-side only implementation - no server API needed.
 * 
 * The Odyssey feature uses this for boss intro narration.
 */
export const useHybridSpeech = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isSupported, setIsSupported] = useState(false);
    const synthRef = useRef<SpeechSynthesis | null>(null);
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

    useEffect(() => {
        // Check if browser supports speech synthesis
        if ('speechSynthesis' in window) {
            synthRef.current = window.speechSynthesis;
            setIsSupported(true);
        } else {
            console.warn('[useHybridSpeech] Speech Synthesis not supported in this browser');
            setIsSupported(false);
        }

        // Cleanup on unmount
        return () => {
            if (synthRef.current) {
                synthRef.current.cancel();
            }
        };
    }, []);

    const speak = useCallback((text: string, options?: {
        rate?: number;
        pitch?: number;
        volume?: number;
        lang?: string;
    }) => {
        if (!synthRef.current || !isSupported) {
            console.warn('[useHybridSpeech] Cannot speak - synthesis not available');
            return;
        }

        // Cancel any ongoing speech
        synthRef.current.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        
        // Apply options
        utterance.rate = options?.rate ?? 1.0;
        utterance.pitch = options?.pitch ?? 1.0;
        utterance.volume = options?.volume ?? 1.0;
        utterance.lang = options?.lang ?? 'en-US';

        // Event handlers
        utterance.onstart = () => {
            setIsSpeaking(true);
        };

        utterance.onend = () => {
            setIsSpeaking(false);
        };

        utterance.onerror = (event) => {
            console.error('[useHybridSpeech] Speech error:', event);
            setIsSpeaking(false);
        };

        utteranceRef.current = utterance;
        synthRef.current.speak(utterance);
    }, [isSupported]);

    const stop = useCallback(() => {
        if (synthRef.current) {
            synthRef.current.cancel();
            setIsSpeaking(false);
        }
    }, []);

    const pause = useCallback(() => {
        if (synthRef.current && isSpeaking) {
            synthRef.current.pause();
        }
    }, [isSpeaking]);

    const resume = useCallback(() => {
        if (synthRef.current && isSpeaking) {
            synthRef.current.resume();
        }
    }, [isSpeaking]);

    return {
        speak,
        stop,
        pause,
        resume,
        isSpeaking,
        isSupported
    };
};
