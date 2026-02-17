import { useEffect, useState } from 'react';
import { getTestsAndMarksForStudent, type StudentTestWithMarks } from '../../../api/onlineTestApi';
import { Toast } from '../../../components/Toast';


const MyTests = () => {
    const [tests, setTests] = useState<StudentTestWithMarks[]>([]);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const itemsPerPage = 10;

    const fetchTests = async () => {
        setIsLoading(true);
        try {
            const res = await getTestsAndMarksForStudent();

            if (res.success) {
                console.log('Tests data:', res.data);
                setTests(res.data || []);
            } else {
                console.error('API Error:', res.error);
                setToast({
                    message: res.error || 'Failed to fetch tests',
                    type: 'error'
                });
            }
        } catch (error) {
            console.error('Fetch error:', error);
            setToast({
                message: 'Network error occurred',
                type: 'error'
            });
        } finally {
            setIsLoading(false);
        }
    };

  useEffect(() => {
    fetchTests();
  }, []);

    // Pagination calculations
    const totalPages = Math.ceil(tests.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentTests = tests.slice(startIndex, endIndex);
    const hasNextPage = currentPage < totalPages;
    const hasPrevPage = currentPage > 1;

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        // Scroll to top of the list
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

return (
  <div className="min-h-screen bg-gray-50 dark:bg-black px-6 py-4">
    
    {/* ================= HEADER ================= */}
    <div className="flex items-center justify-between relative z-10 mt-3">
      <div className="animate-slide-up-fade">
        <h2 className="text-4xl font-bold mb-2 
          text-gray-900 dark:text-white">
          My Tests
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          View your attempted tests and results
        </p>
      </div>
      
      {/* Stats - Only Total Tests */}
      {tests.length > 0 && (
        <div className="text-right">
          <div className="text-sm text-gray-500 dark:text-gray-400">Total Tests</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{tests.length}</div>
        </div>
      )}
    </div>

    {/* ================= TEST LIST ================= */}
    <div className="mt-8">
      {isLoading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="text-gray-500 dark:text-gray-400 mt-4">Loading tests...</p>
        </div>
      ) : tests.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-gray-400 dark:text-gray-500 text-lg">
            No tests found
          </div>
          <p className="text-gray-500 dark:text-gray-600 mt-2">
            You haven't taken any tests yet.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5">
            {currentTests.map((testAttempt) => (
              <div
                key={testAttempt.id}
                className="
                  bg-white dark:bg-zinc-900
                  border border-gray-200 dark:border-gray-700
                  rounded-xl p-6
                  hover:shadow-lg dark:hover:border-purple-500
                  transition-all duration-300
                "
              >
                <div className="flex justify-between items-start gap-6">

                  {/* LEFT SECTION */}
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold 
                      text-gray-900 dark:text-white mb-2">
                      {testAttempt.test.testname}
                    </h3>

                    <div className="space-y-1 text-sm 
                      text-gray-600 dark:text-gray-400">
                      <p>📅 Date: {testAttempt.test.date}</p>
                      <p>⏰ Time: {testAttempt.test.time}</p>
                      <p>⏳ Duration: {testAttempt.test.test_duration} minutes</p>
                      <p>
                        🎯 Semester: {testAttempt.semester} | 
                        Division: {testAttempt.division} | 
                        Year: {testAttempt.year}
                      </p>

                      {testAttempt.submittedAt && (
                        <p>
                          📝 Submitted:{" "}
                          {new Date(testAttempt.submittedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* RIGHT SECTION */}
                  <div className="flex flex-col items-end gap-3">

                    {/* STATUS BADGE */}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold
                      ${testAttempt.status === 'SUBMITTED'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-600 dark:text-white'
                          : testAttempt.status === 'EVALUATED'
                            ? 'bg-green-100 text-green-700 dark:bg-green-600 dark:text-white'
                            : testAttempt.status === 'VIOLATEDRULES'
                              ? 'bg-red-100 text-red-700 dark:bg-red-600 dark:text-white'
                              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-600 dark:text-white'
                        }
                    `}
                    >
                      {testAttempt.status}
                    </span>

                    {/* MARKS */}
                    {testAttempt.status === 'EVALUATED' && (
                      <div className="text-right">
                        <div className="text-3xl font-bold 
                        text-gray-900 dark:text-white">
                          {testAttempt.totalMarks}
                        </div>
                        <div className="text-sm 
                        text-gray-500 dark:text-gray-400">
                          marks
                        </div>
                      </div>
                    )}

                    {/* AWAITING */}
                    {testAttempt.status === 'SUBMITTED' && (
                      <div className="text-sm 
                        text-yellow-600 dark:text-yellow-400">
                        Awaiting Results
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Centered Pagination with Arrows - Always show for consistency */}
          <div className="mt-8 flex items-center justify-center gap-4">
            {/* Previous Button */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!hasPrevPage || isLoading}
              className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              aria-label="Previous page"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Page Info */}
            <div className="text-center min-w-[120px]">
              <div className="text-sm text-gray-600 dark:text-gray-400">Showing</div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {startIndex + 1}-{Math.min(endIndex, tests.length)}
              </div>
            </div>

            {/* Next Button */}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!hasNextPage || isLoading}
              className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              aria-label="Next page"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </>
      )}
    </div>

      {/* ================= TOAST ================= */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );

}
export default MyTests;
