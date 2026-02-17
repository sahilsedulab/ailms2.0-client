import { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import {
  createQuestions,
  deleteQuestionById,
  getQuestionsByTestId,
  generateQuestionsWithAi,
} from "../api/onlineTestApi";
import { Toast } from "./Toast";

type QuestionType = "TEXT" | "MCQ" | "CHECKBOX";

type QuestionOption = {
  id: number;
  label: string;
};

type CorrectAnswer = {
  id: number;
  label: string;
};

type QuestionPayload = {
  id?: string;
  type: QuestionType;
  question: string;
  options: QuestionOption[];
  correctAnswers: CorrectAnswer[];
  marks: number;
};

const DEFAULT_OPTIONS: QuestionOption[] = [
  { id: 1, label: "" },
  { id: 2, label: "" },
  { id: 3, label: "" },
  { id: 4, label: "" },
];

const AddQuestions = () => {
  const { testId, testname } = useParams();

  /* ================= STATES ================= */

  // Builder states
  const [questionType, setQuestionType] = useState<QuestionType>("TEXT");
  const [question, setQuestion] = useState("");
  const [marks, setMarks] = useState<number>(1);
  const [options, setOptions] = useState<QuestionOption[]>(DEFAULT_OPTIONS);
  const [correctAnswers, setCorrectAnswers] = useState<CorrectAnswer[]>([]);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Data states
  const [existingQuestions, setExistingQuestions] = useState<QuestionPayload[]>(
    [],
  );
  const [newQuestions, setNewQuestions] = useState<QuestionPayload[]>([]);

  const [loading, setLoading] = useState(false);

  // Edit states for newQuestions
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuestionPayload | null>(null);

  // Delete modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<{
    id: string;
    question: string;
  } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Tab states


  // AI Generation states
  const [aiTopic, setAiTopic] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState(5);
  const [aiQuestionType, setAiQuestionType] = useState<"MCQ" | "TEXT">("MCQ");
  const [aiPdfFile, setAiPdfFile] = useState<File | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ================= HELPERS ================= */

  const handleOptionChange = (id: number, value: string) => {
    setOptions((prev) =>
      prev.map((opt) => (opt.id === id ? { ...opt, label: value } : opt)),
    );
  };

  const toggleCorrectAnswer = (opt: QuestionOption) => {
    if (questionType === "MCQ") {
      setCorrectAnswers([{ id: opt.id, label: opt.label }]);
    } else {
      setCorrectAnswers((prev) =>
        prev.some((a) => a.id === opt.id)
          ? prev.filter((a) => a.id !== opt.id)
          : [...prev, { id: opt.id, label: opt.label }],
      );
    }
  };

  /* ================= EDIT NEW QUESTIONS ================= */

  const handleEditQuestion = (index: number) => {
    const questionToEdit = newQuestions[index];
    setEditingQuestionIndex(index);
    setEditingQuestion({ ...questionToEdit });
  };

  const handleSaveEditedQuestion = () => {
    if (editingQuestionIndex === null || !editingQuestion) return;

    if (!editingQuestion.question.trim()) {
      setToast({
        message: "Question is required",
        type: "error",
      });
      return;
    }

    if (editingQuestion.type !== "TEXT" && editingQuestion.correctAnswers.length === 0) {
      setToast({
        message: "Select at least one correct answer",
        type: "error",
      });
      return;
    }

    setNewQuestions((prev) =>
      prev.map((q, i) => (i === editingQuestionIndex ? editingQuestion : q))
    );

    setEditingQuestionIndex(null);
    setEditingQuestion(null);
    setToast({
      message: "Question updated successfully",
      type: "success",
    });
  };

  const handleCancelEdit = () => {
    setEditingQuestionIndex(null);
    setEditingQuestion(null);
  };

  const handleEditQuestionChange = (field: string, value: any) => {
    if (!editingQuestion) return;

    setEditingQuestion((prev) => ({
      ...prev!,
      [field]: value,
    }));
  };

  const handleEditOptionChange = (optionId: number, value: string) => {
    if (!editingQuestion) return;

    setEditingQuestion((prev) => ({
      ...prev!,
      options: prev!.options.map((opt) =>
        opt.id === optionId ? { ...opt, label: value } : opt
      ),
    }));
  };

  const toggleEditCorrectAnswer = (opt: QuestionOption) => {
    if (!editingQuestion) return;

    if (editingQuestion.type === "MCQ") {
      setEditingQuestion((prev) => ({
        ...prev!,
        correctAnswers: [{ id: opt.id, label: opt.label }],
      }));
    } else {
      setEditingQuestion((prev) => ({
        ...prev!,
        correctAnswers: prev!.correctAnswers.some((a) => a.id === opt.id)
          ? prev!.correctAnswers.filter((a) => a.id !== opt.id)
          : [...prev!.correctAnswers, { id: opt.id, label: opt.label }],
      }));
    }
  };

  /* ================= FETCH EXISTING ================= */

  const fetchQuestions = async () => {
    if (!testId) return;

    setLoading(true);

    const response = await getQuestionsByTestId(testId);

    if (!response.success) {
      setToast({
        message: response.error || "Failed to load questions",
        type: "error",
      });
      setLoading(false);
      return;
    }

    setExistingQuestions(
      (response.data || []).map((q) => ({
        id: q.id,
        type: q.type,
        question: q.question,
        options: q.options || [],
        correctAnswers: q.correctAnswers || [],
        marks: q.marks,
      })),
    );

    setLoading(false);
  };

  useEffect(() => {
    fetchQuestions();
  }, [testId]);

  /* ================= ADD NEW QUESTION ================= */

  const handleAddQuestion = () => {
    if (!question.trim()) {
      setToast({
        message: "Question is required",
        type: "error",
      });
      return;
    }

    if (questionType !== "TEXT" && correctAnswers.length === 0) {
      setToast({
        message: "Select at least one correct answer",
        type: "error",
      });
      return;
    }

    const payload: QuestionPayload = {
      type: questionType,
      question,
      options: questionType === "TEXT" ? [] : options,
      correctAnswers,
      marks,
    };

    setNewQuestions((prev) => [...prev, payload]);

    // Reset builder
    setQuestion("");
    setMarks(1);
    setCorrectAnswers([]);
    setQuestionType("TEXT");
    setOptions(DEFAULT_OPTIONS);
  };

  /* ================= SAVE ONLY NEW ================= */

  const handleSaveAll = async () => {
    if (!testId) {
      setToast({ message: "Test ID missing", type: "error" });
      return;
    }

    if (newQuestions.length === 0) {
      setToast({
        message: "No new questions to save",
        type: "error",
      });
      return;
    }

    const response = await createQuestions({
      testId,
      questions: newQuestions,
    });

    if (!response.success) {
      setToast({
        message: response.error || "Failed to save questions",
        type: "error",
      });
      return;
    }

    setToast({ message: "Questions Saved Successfully", type: "success" });

    // Move new → existing
    setExistingQuestions((prev) => [...prev, ...newQuestions]);
    setNewQuestions([]);
  };

  const handleDeleteExistingQuestion = async (questionId?: string) => {
    if (!questionId) return;

    setDeleteLoading(true);
    const response = await deleteQuestionById(questionId);

    if (!response.success) {
      setToast({
        message: response.error || "Failed to delete question",
        type: "error",
      });
      setDeleteLoading(false);
      setShowDeleteModal(false);
      setQuestionToDelete(null);
      return;
    }

    // ✅ Remove from UI immediately
    setExistingQuestions((prev) => prev.filter((q) => q.id !== questionId));

    setToast({ message: "Question deleted successfully", type: "success" });
    setDeleteLoading(false);
    setShowDeleteModal(false);
    setQuestionToDelete(null);
  };

  const handleDeleteClick = (questionId?: string, questionText?: string) => {
    if (!questionId || !questionText) return;
    setQuestionToDelete({ id: questionId, question: questionText });
    setShowDeleteModal(true);
  };

  /* ================= AI GENERATION ================= */

  const handleGenerateQuestionsWithAI = async () => {
    if (!aiTopic.trim()) {
      setToast({ message: "Topic is required", type: "error" });
      return;
    }

    if (aiQuestionCount < 1 || aiQuestionCount > 10) {
      setToast({
        message: "Number of questions must be between 1 and 50",
        type: "error",
      });
      return;
    }

    if (!aiPdfFile) {
      setToast({ message: "PDF file is required", type: "error" });
      return;
    }

    if (!testId) {
      setToast({ message: "Test ID missing", type: "error" });
      return;
    }

    setAiLoading(true);

    const response = await generateQuestionsWithAi({
      testId,
      topic: aiTopic,
      numberOfQuestions: aiQuestionCount,
      questionType: aiQuestionType,
      pdfFile: aiPdfFile,
    });

    if (!response.success) {
      setToast({
        message: response.error || "Failed to generate questions",
        type: "error",
      });
      setAiLoading(false);
      return;
    }

    if (response.data?.data && response.data.data.length > 0) {
      // Convert generated questions to our format and add to newQuestions
      const generatedQuestions = response.data.data.map((q) => ({
        type: q.type as QuestionType,
        question: q.question,
        options: q.options || [],
        correctAnswers: q.correctAnswers || [],
        marks: q.marks || 1,
      }));

      setNewQuestions((prev) => [...prev, ...generatedQuestions]);
      setToast({
        message: `Successfully generated ${response.data.count} questions`,
        type: "success",
      });

      // Reset AI form
      setAiTopic("");
      setAiQuestionCount(5);
      setAiQuestionType("MCQ");
      setAiPdfFile(null);

      // Clear the file input element so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } else {
      setToast({ message: "No questions were generated", type: "error" });
    }

    setAiLoading(false);
  };

  /* ================= UI ================= */

  return (
    <>
      {/* Delete Confirmation Modal */}
      {showDeleteModal && questionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-8 bg-white border border-gray-300 shadow-2xl dark:bg-gradient-to-br dark:from-gray-900 dark:to-black dark:border-gray-800 rounded-2xl animate-scaleIn">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Delete Question
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  This action cannot be undone
                </p>
              </div>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setQuestionToDelete(null);
                }}
                disabled={deleteLoading}
                className="text-gray-500 transition-colors dark:text-gray-400 hover:text-gray-700 dark:hover:text-white disabled:opacity-50"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="mb-6">
              <p className="mb-2 text-gray-700 dark:text-gray-300">
                Are you sure you want to delete this question:
              </p>
              <p className="px-4 py-2 mb-4 text-lg font-semibold text-gray-900 bg-gray-100 border border-gray-300 dark:text-white dark:bg-black/40 dark:border-gray-700 rounded-xl">
                "{questionToDelete.question}"
              </p>
              <p className="text-sm text-red-600 dark:text-red-400">
                This question will be permanently removed from the test.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setQuestionToDelete(null);
                }}
                disabled={deleteLoading}
                className="px-6 py-3 text-gray-700 transition-all bg-gray-100 dark:bg-white/5 dark:text-white hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  handleDeleteExistingQuestion(questionToDelete.id)
                }
                disabled={deleteLoading}
                className="flex items-center gap-2 px-6 py-3 !text-white transition-all bg-gradient-to-r from-red-600 to-red-700 rounded-xl hover:shadow-lg disabled:opacity-50"
              >
                {deleteLoading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Deleting...
                  </>
                ) : (
                  <>
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                    Delete Question
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto">
        {/* Header */}
        <div className="flex gap-4">
          <Link
            to="/dashboard/test-management"
            className="group flex items-center gap-2 px-6 py-2.5 text-gray-400 hover:text-white font-semibold rounded-xl transition-all duration-300 animate-slideInRight"
          >
            <svg
              className="w-5 h-5 transition-transform group-hover:-translate-x-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back
          </Link>
        </div>

        <div className="mb-8">
          <h2 className="mb-1 text-4xl font-bold gradient-text">
            Add Questions For {testname}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Create questions for this test
          </p>
        </div>

        {/* Loader */}
        {loading && (
          <div className="mb-6 text-center text-gray-600 dark:text-gray-400">
            Loading existing questions...
          </div>
        )}
        {/* AI Question Builder */}
        <div className="p-6 space-y-6 bg-white border border-gray-300 shadow-xl dark:bg-gradient-to-br dark:from-gray-900 dark:to-black dark:border-gray-800 rounded-2xl">
          <div>
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
              Generate Questions Using AI
            </h3>
            <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
              Upload a PDF and let AI generate questions based on the content
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Topic Input */}
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Topic / Subject
              </label>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g., Biology, Physics, History"
                className="w-full px-4 py-3 text-gray-900 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Question Count */}
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Number of Questions
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={aiQuestionCount}
                onChange={(e) => setAiQuestionCount(Number(e.target.value))}
                className="w-full px-4 py-3 text-gray-900 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Question Type */}
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Question Type
              </label>
              <select
                value={aiQuestionType}
                onChange={(e) =>
                  setAiQuestionType(e.target.value as "MCQ" | "TEXT")
                }
                className="w-full px-4 py-3 text-gray-900 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="MCQ">MCQ (Multiple Choice)</option>
                <option value="TEXT">Text (Descriptive)</option>
              </select>
            </div>

            {/* PDF File Upload */}
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Upload PDF
              </label>
              <div className="relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setAiPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="pdf-upload"
                />
                <label
                  htmlFor="pdf-upload"
                  className="flex items-center justify-center w-full px-4 py-3 text-gray-700 transition-colors border-2 border-gray-300 border-dashed cursor-pointer rounded-xl dark:border-gray-600 dark:text-gray-300 hover:border-purple-500 dark:hover:border-purple-500"
                >
                  {aiPdfFile ? (
                    <div className="flex items-center gap-2">
                      <svg
                        className="w-5 h-5 text-green-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span className="font-medium">{aiPdfFile.name}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      <span>Click to upload PDF</span>
                    </div>
                  )}
                </label>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <div className="flex justify-end">
            <button
              onClick={handleGenerateQuestionsWithAI}
              disabled={aiLoading}
              className="flex items-center gap-2 px-6 py-3 !text-white transition-all bg-gradient-to-r from-purple-600 to-cyan-600 rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {aiLoading ? (
                <>
                  <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5a4 4 0 100-8 4 4 0 000 8z"
                    />
                  </svg>
                  Generate Questions
                </>
              )}
            </button>
          </div>
        </div>

        {/* Manual Question Builder */}
        <div className="p-6 mt-4 space-y-6 bg-white border border-gray-300 shadow-xl dark:bg-gradient-to-br dark:from-gray-900 dark:to-black dark:border-gray-800 rounded-2xl">
          <div>
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
              Add Questions Manaully
            </h3>
            <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
              You can create questions by manually entering them below
            </p>
          </div>
          <div>
            <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              Question Type
            </label>
            <select
              value={questionType}
              onChange={(e) => {
                setQuestionType(e.target.value as QuestionType);
                setCorrectAnswers([]);
              }}
              className="w-full px-4 py-3 text-gray-900 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="TEXT">Text (Descriptive)</option>
              <option value="MCQ">MCQ (Single Correct)</option>
            </select>
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              Question
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={3}
              placeholder="Enter your question here..."
              className="w-full px-4 py-3 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          <div className="w-40">
            <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              Marks
            </label>
            <input
              type="number"
              min={1}
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="w-full px-4 py-3 text-gray-900 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {questionType !== "TEXT" && (
            <div>
              <label className="block mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                Options
              </label>

              <div className="space-y-3">
                {options.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center gap-3 p-3 border border-gray-300 bg-gray-50 dark:bg-black/30 rounded-xl dark:border-gray-700"
                  >
                    <input
                      type={questionType === "MCQ" ? "radio" : "checkbox"}
                      checked={correctAnswers.some((a) => a.id === opt.id)}
                      onChange={() => toggleCorrectAnswer(opt)}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) =>
                        handleOptionChange(opt.id, e.target.value)
                      }
                      placeholder={`Option ${opt.id}`}
                      className="flex-1 px-3 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg dark:bg-black/40 dark:border-gray-700 dark:text-white dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleAddQuestion}
              className="flex items-center gap-2 px-6 py-3 !text-white transition-all bg-gradient-to-r from-purple-600 to-cyan-600 rounded-xl hover:shadow-lg"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add Question
            </button>
          </div>
        </div>

        {/* Preview Of Questions*/}
        {(existingQuestions.length > 0 || newQuestions.length > 0) && (
          <div className="p-6 mt-10 border border-gray-300 bg-gray-50 dark:bg-black/30 dark:border-gray-800 rounded-2xl">
            <h3 className="mb-4 text-2xl font-semibold text-gray-900 dark:text-white">
              Questions Preview
            </h3>

            <ul className="space-y-3 text-gray-700 dark:text-gray-300">
              {existingQuestions.map((q, i) => (
                <li
                  key={`existing-${i}`}
                  className="p-4 bg-white border border-gray-300 dark:bg-black/40 rounded-xl dark:border-gray-700"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        Q{i + 1}.
                      </span>{" "}
                      <span className="text-gray-700 dark:text-gray-300">
                        {q.question}
                      </span>
                      <span className="px-2 py-1 ml-2 text-xs text-gray-700 bg-gray-200 rounded dark:bg-gray-700 dark:text-gray-300">
                        {q.type} | {q.marks} marks
                      </span>
                    </div>

                    {/* Delete Button */}
                    <button
                      onClick={() => handleDeleteClick(q.id, q.question)}
                      className="flex items-center gap-1 px-3 py-1 text-sm !text-white transition-colors bg-red-600 rounded-lg hover:bg-red-700 ml-3 flex-shrink-0"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      Delete
                    </button>
                  </div>

                  {/* Show options if MCQ */}
                  {q.type === "MCQ" && q.options && q.options.length > 0 && (
                    <div className="mt-3 ml-4 space-y-2">
                      {q.options.map((option) => {
                        const isCorrect = q.correctAnswers?.some(
                          (ca) => ca.id === option.id,
                        );
                        return (
                          <div
                            key={option.id}
                            className={`p-2 rounded text-sm ${isCorrect
                              ? "bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-300 border border-green-300 dark:border-green-700"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                              }`}
                          >
                            <div className="flex items-center gap-2">
                              {isCorrect && (
                                <svg
                                  className="w-4 h-4 text-green-600"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              )}
                              <span>{option.label}</span>
                              {isCorrect && (
                                <span className="ml-auto text-xs font-semibold">
                                  ✓ Correct
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </li>
              ))}

              {newQuestions.map((q, i) => (
                <li
                  key={`new-${i}`}
                  className="p-4 bg-white border border-purple-300 dark:bg-black/40 rounded-xl dark:border-purple-600"
                >
                  {editingQuestionIndex === i ? (
                    // Edit Mode
                    <div className="space-y-4">
                      {/* Question Input */}
                      <div>
                        <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                          Question
                        </label>
                        <textarea
                          value={editingQuestion?.question || ""}
                          onChange={(e) => handleEditQuestionChange("question", e.target.value)}
                          rows={3}
                          className="w-full px-4 py-3 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      {/* Marks Input */}
                      <div className="w-40">
                        <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                          Marks
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={editingQuestion?.marks || 1}
                          onChange={(e) => handleEditQuestionChange("marks", Number(e.target.value))}
                          className="w-full px-4 py-3 text-gray-900 bg-white border border-gray-300 rounded-xl dark:bg-black/40 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      {/* Options for MCQ */}
                      {editingQuestion?.type === "MCQ" && (
                        <div>
                          <label className="block mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                            Options
                          </label>
                          <div className="space-y-3">
                            {editingQuestion.options.map((opt) => (
                              <div
                                key={opt.id}
                                className="flex items-center gap-3 p-3 border border-gray-300 bg-gray-50 dark:bg-black/30 rounded-xl dark:border-gray-700"
                              >
                                <input
                                  type="radio"
                                  checked={editingQuestion.correctAnswers.some((a) => a.id === opt.id)}
                                  onChange={() => toggleEditCorrectAnswer(opt)}
                                  className="text-purple-600 focus:ring-purple-500"
                                />
                                <input
                                  type="text"
                                  value={opt.label}
                                  onChange={(e) => handleEditOptionChange(opt.id, e.target.value)}
                                  placeholder={`Option ${opt.id}`}
                                  className="flex-1 px-3 py-2 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-lg dark:bg-black/40 dark:border-gray-700 dark:text-white dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Save/Cancel Buttons */}
                      <div className="flex gap-3 justify-end">
                        <button
                          onClick={handleCancelEdit}
                          className="px-4 py-2 text-gray-700 transition-colors bg-gray-100 dark:bg-white/5 dark:text-white hover:bg-gray-200 dark:hover:bg-white/10 rounded-lg"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSaveEditedQuestion}
                          className="px-4 py-2 !text-white transition-colors bg-green-600 hover:bg-green-700 rounded-lg"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    // View Mode
                    <>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            Q{existingQuestions.length + i + 1}.
                          </span>{" "}
                          <span className="text-gray-700 dark:text-gray-300">
                            {q.question}
                          </span>
                          <span className="px-2 py-1 ml-2 text-xs text-purple-700 bg-purple-200 rounded dark:bg-purple-900/30 dark:text-purple-300">
                            {q.type} | {q.marks} marks
                          </span>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 ml-3 flex-shrink-0">
                          <button
                            onClick={() => handleEditQuestion(i)}
                            className="flex items-center gap-1 px-3 py-1 text-sm text-blue-700 transition-colors bg-blue-100 rounded-lg hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={() =>
                              setNewQuestions((prev) =>
                                prev.filter((_, idx) => idx !== i),
                              )
                            }
                            className="flex items-center gap-1 px-3 py-1 text-sm !text-white transition-colors bg-red-600 rounded-lg hover:bg-red-700"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            Remove
                          </button>
                        </div>
                      </div>

                      {/* Show options if MCQ */}
                      {q.type === "MCQ" && q.options && q.options.length > 0 && (
                        <div className="mt-3 ml-4 space-y-2">
                          {q.options.map((option) => {
                            const isCorrect = q.correctAnswers?.some(
                              (ca) => ca.id === option.id,
                            );
                            return (
                              <div
                                key={option.id}
                                className={`p-2 rounded text-sm ${isCorrect
                                  ? "bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-300 border border-green-300 dark:border-green-700"
                                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                                  }`}
                              >
                                <div className="flex items-center gap-2">
                                  {isCorrect && (
                                    <svg
                                      className="w-4 h-4 text-green-600"
                                      fill="currentColor"
                                      viewBox="0 0 20 20"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  )}
                                  <span>{option.label}</span>
                                  {isCorrect && (
                                    <span className="ml-auto text-xs font-semibold">
                                      ✓ Correct
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>

            {newQuestions.length > 0 && (
              <div className="flex justify-end mt-6">
                <button
                  onClick={handleSaveAll}
                  className="flex items-center gap-2 px-6 py-3 !text-white transition-colors bg-green-600 hover:bg-green-700 rounded-xl"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                    />
                  </svg>
                  Save New Questions
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
};

export default AddQuestions;
