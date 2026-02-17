import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';

interface GameCardData {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  gradient: string;
  path: string;
  status: 'active' | 'coming-soon';
  difficulty: 'Beginner' | 'Advanced' | 'Expert';
}

const games: GameCardData[] = [
  {
    id: 'odyssey',
    title: 'Odyssey Quest',
    subtitle: 'Adaptive Learning Engine',
    description: 'Embark on an epic learning journey. Battle algorithmic bosses and conquer modular chapters.',
    icon: '🗺️',
    gradient: 'from-cyan-500 to-blue-600',
    path: '/dashboard/odyssey',
    status: 'active',
    difficulty: 'Beginner'
  },
  {
    id: 'tournament',
    title: 'Twisted Tournament',
    subtitle: 'Spatial Logic Competition',
    description: 'Real-time treasure hunt! Solve logic puzzles and navigate traps using triangulation logic.',
    icon: '🏆',
    gradient: 'from-yellow-500 to-red-600',
    path: '/dashboard/tournament',
    status: 'active',
    difficulty: 'Advanced'
  },
];

/**
 * Static Optimized Background
 * Performance-first radial gradient that adapts to theme state.
 */
const StaticBackground = memo(({ isDarkMode }: { isDarkMode: boolean }) => (
  <div 
    className={`fixed inset-0 z-0 transition-colors duration-500 ${isDarkMode ? 'bg-[#020617]' : 'bg-slate-50'}`}
    style={{
      backgroundImage: isDarkMode 
        ? 'radial-gradient(circle at 50% -20%, #1e1b4b 0%, #020617 80%)' 
        : 'radial-gradient(circle at 50% -20%, #cbd5e1 0%, #f8fafc 80%)'
    }}
  />
));

export const GamesHub: React.FC = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

  return (
    <div className="min-h-screen relative overflow-x-hidden selection:bg-cyan-500/30">
      <StaticBackground isDarkMode={isDarkMode} />

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-8 flex flex-col min-h-screen justify-center">
        
        {/* Compact Header */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="text-7xl mb-4 grayscale-[0.2]">🎮</div>
          <h1 className={`text-5xl font-black mb-3 tracking-tighter italic uppercase ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Tournaments <span className="text-cyan-500">& Games</span>
          </h1>
        </motion.header>

        {/* Optimized Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {games.map((game, index) => (
            <motion.div
              key={game.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              onClick={() => game.status === 'active' && navigate(game.path)}
              className="group relative cursor-pointer"
            >
              {/* Adaptive Card Body */}
              <div className={`relative h-full flex flex-row gap-6 p-6 rounded-2xl border transition-all duration-300 shadow-xl overflow-hidden backdrop-blur-sm 
                ${isDarkMode 
                  ? 'bg-zinc-900/80 border-white/5 group-hover:border-cyan-500/50' 
                  : 'bg-white border-slate-200 group-hover:border-cyan-500 shadow-slate-200'
                }`}
              >
                
                {/* Visual Icon Box */}
                <div className={`flex-shrink-0 flex items-center justify-center rounded-xl w-32 h-32 border transition-colors 
                  ${isDarkMode ? 'bg-zinc-800 border-white/5' : 'bg-slate-50 border-slate-200'}`}
                >
                   <div className={`absolute inset-0 bg-gradient-to-br ${game.gradient} opacity-10 group-hover:opacity-20 transition-opacity`} />
                   <span className="text-6xl group-hover:scale-110 transition-transform duration-300">{game.icon}</span>
                </div>

                {/* Info Text */}
                <div className="flex-grow flex flex-col py-1">
                  <div className="flex items-center gap-2 mb-1">
                     <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                       game.difficulty === 'Advanced' 
                        ? (isDarkMode ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600') 
                        : (isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
                     }`}>
                       {game.difficulty}
                     </span>
                  </div>
                  
                  <h3 className={`text-2xl font-black uppercase italic tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                    {game.title}
                  </h3>
                  <p className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest mb-2">
                    {game.subtitle}
                  </p>
                  <p className={`text-xs leading-relaxed line-clamp-2 ${isDarkMode ? 'text-zinc-400' : 'text-slate-600'}`}>
                    {game.description}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className={`inline-block text-[10px] font-black uppercase tracking-widest text-cyan-500 group-hover:translate-x-2 transition-transform`}>
                      Enter Game <span>→</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Tactical Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="flex items-center justify-center gap-4 mb-2">
            <div className={`h-[1px] w-8 ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-200'}`} />
            <p className={`text-[9px] font-black uppercase tracking-[0.4em] ${isDarkMode ? 'text-zinc-600' : 'text-slate-400'}`}>
              System Status: Active
            </p>
            <div className={`h-[1px] w-8 ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-200'}`} />
          </div>
          <p className={`text-[10px] font-bold uppercase tracking-widest opacity-60 ${isDarkMode ? 'text-zinc-500' : 'text-slate-400'}`}>
            New Modules Pending Uplink...
          </p>
        </motion.footer>
      </div>
    </div>
  );
};

export default GamesHub;