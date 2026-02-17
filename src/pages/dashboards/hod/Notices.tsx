import React, { useEffect, useState } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { createNotice, getAllNotices, type Notice } from '../../../api/notice';
import { getCoursesByDepartment } from '../../../api/courseApi';

const Notices: React.FC = () => {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [showCreateNoticeModal, setShowCreateNoticeModal] = useState(false);
  const todayDateTime = new Date().toISOString().slice(0, 16);
  const [successMessage, setSuccessMessage] = useState('');
  const [noticeLoading, setNoticeLoading] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    message: '',
    targetAudience: 'student' as 'student' | 'parent' | 'both',
    courseId: '',
    publishAt: '',
    expireAt: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const universityId = localStorage.getItem('university_id') || '';
  const collegeId = localStorage.getItem('college_id') || '';
  const departmentId = localStorage.getItem('department_id') || '';
  const expireMinDateTime =
    noticeForm.publishAt && noticeForm.publishAt > todayDateTime
      ? noticeForm.publishAt
      : todayDateTime;

  useEffect(() => {
    fetchNotices();
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setCoursesLoading(true);
    try {
      const result = await getCoursesByDepartment(departmentId, true);
      if (result.success && result.courses) {
        setCourses(result.courses);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
    setCoursesLoading(false);
  };

  const fetchNotices = async () => {
    console.log(successMessage);
    try {
      setLoading(true);
      setError(null);

      const result = await getAllNotices({
        universityId,
        collegeId,
        departmentId,
      });

      if (result.success && result.data) {
        setNotices(result.data.data || []);
      } else {
        // Only set error if it's not a "not found" message
        if (result.error && !result.error.toLowerCase().includes('not found')) {
          setError(result.error);
        } else {
          setNotices([]);
        }
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('Error fetching notices:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <>
      {showCreateNoticeModal && (
        <div className="fixed inset-0 z-50 p-4 flex items-center justify-center bg-black/50 dark:bg-black/80 backdrop-blur-sm">
          <div className=" w-full max-w-lg rounded-2xl shadow-2xl bg-white dark:bg-[#050815] border border-gray-200 dark:border-white/5">

            {/* Modal header */}
            <div className="px-8 pt-6 pb-4 flex items-center justify-between border-b border-gray-200 dark:border-white/5">
              <div>
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">
                  Create Notice
                </h3>
                <p className="text-xs mt-1 text-gray-500 dark:text-gray-400">
                  Share important updates with students and parents in your department.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateNoticeModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-colors bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
                aria-label="Close"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form
              className="px-8 pb-6 pt-4 space-y-5"
              onSubmit={async (e) => {
                e.preventDefault();

                // Validate course selection
                if (!noticeForm.courseId.trim()) {
                  setSuccessMessage('Please select a course');
                  return;
                }

                setNoticeLoading(true);

                const hodId = localStorage.getItem('user_id');

                if (!hodId) {
                  setSuccessMessage('HOD profile not found. Please login again.');
                  setNoticeLoading(false);
                  return;
                }

                const result = await createNotice({
                  title: noticeForm.title,
                  message: noticeForm.message,
                  targetAudience: noticeForm.targetAudience,
                  courseId: noticeForm.courseId,
                  departmentId: departmentId,
                  universityId: universityId,
                  collegeId: collegeId,
                  createdById: hodId,
                  createdByRole: 'hod',
                  publishAt: noticeForm.publishAt || null,
                  expireAt: noticeForm.expireAt || null,
                });

                if (result.success) {
                  setSuccessMessage('Notice published successfully!');

                  setNoticeForm({
                    title: '',
                    message: '',
                    targetAudience: 'student',
                    courseId: '',
                    publishAt: '',
                    expireAt: '',
                  });
                } else {
                  setSuccessMessage(result.error || 'Failed to publish notice');
                }

                setNoticeLoading(false);
                setShowCreateNoticeModal(false);
              }}
            >

              {/* Title */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notice Title <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={noticeForm.title}
                  onChange={(e) =>
                    setNoticeForm({ ...noticeForm, title: e.target.value })
                  }
                  placeholder="Eg. Midterm Exam Schedule Update"
                  className="
              w-full px-4 py-2.5 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              placeholder-gray-400
              focus:outline-none focus:ring-2 focus:ring-purple-500
            "
                />
              </div>

              {/* Message */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notice Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={noticeForm.message}
                  onChange={(e) =>
                    setNoticeForm({ ...noticeForm, message: e.target.value })
                  }
                  placeholder="Write a clear message with date, time, and any important instructions…"
                  className="
                  w-full px-4 py-2.5 rounded-xl resize-none
                  bg-white dark:bg-white/5
                  border border-gray-300 dark:border-white/10
                  text-gray-900 dark:text-white
                  placeholder-gray-400
                  focus:outline-none focus:ring-2 focus:ring-purple-500
                  "
                />
              </div>

              {/* Audience */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Target Audience
                </label>
                <select
                  value={noticeForm.targetAudience}
                  onChange={(e) =>
                    setNoticeForm({
                      ...noticeForm,
                      targetAudience: e.target.value as 'student' | 'parent' | 'both',
                    })
                  }
                  className="
                  w-full px-4 py-2.5 rounded-xl
                  bg-white dark:bg-white/5
                  border border-gray-300 dark:border-white/10
                  text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-purple-500
                "
                >
                  <option value="student">Students Only</option>
                  <option value="parent">Parents Only</option>
                  <option value="both">Students & Parents</option>
                  <option value="everyone">Everyone</option>
                </select>
              </div>

              {/* Course Selection */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Course <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={noticeForm.courseId}
                  onChange={(e) =>
                    setNoticeForm({
                      ...noticeForm,
                      courseId: e.target.value,
                    })
                  }
                  className="
                  w-full px-4 py-2.5 rounded-xl
                  bg-white dark:bg-white/5
                  border border-gray-300 dark:border-white/10
                  text-gray-900 dark:text-white
                  focus:outline-none focus:ring-2 focus:ring-purple-500
                "
                >
                  <option value="">Select a Course</option>
                  {coursesLoading ? (
                    <option>Loading courses...</option>
                  ) : courses.length === 0 ? (
                    <option>No courses available</option>
                  ) : (
                    courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.code} - {course.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Publish / Expiry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Publish At
                  </label>
                  <input
                    type="datetime-local"
                    value={noticeForm.publishAt}
                    min={todayDateTime}
                    onChange={(e) =>
                      setNoticeForm({ ...noticeForm, publishAt: e.target.value })
                    }
                    className="
                    w-full px-4 py-2.5 rounded-xl
                    bg-white dark:bg-white/5
                    border border-gray-300 dark:border-white/10
                    text-gray-900 dark:text-white
                    focus:outline-none focus:ring-2 focus:ring-purple-500
                  "
                  />

                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Expire At
                  </label>
                  <input
                    type="datetime-local"
                    value={noticeForm.expireAt}
                    min={expireMinDateTime}
                    onChange={(e) =>
                      setNoticeForm({ ...noticeForm, expireAt: e.target.value })
                    }
                    className="
                    w-full px-4 py-2.5 rounded-xl
                    bg-white dark:bg-white/5
                    border border-gray-300 dark:border-white/10
                    text-gray-900 dark:text-white
                    focus:outline-none focus:ring-2 focus:ring-purple-500
                  "
                  />


                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-3">
                <button
                  type="submit"
                  disabled={noticeLoading}
                  className="
                  flex-1 px-4 py-2.5 rounded-xl text-sm font-medium
                  bg-gradient-to-r from-purple-600 to-indigo-600
                  !text-white hover:shadow-lg hover:shadow-purple-500/30
                  transition-all disabled:opacity-60 disabled:cursor-not-allowed
                "
                >
                  {noticeLoading ? 'Publishing...' : 'Publish Notice'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreateNoticeModal(false)}
                  className="
                  px-4 py-2.5 rounded-xl text-sm font-medium transition-all
                  bg-gray-100 hover:bg-gray-200 text-gray-800
                  dark:bg-white/5 dark:hover:bg-white/10 dark:text-gray-200
                "
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Notices</h1>
            <p className="text-gray-600 dark:text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>
              View all notices for your department
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowCreateNoticeModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              📢 Create Notice
            </button>
            <button
              onClick={fetchNotices}
              disabled={loading}
              className="px-6 py-3 bg-white/5 dark:bg-white/5 hover:bg-white/10 dark:hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 border border-gray-200 dark:border-white/10 text-gray-700 dark:text-white disabled:opacity-50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Stats Card */}
        {!loading && !error && (
          <div className="relative z-10 glass-effect rounded-xl p-6 border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 animate-fade-in">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Notices</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{notices.length}</p>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="relative z-10">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-500 mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading notices...</p>
            </div>
          ) : error ? (
            <div className="glass-effect rounded-xl p-6 border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/10 animate-fade-in">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h3 className="font-semibold text-red-800 dark:text-red-300 mb-1">Error Loading Notices</h3>
                  <p className="text-red-700 dark:text-red-400">{error}</p>
                </div>
              </div>
            </div>
          ) : notices.length === 0 ? (
            <div className="glass-effect rounded-xl p-12 border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-center animate-fade-in">
              <div className="w-20 h-20 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center mx-auto mb-4 opacity-50">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Notices Found</h3>
              <p className="text-gray-600 dark:text-gray-400">There are currently no notices available for your department.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {notices.map((notice, index) => (
                <div
                  key={notice.id}
                  className="glass-effect rounded-xl p-6 border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-purple-500/50 dark:hover:border-purple-500/50 transition-all duration-300 animate-bounce-in group"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">{notice.title}</h3>
                        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{notice.message}</p>
                      </div>
                    </div>
                    <span
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 ml-4 ${notice.isActive
                        ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-500/30'
                        : 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-400 border border-gray-200 dark:border-gray-500/30'
                        }`}
                    >
                      {notice.isActive ? '● Active' : '○ Inactive'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-6 text-sm pt-4 border-t border-gray-200 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className="text-gray-600 dark:text-gray-400">Audience:</span>
                      <span className="font-medium text-gray-900 dark:text-white capitalize">{notice.targetAudience}</span>
                    </div>
                    {notice.publishAt && (
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-cyan-600 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-gray-600 dark:text-gray-400">Published:</span>
                        <span className="font-medium text-gray-900 dark:text-white">{formatDate(notice.publishAt)}</span>
                      </div>
                    )}
                    {notice.expireAt && (
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-gray-600 dark:text-gray-400">Expires:</span>
                        <span className="font-medium text-gray-900 dark:text-white">{formatDate(notice.expireAt)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Notices;
