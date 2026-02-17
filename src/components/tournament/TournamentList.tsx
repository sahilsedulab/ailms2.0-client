import React, { useState, useEffect, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '@/contexts/ThemeContext';
import { getTournamentList, type TournamentListItem } from '@/api/tournamentApi';

/**
 * Static Background - Zero Lag Performance
 */
const StaticBackground = memo(({ isDarkMode }: { isDarkMode: boolean }) => (
  <div 
    className={`fixed inset-0 z-0 ${isDarkMode ? 'bg-[#0a0a0c]' : 'bg-slate-100'}`}
    style={{
      backgroundImage: isDarkMode 
        ? 'radial-gradient(circle at 50% -20%, #1e1b4b 0%, #0a0a0c 80%)' 
        : 'radial-gradient(circle at 50% -20%, #cbd5e1 0%, #f1f5f9 80%)'
    }}
  />
));

export const TournamentList: React.FC = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [tournaments, setTournaments] = useState<TournamentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTournaments();
  }, []);

  const fetchTournaments = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await getTournamentList();
      if (result.success && result.data) {
        setTournaments(result.data);
      } else {
        setError(result.error || 'Connection Failed');
      }
    } catch (err) {
      setError('System Timeout');
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ACTIVE': 
        return { 
          border: isDarkMode ? 'border-emerald-500' : 'border-emerald-600', 
          text: isDarkMode ? 'text-emerald-400' : 'text-emerald-700', 
          bg: 'bg-emerald-500/10' 
        };
      case 'SCHEDULED': 
        return { 
          border: isDarkMode ? 'border-cyan-500' : 'border-cyan-600', 
          text: isDarkMode ? 'text-cyan-400' : 'text-cyan-700', 
          bg: 'bg-cyan-500/10' 
        };
      default: 
        return { 
          border: isDarkMode ? 'border-zinc-600' : 'border-zinc-400', 
          text: isDarkMode ? 'text-zinc-400' : 'text-zinc-600', 
          bg: isDarkMode ? 'bg-zinc-800/30' : 'bg-zinc-100' 
        };
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
        <p className={`${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'} font-bold uppercase tracking-widest animate-pulse`}>
          Loading Tournaments...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-6">
        <StaticBackground isDarkMode={isDarkMode} />
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`relative z-10 max-w-md w-full border-2 p-8 rounded-2xl text-center shadow-2xl ${
            isDarkMode ? 'bg-zinc-900 border-red-500' : 'bg-white border-red-400'
          }`}
        >
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className={`text-xl font-black uppercase mb-2 ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>Sync Error</h2>
          <p className={`${isDarkMode ? 'text-red-400' : 'text-red-600'} font-mono text-sm mb-6 uppercase tracking-tight`}>{error}</p>
          <button 
            onClick={fetchTournaments}
            className={`w-full py-3 font-black uppercase text-xs tracking-widest transition-all rounded-xl ${
              isDarkMode ? 'bg-white text-black hover:bg-zinc-200' : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
          >
            Re-establish Link
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      <StaticBackground isDarkMode={isDarkMode} />

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-10">
        
        <header className="text-center mb-12">
          <h1 className={`text-5xl font-black uppercase tracking-tight mb-2 ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>
            Game <span className={isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}>Tournaments</span>
          </h1>
          <p className={`${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'} font-medium uppercase tracking-widest text-xs`}>
            Select a tournament to join the competition
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {tournaments.length === 0 ? (
              <div className={`col-span-full text-center py-20 border-2 border-dashed rounded-2xl ${
                isDarkMode ? 'border-zinc-800' : 'border-zinc-300'
              }`}>
                <p className="text-zinc-500 font-bold uppercase text-sm">No tournaments found</p>
              </div>
            ) : (
              tournaments.map((tournament, index) => {
                const style = getStatusStyle(tournament.status);
                const isCompleted = tournament.status === 'COMPLETED';

                return (
                  <motion.div
                    key={tournament.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => !isCompleted && navigate(`/dashboard/tournament/${tournament.id}`)}
                    className={`group relative h-full ${!isCompleted ? 'cursor-pointer' : 'cursor-default opacity-60'}`}
                  >
                    <div className={`h-full flex flex-col rounded-2xl border-2 ${style.border} p-6 transition-all duration-200 shadow-lg ${
                      isDarkMode ? 'bg-zinc-900 shadow-black/40' : 'bg-white shadow-zinc-200'
                    } ${!isCompleted && 'hover:-translate-y-1 hover:shadow-xl'}`}>
                      
                      <div className="flex justify-between items-center mb-6">
                        <div className={`px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border ${style.text} ${style.bg} ${style.border}`}>
                          {tournament.status}
                        </div>
                        <span className="text-xl">{isCompleted ? '🏁' : '🏆'}</span>
                      </div>

                      <h3 className={`text-xl font-black uppercase tracking-tight mb-6 line-clamp-2 min-h-[3.5rem] ${
                        isDarkMode ? 'text-white' : 'text-zinc-800'
                      }`}>
                        {tournament.name}
                      </h3>

                      <div className="space-y-4 mb-8 flex-grow">
                        <div className={`flex items-center justify-between border-b pb-2 ${isDarkMode ? 'border-zinc-800' : 'border-zinc-100'}`}>
                          <span className="text-[11px] font-bold text-zinc-500 uppercase">Start Time</span>
                          <span className={`text-sm font-mono font-bold ${isDarkMode ? 'text-white' : 'text-zinc-700'}`}>
                            {new Date(tournament.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className={`flex items-center justify-between border-b pb-2 ${isDarkMode ? 'border-zinc-800' : 'border-zinc-100'}`}>
                          <span className="text-[11px] font-bold text-zinc-500 uppercase">Capacity</span>
                          <span className={`text-sm font-mono font-bold ${isDarkMode ? 'text-white' : 'text-zinc-700'}`}>
                            {tournament.participantCount || 0} / {tournament.maxParticipants || 100}
                          </span>
                        </div>
                      </div>

                      {!isCompleted && (
                        <div className={`w-full py-3 rounded-xl font-black uppercase text-xs tracking-widest transition-all text-center
                          ${tournament.isJoined && tournament.status === 'ACTIVE'
                            ? isDarkMode ? 'bg-emerald-500 text-black hover:bg-emerald-400' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'
                            : tournament.isJoined 
                              ? isDarkMode ? 'bg-zinc-800 text-cyan-400 border border-cyan-500/50' : 'bg-zinc-100 text-cyan-700 border border-cyan-200'
                              : isDarkMode ? 'bg-cyan-500 text-black hover:bg-cyan-400' : 'bg-cyan-600 text-white hover:bg-cyan-700 shadow-md'
                          }`}
                        >
                          {tournament.isJoined && tournament.status === 'ACTIVE' 
                            ? 'Join Tournament ▶' 
                            : tournament.isJoined 
                              ? 'Registered ✓' 
                              : 'Join Tournament'
                          }
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

        <div className="text-center mt-16">
          <button
            onClick={() => navigate('/dashboard/tournament-game')}
            className={`inline-flex items-center gap-2 px-8 py-3 border rounded-full text-xs font-black uppercase tracking-widest transition-all ${
              isDarkMode 
                ? 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10' 
                : 'bg-zinc-200 border-zinc-300 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-300'
            }`}
          >
            ← Back to Games
          </button>
        </div>
      </div>
    </div>
  );
};

export default TournamentList;