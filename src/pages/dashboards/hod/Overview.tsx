import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPendingApprovals, approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { getSubjectsByDepartment, createSubject } from '../../../api/organizationApi';
import { getCoursesByDepartment } from '../../../api/courseApi';
import { getUsersByRole } from '../../../api/userApi';
import {
  FacultyIcon, StudentIcon, BookIcon, PendingIcon,
  BarChartIcon, CheckCircleIcon
} from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { createNotice } from '../../../api/notice';


const HODOverview = () => {
  const navigate = useNavigate();
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateSubjectModal, setShowCreateSubjectModal] = useState(false);
  const [showFacultyModal, setShowFacultyModal] = useState(false);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; } | null>(null);
  const [subjectFormData, setSubjectFormData] = useState({
    code: '',
    name: '',
    description: '',
    credits: '',
    year: '',
    semester: '',
    division: '',
    customDivisions: '',
    courseId: ''
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [availableSemesters, setAvailableSemesters] = useState<{ value: string; label: string }[]>([]);
  const [stats, setStats] = useState({
    faculty: 0,
    students: 0,
    courses: 0,
    pendingApprovals: 0
  });
  const todayDateTime = new Date().toISOString().slice(0, 16);
  const departmentId = localStorage.getItem('department_id') || '';
  const collegeId = localStorage.getItem('college_id') || '';
  const universityId = localStorage.getItem('university_id') || '';
  const [showCreateNoticeModal, setShowCreateNoticeModal] = useState(false);
  const [noticeLoading, setNoticeLoading] = useState(false);

  const [noticeForm, setNoticeForm] = useState({
    title: '',
    message: '',
    targetAudience: 'student' as 'student' | 'parent' | 'both',
    courseId: '',
    publishAt: '',
    expireAt: '',
  });
  const [courses, setCourses] = useState<any[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  
  const expireMinDateTime =
    noticeForm.publishAt && noticeForm.publishAt > todayDateTime
      ? noticeForm.publishAt
      : todayDateTime;

  // Update available semesters when year changes
  useEffect(() => {
    if (subjectFormData.year) {
      const yearNum = parseInt(subjectFormData.year);
      const semesterStart = (yearNum - 1) * 2 + 1;
      const semesterEnd = yearNum * 2;
      
      setAvailableSemesters([
        { value: semesterStart.toString(), label: `Semester ${semesterStart}` },
        { value: semesterEnd.toString(), label: `Semester ${semesterEnd}` }
      ]);
      
      // Reset semester if it's not in the new range
      if (subjectFormData.semester) {
        const currentSem = parseInt(subjectFormData.semester);
        if (currentSem < semesterStart || currentSem > semesterEnd) {
          setSubjectFormData(prev => ({ ...prev, semester: '' }));
        }
      }
    } else {
      setAvailableSemesters([]);
      setSubjectFormData(prev => ({ ...prev, semester: '' }));
    }
  }, [subjectFormData.year, subjectFormData.semester]);


  useEffect(() => {
    fetchAllData();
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

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchPendingApprovals(),
      fetchStats()
    ]);
    setLoading(false);
  };

  const fetchPendingApprovals = async () => {
    const result = await getPendingApprovals();
    if (result.success && result.data) {
      const approvals = (result.data as any).pendingApprovals || [];
      setPendingApprovals(approvals);
      setStats(prev => ({ ...prev, pendingApprovals: approvals.length || 0 }));
    }
  };

  const fetchStats = async () => {
    try {
      console.log('Fetching stats with departmentId:', departmentId);

      const [facultyRes, studentsRes, subjectsRes] = await Promise.all([
        getUsersByRole('faculty'),
        getUsersByRole('student'),
        getSubjectsByDepartment(departmentId),
      ]);

      console.log('Faculty response:', facultyRes);
      console.log('Students response:', studentsRes);
      console.log('Subjects response:', subjectsRes);

      const deptFaculty = facultyRes.data?.filter(f => f.departmentId === departmentId) || [];
      const deptStudents = studentsRes.data?.filter(s => s.departmentId === departmentId) || [];

      console.log('Filtered faculty:', deptFaculty);
      console.log('Filtered students:', deptStudents);

      setFacultyList(deptFaculty);
      setStudentsList(deptStudents);

      setStats(prev => ({
        ...prev,
        faculty: deptFaculty.length,
        students: deptStudents.length,
        courses: subjectsRes.subjects?.length || 0,
      }));
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleApprove = async (userId: string) => {
    const result = await approveUser(userId);
    if (result.success) fetchPendingApprovals();
  };

  const handleReject = async (userId: string) => {
    const result = await rejectUser(userId);
    if (result.success) fetchPendingApprovals();
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate course selection
    if (!subjectFormData.courseId.trim()) {
      setToast({ message: "Please select a course", type: "error" });
      setCreateLoading(false);
      return;
    }
    
    setCreateLoading(true);

    // Parse custom divisions - split by comma OR treat each character as separate division
    const customDivs: string[] = [];
    if (subjectFormData.customDivisions.trim()) {
      const parts = subjectFormData.customDivisions.split(',').map(d => d.trim());
      parts.forEach(part => {
        if (part.length === 1) {
          // Single character - add as is
          customDivs.push(part.toUpperCase());
        } else if (part.length > 1) {
          // Multiple characters without comma - split into individual characters
          part.split('').forEach(char => {
            const trimmed = char.trim().toUpperCase();
            if (trimmed) customDivs.push(trimmed);
          });
        }
      });
    }
    
    const allDivisions = subjectFormData.division 
      ? [subjectFormData.division, ...customDivs]
      : customDivs;
    
    const divisionsString = allDivisions.length > 0 ? allDivisions.join(',') : undefined;

    const result = await createSubject({
      code: subjectFormData.code,
      name: subjectFormData.name,
      description: subjectFormData.description,
      credits: subjectFormData.credits ? parseInt(subjectFormData.credits) : undefined,
      year: subjectFormData.year ? parseInt(subjectFormData.year) : undefined,
      semester: subjectFormData.semester || undefined,
      division: divisionsString,
      courseId: subjectFormData.courseId,
      universityId,
      collegeId,
      departmentId
    });

    if (result.success) {
      setToast({ message: "Subject created successfully!", type: "success" });
      setShowCreateSubjectModal(false);
      setSubjectFormData({ code: '', name: '', description: '', credits: '', year: '', semester: '', division: '', customDivisions: '', courseId: '' });
      fetchStats();
    } else {
       setToast({
          message: result.error || "Failed to create subject",
          type: "error",
        });  
      setShowSuccessModal(true);
    }

    setCreateLoading(false);    setCreateLoading(false);
  };

  return (
    <>
      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">Success!</h3>
            <p className="text-gray-300 mb-6">{successMessage}</p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Faculty List Modal */}
      {showFacultyModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl animate-scaleIn max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <FacultyIcon className="w-6 h-6 text-white" />
                </div>
                Faculty Members ({facultyList.length})
              </h3>
              <button
                onClick={() => setShowFacultyModal(false)}
                className="text-gray-400 hover:text-white transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3">
              {facultyList.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No faculty members found</p>
              ) : (
                facultyList.map((faculty, i) => (
                  <div key={faculty.id} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-blue-500/30 transition-all" style={{ animationDelay: `${i * 0.05}s` }}>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center font-bold text-white">
                        {faculty.fullname.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-white">{faculty.fullname}</h4>
                        <p className="text-sm text-gray-400">{faculty.email}</p>
                        <p className="text-xs text-gray-500 mt-1">{faculty.mobileNumber}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${faculty.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {faculty.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Students List Modal */}
      {showStudentsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl animate-scaleIn max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <StudentIcon className="w-6 h-6 text-white" />
                </div>
                Students ({studentsList.length})
              </h3>
              <button
                onClick={() => setShowStudentsModal(false)}
                className="text-gray-400 hover:text-white transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3">
              {studentsList.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No students found</p>
              ) : (
                studentsList.map((student, i) => (
                  <div key={student.id} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all" style={{ animationDelay: `${i * 0.05}s` }}>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center font-bold text-white">
                        {student.fullname.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-white">{student.fullname}</h4>
                        <p className="text-sm text-gray-400">{student.email}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-xs text-gray-500">{student.mobileNumber}</p>
                          {student.year && <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded">Year {student.year}</span>}
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${student.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {student.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Subject Modal */}
   {showCreateSubjectModal && (
  <div
    className="
      fixed inset-0 z-50 flex items-center justify-center p-4
      bg-black/50 dark:bg-black/80 backdrop-blur-sm
      animate-fadeIn
    "
  >
    <div
      className="
        w-full max-w-md max-h-[90vh] overflow-y-auto
        p-6 sm:p-8 rounded-2xl shadow-2xl animate-scaleIn
        bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black
        border border-gray-200 dark:border-gray-800
      "
    >
      <h3 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
        Create New Subject
      </h3>

      <form onSubmit={handleCreateSubject} className="space-y-4">

        {/* Subject Code */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Subject Code *
          </label>
          <input
            type="text"
            required
            value={subjectFormData.code}
            onChange={(e) =>
              setSubjectFormData({ ...subjectFormData, code: e.target.value })
            }
            placeholder="e.g., CS101"
            className="
              w-full px-4 py-2 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              placeholder-gray-400
              focus:outline-none focus:border-purple-500
            "
          />
        </div>

        {/* Subject Name */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Subject Name *
          </label>
          <input
            type="text"
            required
            value={subjectFormData.name}
            onChange={(e) =>
              setSubjectFormData({ ...subjectFormData, name: e.target.value })
            }
            placeholder="e.g., Data Structures"
            className="
              w-full px-4 py-2 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              placeholder-gray-400
              focus:outline-none focus:border-purple-500
            "
          />
        </div>

        {/* Course Selection */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Course *
          </label>
          <select
            required
            value={subjectFormData.courseId}
            onChange={(e) =>
              setSubjectFormData({ ...subjectFormData, courseId: e.target.value })
            }
            className="
              w-full px-4 py-2 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              focus:outline-none focus:border-purple-500
            "
          >
            <option value="" className="bg-white dark:bg-gray-800">Select Course</option>
            {coursesLoading ? (
              <option className="bg-white dark:bg-gray-800">Loading courses...</option>
            ) : courses.length === 0 ? (
              <option className="bg-white dark:bg-gray-800">No courses available</option>
            ) : (
              courses.map((course) => (
                <option key={course.id} value={course.id} className="bg-white dark:bg-gray-800">
                  {course.name} ({course.code})
                </option>
              ))
            )}
          </select>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Select a course for this subject
          </p>
        </div>

        {/* Credits */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Credits
          </label>
          <input
            type="number"
            min="1"
            max="10"
            value={subjectFormData.credits}
            onChange={(e) =>
              setSubjectFormData({ ...subjectFormData, credits: e.target.value })
            }
            placeholder="e.g., 4"
            className="
              w-full px-4 py-2 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              placeholder-gray-400
              focus:outline-none focus:border-purple-500
            "
          />
        </div>

        {/* Year & Semester */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              Year
            </label>
            <select
              value={subjectFormData.year}
              onChange={(e) =>
                setSubjectFormData({ ...subjectFormData, year: e.target.value })
              }
              className="
                w-full px-4 py-2 rounded-xl
                bg-white dark:bg-white/5
                border border-gray-300 dark:border-white/10
                text-gray-900 dark:text-white
                focus:outline-none focus:border-purple-500
              "
            >
              <option value="" className="bg-white dark:bg-gray-800">Select Year</option>
              <option value="1" className="bg-white dark:bg-gray-800">Year 1</option>
              <option value="2" className="bg-white dark:bg-gray-800">Year 2</option>
              <option value="3" className="bg-white dark:bg-gray-800">Year 3</option>
              <option value="4" className="bg-white dark:bg-gray-800">Year 4</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              Semester
            </label>
            <select
              value={subjectFormData.semester}
              onChange={(e) =>
                setSubjectFormData({ ...subjectFormData, semester: e.target.value })
              }
              disabled={!subjectFormData.year}
              className="
                w-full px-4 py-2 rounded-xl
                bg-white dark:bg-white/5
                border border-gray-300 dark:border-white/10
                text-gray-900 dark:text-white
                focus:outline-none focus:border-purple-500
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              <option value="" className="bg-white dark:bg-gray-800">
                {subjectFormData.year ? 'Select Semester' : 'Select year first'}
              </option>
              {availableSemesters.map((sem) => (
                <option key={sem.value} value={sem.value} className="bg-white dark:bg-gray-800">
                  {sem.label}
                </option>
              ))}
            </select>
            {subjectFormData.year && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Year {subjectFormData.year} → Sem {availableSemesters.map(s => s.value).join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* Division */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Division
          </label>
          <select
            value={subjectFormData.division || 'A'}
            onChange={(e) =>
              setSubjectFormData({ ...subjectFormData, division: e.target.value })
            }
            className="
              w-full px-4 py-2 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              focus:outline-none focus:border-purple-500
            "
          >
            <option value="A" className="bg-white dark:bg-gray-800">A</option>
            <option value="B" className="bg-white dark:bg-gray-800">B</option>
            <option value="C" className="bg-white dark:bg-gray-800">C</option>
            <option value="D" className="bg-white dark:bg-gray-800">D</option>
            <option value="E" className="bg-white dark:bg-gray-800">E</option>
            <option value="F" className="bg-white dark:bg-gray-800">F</option>
            <option value="G" className="bg-white dark:bg-gray-800">G</option>
          </select>
        </div>

        {/* Additional Divisions */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Additional Divisions
          </label>
          <input
            type="text"
            value={subjectFormData.customDivisions}
            onChange={(e) =>
              setSubjectFormData({ ...subjectFormData, customDivisions: e.target.value })
            }
            className="
              w-full px-4 py-2 rounded-xl
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              placeholder-gray-400
              focus:outline-none focus:border-purple-500
            "
            placeholder="e.g., HIJ or H,I,J or H, Special Batch"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Type divisions together (HIJ) or separated by commas (H,I,J). Each character becomes a division.
          </p>
          {(() => {
            const customDivs: string[] = [];
            if (subjectFormData.customDivisions.trim()) {
              const parts = subjectFormData.customDivisions.split(',').map(d => d.trim());
              parts.forEach(part => {
                if (part.length === 1) {
                  customDivs.push(part.toUpperCase());
                } else if (part.length > 1) {
                  part.split('').forEach(char => {
                    const trimmed = char.trim().toUpperCase();
                    if (trimmed) customDivs.push(trimmed);
                  });
                }
              });
            }
            const allDivisions = subjectFormData.division 
              ? [subjectFormData.division, ...customDivs]
              : customDivs;
            return allDivisions.length > 0 ? (
              <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  <strong>All divisions ({allDivisions.length}):</strong> {allDivisions.join(', ')}
                </p>
              </div>
            ) : null;
          })()}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Description
          </label>
          <textarea
            rows={3}
            value={subjectFormData.description}
            onChange={(e) =>
              setSubjectFormData({
                ...subjectFormData,
                description: e.target.value,
              })
            }
            placeholder="Subject description"
            className="
              w-full px-4 py-2 rounded-xl resize-none
              bg-white dark:bg-white/5
              border border-gray-300 dark:border-white/10
              text-gray-900 dark:text-white
              placeholder-gray-400
              focus:outline-none focus:border-purple-500
            "
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            type="submit"
            disabled={createLoading}
            className="
              flex-1 px-4 py-2 rounded-xl text-white
              bg-gradient-to-r from-purple-600 to-cyan-600
              hover:shadow-lg transition-all
              disabled:opacity-50
            "
          >
            {createLoading ? 'Creating...' : 'Create Subject'}
          </button>

          <button
            type="button"
            onClick={() => setShowCreateSubjectModal(false)}
            className="
              px-4 py-2 rounded-xl transition-all
              bg-gray-100 hover:bg-gray-200 text-gray-800
              dark:bg-white/5 dark:hover:bg-white/10 dark:text-white
            "
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
)}



      {showCreateNoticeModal && (
        <div className="
    fixed inset-0 z-50 p-4 flex items-center justify-center
    bg-black/50 dark:bg-black/80 backdrop-blur-sm
  ">
          <div className="
      w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl
      bg-white dark:bg-[#050815]
      border border-gray-200 dark:border-white/5
    ">

            {/* Modal header */}
            <div className="
        px-8 pt-6 pb-4 flex items-center justify-between
        border-b border-gray-200 dark:border-white/5
      ">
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
                className="
            w-8 h-8 rounded-full flex items-center justify-center transition-colors
            bg-gray-100 hover:bg-gray-200
            dark:bg-white/5 dark:hover:bg-white/10
            text-gray-500 hover:text-gray-800
            dark:text-gray-400 dark:hover:text-white
          "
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
                  setToast({ message: "Please select a course", type: "error" });
                  return;
                }
                
                setNoticeLoading(true);

                const hodId = localStorage.getItem('user_id');

                if (!hodId) {
                  setSuccessMessage('HOD profile not found. Please login again.');
                  setShowSuccessModal(true);
                  setNoticeLoading(false);
                  return;
                }

                const result = await createNotice({
                  title: noticeForm.title,
                  message: noticeForm.message,
                  targetAudience: noticeForm.targetAudience,
                  departmentId,
                  universityId,
                  collegeId,
                  courseId: noticeForm.courseId,
                  createdById: hodId,
                  createdByRole: 'hod',
                  publishAt: noticeForm.publishAt || null,
                  expireAt: noticeForm.expireAt || null,
                });

                if (result.success) {
                       setToast({ message: "Notice created successfully", type: "success" });

                

                  setNoticeForm({
                    title: '',
                    message: '',
                    targetAudience: 'student',
                    courseId: '',
                    publishAt: '',
                    expireAt: '',
                  });
                } else {
                  setToast({
          message: result.error || "Failed to create notice",
          type: "error",
        });  
                  setShowSuccessModal(true);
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
                </select>
              </div>

              {/* Course Selection */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Course *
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
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Leave empty to send to all courses, or select a specific course to send only to students of that course.
                </p>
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
              text-white hover:shadow-lg hover:shadow-purple-500/30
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

        {/* Header with Create Button */}
        <div className="flex items-center justify-between relative z-10 gap-4">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">HOD Dashboard</h2>
            <p className="text-gray-400">Manage your department and subjects</p>
          </div>

          <div className="flex gap-3">
            {/* Create Notice */}

            <button
              onClick={() => setShowCreateNoticeModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              📢 Create Notice
            </button>

            {/* Create Subject */}
            <button
              onClick={() => setShowCreateSubjectModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              ➕ Create Subject
            </button>
          </div>
        </div>


        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          {[
            { title: 'Total Faculty', value: stats.faculty, Icon: FacultyIcon, gradient: 'from-blue-500 to-cyan-500', onClick: () => navigate('/dashboard/faculty'), hasClick: true },
            { title: 'Total Students', value: stats.students, Icon: StudentIcon, gradient: 'from-purple-500 to-pink-500', onClick: () => navigate('/dashboard/students'), hasClick: true },
            { title: 'Active Subjects', value: stats.courses, Icon: BookIcon, gradient: 'from-orange-500 to-red-500', onClick: () => navigate('/dashboard/courses'), hasClick: true },
            { title: 'Pending Approvals', value: stats.pendingApprovals, Icon: PendingIcon, gradient: 'from-yellow-500 to-orange-500', onClick: () => navigate('/dashboard/approvals'), hasClick: true },
          ].map((stat, index) => (
            <div
              key={stat.title}
              onClick={stat.onClick}
              className={`glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 hover:scale-105 transition-all duration-500 hover:shadow-2xl animate-fade-in cursor-pointer`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg mb-4 animate-float-up-down`}>
                <stat.Icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white">{loading ? '...' : stat.value}</p>
              <p className="text-xs text-purple-400 mt-2">Click to view details</p>
            </div>
          ))}
        </div>

        {/* Faculty & Students Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-flip-in">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <FacultyIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Faculty Overview</span>
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-gray-400 text-sm">Department faculty members</p>
                <span className="text-2xl font-bold text-white">{stats.faculty}</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Active Faculty</span>
                  <span className="text-green-400 font-semibold">{facultyList.filter(f => f.isActive).length}</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full animate-expandWidth"
                    style={{ width: stats.faculty > 0 ? `${(facultyList.filter(f => f.isActive).length / stats.faculty) * 100}%` : '0%' }}
                  ></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Inactive Faculty</span>
                  <span className="text-red-400 font-semibold">{facultyList.filter(f => !f.isActive).length}</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-600 to-orange-600 rounded-full animate-expandWidth"
                    style={{ width: stats.faculty > 0 ? `${(facultyList.filter(f => !f.isActive).length / stats.faculty) * 100}%` : '0%' }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-flip-in particle-bg" style={{ animationDelay: '0.2s' }}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <BarChartIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Year-wise Distribution</span>
            </h3>
            <div className="h-64 flex items-end justify-between gap-2">
              {[{ year: '1st', count: 95 }, { year: '2nd', count: 85 }, { year: '3rd', count: 75 }, { year: '4th', count: 65 }].map((data, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div className="text-xs text-gray-400 font-semibold">{Math.round(data.count * (stats.students / 320))}</div>
                  <div className="w-full bg-gradient-to-t from-purple-600 to-cyan-600 rounded-t-lg animate-growUp" style={{ height: `${data.count}%`, animationDelay: `${i * 0.1}s` }}></div>
                  <span className="text-xs text-gray-500">{data.year}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <CheckCircleIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Pending Approvals ({pendingApprovals.length})</span>
            </h3>
            <button onClick={fetchPendingApprovals} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all">Refresh</button>
          </div>

          {loading ? (
            <div className="text-center py-12"><div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div><p className="text-gray-400">Loading...</p></div>
          ) : pendingApprovals.length === 0 ? (
            <div className="text-center py-12"><div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4"><svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg></div><p className="text-gray-400">No pending approvals</p></div>
          ) : (
            <div className="space-y-4">
              {pendingApprovals.slice(0, 3).map((user, i) => (
                <div key={user.id} className="bg-white/5 rounded-xl p-4 border border-white/10 flex items-center justify-between animate-slideInUp" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center font-bold">{user.fullname.charAt(0)}</div>
                    <div>
                      <h4 className="font-semibold text-white">{user.fullname}</h4>
                      <p className="text-sm text-gray-400">{user.email}</p>
                      <span className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-lg mt-1 inline-block">{user.role.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleApprove(user.id)} className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-xl transition-all">Approve</button>
                    <button onClick={() => handleReject(user.id)} className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-xl transition-all">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Study Material Modal */}
      {/* {showUploadModal && (
        <UploadStudyMaterialModal
          subjects={subjectsList}
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => {
            setShowUploadModal(false);
            setToast({ message: 'Study material uploaded successfully!', type: 'success' });
            fetchStats(); // Refresh data
          }}
        />
      )} */}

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

export default HODOverview;
