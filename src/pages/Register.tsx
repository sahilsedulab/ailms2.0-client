import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup } from '../api/authApi';
import {
  getUniversities,
  getUniversitiesWithoutAdmin,
  getCollegesByUniversity,
  getCollegesByUniversityWithoutAdmin,
  getDepartmentsByCollege
} from '../api/organizationApi';
import { getCoursesByDepartment } from '../api/courseApi';
import type {
  University,
  College,
  Department
} from '../api/organizationApi';
import type { Course } from '../api/courseApi';
import { countryCodes, type CountryCode } from '../utils/countryCodes';
import logoImage from '../assets/image.png';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
// import ValidationError from '../components/ValidationError'; // Unused import
import LogoUpload from '../components/LogoUpload';
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateFullName,
  validateMobileNumber,
  validateUniversityName,
  // validateDropdownSelection // Unused import
} from '../utils/validationUtils';

type UserRole = 'university' | 'college' | 'hod' | 'faculty' | 'student' | 'parent' | null;

interface FormData {
  universityName?: string;
  collegeName?: string;
  selectedUniversity?: string;
  selectedCollege?: string;
  selectedDepartment?: string;
  selectedCourse?: string;
  selectedSubject?: string;
  selectedYear?: string;
  selectedSemester?: string;
  selectedDivision?: string;
  fullName: string;
  adminEmail: string;
  password: string;
  confirmPassword: string;
  mobileNumber: string;
  logoFile?: File | null;
  logoPreview?: string | null;
}

