import { getAccessToken } from './authApi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/* =======================
   Interfaces
======================= */

export type TestStatus = 'ACTIVE';

export interface Test {
  id: string;
  testname: string;
  year?: number;
  semester: string;
  division: string;
  subjectId: string;
  date: string;        // YYYY-MM-DD
  time: string;        // HH:mm
  test_duration: number;
  status: TestStatus;
  createdAt: string;
  updatedAt: string;
  subject?: {
    id: string;
    name: string;
    code: string;
  };
}
export interface CreateLecturePayload {
  title: string;
  description?: string;
  lectureDate: string; // ISO date (YYYY-MM-DD)
  startTime: string;   // HH:mm
  endTime: string;     // HH:mm
  facultyId: string;
  subjectId: string;
  departmentId: string;
  semester: string;
  division: string;    // Fixed: was 'devision'
  year?: number;
  lectureType: string;
  notes?: string;
  week_day: string;
  location?: string;   // New field for lecture location
}

export interface Lecture {
  id: string;
  title: string;
  description?: string;
  lectureDate: string;
  startTime: string;
  endTime: string;
  facultyId: string;
  subjectId: string;
  departmentId: string;
  semester: string;
  division: string;    // Fixed: was 'devision'
  year?: number;
  //  lectureType: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  universityId: string;
  collegeId: string;
    lectureType: 'theory' | 'lab';
  week_day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  location?: string;   // New field for lecture location
  subject?: {
    id: string;
    name: string;
    code: string;
  };
  faculty?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  department?: {
    id: string;
    name: string;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/* =======================
   Create Lecture
======================= */

export const createLecture = async (
  payload: CreateLecturePayload
): Promise<ApiResponse<Lecture>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/lectures/create-lecture`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to create lecture',
      };
    }

    return {
      success: true,
      data: data.lecture,
      message: data.message || 'Lecture created successfully',
    };
  } catch (error) {
    console.error('Create lecture error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

/* =======================
   Delete Lecture
======================= */

export const deleteLecture = async (
  lectureId: string
): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/delete-lecture/${lectureId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to delete lecture',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'Lecture deleted successfully',
    };
  } catch (error) {
    console.error('Delete lecture error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

/* =======================
   Edit Lecture
======================= */

export const editLecture = async (
  lectureId: string,
  payload: Partial<CreateLecturePayload>
): Promise<ApiResponse<Lecture>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/lectures/edit-lecture/${lectureId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to update lecture',
      };
    }

    return {
      success: true,
      data: data.lecture,
      message: data.message || 'Lecture updated successfully',
    };
  } catch (error) {
    console.error('Edit lecture error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

/* =======================
   Get Lectures for HOD
======================= */

export interface HODLectureFilters {
  hodId?: string;
  year?: number;
  semester?: string;
  division?: string;
  week_day?: string;
}

export const getLecturesForHOD = async (
  filters: HODLectureFilters
): Promise<ApiResponse<Lecture[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    // Build query parameters - all are required by backend
    const queryParams = new URLSearchParams();
    if (filters.hodId) queryParams.append('hodId', filters.hodId);
    if (filters.year) queryParams.append('year', filters.year.toString());
    if (filters.semester) queryParams.append('semester', filters.semester);
    if (filters.division) queryParams.append('division', filters.division);
    if (filters.week_day) queryParams.append('week_day', filters.week_day);

    const url = `${API_BASE_URL}/api/lectures/get-lecture-hod?${queryParams.toString()}`;

    console.log('Making API call to:', url);
    console.log('With token:', token ? 'Present' : 'Missing');
    console.log('Filters:', filters);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    let data;
    try {
      data = await response.json();
    } catch (jsonError) {
      console.error('Failed to parse JSON response:', jsonError);
      const textResponse = await response.text();
      console.log('Raw response:', textResponse);
      return {
        success: false,
        error: `Server returned non-JSON response (${response.status}): ${textResponse.substring(0, 200)}`,
      };
    }

    console.log('API Response data:', data);

    if (!response.ok) {
      return {
        success: false,
        error: data.message || `HTTP ${response.status}: ${data.error || 'Failed to fetch lectures'}`,
      };
    }

    return {
      success: true,
      data: data.data || [],
      message: 'Lectures fetched successfully',
    };
  } catch (error) {
    console.error('Get HOD lectures error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

/* =======================
   Get Lecture by ID
======================= */

export const getLectureById = async (
  lectureId: string
): Promise<ApiResponse<Lecture>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/lectures/${lectureId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch lecture',
      };
    }

    return {
      success: true,
      data: data.lecture || data,
      message: 'Lecture fetched successfully',
    };
  } catch (error) {
    console.error('Get lecture by ID error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

//Get lectures for faculty 


export const getLecturesForFaculty = async (
): Promise<ApiResponse<Lecture[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const url = `${API_BASE_URL}/api/lectures/get-lecture-faculty`;

    console.log('Making API call to:', url);
    console.log('With token:', token ? 'Present' : 'Missing');


    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    let data;
    try {
      data = await response.json();
    } catch (jsonError) {
      console.error('Failed to parse JSON response:', jsonError);
      const textResponse = await response.text();
      console.log('Raw response:', textResponse);
      return {
        success: false,
        error: `Server returned non-JSON response (${response.status}): ${textResponse.substring(0, 200)}`,
      };
    }

    console.log('API Response data:', data);

    if (!response.ok) {
      return {
        success: false,
        error: data.message || `HTTP ${response.status}: ${data.error || 'Failed to fetch lectures'}`,
      };
    }

    return {
      success: true,
      data: data.data || [],
      message: 'Lectures fetched successfully',
    };
  } catch (error) {
    console.error('Get Faculty lectures error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

/* =======================
   Get Lectures for Student
======================= */

export const getLecturesForStudent = async (
): Promise<ApiResponse<Lecture[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const url = `${API_BASE_URL}/api/lectures/get-lecture-student`;

    console.log('Making API call to:', url);
    console.log('With token:', token ? 'Present' : 'Missing');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    let data;
    try {
      data = await response.json();
    } catch (jsonError) {
      console.error('Failed to parse JSON response:', jsonError);
      const textResponse = await response.text();
      console.log('Raw response:', textResponse);
      return {
        success: false,
        error: `Server returned non-JSON response (${response.status}): ${textResponse.substring(0, 200)}`,
      };
    }

    console.log('API Response data:', data);

    if (!response.ok) {
      return {
        success: false,
        error: data.message || `HTTP ${response.status}: ${data.error || 'Failed to fetch lectures'}`,
      };
    }

    return {
      success: true,
      data: data.data || [],
      message: 'Lectures fetched successfully',
    };
  } catch (error) {
    console.error('Get Student lectures error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

/* ======================= Get Tests for Student ======================= */

export const getTestsForStudent = async (): Promise<ApiResponse<Test[]>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.'};
    }

    const url = `${API_BASE_URL}/api/test/get-test-student`;

    console.log('Making API call to:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    let data;
    try {
      data = await response.json();
    } catch (err) {
      await response.text();
      return {
        success: false,
        error: `Server returned non-JSON response (${response.status})`,
      };
    }

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to fetch tests',
      };
    }

    return {
      success: true,
      data: data.data || [],
      message: data.message || 'Tests fetched successfully',
    };
  } catch (error) {
    console.error('Get Tests For Student Error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};

