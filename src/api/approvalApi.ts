import { getAccessToken } from './authApi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface PendingUser {
  id: string;
  email: string;
  fullname: string;
  mobileNumber: string;
  role: string;
  universityId?: string;
  collegeId?: string;
  departmentId?: string;
  year?: string;
  subjectId?: string;
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Get pending approvals
export const getPendingApprovals = async (): Promise<ApiResponse<PendingUser[]>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/approvals/pending`, {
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
        error: data.message || 'Failed to fetch pending approvals',
      };
    }

    return {
      success: true,
      data: data, // Return full data object including pendingParentLinks
      message: `Found ${data.count || 0} pending approvals`,
    };
  } catch (error) {
    console.error('Get pending approvals error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Approve a user
export const approveUser = async (userId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/approvals/approve/${userId}`, {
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
        error: data.message || 'Failed to approve user',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'User approved successfully',
    };
  } catch (error) {
    console.error('Approve user error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Reject a user
export const rejectUser = async (userId: string, reason?: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/approvals/reject/${userId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: reason || 'No reason provided' }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to reject user',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'User rejected successfully',
    };
  } catch (error) {
    console.error('Reject user error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Parent-Student Link Approval Interfaces
export interface ParentApproval {
  id: string;
  studentId: string;
  parentId: string;
  status: string;
  requestedAt: string;
  student: {
    fullname: string;
    email: string;
    rollNumber?: string;
  };
  parent: {
    fullname: string;
    email: string;
    mobileNumber?: string;
  };
}

// Get pending parent-student link approvals
export const getPendingParentApprovals = async (): Promise<ApiResponse<ParentApproval[]>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/parent/approvals/pending`, {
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
        error: data.message || 'Failed to fetch pending parent approvals',
      };
    }

    return {
      success: true,
      data: data.approvals || [],
      message: data.message,
    };
  } catch (error) {
    console.error('Get pending parent approvals error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Approve a parent-student link
export const approveParentLink = async (approvalId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/parent/approvals/${approvalId}/approve`, {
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
        error: data.message || 'Failed to approve parent link',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'Parent link approved successfully',
    };
  } catch (error) {
    console.error('Approve parent link error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Reject a parent-student link
export const rejectParentLink = async (approvalId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/parent/approvals/${approvalId}/reject`, {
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
        error: data.message || 'Failed to reject parent link',
      };
    }

    return {
      success: true,
      data,
      message: data.message || 'Parent link rejected successfully',
    };
  } catch (error) {
    console.error('Reject parent link error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};
