import React, { useEffect, useState } from 'react';
import { motion} from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getLeaderboard, type LeaderboardEntry } from '@/api/tournamentApi';

interface TournamentEndModalProps {
  myScore: number;
  tournamentId: string;
}

export const TournamentEndModal: React.FC<TournamentEndModalProps> = ({ 
  myScore,
  tournamentId
}) => {
  const navigate = useNavigate();
  const [topThree, setTopThree] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const result = await getLeaderboard(tournamentId);
        if (result.success && result.data) {
          setTopThree(result.data.slice(0, 3));
          const myPosition = result.data.findIndex(entry => entry.score === myScore);
          setMyRank(myPosition >= 0 ? myPosition + 1 : result.data.length + 1);
        }
      } catch (error) {
        console.error('Failed to fetch leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [tournamentId, myScore]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/95 backdrop-blur-md p-6"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        className="relative max-w-2xl w-full bg-zinc-950 border-t border-white/10 rounded-[2rem] p-8 shadow-[0_0_50px_rgba(0,0,0,1)] overflow-hidden"
      >
        {/* Animated Background Scanner Line */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-scan" />

        {/* Header - Mission Status */}
        <div className="text-center mb-10">
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="text-6xl mb-4 filter drop-shadow-[0_0_15px_rgba(34,211,238,0.4)]"
          >
            🏁
          </motion.div>
          <h2 className="text-5xl font-black text-white italic uppercase tracking-tighter mb-2">
            Mission <span className="text-cyan-400">Complete</span>
          </h2>
          <p className="text-zinc-500 font-bold uppercase tracking-[0.3em] text-xs">
            Final Extraction Successful
          </p>
        </div>

        {/* Your Performance - Glassmorphism Card */}
        <div className="relative mb-8 p-6 bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-10 text-4xl font-black italic">RANK {myRank}</div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-cyan-400 text-[10px] font-black uppercase tracking-widest mb-1">Your Standing</p>
              <div className="flex items-center gap-2">
                <span className="text-4xl">🏅</span>
                <p className="text-3xl font-black text-white italic">#{myRank}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-cyan-400 text-[10px] font-black uppercase tracking-widest mb-1">Total Score</p>
              <p className="text-5xl font-black text-white tabular-nums tracking-tighter drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                {myScore}
              </p>
            </div>
          </div>
        </div>

        {/* Podium Champions */}
        {!loading && topThree.length > 0 && (
          <div className="mb-10">
            <h3 className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.4em] mb-6 text-center">
              Top Initiates
            </h3>
            <div className="flex justify-center items-end gap-2 px-4 h-48">
              {/* Podium display: 2nd, 1st, 3rd */}
              {[topThree[1], topThree[0], topThree[2]].map((entry, idx) => {
                if (!entry) return null;
                const isWinner = entry.rank === 1;
                const height = isWinner ? 'h-full' : idx === 0 ? 'h-3/4' : 'h-2/3';
                const color = isWinner ? 'bg-yellow-500' : idx === 0 ? 'bg-zinc-400' : 'bg-orange-700';

                return (
                  <motion.div 
                    key={entry.studentName}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: idx * 0.2 }}
                    className={`relative w-1/3 ${height} flex flex-col items-center justify-end group`}
                  >
                    <div className="mb-2 text-center overflow-hidden w-full">
                      <p className="text-[10px] font-black text-white truncate px-1 uppercase">{entry.studentName}</p>
                      <p className="text-xs font-black italic tabular-nums" style={{ color }}>{entry.score}</p>
                    </div>
                    <div className={`w-full ${color} rounded-t-lg shadow-[0_-10px_30px_rgba(0,0,0,0.5)] flex items-center justify-center pb-2 pt-4 relative`}>
                        <span className="text-2xl filter brightness-110">{isWinner ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}</span>
                        {isWinner && <div className="absolute -top-10 animate-bounce text-2xl">👑</div>}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Button - High Contrast */}
        <motion.button
          whileHover={{ scale: 1.02, backgroundColor: '#22d3ee' }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/dashboard/tournament')}
          className="w-full py-5 bg-cyan-500 text-black rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-[0_0_30px_rgba(34,211,238,0.3)] transition-all"
        >
          Return to HQ
        </motion.button>
      </motion.div>

      <style>{`
        @keyframes scan {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-scan {
          animation: scan 3s infinite linear;
        }
      `}</style>
    </motion.div>
  );
};