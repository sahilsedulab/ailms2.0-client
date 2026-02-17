import { useEffect, useState } from 'react';
import { getCoursesByDepartment, deleteCourse, deactivateCourse, activateCourse } from '../../../api/courseApi';
import type { Course } from '../../../api/courseApi';
import { CourseForm } from '../../../components/CourseForm';
import { BookIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import AlertModal from '../../../components/AlertModal';

const HODCourseManagement = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({
    isOpen: false,
    message: '',
    type: 'info',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const departmentId = localStorage.getItem('department_id') || '';
  const departmentName = localStorage.getItem('department_name') || 'Department';

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const result = await getCoursesByDepartment(departmentId, true);
      if (result.success) {
        setCourses(result.courses || []);
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || 'Failed to fetch courses',
          type: 'error',
        });
      }
    } catch (error) {
      setAlertModal({
        isOpen: true,
        message: error instanceof Error ? error.message : 'An error occurred',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSuccess = (newCourse: Course) => {
    setCourses((prev) => [newCourse, ...prev]);
    setShowCreateModal(false);
    setAlertModal({
      isOpen: true,
      message: 'Course created successfully!',
      type: 'success',
    });
  };

  const handleDelete = async (courseId: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) {
      return;
    }

    setActionLoading(courseId);
    try {
      const result = await deleteCourse(courseId);
      if (result.success) {
        setCourses((prev) => prev.filter((c) => c.id !== courseId));
        setAlertModal({
          isOpen: true,
          message: 'Course deleted successfully',
          type: 'success',
        });
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || 'Failed to delete course',
          type: 'error',
        });
      }
    } catch (error) {
      setAlertModal({
        isOpen: true,
        message: error instanceof Error ? error.message : 'An error occurred',
        type: 'error',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleStatus = async (course: Course) => {
    setActionLoading(course.id);
    try {
      const result =
        course.isActive === 1
          ? await deactivateCourse(course.id)
          : await activateCourse(course.id);

      if (result.success) {
        setCourses((prev) =>
          prev.map((c) =>
            c.id === course.id
              ? { ...c, isActive: course.isActive === 1 ? 0 : 1 }
              : c
          )
        );
        setAlertModal({
          isOpen: true,
          message: result.message || 'Course status updated',
          type: 'success',
        });
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || 'Failed to update course status',
          type: 'error',
        });
      }
    } catch (error) {
      setAlertModal({
        isOpen: true,
        message: error instanceof Error ? error.message : 'An error occurred',
        type: 'error',
      });
    } finally {
      setActionLoading(null);
    }
  };

  // Filter courses
  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'active' && course.isActive === 1) ||
      (filterStatus === 'inactive' && course.isActive === 0);

    return matchesSearch && matchesStatus;
  });

  // Paginate
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage);

  const activeCount = courses.filter((c) => c.isActive === 1).length;
  const inactiveCount = courses.filter((c) => c.isActive === 0).length;
  const totalCredits = courses.reduce((sum, c) => sum + (c.credits || 0), 0);

  if (showCreateModal) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black p-4 sm:p-6">
        <FloatingParticles />
        <div className="relative z-10 max-w-4xl mx-auto">
          <button
            onClick={() => setShowCreateModal(false)}
            className="mb-6 px-4 py-2 bg-gray-300 dark:bg-white/5 text-gray-900 dark:text-white rounded-xl hover:bg-gray-400 dark:hover:bg-white/10 transition-all"
          >
            ← Back to Courses
          </button>
          <CourseForm
            departmentId={departmentId}
            onSuccess={handleCreateSuccess}
            onCancel={() => setShowCreateModal(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black p-4 sm:p-6">
      <FloatingParticles />

      <AlertModal
        isOpen={alertModal.isOpen}
        message={alertModal.message}
        type={alertModal.type}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
      />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <BookIcon className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              Course Management
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">{departmentName}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Total Courses</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{courses.length}</p>
          </div>
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Active</p>
            <p className="text-3xl font-bold text-green-600">{activeCount}</p>
          </div>
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Inactive</p>
            <p className="text-3xl font-bold text-red-600">{inactiveCount}</p>
          </div>
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Total Credits</p>
            <p className="text-3xl font-bold text-blue-600">{totalCredits}</p>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 backdrop-blur-sm mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex-1 flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <input
                type="text"
                placeholder="Search by code or name..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as 'all' | 'active' | 'inactive');
                  setCurrentPage(1);
                }}
                className="px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full sm:w-auto px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all font-medium"
            >
              + Create Course
            </button>
          </div>
        </div>

        {/* Courses Table */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">Loading courses...</p>
          </div>
        ) : paginatedCourses.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl">
            <p className="text-gray-600 dark:text-gray-400">
              {courses.length === 0 ? 'No courses yet. Create one to get started!' : 'No courses match your search.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl backdrop-blur-sm">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-white/10">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Code
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Name
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Credits
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Duration
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCourses.map((course) => (
                    <tr
                      key={course.id}
                      className="border-b border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                        {course.code}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {course.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {course.credits || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {course.duration || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            course.isActive === 1
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                              : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                          }`}
                        >
                          {course.isActive === 1 ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleToggleStatus(course)}
                            disabled={actionLoading === course.id}
                            className="text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300 font-medium disabled:text-gray-400 transition-colors"
                          >
                            {actionLoading === course.id
                              ? 'Loading...'
                              : course.isActive === 1
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>
                          <button
                            onClick={() => handleDelete(course.id)}
                            disabled={actionLoading === course.id}
                            className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-medium disabled:text-gray-400 transition-colors"
                          >
                            {actionLoading === course.id ? 'Loading...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex justify-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-gray-300 dark:bg-white/5 text-gray-900 dark:text-white rounded-xl disabled:opacity-50 hover:bg-gray-400 dark:hover:bg-white/10 transition-all"
                >
                  Previous
                </button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-2 rounded-xl transition-all ${
                        currentPage === page
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-300 dark:bg-white/5 text-gray-900 dark:text-white hover:bg-gray-400 dark:hover:bg-white/10'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-gray-300 dark:bg-white/5 text-gray-900 dark:text-white rounded-xl disabled:opacity-50 hover:bg-gray-400 dark:hover:bg-white/10 transition-all"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HODCourseManagement;
