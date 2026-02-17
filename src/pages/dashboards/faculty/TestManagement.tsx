import { useEffect, useState } from "react";
import { getMyFacultySubjects, type Subject } from "../../../api/organizationApi";
import {
  createTest,
  deleteTest,
  getTestsForFaculty,
  goTestLive,
  type Test,
} from "../../../api/onlineTestApi";
import { Toast } from "../../../components/Toast";
import { useNavigate } from "react-router-dom";

const TestManagement = () => {
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [showCreateTestModal, setShowCreateTestModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [testToDelete, setTestToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; } | null>(null);
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(false);
  const [completedTestsPage, setCompletedTestsPage] = useState(1);
  const [liveError, setLiveError] = useState<string | null>(null);

  const navigate = useNavigate();

  const [testFormData, setTestFormData] = useState({
    testname: "",
    year: "",
    semester: "",
    division: "",
    subjectId: "",
    date: "",
    time: "",
    test_duration: "",
  });

  const fetchAllSubjects = async () => {
    try {
      const data = await getMyFacultySubjects();
      setAllSubjects(data.filter((s) => s.isActive));
    } catch (error) {
      console.error("Error fetching faculty subjects:", error);
    }
  };

  const handleCreateTest = async () => {
    try {
      // 🔍 Frontend validation
      if (
        !testFormData.testname ||
        !testFormData.subjectId ||
        !testFormData.semester ||
        !testFormData.division ||
        !testFormData.date ||
        !testFormData.time ||
        !testFormData.test_duration
      ) {
        setToast({ message: "Please fill all required fields", type: "error" });
        return;
      }

      // 🧾 Prepare payload (convert string → number)
      const payload = {
        testname: testFormData.testname,
        subjectId: testFormData.subjectId,
        semester: testFormData.semester,
        division: testFormData.division,
        date: testFormData.date,
        time: testFormData.time,
        test_duration: Number(testFormData.test_duration),
        year: testFormData.year ? Number(testFormData.year) : undefined,
      };

      // 🚀 API call
      const response = await createTest(payload);

      if (!response.success) {
        setToast({
          message: response.error || "Failed to create test",
          type: "error",
        });
        return;
      }

      setToast({ message: "Test created successfully", type: "success" });

      // Close modal
      setShowCreateTestModal(false);

      // Reset form
      setTestFormData({
        testname: "",
        year: "",
        semester: "",
        division: "",
        subjectId: "",
        date: "",
        time: "",
        test_duration: "",
      });
      fetchTests();
    } catch (error) {
      console.error("Create Test Error:", error);
      setToast({
        message: "Something went wrong. Please try again.",
        type: "error",
      });
    }
  };

  const fetchTests = async () => {
    setLoading(true);

    const response = await getTestsForFaculty();

    if (!response.success) {
      setToast({
        message: response.error || "Failed to fetch tests",
        type: "error",
      });
      setLoading(false);
      return;
    }

    setTests(response.data || []);
    setLoading(false);
  };

  const handleDeleteTest = async (testId: string) => {
    setDeleteLoading(true);
    const res = await deleteTest(testId);

    if (res.success) {
      setToast({ message: "Test deleted successfully", type: "success" });
      // refresh list
      fetchTests();
    } else {
      setToast({ message: "Failed to delete test", type: "error" });
    }

    setDeleteLoading(false);
    setShowDeleteModal(false);
    setTestToDelete(null);
  };

  const handleDeleteClick = (testId: string, testName: string) => {
    setTestToDelete({ id: testId, name: testName });
    setShowDeleteModal(true);
  };


  const activeAndDraftTests = tests.filter(
    (test) => test.status === "DRAFT" || test.status === "ACTIVE"
  );

  const completedTests = tests.filter(
    (test) => test.status === "COMPLETED"
  );

  // Pagination logic for completed tests
  const ITEMS_PER_PAGE = 5;
  const totalCompletedTests = completedTests.length;
  const totalPages = Math.ceil(totalCompletedTests / ITEMS_PER_PAGE);
  const startIndex = (completedTestsPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedCompletedTests = completedTests.slice(startIndex, endIndex);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DRAFT":
        return "bg-gray-700 text-gray-300";
      case "ACTIVE":
        return "bg-green-600 !text-white";
      case "COMPLETED":
        return "bg-blue-600 !text-white";
      case "CANCELLED":
        return "bg-red-600 !text-white";
      default:
        return "bg-gray-500 !text-white";
    }
  };

  const handleConfirmMakeLive = async () => {
    if (!selectedTestId) return;

    const selectedTest = tests.find(t => t.id === selectedTestId);

    // Clear previous error
    setLiveError(null);

    // ✅ Frontend validation
    if (!selectedTest) {
      setLiveError("Please select a test.");
      return;
    }

    setLiveLoading(true);

    const response = await goTestLive(selectedTestId);

    setLiveLoading(false);

    if (!response.success) {
      setLiveError(response.error || "Failed to make test live");
      return;
    }

    setShowLiveModal(false);

    navigate(`/dashboard/tests/live/${selectedTestId}`, {
      state: {
        testName: selectedTest.testname,
      },
    });
  };


  useEffect(() => {
    fetchAllSubjects();
    fetchTests();
  }, []);

  return (
    <>
      {/* Delete Confirmation Modal */}
      {showDeleteModal && testToDelete && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black border border-gray-300 dark:border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Delete Test</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  This action cannot be undone
                </p>
              </div>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setTestToDelete(null);
                }}
                disabled={deleteLoading}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors disabled:opacity-50"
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
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Are you sure you want to delete the test:
              </p>
              <p className="text-gray-900 dark:text-white font-semibold text-lg mb-4 px-4 py-2 bg-gray-100 dark:bg-black/40 border border-gray-300 dark:border-gray-700 rounded-xl">
                "{testToDelete.name}"
              </p>
              <p className="text-red-600 dark:text-red-400 text-sm">
                All associated questions and data will be permanently removed.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setTestToDelete(null);
                }}
                disabled={deleteLoading}
                className="px-6 py-3 bg-gray-200 dark:bg-white/5 text-gray-900 dark:text-white rounded-xl hover:bg-gray-300 dark:hover:bg-white/10 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteTest(testToDelete.id)}
                disabled={deleteLoading}
                className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {deleteLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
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
                    Delete Test
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Test Live Modal */}
      {showLiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6 shadow-xl">

            <h3 className="text-xl font-semibold text-white mb-3">
              Make Test Live
            </h3>

            <p className="text-gray-400 mb-4">
              Are you sure you want to make this test live?
              <br />
              <span className="text-red-400 text-sm">
                After live student will see test in their dashboard
              </span>
            </p>

            {/* ✅ ADD THIS HERE */}
            {liveError && (
              <div className="bg-red-500/10 border border-red-500 text-red-400 p-3 rounded-lg mb-4 text-sm">
                {liveError}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowLiveModal(false)}
                disabled={liveLoading}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmMakeLive}
                disabled={liveLoading}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
              >
                {liveLoading ? "Making Live..." : "Yes, Make Live"}
              </button>
            </div>

          </div>
        </div>
      )}


      {/* Create Test Modal */}
      {showCreateTestModal && (
        <div
          className="
          fixed inset-0 z-50 p-4 flex items-center justify-center
          bg-black/50 dark:bg-black/70
          backdrop-blur-sm animate-fadeIn
        "
        >
          <div
            className="
            w-full max-w-2xl max-h-[90vh] overflow-y-auto
            rounded-2xl p-8 shadow-2xl animate-scaleIn
            bg-white dark:bg-zinc-900
            border border-gray-200 dark:border-gray-700
          "
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Create Test
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Create Test For Particular Year, Sem and Division
                </p>
              </div>

              <button
                onClick={() => setShowCreateTestModal(false)}
                className="
                text-gray-500 dark:text-gray-400
                hover:text-gray-900 dark:hover:text-white
                transition-colors 
                "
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

            {/* Form */}
            <div className="space-y-4 mb-6">
              <div className="grid grid-cols-2 gap-4 max-h-60 overflow-y-auto">

                {/* Test Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Test Name
                  </label>
                  <input
                    type="text"
                    value={testFormData.testname}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, testname: e.target.value })
                    }
                    placeholder="Enter test name"
                    className="
                w-full px-4 py-3 rounded-xl
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                placeholder-gray-400
                focus:outline-none focus:ring-2 focus:ring-purple-500
              "
                  />
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Subject
                  </label>
                  <select
                    value={testFormData.subjectId}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, subjectId: e.target.value })
                    }
                    className="
                w-full px-4 py-3 rounded-xl
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:outline-none focus:ring-2 focus:ring-purple-500
              "
                  >
                    <option value="" disabled>
                      Select Subject
                    </option>
                    {allSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Semester */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Semester
                  </label>
                  <select
                    value={testFormData.semester}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, semester: e.target.value })
                    }
                    className="
                w-full p-3 rounded-lg
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:ring-2 focus:ring-purple-500
              "
                  >
                    <option value="">Select Semester</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>

                {/* Academic Year */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={testFormData.year}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, year: e.target.value })
                    }
                    className="
                w-full p-3 rounded-lg
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:ring-2 focus:ring-purple-500
              "
                  >
                    <option value="">Select Year</option>
                    {[1, 2, 3, 4, 5, 6].map(y => (
                      <option key={y} value={y}>{y} Year</option>
                    ))}
                  </select>
                </div>

                {/* Division */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Academic Division
                  </label>
                  <select
                    value={testFormData.division}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, division: e.target.value })
                    }
                    className="
                w-full p-3 rounded-lg
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:ring-2 focus:ring-purple-500
              "
                  >
                    <option value="">Select Division</option>
                    {['A', 'B', 'C', 'D', 'E', 'F'].map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Test Date
                  </label>
                  <input
                    type="date"
                    value={testFormData.date}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, date: e.target.value })
                    }
                    className="
                w-full p-3 rounded-lg
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:ring-2 focus:ring-purple-500
              "
                  />
                </div>

                {/* Time */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Test Time
                  </label>
                  <input
                    type="time"
                    value={testFormData.time}
                    onChange={(e) =>
                      setTestFormData({ ...testFormData, time: e.target.value })
                    }
                    className="
                w-full p-3 rounded-lg
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:ring-2 focus:ring-purple-500
              "
                  />
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Test Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 60"
                    value={testFormData.test_duration}
                    onChange={(e) =>
                      setTestFormData({
                        ...testFormData,
                        test_duration: e.target.value,
                      })
                    }
                    className="
                w-full p-3 rounded-lg
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                text-gray-900 dark:text-white
                focus:ring-2 focus:ring-purple-500
              "
                  />
                </div>

              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={handleCreateTest}
                className="
            px-6 py-3 rounded-xl
            bg-purple-600 hover:bg-purple-700
            !text-white transition
          "
              >
                Submit
              </button>

              <button
                onClick={() => setShowCreateTestModal(false)}
                className="
            px-6 py-3 rounded-xl
            bg-gray-100 dark:bg-white/5
            text-gray-700 dark:text-white
            hover:bg-gray-200 dark:hover:bg-white/10
            transition
          "
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">
            Test Management
          </h2>
          <p className="text-gray-400">Manage your Test</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCreateTestModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl hover:shadow-lg transition-all flex items-center gap-2 animate-bounce-in"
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
            Create Test
          </button>
        </div>
      </div>

      {/* Tests List */}
      <div className="mt-10">
        <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">Live Test</h3>

        {loading ? (
          <p className="text-gray-400">Loading tests...</p>
        ) : activeAndDraftTests.length === 0 ? (
          <p className="text-gray-400">No tests available</p>
        ) : (
          <div className="grid gap-4">
            {activeAndDraftTests.map((test) => (
              <div
                key={test.id}
                className="bg-white dark:bg-zinc-900
                border border-gray-200 dark:border-gray-700
                rounded-xl p-5
                flex justify-between items-center
                hover:border-purple-500 dark:hover:border-purple-400
                hover:shadow-md transition
                "
              >
                {/* LEFT */}
                <div>
                  <h4 className="text-lg font-semibold text-white">
                    {test.testname}
                  </h4>

                  <p className="text-sm text-gray-400">
                    📅 {test.date} | ⏰ {test.time} | ⏳ {test.test_duration} mins
                  </p>
                </div>

                {/* RIGHT */}
                <div className="flex items-center gap-4">
                  {test.status === "DRAFT" && (
                    <div className="flex gap-3">
                      <button
                        onClick={() =>
                          navigate(`/dashboard/tests/questions/${test.testname}/${test.id}`)
                        }
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 !text-white rounded-lg text-sm flex items-center gap-2"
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
                            d="M12 4v16m8-8H4"
                          />
                        </svg>
                        Add Questions
                      </button>

                      <button
                        onClick={() => {
                          setSelectedTestId(test.id);
                          setShowLiveModal(true);
                        }}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 !text-white rounded-lg text-sm flex items-center gap-2"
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
                            d="M14.752 11.168l-5.197-3.028A1 1 0 008 9.028v5.944a1 1 0 001.555.832l5.197-3.028a1 1 0 000-1.664z"
                          />
                        </svg>
                        Make Live
                      </button>

                      <button
                        onClick={() => handleDeleteClick(test.id, test.testname)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 !text-white rounded-lg text-sm flex items-center gap-2"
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
                  )}

                  {test.status === "ACTIVE" && (
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => navigate(`/dashboard/tests/live/${test.id}`, {
                          state: {
                            testName: test.testname,
                          },
                        })}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 !text-white rounded-lg text-sm flex items-center gap-2 transition-colors"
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
                            d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                          />
                        </svg>
                        Re-enter in live test
                      </button>
                    </div>
                  )}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(
                      test.status
                    )}`}
                  >
                    {test.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Check Test */}
      {/* ===================== COMPLETED TESTS ===================== */}
      <div className="mt-14">
        <h3 className="text-2xl font-semibold text-white mb-4">
          Completed Test
        </h3>

        {completedTests.length === 0 ? (
          <p className="text-gray-400">No completed tests</p>
        ) : (
          <>
            <div className="grid gap-4">
              {paginatedCompletedTests.map((test) => (
                <div
                  key={test.id}
                  className="bg-white dark:bg-zinc-900
                border border-gray-200 dark:border-gray-700
                rounded-xl p-5
                flex justify-between items-center
                hover:border-purple-500 dark:hover:border-purple-400
                hover:shadow-md transition
                "
                >
                  {/* LEFT */}
                  <div>
                    <h4 className="text-lg font-semibold text-white">
                      {test.testname}
                    </h4>

                    <p className="text-sm text-gray-400">
                      📅 {test.date} | ⏰ {test.time} | ⏳ {test.test_duration} mins
                    </p>
                  </div>

                  {/* RIGHT */}
                  <div className="flex items-center gap-4">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-600 !text-white">
                      COMPLETED
                    </span>

                    {/* Future action */}
                    <button
                      onClick={() =>
                        navigate(`/dashboard/tests/result/${test.id}/${test.testname}`)
                      }
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 !text-white rounded-lg text-sm"
                    >
                      View Result
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                {/* Previous Button */}
                <button
                  onClick={() => setCompletedTestsPage(completedTestsPage - 1)}
                  disabled={completedTestsPage === 1}
                  className="px-4 py-2 rounded-lg bg-gray-700 text-white hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCompletedTestsPage(page)}
                    className={`px-4 py-2 rounded-lg transition ${completedTestsPage === page
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                  >
                    {page}
                  </button>
                ))}

                {/* Next Button */}
                <button
                  onClick={() => setCompletedTestsPage(completedTestsPage + 1)}
                  disabled={completedTestsPage === totalPages}
                  className="px-4 py-2 rounded-lg bg-gray-700 text-white hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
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

export default TestManagement;
