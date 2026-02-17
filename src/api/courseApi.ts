// Course API for HOD course management

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production' 
    ? import.meta.env.VITE_PROD_API_URL 
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

export interface Course {
  id: string;
  code: string;
  name: string;
  description?: string;
  credits?: number;
  duration?: string;
  syllabusPdfPath?: string;
  syllabusPdfUrl?: string;
  departmentId: string;
  universityId: string;
  collegeId: string;
  createdById: string;
  createdByRole: 'hod' | 'college_admin' | 'university_admin' | 'super_admin';
  isActive: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiResponse<T = any> {
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
  count?: number;
}

// Create a new course (HOD only)
export const createCourse = async (
  courseData: {
    code: string;
    name: string;
    description?: string;
    credits?: number;
    duration?: string;
    departmentId: string;
  }
): Promise<{ success: boolean; message?: string; error?: string; course?: Course }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/courses`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(courseData),
    });

    const data: ApiResponse<Course> = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to create course',
      };
    }

    return {
      success: true,
      message: data.message || 'Course created successfully',
      course: data.data,
    };
  } catch (error) {
    console.error('Error creating course:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get courses by department
export const getCoursesByDepartment = async (
  departmentId: string,
  includeInactive: boolean = false
): Promise<{ success: boolean; courses?: Course[]; count?: number; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    // Use public endpoint if not authenticated (for registration)
    const isAuthenticated = !!token;
    const endpoint = isAuthenticated ? 'department' : 'public/department';

    let url = `${API_BASE_URL}/api/courses/${endpoint}/${departmentId}`;
    if (includeInactive) {
      url += '?includeInactive=true';
    }

    const headers: any = {
      'Content-Type': 'application/json',
    };

    if (isAuthenticated) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<Course[]> = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch courses',
      };
    }

    return {
      success: true,
      courses: data.data || [],
      count: data.count || 0,
    };
  } catch (error) {
    console.error('Error fetching courses:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get course by ID
export const getCourseById = async (
  courseId: string
): Promise<{ success: boolean; course?: Course; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/courses/${courseId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<Course> = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch course',
      };
    }

    return {
      success: true,
      course: data.data,
    };
  } catch (error) {
    console.error('Error fetching course:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Update course
export const updateCourse = async (
  courseId: string,
  courseData: {
    code?: string;
    name?: string;
    description?: string;
    credits?: number;
    duration?: string;
  }
): Promise<{ success: boolean; message?: string; error?: string; course?: Course }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/courses/${courseId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(courseData),
    });

    const data: ApiResponse<Course> = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to update course',
      };
    }

    return {
      success: true,
      message: data.message || 'Course updated successfully',
      course: data.data,
    };
  } catch (error) {
    console.error('Error updating course:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Delete course
export const deleteCourse = async (
  courseId: string
): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/courses/${courseId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to delete course',
      };
    }

    return {
      success: true,
      message: data.message || 'Course deleted successfully',
    };
  } catch (error) {
    console.error('Error deleting course:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Deactivate course
export const deactivateCourse = async (
  courseId: string
): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/courses/${courseId}/deactivate`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to deactivate course',
      };
    }

    return {
      success: true,
      message: data.message || 'Course deactivated successfully',
    };
  } catch (error) {
    console.error('Error deactivating course:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Activate course
export const activateCourse = async (
  courseId: string
): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/courses/${courseId}/activate`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to activate course',
      };
    }

    return {
      success: true,
      message: data.message || 'Course activated successfully',
    };
  } catch (error) {
    console.error('Error activating course:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get subjects assigned to current faculty/HOD
export interface Subject {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  universityId: string;
  collegeId: string;
  credits?: number;
  year?: number;
  semester?: string;
  courseId?: string;
  isActive: number;
  allocatedAt: Date;
  allocatedBy?: string;
}

export const getMyFacultySubjects = async (): Promise<{ success: boolean; subjects?: Subject[]; count?: number; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/my-faculty-subjects`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data: any = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch subjects',
      };
    }

    return {
      success: true,
      subjects: data.subjects || [],
      count: data.count || 0,
    };
  } catch (error) {
    console.error('Error fetching subjects:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};
