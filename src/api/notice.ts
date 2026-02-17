import { getAccessToken } from './authApi';

/* =========================
   Base URL
========================= */

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production'
    ? import.meta.env.VITE_PROD_API_URL
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

/* =========================
   Types
========================= */

export const NoticeAudience = {
  STUDENT: 'student',
  PARENT: 'parent',
  BOTH: 'both',
  FACULTY: 'faculty',
  EVERYONE: 'everyone'
} as const;

export type NoticeAudience =
  typeof NoticeAudience[keyof typeof NoticeAudience];

export type CreatedByRole = 'hod' | 'admin';

export interface Notice {
  id: string;
  title: string;
  message: string;
  targetAudience: NoticeAudience;
  departmentId: string;
  courseId?: string;
  createdById: string;
  createdByRole: CreatedByRole;
  isActive: boolean;
  publishAt: string | null;
  expireAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/* =========================
   Helpers
========================= */

const authHeaders = () => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated');

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

/* =========================
   API Calls
========================= */

/**
 * Create Notice
 * POST /api/notices
 */
export const createNotice = async (payload: {
  title: string;
  message: string;
  targetAudience: NoticeAudience;
  departmentId: string;
  universityId: string;
  collegeId: string;
  courseId?: string;
  createdById: string;
  createdByRole?: CreatedByRole;
  publishAt?: string | null;
  expireAt?: string | null;
}): Promise<ApiResponse<Notice>> => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/notices/create-notice`,
      {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to create notice',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error('Create notice error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};


/**
 * Get Notices
 * GET /api/notices?departmentId=xxx&audience=student|parent|both
 */
export const getNotices = async (
  departmentId: string,
  audience: NoticeAudience
): Promise<ApiResponse<Notice[]>> => {
  try {
    const url = `${API_BASE_URL}/api/notices/get-notice?departmentId=${encodeURIComponent(departmentId)}&audience=${encodeURIComponent(audience)}`;
    console.log('🔍 Final URL being called:', url);
    console.log('🔍 Department ID (raw):', departmentId);
    console.log('🔍 Department ID (encoded):', encodeURIComponent(departmentId));

    const response = await fetch(url, {
      method: 'GET',
      headers: authHeaders(),
    });

    const result = await response.json();
    console.log('🔍 API Response Status:', response.status);
    console.log('🔍 API Response Data:', result);

    if (!response.ok) {
      console.error('❌ API Error:', result);
      return {
        success: false,
        error: result.message || 'Failed to fetch notices',
      };
    }

    return {
      success: true,
      data: result.data || [],
      message: result.message,
    };
  } catch (error) {
    console.error('Get notices error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/**
 * Get All Notices with Filters
 * GET /api/notices/all?universityId=xxx&collegeId=xxx&departmentId=xxx
 */
export const getAllNotices = async (filters: {
  universityId?: string;
  collegeId?: string;
  departmentId?: string;
}): Promise<ApiResponse<{ count: number; data: Notice[] }>> => {
  try {
    // Validation: At least one filter parameter is required
    if (!filters.universityId && !filters.collegeId && !filters.departmentId) {
      return {
        success: false,
        error: 'At least one filter parameter is required: universityId, collegeId, or departmentId',
      };
    }

    // Build query string
    const queryParams = new URLSearchParams();
    if (filters.universityId) queryParams.append('universityId', filters.universityId);
    if (filters.collegeId) queryParams.append('collegeId', filters.collegeId);
    if (filters.departmentId) queryParams.append('departmentId', filters.departmentId);

    const url = `${API_BASE_URL}/api/notices/get-all-notice?${queryParams.toString()}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: authHeaders(),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch notices',
      };
    }

    return {
      success: true,
      data: {
        count: result.count || 0,
        data: result.data || [],
      },
      message: result.message,
    };
  } catch (error) {
    console.error('Get all notices error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

export const getFacultyNotices = async (): Promise<ApiResponse<{ count: number; data: Notice[] }>> => {
  try {
    const url = `${API_BASE_URL}/api/notices/get-all-notice-faculty`;

    const response = await fetch(url, {
      method: 'GET',
      headers: authHeaders(),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch faculty notices',
      };
    }

    return {
      success: true,
      data: {
        count: result.count || 0,
        data: result.data || [],
      },
      message: result.message,
    };
  } catch (error) {
    console.error('Get faculty notices error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/**
 * Get Student Notices
 * GET /api/notices/get-all-notice-student
 */
export const getStudentNotices = async (): Promise<ApiResponse<{ count: number; data: Notice[] }>> => {
  try {
    const url = `${API_BASE_URL}/api/notices/get-all-notice-student`;

    const response = await fetch(url, {
      method: 'GET',
      headers: authHeaders(),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch student notices',
      };
    }

    return {
      success: true,
      data: {
        count: result.count || 0,
        data: result.data || [],
      },
      message: result.message,
    };
  } catch (error) {
    console.error('Get student notices error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};
