import { getAccessToken } from './authApi';

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production'
    ? import.meta.env.VITE_PROD_API_URL
    : import.meta.env.VITE_API_URL;
};
export interface StudentAnswerPayload {
  questionId: string;
  answer: any;
}

export interface SaveStudentAnswersPayload {
  testId: string;
  answers: StudentAnswerPayload[];
}

export type AiQuestionType = "MCQ" | "TEXT";

export interface GenerateAiQuestionsPayload {
  testId: string;
  topic: string;
  numberOfQuestions: number;
  questionType?: AiQuestionType;
  pdfFile: File;
}

export interface GeneratedQuestion {
  question: string;
  type: AiQuestionType;
  marks: number;
  options?: { id: number; label: string }[];
  correctAnswers?: { id: number; label: string }[];
  explanation?: string;
}

export interface StudentAttempt {
  attemptId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: AttemptStatus;
  totalMarks: number;
  submittedAt?: string;
  startedAt: string;
}

export interface StudentQuestionAnswer {
  id: string;
  testId: string;
  questionId: string;
  studentId: string;
  answer: any;
  marksObtained?: number;
  createdAt: string;
}

export interface GiveMarksPayload {
  studentId: string;
  totalMarks: number;
}
export interface StudentTestWithMarks {
  id: string;
  studentId: string;
  testId: string;
  status: AttemptStatus;
  division: string;
  semester: string;
  year: number;
  totalMarks: number;
  submittedAt?: string;
  startedAt: string;
  test: {
    id: string;
    testname: string;
    division: string;
    semester: string;
    year: number;
    subjectId: string;
    createdBy: string;
    test_duration: number;
    time: string;
    date: string;
    status: TestStatus;
    createdAt: string;
  };
}

export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATED' | 'VIOLATEDRULES';

export interface TestAttempt {
  id: string;
  studentId: string;
  testId: string;
  status: AttemptStatus;
  totalMarks: number;
  submittedAt?: string;
  startedAt: string;
}


const API_BASE_URL = getApiUrl();

/* ===================== TYPES ===================== */

export const TestStatus = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type TestStatus = typeof TestStatus[keyof typeof TestStatus];
export interface QuestionResponse {
  id: string;
  question: string;
  type: "TEXT" | "MCQ" | "CHECKBOX";
  options: { id: number; label: string }[];
  correctAnswers: { id: number; label: string }[];
  marks: number;
  createdAt: string;
}
export interface Test {
  id: string;
  testname: string;
  year?: number;
  semester: string;
  division: string;
  subjectId: string;
  test_duration: number;
  date: string;
  time: string;
  status: TestStatus;
  createdAt: string;
}

export interface CreateTestPayload {
  testname: string;
  year?: number;
  semester: string;
  division: string;
  subjectId: string;
  test_duration: number;
  date: string;
  time: string;
}
export interface CreateQuestionsPayload {
  testId: string;
  questions: {
    type: "TEXT" | "MCQ" | "CHECKBOX";
    question: string;
    options?: { id: number; label: string }[];
    correctAnswers?: { id: number; label: string }[];
    marks: number;
  }[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/* ===================== CREATE TEST ===================== */

export const createTest = async (payload: CreateTestPayload): Promise<ApiResponse<Test>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const response = await fetch(`${API_BASE_URL}/api/test/create-test`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      return { success: false, error: result.message || 'Failed to create test' };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };

  } catch (error) {
    console.error('Create test error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== GET TESTS FOR FACULTY ===================== */

export const getTestsForFaculty = async (status?: TestStatus): Promise<ApiResponse<Test[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const url = status ? `${API_BASE_URL}/api/test/faculty?status=${status}` : `${API_BASE_URL}/api/test/faculty`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return { success: false, error: result.message || 'Failed to fetch tests' };
    }

    return {
      success: true,
      data: result.data || [],
    };

  } catch (error) {
    console.error('Get tests for faculty error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== GO TEST LIVE ===================== */

export const goTestLive = async (
  testId: string
): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/go-live/${testId}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return { success: false, error: result.message || 'Failed to go live' };
    }

    return {
      success: true,
      message: result.message,
      data: true,
    };

  } catch (error) {
    console.error('Go test live error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

export const createQuestions = async (
  payload: CreateQuestionsPayload
): Promise<ApiResponse<any>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/create-question`,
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
        error: result.message || 'Failed to create questions',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };

  } catch (error) {
    console.error('Create questions error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

export const getQuestionsByTestId = async (
  testId: string
): Promise<ApiResponse<QuestionResponse[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: "Not authenticated. Please login." };
    }

    const response = await fetch(`${API_BASE_URL}/api/test/get-questions/${testId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to fetch questions",
      };
    }

    return {
      success: true,
      data: result.data || [],
    };
  } catch (error) {
    console.error("Get questions error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
};

/* ===================== DELETE QUESTION ===================== */

export const deleteQuestionById = async (questionId: string): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: "Not authenticated. Please login." };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/delete-question/${questionId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to delete question",
      };
    }

