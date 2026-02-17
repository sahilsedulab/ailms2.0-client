// Organization API for fetching universities, colleges, departments, and subjects

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production' 
    ? import.meta.env.VITE_PROD_API_URL 
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

// Types
export interface University {
  id: string;
  code: string;
  name: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
  isActive: boolean;
}

export interface College {
  id: string;
  code: string;
  name: string;
  universityId: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
  isActive: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  universityId: string;
  collegeId: string;
  description?: string;
  isActive: boolean;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  universityId: string;
  collegeId: string;
  departmentId: string;
  description?: string;
  credits?: number;
  year?: number;
  semester?: string;
  division?: string;
  courseId?: string;
  isActive: boolean;
}

export interface ApiResponse<T = any> {
  success?: boolean;
  universities?: T[];
  colleges?: T[];
  departments?: T[];
  subjects?: T[];
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Fetch all universities
export const getUniversities = async (): Promise<University[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations/universities`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<University> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch universities:', data.message);
      return [];
    }

    return data.universities || [];
  } catch (error) {
    console.error('Error fetching universities:', error);
    return [];
  }
};

// Fetch universities without admin
export const getUniversitiesWithoutAdmin = async (): Promise<University[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations/universities/without-admin`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<University> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch universities without admin:', data.message);
      return [];
    }

    return data.universities || [];
  } catch (error) {
    console.error('Error fetching universities without admin:', error);
    return [];
  }
};

// Fetch colleges by university ID
export const getCollegesByUniversity = async (universityId: string): Promise<College[]> => {
  try {
    console.log('Fetching colleges for university:', universityId);
    const url = `${API_BASE_URL}/api/organizations/colleges?universityId=${universityId}`;
    console.log('API URL:', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<College> = await response.json();
    console.log('API Response:', data);

    if (!response.ok) {
      console.error('Failed to fetch colleges:', data.message);
      return [];
    }

    console.log('Colleges data:', data.colleges);
    return data.colleges || [];
  } catch (error) {
    console.error('Error fetching colleges:', error);
    return [];
  }
};

// Fetch colleges without admin by university ID
export const getCollegesByUniversityWithoutAdmin = async (universityId: string): Promise<College[]> => {
  try {
    const url = `${API_BASE_URL}/api/organizations/colleges/without-admin?universityId=${universityId}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<College> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch colleges without admin:', data.message);
      return [];
    }

    return data.colleges || [];
  } catch (error) {
    console.error('Error fetching colleges without admin:', error);
    return [];
  }
};

// Fetch departments by college ID
export const getDepartmentsByCollege = async (
  collegeId: string, 
  page?: number, 
  limit?: number
): Promise<{ departments: Department[], pagination?: { page: number; limit: number; total: number; totalPages: number } }> => {
  try {
    let url = `${API_BASE_URL}/api/organizations/departments?collegeId=${collegeId}`;
    
    // Add pagination parameters if provided
    if (page !== undefined && limit !== undefined) {
      url += `&page=${page}&limit=${limit}`;
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<Department> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch departments:', data.message);
      return { departments: [] };
    }

    return { 
      departments: data.departments || [], 
      pagination: data.pagination 
    };
  } catch (error) {
    console.error('Error fetching departments:', error);
    return { departments: [] };
  }
};

// Fetch subjects by department ID
export const getSubjectsByDepartment = async (
  departmentId: string,
  page?: number,
  limit?: number
): Promise<{ subjects: Subject[], pagination?: { page: number; limit: number; total: number; totalPages: number } }> => {
  try {
    let url = `${API_BASE_URL}/api/organizations/subjects?departmentId=${departmentId}`;
    
    // Add pagination parameters if provided
    if (page !== undefined && limit !== undefined) {
      url += `&page=${page}&limit=${limit}`;
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<Subject> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch subjects:', data.message);
      return { subjects: [] };
    }

    return { 
      subjects: data.subjects || [], 
      pagination: data.pagination 
    };
  } catch (error) {
    console.error('Error fetching subjects:', error);
    return { subjects: [] };
  }
};

// Create a new college (University Admin only)
export const createCollege = async (collegeData: {
  code: string;
  name: string;
  universityId: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
}): Promise<{ success: boolean; message?: string; error?: string; college?: College }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    console.log('Creating college with data:', collegeData);
    console.log('Token exists:', !!token);
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/colleges`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(collegeData),
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers.get('content-type'));
    
    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('Non-JSON response:', text);
      return {
        success: false,
        error: `Server returned non-JSON response: ${text.substring(0, 100)}...`,
      };
    }

    const data = await response.json();
    console.log('Response data:', data);

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to create college',
      };
    }

    return {
      success: true,
      message: data.message || 'College created successfully',
      college: data.college,
    };
  } catch (error) {
    console.error('Error creating college:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Create a new department (College Admin only)
export const createDepartment = async (departmentData: {
  code: string;
  name: string;
  universityId: string;
  collegeId: string;
  description?: string;
}): Promise<{ success: boolean; message?: string; error?: string; department?: Department }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/departments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(departmentData),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to create department',
      };
    }

    return {
      success: true,
      message: data.message || 'Department created successfully',
      department: data.department,
    };
  } catch (error) {
    console.error('Error creating department:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Create a new subject (HOD only)
export const createSubject = async (subjectData: {
  code: string;
  name: string;
  universityId: string;
  collegeId: string;
  departmentId: string;
  description?: string;
  credits?: number;
  year?: number;
  semester?: string;
  division?: string;
  courseId?: string;
}): Promise<{ success: boolean; message?: string; error?: string; subject?: Subject }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(subjectData),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to create subject',
      };
    }

    return {
      success: true,
      message: data.message || 'Subject created successfully',
      subject: data.subject,
    };
  } catch (error) {
    console.error('Error creating subject:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get all colleges (no filter)
export const getAllColleges = async (): Promise<College[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations/colleges`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<College> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch colleges:', data.message);
      return [];
    }

    return data.colleges || [];
  } catch (error) {
    console.error('Error fetching colleges:', error);
    return [];
  }
};

// Get all departments (no filter)
export const getAllDepartments = async (): Promise<Department[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations/departments`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data: ApiResponse<Department> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch departments:', data.message);
      return [];
    }

    return data.departments || [];
  } catch (error) {
    console.error('Error fetching departments:', error);
    return [];
  }
};

