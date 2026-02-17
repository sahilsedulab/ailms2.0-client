import { Link } from 'react-router-dom';
import logoImage from '../assets/image.png';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';

const Home = () => {
  const { isDarkMode } = useTheme();
  
  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-0 left-1/4 w-96 h-96 ${isDarkMode ? 'bg-purple-600/20' : 'bg-purple-600/8'} rounded-full blur-3xl animate-pulse`}></div>
        <div className={`absolute bottom-0 right-1/4 w-96 h-96 ${isDarkMode ? 'bg-blue-600/20' : 'bg-blue-600/8'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
        <div className={`absolute top-1/2 left-1/2 w-96 h-96 ${isDarkMode ? 'bg-cyan-600/10' : 'bg-cyan-600/6'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-theme-primary glass-effect-theme backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 animate-slideInLeft">
              <div className="w-10 h-10 rounded-lg shadow-lg shadow-purple-500/50">
                <img src={logoImage} alt="EduLab Logo" className="w-full h-full rounded-lg object-cover" />
              </div>
              <div>
                <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                  EduLab
                </span>
                <span className="text-xs block text-theme-secondary font-medium">AI-Powered Learning</span>
              </div>
            </div>
            <div className="flex items-center gap-4 animate-slideInRight">
              <ThemeToggle />
              <Link to="/login" className="px-6 py-2 text-theme-secondary hover:text-theme-primary transition-colors font-semibold">
                Login
              </Link>
              <Link to="/register" className="px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-lg hover:shadow-lg hover:shadow-purple-500/50 transition-all font-semibold">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-6" style={{ paddingTop: '120px' }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left Content */}
            <div className="space-y-8 animate-slideInLeft">
              <div className={`inline-flex items-center gap-2 px-4 py-2 ${isDarkMode ? 'bg-purple-500/10 border-purple-500/20' : 'bg-purple-500/15 border-purple-500/30'} border rounded-full`}>
                <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                <span className={`text-sm font-semibold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>AI-Powered Education Platform</span>
              </div>
              
              <h1 className="text-6xl md:text-7xl font-bold leading-tight">
                <span className={`${isDarkMode ? 'bg-gradient-to-r from-white via-purple-200 to-cyan-200' : 'bg-gradient-to-r from-gray-800 via-purple-600 to-cyan-600'} bg-clip-text text-transparent`}>
                  Transform Learning
                </span>
                <br />
                <span className="bg-gradient-to-r from-purple-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  With AI Intelligence
                </span>
              </h1>
              
              <p className="text-xl text-theme-secondary leading-relaxed">
                Comprehensive platform for Universities, Colleges, HODs, Faculty, and Students. 
                Experience AI-driven study recommendations, adaptive learning, performance tracking, and collaborative forums.
              </p>
              
              <div className="flex flex-wrap gap-4 pt-4">
                <Link to="/register" className="group px-8 py-4 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-lg font-bold hover:shadow-2xl hover:shadow-purple-500/50 transition-all hover:scale-105">
                  Start Learning 
                  <svg className="inline-block ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <button className={`px-8 py-4 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-black/5 border-black/10 hover:bg-black/10'} border rounded-lg font-bold transition-all flex items-center gap-2`}>
                  <svg className="w-6 h-6 text-purple-400" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                  Watch Demo
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-6 pt-8">
                {[
                  { value: '500+', label: 'Institutions' },
                  { value: '50K+', label: 'Active Users' },
                  { value: '99.9%', label: 'Uptime' }
                ].map((stat, i) => (
                  <div key={i} className={`text-center p-6 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-black/5 border-black/10 hover:bg-black/10'} border rounded-xl backdrop-blur-sm transition-all`}>
                    <div className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">{stat.value}</div>
                    <div className="text-sm text-theme-secondary mt-2">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative animate-slideInRight">
              <div className="relative z-10">
                {/* Main Card */}
                <div className={`relative ${isDarkMode ? 'bg-gradient-to-br from-gray-900 to-black border-gray-800' : 'bg-gradient-to-br from-gray-100 to-white border-gray-200'} border rounded-3xl shadow-2xl p-8 transform hover:scale-105 transition-all duration-500`}>
                  <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-2xl opacity-20 blur-xl"></div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-xl flex items-center justify-center">
                          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-theme-primary">AI Dashboard</div>
                          <div className="text-xs text-theme-secondary">Real-time Analytics</div>
                        </div>
                      </div>
                      <div className={`px-3 py-1 ${isDarkMode ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-green-500/15 text-green-600 border-green-500/40'} text-xs font-bold rounded-full border animate-pulse`}>Live</div>
                    </div>

                    <div className="space-y-3 pt-4">
                      <div className="flex items-center gap-3">
                        <div className="text-xs text-theme-secondary w-24">Study Progress</div>
                        <div className="flex-1 h-3 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full animate-pulse"></div>
                        <div className="text-xs font-bold text-theme-primary">92%</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-xs text-theme-secondary w-24">CFA Prep</div>
                        <div className="flex-1 h-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full" style={{ width: '75%' }}></div>
                        <div className="text-xs font-bold text-theme-primary">75%</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-xs text-theme-secondary w-24">Performance</div>
                        <div className="flex-1 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" style={{ width: '88%' }}></div>
                        <div className="text-xs font-bold text-theme-primary">88%</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating Cards */}
                <div className={`absolute -top-8 -left-8 ${isDarkMode ? 'bg-gradient-to-br from-gray-900 to-black border-gray-800' : 'bg-gradient-to-br from-gray-100 to-white border-gray-200'} border rounded-2xl shadow-xl p-4 animate-float`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-emerald-500 rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-xs text-theme-secondary">AI Insights</div>
                      <div className="text-sm font-bold text-theme-primary">Active</div>
                    </div>
                  </div>
                </div>

                <div className={`absolute -bottom-8 -right-8 ${isDarkMode ? 'bg-gradient-to-br from-gray-900 to-black border-gray-800' : 'bg-gradient-to-br from-gray-100 to-white border-gray-200'} border rounded-2xl shadow-xl p-4 animate-float`} style={{ animationDelay: '1s' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-orange-400 to-red-500 rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-xs text-theme-secondary">Challenges</div>
                      <div className="text-sm font-bold text-theme-primary">24 Active</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* User Roles Section */}
      <section className={`relative py-20 px-6 ${isDarkMode ? 'bg-gradient-to-b from-transparent via-purple-950/20 to-transparent' : 'bg-gradient-to-b from-transparent via-purple-50 to-transparent'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-fadeIn">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className={`${isDarkMode ? 'bg-gradient-to-r from-white to-gray-400' : 'bg-gradient-to-r from-gray-800 to-gray-600'} bg-clip-text text-transparent`}>
                Built for
              </span>
              {' '}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Everyone
              </span>
            </h2>
            <p className="text-theme-secondary text-lg mt-4">Comprehensive platform for all educational roles</p>
          </div>

          <div className="grid md:grid-cols-5 gap-6">
            {[
              {
                role: 'University',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />,
                gradient: 'from-indigo-500 to-purple-500',
                description: 'Manage entire institution'
              },
              {
                role: 'College',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />,
                gradient: 'from-purple-500 to-pink-500',
                description: 'Oversee departments'
              },
              {
                role: 'HOD',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
                gradient: 'from-pink-500 to-red-500',
                description: 'Lead your department'
              },
              {
                role: 'Faculty',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />,
                gradient: 'from-orange-500 to-yellow-500',
                description: 'Teach and mentor'
              },
              {
                role: 'Student',
                icon: <>
                  <path d="M12 14l9-5-9-5-9 5 9 5z" />
                  <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                </>,
                gradient: 'from-green-500 to-emerald-500',
                description: 'Learn and excel'
              }
            ].map((item, index) => (
              <div 
                key={index}
                className={`group relative ${isDarkMode ? 'bg-gradient-to-br from-white/5 to-white/[0.02] border-white/10' : 'bg-gradient-to-br from-black/5 to-black/[0.02] border-black/10'} border rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10 hover:-translate-y-2 animate-scaleIn`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className={`w-16 h-16 bg-gradient-to-r ${item.gradient} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500 shadow-lg`}>
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {item.icon}
                  </svg>
                </div>
                
                <h3 className="text-xl font-bold text-theme-primary mb-2">{item.role}</h3>
                <p className="text-theme-secondary text-sm">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Features Section */}
      <section className="relative py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-fadeIn">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className={`${isDarkMode ? 'bg-gradient-to-r from-white to-gray-400' : 'bg-gradient-to-r from-gray-800 to-gray-600'} bg-clip-text text-transparent`}>
                Intelligent
              </span>
              {' '}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                AI Features
              </span>
            </h2>
            <p className="text-theme-secondary text-lg mt-4">Powered by cutting-edge artificial intelligence</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />,
                title: 'AI Study Recommendations',
                description: 'Get personalized study plans based on your learning style, progress, and goals. Our AI analyzes your performance to suggest optimal study paths.',
                gradient: 'from-indigo-500 to-purple-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />,
                title: 'CFA Adaptive Learning',
                description: 'Dynamic CFA exam preparation that adapts to your strengths and weaknesses. Focus on areas that need improvement with intelligent practice questions.',
                gradient: 'from-purple-500 to-pink-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />,
                title: 'Performance Analytics',
                description: 'Track your progress with detailed analytics and insights. Visualize your improvement over time and identify areas for growth.',
                gradient: 'from-pink-500 to-red-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />,
                title: 'Interest-Based Following',
                description: 'Follow and connect with students sharing your interests. Build your study network and collaborate on challenging topics.',
                gradient: 'from-orange-500 to-yellow-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />,
                title: 'Study Forums',
                description: 'Engage in discussions, ask questions, and share knowledge. Our moderated forums keep conversations focused and productive.',
                gradient: 'from-green-500 to-emerald-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />,
                title: 'Subject Deep Dive',
                description: 'Master complex topics with comprehensive subject modules. Access curated content, practice problems, and expert explanations.',
                gradient: 'from-indigo-500 to-blue-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />,
                title: 'Learning Challenges',
                description: 'Participate in daily and weekly challenges to test your knowledge. Compete with peers and earn achievements as you progress.',
                gradient: 'from-purple-500 to-pink-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />,
                title: 'Real-Time Progress',
                description: 'Monitor your learning journey with live dashboards. See your study streaks, completion rates, and achievement milestones.',
                gradient: 'from-pink-500 to-red-500'
              },
              {
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
                title: 'Smart Scheduling',
                description: 'AI-powered study scheduler that optimizes your learning time. Get reminders and suggestions based on your availability and goals.',
                gradient: 'from-orange-500 to-yellow-500'
              }
            ].map((feature, index) => (
              <div 
                key={index}
                className={`group relative p-8 ${isDarkMode ? 'bg-gradient-to-br from-white/5 to-white/[0.02] border-white/10' : 'bg-gradient-to-br from-black/5 to-black/[0.02] border-black/10'} border rounded-2xl hover:border-purple-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10 hover:-translate-y-1 animate-scaleIn`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className={`w-14 h-14 bg-gradient-to-br ${feature.gradient} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg`}>
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {feature.icon}
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-3 text-theme-primary">{feature.title}</h3>
                <p className="text-theme-secondary leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className={`relative py-20 px-6 ${isDarkMode ? 'bg-gradient-to-b from-transparent via-purple-950/20 to-transparent' : 'bg-gradient-to-b from-transparent via-purple-50 to-transparent'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className={`${isDarkMode ? 'bg-gradient-to-r from-white to-gray-400' : 'bg-gradient-to-r from-gray-800 to-gray-600'} bg-clip-text text-transparent`}>
                How It
              </span>
              {' '}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Works
              </span>
            </h2>
            <p className="text-theme-secondary text-lg">Get started in three simple steps</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              {
                step: '01',
                title: 'Choose Your Role',
                description: 'Select whether you\'re a University, College, HOD, Faculty, or Student. Each role gets a customized dashboard and features.',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              },
              {
                step: '02',
                title: 'Set Your Goals',
                description: 'Tell us about your learning objectives, interests, and preferences. Our AI will create a personalized learning path just for you.',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              },
              {
                step: '03',
                title: 'Start Learning',
                description: 'Access adaptive study materials, join forums, take challenges, and track your progress. Watch your performance improve over time.',
                icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              }
            ].map((item, index) => (
              <div key={index} className="relative text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-2xl mb-6 shadow-xl shadow-purple-500/50">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {item.icon}
                  </svg>
                </div>
                <div className="text-5xl font-bold text-purple-500/20 mb-4">{item.step}</div>
                <h3 className="text-2xl font-bold text-theme-primary mb-4">{item.title}</h3>
                <p className="text-theme-secondary leading-relaxed">{item.description}</p>
                {index < 2 && (
                  <div className="hidden md:block absolute top-10 -right-6 w-12 h-0.5 bg-gradient-to-r from-purple-500 to-transparent"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="relative p-12 bg-gradient-to-br from-purple-600/20 to-cyan-600/20 border border-purple-500/30 rounded-3xl backdrop-blur-sm">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 to-cyan-600/10 rounded-3xl blur-xl"></div>
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                <span className={`${isDarkMode ? 'bg-gradient-to-r from-white to-gray-300' : 'bg-gradient-to-r from-gray-800 to-gray-600'} bg-clip-text text-transparent`}>
                  Ready to Transform Your Learning?
                </span>
              </h2>
              <p className="text-xl text-theme-secondary mb-8">
                Join thousands of students and institutions already achieving their goals with AI-powered education.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link 
                  to="/register" 
                  className="px-10 py-4 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-lg font-bold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all hover:scale-105"
                >
                  Get Started 
                </Link>
                <Link 
                  to="/login" 
                  className={`px-10 py-4 ${isDarkMode ? 'bg-white/10 border-white/20 hover:bg-white/20' : 'bg-black/10 border-black/20 hover:bg-black/20'} backdrop-blur-sm border-2 rounded-lg font-bold text-lg transition-all`}
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-theme-primary py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                 <img src={logoImage} alt="EduLab Logo" className="w-8 h-8 rounded-lg object-cover" />
                <span className="text-xl font-bold">EduLab</span>
              </div>
              <p className="text-theme-secondary text-sm">Empowering education with AI-driven learning solutions.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Platform</h4>
              <ul className="space-y-2 text-theme-secondary text-sm">
                <li><a href="#" className="hover:text-theme-primary transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Resources</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">API</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-theme-secondary text-sm">
                <li><a href="#" className="hover:text-theme-primary transition-colors">About</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-theme-secondary text-sm">
                <li><a href="#" className="hover:text-theme-primary transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-theme-primary transition-colors">Terms</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-theme-primary pt-8 text-center text-theme-secondary text-sm">
            <p>Built with ❤️ for education.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