    return {
      success: true,
      data: true,
      message: result.message,
    };
  } catch (error) {
    console.error("Delete question error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
};

/* ===================== COMPLETE TEST ===================== */

export const completeTest = async (testId: string): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/end-test/${testId}`,
      {
        method: 'PUT',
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
        error: result.message || 'Failed to complete test',
      };
    }

    return {
      success: true,
      data: true,
      message: result.message,
    };

  } catch (error) {
    console.error('Complete test error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

export const saveStudentAnswers = async (payload: SaveStudentAnswersPayload): Promise<ApiResponse<{ attemptId: string }>> => {
  try {
    const token = getAccessToken();
    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/save-student-answers`,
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
        error: result.message || 'Failed to save answers',
      };
    }

    return {
      success: true,
      data: {
        attemptId: result.attemptId,
      },
      message: result.message,
    };

  } catch (error) {
    console.error('Save student answers error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== GET TEST ATTEMPT BY STUDENT ===================== */

export const getTestAttemptByStudent = async (testId: string): Promise<ApiResponse<TestAttempt>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/get-test-attempt/${testId}`,
      {
        method: 'GET',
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
        error: result.message || 'Failed to fetch test attempt',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };

  } catch (error) {
    console.error('Get test attempt error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};


/* ===================== GET STUDENTS BY TEST ===================== */

export const getStudentsByTest = async (testId: string): Promise<ApiResponse<StudentAttempt[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/get-student-by-attempt/${testId}`,
      {
        method: 'GET',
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
        error: result.message || 'Failed to fetch students',
      };
    }

    return {
      success: true,
      data: result.data || [],
      message: result.message,
    };

  } catch (error) {
    console.error('Get students by test error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== GET STUDENT QUESTION & ANSWERS ===================== */

export const getStudentsQuestionAndAnswer = async (testId: string): Promise<ApiResponse<{ count: number; data: StudentQuestionAnswer[] }>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: 'Not authenticated. Please login.' };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/get-student-question-answer/${testId}`,
      {
        method: 'GET',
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
        error: result.message || 'Failed to fetch student answers',
      };
    }

    return {
      success: true,
      data: {
        count: result.count,
        data: result.data || [],
      },
      message: result.message,
    };

  } catch (error) {
    console.error('Get student question & answer error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== GIVE MARKS TO STUDENT ===================== */

export const giveMarksToStudent = async (testId: string, payload: GiveMarksPayload): Promise<ApiResponse<TestAttempt>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/give-marks/${testId}`,
      {
        method: 'PUT',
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
        error: result.message || 'Failed to assign marks',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };

  } catch (error) {
    console.error('Give marks error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== DELETE TEST ===================== */

export const deleteTest = async (
  testId: string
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
      `${API_BASE_URL}/api/test/delete-test/${testId}`,
      {
        method: 'DELETE',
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
        error: result.message || 'Failed to delete test',
      };
    }

    return {
      success: true,
      data: true,
      message: result.message,
    };

  } catch (error) {
    console.error('Delete test error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

/* ===================== GET TESTS & MARKS FOR STUDENT ===================== */

export const getTestsAndMarksForStudent = async (): Promise<ApiResponse<StudentTestWithMarks[]>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/get-given-test-marks`,
      {
        method: 'GET',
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
        error: result.message || 'Failed to fetch tests and marks',
      };
    }

    return {
      success: true,
      data: result.data || [],
      message: result.message,
    };

  } catch (error) {
    console.error('Get tests and marks error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

export const generateQuestionsWithAi = async (payload: GenerateAiQuestionsPayload): Promise<ApiResponse<{ count: number; data: GeneratedQuestion[] }>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return { success: false, error: "Not authenticated. Please login." };
    }

    const formData = new FormData();
    formData.append("testId", payload.testId);
    formData.append("topic", payload.topic);
    formData.append("numberOfQuestions", payload.numberOfQuestions.toString());

    if (payload.questionType) {
      formData.append("questionType", payload.questionType);
    }

    formData.append("pdf", payload.pdfFile);

    const response = await fetch(
      `${API_BASE_URL}/api/test/test-questions-with-ai`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to generate questions",
      };
    }

    return {
      success: true,
      data: {
        count: result.count,
        data: result.data,
      },
      message: result.message,
    };
  } catch (error) {
    console.error("Generate AI questions error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
};



/* ===================== MARK TEST ATTEMPT AS VIOLATED ===================== */

export const markTestAttemptAsViolated = async (testId: string): Promise<ApiResponse<{ violated: boolean }>> => {
  try {
    const token = getAccessToken();

    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/test/mark-violoted-rules`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ testId }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to mark test as violated',
      };
    }

    return {
      success: true,
      data: {
        violated: result.violated || true,
      },
      message: result.message,
    };

  } catch (error) {
    console.error('Mark test attempt as violated error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};