// Get all subjects (no filter)
export const getAllSubjects = async (): Promise<Subject[]> => {
  try {
    const token = localStorage.getItem('access_token');
    
    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    });

    const data: ApiResponse<Subject> = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch subjects:', data.message);
      return [];
    }

    return data.subjects || [];
  } catch (error) {
    console.error('Error fetching subjects:', error);
    return [];
  }
};

// Toggle university status (Super Admin only)
export const toggleUniversityStatus = async (universityId: string): Promise<{ success: boolean; message?: string; error?: string; university?: University }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/universities/${universityId}/toggle-status`, {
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
        error: data.message || 'Failed to toggle university status',
      };
    }

    return {
      success: true,
      message: data.message || 'University status updated successfully',
      university: data.university,
    };
  } catch (error) {
    console.error('Error toggling university status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Toggle college status (University Admin only)
export const toggleCollegeStatus = async (collegeId: string): Promise<{ success: boolean; message?: string; error?: string; college?: College }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/colleges/${collegeId}/toggle-status`, {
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
        error: data.message || 'Failed to toggle college status',
      };
    }

    return {
      success: true,
      message: data.message || 'College status updated successfully',
      college: data.college,
    };
  } catch (error) {
    console.error('Error toggling college status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Toggle department status (College Admin only)
export const toggleDepartmentStatus = async (departmentId: string): Promise<{ success: boolean; message?: string; error?: string; department?: Department }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/departments/${departmentId}/toggle-status`, {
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
        error: data.message || 'Failed to toggle department status',
      };
    }

    return {
      success: true,
      message: data.message || 'Department status updated successfully',
      department: data.department,
    };
  } catch (error) {
    console.error('Error toggling department status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Toggle subject status (HOD only)
export const toggleSubjectStatus = async (subjectId: string): Promise<{ success: boolean; message?: string; error?: string; subject?: Subject }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects/${subjectId}/toggle-status`, {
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
        error: data.message || 'Failed to toggle subject status',
      };
    }

    return {
      success: true,
      message: data.message || 'Subject status updated successfully',
      subject: data.subject,
    };
  } catch (error) {
    console.error('Error toggling subject status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Update subject (HOD only)
export const updateSubject = async (subjectId: string, subjectData: {
  code?: string;
  name?: string;
  description?: string;
  credits?: number;
  year?: number;
  semester?: string;
  division?: string;
  courseId?: string;
}): Promise<{ success: boolean; message?: string; error?: string; subject?: Subject }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects/${subjectId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(subjectData),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to update subject',
      };
    }

    return {
      success: true,
      message: data.message || 'Subject updated successfully',
      subject: data.subject,
    };
  } catch (error) {
    console.error('Error updating subject:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Create a new university (Super Admin only)
export const createUniversity = async (universityData: {
  code: string;
  name: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
}): Promise<{ success: boolean; message?: string; error?: string; university?: University }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/universities`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(universityData),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to create university',
      };
    }

    return {
      success: true,
      message: data.message || 'University created successfully',
      university: data.university,
    };
  } catch (error) {
    console.error('Error creating university:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Subject Assignment Functions

// Allocate subjects to faculty (HOD only)
export const allocateSubjectsToFaculty = async (facultyId: string, subjectIds: string[]): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects/allocate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ facultyId, subjectIds }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to allocate subjects',
      };
    }

    return {
      success: true,
      message: data.message || 'Subjects allocated successfully',
    };
  } catch (error) {
    console.error('Error allocating subjects:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Add subjects to faculty (HOD only)
export const addSubjectsToFaculty = async (facultyId: string, subjectIds: string[]): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects/add`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ facultyId, subjectIds }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to add subjects',
      };
    }

    return {
      success: true,
      message: data.message || 'Subjects added successfully',
    };
  } catch (error) {
    console.error('Error adding subjects:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Remove subjects from faculty (HOD only)
export const removeSubjectsFromFaculty = async (facultyId: string, subjectIds: string[]): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/subjects/remove`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ facultyId, subjectIds }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to remove subjects',
      };
    }

    return {
      success: true,
      message: data.message || 'Subjects removed successfully',
    };
  } catch (error) {
    console.error('Error removing subjects:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get faculty's own subjects from faculty_subjects table
export const getMyFacultySubjects = async (): Promise<Subject[]> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      console.error('No access token found');
      return [];
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/my-faculty-subjects`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Failed to fetch my faculty subjects:', data.message);
      return [];
    }

    return data.subjects || [];
  } catch (error) {
    console.error('Error fetching my faculty subjects:', error);
    return [];
  }
};

