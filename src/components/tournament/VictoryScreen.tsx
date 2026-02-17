import React, { useEffect, useState } from 'react';
import { motion} from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getLeaderboard, type LeaderboardEntry } from '@/api/tournamentApi';

interface VictoryScreenProps {
  score: number;
  tournamentId: string;
}

export const VictoryScreen: React.FC<VictoryScreenProps> = ({ score, tournamentId }) => {
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const result = await getLeaderboard(tournamentId);
        if (result.success && result.data) {
          setLeaderboard(result.data.slice(0, 3)); // Top 3 champions
          // Locate player rank based on the provided score
          const myPosition = result.data.findIndex(entry => entry.score === score);
          setMyRank(myPosition >= 0 ? myPosition + 1 : result.data.length + 1);
        }
      } catch (error) {
        console.error('Failed to fetch leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [tournamentId, score]);

  const getMedalEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '🏅';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/95 backdrop-blur-xl p-6 overflow-hidden"
    >
      {/* Cinematic Particle Burst */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(60)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full shadow-[0_0_10px_white]"
            style={{
              left: '50%',
              top: '50%',
              backgroundColor: ['#fbbf24', '#fcd34d', '#ffffff', '#fb7185', '#22d3ee'][i % 5],
            }}
            animate={{
              x: [0, (Math.random() - 0.5) * 1500],
              y: [0, (Math.random() - 0.5) * 1500],
              scale: [0, 1.5, 0],
              opacity: [1, 1, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 0.5,
              ease: "easeOut"
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ scale: 0.8, y: 100, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 20, stiffness: 100 }}
        className="relative max-w-2xl w-full z-10"
      >
        {/* Victory Glow Backdrop */}
        <div className="absolute -inset-10 bg-yellow-500/20 blur-[100px] rounded-full animate-pulse" />

        <div className="relative bg-zinc-950 border-t border-white/10 rounded-[2.5rem] p-10 shadow-2xl overflow-hidden border border-yellow-500/30">
          
          {/* Trophy Animation */}
          <motion.div
            initial={{ y: -50, scale: 0 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ type: 'spring', delay: 0.4, bounce: 0.6 }}
            className="text-center mb-6 relative"
          >
            <span className="text-9xl filter drop-shadow-[0_0_20px_rgba(251,191,36,0.6)]">🏆</span>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-yellow-500/20 blur-3xl rounded-full" />
          </motion.div>

          <div className="text-center mb-8">
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-6xl font-black text-white italic uppercase tracking-tighter mb-2"
            >
              Legendary <span className="text-yellow-400">Victory</span>
            </motion.h1>
            <p className="text-zinc-500 font-bold uppercase tracking-[0.4em] text-[10px]">
              Treasure Secured // Extraction Successful
            </p>
          </div>

          {/* Performance Stats Card */}
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="bg-white/5 backdrop-blur-md rounded-3xl p-8 mb-8 border border-white/10 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 blur-3xl" />
            <div className="flex items-center justify-between relative z-10">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-yellow-500 uppercase tracking-widest mb-2">Alpha Rank</span>
                <p className="text-5xl font-black text-white italic tracking-tighter">#{myRank}</p>
              </div>
              <div className="h-12 w-px bg-white/10" />
              <div className="flex flex-col text-right">
                <span className="text-[10px] font-black text-yellow-500 uppercase tracking-widest mb-2">Final Credits</span>
                <p className="text-6xl font-black text-white tabular-nums tracking-tighter drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                  {score.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Podium Champions */}
          {!loading && leaderboard.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="mb-10"
            >
              <h3 className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.4em] mb-6 text-center">
                Top Squad Recognition
              </h3>
              <div className="space-y-3">
                {leaderboard.map((entry, index) => (
                  <motion.div
                    key={`${entry.studentName}-${entry.score}`}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 1.2 + index * 0.1 }}
                    className={`group relative flex items-center justify-between p-4 rounded-2xl border transition-all ${
                      index === 0
                        ? 'bg-yellow-500/10 border-yellow-500/40 shadow-[0_0_20px_rgba(234,179,8,0.1)]'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-3xl filter drop-shadow-sm">{getMedalEmoji(entry.rank)}</span>
                      <div>
                        <p className={`font-black uppercase tracking-tight ${index === 0 ? 'text-yellow-400' : 'text-white'}`}>
                          {entry.studentName}
                        </p>
                        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Sector Rank #{entry.rank}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-2xl font-black italic tabular-nums ${index === 0 ? 'text-yellow-400' : 'text-zinc-300'}`}>
                        {entry.score.toLocaleString()}
                      </p>
                      <p className="text-[8px] text-zinc-600 font-black uppercase">Points</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Navigation */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5 }}
            whileHover={{ scale: 1.02, backgroundColor: '#fcd34d' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/dashboard/tournament')}
            className="w-full py-5 bg-yellow-500 text-black rounded-2xl font-black text-sm uppercase tracking-[0.3em] shadow-[0_20px_40px_rgba(234,179,8,0.2)] transition-all"
          >
            Return to Mission Control
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
};