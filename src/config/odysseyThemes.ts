export interface SubjectMapTheme {
  backgroundImg: string;
  backgroundOverlay: string;
  pathStroke: string;
  pathGlow: string;
  nodeStyles: {
    active: { border: string; background: string; text: string; shadow: string };
    completed: { border: string; background: string; text: string };
    locked: { border: string; background: string; text: string };
    boss: { border: string; background: string; text: string; shadow: string };
  };
  containerBorder: string;
  containerBackground: string;
}

export const SUBJECT_MAP_THEMES: Record<string, SubjectMapTheme> = {
  Geography: {
    backgroundImg: '/images/historyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(61, 43, 31, 0.2), rgba(0,0,0,0.4))',
    pathStroke: '#f59e0b',
    pathGlow: 'rgba(251, 191, 36, 0.6)',
    nodeStyles: {
      active: { border: 'border-amber-300', background: 'bg-gradient-to-b from-amber-400 to-amber-700', text: 'text-[#3d2b1f]', shadow: 'shadow-[0_0_30px_rgba(251,191,36,0.8)]' },
      completed: { border: 'border-amber-600', background: 'bg-[#3d2b1f]', text: 'text-amber-500' },
      locked: { border: 'border-[#2d241e]', background: 'bg-[#1a1410]', text: 'text-[#4d3b2f]' },
      boss: { border: 'border-red-500', background: 'bg-gradient-to-b from-red-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_rgba(239,68,68,0.8)]' },
    },
    containerBorder: 'border-[#3d2b1f]',
    containerBackground: 'bg-[#3d2b1f]',
  },

  Science: {
    backgroundImg: '/images/psychologyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(15, 23, 42, 0.3), rgba(0,0,0,0.5))',
    pathStroke: '#06b6d4',
    pathGlow: 'rgba(6, 182, 212, 0.6)',
    nodeStyles: {
      active: { border: 'border-cyan-300', background: 'bg-gradient-to-b from-cyan-400 to-cyan-700', text: 'text-slate-900', shadow: 'shadow-[0_0_30px_rgba(6,182,212,0.8)]' },
      completed: { border: 'border-cyan-600', background: 'bg-slate-800', text: 'text-cyan-400' },
      locked: { border: 'border-slate-700', background: 'bg-slate-900', text: 'text-slate-600' },
      boss: { border: 'border-purple-500', background: 'bg-gradient-to-b from-purple-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_rgba(168,85,247,0.8)]' },
    },
    containerBorder: 'border-slate-700',
    containerBackground: 'bg-slate-900',
  },

  Mathematics: {
    backgroundImg: '/images/philosophyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(30, 27, 75, 0.3), rgba(0,0,0,0.5))',
    pathStroke: '#8b5cf6',
    pathGlow: 'rgba(139, 92, 246, 0.6)',
    nodeStyles: {
      active: { border: 'border-violet-300', background: 'bg-gradient-to-b from-violet-400 to-violet-700', text: 'text-violet-950', shadow: 'shadow-[0_0_30px_rgba(139,92,246,0.8)]' },
      completed: { border: 'border-violet-600', background: 'bg-indigo-900', text: 'text-violet-400' },
      locked: { border: 'border-indigo-800', background: 'bg-indigo-950', text: 'text-indigo-700' },
      boss: { border: 'border-pink-500', background: 'bg-gradient-to-b from-pink-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_rgba(236,72,153,0.8)]' },
    },
    containerBorder: 'border-indigo-800',
    containerBackground: 'bg-indigo-950',
  },

  Literature: {
    backgroundImg: '/images/artMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(45, 25, 10, 0.4), rgba(0,0,0,0.6))',
    pathStroke: '#fde047',
    pathGlow: 'rgba(253, 224, 71, 0.5)',
    nodeStyles: {
      active: { border: 'border-yellow-200', background: 'bg-gradient-to-b from-yellow-100 to-yellow-500', text: 'text-yellow-950', shadow: 'shadow-[0_0_20px_white]' },
      completed: { border: 'border-yellow-800', background: 'bg-orange-950', text: 'text-yellow-600' },
      locked: { border: 'border-stone-800', background: 'bg-stone-950', text: 'text-stone-700' },
      boss: { border: 'border-rose-400', background: 'bg-gradient-to-b from-rose-900 to-black', text: 'text-white', shadow: 'shadow-[0_0_40px_rgba(251,113,133,0.7)]' },
    },
    containerBorder: 'border-yellow-900',
    containerBackground: 'bg-stone-950',
  },

  Programming: {
    backgroundImg: '/images/philosophyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(6, 78, 59, 0.4), rgba(0,0,0,0.8))',
    pathStroke: '#10b981',
    pathGlow: 'rgba(16, 185, 129, 0.6)',
    nodeStyles: {
      active: { border: 'border-green-400', background: 'bg-gradient-to-b from-green-500 to-emerald-900', text: 'text-white', shadow: 'shadow-[0_0_25px_#10b981]' },
      completed: { border: 'border-emerald-700', background: 'bg-black', text: 'text-green-500' },
      locked: { border: 'border-zinc-800', background: 'bg-zinc-900', text: 'text-zinc-700' },
      boss: { border: 'border-lime-400', background: 'bg-gradient-to-b from-lime-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_40px_#84cc16]' },
    },
    containerBorder: 'border-green-900',
    containerBackground: 'bg-zinc-900',
  },

  Physics: {
    backgroundImg: '/images/philosophyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(17, 24, 39, 0.5), rgba(0,0,0,0.8))',
    pathStroke: '#3b82f6',
    pathGlow: 'rgba(59, 130, 246, 0.8)',
    nodeStyles: {
      active: { border: 'border-blue-300', background: 'bg-gradient-to-b from-blue-400 to-blue-900', text: 'text-white', shadow: 'shadow-[0_0_30px_#3b82f6]' },
      completed: { border: 'border-blue-800', background: 'bg-slate-950', text: 'text-blue-400' },
      locked: { border: 'border-slate-800', background: 'bg-slate-900', text: 'text-slate-700' },
      boss: { border: 'border-orange-500', background: 'bg-gradient-to-b from-orange-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_#f97316]' },
    },
    containerBorder: 'border-blue-900',
    containerBackground: 'bg-slate-950',
  },

  Psychology: {
    backgroundImg: '/images/psychologyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(219, 39, 119, 0.2), rgba(0,0,0,0.7))',
    pathStroke: '#db2777',
    pathGlow: 'rgba(219, 39, 119, 0.6)',
    nodeStyles: {
      active: { border: 'border-pink-300', background: 'bg-gradient-to-b from-pink-400 to-pink-800', text: 'text-white', shadow: 'shadow-[0_0_30px_#db2777]' },
      completed: { border: 'border-pink-900', background: 'bg-purple-950', text: 'text-pink-400' },
      locked: { border: 'border-zinc-800', background: 'bg-black', text: 'text-pink-900' },
      boss: { border: 'border-teal-400', background: 'bg-gradient-to-b from-teal-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_40px_#14b8a6]' },
    },
    containerBorder: 'border-pink-900',
    containerBackground: 'bg-purple-950',
  },

  Art: {
    backgroundImg: '/images/artMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(249, 115, 22, 0.2), rgba(0,0,0,0.5))',
    pathStroke: '#ec4899',
    pathGlow: 'rgba(236, 72, 153, 0.7)',
    nodeStyles: {
      active: { border: 'border-white', background: 'bg-gradient-to-tr from-pink-500 via-yellow-500 to-cyan-500', text: 'text-white', shadow: 'shadow-[0_0_30px_rgba(255,255,255,0.5)]' },
      completed: { border: 'border-zinc-500', background: 'bg-white/10', text: 'text-white' },
      locked: { border: 'border-zinc-800', background: 'bg-zinc-900/50', text: 'text-zinc-600' },
      boss: { border: 'border-white', background: 'bg-gradient-to-b from-zinc-100 to-black', text: 'text-black', shadow: 'shadow-[0_0_50px_white]' },
    },
    containerBorder: 'border-white/20',
    containerBackground: 'bg-zinc-900',
  },

  Philosophy: {
    backgroundImg: '/images/philosophyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(0, 0, 0, 0.6), rgba(0,0,0,0.8))',
    pathStroke: '#9ca3af',
    pathGlow: 'rgba(156, 163, 175, 0.4)',
    nodeStyles: {
      active: { border: 'border-stone-400', background: 'bg-stone-500', text: 'text-white', shadow: 'shadow-[0_0_20px_rgba(255,255,255,0.2)]' },
      completed: { border: 'border-stone-700', background: 'bg-stone-800', text: 'text-stone-400' },
      locked: { border: 'border-stone-900', background: 'bg-black', text: 'text-stone-800' },
      boss: { border: 'border-stone-200', background: 'bg-gradient-to-b from-stone-100 to-black', text: 'text-black', shadow: 'shadow-[0_0_50px_white]' },
    },
    containerBorder: 'border-stone-800',
    containerBackground: 'bg-black',
  },

  History: {
    backgroundImg: '/images/historyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(92, 64, 51, 0.3), rgba(0,0,0,0.5))',
    pathStroke: '#d97706',
    pathGlow: 'rgba(217, 119, 6, 0.6)',
    nodeStyles: {
      active: { border: 'border-orange-300', background: 'bg-gradient-to-b from-orange-400 to-orange-700', text: 'text-orange-950', shadow: 'shadow-[0_0_30px_rgba(217,119,6,0.8)]' },
      completed: { border: 'border-orange-600', background: 'bg-stone-800', text: 'text-orange-400' },
      locked: { border: 'border-stone-700', background: 'bg-stone-900', text: 'text-stone-600' },
      boss: { border: 'border-red-500', background: 'bg-gradient-to-b from-red-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_rgba(239,68,68,0.8)]' },
    },
    containerBorder: 'border-stone-700',
    containerBackground: 'bg-stone-900',
  },
  Chemistry: {
    backgroundImg: '/images/philosophyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(76, 29, 149, 0.3), rgba(0,0,0,0.6))',
    pathStroke: '#a855f7',
    pathGlow: 'rgba(168, 85, 247, 0.7)',
    nodeStyles: {
      active: { border: 'border-purple-300', background: 'bg-gradient-to-b from-purple-400 to-indigo-700', text: 'text-white', shadow: 'shadow-[0_0_30px_#a855f7]' },
      completed: { border: 'border-purple-800', background: 'bg-slate-900', text: 'text-purple-400' },
      locked: { border: 'border-slate-800', background: 'bg-slate-950', text: 'text-slate-700' },
      boss: { border: 'border-pink-500', background: 'bg-gradient-to-b from-pink-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_#ec4899]' },
    },
    containerBorder: 'border-purple-900',
    containerBackground: 'bg-slate-950',
  },

  Biology: {
    backgroundImg: '/images/zoologyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(20, 83, 45, 0.4), rgba(0,0,0,0.7))',
    pathStroke: '#4ade80',
    pathGlow: 'rgba(74, 222, 128, 0.6)',
    nodeStyles: {
      active: { border: 'border-green-200', background: 'bg-gradient-to-b from-green-400 to-emerald-800', text: 'text-emerald-950', shadow: 'shadow-[0_0_30px_#4ade80]' },
      completed: { border: 'border-emerald-700', background: 'bg-zinc-900', text: 'text-emerald-400' },
      locked: { border: 'border-zinc-800', background: 'bg-zinc-950', text: 'text-zinc-700' },
      boss: { border: 'border-yellow-400', background: 'bg-gradient-to-b from-yellow-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_#eab308]' },
    },
    containerBorder: 'border-emerald-900',
    containerBackground: 'bg-zinc-950',
  },

  Zoology: {
    backgroundImg: '/images/zoologyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(120, 53, 15, 0.3), rgba(0,0,0,0.6))',
    pathStroke: '#fbbf24',
    pathGlow: 'rgba(251, 191, 36, 0.6)',
    nodeStyles: {
      active: { border: 'border-orange-300', background: 'bg-gradient-to-b from-orange-400 to-amber-800', text: 'text-amber-950', shadow: 'shadow-[0_0_30px_#fbbf24]' },
      completed: { border: 'border-amber-800', background: 'bg-stone-900', text: 'text-amber-500' },
      locked: { border: 'border-stone-800', background: 'bg-stone-950', text: 'text-stone-700' },
      boss: { border: 'border-red-600', background: 'bg-gradient-to-b from-red-700 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_#b91c1c]' },
    },
    containerBorder: 'border-amber-900',
    containerBackground: 'bg-stone-950',
  },

  Default: {
    backgroundImg: '/images/historyMap.webp',
    backgroundOverlay: 'linear-gradient(rgba(0, 0, 0, 0.3), rgba(0,0,0,0.6))',
    pathStroke: '#22d3ee',
    pathGlow: 'rgba(34, 211, 238, 0.6)',
    nodeStyles: {
      active: { border: 'border-cyan-300', background: 'bg-gradient-to-b from-cyan-400 to-cyan-700', text: 'text-cyan-950', shadow: 'shadow-[0_0_30px_rgba(34,211,238,0.8)]' },
      completed: { border: 'border-cyan-600', background: 'bg-zinc-800', text: 'text-cyan-400' },
      locked: { border: 'border-zinc-700', background: 'bg-zinc-900', text: 'text-zinc-600' },
      boss: { border: 'border-red-500', background: 'bg-gradient-to-b from-red-600 to-black', text: 'text-white', shadow: 'shadow-[0_0_50px_rgba(239,68,68,0.8)]' },
    },
    containerBorder: 'border-zinc-700',
    containerBackground: 'bg-zinc-900',
  },
};

