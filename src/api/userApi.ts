import { getAccessToken } from './authApi';

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production'
    ? import.meta.env.VITE_PROD_API_URL
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

export interface User {
  id: string;
  email: string;
  fullname: string;
  mobileNumber: string;
  role: string;
  universityId?: string;
  collegeId?: string;
  departmentId?: string;
  subjectId?: string;
  courseId?: string;
  year?: number;
  semester?: string;  // Add semester field for students
  division?: string;  // Add division field for students
  isApproved: boolean;
  isActive: boolean;
  profilePhotoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  results?: any; // Add results field for bulk operations
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  count?: number; // For non-paginated responses
}

// Get current user profile
export const getMyProfile = async (): Promise<ApiResponse<User>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch profile',
      };
    }

    return {
      success: true,
      data: data.user,
    };
  } catch (error) {
    console.error('Get profile error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get all users
export const getAllUsers = async (): Promise<ApiResponse<User[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/users`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch users',
      };
    }

    return {
      success: true,
      data: data.users || [],
    };
  } catch (error) {
    console.error('Get users error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get users by role with optional pagination and email search
export const getUsersByRole = async (
  role: string,
  page?: number,
  limit?: number,
  email?: string
): Promise<ApiResponse<User[]>> => {
  try {
    
    console.log('===> userApi.ts:140 ~ same calling bro', );
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    // Build query parameters
    const queryParams = new URLSearchParams();
    if (page !== undefined) {
      queryParams.append('page', page.toString());
    }
    if (limit !== undefined) {
      queryParams.append('limit', limit.toString());
    }
    if (email !== undefined && email.trim() !== '') {
      queryParams.append('email', email.trim());
    }

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/api/users/role/${role}${queryString ? `?${queryString}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch users',
      };
    }
    console.log("angad bhai same hai",data.pagination)
    return {
      success: true,
      data: data.data || [],
      pagination: data.pagination,
      ...data, // Include pagination info if present
    };
  } catch (error) {
    console.error('Get users by role error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Activate user
export const activateUser = async (userId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/users/${userId}/activate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to activate user',
      };
    }

    return {
      success: true,
      message: data.message || 'User activated successfully',
    };
  } catch (error) {
    console.error('Activate user error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Deactivate user
export const deactivateUser = async (userId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/users/${userId}/deactivate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to deactivate user',
      };
    }

    return {
      success: true,
      message: data.message || 'User deactivated successfully',
    };
  } catch (error) {
    console.error('Deactivate user error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Upload profile photo
export const uploadProfilePhoto = async (file: File): Promise<ApiResponse<{ profilePhotoUrl: string }>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('profilePicture', file);

    const response = await fetch(`${API_BASE_URL}/api/upload/profile-picture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    // Check if response is HTML (404 page) instead of JSON
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
      return {
        success: false,
        error: 'Profile photo upload endpoint not available. Please contact your administrator to enable this feature.',
      };
    }

    let data;
    try {
      data = await response.json();
    } catch (jsonError) {
      return {
        success: false,
        error: 'Invalid response from server. The profile photo upload feature may not be implemented yet.',
      };
    }

    if (!response.ok) {
      return {
        success: false,
        error: data.message || `Failed to upload profile photo (${response.status})`,
      };
    }

    return {
      success: true,
      data: {
        profilePhotoUrl: data.path, // Use the path returned by backend
      },
      message: data.message || 'Profile photo uploaded successfully',
    };
  } catch (error) {
    console.error('Upload profile photo error:', error);

    // Handle specific network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        success: false,
        error: 'Network error. Please check your connection and try again.',
      };
    }

    return {
      success: false,
      error: 'Profile photo upload feature is not available yet. Please contact your administrator.',
    };
  }
};

// Update user profile (including profile photo URL)
export const updateUserProfile = async (profileData: Partial<User & { profilePhotoUrl?: string }>): Promise<ApiResponse<User>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profileData),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to update profile',
      };
    }

    return {
      success: true,
      data: data.user,
      message: data.message || 'Profile updated successfully',
    };
  } catch (error) {
    console.error('Update profile error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Bulk upload users (role-based)
export const bulkUploadUsers = async (
  collegeId: string,
  universityId: string,
  file: File,
  role: string,
  departmentId: string,
  courseId?: string
): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('collegeId', collegeId);
    formData.append('universityId', universityId);
    formData.append('file', file);
    formData.append('role', role);
    formData.append('departmentId', departmentId);
    if (courseId) {
      formData.append('courseId', courseId);
    }

    const response = await fetch(
      `${API_BASE_URL}/api/users/bulk-upload`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Bulk upload failed',
        message: data.message,
        results: data.results, // Pass through the results even on failure
      };
    }

    return {
      success: true,
      data: data.results,
      message: data.message || 'Bulk upload completed',
    };
  } catch (error) {
    console.error('Bulk upload error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

export const bulkUploadStudent = async (
  collegeId: string,
  universityId: string,
  file: File,
  role: string,
  departmentId: string,
  semester: string,
  division: string,
  year: string,
  courseId?: string
): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('collegeId', collegeId);
    formData.append('universityId', universityId);
    formData.append('file', file);
    formData.append('role', role);
    formData.append('departmentId', departmentId);
    formData.append('semester', semester);
    formData.append('division', division);
    formData.append('year', year);
    if (courseId) {
      formData.append('courseId', courseId);
    }

    const response = await fetch(
      `${API_BASE_URL}/api/users/bulk-upload-student`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Bulk upload failed',
        message: data.message,
        results: data.results, // Pass through the results even on failure
      };
    }

    return {
      success: true,
      data: data.results,
      message: data.message || 'Bulk upload completed',
    };
  } catch (error) {
    console.error('Bulk upload error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

export const bulkUploadSydUpdateStudent = async (
  collegeId: string,
  universityId: string,
  file: File,
  role: string,
  departmentId: string,
  semester: string,
  division: string,
  year: string
): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('collegeId', collegeId);
    formData.append('universityId', universityId);
    formData.append('file', file);
    formData.append('role', role);
    formData.append('departmentId', departmentId);
    formData.append('semester', semester);
    formData.append('division', division);
    formData.append('year', year);

    const response = await fetch(
      `${API_BASE_URL}/api/users/bulk-upload-update-student-dsy`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Bulk upload failed',
        message: data.message,
        results: data.results, // Pass through the results even on failure
      };
    }

    return {
      success: true,
      data: data.results,
      message: data.message || 'Bulk upload completed',
    };
  } catch (error) {
    console.error('Bulk upload error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};
