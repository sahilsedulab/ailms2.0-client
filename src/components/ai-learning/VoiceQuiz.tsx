import { useState, useRef, useEffect } from 'react';
import { Trophy, Brain, Sparkles, CheckCircle, XCircle, Loader, Clock, Mic, ArrowLeft, RotateCcw, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generatePracticeQuestion, type GameSession } from '../../api/aiGameApi';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';

// Web Speech API types
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// Approximate time per question (AI speaking + user answering)
const TIME_PER_QUESTION = 45; // seconds

type GamePhase = 'setup' | 'playing-question' | 'ready-to-record' | 'listening' | 'recording' | 'processing' | 'showing-result' | 'time-up';

// Local type for answer results (no backend needed in practice mode)
interface AnswerResult {
  isCorrect: boolean;
  studentSaid: string;
  correctAnswer: string;
}

// ========== VOICE VALIDATION ENGINE ==========

/**
 * Calculate Levenshtein Distance between two strings
 * Returns a similarity score from 0 (completely different) to 1 (identical)
 */
function calculateLevenshteinSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  const matrix: number[][] = [];
  
  // Initialize matrix
  for (let i = 0; i <= s2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= s1.length; j++) {
    matrix[0][j] = j;
  }
  
  // Fill matrix
  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  const distance = matrix[s2.length][s1.length];
  const maxLength = Math.max(s1.length, s2.length);
  const similarity = 1 - (distance / maxLength);
  
  return similarity;
}

/**
 * Phonetic Normalization Map
 * Converts commonly misheard words to their intended letters
 */
const PHONETIC_MAP: Record<string, string> = {
  // Letter A
  'hey': 'a',
  'hay': 'a',
  'eh': 'a',
  'aye': 'a',
  'ay': 'a',
  
  // Letter B
  'bee': 'b',
  'be': 'b',
  'bea': 'b',
  
  // Letter C
  'see': 'c',
  'sea': 'c',
  'si': 'c',
  'cee': 'c',
  
  // Letter D
  'dee': 'd',
  'di': 'd',
  
  // Common prefixes
  'option': '',
  'choice': '',
  'answer': '',
  'letter': '',
  'select': '',
  'pick': '',
  'choose': '',
  'the': '',
  'is': '',
  'it': '',
  'its': '',
};

/**
 * Apply phonetic normalization to transcript
 */
function applyPhoneticNormalization(text: string): string {
  let normalized = text.toLowerCase().trim();
  
  // Replace phonetic equivalents
  Object.entries(PHONETIC_MAP).forEach(([misheard, correct]) => {
    const regex = new RegExp(`\\b${misheard}\\b`, 'gi');
    normalized = normalized.replace(regex, correct);
  });
  
  // Clean up extra spaces
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  return normalized;
}

/**
 * Extract letter from transcript using multiple strategies
 */
function extractLetterFromTranscript(transcript: string): string | null {
  const normalized = transcript.toLowerCase().trim();
  
  // Strategy 1: Direct letter match with optional prefix
  const directMatch = normalized.match(/(?:option|choice|answer|letter|select)?\s*([a-d])\b/i);
  if (directMatch) {
    return directMatch[1].toUpperCase();
  }
  
  // Strategy 2: Letter at start of transcript
  const startMatch = normalized.match(/^([a-d])\b/i);
  if (startMatch) {
    return startMatch[1].toUpperCase();
  }
  
  // Strategy 3: Letter anywhere in transcript (isolated)
  const anyMatch = normalized.match(/\b([a-d])\b/i);
  if (anyMatch) {
    return anyMatch[1].toUpperCase();
  }
  
  return null;
}

/**
 * Multi-Layer Voice Validation Engine
 */
function validateVoiceAnswer(
  transcript: string,
  correctOption: string,
  correctAnswer: string,
  allOptions: string[]
): { isCorrect: boolean; detectedOption: string; confidence: 'high' | 'medium' | 'low'; method: string } {
  
  console.log('🔍 Voice Validation Engine Started');
  console.log('📝 Raw transcript:', transcript);
  console.log('✅ Correct option:', correctOption);
  console.log('✅ Correct answer:', correctAnswer);
  
  // Apply phonetic normalization
  const phoneticTranscript = applyPhoneticNormalization(transcript);
  console.log('🔊 Phonetic normalized:', phoneticTranscript);
  
  // LAYER 1: Regex-based letter extraction
  const extractedLetter = extractLetterFromTranscript(phoneticTranscript);
  if (extractedLetter) {
    console.log('✅ Layer 1 (Regex): Detected letter', extractedLetter);
    return {
      isCorrect: extractedLetter === correctOption,
      detectedOption: extractedLetter,
      confidence: 'high',
      method: 'regex'
    };
  }
  
  // LAYER 2: Fuzzy matching against correct answer text
  const correctAnswerSimilarity = calculateLevenshteinSimilarity(phoneticTranscript, correctAnswer);
  console.log('📊 Similarity with correct answer:', correctAnswerSimilarity);
  
  if (correctAnswerSimilarity >= 0.8) {
    console.log('✅ Layer 2 (Fuzzy): High similarity with correct answer');
    return {
      isCorrect: true,
      detectedOption: correctOption,
      confidence: 'high',
      method: 'fuzzy-exact'
    };
  }
  
  // LAYER 3: Fuzzy matching against all options
  let bestMatch = { index: -1, score: 0, letter: '' };
  
  allOptions.forEach((option, index) => {
    const similarity = calculateLevenshteinSimilarity(phoneticTranscript, option);
    console.log(`📊 Similarity with option ${String.fromCharCode(65 + index)} (${option}):`, similarity);
    
    if (similarity > bestMatch.score) {
      bestMatch = {
        index,
        score: similarity,
        letter: String.fromCharCode(65 + index)
      };
    }
  });
  
  if (bestMatch.score >= 0.7) {
    console.log(`✅ Layer 3 (Fuzzy-All): Best match is option ${bestMatch.letter} with score ${bestMatch.score}`);
    return {
      isCorrect: bestMatch.letter === correctOption,
      detectedOption: bestMatch.letter,
      confidence: bestMatch.score >= 0.8 ? 'high' : 'medium',
      method: 'fuzzy-options'
    };
  }
  
  // LAYER 4: Word-level matching
  const transcriptWords = phoneticTranscript.split(/\s+/).filter(w => w.length > 2);
  const correctWords = correctAnswer.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  
  let matchingWords = 0;
  transcriptWords.forEach(tWord => {
    correctWords.forEach(cWord => {
      if (calculateLevenshteinSimilarity(tWord, cWord) >= 0.8) {
        matchingWords++;
      }
    });
  });
  
  const wordMatchRatio = matchingWords / Math.max(correctWords.length, 1);
  console.log('📊 Word match ratio:', wordMatchRatio);
  
  if (wordMatchRatio >= 0.5) {
    console.log('✅ Layer 4 (Word-level): Sufficient word matches');
    return {
      isCorrect: true,
      detectedOption: correctOption,
      confidence: 'medium',
      method: 'word-match'
    };
  }
  
  // No match found
  console.log('❌ No match found');
  return {
    isCorrect: false,
    detectedOption: 'Unknown',
    confidence: 'low',
    method: 'none'
  };
}

