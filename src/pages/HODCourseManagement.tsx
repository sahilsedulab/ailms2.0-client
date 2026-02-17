import React, { useState, useEffect } from 'react';
import { getCoursesByDepartment, deleteCourse, deactivateCourse, activateCourse } from '../api/courseApi';
import type { Course } from '../api/courseApi';
import { CourseForm } from '../components/CourseForm';

interface HODCourseManagementProps {
  departmentId: string;
  departmentName?: string;
}

export const HODCourseManagement: React.FC<HODCourseManagementProps> = ({
  departmentId,
  departmentName = 'Department',
}) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchCourses();
  }, [departmentId, includeInactive]);

  const fetchCourses = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getCoursesByDepartment(departmentId, includeInactive);
      if (result.success) {
        setCourses(result.courses || []);
      } else {
        setError(result.error || 'Failed to fetch courses');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSuccess = (newCourse: Course) => {
    setCourses((prev) => [newCourse, ...prev]);
    setShowForm(false);
    setEditingCourse(null);
  };

  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    setShowForm(true);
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
      } else {
        setError(result.error || 'Failed to delete course');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleStatus = async (course: Course) => {
    setActionLoading(course.id);
    try {
      const result = course.isActive === 1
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
      } else {
        setError(result.error || 'Failed to update course status');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setActionLoading(null);
    }
  };

  if (showForm) {
    return (
      <div className="p-6">
        <CourseForm
          departmentId={departmentId}
          course={editingCourse || undefined}
          onSuccess={handleCreateSuccess}
          onCancel={() => {
            setShowForm(false);
            setEditingCourse(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Course Management</h1>
        <p className="text-gray-600">{departmentName}</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
          {error}
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm text-gray-700">Show Inactive Courses</span>
          </label>
        </div>
        <button
          onClick={() => {
            setEditingCourse(null);
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
        >
          + Create Course
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-600">Loading courses...</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg">
          <p className="text-gray-600">No courses found</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Code</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Credits</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Duration</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{course.code}</td>
                  <td className="px-4 py-3 text-gray-700">{course.name}</td>
                  <td className="px-4 py-3 text-gray-700">{course.credits || '-'}</td>
                  <td className="px-4 py-3 text-gray-700">{course.duration || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        course.isActive === 1
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {course.isActive === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(course)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleToggleStatus(course)}
                        disabled={actionLoading === course.id}
                        className="text-orange-600 hover:text-orange-800 text-sm font-medium disabled:text-gray-400"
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
                        className="text-red-600 hover:text-red-800 text-sm font-medium disabled:text-gray-400"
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
      )}
    </div>
  );
};
