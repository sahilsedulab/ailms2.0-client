import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ChapterQuest } from '@/api/odysseyApi';
import { getBiomeUITheme } from '@/config/odysseyThemes';
import { useOdysseyMusic } from '@/hooks/useOdysseyMusic';
import { Volume2, VolumeX } from 'lucide-react';
import { StudentAvatar } from './StudentAvatar';
import { SandstormBlur, AncientCurse, useAncientCurse, ChaosStorm, MirageEffectWrapper, GravityShift, VoidDarkness } from './quiz-twists';
import type { TwistType } from './quiz-twists';

interface QuestOverlayProps {
    quest: ChapterQuest;
    chapterName: string;
    biomeType: string;
    onComplete: (score: number) => void;
    onClose: () => void;
    speak: (text: string) => void;
    isSpeaking: boolean;
    chapterOrder?: number; // Add chapter order to determine twist
}

type QuestPhase = 'story' | 'lesson' | 'quiz' | 'results';

export const QuestOverlay: React.FC<QuestOverlayProps> = ({
    quest,
    chapterName,
    biomeType,
    onComplete,
    onClose,
    speak,
    isSpeaking,
    chapterOrder = 1
}) => {
    const [phase, setPhase] = useState<QuestPhase>('story');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [keyboardSelectedIndex, setKeyboardSelectedIndex] = useState(0); // For keyboard navigation
    const [answers, setAnswers] = useState<number[]>([]);
    const [showExplanation, setShowExplanation] = useState(false);
    const [currentNarrationText, setCurrentNarrationText] = useState('');
    const [isCursed, setIsCursed] = useState(false);

    // Determine twist based on chapter order
    const twist: TwistType = useMemo(() => {
        // Check if this is a boss battle (chapter name contains "boss" or is chapter 6+)
        const isBossBattle = chapterName.toLowerCase().includes('boss') || chapterOrder >= 6;
        
        console.log('🎮 Twist Debug:', { chapterOrder, chapterName, isBossBattle });
        
        if (isBossBattle) return 'chaos';
        if (chapterOrder === 1) return 'sandstorm';
        if (chapterOrder === 2) return 'curse';
        if (chapterOrder === 3) return 'mirage';
        if (chapterOrder === 4) return 'weight';
        if (chapterOrder === 5) return 'eclipse';
        
        console.log('⚠️ No twist matched! Defaulting to none');
        return 'none';
    }, [chapterOrder, chapterName]);

    // Hook for Ancient Curse twist
    const answerPositions = useAncientCurse(
        isCursed && twist === 'curse', 
        quest.questions[currentQuestionIndex]?.options.length || 4
    );

    // Get biome-based UI theme
    const uiTheme = useMemo(() => getBiomeUITheme(biomeType), [biomeType]);

    // Background music hook
    const { isMuted, toggleMute } = useOdysseyMusic(uiTheme.backgroundMusic, true);

    const currentQuestion = quest.questions[currentQuestionIndex];
    const isLastQuestion = currentQuestionIndex === quest.questions.length - 1;

    // Handler functions (defined before useEffect that uses them)
    const handleAnswerSelect = useCallback((answerIndex: number) => {
        if (showExplanation) return;
        setSelectedAnswer(answerIndex);
        setKeyboardSelectedIndex(answerIndex); // Sync keyboard index with mouse selection
    }, [showExplanation]);

    const handleSubmitAnswer = useCallback(() => {
        if (selectedAnswer === null) return;
        
        // Don't add to answers array yet - will be added in handleNextQuestion
        setShowExplanation(true);
    }, [selectedAnswer]);

    const handleNextQuestion = useCallback(() => {
        // Add the current answer to the array
        const updatedAnswers = [...answers, selectedAnswer!];
        setAnswers(updatedAnswers);
        
        if (isLastQuestion) {
            // Calculate final score
            const correctCount = updatedAnswers.reduce((acc, answer, idx) => {
                return acc + (answer === quest.questions[idx].correctAnswer ? 1 : 0);
            }, 0);
            
            setPhase('results');
            onComplete(correctCount);
        } else {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
            setSelectedAnswer(null);
            setShowExplanation(false);
        }
    }, [answers, selectedAnswer, isLastQuestion, quest.questions, currentQuestionIndex, onComplete]);

    // Speak story intro on mount
    useEffect(() => {
        if (quest.storyIntro && phase === 'story') {
            setCurrentNarrationText(quest.storyIntro);
            speak(quest.storyIntro);
        }
    }, [phase]);

    // Keyboard navigation for quiz phase
    useEffect(() => {
        if (phase !== 'quiz') return;

        const handleKeyDown = (e: KeyboardEvent) => {
            const optionsCount = currentQuestion?.options.length || 0;
            
            if (e.key === 'ArrowDown' && !showExplanation) {
                e.preventDefault();
                setKeyboardSelectedIndex((prev) => (prev + 1) % optionsCount);
            } else if (e.key === 'ArrowUp' && !showExplanation) {
                e.preventDefault();
                setKeyboardSelectedIndex((prev) => (prev - 1 + optionsCount) % optionsCount);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                console.log('Enter pressed:', { showExplanation, selectedAnswer, keyboardSelectedIndex });
                if (showExplanation) {
                    // Move to next question
                    handleNextQuestion();
                } else if (selectedAnswer === null) {
                    // Select the keyboard-highlighted answer
                    console.log('Selecting answer:', keyboardSelectedIndex);
                    setSelectedAnswer(keyboardSelectedIndex);
                } else {
                    // Submit the selected answer (use selectedAnswer directly from state)
                    console.log('Submitting answer:', selectedAnswer);
                    setShowExplanation(true);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [phase, showExplanation, keyboardSelectedIndex, selectedAnswer, currentQuestion, handleNextQuestion]);

    // Reset keyboard selection when question changes
    useEffect(() => {
        setKeyboardSelectedIndex(0);
    }, [currentQuestionIndex]);

    // Debug logging
    useEffect(() => {
        console.log('🎯 Rendering twist:', twist, 'isActive:', !showExplanation, 'phase:', phase);
    }, [twist, showExplanation, phase]);

    const handlePhaseTransition = (nextPhase: QuestPhase) => {
        setPhase(nextPhase);
        if (nextPhase === 'lesson') {
            setCurrentNarrationText(quest.lesson);
            speak(quest.lesson);
        }
    };

    // Render quiz content (used by twist wrappers)
    const renderQuizContent = () => {
        const displayOptions = twist === 'curse' && isCursed 
            ? answerPositions.map(i => currentQuestion.options[i])
            : currentQuestion.options;
        
        const getOriginalIndex = (displayIndex: number) => {
            return twist === 'curse' && isCursed 
                ? answerPositions[displayIndex]
                : displayIndex;
        };

        return (
            <>
                <div className="flex justify-between items-center mb-4">
                    { twist !== 'mirage' && 
                        <span className="text-zinc-400 dark:text-zinc-500 text-sm font-mono">
                            Question {currentQuestionIndex + 1} of {quest.questions.length}
                        </span>
                    }

                    <span className="text-orange-400 dark:text-orange-500 text-sm font-mono">
                        Question {currentQuestionIndex + 1} of {quest.questions.length}
                    </span>
                    <div className="flex gap-2">
                        {quest.questions.map((_, idx) => (
                            <div
                                key={idx}
                                className={`w-2 h-2 rounded-full ${
                                    idx < currentQuestionIndex
                                        ? 'bg-cyan-500'
                                        : idx === currentQuestionIndex
                                        ? 'bg-cyan-400 dark:bg-white'
                                        : 'bg-zinc-300 dark:bg-zinc-700'
                                }`}
                            />
                        ))}
                    </div>
                </div>

                <div className="bg-white/90 dark:bg-zinc-800/50 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-700">
                    <h3
                        className={`text-2xl font-bold mb-6 ${
                            twist === 'mirage'
                            ? 'text-orange-400 dark:text-orange-300'
                            : 'text-zinc-900 dark:text-white'
                        }`}
                        >
                        {currentQuestion.question}
                    </h3>

                    <div className="space-y-3">
                        {displayOptions.map((option, displayIdx) => {
                            const originalIdx = getOriginalIndex(displayIdx);
                            const isKeyboardSelected = keyboardSelectedIndex === originalIdx && !showExplanation;
                            return (
                                <motion.button
                                    key={twist === 'curse' ? originalIdx : displayIdx}
                                    layout={twist === 'curse'}
                                    onClick={() => handleAnswerSelect(originalIdx)}
                                    disabled={showExplanation}
                                    className={`w-full p-4 rounded-xl text-left transition-all duration-200 ${
                                        selectedAnswer === originalIdx
                                            ? showExplanation
                                            ? originalIdx === currentQuestion.correctAnswer
                                                ? 'bg-green-600 border-green-400 text-white'
                                                : 'bg-red-600 border-red-400 text-white'
                                            : twist === 'mirage'
                                            ? 'bg-orange-500 border-orange-400 text-white shadow-lg shadow-orange-400/30'
                                            : 'bg-cyan-600 border-cyan-400 text-white'
                                            : showExplanation && originalIdx === currentQuestion.correctAnswer
                                            ? 'bg-green-600/50 border-green-400 text-white'
                                            : isKeyboardSelected
                                            ? twist === 'mirage'
                                            ? 'bg-orange-100 border-orange-400 text-orange-900 ring-2 ring-orange-400/60 dark:bg-orange-900/30 dark:text-orange-200'
                                            : 'bg-cyan-100 border-cyan-500 text-zinc-900 ring-2 ring-cyan-500 dark:bg-cyan-900/30 dark:text-white'
                                            : twist === 'mirage'
                                            ? 'bg-orange-50 hover:bg-orange-100 border-orange-300 text-orange-900 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 dark:text-orange-200'
                                            : 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-900 dark:bg-zinc-700 dark:hover:bg-zinc-600 dark:border-zinc-600 dark:text-white'
                                        } border-2`}
                                 >
                                    <span
                                        className={`font-medium ${
                                            twist === 'mirage' ? 'text-orange-100 dark:text-orange-100' : ''
                                        }`}
                                        >
                                        {option}
                                    </span>
                                </motion.button>
                            );
                        })}
                    </div>

                    {showExplanation && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 p-4 bg-cyan-50 dark:bg-zinc-900 rounded-xl border border-cyan-200 dark:border-cyan-500/30"
                        >
                            <p className="text-sm text-zinc-700 dark:text-zinc-300">
                                <span className="font-bold text-cyan-600 dark:text-cyan-400">Explanation: </span>
                                {currentQuestion.explanation}
                            </p>
                        </motion.div>
                    )}
                </div>

                {!showExplanation ? (
                    <button
                        onClick={handleSubmitAnswer}
                        disabled={selectedAnswer === null}
                        className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest transition-all ${
                            selectedAnswer === null
                                ? 'bg-zinc-300 text-zinc-500 cursor-not-allowed dark:bg-zinc-700 dark:text-zinc-500'
                                : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg'
                        }`}
                    >
                        Submit Answer
                    </button>
                ) : (
                    <button
                        onClick={handleNextQuestion}
                        className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg"
                    >
                        {isLastQuestion ? 'View Results' : 'Next Question'}
                    </button>
                )}
            </>
        );
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center bg-black/95 backdrop-blur-2xl p-6"
        >
            {/* Narration Avatar Overlay */}
            {isSpeaking && currentNarrationText && (
                <StudentAvatar
                    position={{ x: 0, y: 0 }}
                    narrationMode={true}
                    narrationText={currentNarrationText}
                    isSpeaking={isSpeaking}
                    type="player"
                />
            )}

            {/* Mute Button */}
            <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={toggleMute}
                className="absolute top-6 right-6 z-10 p-3 bg-black/50 hover:bg-black/70 rounded-full border border-white/20 transition-colors"
                aria-label={isMuted ? 'Unmute music' : 'Mute music'}
            >
                {isMuted ? (
                    <VolumeX className="w-6 h-6 text-white" />
                ) : (
                    <Volume2 className="w-6 h-6 text-white" />
                )}
            </motion.button>

            {/* Biome-specific background glow */}
            <motion.div 
                animate={isSpeaking ? { 
                    opacity: [0.05, 0.2, 0.05],
                    scale: [1, 1.1, 1],
                } : { opacity: 0.05 }}
                transition={{ duration: 2, repeat: Infinity }}
                className={`absolute inset-0 ${uiTheme.overlayGlow} blur-[120px]`}
            />

            <div className="relative max-w-4xl w-full h-[90vh] bg-white/95 dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/10 rounded-3xl shadow-2xl flex flex-col">
                {/* Header - Fixed at top */}
                <div className="flex-shrink-0 p-8 pb-4">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h2 className={`text-4xl font-black tracking-tighter text-zinc-900 dark:text-white uppercase ${uiTheme.fontEffect}`}>
                                {chapterName}
                            </h2>
                            <p className={`font-mono text-xs tracking-[0.3em] mt-1 text-zinc-600 dark:${uiTheme.dialogueBoxStyle.textColor}`}>
                                {biomeType} • {phase.toUpperCase()}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="px-4 py-2 border border-zinc-300 dark:border-white/10 rounded-lg text-xs font-bold hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors uppercase tracking-widest text-zinc-700 dark:text-white"
                        >
                            Exit Quest
                        </button>
                    </div>

                    {/* Twist Effect Indicator - Only show during quiz phase */}
                    {phase === 'quiz' && twist !== 'none' && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className={`px-4 py-2 rounded-lg backdrop-blur-sm border inline-flex items-center gap-2 ${
                                twist === 'chaos' ? 'bg-red-900/80 border-red-500' :
                                twist === 'sandstorm' ? 'bg-yellow-900/80 border-yellow-500' :
                                twist === 'curse' ? 'bg-red-900/80 border-red-500' :
                                twist === 'mirage' ? 'bg-orange-900/80 border-orange-500' :
                                twist === 'weight' ? 'bg-purple-900/80 border-purple-500' :
                                twist === 'eclipse' ? 'bg-indigo-950/90 border-indigo-500' :
                                'bg-zinc-900/80 border-zinc-600'
                            }`}>
                                <span className="text-lg">
                                    {twist === 'chaos' ? '⚔️' :
                                     twist === 'sandstorm' ? '🌪️' :
                                     twist === 'curse' ? '⏰' :
                                     twist === 'mirage' ? '🌡️' :
                                     twist === 'weight' ? '🌀' :
                                     twist === 'eclipse' ? '🌑' : ''}
                                </span>
                                <span className={`text-xs font-bold uppercase tracking-wider ${
                                    twist === 'chaos' ? 'text-red-200' :
                                    twist === 'sandstorm' ? 'text-yellow-200' :
                                    twist === 'curse' ? 'text-red-200' :
                                    twist === 'mirage' ? 'text-orange-200' :
                                    twist === 'weight' ? 'text-purple-200' :
                                    twist === 'eclipse' ? 'text-indigo-200' :
                                    'text-zinc-200'
                                }`}>
                                    {twist === 'chaos' ? 'Boss Battle - Chaos Storm Active' :
                                     twist === 'sandstorm' ? 'Sandstorm - Wipe to Reveal' :
                                     twist === 'curse' ? 'Ancient Curse - Time Pressure' :
                                     twist === 'mirage' ? 'Mirage Effect - Heat Distortion' :
                                     twist === 'weight' ? 'Gravity Shift - Screen Tilting' :
                                     twist === 'eclipse' ? 'Void Darkness - Limited Visibility' : ''}
                                </span>
                            </div>
                        </motion.div>
                    )}
                </div>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto px-8 pb-8 scrollbar-thin scrollbar-thumb-zinc-400 dark:scrollbar-thumb-zinc-600 scrollbar-track-transparent">
                    <AnimatePresence mode="wait">
                    {phase === 'story' && (
                        <motion.div
                            key="story"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            <div className="bg-white/90 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-6 min-h-[200px]">
                                <p className={`text-lg leading-relaxed ${uiTheme.fontEffect} text-zinc-800 dark:text-zinc-200`}>
                                    {quest.storyIntro}
                                </p>
                            </div>
                            <button
                                onClick={() => handlePhaseTransition('lesson')}
                                disabled={isSpeaking}
                                className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-500 text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg"
                            >
                                Begin Lesson
                            </button>
                        </motion.div>
                    )}

                    {phase === 'lesson' && (
                        <motion.div
                            key="lesson"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            <div className="bg-white/90 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-2xl p-6 min-h-[200px]">
                                <p className={`text-lg leading-relaxed whitespace-pre-line ${uiTheme.fontEffect} text-zinc-800 dark:text-zinc-200`}>
                                    {quest.lesson}
                                </p>
                            </div>
                            <button
                                onClick={() => setPhase('quiz')}
                                disabled={isSpeaking}
                                className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-500 text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg"
                            >
                                Start Quiz
                            </button>
                        </motion.div>
                    )}

                    {phase === 'quiz' && currentQuestion && (
                        <motion.div
                            key={`quiz-${currentQuestionIndex}`}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            {/* Twist wrapper */}
                            {twist === 'chaos' ? (
                                <ChaosStorm isActive={!showExplanation}>
                                    {renderQuizContent()}
                                </ChaosStorm>
                            ) : twist === 'sandstorm' ? (
                                <SandstormBlur clearThreshold={0.5}>
                                    {renderQuizContent()}
                                </SandstormBlur>
                            ) : twist === 'curse' ? (
                                <AncientCurse
                                    timeLimit={30}
                                    onTimerExpire={() => setIsCursed(true)}
                                    isActive={!showExplanation}
                                >
                                    {renderQuizContent()}
                                </AncientCurse>
                            ) : twist === 'mirage' ? (
                                <MirageEffectWrapper isActive={!showExplanation}>
                                    {renderQuizContent()}
                                </MirageEffectWrapper>
                            ) : twist === 'weight' ? (
                                <GravityShift isActive={!showExplanation}>
                                    {renderQuizContent()}
                                </GravityShift>
                            ) : twist === 'eclipse' ? (
                                <VoidDarkness isActive={!showExplanation}>
                                    {renderQuizContent()}
                                </VoidDarkness>
                            ) : (
                                renderQuizContent()
                            )}
                        </motion.div>
                    )}

                    {phase === 'results' && (
                        <motion.div
                            key="results"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.1 }}
                            className="space-y-6"
                        >
                            {/* Results Card */}
                            <div className="bg-gradient-to-br from-cyan-900/50 to-blue-900/50 rounded-2xl p-8 border-2 border-cyan-500/30">
                                {/* Trophy Icon */}
                                <motion.div
                                    initial={{ scale: 0, rotate: -180 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    transition={{ type: "spring", duration: 0.8 }}
                                    className="text-8xl mb-4 text-center"
                                >
                                    {answers.filter((a, i) => a === quest.questions[i].correctAnswer).length === quest.questions.length
                                        ? '🏆'
                                        : answers.filter((a, i) => a === quest.questions[i].correctAnswer).length >= quest.questions.length * 0.7
                                        ? '⭐'
                                        : '📚'}
                                </motion.div>

                                <h3 className="text-5xl font-black text-cyan-400 mb-4 text-center">
                                    Quest Complete!
                                </h3>
                                
                                {/* Score Display */}
                                <div className="bg-black/30 rounded-xl p-6 mb-6">
                                    <div className="flex justify-between items-center mb-4">
                                        <span className="text-zinc-400 text-lg">Your Score:</span>
                                        <span className="text-4xl font-black text-white">
                                            {answers.filter((a, i) => a === quest.questions[i].correctAnswer).length} / {quest.questions.length}
                                        </span>
                                    </div>
                                    
                                    {/* Progress Bar */}
                                    <div className="w-full bg-zinc-800 rounded-full h-4 overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ 
                                                width: `${(answers.filter((a, i) => a === quest.questions[i].correctAnswer).length / quest.questions.length) * 100}%` 
                                            }}
                                            transition={{ duration: 1, delay: 0.5 }}
                                            className={`h-full ${
                                                answers.filter((a, i) => a === quest.questions[i].correctAnswer).length === quest.questions.length
                                                    ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                                                    : answers.filter((a, i) => a === quest.questions[i].correctAnswer).length >= quest.questions.length * 0.7
                                                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                                                    : 'bg-gradient-to-r from-orange-500 to-red-500'
                                            }`}
                                        />
                                    </div>
                                </div>

                                {/* Status Message */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.8 }}
                                    className="text-xl text-center font-bold mb-6"
                                >
                                    {answers.filter((a, i) => a === quest.questions[i].correctAnswer).length === quest.questions.length
                                        ? '🎉 Perfect! You mastered this chapter!'
                                        : answers.filter((a, i) => a === quest.questions[i].correctAnswer).length >= quest.questions.length * 0.7
                                        ? '✨ Great job! You passed this chapter!'
                                        : '💪 Keep practicing! You need 70% to unlock the next chapter.'}
                                </motion.p>

                                {/* Question Breakdown */}
                                <div className="grid grid-cols-4 gap-2 mb-6">
                                    {quest.questions.map((q, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: 0.3 + idx * 0.1 }}
                                            className={`aspect-square rounded-lg flex items-center justify-center text-2xl ${
                                                answers[idx] === q.correctAnswer
                                                    ? 'bg-green-600'
                                                    : 'bg-red-600'
                                            }`}
                                        >
                                            {answers[idx] === q.correctAnswer ? '✓' : '✗'}
                                        </motion.div>
                                    ))}
                                </div>
                            </div>

                            {/* Action Button */}
                            <motion.button
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 1 }}
                                onClick={onClose}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg shadow-cyan-500/20"
                            >
                                {answers.filter((a, i) => a === quest.questions[i].correctAnswer).length >= quest.questions.length * 0.7
                                    ? 'Continue Journey →'
                                    : 'Return to Map'}
                            </motion.button>
                        </motion.div>
                    )}
                </AnimatePresence>
                </div>
            </div>
        </motion.div>
    );
};