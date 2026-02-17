import { useState, useEffect, useRef } from 'react';
import { getUsersByRole, activateUser, deactivateUser, bulkUploadStudent, bulkUploadSydUpdateStudent } from '../../../api/userApi';
import { StudentIcon, CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import StatusFilter from '../../../components/StatusFilter';

const HODStudents = () => {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSdyUpdateModal, setShowSdyUpdateModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadRole, setUploadRole] = useState("student");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [departments, setDepartments] = useState<any[]>([]);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedDivision, setSelectedDivision] = useState<string>("");
  const [selectedUploadYear, setSelectedUploadYear] = useState<string>("");
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [courses, setCourses] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]); // Store all students for counting
  const [filteredStudents, setFilteredStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const collegeId = localStorage.getItem("college_id") || "";
  const universityId = localStorage.getItem("university_id") || "";
  const departmentId = localStorage.getItem('department_id') || '';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setUploadFile(null);
      setUploadError(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setUploadFile(null);
      setUploadError("Only .xlsx files are allowed.");
      return;
    }

    setUploadFile(file);
    setUploadError(null);
  };

  const fetchDepartments = async () => {
    try {
      const { getDepartmentsByCollege } =
        await import("../../../api/organizationApi");
      const result = await getDepartmentsByCollege(collegeId);
      setDepartments(result.departments);
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  const fetchCourses = async () => {
    try {
      const { getCoursesByDepartment } = await import("../../../api/courseApi");
      const result = await getCoursesByDepartment(departmentId, false);
      if (result.success) {
        setCourses(result.courses || []);
      }
    } catch (error) {
      console.error("Error fetching courses:", error);
    }
  };

  const simulateProgress = (
    onUpdate: (value: number) => void,
    stopAt = 90
  ) => {
    let current = 0;

    const interval = setInterval(() => {
      const increment = Math.floor(Math.random() * 8) + 3; // 3–10
      current = Math.min(current + increment, stopAt);
      onUpdate(current);

      if (current >= stopAt) {
        clearInterval(interval);
      }
    }, 300); // every 300ms

    return () => clearInterval(interval);
  };

  const handleUpload = async () => {
    if (!uploadFile) {
      setUploadError('Please select an Excel file');
      return;
    }

    if (!selectedDepartment) {
      setUploadError('Please select a department');
      return;
    }

    if (!selectedSemester) {
      setUploadError('Please select a semester');
      return;
    }

    if (!selectedDivision) {
      setUploadError('Please select a division');
      return;
    }

    if (!selectedUploadYear) {
      setUploadError('Please select a year');
      return;
    }

    if (!selectedCourse) {
      setUploadError('Please select a course');
      return;
    }

    setUploading(true);
    setUploadLoading(true);
    setUploadProgress(0);
    setUploadError(null);
    setUploadErrors([]);

    // 🔥 start smooth UI progress
    const stopSimulation = simulateProgress(setUploadProgress);

    try {
      const response = await bulkUploadStudent(
        collegeId,
        universityId,
        uploadFile,
        uploadRole,
        selectedDepartment,
        selectedSemester,
        selectedDivision,
        selectedUploadYear,
        selectedCourse
      );

      stopSimulation();          // stop fake increments
      setUploadProgress(100);    // 🔥 final real completion

      if (!response.success) {
        console.log('Upload failed response:', response); // Debug log

        // Handle validation errors from API
        if (response.results && response.results.errors && response.results.errors.length > 0) {
          console.log('Setting upload errors:', response.results.errors); // Debug log
          setUploadErrors(response.results.errors);
          setUploadError(response.message || 'Validation failed for some rows');
        } else {
          console.log('Setting general error:', response.error || response.message); // Debug log
          setUploadError(response.error || response.message || 'Bulk upload failed');
        }
        return;
      }

      setToast({
        message: 'Bulk upload completed successfully!',
        type: 'success',
      });

      setUploadFile(null);
      setSelectedDepartment('');
      setSelectedSemester('');
      setSelectedDivision('');
      setSelectedUploadYear('');
      setSelectedCourse('');
      setUploadErrors([]);
      setShowUploadModal(false);
      await fetchStudents();
    } catch (err) {
      stopSimulation();
      setUploadError('Something went wrong during upload');
    } finally {
      setUploading(false);
      setUploadLoading(false);
    }
  };

  const handleSydUpdateUpload = async () => {
    if (!uploadFile) {
      setUploadError('Please select an Excel file');
      return;
    }

    if (!selectedDepartment) {
      setUploadError('Please select a department');
      return;
    }

    if (!selectedSemester) {
      setUploadError('Please select a semester');
      return;
    }

    if (!selectedDivision) {
      setUploadError('Please select a division');
      return;
    }

    if (!selectedUploadYear) {
      setUploadError('Please select a year');
      return;
    }

    setUploading(true);
    setUploadLoading(true);
    setUploadProgress(0);
    setUploadError(null);
    setUploadErrors([]);

    // 🔥 start smooth UI progress
    const stopSimulation = simulateProgress(setUploadProgress);

    try {
      const response = await bulkUploadSydUpdateStudent(
        collegeId,
        universityId,
        uploadFile,
        uploadRole,
        selectedDepartment,
        selectedSemester,
        selectedDivision,
        selectedUploadYear
      );

      stopSimulation();          // stop fake increments
      setUploadProgress(100);    // 🔥 final real completion

      if (!response.success) {
        console.log('Upload failed response:', response); // Debug log

        // Handle validation errors from API
        if (response.results && response.results.errors && response.results.errors.length > 0) {
          console.log('Setting upload errors:', response.results.errors); // Debug log
          setUploadErrors(response.results.errors);
          setUploadError(response.message || 'Validation failed for some rows');
        } else {
          console.log('Setting general error:', response.error || response.message); // Debug log
          setUploadError(response.error || response.message || 'Bulk upload failed');
        }
        return;
      }

      setToast({
        message: 'Bulk update completed successfully!',
        type: 'success',
      });

      setUploadFile(null);
      setSelectedDepartment('');

      setSelectedSemester('');
      setSelectedDivision('');
      setSelectedUploadYear('');
      setUploadErrors([]);
      setShowSdyUpdateModal(false);
      await fetchStudents();
    } catch (err) {
      stopSimulation();
      setUploadError('Something went wrong during upload');
    } finally {
      setUploading(false);
      setUploadLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
    fetchCourses();
    fetchStudents();
  }, []);

  useEffect(() => {
    setCurrentPage(1); // Reset to page 1 when filters change
  }, [selectedYear, searchQuery, statusFilter]);

  useEffect(() => {
    fetchStudents();
  }, [currentPage, selectedYear, searchQuery, statusFilter]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      // Always fetch all students for counting purposes
      const allResult = await getUsersByRole('student');
      if (allResult.success && allResult.data) {
        const allDeptStudents = allResult.data.filter(s => s.departmentId === departmentId);
        setAllStudents(allDeptStudents); // Store all students for counting
      }

      // If there's a search query or year filter, fetch all and filter client-side
      if (searchQuery || selectedYear !== 'all' || statusFilter !== 'all') {
        const result = await getUsersByRole('student');
        if (result.success && result.data) {
          let filtered = result.data.filter(s => s.departmentId === departmentId);

          // Apply status filter
          if (statusFilter === 'active') {
            filtered = filtered.filter(s => s.isActive);
          } else if (statusFilter === 'inactive') {
            filtered = filtered.filter(s => !s.isActive);
          }

          // Apply year filter
          if (selectedYear !== 'all') {
            filtered = filtered.filter(s => s.year === selectedYear);
          }

          // Apply search filter
          if (searchQuery) {
            filtered = filtered.filter(s =>
              s.fullname.toLowerCase().includes(searchQuery.toLowerCase()) ||
              s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
              s.mobileNumber.includes(searchQuery)
            );
          }

          setFilteredStudents(filtered);
          setTotalStudents(filtered.length);
          setTotalPages(Math.ceil(filtered.length / itemsPerPage));
        } else {
          setToast({ message: result.error || 'Failed to fetch students', type: 'error' });
        }
      } else {
        // Server-side pagination
        const result = await getUsersByRole('student', currentPage, itemsPerPage);
        if (result.success && result.data) {
          const filtered = result.data.filter(s => s.departmentId === departmentId);
          setFilteredStudents(filtered);
          if (result.pagination) {
            setTotalStudents(result.pagination.total);
            setTotalPages(result.pagination.totalPages);
          }
        } else {
          setToast({ message: result.error || 'Failed to fetch students', type: 'error' });
        }
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      setToast({ message: 'Failed to fetch students', type: 'error' });
    }
    setLoading(false);
  };

  const handleToggleStudentStatus = async (userId: string, isActive: boolean) => {
    setActionLoading(userId);
    try {
      const result = isActive
        ? await deactivateUser(userId)
        : await activateUser(userId);

      if (result.success) {
        setToast({
          message: result.message || `Student ${isActive ? 'deactivated' : 'activated'} successfully!`,
          type: 'success'
        });
        fetchStudents(); // Refresh the students list
      } else {
        setToast({ message: result.error || 'Failed to update student status', type: 'error' });
      }
    } catch (error) {
      console.error('Error toggling student status:', error);
      setToast({ message: 'Failed to update student status', type: 'error' });
    }
    setActionLoading(null);
  };

  // Paginate filtered students for client-side filtering
  const paginatedStudents = () => {
    if (searchQuery || selectedYear !== 'all') {
      // Client-side pagination when filters are active
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      return filteredStudents.slice(startIndex, endIndex);
    }
    // Server-side pagination - already paginated
    return filteredStudents;
  };

  const getYearCounts = () => {
    return {
      all: allStudents.length,
      1: allStudents.filter(s => s.year === 1).length,
      2: allStudents.filter(s => s.year === 2).length,
      3: allStudents.filter(s => s.year === 3).length,
      4: allStudents.filter(s => s.year === 4).length,
    };
  };

  const getStatusCounts = () => {
    return {
      active: allStudents.filter(s => s.isActive).length,
      inactive: allStudents.filter(s => !s.isActive).length,
      total: allStudents.length
    };
  };

  const yearCounts = getYearCounts();
  const statusCounts = getStatusCounts();

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto shadow-xl">
            {/* Header */}
            <div className="sticky top-0 bg-gray-900 border-b border-gray-700 p-6 rounded-t-2xl">
              <h3 className="text-xl font-semibold text-white">
                Add Students With Excel File(.xlsx)
              </h3>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column - Form Fields */}
                <div className="space-y-4">
                  {/* File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Upload Excel File
                    </label>
                    <label className="relative w-full flex items-center justify-between p-4 border-2 border-dashed border-white/10 rounded-lg bg-white/3 hover:border-purple-500 cursor-pointer transition-colors">
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm text-gray-200 truncate max-w-[200px]">
                          {uploadFile ? uploadFile.name : "No file chosen"}
                        </span>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1 bg-gray-800 hover:bg-gray-700 text-sm text-white rounded-md transition-colors"
                        >
                          Browse
                        </button>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </label>
                    {uploadError && (
                      <p className="text-sm text-red-400 mt-2">{uploadError}</p>
                    )}
                  </div>

                  {/* Form Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Role */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Role
                      </label>
                      <select
                        value={uploadRole}
                        onChange={(e) => setUploadRole(e.target.value as "hod" | "faculty")}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="student">Student</option>
                      </select>
                    </div>

                    {/* Department */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Department
                      </label>
                      <select
                        value={selectedDepartment}
                        onChange={(e) => setSelectedDepartment(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Department</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Semester */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Semester
                      </label>
                      <select
                        value={selectedSemester}
                        onChange={(e) => setSelectedSemester(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Semester</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                      </select>
                    </div>

                    {/* Division */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Division
                      </label>
                      <select
                        value={selectedDivision}
                        onChange={(e) => setSelectedDivision(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Division</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                        <option value="E">E</option>
                      </select>
                    </div>

                    {/* Year */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Year
                      </label>
                      <select
                        value={selectedUploadYear}
                        onChange={(e) => setSelectedUploadYear(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Year</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                      </select>
                    </div>

                    {/* Course */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Course
                      </label>
                      <select
                        value={selectedCourse}
                        onChange={(e) => setSelectedCourse(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Course</option>
                        {courses.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.code} - {course.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Upload Progress */}
                  {uploading && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          Uploading to our system...
                        </span>
                        <span className="text-sm text-blue-600 dark:text-blue-400">
                          {uploadProgress}%
                        </span>
                      </div>
                      <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                        Please don't close this window while uploading...
                      </p>
                    </div>
                  )}
                </div>

                {/* Right Column - Help & Errors */}
                <div className="space-y-4">
                  {/* Sample Excel Download */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          Need help with the format?
                        </span>
                      </div>
                      <a
                        href="../../../../public/sample xlxs/aiLms User sheet.xlsx"
                        download="sample-users-template.xlsx"
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-md transition-colors flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download Sample
                      </a>
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      Download the sample Excel template to see the correct format for uploading users.
                    </p>
                  </div>

                  {/* Upload Errors */}
                  {uploadErrors.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-sm font-medium text-red-700 dark:text-red-300">
                          Upload Validation Errors ({uploadErrors.length} errors found)
                        </span>
                      </div>
                      <div className="max-h-60 overflow-y-auto space-y-2">
                        {uploadErrors.map((error, index) => (
                          <div key={index} className="bg-red-100 dark:bg-red-800/30 rounded-md p-3 border border-red-200 dark:border-red-700">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                                  Row {error.row}: {error.email}
                                </p>
                                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                  {error.reason}
                                </p>
                              </div>
                              <span className="text-xs text-red-500 dark:text-red-400 bg-red-200 dark:bg-red-800 px-2 py-1 rounded">
                                Error
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-red-600 dark:text-red-400 mt-3">
                        Please fix the above errors in your Excel file and try uploading again.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-gray-900 border-t border-gray-700 p-6 rounded-b-2xl">
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploadLoading}
                  className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!uploadFile || uploadLoading}
                  className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50 transition-colors"
                >
                  {uploadLoading ? "Uploading..." : "Upload"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sdy Update Modal */}
      {showSdyUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto shadow-xl">
            {/* Header */}
            <div className="sticky top-0 bg-gray-900 border-b border-gray-700 p-6 rounded-t-2xl">
              <h3 className="text-xl font-semibold text-white">
                Upgrade Students With Excel File(.xlsx)
              </h3>
              <span className="font-medium text-white">
                Update Students Semester, Division, Year.
              </span>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column - Form Fields */}
                <div className="space-y-4">
                  {/* File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Upload Excel File
                    </label>
                    <label className="relative w-full flex items-center justify-between p-4 border-2 border-dashed border-white/10 rounded-lg bg-white/3 hover:border-purple-500 cursor-pointer transition-colors">
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm text-gray-200 truncate max-w-[200px]">
                          {uploadFile ? uploadFile.name : "No file chosen"}
                        </span>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1 bg-gray-800 hover:bg-gray-700 text-sm text-white rounded-md transition-colors"
                        >
                          Browse
                        </button>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </label>
                    {uploadError && (
                      <p className="text-sm text-red-400 mt-2">{uploadError}</p>
                    )}
                  </div>

                  {/* Form Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Role */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Role
                      </label>
                      <select
                        value={uploadRole}
                        onChange={(e) => setUploadRole(e.target.value as "hod" | "faculty")}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="student">Student</option>
                      </select>
                    </div>

                    {/* Department */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Department
                      </label>
                      <select
                        value={selectedDepartment}
                        onChange={(e) => setSelectedDepartment(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Department</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Semester */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Semester
                      </label>
                      <select
                        value={selectedSemester}
                        onChange={(e) => setSelectedSemester(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Semester</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                      </select>
                    </div>

                    {/* Division */}
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Division
                      </label>
                      <select
                        value={selectedDivision}
                        onChange={(e) => setSelectedDivision(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Division</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                        <option value="E">E</option>
                        <option value="F">F</option>
                        <option value="G">G</option>
                      </select>
                    </div>

                    {/* Year */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Year
                      </label>
                      <select
                        value={selectedUploadYear}
                        onChange={(e) => setSelectedUploadYear(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="">Select Year</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                        <option value="6">5</option>
                        <option value="7">5</option>
                      </select>
                    </div>
                  </div>

                  {/* Upload Progress */}
                  {uploading && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          Updating student semester, year, division........
                        </span>
                        <span className="text-sm text-blue-600 dark:text-blue-400">
                          {uploadProgress}%
                        </span>
                      </div>
                      <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                        Please don't close this window while uploading...
                      </p>
                    </div>
                  )}
                </div>

                {/* Right Column - Help & Errors */}
                <div className="space-y-4">
                  {/* Sample Excel Download */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          Need help with the format?
                        </span>
                      </div>
                      <a
                        href="../../../../public/sample xlxs/DSY Update email excel file.xlsx"
                        download="sample-users-template.xlsx"
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-md transition-colors flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download Sample
                      </a>
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      Download the sample Excel template to see the correct format for uploading users.
                    </p>
                  </div>

                  {/* Upload Errors */}
                  {uploadErrors.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-sm font-medium text-red-700 dark:text-red-300">
                          Upload Validation Errors ({uploadErrors.length} errors found)
                        </span>
                      </div>
                      <div className="max-h-60 overflow-y-auto space-y-2">
                        {uploadErrors.map((error, index) => (
                          <div key={index} className="bg-red-100 dark:bg-red-800/30 rounded-md p-3 border border-red-200 dark:border-red-700">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                                  Row {error.row}: {error.email}
                                </p>
                                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                  {error.reason}
                                </p>
                              </div>
                              <span className="text-xs text-red-500 dark:text-red-400 bg-red-200 dark:bg-red-800 px-2 py-1 rounded">
                                Error
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-red-600 dark:text-red-400 mt-3">
                        Please fix the above errors in your Excel file and try uploading again.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-gray-900 border-t border-gray-700 p-6 rounded-b-2xl">
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowSdyUpdateModal(false)}
                  disabled={uploadLoading}
                  className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSydUpdateUpload}
                  disabled={!uploadFile || uploadLoading}
                  className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50 transition-colors"
                >
                  {uploadLoading ? "Uploading..." : "Upload"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">Students Management</h2>
            <p className="text-gray-400">View and manage department students</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setShowSdyUpdateModal(true);
              }}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
            >
              <svg
                className="w-5 h-5 !text-white group-hover:rotate-180 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Upgrade Student
            </button>

            <button
              onClick={() => {
                setShowUploadModal(true);
              }}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
            >
              <svg
                className="w-5 h-5 group-hover:rotate-180 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Add Student
            </button>

            <button
              onClick={fetchStudents}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
            >
              <svg className="w-5 h-5 group-hover:rotate-180 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>

          </div>
        </div>

        {/* Year Filter Tabs */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade">
          <div className="flex flex-wrap gap-3">
            {[
              { label: 'All Students', value: 'all', count: yearCounts.all },
              { label: 'Year 1', value: 1, count: yearCounts[1] },
              { label: 'Year 2', value: 2, count: yearCounts[2] },
              { label: 'Year 3', value: 3, count: yearCounts[3] },
              { label: 'Year 4', value: 4, count: yearCounts[4] },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setSelectedYear(tab.value as number | 'all')}
                className={`px-6 py-3 rounded-xl transition-all duration-300 flex items-center gap-2 ${selectedYear === tab.value
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg scale-105'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <span className="font-semibold">{tab.label}</span>
                <span className={`px-2 py-0.5 rounded-lg text-xs font-bold ${selectedYear === tab.value
                  ? 'bg-white/20'
                  : 'bg-white/10'
                  }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Filter by Status</h3>
            <StatusFilter
              value={statusFilter}
              onChange={setStatusFilter}
              activeCount={statusCounts.active}
              inactiveCount={statusCounts.inactive}
              totalCount={statusCounts.total}
            />
          </div>
        </div>

        {/* Search Bar */}
        <div className="glass-effect rounded-2xl p-4 border border-white/10 relative z-10 animate-slide-up-fade">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Students List */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <StudentIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">
                {selectedYear === 'all' ? 'All Students' : `Year ${selectedYear} Students`} ({filteredStudents.length})
              </span>
            </h3>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading students...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <StudentIcon className="w-8 h-8 text-purple-400" />
              </div>
              <p className="text-gray-400 mb-2">No students found</p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-purple-400 hover:text-purple-300 text-sm"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedStudents().map((student, i) => (
                <div
                  key={student.id}
                  className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                  style={{ animationDelay: `${i * 0.02}s` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0">
                        {student.fullname.charAt(0)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{student.fullname}</h4>
                          {student.year && (
                            <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded-md text-xs font-medium">
                              Year {student.year}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-6 text-sm text-gray-400">
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <span className="truncate">{student.email}</span>
                          </div>

                          {student.mobileNumber && (
                            <div className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              <span>{student.mobileNumber}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${student.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                          }`}>
                          Status: {student.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <button
                        onClick={() => handleToggleStudentStatus(student.id, student.isActive)}
                        disabled={actionLoading === student.id}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 disabled:opacity-50 ${student.isActive
                          ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                          : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          }`}
                      >
                        {actionLoading === student.id ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <CheckCircleIcon className="w-4 h-4" />
                        )}
                        {student.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalStudents > itemsPerPage && (
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg transition-all ${currentPage === page
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                      : 'bg-white/5 hover:bg-white/10 text-gray-400'
                      }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                Next
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default HODStudents;
