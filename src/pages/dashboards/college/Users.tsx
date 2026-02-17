import React, { useState, useEffect, useRef } from "react";
import {
  getUsersByRole,
  activateUser,
  deactivateUser,
  bulkUploadUsers,
} from "../../../api/userApi";
import type { User } from "../../../api/userApi";
import { CheckCircleIcon } from "../../../components/icons/DashboardIcons";
import { FloatingParticles } from "../../../components/FloatingParticles";
import { Toast } from "../../../components/Toast";
import StatusFilter from '../../../components/StatusFilter';

const CollegeUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]); // Store all users for counting
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<any[]>([]);
  const [uploadLoading, setUploadLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadRole, setUploadRole] = useState<"hod" | "faculty">("hod");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const collegeId = localStorage.getItem("college_id") || "";
  const universityId = localStorage.getItem("university_id") || "";

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [currentPage, searchTerm, statusFilter]);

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

  const fetchCourses = async (departmentId: string) => {
    try {
      const { getCoursesByDepartment } = await import("../../../api/courseApi");
      const result = await getCoursesByDepartment(departmentId, false);
      if (result.success) {
        setCourses(result.courses || []);
      }
    } catch (error) {
      console.error("Error fetching courses:", error);
      setCourses([]);
    }
  };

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

    if (uploadRole === 'faculty' && !selectedCourse) {
      setUploadError('Please select a course for faculty');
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
      const response = await bulkUploadUsers(
        collegeId,
        universityId,
        uploadFile,
        uploadRole,
        selectedDepartment,
        uploadRole === 'faculty' ? selectedCourse : undefined,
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
      setSelectedCourse('');
      setUploadErrors([]);
      setShowUploadModal(false);
      await fetchUsers();
    } catch (err) {
      stopSimulation();
      setUploadError('Something went wrong during upload');
    } finally {
      setUploading(false);
      setUploadLoading(false);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Always fetch all users for counting purposes
      const allResult = await getUsersByRole("hod");
      if (allResult.success && allResult.data) {
        const allCollegeUsers = allResult.data.filter((user) => user.collegeId === collegeId);
        setAllUsers(allCollegeUsers); // Store all users for counting
      }
      
      // If there's a search term or status filter, fetch all and filter client-side
      // Otherwise use server-side pagination
      if (searchTerm || statusFilter !== 'all') {
        const result = await getUsersByRole("hod");
        if (result.success && result.data) {
          let filtered = result.data.filter((user) => user.collegeId === collegeId);
          
          // Apply status filter
          if (statusFilter === 'active') {
            filtered = filtered.filter(user => {
              const isActive = user.isActive as any;
              return isActive === 1 || isActive === true || isActive;
            });
          } else if (statusFilter === 'inactive') {
            filtered = filtered.filter(user => {
              const isActive = user.isActive as any;
              return isActive === 0 || isActive === false || !isActive;
            });
          }
          
          // Apply search filter
          if (searchTerm) {
            filtered = filtered.filter(
              (user) => user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       user.email.toLowerCase().includes(searchTerm.toLowerCase())
            );
          }
          
          setUsers(filtered);
          setTotalUsers(filtered.length);
          setTotalPages(Math.ceil(filtered.length / itemsPerPage));
        } else {
          setToast({
            message: result.error || "Failed to fetch HODs",
            type: "error",
          });
        }
      } else {
        const result = await getUsersByRole("hod", currentPage, itemsPerPage);
        if (result.success && result.data) {
          const filtered = result.data.filter(
            (user) => user.collegeId === collegeId
          );
          setUsers(filtered);
          if (result.pagination) {
            // Adjust total based on college filter
            setTotalUsers(result.pagination.total);
            setTotalPages(result.pagination.totalPages);
          }
        } else {
          setToast({
            message: result.error || "Failed to fetch HODs",
            type: "error",
          });
        }
      }
    } catch (error) {
      console.error("Error fetching HODs:", error);
      setToast({ message: "Failed to fetch HODs", type: "error" });
    }
    setLoading(false);
  };

  const handleToggleUserStatus = async (userId: string, isActive: boolean) => {
    setActionLoading(userId);

    try {
      const result = isActive
        ? await deactivateUser(userId)
        : await activateUser(userId);

      if (result.success) {
        // Update both users and allUsers states
        setUsers((prev) =>
          prev.map((user) =>
            user.id === userId ? { ...user, isActive: !isActive } : user,
          ),
        );
        
        setAllUsers((prev) =>
          prev.map((user) =>
            user.id === userId ? { ...user, isActive: !isActive } : user,
          ),
        );

        setToast({
          message:
            result.message ||
            `User ${isActive ? "deactivated" : "activated"} successfully!`,
          type: "success",
        });
      } else {
        setToast({
          message: result.error || "Failed to update user status",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Error toggling user status:", error);
      setToast({ message: "Failed to update user status", type: "error" });
    }

    setActionLoading(null);
  };
  const getRoleColor = () => {
    return "from-green-500 to-emerald-500"; // HOD color
  };

  const getRoleDisplayName = () => {
    return "HOD";
  };

  const getDepartmentName = (departmentId: string) => {
    const department = departments.find((dept) => dept.id === departmentId);
    return department ? department.name : "Unknown Department";
  };

  // Users are already filtered in fetchUsers
  const filteredUsers = users;

  const getStatusCounts = () => {
    return {
      active: allUsers.filter(u => {
        const isActive = u.isActive as any;
        return isActive === 1 || isActive === true || isActive;
      }).length,
      inactive: allUsers.filter(u => {
        const isActive = u.isActive as any;
        return isActive === 0 || isActive === false || !isActive;
      }).length,
      total: allUsers.length
    };
  };

  const statusCounts = getStatusCounts();

  // Group users by department
  const usersByDepartment = filteredUsers.reduce(
    (acc, user) => {
      const deptId = user.departmentId || "no-department";
      if (!acc[deptId]) {
        acc[deptId] = [];
      }
      acc[deptId].push(user);
      return acc;
    },
    {} as Record<string, User[]>,
  );

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6 shadow-xl">
            <h3 className="text-xl font-semibold text-white mb-3">
              Upload HODs and Faculty (.xlsx)
            </h3>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 mt-5">
                Upload Excel
              </label>
              <label className="relative w-full flex items-center justify-between p-4 border-2 border-dashed border-white/10 rounded-lg bg-white/3 hover:border-purple-500 cursor-pointer">
                <div className="flex items-center justify-between w-full">
                  <span className="text-sm text-gray-800 dark:text-gray-200 truncate max-w-[220px]">
                    {uploadFile ? uploadFile.name : "No file chosen"}
                  </span>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1 bg-gray-800 text-sm text-white rounded-md"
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

            <label className="block text-sm font-medium text-gray-300 mb-2">
              Role
            </label>
            <select
              value={uploadRole}
              onChange={(e) => {
                const role = e.target.value as "hod" | "faculty";
                setUploadRole(role);
                setSelectedCourse('');
                setCourses([]);
              }}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none mb-3"
            >
              <option value="hod">HOD</option>
              <option value="faculty">Faculty</option>
            </select>

            <label className="block text-sm font-medium text-gray-300 mb-2">
              Department
            </label>
            <select
              value={selectedDepartment}
              onChange={(e) => {
                const deptId = e.target.value;
                setSelectedDepartment(deptId);
                setSelectedCourse('');
                if (deptId && uploadRole === 'faculty') {
                  fetchCourses(deptId);
                } else {
                  setCourses([]);
                }
              }}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none mb-3"
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>

            {uploadRole === 'faculty' && (
              <>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Course
                </label>
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none mb-3"
                  disabled={!selectedDepartment || courses.length === 0}
                >
                  <option value="">Select Course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} - {course.name}
                    </option>
                  ))}
                </select>
                {selectedDepartment && courses.length === 0 && (
                  <p className="text-xs text-yellow-400 mb-3">No courses available for this department</p>
                )}
              </>
            )}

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

            {/* Upload Errors */}
            {uploadErrors.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                <div className="flex items-center mb-3">
                  <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm font-medium text-red-700 dark:text-red-300">
                    Upload Validation Errors ({uploadErrors.length} errors found)
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-2">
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

            {/* Sample Excel Download */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                    Need help with the format?
                  </span>
                </div>
                <a
                  href="/sample-template.xlsx"
                  download="sample-users-template.xlsx"
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-md transition-colors flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download Sample
                </a>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                Download the sample Excel template to see the correct format for uploading users.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowUploadModal(false)}
                disabled={uploadLoading}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={handleUpload}
                disabled={!uploadFile || uploadLoading}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-60"
              >
                {uploadLoading ? "Uploading..." : "Upload"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">
              HODs Management
            </h2>
            <p className="text-gray-400">
              Manage Heads of Departments by departments in your college
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setShowUploadModal(true);
              }}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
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
              Upload Hods and Faculty
            </button>

            <button
              onClick={fetchUsers}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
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
              Refresh
            </button>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
          <div className="flex flex-col gap-4">
            {/* Search Bar */}
            <div className="max-w-md">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Search HODs
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            
            {/* Status Filter */}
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
        </div>

        {/* HODs List by Department */}
        <div className="space-y-6 relative z-10">
          {loading ? (
            <div className="glass-effect rounded-2xl p-6 border border-white/10 text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading HODs...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="glass-effect rounded-2xl p-6 border border-white/10 text-center py-12">
              <div
                className={`w-16 h-16 bg-gradient-to-r ${getRoleColor()} bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4`}
              >
                <span className="text-3xl">👔</span>
              </div>
              <p className="text-gray-400 mb-4">No HODs found</p>
              {searchTerm && (
                <p className="text-gray-500 text-sm">
                  Try adjusting your search terms
                </p>
              )}
            </div>
          ) : (
            <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade">
              {Object.entries(usersByDepartment).map(
                ([departmentId, deptUsers]) => (
                  <div key={departmentId} className="space-y-3 mt-4">
                    {deptUsers.map((user, i) => (
                      <div
                        key={user.id}
                        className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                        style={{ animationDelay: `${i * 0.02}s` }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <div
                              className={`w-12 h-12 bg-gradient-to-r ${getRoleColor()} rounded-lg flex items-center justify-center flex-shrink-0`}
                            >
                              <span className="text-xl">👔</span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">
                                  {user.fullname}
                                </h4>
                                <span
                                  className={`px-2 py-1 rounded-md text-xs font-medium bg-gradient-to-r ${getRoleColor()} text-white`}
                                >
                                  {getRoleDisplayName()}
                                </span>
                              </div>

                              <div className="flex items-center gap-6 text-sm text-gray-400">
                                <div className="flex items-center gap-1">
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
                                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                    />
                                  </svg>
                                  <span className="truncate">{user.email}</span>
                                </div>

                                {user.mobileNumber && (
                                  <div className="flex items-center gap-1">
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
                                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                      />
                                    </svg>
                                    <span>{user.mobileNumber}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="flex items-center gap-2">
                              {/* Department Tag */}
                              <span
                                className="px-3 py-1 rounded-lg text-xs font-medium
                                  bg-white/5 text-gray-300
                                  border border-white/10"
                              >
                                {getDepartmentName(departmentId) ||
                                  "No Department"}
                              </span>
                              <span
                                className={`px-3 py-1 rounded-lg text-xs font-medium ${user.isActive
                                  ? "bg-green-500/20 text-green-400"
                                  : "bg-red-500/20 text-red-400"
                                  }`}
                              >
                                Status: {user.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>

                            <button
                              onClick={() =>
                                handleToggleUserStatus(user.id, user.isActive)
                              }
                              disabled={actionLoading === user.id}
                              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 disabled:opacity-50 ${user.isActive
                                ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                                : "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                                }`}
                            >
                              {actionLoading === user.id ? (
                                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                              ) : (
                                <CheckCircleIcon className="w-4 h-4" />
                              )}
                              {user.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ),
              )}
              
              {/* Pagination */}
              {!loading && totalUsers > itemsPerPage && (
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
                        className={`px-3 py-2 rounded-lg transition-all ${
                          currentPage === page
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
          )}
        </div>
      </div>
    </>
  );
};

export default CollegeUsers;
