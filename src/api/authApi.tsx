// API Configuration
const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production' 
    ? import.meta.env.VITE_PROD_API_URL 
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

// Import socket service for logout functionality
import { socketService } from '../services/socketService';

// Role mapping from frontend to backend
const ROLE_MAP: Record<string, string> = {
  'university': 'university_admin',
  'college': 'college_admin',
  'hod': 'hod',
  'faculty': 'faculty',
  'student': 'student'
};

// Types
export interface SignupPayload {
  fullname: string;
  email: string;
  mobileNumber: string;
  password: string;
  role: string;
  universityId?: string;
  collegeId?: string;
  departmentId?: string;
  courseId?: string;
  subjectId?: string;
  year?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
  grant_type: string;
  client_id: string;
  client_secret: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Signup API
export const signup = async (
  role: string,
  formData: any
): Promise<ApiResponse> => {
  try {
    const backendRole = ROLE_MAP[role] || role;
    
    const payload: any = {
      fullname: formData.fullName,
      email: formData.adminEmail,
      mobileNumber: formData.mobileNumber,
      password: formData.password,
    };

    // Add role-specific fields
    if (role === 'university') {
      // University admin creates their own university
      payload.universityName = formData.universityName;
      payload.universityLocation = formData.universityLocation || 'Not specified';
      if (formData.universityCode) {
        payload.universityCode = formData.universityCode;
      }
      // Only send logo if it exists and is not too large
      if (formData.logoPreview && formData.logoPreview.length < 2000000) { // 2MB limit
        payload.universityLogo = formData.logoPreview;
      }
    }
    
    if (role === 'college') {
      // College admin selects existing college
      payload.universityId = formData.selectedUniversity;
      payload.collegeId = formData.selectedCollege;
      // Only send logo if it exists and is not too large
      if (formData.logoPreview && formData.logoPreview.length < 2000000) { // 2MB limit
        payload.collegeLogo = formData.logoPreview;
      }
    }
    
    if (role === 'hod' || role === 'faculty' || role === 'student') {
      payload.universityId = formData.selectedUniversity;
      payload.collegeId = formData.selectedCollege;
      payload.departmentId = formData.selectedDepartment;
      payload.courseId = formData.selectedCourse;
    }
    
    if (role === 'faculty') {
      payload.subjectId = formData.selectedSubject;
    }
    
    if (role === 'student') {
      // Convert "1st Year" to 1, "2nd Year" to 2, etc.
      const yearMatch = formData.selectedYear?.match(/(\d+)/);
      payload.year = yearMatch ? parseInt(yearMatch[1]) : undefined;
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/signup/${backendRole}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Registration failed',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'Registration successful!',
    };
  } catch (error) {
    console.error('Signup error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Login API - Using backend endpoint with approval check
export const login = async (
  email: string,
  password: string
): Promise<ApiResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Handle specific error cases
      if (response.status === 403) {
        return {
          success: false,
          error: data.message || 'Your account is pending approval. Please wait for your manager to approve your registration.',
        };
      }
      
      if (response.status === 401) {
        return {
          success: false,
          error: data.message || 'Invalid email or password',
        };
      }

      return {
        success: false,
        error: data.message || 'Login failed',
      };
    }

    // Check if user is approved
    if (data.user && !data.user.isApproved) {
      return {
        success: false,
        error: 'Your account is pending approval. Please wait for your manager to approve your registration.',
      };
    }

    // Store tokens and user info in localStorage
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    localStorage.setItem('user_email', email);
    localStorage.setItem('user_role', data.user?.role || '');
    localStorage.setItem('user_id', data.user?.id || '');
    localStorage.setItem('university_id', data.user?.universityId || '');
    localStorage.setItem('college_id', data.user?.collegeId || '');
    localStorage.setItem('department_id', data.user?.departmentId || '');
    localStorage.setItem('course_id', data.user?.courseId || '');
    localStorage.setItem('university_name',data.user?.universityName  || '');
    localStorage.setItem('college_name',data.user?.collegeName || '');
    // Store student-specific data
    localStorage.setItem('user_year', data.user?.year?.toString() || '');
    localStorage.setItem('user_semester', data.user?.semester || '');
    localStorage.setItem('user_division', data.user?.division || '');

    return {
      success: true,
      data: {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
        user: data.user,
      },
      message: 'Login successful! Welcome back.',
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Logout
export const logout = () => {
  // Disconnect socket before clearing localStorage to ensure real-time status updates
  try {
    if (socketService.isConnected()) {
      console.log('🛑 Disconnecting socket on logout');
      socketService.disconnect();
    }
  } catch (error) {
    console.warn('⚠️ Could not disconnect socket on logout:', error);
  }
  
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user_email');
  localStorage.removeItem('user_role');
  localStorage.removeItem('user_id');
  localStorage.removeItem('university_id');
  localStorage.removeItem('college_id');
  localStorage.removeItem('department_id');
  localStorage.removeItem('course_id');
  localStorage.removeItem('university_name');
  localStorage.removeItem('college_name');
};

// Get stored token
export const getAccessToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  return !!getAccessToken();
};
