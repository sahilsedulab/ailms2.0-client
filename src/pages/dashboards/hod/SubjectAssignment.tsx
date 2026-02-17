import { useEffect, useState } from 'react';
import { 
  getSubjectsByDepartment, 
  allocateSubjectsToFaculty, 
  removeSubjectsFromFaculty, 
  getAllFacultySubjects,
  getCrossDepartmentFaculty,
  allocateCrossDepartmentSubjects,
  getSubjectFaculty
} from '../../../api/organizationApi';
import { getCoursesByDepartment } from '../../../api/courseApi';
import type { User } from '../../../api/userApi';
import type { Subject } from '../../../api/organizationApi';
import type { Course } from '../../../api/courseApi';
import { FacultyIcon, BookIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';

interface FacultyWithSubjects extends User {
  subjects?: Subject[];
  departmentName?: string;
  courseId?: string;
}

const SubjectAssignment = () => {
  const [faculty, setFaculty] = useState<FacultyWithSubjects[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [crossDepartmentFaculty, setCrossDepartmentFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyWithSubjects | null>(null);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCrossDepModal, setShowCrossDepModal] = useState(false);
  const [showSubjectFacultyModal, setShowSubjectFacultyModal] = useState(false);
  const [selectedSubjectForView, setSelectedSubjectForView] = useState<Subject | null>(null);
  const [subjectFacultyList, setSubjectFacultyList] = useState<any[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [subjectFacultyLoading, setSubjectFacultyLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'department' | 'cross-department'>('department');
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [subjectToRemove, setSubjectToRemove] = useState<{ facultyId: string; subjectId: string; subjectName: string; facultyName: string } | null>(null);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');
  
  const departmentId = localStorage.getItem('department_id') || '';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log('Fetching subject assignment data...');
      
      // Fetch all data in parallel
      const [facultySubjectsResult, subjectsData, crossDepResult, coursesResult] = await Promise.all([
        getAllFacultySubjects(),
        getSubjectsByDepartment(departmentId),
        getCrossDepartmentFaculty(),
        getCoursesByDepartment(departmentId)
      ]);

      console.log('Faculty subjects result:', facultySubjectsResult);
      console.log('Subjects data:', subjectsData);
      console.log('Cross-department result:', crossDepResult);
      console.log('Courses result:', coursesResult);

      // Set department faculty with subjects
      if (facultySubjectsResult.success && facultySubjectsResult.faculty) {
        setFaculty(facultySubjectsResult.faculty);
      } else {
        console.warn('Failed to fetch faculty subjects:', facultySubjectsResult);
        setFaculty([]);
      }
      
      // Set subjects - getSubjectsByDepartment returns { subjects: [], pagination?: {} }
      if (subjectsData && subjectsData.subjects) {
        setSubjects(subjectsData.subjects);
      } else {
        console.warn('Invalid subjects data:', subjectsData);
        setSubjects([]);
      }

      // Set courses
      if (coursesResult.success && coursesResult.courses) {
        setCourses(coursesResult.courses);
      } else {
        console.warn('Failed to fetch courses:', coursesResult);
        setCourses([]);
      }
      
      // Set cross-department faculty
      if (crossDepResult.success && crossDepResult.faculty) {
        setCrossDepartmentFaculty(crossDepResult.faculty);
      } else {
        console.warn('Failed to fetch cross-department faculty:', crossDepResult);
        setCrossDepartmentFaculty([]);
        
        // Only show error toast if it's not the known database relation issue
        if (crossDepResult.error && !crossDepResult.error.includes('faculties')) {
          setToast({ 
            message: 'Cross-department faculty data unavailable', 
            type: 'info' 
          });
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setToast({ message: 'Failed to fetch data', type: 'error' });
      // Set safe defaults
      setFaculty([]);
      setSubjects([]);
      setCourses([]);
      setCrossDepartmentFaculty([]);
    }
    setLoading(false);
  };

  const handleAssignSubjects = async () => {
    if (!selectedFaculty || selectedSubjects.length === 0) {
      setToast({ message: 'Please select faculty and subjects', type: 'error' });
      return;
    }

    setAssignLoading(true);
    try {
      const result = await allocateSubjectsToFaculty(selectedFaculty.id, selectedSubjects);
      
      if (result.success) {
        setToast({ message: result.message || 'Subjects assigned successfully!', type: 'success' });
        setShowAssignModal(false);
        setSelectedFaculty(null);
        setSelectedSubjects([]);
        fetchData(); // Refresh data
      } else {
        setToast({ message: result.error || 'Failed to assign subjects', type: 'error' });
      }
    } catch (error) {
      console.error('Error assigning subjects:', error);
      setToast({ message: 'Failed to assign subjects', type: 'error' });
    }
    setAssignLoading(false);
  };

  const handleRemoveSubject = async (facultyId: string, subjectId: string) => {
    try {
      const result = await removeSubjectsFromFaculty(facultyId, [subjectId]);
      
      if (result.success) {
        setToast({ message: 'Subject removed successfully!', type: 'success' });
        setShowRemoveConfirm(false);
        setSubjectToRemove(null);
        fetchData(); // Refresh data
      } else {
        setToast({ message: result.error || 'Failed to remove subject', type: 'error' });
      }
    } catch (error) {
      console.error('Error removing subject:', error);
      setToast({ message: 'Failed to remove subject', type: 'error' });
    }
  };

  const confirmRemoveSubject = (facultyId: string, facultyName: string, subjectId: string, subjectName: string) => {
    setSubjectToRemove({ facultyId, subjectId, subjectName, facultyName });
    setShowRemoveConfirm(true);
  };

  const openAssignModal = (facultyMember: FacultyWithSubjects) => {
    setSelectedFaculty(facultyMember);
    setSelectedSubjects(facultyMember.subjects?.map(s => s.id) || []);
    setShowAssignModal(true);
  };

  const handleCrossDepartmentAssign = async () => {
    if (!selectedFaculty || selectedSubjects.length === 0) {
      setToast({ message: 'Please select faculty and subjects', type: 'error' });
      return;
    }

    setAssignLoading(true);
    try {
      const result = await allocateCrossDepartmentSubjects(selectedFaculty.id, selectedSubjects);
      
      if (result.success) {
        setToast({ message: result.message || 'Cross-department subjects assigned successfully!', type: 'success' });
        setShowCrossDepModal(false);
        setSelectedFaculty(null);
        setSelectedSubjects([]);
        fetchData();
      } else {
        setToast({ message: result.error || 'Failed to assign subjects', type: 'error' });
      }
    } catch (error) {
      console.error('Error assigning cross-department subjects:', error);
      setToast({ message: 'Failed to assign subjects', type: 'error' });
    }
    setAssignLoading(false);
  };

  const openCrossDepModal = (facultyMember: any) => {
    setSelectedFaculty(facultyMember);
    setSelectedSubjects([]);
    setShowCrossDepModal(true);
  };

  const viewSubjectFaculty = async (subject: Subject) => {
    if (!subject || !subject.id) {
      setToast({ message: 'Invalid subject selected', type: 'error' });
      return;
    }

    if (subjectFacultyLoading) {
      return; // Prevent multiple simultaneous requests
    }

    try {
      setSubjectFacultyLoading(true);
      const result = await getSubjectFaculty(subject.id);
      if (result.success) {
        setSubjectFacultyList(result.faculty || []);
        setSelectedSubjectForView(subject);
        setShowSubjectFacultyModal(true);
      } else {
        setToast({ message: result.error || 'Failed to fetch subject faculty', type: 'error' });
      }
    } catch (error) {
      console.error('Error fetching subject faculty:', error);
      setToast({ message: 'Failed to fetch subject faculty', type: 'error' });
    } finally {
      setSubjectFacultyLoading(false);
    }
  };

  const filteredFaculty = faculty.filter(member =>
    member.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group faculty by course
  const groupFacultyByCourse = () => {
    const grouped: { [courseId: string]: { courseName?: string; faculty: FacultyWithSubjects[] } } = {};
    
    filteredFaculty.forEach(member => {
      const courseId = member.courseId || 'unassigned';
      if (!grouped[courseId]) {
        // Find the course name from the courses array
        let courseName = 'Unassigned Course';
        if (member.courseId) {
          const course = courses.find(c => c.id === member.courseId);
          courseName = course ? course.name : `Course: ${member.courseId}`;
        }
        
        grouped[courseId] = { 
          courseName,
          faculty: [] 
        };
      }
      grouped[courseId].faculty.push(member);
    });
    
    return grouped;
  };

  // Group subjects by course
  const groupSubjectsByCourse = () => {
    const grouped: { [courseId: string]: { courseName?: string; subjects: Subject[] } } = {};
    
    subjects.forEach((subject: any) => {
      const courseId = subject.courseId || 'unassigned';
      if (!grouped[courseId]) {
        // Find the course name from the courses array
        let courseName = 'Unassigned Course';
        if (subject.courseId) {
          const course = courses.find(c => c.id === subject.courseId);
          courseName = course ? course.name : `Course: ${subject.courseId}`;
        }
        
        grouped[courseId] = { 
          courseName,
          subjects: [] 
        };
      }
      grouped[courseId].subjects.push(subject);
    });
    
    return grouped;
  };

  // Get subjects filtered by selected course
  const getFilteredSubjectsBySelectedCourse = () => {
    if (selectedCourseFilter === 'all') {
      return subjects;
    }
    return subjects.filter((subject: any) => (subject.courseId || 'unassigned') === selectedCourseFilter);
  };

  const totalAssignments = faculty.reduce((sum, f) => sum + (f.subjects?.length || 0), 0);
  const facultyWithSubjects = faculty.filter(f => (f.subjects?.length || 0) > 0).length;
  const crossDepAssignments = crossDepartmentFaculty.reduce((sum, f) => sum + (f.subjects?.length || 0), 0);

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      {/* Remove Subject Confirmation Modal */}
      {showRemoveConfirm && subjectToRemove && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black border-2 border-red-200 dark:border-red-500/30 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn">
            {/* Header with Icon */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-7 h-7 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Remove Subject?</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">This action cannot be undone</p>
              </div>
            </div>

            {/* Content Box */}
            <div className="bg-red-50 dark:bg-red-950/30 rounded-xl p-4 mb-6 border-2 border-red-100 dark:border-red-900/50">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Are you sure you want to remove{' '}
                <span className="font-bold text-red-700 dark:text-red-400">{subjectToRemove.subjectName}</span>
                {' '}from{' '}
                <span className="font-bold text-gray-900 dark:text-white">{subjectToRemove.facultyName}</span>?
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  handleRemoveSubject(subjectToRemove.facultyId, subjectToRemove.subjectId);
                }}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Yes, Remove
              </button>
              <button
                onClick={() => {
                  setShowRemoveConfirm(false);
                  setSubjectToRemove(null);
                }}
                className="flex-1 px-6 py-3 bg-gray-200 dark:bg-white/10 text-gray-800 dark:text-white font-semibold rounded-xl hover:bg-gray-300 dark:hover:bg-white/20 border-2 border-gray-300 dark:border-white/20 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Cross-Department Assignment Modal */}
      {showCrossDepModal && selectedFaculty && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl animate-scaleIn max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-white">Cross-Department Assignment</h3>
                <p className="text-gray-400">Faculty: {selectedFaculty.fullname} ({selectedFaculty.departmentName || 'Other Department'})</p>
              </div>
              <button
                onClick={() => setShowCrossDepModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <h4 className="text-lg font-semibold text-white">Select Your Department Subjects:</h4>
              <div className="space-y-4 max-h-60 overflow-y-auto">
                {Object.entries(groupSubjectsByCourse()).map(([courseId, courseData]) => (
                  <div key={courseId} className="space-y-2">
                    {/* Course Header */}
                    <div className="px-3 py-2 bg-gradient-to-r from-orange-600/20 to-red-600/20 rounded-lg border border-orange-500/30">
                      <h5 className="font-semibold text-white text-sm">
                        {courseData.courseName}
                      </h5>
                      <p className="text-xs text-gray-400">
                        {courseData.subjects.length} subject{courseData.subjects.length !== 1 ? 's' : ''}
                      </p>
                    </div>

                    {/* Subjects for this course */}
                    <div className="space-y-2 pl-2">
                      {courseData.subjects.map((subject) => (
                        <label
                          key={subject.id}
                          className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-all cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedSubjects.includes(subject.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSubjects([...selectedSubjects, subject.id]);
                              } else {
                                setSelectedSubjects(selectedSubjects.filter(id => id !== subject.id));
                              }
                            }}
                            className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                          />
                          <div className="flex-1">
                            <div className="font-medium text-white">{subject.name}</div>
                            <div className="text-sm text-gray-400">
                              Code: {subject.code} • {subject.credits || 'N/A'} credits
                              {subject.year && ` • Year ${subject.year}`}
                              {subject.semester && ` • Sem ${subject.semester}`}
                              {subject.division && ` • Div: ${subject.division}`}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleCrossDepartmentAssign}
                disabled={assignLoading || selectedSubjects.length === 0}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {assignLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Assigning...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4" />
                    </svg>
                    Assign Cross-Department ({selectedSubjects.length})
                  </>
                )}
              </button>
              <button
                onClick={() => setShowCrossDepModal(false)}
                className="px-6 py-3 bg-white/5 text-white rounded-xl hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subject Faculty Modal */}
      {showSubjectFacultyModal && selectedSubjectForView && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl animate-scaleIn max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-white">Faculty Teaching This Subject</h3>
                <p className="text-gray-400">{selectedSubjectForView.name} ({selectedSubjectForView.code})</p>
              </div>
              <button
                onClick={() => {
                  setShowSubjectFacultyModal(false);
                  setSelectedSubjectForView(null);
                  setSubjectFacultyList([]);
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              {subjectFacultyLoading ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-400">Loading faculty...</p>
                </div>
              ) : subjectFacultyList.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No faculty assigned to this subject</p>
              ) : (
                subjectFacultyList.map((faculty: any) => (
                  <div key={faculty.id} className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center font-bold text-white">
                        {faculty.fullname?.charAt(0) || '?'}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-white">{faculty.fullname || 'Unknown'}</h4>
                        <p className="text-sm text-gray-400">{faculty.email || 'No email'}</p>
                        <p className="text-xs text-gray-500">{faculty.departmentName || 'No department'}</p>
                      </div>
                      <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg">
                        {faculty.role?.toUpperCase() || 'FACULTY'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
     {showAssignModal && selectedFaculty && (
  <div className="fixed inset-0 
                  bg-black/50 dark:bg-black/80 
                  backdrop-blur-sm 
                  flex items-center justify-center 
                  z-50 p-4">

    <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black
                    border border-gray-200 dark:border-gray-800
                    rounded-2xl p-8 max-w-2xl w-full 
                    shadow-2xl 
                    max-h-[90vh] overflow-y-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
            Assign Subjects
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Faculty: {selectedFaculty.fullname}
          </p>
        </div>

        <button
          onClick={() => setShowAssignModal(false)}
          className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Subject Selection */}
      <div className="space-y-4 mb-6">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
          Select Subjects:
        </h4>

        <div className="space-y-4 max-h-60 overflow-y-auto">
          {Object.entries(groupSubjectsByCourse()).map(([courseId, courseData]) => (
            <div key={courseId} className="space-y-2">
              {/* Course Header */}
              <div className="px-3 py-2 bg-gradient-to-r from-purple-600/20 to-cyan-600/20 rounded-lg border border-purple-500/30">
                <h5 className="font-semibold text-gray-900 dark:text-white text-sm">
                  {courseData.courseName}
                </h5>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {courseData.subjects.length} subject{courseData.subjects.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Subjects for this course */}
              <div className="space-y-2 pl-2">
                {courseData.subjects.map((subject) => (
                  <label
                    key={subject.id}
                    className="flex items-center gap-3 p-3 
                               bg-gray-100 dark:bg-white/5
                               border border-gray-200 dark:border-white/10
                               rounded-xl 
                               hover:bg-gray-200 dark:hover:bg-white/10
                               transition-all cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedSubjects.includes(subject.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedSubjects([...selectedSubjects, subject.id]);
                        } else {
                          setSelectedSubjects(
                            selectedSubjects.filter(id => id !== subject.id)
                          );
                        }
                      }}
                      className="w-5 h-5 
                                 text-purple-600
                                 bg-white dark:bg-gray-700
                                 border-gray-300 dark:border-gray-600
                                 rounded focus:ring-purple-500"
                    />

                    <div className="flex-1">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {subject.name}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Code: {subject.code} • {subject.credits || 'N/A'} credits
                        {subject.year && ` • Year ${subject.year}`}
                        {subject.semester && ` • Sem ${subject.semester}`}
                        {subject.division && ` • Div: ${subject.division}`}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleAssignSubjects}
          disabled={assignLoading || selectedSubjects.length === 0}
          className="flex-1 px-6 py-3 
                     bg-gradient-to-r from-purple-600 to-cyan-600 
                     text-white 
                     rounded-xl 
                     hover:shadow-lg 
                     transition-all 
                     disabled:opacity-50 
                     flex items-center justify-center gap-2"
        >
          {assignLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Assigning...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Assign Subjects ({selectedSubjects.length})
            </>
          )}
        </button>

        <button
          onClick={() => setShowAssignModal(false)}
          className="px-6 py-3 
                     bg-gray-200 dark:bg-white/5
                     text-gray-800 dark:text-white
                     border border-gray-300 dark:border-white/10
                     rounded-xl 
                     hover:bg-gray-300 dark:hover:bg-white/10
                     transition-all"
        >
          Cancel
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
            <h2 className="text-4xl font-bold gradient-text mb-2">Subject Assignment</h2>
            <p className="text-gray-400">Manage subject assignments for faculty members</p>
          </div>
          <button
            onClick={fetchData}
            className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="glass-effect rounded-2xl p-2 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.1s' }}>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('department')}
              className={`flex-1 px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'department'
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <FacultyIcon className="w-5 h-5" />
              Department Faculty ({faculty.length})
            </button>
            <button
              onClick={() => setActiveTab('cross-department')}
              className={`flex-1 px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'cross-department'
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              Cross-Department ({crossDepartmentFaculty.length})
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <FacultyIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Faculty</h3>
                <p className="text-3xl font-bold text-white">{faculty.length}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">With Subjects</h3>
                <p className="text-3xl font-bold text-white">{facultyWithSubjects}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <BookIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Subjects</h3>
                <p className="text-3xl font-bold text-white">{subjects.length}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Dept. Assignments</h3>
                <p className="text-3xl font-bold text-white">{totalAssignments}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-orange-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Cross-Dept.</h3>
                <p className="text-3xl font-bold text-white">{crossDepAssignments}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
          <div className="relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search faculty by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
            />
          </div>
        </div>

        {/* Faculty List */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <FacultyIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">
                {activeTab === 'department' ? 'Department Faculty' : 'Cross-Department Faculty'}
              </span>
            </h3>
            
            {/* Subject List for Cross-Department Tab */}
            {activeTab === 'cross-department' && (
              <div className="flex gap-4 items-center flex-wrap">
                {/* Course Filter Dropdown */}
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-gray-400">Filter by course:</span>
                  <div className="relative">
                    <select
                      value={selectedCourseFilter}
                      onChange={(e) => setSelectedCourseFilter(e.target.value)}
                      className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-white text-sm hover:border-white/20 transition-all"
                    >
                      <option value="all">All Courses</option>
                      {Object.entries(groupSubjectsByCourse()).map(([courseId, courseData]) => (
                        <option key={courseId} value={courseId}>
                          {courseData.courseName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Subject Dropdown */}
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-gray-400">View by subject:</span>
                  <div className="relative">
                    <select
                      onChange={(e) => {
                        const selectedValue = e.target.value;
                        if (selectedValue && !subjectFacultyLoading) {
                          const subject = getFilteredSubjectsBySelectedCourse().find((s: any) => s.id === selectedValue);
                          if (subject) {
                            viewSubjectFaculty(subject);
                          } else {
                            setToast({ message: 'Subject not found', type: 'error' });
                          }
                        }
                        // Reset the select to default after selection
                        e.target.value = '';
                      }}
                      disabled={subjectFacultyLoading}
                      className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-white text-sm disabled:opacity-50 hover:border-white/20 transition-all"
                      defaultValue=""
                    >
                      <option value="">
                        {subjectFacultyLoading ? 'Loading...' : 'Select subject...'}
                      </option>
                      {Array.isArray(getFilteredSubjectsBySelectedCourse()) && getFilteredSubjectsBySelectedCourse().map((subject: any) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name} ({subject.code})
                        </option>
                      ))}
                    </select>
                    {subjectFacultyLoading && (
                      <div className="absolute right-2 top-1/2 -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading faculty and assignments...</p>
            </div>
          ) : (
            <>
              {/* Department Faculty Tab */}
              {activeTab === 'department' && (
                filteredFaculty.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FacultyIcon className="w-8 h-8 text-yellow-400" />
                    </div>
                    <p className="text-gray-400 text-lg mb-2">No faculty members found</p>
                    <p className="text-gray-500 text-sm">Try adjusting your search</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(groupFacultyByCourse()).map(([courseId, courseData], courseIdx) => (
                      <div key={courseId} className="glass-effect rounded-2xl border border-white/10 overflow-hidden animate-bounce-in" style={{ animationDelay: `${courseIdx * 0.1}s` }}>
                        {/* Course Header */}
                        <div className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 px-6 py-4 border-b border-white/10">
                          <h4 className="text-lg font-semibold text-white">{courseData.courseName}</h4>
                          <p className="text-sm text-gray-400">{courseData.faculty.length} faculty member{courseData.faculty.length !== 1 ? 's' : ''}</p>
                        </div>

                        {/* Faculty List for Course */}
                        <div className="p-6 space-y-4">
                          {courseData.faculty.map((member, idx) => (
                            <div
                              key={member.id}
                              className="glass-effect rounded-xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                              style={{ animationDelay: `${(courseIdx * 0.1) + (idx * 0.05)}s` }}
                            >
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0">
                                    {member.fullname.charAt(0).toUpperCase()}
                                  </div>
                                  
                                  <div>
                                    <div className="flex items-center gap-3 mb-1">
                                      <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{member.fullname}</h4>
                                      <span className="px-2 py-1 bg-yellow-500/20 text-yellow-300 rounded-md text-xs font-medium">
                                        {member.role?.toUpperCase() || 'FACULTY'}
                                      </span>
                                    </div>
                                    
                                    <div className="flex items-center gap-6 text-sm text-gray-400">
                                      <div className="flex items-center gap-1">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                        <span className="truncate">{member.email}</span>
                                      </div>
                                      
                                      <div className="flex items-center gap-1">
                                        <BookIcon className="w-4 h-4" />
                                        <span>{member.subjects?.length || 0} subjects assigned</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                
                                <button
                                  onClick={() => openAssignModal(member)}
                                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                  </svg>
                                  Assign Subjects
                                </button>
                              </div>

                              {/* Assigned Subjects */}
                              {member.subjects && member.subjects.length > 0 && (
                                <div className="border-t border-white/10 pt-4">
                                  <h5 className="text-sm font-medium text-gray-400 mb-3">Assigned Subjects:</h5>
                                  <div className="flex flex-wrap gap-2">
                                    {member.subjects.map((subject) => (
                                      <div
                                        key={subject.id}
                                        className="flex items-center gap-2 px-3 py-2 bg-purple-500/20 border border-purple-500/30 text-white rounded-lg text-sm hover:bg-purple-500/30 transition-all"
                                      >
                                        <span className="font-medium">{subject.name} ({subject.code})</span>
                                        <button
                                          onClick={() => confirmRemoveSubject(member.id, member.fullname, subject.id, subject.name)}
                                          className="text-red-400 hover:text-red-300 transition-colors ml-1"
                                          title="Remove subject"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {/* Cross-Department Faculty Tab */}
              {activeTab === 'cross-department' && (
                crossDepartmentFaculty.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </div>
                    <p className="text-gray-400 text-lg mb-2">No cross-department faculty found</p>
                    <p className="text-gray-500 text-sm">Faculty from other departments teaching your subjects will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {crossDepartmentFaculty.map((member) => {
                      try {
                        return (
                          <div
                            key={member.id || Math.random()}
                            className="glass-effect rounded-xl p-6 border border-white/10 hover:border-orange-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                            style={{ animationDelay: '0.1s' }}
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0">
                                  {(member.fullname || 'U').charAt(0).toUpperCase()}
                                </div>
                                
                                <div>
                                  <div className="flex items-center gap-3 mb-1">
                                    <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{member.fullname || 'Unknown Faculty'}</h4>
                                    <span className="px-2 py-1 bg-orange-500/20 text-orange-300 rounded-md text-xs font-medium">
                                      {member.role?.toUpperCase() || 'FACULTY'}
                                    </span>
                                  </div>
                                  
                                  <div className="flex items-center gap-6 text-sm text-gray-400">
                                    <div className="flex items-center gap-1">
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                      </svg>
                                      <span>{member.departmentName || 'Unknown Department'}</span>
                                    </div>
                                    
                                    <div className="flex items-center gap-1">
                                      <BookIcon className="w-4 h-4" />
                                      <span>{member.subjects?.length || 0} of your subjects</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              <button
                                onClick={() => openCrossDepModal(member)}
                                className="px-4 py-2 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4" />
                                </svg>
                                Assign More
                              </button>
                            </div>

                            {/* Assigned Subjects */}
                            {member.subjects && member.subjects.length > 0 && (
                              <div className="border-t border-white/10 pt-4">
                                <h5 className="text-sm font-medium text-gray-400 mb-3">Teaching Your Subjects:</h5>
                                <div className="flex flex-wrap gap-2">
                                  {member.subjects.map((subject: Subject) => (
                                    <div
                                      key={subject.id || Math.random()}
                                      className="px-3 py-2 bg-orange-500/20 text-orange-300 rounded-lg text-sm"
                                    >
                                      {subject.name || 'Unknown'} ({subject.code || 'N/A'})
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      } catch (error) {
                        console.error('Error rendering cross-department faculty member:', error, member);
                        return (
                          <div key={member.id || Math.random()} className="glass-effect rounded-xl p-6 border border-red-500/20 bg-red-500/5">
                            <p className="text-red-400">Error displaying faculty member</p>
                          </div>
                        );
                      }
                    })}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default SubjectAssignment;