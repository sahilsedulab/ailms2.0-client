import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../api/authApi';
import logoImage from '../assets/image.png';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';

const Login = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await login(email, password);
      
      console.log('Login result:', result);
      
      if (result.success) {
        setIsSuccess(true);
        setModalMessage(result.message || 'Login successful! Welcome back.');
        setShowModal(true);
        
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      } else {
        setIsSuccess(false);
        // Show specific error message based on rejection or pending status
        const errorMsg = (result.error || '').toLowerCase();
        console.log('Error message (lowercase):', errorMsg);
        
        if (errorMsg.includes('reject')) {
          console.log('Detected rejection!');
          setModalMessage(`❌ ${result.error}`);
        } else if (errorMsg.includes('pending approval') || errorMsg.includes('account disabled')) {
          console.log('Detected pending approval');
          setModalMessage('⏳ Your account is pending approval. Please wait for your manager to approve your registration. You will receive an email once approved.');
        } else {
          console.log('Generic error');
          setModalMessage(result.error || 'Login failed. Please check your credentials.');
        }
        setShowModal(true);
      }
    } catch (error) {
      setIsSuccess(false);
      setModalMessage('An unexpected error occurred. Please try again.');
      setShowModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Modal */}
      {showModal && (
        <div className={`fixed inset-0 ${isDarkMode ? 'bg-black/80' : 'bg-white/80'} backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn`}>
          <div className={`${isDarkMode ? 'bg-gradient-to-br from-gray-900 to-black border-gray-800' : 'bg-gradient-to-br from-gray-100 to-white border-gray-200'} border rounded-2xl p-8 max-w-lg w-full shadow-2xl animate-scaleIn`}>
            <div className="text-center">
              <div className={`w-16 h-16 bg-gradient-to-r ${isSuccess ? 'from-green-500 to-emerald-500' : modalMessage.includes('pending approval') ? 'from-yellow-500 to-orange-500' : 'from-red-500 to-pink-500'} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isSuccess ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  ) : modalMessage.includes('pending approval') ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  )}
                </svg>
              </div>
              <h3 className="text-xl font-bold text-theme-primary mb-2">
                {isSuccess ? 'Login Successful!' : modalMessage.includes('reject') ? 'Account Rejected' : modalMessage.includes('pending approval') ? 'Account Pending Approval' : 'Login Failed'}
              </h3>
              <p className="text-gray-300 mb-6 text-sm leading-relaxed">{modalMessage}</p>
              
              {!isSuccess && modalMessage.includes('reject') && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 text-left">
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div className="flex-1">
                      <h4 className="text-red-400 font-semibold mb-2">What should I do?</h4>
                      <ul className="text-gray-400 text-xs space-y-1.5">
                        <li className="flex items-start gap-2">
                          <span className="text-red-400 mt-0.5">•</span>
                          <span>Contact your administrator to understand the reason for rejection</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-400 mt-0.5">•</span>
                          <span>You may need to register again with correct information</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-400 mt-0.5">•</span>
                          <span>Ensure all your details are accurate before re-registering</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
              {!isSuccess && modalMessage.includes('pending approval') && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 text-left">
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="flex-1">
                      <h4 className="text-yellow-400 font-semibold mb-2">Why can't I login?</h4>
                      <ul className="text-gray-400 text-xs space-y-1.5">
                        <li className="flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          <span>Your account is awaiting approval</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          <span>You will receive an email once your account is approved</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          <span>Please contact your admin if this is taking too long</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowModal(false)}
                  className={`flex-1 px-8 py-3 bg-gradient-to-r ${isSuccess ? 'from-green-600 to-emerald-600' : modalMessage.includes('pending approval') ? 'from-yellow-600 to-orange-600' : 'from-red-600 to-pink-600'} text-white font-semibold rounded-xl hover:shadow-lg transition-all`}
                >
                  {modalMessage.includes('pending approval') ? 'I Understand' : 'Close'}
                </button>
                {!isSuccess && modalMessage.includes('reject') && (
                  <Link
                    to="/register"
                    className="flex-1 px-8 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all text-center"
                  >
                    Register Again
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    <div className="min-h-screen bg-theme-primary text-theme-primary overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-20 left-10 w-72 h-72 ${isDarkMode ? 'bg-purple-600/20' : 'bg-purple-600/8'} rounded-full blur-3xl animate-pulse`}></div>
        <div className={`absolute top-40 right-10 w-72 h-72 ${isDarkMode ? 'bg-cyan-600/20' : 'bg-cyan-600/8'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
        <div className={`absolute -bottom-8 left-1/2 w-72 h-72 ${isDarkMode ? 'bg-blue-600/10' : 'bg-blue-600/6'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Header */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-effect-theme backdrop-blur-lg border-b border-theme-primary">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 animate-slideInLeft hover:scale-105 transition-transform">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-xl blur opacity-75"></div>
              <div className="relative rounded-xl overflow-hidden">
                <img src={logoImage} alt="EduLab Logo" className="w-12 h-12 object-cover" />
              </div>
            </div>
            <div>
              <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                EduLab
              </span>
              <span className="text-xs block text-gray-400 font-medium">AI-Powered Learning</span>
            </div>
          </Link>
          
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link 
              to="/" 
              className={`group flex items-center gap-2 px-6 py-2.5 text-theme-secondary hover:text-theme-primary font-semibold ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'} rounded-xl transition-all duration-300 animate-slideInRight`}
            >
            <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Home
          </Link>
          </div>
        </div>
      </nav>

      <div className="relative flex items-center justify-center p-8 min-h-[calc(100vh-80px)]" style={{ paddingTop: '120px' }}>
        <div className="w-full max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-8 items-center animate-scaleIn">
            {/* Left Side - Illustration */}
            <div className="hidden lg:flex flex-col items-center justify-center bg-gradient-to-br from-purple-600/20 to-cyan-600/20 backdrop-blur-sm rounded-3xl p-12 border border-purple-500/30 shadow-2xl">
              <div className="relative w-full max-w-md">
                <div className="absolute top-10 left-10 w-32 h-32 border-4 border-purple-500/20 rounded-full"></div>
                <div className="absolute top-20 left-20 w-24 h-24 border-4 border-cyan-500/30 rounded-full"></div>
                
                <div className="relative z-10 text-center">
                  <div className="w-64 h-64 mx-auto mb-8 relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full animate-pulse opacity-20"></div>
                    <svg className="w-full h-full relative z-10" viewBox="0 0 200 200" fill="none">
                      <path d="M100 40 L40 60 L100 80 L160 60 Z" fill="#A78BFA" className="animate-float"/>
                      <rect x="155" y="60" width="8" height="50" fill="#A78BFA"/>
                      <circle cx="159" cy="115" r="8" fill="#22D3EE"/>
                      <rect x="70" y="100" width="60" height="70" rx="4" fill="#8B5CF6" className="animate-float" style={{ animationDelay: '0.5s' }}/>
                      <rect x="75" y="105" width="50" height="3" fill="#A78BFA"/>
                      <rect x="75" y="115" width="50" height="3" fill="#A78BFA"/>
                      <rect x="75" y="125" width="50" height="3" fill="#A78BFA"/>
                      <circle cx="30" cy="50" r="3" fill="#22D3EE" className="animate-pulse"/>
                      <circle cx="170" cy="100" r="3" fill="#22D3EE" className="animate-pulse" style={{ animationDelay: '0.3s' }}/>
                      <circle cx="50" cy="150" r="3" fill="#22D3EE" className="animate-pulse" style={{ animationDelay: '0.6s' }}/>
                    </svg>
                  </div>
                  
                  <h2 className="text-3xl font-bold text-theme-primary mb-4">Welcome Back!</h2>
                  <p className="text-theme-secondary text-lg">Sign in to access your dashboard and manage your learning journey</p>
                  
                  <div className="mt-8 space-y-3">
                    <div className="flex items-center gap-3 text-gray-300">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>Secure Login</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-300">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>Quick Access</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-300">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>24/7 Available</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] backdrop-blur-sm rounded-3xl p-10 shadow-2xl border border-white/10">
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/50">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                </div>
                <h1 className="text-4xl font-extrabold text-theme-primary mb-2">
                  Sign In
                </h1>
                <p className="text-gray-400 text-lg">Enter your credentials to continue</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                    <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Email Address <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="your.email@example.com"
                    className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
                  />
                </div>

                <div>
                  <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                    <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Password <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full px-4 py-4 pr-12 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-400 transition-colors"
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 text-purple-600 bg-white/5 border-gray-600 rounded focus:ring-purple-500" />
                    <span className="text-sm text-gray-400">Remember me</span>
                  </label>
                  <a href="#" className="text-sm text-purple-400 hover:text-purple-300 font-semibold">
                    Forgot Password?
                  </a>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="group relative w-full py-5 px-8 bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-bold rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {isLoading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Signing In...
                      </>
                    ) : (
                      <>
                        Sign In
                        <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                      </>
                    )}
                  </span>
                </button>

                <p className="text-center text-sm text-gray-400 mt-6">
                  Don't have an account?{' '}
                  <Link to="/register" className="text-purple-400 hover:text-purple-300 font-semibold">
                    Register here
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default Login;