const Register = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [selectedRole, setSelectedRole] = useState<UserRole>(null);
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(countryCodes[2]); // Default to India
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [countrySearchQuery, setCountrySearchQuery] = useState('');
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    adminEmail: '',
    password: '',
    confirmPassword: '',
    mobileNumber: '',
    logoFile: null,
    logoPreview: null
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showUniversityDropdown, setShowUniversityDropdown] = useState(false);
  const [universitySearchQuery, setUniversitySearchQuery] = useState('');
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [collegeSearchQuery, setCollegeSearchQuery] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});


  // Close university dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showUniversityDropdown && !target.closest('.university-selector')) {
        setShowUniversityDropdown(false);
        setUniversitySearchQuery('');
      }
      if (showCollegeDropdown && !target.closest('.college-selector')) {
        setShowCollegeDropdown(false);
        setCollegeSearchQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUniversityDropdown, showCollegeDropdown]);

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
  const [modalMessage, setModalMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [universityNameError, setUniversityNameError] = useState('');

  // Dynamic data from API
  const [universities, setUniversities] = useState<University[]>([]);
  const [universitiesWithoutAdmin, setUniversitiesWithoutAdmin] = useState<University[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [collegesWithoutAdmin, setCollegesWithoutAdmin] = useState<College[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

  // Fetch universities on component mount
  useEffect(() => {
    const fetchUniversities = async () => {
      setLoadingData(true);
      const data = await getUniversities();
      setUniversities(data);

      // Also fetch universities without admin for the university registration form
      const dataWithoutAdmin = await getUniversitiesWithoutAdmin();
      setUniversitiesWithoutAdmin(dataWithoutAdmin);

      setLoadingData(false);
    };
    fetchUniversities();
  }, []);

  // Fetch colleges when university is selected
  useEffect(() => {
    const fetchColleges = async () => {
      if (formData.selectedUniversity) {
        setLoadingData(true);

        // Fetch all colleges
        const allColleges = await getCollegesByUniversity(formData.selectedUniversity);
        setColleges(allColleges);

        // Fetch colleges without admin
        const dataWithoutAdmin = await getCollegesByUniversityWithoutAdmin(formData.selectedUniversity);
        setCollegesWithoutAdmin(dataWithoutAdmin);

        setLoadingData(false);
        // Reset dependent fields
        setFormData(prev => ({
          ...prev,
          selectedCollege: '',
          selectedDepartment: '',
          selectedSubject: ''
        }));
        setDepartments([]);
      }
    };
    fetchColleges();
  }, [formData.selectedUniversity]);

  // Fetch departments when college is selected
  useEffect(() => {
    const fetchDepartments = async () => {
      if (formData.selectedCollege) {
        setLoadingData(true);
        const result = await getDepartmentsByCollege(formData.selectedCollege);
        setDepartments(result.departments);
        setLoadingData(false);
        // Reset dependent fields
        setFormData(prev => ({
          ...prev,
          selectedDepartment: '',
          selectedCourse: ''
        }));
      }
    };
    fetchDepartments();
  }, [formData.selectedCollege]);

  // Fetch courses when department is selected
  useEffect(() => {
    const fetchCourses = async () => {
      if (formData.selectedDepartment) {
        setLoadingData(true);
        try {
          const result = await getCoursesByDepartment(formData.selectedDepartment, true);
          console.log('Courses fetch result:', result);
          if (result.success && result.courses) {
            setCourses(result.courses);
          } else {
            console.warn('No courses found or API error:', result.error);
            setCourses([]);
          }
        } catch (error) {
          console.error('Error fetching courses:', error);
          setCourses([]);
        }
        setLoadingData(false);
        // Reset course selection
        setFormData(prev => ({
          ...prev,
          selectedCourse: ''
        }));
      }
    };
    fetchCourses();
  }, [formData.selectedDepartment]);



  const getSemesters = (year: string) => {
    const yearNum = parseInt(year);
    if (yearNum === 1) return ['Semester 1', 'Semester 2'];
    if (yearNum === 2) return ['Semester 3', 'Semester 4'];
    if (yearNum === 3) return ['Semester 5', 'Semester 6'];
    if (yearNum === 4) return ['Semester 7', 'Semester 8'];
    return [];
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Full Name
    const fullNameError = validateFullName(formData.fullName);
    if (fullNameError) newErrors.fullName = fullNameError;

    // Email
    const emailError = validateEmail(formData.adminEmail);
    if (emailError) newErrors.adminEmail = emailError;

    // Mobile Number
    const mobileError = validateMobileNumber(formData.mobileNumber);
    if (mobileError) newErrors.mobileNumber = mobileError;

    // Password
    const passwordError = validatePassword(formData.password);
    if (passwordError) newErrors.password = passwordError;

    // Confirm Password
    const confirmPasswordError = validateConfirmPassword(formData.password, formData.confirmPassword);
    if (confirmPasswordError) newErrors.confirmPassword = confirmPasswordError;

    // Role-based validation
    if (selectedRole === "university" && !formData.universityName?.trim()) {
      newErrors.universityName = "University name is required";
    } else if (selectedRole === "university" && formData.universityName) {
      const univError = validateUniversityName(formData.universityName);
      if (univError) newErrors.universityName = univError;
    }

    if (selectedRole === "college" && !formData.selectedUniversity) {
      newErrors.selectedUniversity = "Please select a university";
    }

    if (
      (selectedRole === "hod" ||
        selectedRole === "faculty" ||
        selectedRole === "student") &&
      !formData.selectedUniversity
    ) {
      newErrors.selectedUniversity = "Please select a university";
    }

    if (
      (selectedRole === "college" ||
        selectedRole === "hod" ||
        selectedRole === "faculty" ||
        selectedRole === "student") &&
      !formData.selectedCollege
    ) {
      newErrors.selectedCollege = "Please select a college";
    }

    if (
      (selectedRole === "hod" ||
        selectedRole === "faculty" ||
        selectedRole === "student") &&
      !formData.selectedDepartment
    ) {
      newErrors.selectedDepartment = "Please select a department";
    }

    if ((selectedRole === "faculty" || selectedRole === "student") && !formData.selectedCourse) {
      newErrors.selectedCourse = "Please select a course";
    }

    if (selectedRole === "student") {
      if (!formData.selectedYear) {
        newErrors.selectedYear = "Please select a year";
      }
      if (!formData.selectedSemester) {
        newErrors.selectedSemester = "Please select a semester";
      }
      if (!formData.selectedDivision) {
        newErrors.selectedDivision = "Please select a division";
      }
    }

    setErrors(newErrors);
    setTouched({
      fullName: true,
      adminEmail: true,
      mobileNumber: true,
      password: true,
      confirmPassword: true,
      universityName: true,
      selectedUniversity: true,
      selectedCollege: true,
      selectedDepartment: true,
      selectedCourse: true,
      selectedYear: true,
      selectedSemester: true,
      selectedDivision: true
    });

    return Object.keys(newErrors).length === 0;
  };



  const handleRoleSelect = (role: UserRole) => {
    if (role === 'parent') {
      navigate('/parent-register');
    } else {
      setSelectedRole(role);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { // Unused function
    // const { name, value } = e.target;
    // setTouched(prev => ({
    //   ...prev,
    //   [name]: true
    // }));

    // // Validate on blur
    // let error = '';
    // switch (name) {
    //   case 'fullName':
    //     error = validateFullName(value) || '';
    //     break;
    //   case 'adminEmail':
    //     error = validateEmail(value) || '';
    //     break;
    //   case 'mobileNumber':
    //     error = validateMobileNumber(value) || '';
    //     break;
    //   case 'password':
    //     error = validatePassword(value) || '';
    //     break;
    //   case 'confirmPassword':
    //     error = validateConfirmPassword(formData.password, value) || '';
    //     break;
    //   case 'universityName':
    //     error = validateUniversityName(value) || '';
    //     break;
    // }

    // if (error) {
    //   setErrors(prev => ({
    //     ...prev,
    //     [name]: error
    //   }));
    // }
  // };

  const handleLogoChange = (file: File | null, preview: string | null) => {
    setFormData(prev => ({
      ...prev,
      logoFile: file,
      logoPreview: preview
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;


    if (formData.password !== formData.confirmPassword) {
      setIsSuccess(false);
      setModalMessage('Passwords do not match!');
      setShowModal(true);
      return;
    }

    if (!selectedRole) {
      setIsSuccess(false);
      setModalMessage('Please select a role first.');
      setShowModal(true);
      return;
    }

    // Check for duplicate university name before submitting
    if (selectedRole === 'university' && universityNameError) {
      setIsSuccess(false);
      setModalMessage(universityNameError);
      setShowModal(true);
      return;
    }

    setIsLoading(true);

    try {
      // Combine country code with mobile number for storage
      const formDataWithCountryCode = {
        ...formData,
        mobileNumber: `${selectedCountry.dialCode}${formData.mobileNumber}`
      };

      const result = await signup(selectedRole, formDataWithCountryCode);

      if (result.success) {
        setIsSuccess(true);

        // Check if approval is needed
        const needsApproval = result.data?.needsApproval !== false;

        if (needsApproval) {
          setModalMessage(
            result.message ||
            `Registration successful! Your account has been created and is pending approval. You will be able to login once your ${selectedRole === 'university' ? 'Super Admin' :
              selectedRole === 'college' ? 'University Admin' :
                selectedRole === 'hod' ? 'College Admin' :
                  'HOD'
            } approves your registration.`
          );
        } else {
          setModalMessage(result.message || 'Registration successful! You can now login.');
        }

        setShowModal(true);

        setTimeout(() => {
          navigate('/login');
        }, needsApproval ? 4000 : 2000);
      } else {
        setIsSuccess(false);
        // Check if it's an admin conflict error
        if (result.error?.includes('already has an admin')) {
          setModalMessage(`⚠️ ${result.error}\n\nPlease contact the existing admin or choose a different ${selectedRole === 'university' ? 'university' : 'college'}.`);
        }
        // Check if it's a duplicate university name error
        else if (result.error?.includes('university with this name already exists') || result.error?.includes('University name already exists')) {
          setModalMessage(`⚠️ This university name is already registered.\n\nPlease use a different university name or contact support if you believe this is an error.`);
          setUniversityNameError('This university name is already taken');
        }
        // Check if it's a HOD conflict error
        else if (result.error?.includes('already has a Head of Department') || result.error?.includes('department already has a HOD')) {
          setModalMessage(`⚠️ ${result.error}\n\nOnly one Head of Department (HOD) is allowed per department. Please contact the existing HOD or choose a different department.`);
        }
        else {
          setModalMessage(result.error || 'Registration failed. Please try again.');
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

  const handleBack = () => {
    setSelectedRole(null);
    setFormData({
      fullName: '',
      adminEmail: '',
      password: '',
      confirmPassword: '',
      mobileNumber: ''
    });
  };

  const roles = [
    {
      id: 'university',
      title: 'University',
      description: 'Register your university',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      ),
      gradient: 'from-indigo-500 to-purple-500'
    },
    {
      id: 'college',
      title: 'College',
      description: 'College Admin Registration',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      ),
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      id: 'hod',
      title: 'HOD',
      description: 'Head of Department',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      ),
      gradient: 'from-pink-500 to-red-500'
    },
    {
      id: 'faculty',
      title: 'Faculty',
      description: 'Teaching staff member',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      ),
      gradient: 'from-orange-500 to-yellow-500'
    },
    {
      id: 'parent',
      title: 'Parent',
      description: 'Parent/Guardian',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      ),
      gradient: 'from-pink-500 to-rose-500'
    },
    {
      id: 'student',
      title: 'Student',
      description: 'Enrolled student',
      icon: (
        <>
          <path d="M12 14l9-5-9-5-9 5 9 5z" />
          <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
        </>
      ),
      gradient: 'from-green-500 to-emerald-500'
    }
  ];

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

              {isSuccess && modalMessage.includes('pending approval') && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 text-left">
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="flex-1">
                      <h4 className="text-yellow-400 font-semibold mb-2">What happens next?</h4>
                      <ul className="text-theme-secondary text-xs space-y-1.5">
                        <li className="flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          <span>Your registration request has been sent to your manager</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          <span>You will receive an email notification once approved</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-yellow-400 mt-0.5">•</span>
                          <span>After approval, you can login with your credentials</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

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

        <div className="relative py-8 px-4 md:px-8" style={{ paddingTop: '120px' }}>
          <div className="w-full max-w-7xl mx-auto">
            {!selectedRole ? (
              <div className="grid lg:grid-cols-2 gap-8 items-center animate-scaleIn min-h-[calc(100vh-160px)]">
                {/* Left Side - Illustration */}
                <div className={`hidden lg:flex flex-col items-center justify-center ${isDarkMode ? 'bg-gradient-to-br from-purple-600/20 to-cyan-600/20' : 'bg-gradient-to-br from-purple-600/10 to-cyan-600/10'} backdrop-blur-sm rounded-3xl p-12 border ${isDarkMode ? 'border-purple-500/30' : 'border-purple-500/20'} shadow-2xl`}>
                  <div className="relative w-full max-w-md">
                    {/* Decorative circles */}
                    <div className="absolute top-10 left-10 w-32 h-32 border-4 border-purple-500/20 rounded-full"></div>
                    <div className="absolute top-20 left-20 w-24 h-24 border-4 border-cyan-500/30 rounded-full"></div>

                    {/* Robot/Education Illustration */}
                    <div className="relative z-10 text-center">
                      <div className="w-64 h-64 mx-auto mb-8 relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full animate-pulse opacity-20"></div>
                        <svg className="w-full h-full relative z-10" viewBox="0 0 200 200" fill="none">
                          {/* Graduation Cap */}
                          <path d="M100 40 L40 60 L100 80 L160 60 Z" fill="#A78BFA" className="animate-float" />
                          <rect x="155" y="60" width="8" height="50" fill="#A78BFA" />
                          <circle cx="159" cy="115" r="8" fill="#22D3EE" />

                          {/* Book */}
                          <rect x="70" y="100" width="60" height="70" rx="4" fill="#8B5CF6" className="animate-float" style={{ animationDelay: '0.5s' }} />
                          <rect x="75" y="105" width="50" height="3" fill="#A78BFA" />
                          <rect x="75" y="115" width="50" height="3" fill="#A78BFA" />
                          <rect x="75" y="125" width="50" height="3" fill="#A78BFA" />

                          {/* Stars */}
                          <circle cx="30" cy="50" r="3" fill="#22D3EE" className="animate-pulse" />
                          <circle cx="170" cy="100" r="3" fill="#22D3EE" className="animate-pulse" style={{ animationDelay: '0.3s' }} />
                          <circle cx="50" cy="150" r="3" fill="#22D3EE" className="animate-pulse" style={{ animationDelay: '0.6s' }} />
                        </svg>
                      </div>

                      <h2 className="text-3xl font-bold text-theme-primary mb-4">Welcome to EduLab</h2>
                      <p className="text-theme-secondary text-lg">Join thousands of institutions using our platform to transform education</p>

                      <div className="mt-8 space-y-3">
                        <div className="flex items-center gap-3 text-theme-secondary">
                          <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span>Secure & Reliable Platform</span>
                        </div>
                        <div className="flex items-center gap-3 text-theme-secondary">
                          <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span>Easy to Use Interface</span>
                        </div>
                        <div className="flex items-center gap-3 text-theme-secondary">
                          <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span>24/7 Support Available</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side - Role Selection */}
                <div className={`glass-effect-theme rounded-3xl p-10 shadow-2xl border border-theme-primary`}>
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/50">
                      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                    </div>
                    <h1 className="text-4xl font-extrabold text-theme-primary mb-2">
                      Register Form
                    </h1>
                    <p className="text-theme-secondary text-lg">Select your role to get started</p>
                  </div>

                  {/* Role Cards */}
                  <div className="grid grid-cols-2 gap-4">
                    {roles.map((role, index) => (
                      <button
                        key={role.id}
                        onClick={() => handleRoleSelect(role.id as UserRole)}
                        className={`group relative glass-effect-theme rounded-xl p-6 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 animate-fadeIn border-2 border-theme-primary ${isDarkMode ? 'hover:border-purple-500/50' : 'hover:border-purple-500/40'}`}
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <div className={`w-14 h-14 bg-gradient-to-r ${role.gradient} rounded-xl flex items-center justify-center mb-3 mx-auto group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                          <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {role.icon}
                          </svg>
                        </div>

                        <h3 className="text-base font-bold text-theme-primary mb-1">{role.title}</h3>
                        <p className="text-xs text-theme-secondary">{role.description}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-8 items-start animate-scaleIn">
                {/* Left Side - Illustration (same as role selection) */}
                <div className={`hidden lg:flex flex-col items-center justify-center ${isDarkMode ? 'bg-gradient-to-br from-indigo-600 to-purple-700' : 'bg-gradient-to-br from-indigo-100 to-purple-200'} backdrop-blur-sm rounded-3xl p-12 border ${isDarkMode ? 'border-purple-400/20' : 'border-purple-400/30'} shadow-2xl sticky top-24 self-start`}>
                  <div className="relative w-full max-w-md">
                    <div className="absolute top-10 left-10 w-32 h-32 border-4 border-white/20 rounded-full"></div>
                    <div className="absolute top-20 left-20 w-24 h-24 border-4 border-white/30 rounded-full"></div>

                    <div className="relative z-10 text-center">
                      <div className="w-64 h-64 mx-auto mb-8 relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full animate-pulse opacity-20"></div>
                        <svg className="w-full h-full relative z-10" viewBox="0 0 200 200" fill="none">
                          <path d="M100 40 L40 60 L100 80 L160 60 Z" fill="#C084FC" className="animate-float" />
                          <rect x="155" y="60" width="8" height="50" fill="#C084FC" />
                          <circle cx="159" cy="115" r="8" fill="#FCD34D" />
                          <rect x="70" y="100" width="60" height="70" rx="4" fill="#8B5CF6" className="animate-float" style={{ animationDelay: '0.5s' }} />
                          <rect x="75" y="105" width="50" height="3" fill="#C084FC" />
                          <rect x="75" y="115" width="50" height="3" fill="#C084FC" />
                          <rect x="75" y="125" width="50" height="3" fill="#C084FC" />
                          <circle cx="30" cy="50" r="3" fill="#FCD34D" className="animate-pulse" />
                          <circle cx="170" cy="100" r="3" fill="#FCD34D" className="animate-pulse" style={{ animationDelay: '0.3s' }} />
                          <circle cx="50" cy="150" r="3" fill="#FCD34D" className="animate-pulse" style={{ animationDelay: '0.6s' }} />
                        </svg>
                      </div>

                      <h2 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'} mb-4`}>Secure Registration</h2>
                      <p className={`${isDarkMode ? 'text-white/80' : 'text-gray-600'} text-lg`}>Your data is encrypted and protected with enterprise-grade security</p>

                      <div className="mt-8 space-y-3">
                        <div className={`flex items-center gap-3 ${isDarkMode ? 'text-white/90' : 'text-gray-700'}`}>
                          <div className="w-8 h-8 bg-pink-400 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-purple-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          </div>
                          <span>SSL Encrypted</span>
                        </div>
                        <div className={`flex items-center gap-3 ${isDarkMode ? 'text-white/90' : 'text-gray-700'}`}>
                          <div className={`w-8 h-8 ${isDarkMode ? 'bg-pink-400' : 'bg-purple-500'} rounded-full flex items-center justify-center`}>
                            <svg className={`w-5 h-5 ${isDarkMode ? 'text-purple-900' : 'text-white'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          </div>
                          <span>GDPR Compliant</span>
                        </div>
                        <div className={`flex items-center gap-3 ${isDarkMode ? 'text-white/90' : 'text-gray-700'}`}>
                          <div className={`w-8 h-8 ${isDarkMode ? 'bg-pink-400' : 'bg-purple-500'} rounded-full flex items-center justify-center`}>
                            <svg className={`w-5 h-5 ${isDarkMode ? 'text-purple-900' : 'text-white'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                          </div>
                          <span>Instant Activation</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side - Form */}
                <div className="glass-effect-theme rounded-3xl shadow-2xl border border-theme-primary p-6 md:p-8 animate-scaleIn">
                  <button
                    onClick={handleBack}
                    className="group flex items-center gap-2 text-theme-secondary hover:text-theme-primary mb-8 font-semibold transition-all hover:bg-white/5 px-4 py-2 rounded-lg"
                  >
                    <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to role selection
                  </button>

                  {selectedRole === 'university' || selectedRole === 'college' || selectedRole === 'hod' || selectedRole === 'faculty' || selectedRole === 'student' ? (
                    <div>
                      <div className="mb-4">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-12 h-12 bg-gradient-to-r ${selectedRole === 'university' ? 'from-indigo-500 to-purple-500' :
                            selectedRole === 'college' ? 'from-purple-500 to-pink-500' :
                              selectedRole === 'hod' ? 'from-pink-500 to-red-500' :
                                selectedRole === 'faculty' ? 'from-orange-500 to-yellow-500' :
                                  'from-green-500 to-emerald-500'
                            } rounded-2xl flex items-center justify-center shadow-lg`}>
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              {selectedRole === 'university' ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              ) : selectedRole === 'college' ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                              ) : selectedRole === 'hod' ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              ) : selectedRole === 'faculty' ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              ) : (
                                <>
                                  <path d="M12 14l9-5-9-5-9 5 9 5z" />
                                  <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
                                </>
                              )}
                            </svg>
                          </div>
                          <div>
                            <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                              {selectedRole === 'university' ? 'University' : selectedRole === 'college' ? 'College' : selectedRole === 'hod' ? 'HOD' : selectedRole === 'faculty' ? 'Faculty' : 'Student'} Registration
                            </h2>
                            <p className="text-sm text-theme-secondary">Fill in the details to create your account</p>
                          </div>
                        </div>
                      </div>

                      <form onSubmit={handleSubmit} className="space-y-3">
                        {selectedRole === 'college' && (
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-theme-secondary flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                              Select University <span className="text-red-400">*</span>
                            </label>
                            <div className="relative university-selector">
                              <input
                                type="text"
                                placeholder={loadingData ? "Loading universities..." : "Select university"}
                                value={
                                  universities.find(u => u.id === formData.selectedUniversity)?.name || ""
                                }
                                readOnly
                                onClick={() => setShowUniversityDropdown(!showUniversityDropdown)}
                                className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white cursor-pointer"
                              />

                              {/* Dropdown */}
                              {showUniversityDropdown && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border-2 border-purple-500/30 rounded-xl shadow-xl z-50 max-h-[200px] overflow-y-auto">
                                  {universities.length === 0 ? (
                                    <div className="px-4 py-3 text-gray-400 text-sm">
                                      No universities found
                                    </div>
                                  ) : (
                                    universities.map((uni) => (
                                      <button
                                        key={uni.id}
                                        type="button"
                                        onClick={() => {
                                          setFormData(prev => ({
                                            ...prev,
                                            selectedUniversity: uni.id
                                          }));
                                          setShowUniversityDropdown(false);
                                        }}
                                        className="w-full text-left px-4 py-3 hover:bg-purple-500/20 transition-colors text-white border-b border-white/5 last:border-b-0"
                                      >
                                        {uni.name}
                                      </button>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>

                          </div>
                        )}

                        {(selectedRole === 'hod' || selectedRole === 'faculty' || selectedRole === 'student') && (
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-theme-secondary flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                              Select University <span className="text-red-400">*</span>
                            </label>
                            <div className="relative group">
                              <div className="relative university-selector">
                                <input
                                  type="text"
                                  readOnly
                                  placeholder="Choose a university"
                                  value={
                                    universities.find(u => u.id === formData.selectedUniversity)?.name || ""
                                  }
                                  onClick={() => setShowUniversityDropdown(!showUniversityDropdown)}
                                  className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white cursor-pointer"
                                />

                                {showUniversityDropdown && (
                                  <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border-2 border-purple-500/30 rounded-xl shadow-xl z-50 max-h-[200px] overflow-y-auto">
                                    {universities.map((uni) => (
                                      <button
                                        key={uni.id}
                                        type="button"
                                        onClick={() => {
                                          setFormData(prev => ({
                                            ...prev,
                                            selectedUniversity: uni.id
                                          }));
                                          setShowUniversityDropdown(false);
                                        }}
                                        className="w-full text-left px-4 py-3 hover:bg-purple-500/20 transition-colors text-white border-b border-white/5 last:border-b-0"
                                      >
                                        {uni.name}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        )}

                        {(selectedRole === 'college' || selectedRole === 'hod' || selectedRole === 'faculty' || selectedRole === 'student') && (
                          <>
                            <div className="college-selector relative">
                              <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                                <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                                Select College <span className="text-red-400">*</span>
                              </label>
                              <input
                                type="text"
                                placeholder={!formData.selectedUniversity ? 'Select university first' : 'Type college name or select from list...'}
                                value={collegeSearchQuery}
                                onChange={(e) => {
                                  setCollegeSearchQuery(e.target.value);
                                  setShowCollegeDropdown(true);
                                }}
                                onFocus={() => {
                                  if (formData.selectedUniversity) {
                                    setShowCollegeDropdown(true);
                                  }
                                }}
                                disabled={!formData.selectedUniversity || loadingData}
                                className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                              />

                              {/* Dropdown */}
                              {showCollegeDropdown && formData.selectedUniversity && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border-2 border-purple-500/30 rounded-xl shadow-xl z-50 max-h-[200px] overflow-y-auto">

                                  {loadingData ? (
                                    <div className="px-4 py-3 text-gray-400 text-sm">Loading colleges...</div>
                                  ) : (selectedRole === 'college' ? collegesWithoutAdmin : colleges).length === 0 ? (
                                    <div className="px-4 py-3 text-gray-400 text-sm">
                                      {selectedRole === 'college' ? 'No colleges available without admin' : 'No colleges available'}
                                    </div>
                                  ) : (
                                    <>
                                      {(selectedRole === 'college' ? collegesWithoutAdmin : colleges)
                                        .filter(college =>
                                          college.name.toLowerCase().includes(collegeSearchQuery.toLowerCase())
                                        )
                                        .map((college) => (
                                          <button
                                            key={college.id}
                                            type="button"
                                            onClick={() => {
                                              setFormData(prev => ({
                                                ...prev,
                                                selectedCollege: college.id,
                                                collegeName: college.name
                                              }));
                                              setCollegeSearchQuery(college.name);
                                              setShowCollegeDropdown(false);
                                            }}
                                            className="w-full text-left px-4 py-3 hover:bg-purple-500/20 transition-colors text-white border-b border-white/5 last:border-b-0"
                                          >
                                            {college.name}
                                          </button>
                                        ))}
                                    </>
                                  )}
                                </div>
                              )}
                            </div>

                          </>
                        )}

                        {(selectedRole === 'hod' || selectedRole === 'faculty' || selectedRole === 'student') && (
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                              </svg>
                              Select Department <span className="text-red-400">*</span>
                            </label>
                            <div className="relative group">
                              <div className="relative department-selector">
                                <input
                                  type="text"
                                  readOnly
                                  placeholder={
                                    !formData.selectedCollege
                                      ? "Select college first"
                                      : loadingData
                                        ? "Loading departments..."
                                        : "Choose a department"
                                  }
                                  value={
                                    departments.find(d => d.id === formData.selectedDepartment)?.name || ""
                                  }
                                  onClick={() => {
                                    if (formData.selectedCollege && !loadingData) {
                                      setShowDepartmentDropdown(true);
                                    }
                                  }}
                                  className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white cursor-pointer disabled:opacity-50"
                                />

                                {showDepartmentDropdown && (
                                  <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border-2 border-purple-500/30 rounded-xl shadow-xl z-50 max-h-[200px] overflow-y-auto">
                                    {departments.length === 0 ? (
                                      <div className="px-4 py-3 text-gray-400 text-sm">
                                        No departments available
                                      </div>
                                    ) : (
                                      departments.map((dept) => (
                                        <button
                                          key={dept.id}
                                          type="button"
                                          onClick={() => {
                                            setFormData(prev => ({
                                              ...prev,
                                              selectedDepartment: dept.id
                                            }));
                                            setShowDepartmentDropdown(false);
                                          }}
                                          className="w-full text-left px-4 py-3 hover:bg-purple-500/20 transition-colors text-white border-b border-white/5 last:border-b-0"
                                        >
                                          {dept.name}
                                        </button>
                                      ))
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        )}

                        {(selectedRole === 'faculty' || selectedRole === 'student') && (
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C6.5 6.253 2 10.998 2 17s4.5 10.747 10 10.747c5.5 0 10-4.998 10-10.747S17.5 6.253 12 6.253z" />
                              </svg>
                              Select Course <span className="text-red-400">*</span>
                            </label>
                            <div className="relative group">
                              <select
                                name="selectedCourse"
                                value={formData.selectedCourse || ''}
                                onChange={handleInputChange}
                                disabled={!formData.selectedDepartment || loadingData}
                                className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white disabled:opacity-50 disabled:cursor-not-allowed appearance-none"
                              >
                                <option value="" className="bg-gray-900">
                                  {!formData.selectedDepartment ? 'Select department first' : loadingData ? 'Loading courses...' : 'Choose a course'}
                                </option>
                                {courses.map((course) => (
                                  <option key={course.id} value={course.id} className="bg-gray-900">
                                    {course.code} - {course.name}
                                  </option>
                                ))}
                              </select>
                              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </div>
                            </div>
                            {errors.selectedCourse && touched.selectedCourse && (
                              <p className="text-red-400 text-sm mt-1">{errors.selectedCourse}</p>
                            )}
                          </div>
                        )}

                        {selectedRole === 'faculty' && (
                          <div className="relative">
                            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-4">
                              <div className="flex items-start gap-3">
                                <svg className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div className="flex-1">
                                  <h4 className="text-blue-400 font-semibold mb-2">Subject Assignment</h4>
                                  <p className="text-gray-300 text-sm">
                                    Subjects will be assigned to you by your HOD after your registration is approved.
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {selectedRole === 'student' && (
                          <>
                            <div className="relative">
                              <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                                <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                Select Year <span className="text-red-400">*</span>
                              </label>
                              <div className="relative group">
                                <select
                                  name="selectedYear"
                                  value={formData.selectedYear || ''}
                                  onChange={handleInputChange}
                                  required
                                  className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all appearance-none font-medium hover:border-white/20 text-white cursor-pointer"
                                >
                                  <option value="" className="bg-gray-900">Choose a year</option>
                                  {years.map((year) => (
                                    <option key={year} value={year} className="bg-gray-900">{year}</option>
                                  ))}
                                </select>
                                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                  <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </div>
                              </div>
                            </div>

                            {formData.selectedYear && (
                              <div className="relative">
                                <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                                  <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                  </svg>
                                  Select Semester <span className="text-red-400">*</span>
                                </label>
                                <div className="relative group">
                                  <select
                                    name="selectedSemester"
                                    value={formData.selectedSemester || ''}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all appearance-none font-medium hover:border-white/20 text-white cursor-pointer"
                                  >
                                    <option value="" className="bg-gray-900">Choose a semester</option>
                                    {getSemesters(formData.selectedYear).map((sem) => (
                                      <option key={sem} value={sem} className="bg-gray-900">{sem}</option>
                                    ))}
                                  </select>
                                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            )}

                            {formData.selectedSemester && (
                              <div className="relative">
                                <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                                  <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                  </svg>
                                  Select Division <span className="text-red-400">*</span>
                                </label>
                                <div className="relative group">
                                  <select
                                    name="selectedDivision"
                                    value={formData.selectedDivision || ''}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all appearance-none font-medium hover:border-white/20 text-white cursor-pointer"
                                  >
                                    <option value="" className="bg-gray-900">Choose a division</option>
                                    <option value="A" className="bg-gray-900">Division A</option>
                                    <option value="B" className="bg-gray-900">Division B</option>
                                    <option value="C" className="bg-gray-900">Division C</option>
                                    <option value="D" className="bg-gray-900">Division D</option>
                                  </select>
                                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        {selectedRole === 'university' && (
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                              University Name <span className="text-red-400">*</span>
                            </label>
                            <div className="relative university-selector">
                              <input
                                type="text"
                                placeholder="Type university name or select from list"
                                value={formData.universityName || ''}
                                onChange={(e) => {
                                  try {
                                    const value = e.target.value;
                                    setFormData(prev => ({
                                      ...prev,
                                      universityName: value
                                    }));
                                    setUniversitySearchQuery(value);

                                    // Show dropdown when typing
                                    if (value.length > 0) {
                                      setShowUniversityDropdown(true);
                                    }

                                    // Check if university name already exists in the list
                                    const name = value.trim();
                                    if (name && name.length > 0 && universitiesWithoutAdmin && universitiesWithoutAdmin.length > 0) {
                                      const exists = universitiesWithoutAdmin.some(
                                        u => u && u.name && u.name.toLowerCase().trim() === name.toLowerCase()
                                      );
                                      if (exists) {
                                        const existing = universitiesWithoutAdmin.find(
                                          u => u && u.name && u.name.toLowerCase().trim() === name.toLowerCase()
                                        );
                                        setUniversityNameError(
                                          `This university name is already registered. ${existing?.contactEmail ? `Contact: ${existing.contactEmail}` : 'Please use a different name.'}`
                                        );
                                      } else {
                                        setUniversityNameError('');
                                      }
                                    } else {
                                      setUniversityNameError('');
                                    }
                                  } catch (error) {
                                    console.error('Error in university input:', error);
                                  }
                                }}
                                onFocus={() => setShowUniversityDropdown(true)}
                                required
                                className={`w-full px-4 py-4 bg-white/5 border-2 ${universityNameError
                                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                                  : 'border-white/10 focus:border-purple-500 focus:ring-purple-500/20'
                                  } rounded-xl focus:outline-none focus:ring-4 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500`}
                              />

                              {showUniversityDropdown && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border-2 border-white/10 rounded-xl shadow-2xl z-50 max-h-[200px] overflow-y-auto">


                                  {/* University List - Only show universities without admin */}
                                  {/* <div className="overflow-y-auto"> */}
                                  {universitiesWithoutAdmin && universitiesWithoutAdmin.length > 0 ? (
                                    <>
                                      {universitiesWithoutAdmin
                                        .filter(uni =>
                                          uni && uni.name && (
                                            uni.name.toLowerCase().includes(universitySearchQuery.toLowerCase()) ||
                                            (uni.code && uni.code.toLowerCase().includes(universitySearchQuery.toLowerCase()))
                                          )
                                        )
                                        .map((uni) => (
                                          <button
                                            key={uni.id}
                                            type="button"
                                            onClick={() => {
                                              setFormData(prev => ({
                                                ...prev,
                                                universityName: uni.name
                                              }));
                                              setShowUniversityDropdown(false);
                                              setUniversitySearchQuery('');
                                              setUniversityNameError('');
                                            }}
                                            className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left ${formData.universityName === uni.name ? 'bg-purple-500/20' : ''
                                              }`}
                                          >
                                            <div className="flex-1 min-w-0">
                                              <div className="text-white text-sm font-medium truncate">{uni.name}</div>
                                              <div className="text-gray-400 text-xs">{uni.code}</div>
                                            </div>
                                            {formData.universityName === uni.name && (
                                              <svg className="w-5 h-5 text-purple-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                              </svg>
                                            )}
                                          </button>
                                        ))}
                                      {universitiesWithoutAdmin.filter(uni =>
                                        uni && uni.name && (
                                          uni.name.toLowerCase().includes(universitySearchQuery.toLowerCase()) ||
                                          (uni.code && uni.code.toLowerCase().includes(universitySearchQuery.toLowerCase()))
                                        )
                                      ).length === 0 && universitySearchQuery && (
                                          <div className="px-4 py-3 text-gray-400 text-sm">
                                            No matching universities found. You can use the name above to create a new university.
                                          </div>
                                        )}
                                    </>
                                  ) : (
                                    <div className="px-4 py-3 text-gray-400 text-sm">
                                      Loading universities...
                                    </div>
                                  )}
                                  {/* </div> */}
                                </div>
                              )}
                            </div>
                            {universityNameError && (
                              <p className="mt-2 text-sm text-red-400 flex items-center gap-2">
                                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{universityNameError}</span>
                              </p>
                            )}
                          </div>
                        )}

                        <div className="relative">
                          <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                            <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Full Name {(selectedRole === 'hod' || selectedRole === 'faculty' || selectedRole === 'student') ? '' : 'of Admin'}
                            <span className="text-red-400">*</span>
                          </label>

                          <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            placeholder="e.g., John Doe"
                            className={`w-full px-4 py-4 bg-white/5 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500 ${errors.fullName
                                ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                                : "border-white/10 focus:border-purple-500 focus:ring-purple-500/20"
                              }`}
                          />

                          {/* 👇 ERROR MESSAGE GOES HERE */}
                          {errors.fullName && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                              Email Address <span className="text-red-400">*</span>
                            </label>
                            <input
                              type="email"
                              name="adminEmail"
                              value={formData.adminEmail}
                              onChange={handleInputChange}
                              required
                              placeholder="admin@example.edu"
                              className="w-full px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
                            />
                            {errors.adminEmail && (
  <p className="mt-1 text-xs text-red-400">{errors.adminEmail}</p>
)}

                          </div>

                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                              Mobile Number <span className="text-red-400">*</span>
                            </label>
                            <div className="flex gap-2 w-full">
                              {/* Country Code Selector with Flags */}
                              <div className="relative country-selector">
                                <button
                                  type="button"
                                  onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                                  className="flex items-center gap-2 px-3 py-4 bg-white/5 border-2 border-white/10 rounded-xl hover:border-white/20 focus:outline-none focus:border-purple-500 transition-all font-medium text-white whitespace-nowrap"
                                >
                                  <span className="text-2xl">{selectedCountry.flag}</span>
                                  <span className="text-sm">{selectedCountry.dialCode}</span>
                                  <svg className={`w-4 h-4 transition-transform ${showCountryDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>

                                {/* Country Dropdown */}
                                {showCountryDropdown && (
                                  <div className="absolute top-full left-0 mt-2 w-80 bg-gray-900 border-2 border-white/10 rounded-xl shadow-2xl z-50 max-h-96 overflow-hidden flex flex-col">
                                    {/* Search Input */}
                                    <div className="p-3 border-b border-white/10 sticky top-0 bg-gray-900">
                                      <input
                                        type="text"
                                        placeholder="Search country..."
                                        value={countrySearchQuery}
                                        onChange={(e) => setCountrySearchQuery(e.target.value)}
                                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:border-purple-500 text-white text-sm placeholder-gray-500"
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
                                            className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left ${selectedCountry.code === country.code ? 'bg-purple-500/20' : ''
                                              }`}
                                          >
                                            <span className="text-2xl">{country.flag}</span>
                                            <div className="flex-1 min-w-0">
                                              <div className="text-white text-sm font-medium truncate">{country.name}</div>
                                              <div className="text-gray-400 text-xs">{country.code}</div>
                                            </div>
                                            <span className="text-purple-400 text-sm font-semibold">{country.dialCode}</span>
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
                                required
                                placeholder="9876543210"
                                pattern="[0-9]{6,15}"
                                maxLength={15}
                                className="flex-1 min-w-0 px-4 py-4 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
                              />
                              {errors.mobileNumber && (
  <p className="mt-1 text-xs text-red-400">{errors.mobileNumber}</p>
)}

                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                              Selected: {selectedCountry.flag} {selectedCountry.name} ({selectedCountry.dialCode})
                            </p>
                          </div>
                        </div>

                        <div className="relative pt-2">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t-2 border-white/10"></div>
                          </div>
                          <div className="relative flex justify-center text-sm">
                            <span className={`px-4 glass-effect-theme text-theme-secondary font-semibold`}>Security Information</span>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                              Password <span className="text-red-400">*</span>
                            </label>
                            <div className="relative">
                              <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                required
                                placeholder="••••••••"
                                className="w-full px-4 py-4 pr-12 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
                              />
                              {errors.password && (
  <p className="mt-1 text-xs text-red-400">{errors.password}</p>
)}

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
                            <p className="mt-1 text-xs text-theme-tertiary">Minimum 8 characters</p>
                          </div>

                          <div className="relative">
                            <label className="block mb-2 text-sm font-bold text-gray-300 flex items-center gap-2">
                              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Confirm Password <span className="text-red-400">*</span>
                            </label>
                            <div className="relative">
                              <input
                                type={showConfirmPassword ? "text" : "password"}
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleInputChange}
                                required
                                placeholder="••••••••"
                                className="w-full px-4 py-4 pr-12 bg-white/5 border-2 border-white/10 rounded-xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 transition-all font-medium hover:border-white/20 text-white placeholder-gray-500"
                              />
                              {errors.confirmPassword && (
  <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
)}

                              <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-400 transition-colors"
                              >
                                {showConfirmPassword ? (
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
                            <p className="mt-1 text-xs text-theme-tertiary">Must match password</p>
                          </div>
                        </div>

                        {/* Logo Upload for University Admin */}
                        {selectedRole === 'university' && (
                          <div className="mt-8 pt-8 border-t border-white/10">
                            <div className="mb-6">
                              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                                <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                University Branding
                              </h3>
                              <p className="text-sm text-gray-400">Upload your university logo to display in the dashboard header</p>
                            </div>
                            <LogoUpload
                              label="University Logo"
                              value={formData.logoPreview || null}
                              onChange={handleLogoChange}
                              error={errors.logoFile}
                              touched={touched.logoFile}
                              required={false}
                              maxSizeMB={5}
                            />
                          </div>
                        )}

                        {/* Logo Upload for College Admin */}
                        {selectedRole === 'college' && (
                          <div className="mt-8 pt-8 border-t border-white/10">
                            <div className="mb-6">
                              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                                <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                College Branding
                              </h3>
                              <p className="text-sm text-gray-400">Upload your college logo to display in the dashboard header</p>
                            </div>
                            <LogoUpload
                              label="College Logo"
                              value={formData.logoPreview || null}
                              onChange={handleLogoChange}
                              error={errors.logoFile}
                              touched={touched.logoFile}
                              required={false}
                              maxSizeMB={5}
                            />
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={isLoading}
                          className="group relative w-full py-5 px-8 bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-bold rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/50 mt-8 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                          <span className="relative z-10 flex items-center justify-center gap-2">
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
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Create {selectedRole === 'university' ? 'University' : selectedRole === 'college' ? 'College' : selectedRole === 'hod' ? 'HOD' : selectedRole === 'faculty' ? 'Faculty' : 'Student'} Account
                                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                              </>
                            )}
                          </span>
                        </button>

                        <p className="text-center text-sm text-theme-tertiary mt-4">
                          By registering, you agree to our{' '}
                          <a href="#" className="text-purple-400 hover:text-purple-300 font-semibold">Terms of Service</a>
                          {' '}and{' '}
                          <a href="#" className="text-purple-400 hover:text-purple-300 font-semibold">Privacy Policy</a>
                        </p>
                      </form>
                    </div>
                  ) : (
                    <div className="text-center py-16">
                      <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse shadow-lg shadow-purple-500/50">
                        <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                      </div>
                      <h2 className="text-3xl font-bold text-theme-primary mb-4">{String(selectedRole).toUpperCase()} Registration</h2>
                      <p className="text-theme-secondary mb-8 text-lg">This registration form is coming soon!</p>
                      <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500/20 to-cyan-500/20 text-purple-400 rounded-xl font-semibold border border-purple-500/30">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Under Development
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Register;