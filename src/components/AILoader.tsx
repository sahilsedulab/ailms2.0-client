import { useTheme } from '../contexts/ThemeContext';
import { Brain, Sparkles, Zap } from 'lucide-react';

export default function AILoader() {
    const { isDarkMode } = useTheme();

    return (
        <div className="flex items-center justify-center h-96">
            <div className="relative">
                {/* Animated Brain Icon */}
                <div className="relative z-10">
                    <div className="relative">
                        {/* Pulsing Glow Effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full blur-2xl opacity-50 animate-pulse"></div>

                        {/* Main Brain Container */}
                        <div className="relative bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full p-8 animate-bounce">
                            <Brain className="w-16 h-16 text-white animate-pulse" />
                        </div>
                    </div>
                </div>

                {/* Orbiting Sparkles */}
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
                    <Sparkles className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 w-6 h-6 text-yellow-400 animate-pulse" />
                </div>
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s', animationDelay: '1s' }}>
                    <Zap className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-2 w-6 h-6 text-blue-400 animate-pulse" />
                </div>
                <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s', animationDelay: '2s' }}>
                    <Sparkles className="absolute top-1/2 right-0 translate-x-2 -translate-y-1/2 w-6 h-6 text-pink-400 animate-pulse" />
                </div>

                {/* Floating Dots */}
                <div className="absolute -top-8 left-1/2 -translate-x-1/2">
                    <div className="flex space-x-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                        <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-3 h-3 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                </div>

                {/* Loading Text */}
                <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <p className={`text-xl font-bold bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-text text-transparent animate-pulse ${isDarkMode ? '' : ''
                        }`}>
                        AI is thinking
                        <span className="inline-flex ml-1">
                            <span className="animate-bounce" style={{ animationDelay: '0s' }}>.</span>
                            <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>.</span>
                            <span className="animate-bounce" style={{ animationDelay: '0.4s' }}>.</span>
                        </span>
                    </p>
                </div>

                {/* Circular Progress Ring */}
                <svg className="absolute inset-0 -m-4 w-[calc(100%+2rem)] h-[calc(100%+2rem)] animate-spin" style={{ animationDuration: '2s' }}>
                    <circle
                        cx="50%"
                        cy="50%"
                        r="45%"
                        fill="none"
                        stroke="url(#gradient)"
                        strokeWidth="3"
                        strokeDasharray="70 30"
                        strokeLinecap="round"
                    />
                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#3b82f6" />
                            <stop offset="50%" stopColor="#a855f7" />
                            <stop offset="100%" stopColor="#ec4899" />
                        </linearGradient>
                    </defs>
                </svg>
            </div>
        </div>
    );
}