export default function VoiceQuiz() {
  // State
  const [topic, setTopic] = useState('');
  const [maxScore, setMaxScore] = useState(5);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [gameSession, setGameSession] = useState<GameSession | null>(null);
  const [gamePhase, setGamePhase] = useState<GamePhase>('setup');
  const [globalTimeLeft, setGlobalTimeLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<AnswerResult | null>(null);
  const [gameComplete, setGameComplete] = useState(false);
  const [summary, setSummary] = useState<{ totalScore: number; maxScore: number; message: string } | null>(null);
  const [score, setScore] = useState(0);
  const [transcript, setTranscript] = useState(''); // Real-time transcript display
  const [usingSpeechRecognition, setUsingSpeechRecognition] = useState(false);
  const [listeningTimeLeft, setListeningTimeLeft] = useState(5); // 5-second countdown for listening
  const [cachedQuestions, setCachedQuestions] = useState<any[]>([]); // Cache all questions upfront

  // Refs
  const globalTimerRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<number | null>(null); // Not used in practice mode
  const listeningTimerRef = useRef<number | null>(null); // 5-second listening countdown
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scoreRef = useRef<number>(0);
  const processingTimeoutRef = useRef<number | null>(null);
  const gamePhaseRef = useRef<GamePhase>('setup');
  const isGameActiveRef = useRef<boolean>(false);
  const recognitionRef = useRef<any>(null); // Web Speech API
  const latestTranscriptRef = useRef<string>(''); // CRITICAL: Track latest transcript in real-time

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupAll();
    };
  }, []);

  // Sync refs
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    gamePhaseRef.current = gamePhase;
  }, [gamePhase]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setUsingSpeechRecognition(true);
    } else {
      setUsingSpeechRecognition(false);
    }
  }, []);

  const cleanupAll = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
      recognitionRef.current = null;
    }
    
    latestTranscriptRef.current = '';
    
    if (globalTimerRef.current) {
      clearInterval(globalTimerRef.current);
      globalTimerRef.current = null;
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (listeningTimerRef.current) {
      clearInterval(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
      processingTimeoutRef.current = null;
    }
    
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current.load();
      audioRef.current = null;
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    setTranscript('');
  };

  const handleStartGame = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic');
      return;
    }

    setLoading(true);
    setError(null);
    setLastResult(null);
    setGameComplete(false);
    setSummary(null);
    setScore(0);
    setCachedQuestions([]);

    try {
      const result = await generatePracticeQuestion(topic, difficulty);

      if (result.success && result.data) {
        const practiceSession: GameSession = {
          sessionId: `practice-${Date.now()}`,
          topic: topic,
          maxScore: maxScore,
          difficulty: difficulty,
          currentTurn: {
            turnId: `turn-1`,
            aiTranscribedText: result.data.question,
            options: result.data.options,
            audioUrl: result.data.audioUrl,
            turnNumber: 1,
            correctOption: result.data.correctOption,
            correctAnswer: result.data.correctAnswer
          }
        };
        
        setCachedQuestions([practiceSession.currentTurn]);
        isGameActiveRef.current = true;
        
        const totalTime = maxScore * TIME_PER_QUESTION;
        setGlobalTimeLeft(totalTime);
        
        globalTimerRef.current = window.setInterval(() => {
          setGlobalTimeLeft((prev) => {
            if (prev <= 1) {
              handleTimeUp();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        setGameSession(practiceSession);
        setGamePhase('playing-question');
        
        generateRemainingQuestions(topic, difficulty, maxScore - 1);
        
        setTimeout(() => playQuestion(practiceSession!), 300);
      } else {
        setError(result.error || 'Failed to generate question');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to start practice mode');
    }

    setLoading(false);
  };
  
  const generateRemainingQuestions = async (topic: string, difficulty: string, remaining: number) => {
    for (let i = 0; i < remaining; i++) {
      try {
        const result = await generatePracticeQuestion(topic, difficulty);
        
        if (result.success && result.data) {
          const turn = {
            turnId: `turn-${i + 2}`,
            aiTranscribedText: result.data.question,
            options: result.data.options,
            audioUrl: result.data.audioUrl,
            turnNumber: i + 2,
            correctOption: result.data.correctOption,
            correctAnswer: result.data.correctAnswer
          };
          
          setCachedQuestions(prev => [...prev, turn]);
        } else {
          break;
        }
      } catch (error) {
        console.error('Error pre-generating question:', error);
        break;
      }
    }
  };

  const handleTimeUp = () => {
    cleanupAll();
    isGameActiveRef.current = false;
    setGamePhase('time-up');
    setGameComplete(true);
    
    const finalScore = scoreRef.current;
    setSummary({
      totalScore: finalScore,
      maxScore: maxScore,
      message: `Time's up! You scored ${finalScore} out of ${maxScore}. ${getCompletionMessage(finalScore, maxScore)}`
    });
  };

  const playQuestion = (session: GameSession) => {
    // CRITICAL: Clear all previous state before playing new question
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
      recognitionRef.current = null;
    }
    
    if (listeningTimerRef.current) {
      clearInterval(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    
    // CRITICAL: Clear transcript state completely and immediately
    const clearTranscript = () => {
      setTranscript('');
      latestTranscriptRef.current = '';
      setError(null);
    };
    
    clearTranscript();
    
    // Clear again after a short delay to ensure React state updates
    setTimeout(clearTranscript, 50);
    
    const audioUrl = session.currentTurn.audioUrl;

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current.load();
      audioRef.current = null;
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setTimeout(() => {
        continuePlayingQuestion(audioUrl, session);
      }, 100);
      return;
    }
    
    continuePlayingQuestion(audioUrl, session);
  };
  
  const continuePlayingQuestion = (audioUrl: string, session: GameSession) => {
    if (audioUrl.startsWith('tts-fallback:')) {
      const text = audioUrl.replace('tts-fallback:', '');
      playTextToSpeech(text, session);
      return;
    }

    audioRef.current = new Audio(audioUrl);
    
    audioRef.current.play()
      .then(() => {
        // Audio started
      })
      .catch((err) => {
        console.warn('Audio playback blocked:', err);
        const spokenText = `${session.currentTurn.aiTranscribedText}. Your options are: A. ${session.currentTurn.options[0]}, B. ${session.currentTurn.options[1]}, C. ${session.currentTurn.options[2]}, D. ${session.currentTurn.options[3]}.`;
        playTextToSpeech(spokenText, session);
      });

    audioRef.current.onended = () => {
      if (gamePhaseRef.current === 'playing-question') {
        setGamePhase('ready-to-record');
      }
    };

    audioRef.current.onerror = (e) => {
      console.error('Audio error:', e);
      if (gamePhaseRef.current === 'playing-question') {
        const spokenText = `${session.currentTurn.aiTranscribedText}. Your options are: A. ${session.currentTurn.options[0]}, B. ${session.currentTurn.options[1]}, C. ${session.currentTurn.options[2]}, D. ${session.currentTurn.options[3]}.`;
        playTextToSpeech(spokenText, session);
      }
    };
  };

  const playTextToSpeech = (text: string, _session: GameSession) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      utterance.pitch = 1;
      
      utterance.onend = () => {
        if (gamePhaseRef.current === 'playing-question') {
          setGamePhase('ready-to-record');
        }
      };
      
      utterance.onerror = (e) => {
        console.warn('TTS error:', e);
        setGamePhase('ready-to-record');
      };
      
      window.speechSynthesis.speak(utterance);
    } else {
      setTimeout(() => {
        setGamePhase('ready-to-record');
      }, 2000);
    }
  };

  const handleTapToSpeak = async () => {
    if (gamePhase !== 'ready-to-record' && gamePhase !== 'playing-question') {
      return;
    }
    
    if (!gameSession) {
      return;
    }
    
    // CRITICAL: Stop any existing recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
      recognitionRef.current = null;
    }
    
    if (listeningTimerRef.current) {
      clearInterval(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current.load();
      audioRef.current = null;
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    // CRITICAL: Clear all transcript state before starting new recognition
    setTranscript('');
    latestTranscriptRef.current = '';
    setError(null);
    
    // Wait longer for state to clear completely
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (usingSpeechRecognition) {
      await startSpeechRecognition(gameSession);
    } else {
      setError('Speech recognition not supported in your browser. Please use Chrome or Edge.');
      setGamePhase('ready-to-record');
    }
  };

  const startSpeechRecognition = async (session: GameSession) => {
    // CRITICAL: Ensure no previous recognition is running
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
      recognitionRef.current = null;
    }
    
    // CRITICAL: Reset all transcript variables to empty - wait for state to clear
    latestTranscriptRef.current = '';
    setTranscript('');
    setError(null);
    
    // Wait for React state to update
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Set phase and timer
    setGamePhase('listening');
    setListeningTimeLeft(5);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.error('Web Speech API not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    
    // Improved settings for better accuracy
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US'; // Changed from en-IN to en-US for better recognition
    recognition.maxAlternatives = 5; // Increased from 3 to 5 for more options

    recognitionRef.current = recognition;

    // CRITICAL: Use local variables to avoid state pollution from previous questions
    let finalTranscript = '';
    let isProcessing = false; 


    recognition.onstart = () => {
      console.log('🎤 Speech recognition started');
    };

    recognition.onresult = (event: any) => {
      // CRITICAL: Only process results if we're still in listening phase
      if (gamePhaseRef.current !== 'listening') {
        console.log('🎤 Ignoring result - not in listening phase');
        return;
      }
      
      let interimTranscript = '';
      let bestConfidence = 0;
      let bestTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const result = event.results[i];
        
        if (result.isFinal) {
          // For final results, check all alternatives for best match
          for (let j = 0; j < result.length; j++) {
            const alternative = result[j];
            const confidence = alternative.confidence || 0;
            
            if (confidence > bestConfidence) {
              bestConfidence = confidence;
              bestTranscript = alternative.transcript;
            }
          }
          
          if (bestTranscript) {
            finalTranscript += bestTranscript + ' ';
          } else {
            finalTranscript += result[0].transcript + ' ';
          }
        } else {
          // For interim results, also check alternatives
          for (let j = 0; j < result.length; j++) {
            const alternative = result[j];
            interimTranscript += alternative.transcript + ' ';
          }
        }
      }

      const currentText = (finalTranscript || interimTranscript).trim();
      console.log('🎤 Recognized (Q' + session.currentTurn.turnNumber + '):', currentText, 'Confidence:', bestConfidence);
      
      // CRITICAL: Update both state and ref with current text
      setTranscript(currentText);
      latestTranscriptRef.current = currentText;
    };

    recognition.onerror = (event: any) => {
      console.error('🎤 Recognition error:', event.error);
      if (event.error === 'not-allowed') {
        setError('Microphone access blocked. Please allow microphone access.');
        isProcessing = true;
      } else if (event.error === 'no-speech') {
        console.log('🎤 No speech detected, continuing...');
      } else if (event.error === 'audio-capture') {
        setError('No microphone found. Please check your microphone.');
        isProcessing = true;
      } else if (event.error === 'network') {
        setError('Network error. Please check your connection.');
        isProcessing = true;
      }
    };

    recognition.onend = () => {
      console.log('🎤 Recognition ended');
      // CRITICAL: Only process if we're still in listening phase and have text
      if (!isProcessing && gamePhaseRef.current === 'listening') {
        const textToProcess = latestTranscriptRef.current.trim() || finalTranscript.trim();
        if (textToProcess) {
          stopAndProcess();
        }
      }
    };

    const stopAndProcess = () => {
      if (isProcessing) {
        return;
      }
      isProcessing = true;
      
      if (listeningTimerRef.current) {
        clearInterval(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }

      if (recognitionRef.current) {
        try { 
          recognitionRef.current.stop();
        } catch(e) {
          // Ignore
        }
        recognitionRef.current = null;
      }

      // CRITICAL: Use the local finalTranscript variable, not state
      const textToProcess = finalTranscript.trim() || latestTranscriptRef.current.trim();
      console.log('🎤 Processing transcript:', textToProcess);
      console.log('🎤 Current question:', session.currentTurn.aiTranscribedText);
      processTranscript(textToProcess, session);
    };


    listeningTimerRef.current = window.setInterval(() => {
      setListeningTimeLeft((prev) => {
        if (prev <= 1) {
          stopAndProcess();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    try {
      recognition.start();
      console.log('🎤 Starting recognition...');
    } catch (err) {
      console.error('Failed to start recognition:', err);
      setError('Could not start microphone. Please try again.');
      setGamePhase('ready-to-record');
    }
  };

  const processTranscript = async (transcriptText: string, sess: GameSession) => {
    console.log('🎯 Processing answer for question:', sess.currentTurn.turnNumber);
    console.log('🎯 Question text:', sess.currentTurn.aiTranscribedText);
    console.log('🎯 Student said:', transcriptText);
    console.log('🎯 Correct answer:', sess.currentTurn.correctOption, sess.currentTurn.correctAnswer);
    
    // CRITICAL: Stop recognition immediately
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
      recognitionRef.current = null;
    }
    
    if (listeningTimerRef.current) {
      clearInterval(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }

    // CRITICAL: Clear transcript state to prevent reuse
    latestTranscriptRef.current = '';
    
    if (!transcriptText || transcriptText.trim() === '') {
      gamePhaseRef.current = 'showing-result';
      setGamePhase('showing-result');
      
      const noAnswerResult = {
        isCorrect: false,
        studentSaid: 'No answer detected',
        correctAnswer: `${sess.currentTurn.correctOption || 'Unknown'}: ${sess.currentTurn.correctAnswer || 'Unknown'}`
      };
      
      setLastResult(noAnswerResult);
      setTranscript('');
      
      setTimeout(() => {
        speakResult({ isCorrect: false, studentSaid: 'No answer', correctAnswer: sess.currentTurn.correctAnswer || 'Unknown' });
      }, 100);
      
      scheduleNextQuestion(sess, false);
      return;
    }

    // Use the new Voice Validation Engine
    const result = validateVoiceAnswer(
      transcriptText,
      sess.currentTurn.correctOption || '',
      sess.currentTurn.correctAnswer || '',
      sess.currentTurn.options
    );
    
    console.log('✅ Validation result:', result);
    
    if (result.isCorrect) {
      setScore(prev => prev + 1);
    }

    gamePhaseRef.current = 'showing-result';
    setGamePhase('showing-result');
    setTranscript(''); // Clear display transcript
    
    const answerResult = {
      isCorrect: result.isCorrect,
      studentSaid: `${result.detectedOption} (${transcriptText})`,
      correctAnswer: `${sess.currentTurn.correctOption || 'Unknown'}: ${sess.currentTurn.correctAnswer || 'Unknown'}`
    };
    
    setLastResult(answerResult);

    setTimeout(() => {
      speakResult({
          isCorrect: result.isCorrect,
          studentSaid: result.detectedOption,
          correctAnswer: sess.currentTurn.correctAnswer || 'Unknown'
      });
    }, 100);

    scheduleNextQuestion(sess, result.isCorrect);
  };

/**
   * Schedule moving to next question after showing result
   * NEW: Uses cached questions for instant transitions (no backend calls during quiz)
   * DELAY: 5 seconds to allow user to read the correct answer
   */
  const scheduleNextQuestion = (session: GameSession, _wasCorrect: boolean) => {
    const currentQuestionNumber = session.currentTurn.turnNumber;
    
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
      processingTimeoutRef.current = null;
    }
    
    processingTimeoutRef.current = window.setTimeout(() => {
      
      if (!isGameActiveRef.current) {
        return;
      }
      
      const shouldForceCompletion = currentQuestionNumber >= maxScore;
      
      if (shouldForceCompletion) {
        isGameActiveRef.current = false;
        cleanupAll();
        
        const finalScore = scoreRef.current;
        setGameComplete(true);
        setSummary({
          totalScore: finalScore,
          maxScore: maxScore,
          message: getCompletionMessage(finalScore, maxScore)
        });
        setGameSession(null);
        setGamePhase('setup');
        return;
      }
      
      const nextIndex = currentQuestionNumber;
      
      if (nextIndex < cachedQuestions.length) {
        const nextTurn = cachedQuestions[nextIndex];
        
        const newSession: GameSession = {
          sessionId: session.sessionId,
          topic: session.topic,
          maxScore: session.maxScore,
          difficulty: session.difficulty,
          currentTurn: nextTurn,
        };
        
        console.log('� Updating game session with cached question');
        console.log('Next turn number:', newSession.currentTurn.turnNumber);
        
        // CRITICAL: Clear all previous state before moving to next question
        const clearAllState = () => {
          setLastResult(null);
          setTranscript('');
          latestTranscriptRef.current = '';
        };
        
        clearAllState();
        
        // Clear again after delay to ensure React updates
        setTimeout(clearAllState, 50);
        
        gamePhaseRef.current = 'playing-question';
        setGamePhase('playing-question');
        setGameSession(newSession);
        
        console.log('🎵 Playing next question immediately...');
        setTimeout(() => {
          playQuestion(newSession);
        }, 100);
      } else {
        const pollInterval = setInterval(() => {
          setCachedQuestions(currentCache => {
            if (nextIndex < currentCache.length) {
              clearInterval(pollInterval);
              
              const nextTurn = currentCache[nextIndex];
              
              const newSession: GameSession = {
                sessionId: session.sessionId,
                topic: session.topic,
                maxScore: session.maxScore,
                difficulty: session.difficulty,
                currentTurn: nextTurn,
              };
              
              setGameSession(newSession);
              setLastResult(null);
              setGamePhase('playing-question');
              
              setTimeout(() => {
                playQuestion(newSession);
              }, 100);
            }
            return currentCache;
          });
        }, 100);
        
        setTimeout(() => {
          clearInterval(pollInterval);
          setError('Failed to load next question. Ending game.');
          setTimeout(() => {
            isGameActiveRef.current = false;
            cleanupAll();
            setGameComplete(true);
            setSummary({
              totalScore: scoreRef.current,
              maxScore: maxScore,
              message: `Game ended. You scored ${scoreRef.current} out of ${currentQuestionNumber}.`
            });
            setGameSession(null);
            setGamePhase('setup');
          }, 2000);
        }, 10000);
      }
      
    }, 5000);
  };

  const speakResult = (result: AnswerResult) => {
    if (gamePhaseRef.current !== 'showing-result') {
      return;
    }
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      let text = '';
      if (result.isCorrect) {
        text = `Correct!`;
      } else {
        text = `Wrong. The correct answer is ${result.correctAnswer}.`;
      }
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1.3;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onerror = (e) => {
        console.error('TTS error:', e);
      };
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const resetGame = () => {
    cleanupAll();
    isGameActiveRef.current = false;
    setTopic('');
    setGameSession(null);
    setLastResult(null);
    setGameComplete(false);
    setSummary(null);
    setScore(0);
    setError(null);
    setGamePhase('setup');
    setTranscript('');
  };

  // Helper function to generate appropriate completion message based on score
  const getCompletionMessage = (score: number, maxScore: number): string => {
    const percentage = (score / maxScore) * 100;
    
    if (percentage === 100) {
      return "Perfect score! You're a true master! 🎯";
    } else if (percentage >= 80) {
      return "Excellent work! You really know your stuff! 🌟";
    } else if (percentage >= 60) {
      return "Great job! You're doing well! 👏";
    } else if (percentage >= 40) {
      return "Good effort! Keep practicing to improve! 💪";
    } else if (percentage >= 20) {
      return "Nice try! Review the material and try again! 📚";
    } else if (percentage > 0) {
      return "Don't give up! Practice makes perfect! 🎓";
    } else {
      return "Keep learning! Every expert was once a beginner! 🌱";
    }
  };

  // ========== UI RENDERING ==========

  // --- 1. GAME COMPLETE / SUMMARY VIEW ---
  if (gameComplete && summary) {
    const isTimeUp = gamePhase === 'time-up';
    const percentage = Math.round((summary.totalScore / summary.maxScore) * 100);
    
    // High-end Emerald & Cyan performance mapping
    const getPerformanceLevel = () => {
      if (percentage === 100) return { color: 'from-emerald-400 to-cyan-500', emoji: '🏆', title: 'Flawless!' };
      if (percentage >= 80) return { color: 'from-emerald-500 to-teal-500', emoji: '⭐', title: 'Excellent!' };
      if (percentage >= 60) return { color: 'from-cyan-500 to-blue-500', emoji: '👍', title: 'Well Done!' };
      if (percentage >= 40) return { color: 'from-blue-400 to-indigo-500', emoji: '💪', title: 'Good Effort!' };
      return { color: 'from-slate-400 to-slate-600', emoji: '🌱', title: 'Keep Practicing!' };
    };
    
    const performance = getPerformanceLevel();

    return (
      <div className="fixed inset-0 z-50 min-h-screen w-full flex items-center justify-center p-4 bg-[#F8FAFC] dark:bg-slate-950 overflow-hidden font-sans">
        {/* Dynamic Background Mesh */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/10 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-cyan-500/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full relative z-10"
        >
          <Card className="backdrop-blur-3xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] rounded-[2.5rem] overflow-hidden">
            <CardContent className="p-0">
              <div className={`p-8 space-y-8 ${isTimeUp ? 'bg-rose-500/5' : 'bg-emerald-500/5'}`}>
                
                {/* Header Section: Icon & Main Message */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <motion.div
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", bounce: 0.5, delay: 0.1 }}
                      className={`w-24 h-24 rounded-[2rem] flex items-center justify-center shadow-2xl bg-gradient-to-br ${isTimeUp ? 'from-rose-400 to-rose-600' : performance.color}`}
                    >
                      {isTimeUp ? <Clock className="w-12 h-12 text-white" /> : <Trophy className="w-12 h-12 text-white" />}
                    </motion.div>
                    
                    <div className="space-y-1">
                      <motion.h2 
                        initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
                        className="text-4xl font-black tracking-tight text-slate-900 dark:text-white"
                      >
                        {isTimeUp ? "Time Expired" : performance.title}
                      </motion.h2>
                      <motion.p 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                        className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-xs flex items-center justify-center md:justify-start gap-2"
                      >
                        <span>{performance.emoji}</span> Session Concluded
                      </motion.p>
                    </div>
                  </div>

                  {/* Score Circle/Badge */}
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}
                    className="flex flex-col items-center justify-center bg-white dark:bg-slate-800 p-6 rounded-[2rem] shadow-xl border border-slate-100 dark:border-slate-700 min-w-[140px]"
                  >
                    <span className={`text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r ${performance.color}`}>
                      {percentage}%
                    </span>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Accuracy</p>
                  </motion.div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-100/50 dark:bg-slate-800/50 p-5 rounded-[1.5rem] border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Final Score</span>
                    <p className="text-2xl font-black text-slate-900 dark:text-white">{summary.totalScore} <span className="text-slate-400 text-sm">/ {summary.maxScore}</span></p>
                  </div>
                  <div className="bg-slate-100/50 dark:bg-slate-800/50 p-5 rounded-[1.5rem] border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Difficulty</span>
                    <p className="text-xl font-black text-cyan-600 dark:text-cyan-400 capitalize italic">{difficulty}</p>
                  </div>
                </div>

                {/* AI Feedback Message */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                  className="p-6 bg-white dark:bg-slate-800/80 rounded-[2rem] border-2 border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden"
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-b ${performance.color}`} />
                  <p className="text-lg font-bold text-slate-700 dark:text-slate-200 leading-relaxed italic px-2">
                    "{summary.message}"
                  </p>
                </motion.div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <Button
                    onClick={() => { resetGame(); setGamePhase('setup'); }}
                    variant="outline"
                    className="flex-1 h-14 rounded-2xl border-slate-200 dark:border-slate-700 font-black uppercase tracking-widest text-xs hover:bg-slate-100 transition-all"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Menu
                  </Button>
                  <Button
                    onClick={resetGame}
                    className="flex-1 h-14 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-600 hover:shadow-cyan-500/25 text-white font-black uppercase tracking-widest text-xs shadow-xl transition-all"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" /> Start New Quiz
                  </Button>
                </div>

              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (!gameSession || gamePhase === 'setup') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#F8FAFC] dark:bg-[#020617] overflow-hidden font-sans">
        {/* Dynamic Ambient Background - Mix of Green and Blue */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/10 dark:bg-emerald-500/20 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-cyan-500/10 dark:bg-cyan-500/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="max-w-lg w-full relative z-10"
        >
          {/* Compact Branding HUD */}
          <div className="flex flex-col items-center mb-5">
            <motion.div 
              whileHover={{ scale: 1.05, rotate: 5 }}
              className="relative w-14 h-14 mb-2"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500 to-cyan-600 rounded-2xl blur-md opacity-40 animate-pulse" />
              <div className="relative h-full w-full bg-gradient-to-tr from-emerald-400 to-cyan-500 rounded-2xl flex items-center justify-center shadow-xl border border-white/40">
                <Brain className="w-7 h-7 text-white shadow-sm" />
              </div>
            </motion.div>
            <h1 className="text-2xl font-black tracking-tighter text-slate-900 dark:text-white uppercase">
              Voice<span className="text-emerald-500 dark:text-cyan-400">Quiz</span>
            </h1>
          </div>

          {/* Compact Setup Card */}
          <Card className="backdrop-blur-3xl bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.15)] rounded-2xl overflow-hidden">
            <CardContent className="p-6 space-y-5">
              
              {/* Topic Selection */}
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 italic">Topic</label>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Space Exploration"
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 focus:border-emerald-500 dark:focus:border-cyan-500 rounded-xl transition-all outline-none text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400"
                    onKeyDown={(e) => e.key === 'Enter' && handleStartGame()}
                  />
                  <Sparkles className={`absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 ${topic ? 'text-emerald-500' : 'text-slate-300'}`} />
                </div>
              </div>

              {/* Horizontal Settings Row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 px-1">Questions</label>
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1 border border-slate-200 dark:border-slate-700">
                    {[5, 10, 15].map((num) => (
                      <button
                        key={num}
                        onClick={() => setMaxScore(num)}
                        className={`flex-1 py-2 rounded-lg text-sm font-black transition-all ${
                          maxScore === num 
                          ? 'bg-emerald-500 text-white shadow-md' 
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 px-1">Difficulty</label>
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1 border border-slate-200 dark:border-slate-700">
                    {['easy', 'medium', 'hard'].map((level) => (
                      <button
                        key={level}
                        onClick={() => setDifficulty(level as any)}
                        className={`flex-1 py-2 rounded-lg text-xs font-black transition-all uppercase ${
                          difficulty === level 
                          ? 'bg-cyan-500 text-white shadow-md' 
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {level.charAt(0).toUpperCase() + level.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* START BUTTON - ORANGE FIX */}
              <button
                onClick={handleStartGame}
                disabled={!topic.trim() || loading}
                className="group w-full h-14 relative bg-gradient-to-r from-orange-400 to-amber-500 rounded-xl active:scale-[0.97] transition-all disabled:opacity-50 overflow-hidden shadow-[0_10px_20px_-5px_rgba(245,158,11,0.5)] border-b-4 border-orange-600"
              >
                <AnimatePresence mode="wait">
                  {loading ? (
                    <motion.div 
                      key="loading"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="flex items-center justify-center space-x-2 text-black"
                    >
                      <Loader className="w-5 h-5 animate-spin" />
                      <span className="font-black uppercase text-sm tracking-widest">Loading...</span>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="idle"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="flex items-center justify-center space-x-2 text-black"
                    >
                      <span className="text-base font-black uppercase tracking-[0.2em]">Start Quiz</span>
                      <ChevronRight className="w-5 h-5 stroke-[3px]" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>

              {/* Micro Tech Footer */}
              <div className="flex items-center justify-center gap-4 pt-2 opacity-70">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[9px] font-black uppercase text-slate-500 dark:text-slate-400">Answer In Voice</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                  <span className="text-[9px] font-black uppercase text-slate-500 dark:text-slate-400">Answer With Confidence</span>
                </div>
              </div>

            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 min-h-screen w-full py-4 px-4 overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950 font-sans transition-colors duration-500">
      {/* Animated Green-Blue Mesh Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/10 blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/10 dark:bg-cyan-500/10 blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <div className="max-w-7xl mx-auto relative z-10 h-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start h-full">
          
          {/* LEFT COLUMN: KNOWLEDGE (Question & Options) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Question Card */}
            <motion.div
              key={`q-${gameSession.currentTurn.turnNumber}`}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: "spring", damping: 20 }}
            >
              <Card className="backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-xl rounded-2xl overflow-hidden">
                <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-cyan-500 to-blue-500" />
                
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-emerald-100 dark:bg-emerald-500/20 rounded-xl shrink-0 shadow-sm">
                      <Brain className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                        Inquiry {gameSession.currentTurn.turnNumber}
                      </span>
                      <p className="text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">
                        {gameSession.currentTurn.aiTranscribedText}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Options Grid */}
            <motion.div 
              className="grid grid-cols-1 gap-3"
              variants={{ show: { transition: { staggerChildren: 0.1 } } }}
              initial="hidden" 
              animate="show"
            >
              {gameSession.currentTurn.options.map((option, index) => (
                <motion.div
                  key={index}
                  variants={{ hidden: { opacity: 0, x: -20 }, show: { opacity: 1, x: 0 } }}
                  whileHover={{ scale: 1.02, x: 8 }}
                  className="group"
                >
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900/40 border-2 border-slate-100 dark:border-slate-800 hover:border-cyan-500 dark:hover:border-cyan-400 shadow-sm hover:shadow-cyan-500/10 transition-all duration-300 flex items-center gap-3 cursor-pointer">
                    <span className="w-10 h-10 rounded-lg bg-slate-50 dark:bg-slate-800 group-hover:bg-emerald-500 group-hover:text-white text-slate-900 dark:text-slate-100 flex items-center justify-center font-black text-lg border border-slate-200 dark:border-slate-700 transition-all shadow-sm">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-base font-bold text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                      {option}
                    </span>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* RIGHT COLUMN: INTERACTION (HUD, Mic, Results) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
            
            {/* Status HUD Card */}
            <Card className="backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-xl rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Timer</span>
                  <motion.div 
                    animate={globalTimeLeft <= 10 ? { scale: [1, 1.1, 1], color: ['#10b981', '#ef4444', '#10b981'] } : {}}
                    className={`flex items-center gap-2 text-3xl font-black tabular-nums ${globalTimeLeft <= 10 ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}
                  >
                    <Clock className="w-6 h-6" />
                    <span>{Math.floor(globalTimeLeft / 60)}:{String(globalTimeLeft % 60).padStart(2, '0')}</span>
                  </motion.div>
                </div>
                <div className="text-right space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Points</span>
                  <p className="text-3xl font-black text-emerald-500 drop-shadow-sm">{score}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  <span>Quiz Progress</span>
                  <span>{gameSession.currentTurn.turnNumber} of {gameSession.maxScore}</span>
                </div>
                <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full p-0.5 border border-slate-200 dark:border-slate-700 shadow-inner">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(gameSession.currentTurn.turnNumber / gameSession.maxScore) * 100}%` }}
                    className="h-full bg-gradient-to-r from-emerald-400 via-cyan-500 to-blue-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                  />
                </div>
              </div>
            </Card>

            {/* Voice Interface Card */}
            <Card className="backdrop-blur-2xl bg-slate-900 dark:bg-slate-900 border-slate-800 shadow-2xl rounded-2xl p-8 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-cyan-500/10 pointer-events-none" />
              
              <AnimatePresence mode="wait">
                {(gamePhase === 'playing-question' || gamePhase === 'ready-to-record') ? (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0, scale: 0.9 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center justify-center space-y-5 relative z-10"
                  >
                    <div className="text-center space-y-1">
                      <h3 className={`text-xl font-black uppercase tracking-tighter ${gamePhase === 'playing-question' ? 'text-emerald-400 animate-pulse' : 'text-cyan-400'}`}>
                        {gamePhase === 'playing-question' ? 'AI Analyzing...' : 'Ready To Speak'}
                      </h3>
                      <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.3em]">Neural Interface Active</p>
                    </div>

                    <motion.button
                      onClick={handleTapToSpeak}
                      whileHover={{ scale: 1.1 }} 
                      whileTap={{ scale: 0.9 }}
                      className="w-24 h-24 rounded-full bg-gradient-to-tr from-emerald-400 to-cyan-500 flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.5)] text-white border-4 border-white/10"
                      animate={gamePhase === 'ready-to-record' ? { boxShadow: ["0 0 0 0px rgba(52,211,153,0.4)", "0 0 0 20px rgba(52,211,153,0)"] } : {}}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    >
                      <Mic className="w-11 h-11 drop-shadow-lg" />
                    </motion.button>
                  </motion.div>
                ) : (gamePhase === 'listening' || gamePhase === 'recording') ? (
                  <motion.div
                    key="listening"
                    initial={{ opacity: 0, y: 20 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center space-y-5 relative z-10"
                  >
                    <div className="relative">
                      <motion.div 
                        animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0.2, 0.6] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 bg-emerald-500 rounded-full blur-2xl" 
                      />
                      <div className="relative w-32 h-32 rounded-full bg-slate-900 border-4 border-emerald-500 flex items-center justify-center shadow-2xl">
                        <span className="text-6xl font-black text-emerald-400 tabular-nums leading-none tracking-tighter">{listeningTimeLeft}</span>
                      </div>
                    </div>

                    <div className="text-center space-y-2 w-full">
                      <h3 className="text-lg font-black text-white uppercase tracking-[0.2em] animate-pulse">Capturing Audio</h3>
                      
                      {/* Real-time Transcript Display */}
                      <div className="mt-3 p-4 bg-slate-800/50 rounded-xl border-2 border-emerald-500/30 min-h-[80px] max-w-[280px] mx-auto">
                        <p className="text-[10px] font-black uppercase text-emerald-400 mb-2 tracking-widest">Live Transcript:</p>
                        {transcript ? (
                          <motion.p 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-emerald-300 font-mono text-sm leading-relaxed break-words"
                          >
                            "{transcript}"
                          </motion.p>
                        ) : (
                          <p className="text-slate-500 italic text-sm">Listening...</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : gamePhase === 'processing' ? (
                  <motion.div 
                    key="processing" 
                    className="flex flex-col items-center py-10 space-y-4"
                  >
                    <Loader className="w-12 h-12 text-cyan-400 animate-spin" />
                    <p className="text-cyan-400 font-black uppercase tracking-[0.3em] text-[10px]">Verifying Data...</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </Card>

            {/* Correct/Incorrect Result Feedback */}
            <AnimatePresence>
              {gamePhase === 'showing-result' && lastResult && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className={`p-4 rounded-2xl border-2 shadow-xl overflow-hidden relative ${
                    lastResult.isCorrect 
                      ? 'bg-emerald-50/90 border-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-500/50' 
                      : 'bg-rose-50/90 border-rose-400 dark:bg-rose-950/40 dark:border-rose-500/50'
                  }`}
                >
                  <div className="flex items-start gap-3 relative z-10">
                    <div className={`p-3 rounded-xl shadow-lg ${lastResult.isCorrect ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                      {lastResult.isCorrect ? <CheckCircle className="text-white w-6 h-6" /> : <XCircle className="text-white w-6 h-6" />}
                    </div>
                    <div className="space-y-1">
                      <h4 className={`text-xl font-black tracking-tight ${lastResult.isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                        {lastResult.isCorrect ? 'VALIDATED!' : 'REJECTED'}
                      </h4>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Input: <span className="italic font-black">"{lastResult.studentSaid}"</span>
                      </p>
                      {!lastResult.isCorrect && (
                        <div className="mt-2 py-1.5 px-3 bg-rose-500/10 rounded-lg inline-block border border-rose-500/20">
                          <p className="text-xs font-black text-rose-600 dark:text-rose-300 uppercase">Answer: {lastResult.correctAnswer}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Message */}
            {error && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                className="bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 p-3 rounded-2xl flex items-center gap-2 border border-rose-200 shadow-sm"
              >
                <XCircle className="w-5 h-5 shrink-0" />
                <p className="text-xs font-black uppercase tracking-tighter">{error}</p>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