export interface BiomeUITheme {
  overlayGlow: string;
  dialogueBoxStyle: { background: string; border: string; textColor: string };
  fontEffect: string;
  screenShake: { intensity: number; tint: string };
  glitchEffect: { enabled: boolean; color: string };
  buttonStyle: { background: string; hoverBackground: string; shadow: string };
  backgroundMusic: string;
}

export const BIOME_UI_THEMES: Record<string, BiomeUITheme> = {
  Desert: {
    overlayGlow: 'bg-amber-600/20',
    dialogueBoxStyle: { background: 'bg-stone-900/80', border: 'border-y-2 border-amber-600', textColor: 'text-amber-50' },
    fontEffect: 'font-serif italic',
    screenShake: { intensity: 8, tint: 'rgba(217, 119, 6, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-amber-600', hoverBackground: 'bg-amber-500', shadow: 'shadow-[0_0_20px_rgba(217,119,6,0.4)]' },
    backgroundMusic: '/audio/desert.mp3',
  },

  CyberCity: {
    overlayGlow: 'bg-cyan-600/20',
    dialogueBoxStyle: { background: 'bg-zinc-900/90', border: 'border-y-2 border-cyan-500', textColor: 'text-cyan-100' },
    fontEffect: 'font-mono tracking-wider',
    screenShake: { intensity: 12, tint: 'rgba(6, 182, 212, 0.15)' },
    glitchEffect: { enabled: true, color: 'bg-cyan-400/30' },
    buttonStyle: { background: 'bg-cyan-600', hoverBackground: 'bg-cyan-500', shadow: 'shadow-[0_0_20px_rgba(6, 182, 212, 0.5)]' },
    backgroundMusic: '/audio/cyber-city.mp3',
  },

  DigitalVoid: {
    overlayGlow: 'bg-purple-600/20',
    dialogueBoxStyle: { background: 'bg-black/90', border: 'border-y-2 border-purple-500', textColor: 'text-purple-100' },
    fontEffect: 'font-sans tracking-wide',
    screenShake: { intensity: 15, tint: 'rgba(168, 85, 247, 0.2)' },
    glitchEffect: { enabled: true, color: 'bg-purple-400/30' },
    buttonStyle: { background: 'bg-purple-600', hoverBackground: 'bg-purple-500', shadow: 'shadow-[0_0_20px_rgba(168, 85, 247, 0.5)]' },
    backgroundMusic: '/audio/digital-void.mp3',
  },

  AncientRuins: {
    overlayGlow: 'bg-orange-600/20',
    dialogueBoxStyle: { background: 'bg-stone-900/85', border: 'border-y-2 border-orange-600', textColor: 'text-orange-50' },
    fontEffect: 'font-serif',
    screenShake: { intensity: 10, tint: 'rgba(234, 88, 12, 0.12)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-orange-600', hoverBackground: 'bg-orange-500', shadow: 'shadow-[0_0_20px_rgba(234,88,12,0.4)]' },
    backgroundMusic: '/audio/ancient-ruins.mp3',
  },

  FrozenTundra: {
    overlayGlow: 'bg-blue-600/20',
    dialogueBoxStyle: { background: 'bg-slate-900/85', border: 'border-y-2 border-blue-400', textColor: 'text-blue-50' },
    fontEffect: 'font-sans',
    screenShake: { intensity: 6, tint: 'rgba(59, 130, 246, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-blue-600', hoverBackground: 'bg-blue-500', shadow: 'shadow-[0_0_20px_rgba(59, 130, 246, 0.4)]' },
    backgroundMusic: '/audio/frozen-tundra.mp3',
  },

  VolcanicWasteland: {
    overlayGlow: 'bg-red-600/20',
    dialogueBoxStyle: { background: 'bg-zinc-900/80', border: 'border-y-2 border-red-600', textColor: 'text-red-50' },
    fontEffect: 'font-bold',
    screenShake: { intensity: 14, tint: 'rgba(239, 68, 68, 0.15)' },
    glitchEffect: { enabled: true, color: 'bg-red-400/30' },
    buttonStyle: { background: 'bg-red-600', hoverBackground: 'bg-red-500', shadow: 'shadow-[0_0_20px_rgba(239, 68, 68, 0.5)]' },
    backgroundMusic: '/audio/volcanic-wasteland.mp3',
  },

  NeonLabyrinth: {
    overlayGlow: 'bg-fuchsia-600/20',
    dialogueBoxStyle: { background: 'bg-zinc-900/90', border: 'border-y-2 border-fuchsia-500', textColor: 'text-white' },
    fontEffect: 'font-mono uppercase',
    screenShake: { intensity: 11, tint: 'rgba(217, 70, 239, 0.1)' },
    glitchEffect: { enabled: true, color: 'bg-pink-400/20' },
    buttonStyle: { background: 'bg-fuchsia-600', hoverBackground: 'bg-fuchsia-400', shadow: 'shadow-[0_0_25px_fuchsia]' },
    backgroundMusic: '/audio/neon-labyrinth.mp3',
  },

  SubmergedCity: {
    overlayGlow: 'bg-teal-600/20',
    dialogueBoxStyle: { background: 'bg-slate-900/80', border: 'border-y-2 border-teal-400', textColor: 'text-teal-50' },
    fontEffect: 'font-sans tracking-tight',
    screenShake: { intensity: 4, tint: 'rgba(20, 184, 166, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-teal-600', hoverBackground: 'bg-teal-500', shadow: 'shadow-[0_0_20px_teal]' },
    backgroundMusic: '/audio/submerged-city.mp3',
  },

  CelestialPeaks: {
    overlayGlow: 'bg-indigo-400/20',
    dialogueBoxStyle: { background: 'bg-indigo-950/80', border: 'border-y-2 border-white/50', textColor: 'text-indigo-50' },
    fontEffect: 'font-light tracking-[0.2em]',
    screenShake: { intensity: 7, tint: 'rgba(255, 255, 255, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-white/20', hoverBackground: 'bg-white/40', shadow: 'shadow-[0_0_15px_white]' },
    backgroundMusic: '/audio/celestial-peaks.mp3',
  },

  DeepForest: {
    overlayGlow: 'bg-emerald-800/20',
    dialogueBoxStyle: { background: 'bg-zinc-950/90', border: 'border-y-2 border-emerald-600', textColor: 'text-emerald-50' },
    fontEffect: 'font-serif',
    screenShake: { intensity: 5, tint: 'rgba(5, 150, 105, 0.05)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-emerald-700', hoverBackground: 'bg-emerald-600', shadow: 'shadow-[0_0_20px_green]' },
    backgroundMusic: '/audio/deep-forest.mp3',
  },

  FloatingIslands: {
    overlayGlow: 'bg-sky-400/10',
    dialogueBoxStyle: { background: 'bg-white/10 backdrop-blur-md', border: 'border-y-2 border-sky-300', textColor: 'text-sky-900' },
    fontEffect: 'font-sans font-medium',
    screenShake: { intensity: 9, tint: 'rgba(56, 189, 248, 0.05)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-sky-500', hoverBackground: 'bg-sky-400', shadow: 'shadow-[0_0_15px_sky]' },
    backgroundMusic: '/audio/floating-islands.mp3',
  },

  IndustrialCore: {
    overlayGlow: 'bg-orange-800/20',
    dialogueBoxStyle: { background: 'bg-neutral-900/90', border: 'border-y-2 border-neutral-500', textColor: 'text-orange-100' },
    fontEffect: 'font-mono text-xs',
    screenShake: { intensity: 18, tint: 'rgba(249, 115, 22, 0.2)' },
    glitchEffect: { enabled: true, color: 'bg-neutral-400/40' },
    buttonStyle: { background: 'bg-neutral-600', hoverBackground: 'bg-orange-600', shadow: 'shadow-[0_0_20px_orange]' },
    backgroundMusic: '/audio/industrial-core.mp3',
  },

  CrystalCaves: {
    overlayGlow: 'bg-violet-400/20',
    dialogueBoxStyle: { background: 'bg-violet-950/80 backdrop-blur-xl', border: 'border-y-2 border-pink-400', textColor: 'text-pink-50' },
    fontEffect: 'font-sans font-extrabold',
    screenShake: { intensity: 10, tint: 'rgba(232, 121, 249, 0.15)' },
    glitchEffect: { enabled: true, color: 'bg-violet-300/30' },
    buttonStyle: { background: 'bg-violet-600', hoverBackground: 'bg-violet-400', shadow: 'shadow-[0_0_30px_violet]' },
    backgroundMusic: '/audio/crystal-caves.mp3',
  },

  GhostShip: {
    overlayGlow: 'bg-green-900/30',
    dialogueBoxStyle: { background: 'bg-zinc-950/90', border: 'border-y-2 border-green-500/50', textColor: 'text-green-100/70' },
    fontEffect: 'font-serif opacity-80 line-through',
    screenShake: { intensity: 12, tint: 'rgba(34, 197, 94, 0.2)' },
    glitchEffect: { enabled: true, color: 'bg-zinc-900/80' },
    buttonStyle: { background: 'bg-zinc-800', hoverBackground: 'bg-green-900', shadow: 'shadow-[0_0_10px_green]' },
    backgroundMusic: '/audio/ghost-ship.mp3',
  },

  ClockworkTower: {
    overlayGlow: 'bg-yellow-800/10',
    dialogueBoxStyle: { background: 'bg-stone-900', border: 'border-y-2 border-yellow-700', textColor: 'text-yellow-200' },
    fontEffect: 'font-mono font-bold',
    screenShake: { intensity: 13, tint: 'rgba(161, 98, 7, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-yellow-800', hoverBackground: 'bg-yellow-600', shadow: 'shadow-[0_0_15px_gold]' },
    backgroundMusic: '/audio/clockwork-tower.mp3',
  },

  MagmaChambers: {
    overlayGlow: 'bg-orange-950/40',
    dialogueBoxStyle: { background: 'bg-black', border: 'border-y-2 border-orange-500', textColor: 'text-orange-500' },
    fontEffect: 'font-black uppercase italic',
    screenShake: { intensity: 20, tint: 'rgba(255, 0, 0, 0.3)' },
    glitchEffect: { enabled: true, color: 'bg-orange-500/20' },
    buttonStyle: { background: 'bg-orange-700', hoverBackground: 'bg-red-700', shadow: 'shadow-[0_0_40px_red]' },
    backgroundMusic: '/audio/magma-chambers.mp3',
  },

  OvergrownSanctuary: {
    overlayGlow: 'bg-lime-900/20',
    dialogueBoxStyle: { background: 'bg-emerald-950/90', border: 'border-y-2 border-lime-400', textColor: 'text-lime-100' },
    fontEffect: 'font-serif font-light',
    screenShake: { intensity: 5, tint: 'rgba(163, 230, 53, 0.05)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-lime-600', hoverBackground: 'bg-lime-400', shadow: 'shadow-[0_0_15px_lime]' },
    backgroundMusic: '/audio/overgrown-sanctuary.mp3',
  },

  SkyFortress: {
    overlayGlow: 'bg-slate-400/20',
    dialogueBoxStyle: { background: 'bg-slate-800/90', border: 'border-y-2 border-blue-200', textColor: 'text-white' },
    fontEffect: 'font-sans uppercase tracking-[0.3em]',
    screenShake: { intensity: 11, tint: 'rgba(226, 232, 240, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-slate-600', hoverBackground: 'bg-blue-400', shadow: 'shadow-[0_0_20px_white]' },
    backgroundMusic: '/audio/sky-fortress.mp3',
  },

  WitchsHut: {
    overlayGlow: 'bg-indigo-950/50',
    dialogueBoxStyle: { background: 'bg-[#1a0b2e]', border: 'border-y-2 border-purple-400', textColor: 'text-purple-200' },
    fontEffect: 'font-serif italic text-purple-300',
    screenShake: { intensity: 16, tint: 'rgba(192, 38, 211, 0.2)' },
    glitchEffect: { enabled: true, color: 'bg-indigo-500/20' },
    buttonStyle: { background: 'bg-purple-900', hoverBackground: 'bg-fuchsia-800', shadow: 'shadow-[0_0_30px_purple]' },
    backgroundMusic: '/audio/witchs-hut.mp3',
  },

  BioluminescentReef: {
    overlayGlow: 'bg-cyan-900/40',
    dialogueBoxStyle: { background: 'bg-[#001a1a]', border: 'border-y-2 border-cyan-400', textColor: 'text-cyan-400' },
    fontEffect: 'font-sans animate-pulse',
    screenShake: { intensity: 3, tint: 'rgba(45, 212, 191, 0.1)' },
    glitchEffect: { enabled: false, color: '' },
    buttonStyle: { background: 'bg-cyan-800', hoverBackground: 'bg-teal-500', shadow: 'shadow-[0_0_40px_cyan]' },
    backgroundMusic: '/audio/bioluminescent-reef.mp3',
  },

  Default: {
    overlayGlow: 'bg-red-600/20',
    dialogueBoxStyle: { background: 'bg-zinc-900/80', border: 'border-y-2 border-red-600', textColor: 'text-white' },
    fontEffect: 'font-bold italic',
    screenShake: { intensity: 10, tint: 'rgba(239, 68, 68, 0.1)' },
    glitchEffect: { enabled: true, color: 'bg-cyan-400/30' },
    buttonStyle: { background: 'bg-red-600', hoverBackground: 'bg-red-500', shadow: 'shadow-[0_0_20px_rgba(239,68,68,0.4)]' },
    backgroundMusic: '/audio/default.mp3',
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export const getSubjectMapTheme = (subjectName: string): SubjectMapTheme => {
  return SUBJECT_MAP_THEMES[subjectName] || SUBJECT_MAP_THEMES.Default;
};

export const getBiomeUITheme = (biomeType: string): BiomeUITheme => {
  return BIOME_UI_THEMES[biomeType] || BIOME_UI_THEMES.Default;
};

/**
 * Get all available biome types (excluding Default)
 */
export const getAllBiomeTypes = (): string[] => {
  return Object.keys(BIOME_UI_THEMES).filter(key => key !== 'Default');
};

/**
 * Get a random biome type from all available biomes
 * Ensures variety by excluding the Default theme
 */
export const getRandomBiomeType = (): string => {
  const biomes = getAllBiomeTypes();
  const randomIndex = Math.floor(Math.random() * biomes.length);
  return biomes[randomIndex];
};

/**
 * Get multiple random biome types without repetition
 * @param count - Number of unique biomes to return
 * @returns Array of unique biome type names
 */
export const getRandomBiomeTypes = (count: number): string[] => {
  const biomes = getAllBiomeTypes();
  const shuffled = [...biomes].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, biomes.length));
};