// Get faculty subjects (HOD or Faculty)
export const getFacultySubjects = async (facultyId: string): Promise<{ success: boolean; faculty?: any; subjects?: Subject[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/faculty/${facultyId}/subjects`, {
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
        error: data.message || 'Failed to fetch faculty subjects',
      };
    }

    return {
      success: true,
      faculty: data.faculty,
      subjects: data.subjects,
    };
  } catch (error) {
    console.error('Error fetching faculty subjects:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get all faculty with their subjects in HOD's department
export const getAllFacultySubjects = async (): Promise<{ success: boolean; faculty?: any[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/organizations/faculty-subjects`, {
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
        error: data.message || 'Failed to fetch faculty subjects',
      };
    }

    return {
      success: true,
      faculty: data.faculty,
    };
  } catch (error) {
    console.error('Error fetching all faculty subjects:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get faculty dashboard data
export const getFacultyDashboard = async (): Promise<{ success: boolean; data?: any; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/organizations/faculty/dashboard`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, data };
  } catch {
    return { success: false, error: 'Network error' };
  }
};

// Request subjects for faculty (Faculty only)
export const requestSubjects = async (
  subjectIds: string[]
): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/request`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subjectIds }),
      }
    );

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, message: data.message };
  } catch {
    return { success: false, error: 'Network error' };
  }
};

