import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    getAllMyOdysseyProgress, 
    summonBoss, 
    getChapterQuest,
    type OdysseyJourney, 
    type BossData,
    type ChapterQuest
} from '@/api/odysseyApi';
import { getMyStudentProfile } from '@/api/studentProfileApi';
import { SubjectSelector } from '@/components/SubjectSelector';
import { OdysseyMap } from '@/components/OdysseyMap';
import { QuestOverlay } from '@/components/QuestOverlay';
import { BossEncounter } from '@/components/BossEncounter';
import { useHybridSpeech } from '@/hooks/useHybridSpeech';
import { useOdysseyMusic } from '@/hooks/useOdysseyMusic';
import { Volume2, VolumeX } from 'lucide-react';

// Map background music path from public folder
const MAP_MUSIC_PATH = '/audio/floating-islands.mp3';

export const OdysseyPage: React.FC = () => {
    // --- State Management ---
    const [journey, setJourney] = useState<OdysseyJourney | null>(null);
    const [existingJourneys, setExistingJourneys] = useState<OdysseyJourney[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [studentProfileId, setStudentProfileId] = useState<string | null>(null);
    const [activeBoss, setActiveBoss] = useState<BossData | null>(null);
    const [activeQuest, setActiveQuest] = useState<ChapterQuest | null>(null);
    const [isLoadingQuest, setIsLoadingQuest] = useState(false);
    const [completionResult, setCompletionResult] = useState<any>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    
    const { speak, isSpeaking } = useHybridSpeech();
    
    // Background music for map screen
    const { isMuted, toggleMute } = useOdysseyMusic(MAP_MUSIC_PATH, !!journey && !activeQuest && !activeBoss);

    // --- Initialization ---
    useEffect(() => {
        const loadInitialData = async () => {
            setIsLoading(true);
            const profileResult = await getMyStudentProfile();
            if (profileResult.success && profileResult.data) {
                const profileId = profileResult.data.profile.id;
                setStudentProfileId(profileId);
                
                const result = await getAllMyOdysseyProgress(profileId);
                if (result.success && result.data) {
                    setExistingJourneys(result.data);
                }
            }
            setIsLoading(false);
        };
        loadInitialData();
    }, []);

    // --- Logic Handlers ---
    const handleResumeJourney = (selectedJourney: OdysseyJourney) => {
        setJourney(selectedJourney);
    };

    const handleJourneyCreated = (newJourney: OdysseyJourney) => {
        setJourney(newJourney);
        // Add to existing journeys list if not already there
        setExistingJourneys(prev => {
            const exists = prev.some(j => j.id === newJourney.id);
            return exists ? prev : [newJourney, ...prev];
        });
    };

    const handleNodeInteraction = async () => {
        if (!journey) return;

        // Prevent interaction if journey is completed
        if (journey.status === 'COMPLETED') {
            console.log('Journey already completed, no interaction allowed');
            return;
        }

        if (journey.status === 'BOSS_READY') {
            // Boss battle - show boss intro first
            const bossResult = await summonBoss(journey.id);
            if (bossResult.success && bossResult.data) {
                setActiveBoss(bossResult.data);
                speak(bossResult.data.introLine);
            }
        } else {
            // Normal chapter exploration - load quest
            setIsLoadingQuest(true);
            const questResult = await getChapterQuest(journey.id);
            if (questResult.success && questResult.data) {
                setActiveQuest(questResult.data);
            } else {
                console.error('Failed to load quest:', questResult.error);
                // TODO: Show error toast
            }
            setIsLoadingQuest(false);
        }
    };

    const handleAcceptBossChallenge = async () => {
        if (!journey) return;
        
        // Load boss battle quest
        setIsLoadingQuest(true);
        const { getBossQuest } = await import('@/api/odysseyApi');
        const questResult = await getBossQuest(journey.id);
        
        if (questResult.success && questResult.data) {
            setActiveQuest(questResult.data);
        } else {
            console.error('Failed to load boss quest:', questResult.error);
            // TODO: Show error toast
        }
        setIsLoadingQuest(false);
    };

    const handleQuestComplete = async (score: number) => {
        if (!journey) return;
        
        console.log('Quest completed with score:', score);
        
        // Close the quest first
        setActiveQuest(null);
        
        // Check if this is a boss battle or regular chapter
        const isBossBattle = journey.status === 'BOSS_READY';
        
        // Call appropriate API to complete
        try {
            if (isBossBattle) {
                // Complete boss battle
                const { completeBossBattle } = await import('@/api/odysseyApi');
                const result = await completeBossBattle(journey.id, score);
                
                if (result.success && result.data) {
                    console.log('Boss battle completed:', result.data);
                    
                    // Show completion result modal
                    setCompletionResult(result.data);
                    
                    // Force refresh journey data from server
                    if (studentProfileId) {
                        const { getAllMyOdysseyProgress } = await import('@/api/odysseyApi');
                        const progressResult = await getAllMyOdysseyProgress(studentProfileId);
                        
                        if (progressResult.success && progressResult.data) {
                            setExistingJourneys(progressResult.data);
                            
                            // Find and update current journey
                            const updatedJourney = progressResult.data.find(j => j.id === journey.id);
                            if (updatedJourney) {
                                setJourney(updatedJourney);
                            }
                        }
                    }
                }
            } else {
                // Complete regular chapter
                const { completeChapter } = await import('@/api/odysseyApi');
                const result = await completeChapter(journey.id, score);
                
                if (result.success && result.data) {
                    console.log('Chapter completed:', result.data);
                    
                    // Show completion result modal
                    setCompletionResult(result.data);
                    
                    // Force refresh journey data from server
                    if (studentProfileId) {
                        const { getAllMyOdysseyProgress } = await import('@/api/odysseyApi');
                        const progressResult = await getAllMyOdysseyProgress(studentProfileId);
                        
                        if (progressResult.success && progressResult.data) {
                            console.log('All progress fetched:', progressResult.data);
                            setExistingJourneys(progressResult.data);
                            
                            // Find and update current journey
                            const updatedJourney = progressResult.data.find(j => j.id === journey.id);
                            if (updatedJourney) {
                                console.log('Setting updated journey:', updatedJourney);
                                console.log('New chapter order:', updatedJourney.currentQuestPath?.order);
                                setJourney(updatedJourney);
                            }
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Failed to complete quest:', error);
        }
    };

    if (isLoading) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-white dark:bg-black">
                <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full"
                />
            </div>
        );
    }

    return (
        <div 
            className={`${isFullscreen ? 'fixed inset-0 z-[100]' : 'min-h-screen'} text-zinc-900 dark:text-white selection:bg-cyan-500/30 overflow-x-hidden relative`}
            style={{
                backgroundImage: 'url(https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?q=80&w=2013&auto=format&fit=crop)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed'
            }}
        >
            {/* Overlay for readability - lighter in light mode, darker in dark mode */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-zinc-100/80 to-white/70 dark:from-black/80 dark:via-zinc-950/90 dark:to-black/80 pointer-events-none" />
            
            <div className={`${isFullscreen ? 'h-full flex flex-col' : 'max-w-7xl mx-auto px-6 py-10'} relative z-10`}>
                
                {/* --- Header Section --- */}
                {!isFullscreen && (
                    <header className="flex justify-between items-start mb-12">
                        <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                            <h1 className="text-6xl font-black italic tracking-tighter text-zinc-900 dark:text-white uppercase">ODYSSEY</h1>
                            <p className="text-cyan-600 dark:text-cyan-400 font-mono text-xs tracking-[0.3em] mt-1">
                                {journey ? `CURRENT QUEST: ${journey.subjectName.toUpperCase()}` : 'CHOOSE YOUR DOMAIN'}
                            </p>
                        </motion.div>

                        {journey && (
                            <motion.button
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                onClick={() => { setJourney(null); setActiveBoss(null); }}
                                className="px-4 py-2 border border-zinc-300 dark:border-white/10 rounded-lg text-xs font-bold hover:bg-zinc-200 dark:hover:bg-white/5 transition-colors uppercase tracking-widest text-zinc-900 dark:text-white"
                            >
                                Back to Map
                            </motion.button>
                        )}
                    </header>
                )}

                <main className={isFullscreen ? 'flex-1 flex items-center justify-center p-6' : ''}>
                    <AnimatePresence mode="wait">
                        {!journey ? (
                            <motion.div key="selection-view" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-12">
                                {studentProfileId && (
                                    <SubjectSelector 
                                        studentProfileId={studentProfileId} 
                                        onJourneyStarted={handleJourneyCreated} 
                                    />
                                )}

                                {existingJourneys.length > 0 && (
                                    <section>
                                        <h3 className="text-zinc-600 dark:text-zinc-500 text-xs font-bold uppercase tracking-[0.2em] mb-6">Active Journeys</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            {existingJourneys.map((j) => (
                                                <ResumeCard key={j.id} journey={j} onClick={() => handleResumeJourney(j)} />
                                            ))}
                                        </div>
                                    </section>
                                )}
                            </motion.div>
                        ) : (
                            <motion.div 
                                key="map-view" 
                                initial={{ opacity: 0, scale: 0.95 }} 
                                animate={{ opacity: 1, scale: 1 }} 
                                exit={{ opacity: 0, scale: 1.05 }} 
                                className={`relative ${isFullscreen ? 'w-full h-full' : ''}`}
                            >
                                {/* Fullscreen Controls */}
                                {journey && (
                                    <div className="absolute top-4 right-4 z-50 flex gap-2">
                                        {/* Music Mute Toggle */}
                                        <motion.button
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.9 }}
                                            onClick={toggleMute}
                                            className="p-3 bg-purple-600 hover:bg-purple-500 rounded-full shadow-lg transition-colors"
                                            title={isMuted ? "Unmute Music" : "Mute Music"}
                                        >
                                            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                                        </motion.button>
                                        
                                        {isFullscreen && (
                                            <motion.button
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={() => setIsFullscreen(false)}
                                                className="p-3 bg-red-600 hover:bg-red-500 rounded-full shadow-lg transition-colors"
                                                title="Exit Fullscreen"
                                            >
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </motion.button>
                                        )}
                                        {!isFullscreen && (
                                            <motion.button
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={() => setIsFullscreen(true)}
                                                className="p-3 bg-cyan-600 hover:bg-cyan-500 rounded-full shadow-lg transition-colors"
                                                title="Enter Fullscreen"
                                            >
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                                                </svg>
                                            </motion.button>
                                        )}
                                    </div>
                                )}
                                
                                {journey.currentQuestPath ? (
                                    <>
                                        <OdysseyMap 
                                            key={`map-${journey.id}-${journey.currentQuestPath.order}`}
                                            journey={journey} 
                                            onNodeClick={handleNodeInteraction}
                                            isFullscreen={isFullscreen}
                                        />
                                        
                                        {/* Loading Quest Indicator */}
                                        {isLoadingQuest && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-[2.5rem]">
                                                <motion.div
                                                    animate={{ rotate: 360 }}
                                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                    className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full"
                                                />
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="flex items-center justify-center h-[500px] bg-white/80 dark:bg-zinc-900/50 rounded-[2.5rem] border border-zinc-300 dark:border-white/10 backdrop-blur-sm">
                                        <div className="text-center">
                                            <motion.div
                                                animate={{ rotate: 360 }}
                                                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                                className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4"
                                            />
                                            <p className="text-zinc-900 dark:text-white text-sm">Initializing your journey...</p>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </main>
            </div>

            {/* --- Boss Battle Overlay --- */}
            <AnimatePresence>
                {activeBoss && journey && (
                    <BossEncounter 
                        boss={activeBoss}
                        biomeType={journey.currentQuestPath.biomeType}
                        isSpeaking={isSpeaking} 
                        onClose={() => setActiveBoss(null)}
                        onAcceptChallenge={handleAcceptBossChallenge}
                    />
                )}
            </AnimatePresence>

            {/* --- Chapter Quest Overlay --- */}
            <AnimatePresence>
                {activeQuest && journey && (
                    <QuestOverlay
                        quest={activeQuest}
                        chapterName={journey.status === 'BOSS_READY' ? 'BOSS BATTLE' : journey.currentQuestPath.chapterName}
                        biomeType={journey.currentQuestPath.biomeType}
                        chapterOrder={journey.status === 'BOSS_READY' ? 6 : journey.currentQuestPath.order}
                        onComplete={handleQuestComplete}
                        onClose={() => setActiveQuest(null)}
                        speak={speak}
                        isSpeaking={isSpeaking}
                    />
                )}
            </AnimatePresence>

            {/* --- Completion Result Modal --- */}
            <AnimatePresence>
                {completionResult && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[400] flex items-center justify-center bg-black/95 backdrop-blur-2xl p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.8, y: 50 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.8, y: 50 }}
                            className="relative max-w-2xl w-full bg-gradient-to-br from-white to-zinc-100 dark:from-zinc-900 dark:to-zinc-800 border-2 border-cyan-500/30 rounded-3xl p-8 shadow-2xl"
                        >
                            {/* XP Burst Animation */}
                            <motion.div
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ type: "spring", duration: 0.8 }}
                                className="text-9xl text-center mb-6"
                            >
                                {completionResult.passed ? '🎉' : '💪'}
                            </motion.div>

                            {/* Title */}
                            <h2 className="text-5xl font-black text-center mb-6 bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-400 dark:to-blue-400 bg-clip-text text-transparent">
                                {completionResult.passed ? 'CHAPTER COMPLETE!' : 'KEEP TRYING!'}
                            </h2>

                            {/* XP Display */}
                            <div className="bg-zinc-200 dark:bg-black/40 rounded-2xl p-6 mb-6">
                                <div className="flex justify-between items-center mb-4">
                                    <span className="text-zinc-700 dark:text-zinc-400 text-lg">XP Gained:</span>
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 0.5, type: "spring" }}
                                        className="text-4xl font-black text-yellow-600 dark:text-yellow-400"
                                    >
                                        +{completionResult.xpGained} XP
                                    </motion.span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-zinc-700 dark:text-zinc-400 text-lg">Total XP:</span>
                                    <span className="text-2xl font-bold text-zinc-900 dark:text-white">
                                        {completionResult.totalXP} XP
                                    </span>
                                </div>
                            </div>

                            {/* Message */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.8 }}
                                className={`text-center p-6 rounded-xl mb-6 ${
                                    completionResult.passed
                                        ? 'bg-green-100 dark:bg-green-900/30 border border-green-600 dark:border-green-500/30'
                                        : 'bg-orange-100 dark:bg-orange-900/30 border border-orange-600 dark:border-orange-500/30'
                                }`}
                            >
                                <p className="text-xl font-bold text-zinc-900 dark:text-white">
                                    {completionResult.message}
                                </p>
                                {completionResult.nextChapter && (
                                    <p className="text-cyan-700 dark:text-cyan-400 mt-2">
                                        Next: {completionResult.nextChapter.chapterName}
                                    </p>
                                )}
                                {completionResult.status === 'BOSS_READY' && (
                                    <p className="text-red-600 dark:text-red-400 mt-2 text-2xl font-black">
                                        ⚔️ BOSS BATTLE UNLOCKED! ⚔️
                                    </p>
                                )}
                                {completionResult.percentage !== undefined && (
                                    <div className="mt-4">
                                        <div className="text-sm text-zinc-700 dark:text-zinc-400 mb-2">
                                            Score: {completionResult.percentage.toFixed(0)}%
                                        </div>
                                        <div className="w-full bg-zinc-300 dark:bg-zinc-800 rounded-full h-3 overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${completionResult.percentage}%` }}
                                                transition={{ duration: 1, delay: 0.5 }}
                                                className={`h-full ${
                                                    completionResult.percentage === 100
                                                        ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                                                        : completionResult.percentage >= 70
                                                        ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                                                        : 'bg-gradient-to-r from-orange-500 to-red-500'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                )}
                            </motion.div>

                            {/* Action Button */}
                            <motion.button
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 1 }}
                                onClick={() => setCompletionResult(null)}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg"
                            >
                                {completionResult.passed ? 'Continue Journey →' : 'Try Again'}
                            </motion.button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const ResumeCard = ({ journey, onClick }: { journey: OdysseyJourney, onClick: () => void }) => {
    return (
        <motion.div
            whileHover={{ y: -8, borderColor: 'rgba(34, 211, 238, 0.4)', backgroundColor: 'rgba(255,255,255,0.03)' }}
            onClick={onClick}
            className="p-8 bg-white/80 dark:bg-zinc-900/40 border border-zinc-300 dark:border-white/5 rounded-[2rem] cursor-pointer transition-all group backdrop-blur-sm"
        >
            <div className="flex justify-between items-start mb-6">
                <div className={`w-3 h-3 rounded-full ${journey.status === 'BOSS_READY' ? 'bg-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]' : 'bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.5)]'}`} />
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-600 uppercase tracking-widest group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                    {journey.currentQuestPath.biomeType}
                </span>
            </div>
            <h4 className="text-2xl font-black mb-2 italic uppercase tracking-tighter text-zinc-900 dark:text-white">{journey.subjectName}</h4>
            <p className="text-[10px] text-zinc-600 dark:text-zinc-500 uppercase tracking-widest leading-relaxed">
                Chapter {journey.currentQuestPath.order}: <span className="text-zinc-800 dark:text-zinc-300">{journey.currentQuestPath.chapterName}</span>
            </p>
        </motion.div>
    );
};