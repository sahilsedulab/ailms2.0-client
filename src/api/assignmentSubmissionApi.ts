import { apiRequest } from './config';
import { getFileUrl, downloadFile, viewFile } from '../utils/fileUtils';

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  subjectId: string;
  // New academic context fields
  departmentId: string;
  year?: number;
  semester?: string;
  fileUrl: string;
  comments?: string;
  status: 'submitted' | 'resubmitted' | 'graded' | 'late';
  marks?: number;
  totalMarks?: number;
  feedback?: string;
  gradedById?: string;
  gradedAt?: string;
  isActive: number;
  submittedAt: string;
  updatedAt: string;
  assignment?: {
    id: string;
    title: string;
    type: string;
    dueDate?: string;
    totalMarks?: number;
    acceptingSubmissions: number;
  };
  student?: {
    id: string;
    fullname: string;
    email: string;
  };
  grader?: {
    id: string;
    fullname: string;
    email: string;
  };
}

export interface SubmitAssignmentRequest {
  assignmentId: string;
  comments?: string;
}

export interface GradeSubmissionRequest {
  marks: number;
  totalMarks: number;
  feedback?: string;
}

export interface SubmissionStats {
  totalStudents: number;
  submittedCount: number;
  pendingCount: number;
  gradedCount: number;
  lateSubmissions: number;
  averageMarks?: number;
}

export interface AssignmentSubmissionResponse {
  message: string;
  data: AssignmentSubmission | AssignmentSubmission[];
  stats?: SubmissionStats;
  count?: number;
}

class AssignmentSubmissionApi {
  // Submit assignment (student)
  async submitAssignment(file: File, data: SubmitAssignmentRequest): Promise<AssignmentSubmissionResponse> {
    const formData = new FormData();
    formData.append('assignmentSubmission', file);
    formData.append('assignmentId', data.assignmentId);
    if (data.comments) {
      formData.append('comments', data.comments);
    }

    return await apiRequest('/assignment-submissions/submit', {
      method: 'POST',
      body: formData,
    });
  }

  // Resubmit assignment (student)
  async resubmitAssignment(submissionId: string, file: File, comments?: string): Promise<AssignmentSubmissionResponse> {
    const formData = new FormData();
    formData.append('assignmentSubmission', file);
    if (comments) {
      formData.append('comments', comments);
    }

    return await apiRequest(`/assignment-submissions/${submissionId}/resubmit`, {
      method: 'PUT',
      body: formData,
    });
  }

  // Get student's own submissions
  async getMySubmissions(): Promise<AssignmentSubmissionResponse> {
    return await apiRequest('/assignment-submissions/my-submissions');
  }

  // Get all submissions for an assignment (faculty/HOD)
  async getAssignmentSubmissions(assignmentId: string): Promise<AssignmentSubmissionResponse> {
    return await apiRequest(`/assignment-submissions/assignment/${assignmentId}`);
  }

  // Grade a submission (faculty/HOD)
  async gradeSubmission(submissionId: string, data: GradeSubmissionRequest): Promise<AssignmentSubmissionResponse> {
    return await apiRequest(`/assignment-submissions/${submissionId}/grade`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Delete submission
  async deleteSubmission(submissionId: string): Promise<{ message: string }> {
    return await apiRequest(`/assignment-submissions/${submissionId}`, {
      method: 'DELETE',
    });
  }

  // Get file URL for download/view
  getFileUrl(filePath: string): string {
    return getFileUrl(filePath);
  }

  // Download submission file
  async downloadSubmissionFile(submission: AssignmentSubmission, fileName?: string): Promise<void> {
    const fileUrl = this.getFileUrl(submission.fileUrl);
    const filename = fileName || `submission-${submission.id}`;
    
    try {
      await downloadFile(fileUrl, filename);
    } catch (error) {
      console.error('Download error:', error);
      throw new Error('Failed to download file');
    }
  }

  // View submission file
  async viewSubmissionFile(submission: AssignmentSubmission): Promise<void> {
    const fileUrl = this.getFileUrl(submission.fileUrl);
    
    try {
      await viewFile(fileUrl);
    } catch (error) {
      console.error('View error:', error);
      throw new Error('Failed to open file');
    }
  }
}

export const assignmentSubmissionApi = new AssignmentSubmissionApi();