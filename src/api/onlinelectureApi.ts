import { getAccessToken } from './authApi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface OnlineLecture {
  id: string;
  lectureId: string;
  lecture: any;
  expired: boolean;
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/* -----------------------------------------
 * FACULTY: Make Lecture Online
 * ----------------------------------------- */
export const makeOnlineLecture = async (
  lectureId: string
): Promise<ApiResponse<OnlineLecture>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/lectures/make-online-lecture`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ lectureId }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to make lecture online',
      };
    }

    return {
      success: true,
      data: data.data,
      message: data.message || 'Online lecture created successfully',
    };
  } catch (error) {
    console.error('Make online lecture error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

/* -----------------------------------------
 * STUDENT: Get Online Lectures
 * ----------------------------------------- */
export const getOnlineLecturesForStudent = async (): Promise<
  ApiResponse<OnlineLecture[]>
> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/get-online-lectures-student`,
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
      return {
        success: false,
        error: data.message || 'Failed to fetch online lectures',
      };
    }

    return {
      success: true,
      data: data.data || [],
      message: data.message || 'Online lectures fetched successfully',
    };
  } catch (error) {
    console.error('Get online lectures error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

/* -----------------------------------------
 * STUDENT: Get Online Lectures for Specific Lecture
 * ----------------------------------------- */
export const getOnlineLectureForLecture = async (
  lectureId: string
): Promise<ApiResponse<OnlineLecture | null>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/get-online-lectures-student`,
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
      return {
        success: false,
        error: data.message || 'Failed to fetch online lectures',
      };
    }

    // Filter for the specific lecture
    const onlineLecture = (data.data || []).find(
      (lecture: OnlineLecture) => lecture.lectureId === lectureId
    );

    return {
      success: true,
      data: onlineLecture || null,
      message: onlineLecture ? 'Online lecture found' : 'No online lecture for this lecture',
    };
  } catch (error) {
    console.error('Get online lecture for lecture error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

/* -----------------------------------------
 * STUDENT: Check if Online Lecture is Active
 * ----------------------------------------- */
export const checkOnlineLectureActive = async (
  onlineLectureId: string
): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/check-online-lecture-active/${onlineLectureId}`,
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
      return {
        success: false,
        error: data.message || 'Failed to check online lecture status',
      };
    }

    return {
      success: true,
      data: data.data?.isActive || false,
      message: data.message || 'Status checked',
    };
  } catch (error) {
    console.error('Check online lecture active error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

/* -----------------------------------------
 * STUDENT: Get All Active Online Lectures
 * ----------------------------------------- */
export const getActiveOnlineLectures = async (): Promise<ApiResponse<string[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/get-active-online-lectures`,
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
      return {
        success: false,
        error: data.message || 'Failed to fetch active online lectures',
      };
    }

    return {
      success: true,
      data: data.data || [],
      message: data.message || 'Active lectures fetched',
    };
  } catch (error) {
    console.error('Get active online lectures error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

/* -----------------------------------------
 * STUDENT: Join Online Lecture
 * ----------------------------------------- */
export const joinOnlineLecture = async (
  onlineLectureId: string
): Promise<ApiResponse<any>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/join-online-lecture/${onlineLectureId}`,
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
      return {
        success: false,
        error: data.message || 'Failed to join online lecture',
      };
    }

    return {
      success: true,
      data: data.data,
      message: data.message || 'Online lecture joined successfully',
    };
  } catch (error) {
    console.error('Join online lecture error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

/* -----------------------------------------
 * FACULTY: Expire Online Lecture
 * ----------------------------------------- */
export const expireOnlineLecture = async (
  onlineLectureId: string
): Promise<ApiResponse<OnlineLecture>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/lectures/make-expired-online-lecture/${onlineLectureId}`,
      {
        method: 'PUT',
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
        error: data.message || 'Failed to expire online lecture',
      };
    }

    return {
      success: true,
      data: data.data,
      message: data.message || 'Online lecture expired successfully',
    };
  } catch (error) {
    console.error('Expire online lecture error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error. Please try again.',
    };
  }
};