// Allocate cross-department subjects (HOD only)
export const allocateCrossDepartmentSubjects = async (
  facultyId: string,
  subjectIds: string[]
): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/allocate-cross-department`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ facultyId, subjectIds }),
      }
    );

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, message: data.message };
  } catch {
    return { success: false, error: 'Network error' };
  }
};

// Get cross-department faculty list (HOD only)
export const getCrossDepartmentFaculty = async (): Promise<{ success: boolean; faculty?: any[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/organizations/cross-department-faculty`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    
    console.log('getCrossDepartmentFaculty response:', {
      status: response.status,
      ok: response.ok,
      data: data
    });
    
    if (!response.ok) {
      console.error('getCrossDepartmentFaculty error:', data);
      
      // If it's a server error related to faculties property, return empty result instead of error
      if (response.status === 500 && data.error && data.error.includes('Property "faculties" was not found')) {
        console.warn('Server has database relation issue, returning empty cross-department faculty list');
        return { success: true, faculty: [] };
      }
      
      return { success: false, error: data.message || `HTTP ${response.status}` };
    }

    // Transform server response to match frontend expectations
    // Server returns: { data: [{ subject: {...}, externalFaculty: [...] }] }
    // Frontend expects: { faculty: [{ id, fullname, email, subjects: [...] }] }
    
    const facultyMap = new Map();
    
    if (data.data && Array.isArray(data.data)) {
      console.log('Processing cross-department data:', data.data);
      
      for (const item of data.data) {
        if (item.externalFaculty && Array.isArray(item.externalFaculty)) {
          for (const faculty of item.externalFaculty) {
            if (!facultyMap.has(faculty.id)) {
              facultyMap.set(faculty.id, {
                id: faculty.id,
                fullname: faculty.fullname,
                email: faculty.email,
                role: 'faculty',
                departmentId: faculty.departmentId,
                departmentName: 'Other Department',
                subjects: []
              });
            }
            
            // Add subject to this faculty's list
            facultyMap.get(faculty.id).subjects.push({
              id: item.subject.id,
              code: item.subject.code,
              name: item.subject.name,
              credits: item.subject.credits
            });
          }
        }
      }
    } else {
      console.warn('No cross-department data found or invalid format:', data);
    }

    const transformedFaculty = Array.from(facultyMap.values());
    console.log('Transformed cross-department faculty:', transformedFaculty);
    
    return { success: true, faculty: transformedFaculty };
  } catch (error) {
    console.error('Error in getCrossDepartmentFaculty:', error);
    return { success: false, error: 'Network error' };
  }
};

// Get subject faculty list (HOD and Faculty)
export const getSubjectFaculty = async (
  subjectId: string
): Promise<{ success: boolean; faculty?: any[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/${subjectId}/faculty`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message };

    // Server returns 'faculties' but we expect 'faculty'
    return { success: true, faculty: data.faculties || data.faculty };
  } catch {
    return { success: false, error: 'Network error' };
  }
};

// Subject Request Management APIs

// Get all subject requests for HOD to manage
// Get pending subject requests for HOD to manage
export const getPendingSubjectRequests = async (): Promise<{ success: boolean; requests?: any[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    console.log('Calling getPendingSubjectRequests API...');
    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/requests/pending`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('Response status:', response.status);
    
    const data = await response.json();
    console.log('Response data:', data);
    
    if (!response.ok) {
      return { success: false, error: data.message || `HTTP ${response.status}` };
    }

    return { success: true, requests: data.requests || [] };
  } catch (error) {
    console.error('Network error in getPendingSubjectRequests:', error);
    return { success: false, error: 'Network error - check if server is running' };
  }
};

