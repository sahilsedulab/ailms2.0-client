import { useNavigate, useParams } from "react-router-dom";
import { getStudentsQuestionAndAnswer, getQuestionsByTestId, type StudentQuestionAnswer, type QuestionResponse, giveMarksToStudent } from "../../../api/onlineTestApi";
import { useEffect, useState } from "react";
import { Toast } from "../../../components/Toast";

/* ===================== COMPONENT ===================== */

const TestResult = () => {
  const { testname, studentname, testId, studentId } = useParams();
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; } | null>(null);
  const [answers, setAnswers] = useState<StudentQuestionAnswer[]>([]);
  const [questions, setQuestions] = useState<QuestionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignedMarks, setAssignedMarks] = useState<{ [key: string]: number }>({});
  const navigate = useNavigate();

  const fetchStudentAnswers = async () => {
    if (!testId) return;

    try {
      const res = await getStudentsQuestionAndAnswer(testId);

      if (res.success && res.data) {
        setAnswers(res.data.data); // ✅ CORRECT ARRAY
      } else {
        setAnswers([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchQuestions = async () => {
    if (!testId) return;

    try {
      const res = await getQuestionsByTestId(testId);
      if (res.success && res.data) {
        setQuestions(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarksChange = (
    answerId: string,
    marks: number,
    maxMarks: number
  ) => {
    const safeMarks = Math.min(Math.max(marks, 0), maxMarks);

    setAssignedMarks(prev => ({
      ...prev,
      [answerId]: safeMarks
    }));
  };


  const calculateTotalMarks = () => {
    return Object.values(assignedMarks).reduce((total, marks) => total + marks, 0);
  };

  const getTotalPossibleMarks = () => {
    return questions.reduce((total, question) => total + question.marks, 0);
  };

  const getQuestionById = (questionId: string) => {
    return questions.find(q => q.id === questionId);
  };

  const handleSubmitTotalMarks = async () => {
  if (!testId || !studentId) {
    alert("Missing test or student information");
    return;
  }

  const totalMarks = calculateTotalMarks();

  const res = await giveMarksToStudent(testId, {
    studentId,
    totalMarks,
  });

  if (!res.success) {
    alert(res.error || "Failed to assign marks");
    return;
  }

  setToast({ message: "Marks saved successfully", type: "success" });

  navigate(`/dashboard/tests/result/${testId}/${testname}`)
};

  useEffect(() => {
    fetchStudentAnswers();
    fetchQuestions();
  }, []);

  if (loading) {
    return <div className="text-center mt-4">Loading results...</div>;
  }
 const allMarked = answers.every(a => assignedMarks[a.id] !== undefined);

  return (
    <>
    <div className="mx-auto mt-6 max-w-5xl px-4">
      <h3 className="mb-6 text-2xl font-bold text-black dark:text-white">
        <span className="block">
          {studentname}
        </span>
        <span className="block text-lg font-medium text-gray-700 dark:text-gray-300">
          Test Result for {testname}
        </span>
      </h3>
      {answers.map((item, index) => {
        const question = getQuestionById(item.questionId);
        if (!question) return null;

        return (
          <div
            key={item.id}
            className=" mb-6 rounded-xl border-2
            border-gray-300 dark:border-gray-700
            bg-white dark:bg-gray-900
            p-6
            text-black dark:text-gray-100"
          >
            {/* QUESTION */}
            <h5 className="mb-4 text-lg font-bold text-black dark:text-white">
              Q{index + 1}. {question.question}
            </h5>

            {/* MCQ QUESTION */}
            {question.type === "MCQ" && (
              <ul className="space-y-2">
                {question.options?.map((opt: any) => {
                  const isSelected = opt.id === item.answer;
                  const isCorrect = question.correctAnswers?.some(
                    (ca: any) => ca.id === opt.id
                  );

                  return (
                    <li
                      key={opt.id}
                      className={`
                      rounded-lg border-2 px-4 py-2 text-sm font-medium
                      border-gray-400 dark:border-gray-600
                      bg-white dark:bg-gray-800
                      text-black dark:text-gray-100
                      ${isCorrect ? "bg-gray-100 dark:bg-gray-700" : ""}
                      ${isSelected ? "ring-2 ring-black dark:ring-white" : ""}
                    `}
                    >
                      {opt.label}
                      {isSelected && (
                        <span className="ml-2 text-xs font-semibold">
                          (Student)
                        </span>
                      )}
                      {isCorrect && (
                        <span className="ml-2 font-bold">
                          ✔
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* TEXT QUESTION */}
            {question.type === "TEXT" && (
              <div className="mt-3">
                <p className="mb-1 font-semibold text-black dark:text-white">
                  Student Answer:
                </p>
                <div className="
                rounded-lg border-2 border-dashed
                border-gray-400 dark:border-gray-600
                bg-gray-50 dark:bg-gray-800
                p-4 text-sm
                text-black dark:text-gray-100
              ">
                  {item.answer as string}
                </div>
              </div>
            )}

            {/* MARKS SECTION */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <label className="font-bold text-black dark:text-white">
                  Assign Marks:
                </label>

                <input
                  type="number"
                  min={0}
                  max={question.marks}
                  step={1}
                  value={assignedMarks[item.id] ?? ""}
                  onChange={(e) =>
                    handleMarksChange(
                      item.id,
                      Number(e.target.value),
                      question.marks
                    )
                  }
                  className="
                  h-12 w-24 rounded-lg border-2
                  border-gray-400 dark:border-gray-600
                  bg-white dark:bg-gray-900
                  text-center text-lg font-bold
                  text-black dark:text-white
                  focus:outline-none focus:ring-2
                  focus:ring-black dark:focus:ring-white
                "
                />


                <span className="font-semibold text-black dark:text-gray-300">
                  / {question.marks}
                </span>
              </div>

              <div className="text-sm font-medium text-gray-700">
                Total Marks: {question.marks}
              </div>
            </div>
          </div>
        );
      })}

      {/* TOTAL SUMMARY */}
      {answers.length > 0 && (
        <div className="
          mt-8 rounded-xl border-2
          border-gray-300 dark:border-gray-700
          bg-gray-50 dark:bg-gray-900
          p-6
          text-black dark:text-gray-100
        ">
          <div className="mb-4 flex justify-between text-lg font-bold text-black dark:text-white">
            <span>
              Total Marks Assigned: {calculateTotalMarks()}
            </span>
            <span>
              Out of: {getTotalPossibleMarks()}
            </span>
          </div>
            <div
              className="h-full rounded bg-black text-center text-sm font-bold text-white"
              style={{
                width: `${getTotalPossibleMarks() > 0
                    ? (calculateTotalMarks() /
                      getTotalPossibleMarks()) *
                    100
                    : 0
                  }%`,
              }}
            >
            </div>
        </div>
      )}
      {/* SUBMIT BUTTON */}
      <div className="mt-6 flex justify-end">
        <button
          disabled={!allMarked}
          onClick={handleSubmitTotalMarks}
          className="
          rounded-lg px-6 py-3 bg-green-600
          text-sm font-bold !text-white
          hover:bg-green-800
          disabled:opacity-50
        "
        >
          Submit Final Marks
        </button>
      </div>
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

export default TestResult;