// Parent API for managing children and parent-child relationships

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production' 
    ? import.meta.env.VITE_PROD_API_URL 
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

// Types
export interface ChildLink {
  id: string;
  studentEmail: string;
  studentName: string;
  status: 'pending' | 'hod_approved' | 'fully_approved' | 'rejected';
  isHodApproved: boolean;
  isStudentApproved: boolean;
  isRejected: boolean;
  rejectionReason: string | null;
  createdAt: string;
  hodApprovedAt: string | null;
  studentApprovedAt: string | null;
}

export interface ApprovedChild {
  id: string;
  email: string;
  fullname: string;
  mobileNumber: string;
  role: string;
  isApproved: boolean;
  isActive: boolean;
  universityId: string;
  collegeId: string;
  departmentId: string;
  year: number;
  createdAt: string;
  updatedAt: string;
  linkId: string;
  linkApprovedAt: string;
  studentProfileId?: string;
}

export interface ApiResponse<T = any> {
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
  count?: number;
  children?: T[];
  link?: any;
  userId?: string;
  needsApproval?: boolean;
}

// Get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// Parent registration (no child email needed)
export const registerParent = async (data: {
  fullname: string;
  email: string;
  mobileNumber: string;
  password: string;
}): Promise<{ success: boolean; message?: string; error?: string; userId?: string }> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/signup/parent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Registration failed',
      };
    }

    return {
      success: true,
      message: result.message || 'Registration successful',
      userId: result.userId,
    };
  } catch (error) {
    console.error('Error registering parent:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Add child by email
export const addChild = async (childEmail: string, relationshipType?: string): Promise<{ success: boolean; message?: string; error?: string; link?: any }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const payload: any = { childEmail };
    if (relationshipType) {
      payload.relationshipType = relationshipType;
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent/add-child`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to add child',
      };
    }

    return {
      success: true,
      message: result.message || 'Child added successfully',
      link: result.link,
    };
  } catch (error) {
    console.error('Error adding child:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get all children with their status (pending and approved)
export const getMyChildren = async (): Promise<{ success: boolean; children?: ChildLink[]; count?: number; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent/my-children`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch children',
      };
    }

    return {
      success: true,
      children: result.children || [],
      count: result.count || 0,
    };
  } catch (error) {
    console.error('Error fetching children:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Remove pending child link
export const removeChild = async (linkId: string): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent/remove-child/${linkId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to remove child',
      };
    }

    return {
      success: true,
      message: result.message || 'Child removed successfully',
    };
  } catch (error) {
    console.error('Error removing child:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get approved children data (full details)
export const getApprovedChildren = async (): Promise<{ success: boolean; children?: ApprovedChild[]; count?: number; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/users/my-children`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch approved children',
      };
    }

    return {
      success: true,
      children: result.children || [],
      count: result.count || 0,
    };
  } catch (error) {
    console.error('Error fetching approved children:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Student APIs (for parent approval)

// Get pending parent links (for students) - also returns rejected links
export const getPendingParents = async (): Promise<{ 
  success: boolean; 
  pendingParents?: any[]; 
  rejectedParents?: RejectedParent[];
  count?: number; 
  rejectedCount?: number;
  error?: string 
}> => {
  try {
    const token = getAuthToken();
    
    console.log('=== getPendingParents API Call ===');
    console.log('API URL:', `${API_BASE_URL}/api/auth/parent-approvals/pending`);
    console.log('Token exists:', !!token);
    
    if (!token) {
      console.error('No token found');
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-approvals/pending`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response ok:', response.ok);
    
    const result = await response.json();
    console.log('Response data:', result);

    if (!response.ok) {
      console.error('API error:', result.message);
      return {
        success: false,
        error: result.message || 'Failed to fetch pending parents',
      };
    }

    console.log('Pending parents from API:', result.pendingParents);
    console.log('Rejected parents from API:', result.rejectedParents);
    console.log('Pending count:', result.count);
    console.log('Rejected count:', result.rejectedCount);

    return {
      success: true,
      pendingParents: result.pendingParents || [],
      rejectedParents: result.rejectedParents || [],
      count: result.count || 0,
      rejectedCount: result.rejectedCount || 0,
    };
  } catch (error) {
    console.error('Error fetching pending parents:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Approve parent link (for students)
export const approveParent = async (linkId: string): Promise<{ success: boolean; message?: string; error?: string; link?: any }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-approvals/approve/${linkId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to approve parent',
      };
    }

    return {
      success: true,
      message: result.message || 'Parent approved successfully',
      link: result.link,
    };
  } catch (error) {
    console.error('Error approving parent:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Reject parent link (for students)
export const rejectParent = async (linkId: string, reason: string): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-approvals/reject/${linkId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to reject parent',
      };
    }

    return {
      success: true,
      message: result.message || 'Parent rejected successfully',
    };
  } catch (error) {
    console.error('Error rejecting parent:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// HOD APIs (for parent link approval)

// Approve parent link (for HOD)
export const approveParentLinkByHod = async (linkId: string): Promise<{ success: boolean; message?: string; error?: string; link?: any }> => {
  try {
    const token = getAuthToken();
    
    console.log('=== approveParentLinkByHod API Call ===');
    console.log('Link ID:', linkId);
    console.log('API URL:', `${API_BASE_URL}/api/auth/parent-links/approve/${linkId}`);
    console.log('Token exists:', !!token);
    
    if (!token) {
      console.error('No token found');
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-links/approve/${linkId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Response status:', response.status);
    console.log('Response ok:', response.ok);
    
    const result = await response.json();
    console.log('Response data:', result);

    if (!response.ok) {
      console.error('API error:', result.message);
      return {
        success: false,
        error: result.message || 'Failed to approve parent link',
      };
    }

    console.log('✅ Parent link approved successfully');
    return {
      success: true,
      message: result.message || 'Parent link approved successfully',
      link: result.link,
    };
  } catch (error) {
    console.error('Error approving parent link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Reject parent link (for HOD)
export const rejectParentLinkByHod = async (linkId: string, reason: string): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-links/reject/${linkId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to reject parent link',
      };
    }

    return {
      success: true,
      message: result.message || 'Parent link rejected successfully',
    };
  } catch (error) {
    console.error('Error rejecting parent link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get rejected parent links (for students)
export interface RejectedParent {
  linkId: string;
  parentId: string;
  parentEmail: string;
  parentName: string;
  parentMobile: string;
  relationshipType: string;
  rejectionReason: string;
  rejectedAt: string;
  createdAt: string;
}

export const getRejectedParents = async (): Promise<{ success: boolean; rejectedParents?: RejectedParent[]; count?: number; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-approvals/rejected`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch rejected parents',
      };
    }

    return {
      success: true,
      rejectedParents: result.rejectedParents || [],
      count: result.count || 0,
    };
  } catch (error) {
    console.error('Error fetching rejected parents:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get parent approval history (for students) - returns pending, approved, and rejected
export interface ParentLinkHistory {
  linkId: string;
  parentId: string;
  parentEmail: string;
  parentName: string;
  parentMobile: string;
  relationshipType: string;
  status: string;
  isStudentApproved: boolean;
  isHodApproved: boolean;
  isRejected: boolean;
  rejectedBy?: string;
  rejectionReason?: string;
  createdAt: string;
  studentApprovedAt?: string;
  hodApprovedAt?: string;
  rejectedAt?: string;
}

export const getParentApprovalHistory = async (): Promise<{ 
  success: boolean; 
  pending?: ParentLinkHistory[];
  fullyApproved?: ParentLinkHistory[];
  rejected?: ParentLinkHistory[];
  summary?: {
    pending: number;
    studentApproved: number;
    fullyApproved: number;
    rejected: number;
  };
  error?: string 
}> => {
  try {
    const token = getAuthToken();
    
    console.log('=== getParentApprovalHistory API Call ===');
    console.log('API URL:', `${API_BASE_URL}/api/auth/parent-approvals/history`);
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-approvals/history`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();
    console.log('History response:', result);

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch parent approval history',
      };
    }

    return {
      success: true,
      pending: result.links?.pending || [],
      fullyApproved: result.links?.fullyApproved || [],
      rejected: result.links?.rejected || [],
      summary: result.summary,
    };
  } catch (error) {
    console.error('Error fetching parent approval history:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Get approved parents (for students)
export interface ApprovedParent {
  linkId: string;
  parentId: string;
  parentEmail: string;
  parentName: string;
  parentMobile: string;
  relationshipType: string;
  approvedAt: string;
  createdAt: string;
}

export const getApprovedParents = async (): Promise<{ success: boolean; approvedParents?: ApprovedParent[]; count?: number; error?: string }> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/parent-approvals/approved`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch approved parents',
      };
    }

    return {
      success: true,
      approvedParents: result.approvedParents || [],
      count: result.count || 0,
    };
  } catch (error) {
    console.error('Error fetching approved parents:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};
