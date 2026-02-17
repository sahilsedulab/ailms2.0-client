import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { countryCodes, type CountryCode } from '../utils/countryCodes';
import logoImage from '../assets/image.png';
import { registerParent } from '../api/parentApi';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import ValidationError from '../components/ValidationError';
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateFullName,
  validateMobileNumber
} from '../utils/validationUtils';

interface ParentFormData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  mobileNumber: string;
}

const ParentRegister = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(countryCodes[2]); // Default to India
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [countrySearchQuery, setCountrySearchQuery] = useState('');
  const [formData, setFormData] = useState<ParentFormData>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    mobileNumber: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Close country dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showCountryDropdown && !target.closest('.country-selector')) {
        setShowCountryDropdown(false);
        setCountrySearchQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showCountryDropdown]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));

    // Validate on blur
    let error = '';
    switch (name) {
      case 'fullName':
        error = validateFullName(value) || '';
        break;
      case 'email':
        error = validateEmail(value) || '';
        break;
      case 'mobileNumber':
        error = validateMobileNumber(value) || '';
        break;
      case 'password':
        error = validatePassword(value) || '';
        break;
      case 'confirmPassword':
        error = validateConfirmPassword(formData.password, value) || '';
        break;
    }

    if (error) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const errors: Record<string, string> = {};
    
    const fullNameError = validateFullName(formData.fullName);
    if (fullNameError) errors.fullName = fullNameError;
    
    const emailError = validateEmail(formData.email);
    if (emailError) errors.email = emailError;
    
    const mobileError = validateMobileNumber(formData.mobileNumber);
    if (mobileError) errors.mobileNumber = mobileError;
    
    const passwordError = validatePassword(formData.password);
    if (passwordError) errors.password = passwordError;
    
    const confirmPasswordError = validateConfirmPassword(formData.password, formData.confirmPassword);
    if (confirmPasswordError) errors.confirmPassword = confirmPasswordError;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setTouched({
        fullName: true,
        email: true,
        mobileNumber: true,
        password: true,
        confirmPassword: true
      });
      return;
    }

    setIsLoading(true);

    try {
      const registrationData = {
        fullname: formData.fullName,
        email: formData.email,
        mobileNumber: `${selectedCountry.dialCode}${formData.mobileNumber}`,
        password: formData.password
      };
      
      const response = await registerParent(registrationData);
      
      if (response.success) {
        setIsSuccess(true);
        setModalMessage(response.message || 'Registration successful! You can now login and add your children from the dashboard.');
        setShowModal(true);
        setIsLoading(false);
        
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setIsSuccess(false);
        setModalMessage(response.error || 'Registration failed. Please try again.');
        setShowModal(true);
        setIsLoading(false);
      }
      
    } catch (error: any) {
      setIsSuccess(false);
      setModalMessage('An unexpected error occurred. Please try again.');
      setShowModal(true);
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Modal */}
      {showModal && (
        <div className={`fixed inset-0 ${isDarkMode ? 'bg-black/80' : 'bg-white/80'} backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn`}>
          <div className={`glass-effect-theme rounded-2xl p-8 max-w-lg w-full shadow-2xl animate-scaleIn border-theme-primary`}>
            <div className="text-center">
              <div className={`w-16 h-16 bg-gradient-to-r ${isSuccess ? 'from-green-500 to-emerald-500' : 'from-red-500 to-pink-500'} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isSuccess ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  )}
                </svg>
              </div>
              <h3 className="text-xl font-bold text-theme-primary mb-2">{isSuccess ? 'Registration Successful!' : 'Registration Failed'}</h3>
              <p className="text-theme-secondary mb-6 text-sm leading-relaxed">{modalMessage}</p>
              
              <button
                onClick={() => setShowModal(false)}
                className={`px-8 py-3 bg-gradient-to-r ${isSuccess ? 'from-green-600 to-emerald-600' : 'from-red-600 to-pink-600'} text-white font-semibold rounded-xl hover:shadow-lg transition-all`}
              >
                {isSuccess ? 'Go to Login' : 'Close'}
              </button>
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
                <span className="text-xs block text-theme-secondary font-medium">AI-Powered Learning</span>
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

        <div className="relative py-8 px-4 md:px-8">
          <div className="w-full max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-8 items-start animate-scaleIn">
              {/* Left Side - Illustration */}
              <div className={`hidden lg:flex flex-col items-center justify-center ${isDarkMode ? 'bg-gradient-to-br from-pink-600/20 to-rose-600/20' : 'bg-gradient-to-br from-pink-600/10 to-rose-600/10'} backdrop-blur-sm rounded-3xl p-12 border ${isDarkMode ? 'border-pink-500/30' : 'border-pink-500/20'} shadow-2xl sticky top-24 self-start`}>
                <div className="relative w-full max-w-md">
                  <div className={`absolute top-10 left-10 w-32 h-32 border-4 ${isDarkMode ? 'border-pink-500/20' : 'border-pink-500/30'} rounded-full`}></div>
                  <div className={`absolute top-20 left-20 w-24 h-24 border-4 ${isDarkMode ? 'border-rose-500/30' : 'border-rose-500/40'} rounded-full`}></div>
                  
                  <div className="relative z-10 text-center">
                    <div className="w-64 h-64 mx-auto mb-8 relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-rose-500 rounded-full animate-pulse opacity-20"></div>
                      <svg className="w-full h-full relative z-10" viewBox="0 0 200 200" fill="none">
                        {/* Parent and Child Icon */}
                        <circle cx="80" cy="60" r="20" fill="#EC4899" className="animate-float"/>
                        <path d="M50 100 Q80 90 110 100 L110 130 L50 130 Z" fill="#EC4899" className="animate-float" style={{ animationDelay: '0.2s' }}/>
                        
                        <circle cx="130" cy="80" r="15" fill="#F472B6" className="animate-float" style={{ animationDelay: '0.3s' }}/>
                        <path d="M110 110 Q130 105 150 110 L150 135 L110 135 Z" fill="#F472B6" className="animate-float" style={{ animationDelay: '0.5s' }}/>
                        
                        {/* Heart */}
                        <path d="M100 160 L90 150 Q85 145 85 140 Q85 135 90 130 Q95 125 100 130 Q105 125 110 130 Q115 135 115 140 Q115 145 110 150 Z" fill="#FB7185" className="animate-pulse"/>
                        
                        {/* Stars */}
                        <circle cx="30" cy="50" r="3" fill="#FBBF24" className="animate-pulse"/>
                        <circle cx="170" cy="100" r="3" fill="#FBBF24" className="animate-pulse" style={{ animationDelay: '0.3s' }}/>
                        <circle cx="50" cy="150" r="3" fill="#FBBF24" className="animate-pulse" style={{ animationDelay: '0.6s' }}/>
                      </svg>
                    </div>
                    
                    <h2 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'} mb-4`}>Parent Registration</h2>
                    <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'} text-lg`}>Create your account and add your children from the dashboard</p>
                    
                    <div className="mt-8 space-y-3">
                      <div className={`flex items-center gap-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span>Register & Login Instantly</span>
                      </div>
                      <div className={`flex items-center gap-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span>Add Children from Dashboard</span>
                      </div>
                      <div className={`flex items-center gap-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span>Track After Approval</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side - Form */}
              <div className={`glass-effect-theme rounded-3xl shadow-2xl border border-theme-primary p-6 md:p-8 animate-scaleIn`}>
                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-500 rounded-2xl flex items-center justify-center shadow-lg">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent">
                        Parent Registration
                      </h2>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Create your parent account</p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Full Name */}
                  <div className="relative">
                    <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
                      <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      Full Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      required
                      placeholder="e.g., John Doe"
                      className={`w-full px-4 py-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium ${
                        fieldErrors.fullName && touched.fullName
                          ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
                          : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white placeholder-gray-500' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 placeholder-gray-500'
                      }`}
                    />
                    <ValidationError message={fieldErrors.fullName} show={touched.fullName} />
                  </div>

                  {/* Email */}
                  <div className="relative">
                    <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
                      <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      Email Address <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      required
                      placeholder="parent@example.com"
                      className={`w-full px-4 py-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium ${
                        fieldErrors.email && touched.email
                          ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
                          : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white placeholder-gray-500' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 placeholder-gray-500'
                      }`}
                    />
                    <ValidationError message={fieldErrors.email} show={touched.email} />
                  </div>

                  {/* Mobile Number */}
                  <div className="relative">
                    <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
                      <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      Mobile Number <span className="text-red-400">*</span>
                    </label>
                    <div className="flex gap-2 w-full">
                      {/* Country Code Selector */}
                      <div className="relative country-selector">
                        <button
                          type="button"
                          onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                          className={`flex items-center gap-2 px-3 py-4 rounded-xl focus:outline-none transition-all font-medium whitespace-nowrap ${isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900'}`}
                        >
                          <span className="text-2xl">{selectedCountry.flag}</span>
                          <span className="text-sm">{selectedCountry.dialCode}</span>
                          <svg className={`w-4 h-4 transition-transform ${showCountryDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {/* Country Dropdown */}
                        {showCountryDropdown && (
                          <div className={`absolute top-full left-0 mt-2 w-80 rounded-xl shadow-2xl z-50 max-h-96 overflow-hidden flex flex-col border-2 ${isDarkMode ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-300'}`}>
                            {/* Search Input */}
                            <div className={`p-3 border-b sticky top-0 ${isDarkMode ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-300'}`}>
                              <input
                                type="text"
                                placeholder="Search country..."
                                value={countrySearchQuery}
                                onChange={(e) => setCountrySearchQuery(e.target.value)}
                                className={`w-full px-3 py-2 rounded-lg focus:outline-none text-sm ${isDarkMode ? 'bg-white/5 border border-white/10 focus:border-pink-500 text-white placeholder-gray-500' : 'bg-gray-100 border border-gray-300 focus:border-pink-500 text-gray-900 placeholder-gray-500'}`}
                                onClick={(e) => e.stopPropagation()}
                              />
                            </div>
                            
                            {/* Country List */}
                            <div className="overflow-y-auto">
                              {countryCodes
                                .filter(country => 
                                  country.name.toLowerCase().includes(countrySearchQuery.toLowerCase()) ||
                                  country.dialCode.includes(countrySearchQuery) ||
                                  country.code.toLowerCase().includes(countrySearchQuery.toLowerCase())
                                )
                                .map((country) => (
                                  <button
                                    key={country.code}
                                    type="button"
                                    onClick={() => {
                                      setSelectedCountry(country);
                                      setShowCountryDropdown(false);
                                      setCountrySearchQuery('');
                                    }}
                                    className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left ${isDarkMode ? `hover:bg-white/5 ${selectedCountry.code === country.code ? 'bg-pink-500/20' : ''}` : `hover:bg-gray-100 ${selectedCountry.code === country.code ? 'bg-pink-100' : ''}`}`}
                                  >
                                    <span className="text-2xl">{country.flag}</span>
                                    <div className="flex-1 min-w-0">
                                      <div className={`text-sm font-medium truncate ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{country.name}</div>
                                      <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{country.code}</div>
                                    </div>
                                    <span className={`text-sm font-semibold ${isDarkMode ? 'text-pink-400' : 'text-pink-600'}`}>{country.dialCode}</span>
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <input
                        type="tel"
                        name="mobileNumber"
                        value={formData.mobileNumber}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        required
                        placeholder="1234567890"
                        pattern="[0-9]{10}"
                        className={`flex-1 px-4 py-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium ${
                          fieldErrors.mobileNumber && touched.mobileNumber
                            ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
                            : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white placeholder-gray-500' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 placeholder-gray-500'
                        }`}
                      />
                    </div>
                    <ValidationError message={fieldErrors.mobileNumber} show={touched.mobileNumber} />
                  </div>

                  {/* Password */}
                  <div className="relative">
                    <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
                      <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      Password <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        required
                        placeholder="Enter your password"
                        className={`w-full px-4 py-4 pr-12 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium ${
                          fieldErrors.password && touched.password
                            ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
                            : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white placeholder-gray-500' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 placeholder-gray-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {showPassword ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          )}
                        </svg>
                      </button>
                    </div>
                    <ValidationError message={fieldErrors.password} show={touched.password} />
                  </div>

                  {/* Confirm Password */}
                  <div className="relative">
                    <label className={`block mb-2 text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'} flex items-center gap-2`}>
                      <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      Confirm Password <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        required
                        placeholder="Confirm your password"
                        className={`w-full px-4 py-4 pr-12 rounded-xl focus:outline-none focus:ring-4 focus:ring-pink-500/20 transition-all font-medium ${
                          fieldErrors.confirmPassword && touched.confirmPassword
                            ? isDarkMode ? 'bg-red-500/10 border-2 border-red-500' : 'bg-red-50 border-2 border-red-500'
                            : isDarkMode ? 'bg-white/5 border-2 border-white/10 hover:border-white/20 focus:border-pink-500 text-white placeholder-gray-500' : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400 focus:border-pink-500 text-gray-900 placeholder-gray-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {showConfirmPassword ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          )}
                        </svg>
                      </button>
                    </div>
                    <ValidationError message={fieldErrors.confirmPassword} show={touched.confirmPassword} />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold rounded-xl hover:from-pink-700 hover:to-rose-700 focus:outline-none focus:ring-4 focus:ring-pink-500/50 transition-all shadow-lg hover:shadow-pink-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                        </svg>
                        Create Parent Account
                      </>
                    )}
                  </button>

                  {/* Login Link */}
                  <div className="text-center pt-4">
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      Already have an account?{' '}
                      <Link to="/login" className={`font-semibold transition-colors ${isDarkMode ? 'text-pink-400 hover:text-pink-300' : 'text-pink-600 hover:text-pink-700'}`}>
                        Login here
                      </Link>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ParentRegister;
