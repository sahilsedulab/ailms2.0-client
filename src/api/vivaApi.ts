import { getAccessToken } from './authApi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/* ------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------*/

export interface CreateVivaPayload {
  studentId: string;
  subjectId: string;        // ✅ NEW
  durationMinutes: number;
}

export interface CreateVivaResponse {
  id: string;
  roomName: string;
  subjectId: string;        // ✅ NEW
  expiresAt: string;
}

export interface Viva {
  id: string;
  facultyId: string;
  studentId: string;
  subjectId: string;        // ✅ NEW
  roomName: string;
  startedAt: string;
  expiresAt: string;
  status: string;
  facultyJoined: boolean;
  studentJoined: boolean;
}


export interface JoinVivaResponse {
  roomName: string;
  jitsiUrl: string;
  expiresAt: string;
}

export interface GetVivaResponse {
  id: string;
  roomName: string;
  expiresAt: string;
  studentName: string;
  subjectName: string;
  durationMinutes: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface CreateVivaSchedulePayload {
  studentId: string;
  subjectId: string;
  scheduledDate: string;
  scheduledTime: string;
  message: string;
  description: string;
  departmentId?: string;
  collegeId?: string;
  universityId?: string;
}

export interface VivaSchedule {
  id: string;
  facultyId: string;
  subjectId: string;
  scheduledDate: string;
  scheduledTime: string;
  message: string;
  description: string;
  departmentId: string;
  collegeId: string;
  universityId: string;
  isActive: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetVivaSchedulesResponse {
  schedules: VivaSchedule[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  count?: number;
}

/* ------------------------------------------------------------------
 * FACULTY – Create Viva & Auto Join
 * POST /api/viva/create-viva
 * ------------------------------------------------------------------*/
export const createViva = async (
  payload: CreateVivaPayload
): Promise<ApiResponse<CreateVivaResponse>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/viva/create-viva`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to create viva',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',
    };
  }
};


/* ------------------------------------------------------------------
 * STUDENT – Get Active Viva Sessions
 * GET /api/viva/student/viva
 * ------------------------------------------------------------------*/
export const getStudentVivas = async (): Promise<ApiResponse<Viva[]>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/viva/student/viva`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch vivas',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error',
    };
  }
};


/* ------------------------------------------------------------------
 * FACULTY / STUDENT – Join Viva
 * GET /api/viva/join/:id
 * ------------------------------------------------------------------*/
export const joinViva = async (
  vivaId: string
): Promise<ApiResponse<JoinVivaResponse>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/viva/join/${vivaId}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to join viva',
      };
    }

    return {
      success: true,
      data: {
        roomName: result.roomName,
        jitsiUrl: result.jitsiUrl || '',
        expiresAt: result.expiresAt,
      },
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error',
    };
  }
};


/* ------------------------------------------------------------------
 * FACULTY – End Viva
 * POST /api/viva/end/:id
 * ------------------------------------------------------------------*/
export const endViva = async (
  vivaId: string
): Promise<ApiResponse<void>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/viva/end/${vivaId}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to end viva',
      };
    }

    return {
      success: true,
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',


    };
  }
};


/* ------------------------------------------------------------------
 * FACULTY – Create Viva Schedule for Students
 * POST /api/viva/schedule
 * ------------------------------------------------------------------*/
export const createVivaSchedule = async (
  payload: CreateVivaSchedulePayload
): Promise<ApiResponse<VivaSchedule>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/viva/create-schedule`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to create viva schedule',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',
    };
  }
};


/* ------------------------------------------------------------------
 * FACULTY – Get Viva Schedules
 * GET /api/viva/schedule
 * ------------------------------------------------------------------*/
export const getVivaSchedulesForFaculty = async (
  page?: number,
  limit?: number
): Promise<ApiResponse<GetVivaSchedulesResponse>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    // Build query parameters
    const params = new URLSearchParams();
    if (page !== undefined) {
      params.append('page', page.toString());
    }
    if (limit !== undefined) {
      params.append('limit', limit.toString());
    }

    const queryString = params.toString();
    const url = `${API_BASE_URL}/api/viva/get-schedule-for-faculty${queryString ? `?${queryString}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch viva schedules',
      };
    }

    return {
      success: true,
      data: {
        schedules: result.data || [],
        pagination: result.pagination,
        count: result.count,
      },
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',
    };
  }
};


/* ------------------------------------------------------------------
 * STUDENT – Get Viva Schedules
 * GET /api/viva/get-schedule-for-student
 * ------------------------------------------------------------------*/
export const getVivaSchedulesForStudent = async (): Promise<ApiResponse<VivaSchedule[]>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/viva/get-schedule-for-student`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch viva schedules',
      };
    }

    return {
      success: true,
      data: result.data || [],
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',
    };
  }
};


/* ------------------------------------------------------------------
 * FACULTY – Get Viva History
 * GET /api/viva/history
 * ------------------------------------------------------------------*/
export const getVivaHistoryForFaculty = async (
  page?: number,
  limit?: number
): Promise<ApiResponse<{ vivas: Viva[]; pagination?: { page: number; limit: number; total: number; totalPages: number }; count?: number }>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    // Build query parameters
    const params = new URLSearchParams();
    if (page !== undefined) {
      params.append('page', page.toString());
    }
    if (limit !== undefined) {
      params.append('limit', limit.toString());
    }

    const queryString = params.toString();
    const url = `${API_BASE_URL}/api/viva/get-schedule-history-faculty${queryString ? `?${queryString}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch viva history',
      };
    }

    return {
      success: true,
      data: {
        vivas: result.data || [],
        pagination: result.pagination,
        count: result.count,
      },
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',
    };
  }
};

export const getOngoingVivaForFaculty = async (
  page?: number,
  limit?: number
): Promise<ApiResponse<{ vivas: Viva[]; pagination?: { page: number; limit: number; total: number; totalPages: number }; count?: number }>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated' };
    }

    // Build query parameters
    const params = new URLSearchParams();
    if (page !== undefined) {
      params.append('page', page.toString());
    }
    if (limit !== undefined) {
      params.append('limit', limit.toString());
    }

    const queryString = params.toString();
    const url = `${API_BASE_URL}/api/viva/get-schedule-ongoing-faculty${queryString ? `?${queryString}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch viva history',
      };
    }

    return {
      success: true,
      data: {
        vivas: result.data || [],
        pagination: result.pagination,
        count: result.count,
      },
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Network error',
    };
  }
};