// Get faculty's own subject requests
export const getMySubjectRequests = async (): Promise<{ success: boolean; requests?: any[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    console.log('Calling getMySubjectRequests API...');
    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/requests/my-requests`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    
    if (!response.ok) {
      return { success: false, error: data.message || `HTTP ${response.status}` };
    }

    return { success: true, requests: data.requests || [] };
  } catch (error) {
    console.error('Network error in getMySubjectRequests:', error);
    return { success: false, error: 'Network error - check if server is running' };
  }
};

// Approve a subject request
export const approveSubjectRequest = async (requestId: string): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    console.log('Approving subject request:', requestId);
    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/requests/${requestId}/approve`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    console.log('Approve response:', data);
    
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, message: data.message };
  } catch (error) {
    console.error('Error approving request:', error);
    return { success: false, error: 'Network error' };
  }
};

// Reject a subject request
export const rejectSubjectRequest = async (requestId: string, reason?: string): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    console.log('Rejecting subject request:', requestId, 'with reason:', reason);
    const response = await fetch(
      `${API_BASE_URL}/api/organizations/subjects/requests/${requestId}/reject`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason }),
      }
    );

    const data = await response.json();
    console.log('Reject response:', data);
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, message: data.message };
  } catch {
    return { success: false, error: 'Network error' };
  }
};




// Get university details by ID
export const getUniversityById = async (universityId: string): Promise<{ success: boolean; university?: any; error?: string }> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations/universities/${universityId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch university',
      };
    }

    return {
      success: true,
      university: data.university,
    };
  } catch (error) {
    console.error('Error fetching university:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

// Get college details by ID
export const getCollegeById = async (collegeId: string): Promise<{ success: boolean; college?: any; error?: string }> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations/colleges/${collegeId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch college',
      };
    }

    return {
      success: true,
      college: data.college,
    };
  } catch (error) {
    console.error('Error fetching college:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};
// Get divisions for a department (HOD/Faculty only)
export const getDivisionsByDepartment = async (
  departmentId: string
): Promise<{ success: boolean; divisions?: string[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/organizations/departments/${departmentId}/divisions`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, divisions: data.divisions };
  } catch {
    return { success: false, error: 'Network error' };
  }
};


// Get subjects by course ID (Student only)
export const getSubjectsByCourse = async (
  courseId: string
): Promise<{ success: boolean; subjects?: Subject[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) return { success: false, error: 'Not authenticated' };

    const response = await fetch(
      `${API_BASE_URL}/api/courses/${courseId}/subjects`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.message };

    return { success: true, subjects: data.subjects || [] };
  } catch (error) {
    console.error('Error fetching subjects by course:', error);
    return { success: false, error: 'Network error' };
  }
};

// Update university logo (University Admin only)
export const updateUniversityLogo = async (universityId: string, logoFile: File): Promise<{ success: boolean; message?: string; error?: string; logoUrl?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('logo', logoFile);

    const response = await fetch(`${API_BASE_URL}/api/organizations/universities/${universityId}/logo`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to update university logo',
      };
    }

    return {
      success: true,
      message: data.message || 'University logo updated successfully',
      logoUrl: data.logoUrl,
    };
  } catch (error) {
    console.error('Error updating university logo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Update college logo (College Admin only)
export const updateCollegeLogo = async (collegeId: string, logoFile: File): Promise<{ success: boolean; message?: string; error?: string; logoUrl?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('logo', logoFile);

    const response = await fetch(`${API_BASE_URL}/api/organizations/colleges/${collegeId}/logo`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to update college logo',
      };
    }

    return {
      success: true,
      message: data.message || 'College logo updated successfully',
      logoUrl: data.logoUrl,
    };
  } catch (error) {
    console.error('Error updating college logo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};
