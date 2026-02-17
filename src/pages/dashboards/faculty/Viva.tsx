import { useEffect, useState } from 'react';
import { createViva, createVivaSchedule, getVivaSchedulesForFaculty, getVivaHistoryForFaculty, getOngoingVivaForFaculty } from '../../../api/vivaApi';
import { getUsersByRole } from '../../../api/userApi';
import { getFacultySubjects } from '../../../api/organizationApi';
import { getCoursesByDepartment } from '../../../api/courseApi';
import { getMyProfile } from '../../../api/userApi';
import VivaRoom from '../../../components/vivaroom';
import { Toast } from '../../../components/Toast';

const FacultyViva = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [facultyId, setFacultyId] = useState<string>('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(4);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [activeViva, setActiveViva] = useState<any>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [loading, setLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [showVivaModal, setShowVivaModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleData, setScheduleData] = useState({
    scheduledDate: '',
    scheduledTime: '',
    message: '',
    description: '',
  });
  const [vivaSchedules, setVivaSchedules] = useState<any[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [schedulePagination, setSchedulePagination] = useState({
    page: 1,
    limit: 4,
    total: 0,
    totalPages: 0,
  });
  const [vivaHistory, setVivaHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyPagination, setHistoryPagination] = useState({
    page: 1,
    limit: 3,
    total: 0,
    totalPages: 0,
  });
  const [ongoingVivas, setOngoingVivas] = useState<any[]>([]);
  const [ongoingLoading, setOngoingLoading] = useState(true);
  const [ongoingPagination, setOngoingPagination] = useState({
    page: 1,
    limit: 3,
    total: 0,
    totalPages: 0,
  });

  // Load logged-in faculty
  useEffect(() => {
    const loadFaculty = async () => {
      const res = await getMyProfile();
      if (res.success && res.data?.id) {
        setFacultyId(res.data.id);
        setDepartmentId(res.data.departmentId || '');
      } else {
        setToast({
          message: res.error || 'Failed to load faculty profile',
          type: 'error',
        });
      }
    };
    loadFaculty();
  }, []);

  // Load courses for the faculty's department
  useEffect(() => {
    if (!departmentId) return;

    const loadCourses = async () => {
      setCoursesLoading(true);
      try {
        const res = await getCoursesByDepartment(departmentId);
        if (res.success && res.courses) {
          setCourses(res.courses);
          // Auto-select first course if available
          if (res.courses.length > 0 && !selectedCourse) {
            setSelectedCourse(res.courses[0].id);
          }
        }
      } catch (error) {
        console.error('Error loading courses:', error);
        setToast({ message: 'Error loading courses', type: 'error' });
      } finally {
        setCoursesLoading(false);
      }
    };

    loadCourses();
  }, [departmentId]);

  // Load students with pagination - filtered by selected course
  useEffect(() => {
    const loadStudents = async () => {
      setStudentsLoading(true);
      try {
        // If a course is selected, filter students by that course
        let filteredStudents: any[] = [];
        
        if (selectedCourse) {
          // Get all students and filter by course
          const res = await getUsersByRole('student', currentPage, itemsPerPage, searchEmail);
          if (res.success && res.data) {
            // Filter students to only those in the selected course
            filteredStudents = res.data.filter((student: any) => 
              student.courseId === selectedCourse
            );
            
            setStudents(filteredStudents);
            
            // Set pagination info
            if (res.pagination) {
              setTotalStudents(filteredStudents.length);
              setTotalPages(Math.ceil(filteredStudents.length / itemsPerPage));
            }
          }
        } else {
          // If no course selected, load all students
          const res = await getUsersByRole('student', currentPage, itemsPerPage, searchEmail);
          if (res.success) {
            setStudents(res.data || []);
            if (res.pagination) {
              setTotalStudents(res.pagination.total);
              setTotalPages(res.pagination.totalPages);
            } else if (res.count !== undefined) {
              setTotalStudents(res.count);
              setTotalPages(1);
            }
          } else {
            setToast({ message: res.error || 'Failed to load students', type: 'error' });
          }
        }
      } catch (error) {
        console.error('Error loading students:', error);
        setToast({ message: 'Error loading students', type: 'error' });
      } finally {
        setStudentsLoading(false);
      }
    };
    loadStudents();
  }, [currentPage, itemsPerPage, searchEmail, selectedCourse]);

  // Filter students based on year, division, semester, and email (client-side filtering)
  const filteredStudents = students.filter(student => {
    if (selectedYear && String(student.year) !== String(selectedYear)) {
      return false;
    }
    if (selectedDivision && String(student.division) !== String(selectedDivision)) {
      return false;
    }
    if (selectedSemester && String(student.semester) !== String(selectedSemester)) {
      return false;
    }
    if (searchEmail && (!student.email || !student.email.toLowerCase().includes(searchEmail.toLowerCase()))) {
      return false;
    }
    return true;
  });

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, selectedDivision, selectedSemester, searchEmail]);

  // Load faculty subjects
  useEffect(() => {
    if (!facultyId) return;

    const loadSubjects = async () => {
      setSubjectsLoading(true);
      try {
        const res = await getFacultySubjects(facultyId);
        if (res.success) {
          setSubjects(res.subjects || []);
        } else {
          setToast({ message: res.error || 'Failed to load subjects', type: 'error' });
        }
      } catch (error) {
        console.error('Error loading subjects:', error);
        setToast({ message: 'Error loading subjects', type: 'error' });
      } finally {
        setSubjectsLoading(false);
      }
    };

    loadSubjects();
  }, [facultyId]);

  // Load viva schedules for faculty
  useEffect(() => {
    loadVivaSchedules();
  }, [schedulePagination.page, schedulePagination.limit]);

  const fetchVivaHistory = async () => {
    try {
      setHistoryLoading(true);
      console.log('=== Fetching Viva History ===');
      const response = await getVivaHistoryForFaculty(historyPagination.page, historyPagination.limit);
      console.log('Viva History Response:', response);

      if (response.success && response.data) {
        console.log('Viva History Data:', response.data);
        setVivaHistory(response.data.vivas || []);
        if (response.data.pagination) {
          setHistoryPagination(response.data.pagination);
        }
      } else {
        console.error('Failed to fetch viva history:', response.error);
        setToast({ message: response.error || 'Failed to load viva history', type: 'error' });
      }
    } catch (error) {
      console.error('Error fetching viva history:', error);
      setToast({ message: 'Error loading viva history', type: 'error' });
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchVivaHistory();
  }, [historyPagination.page, historyPagination.limit]);

  const fetchOngoingVivas = async () => {
    try {
      setOngoingLoading(true);
      console.log('=== Fetching Ongoing Vivas ===');
      const response = await getOngoingVivaForFaculty(ongoingPagination.page, ongoingPagination.limit);
      console.log('Ongoing Vivas Response:', response);

      if (response.success && response.data) {
        console.log('Ongoing Vivas Data:', response.data);
        setOngoingVivas(response.data.vivas || []);
        if (response.data.pagination) {
          setOngoingPagination(response.data.pagination);
        }
      } else {
        console.error('Failed to fetch ongoing vivas:', response.error);
        setToast({ message: response.error || 'Failed to load ongoing vivas', type: 'error' });
      }
    } catch (error) {
      console.error('Error fetching ongoing vivas:', error);
      setToast({ message: 'Error loading ongoing vivas', type: 'error' });
    } finally {
      setOngoingLoading(false);
    }
  };

  useEffect(() => {
    fetchOngoingVivas();
  }, [ongoingPagination.page, ongoingPagination.limit]);

  const loadVivaSchedules = async () => {
    setSchedulesLoading(true);
    try {
      const res = await getVivaSchedulesForFaculty(schedulePagination.page, schedulePagination.limit);

      console.log('=== Viva Schedules Response ===');
      console.log('Success:', res.success);
      console.log('Data:', res.data);

      if (res.success && res.data) {
        setVivaSchedules(res.data.schedules || []);
        if (res.data.pagination) {
          setSchedulePagination(res.data.pagination);
        }
      } else {
        setToast({ message: res.error || 'Failed to load viva schedules', type: 'error' });
      }
    } catch (error) {
      console.error('Error loading viva schedules:', error);
      setToast({ message: 'Error loading viva schedules', type: 'error' });
    } finally {
      setSchedulesLoading(false);
    }
  };

  const handleCreateViva = async () => {
    if (!selectedStudent) {
      setToast({ message: 'Please select a student', type: 'error' });
      return;
    }

    if (!selectedSubjectId) {
      setToast({ message: 'Please select a subject', type: 'error' });
      return;
    }

    if (durationMinutes < 5 || durationMinutes > 180) {
      setToast({ message: 'Duration must be between 5 and 180 minutes', type: 'error' });
      return;
    }

    setLoading(true);

    try {
      const res = await createViva({
        studentId: selectedStudent.id,
        subjectId: selectedSubjectId,
        durationMinutes,
      });

      if (!res.success || !res.data) {
        setToast({ message: res.error || 'Failed to create viva', type: 'error' });
        setLoading(false);
        return;
      }

      const subjectName = subjects.find(s => s.id === selectedSubjectId)?.name || 'Unknown Subject';

      setActiveViva({
        id: res.data.id,
        roomName: res.data.roomName,
        expiresAt: res.data.expiresAt,
        studentName: selectedStudent.name,
        subjectName: subjectName,
      });

      setShowVivaModal(false);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setToast({ message: 'Error creating viva', type: 'error' });
      setLoading(false);
    }
  };

  const handleStartVivaClick = (student: any) => {
    setSelectedStudent(student);
    setShowVivaModal(true);
  };

  const handleScheduleVivaClick = (student: any) => {
    setSelectedStudent(student);
    setShowScheduleModal(true);
  };

  const handleReenterViva = (viva: any) => {
    const subjectName = viva.subject?.name || 'Unknown Subject';
    const studentName = viva.student?.fullname || 'Unknown Student';

    setActiveViva({
      id: viva.id,
      roomName: viva.roomName,
      expiresAt: viva.expiresAt,
      studentName: studentName,
      subjectName: subjectName,
      fullname: studentName,
    });
  };

  const handleCreateSchedule = async () => {
    if (!selectedStudent) {
      setToast({ message: 'Please select a student', type: 'error' });
      return;
    }

    if (!selectedSubjectId) {
      setToast({ message: 'Please select a subject', type: 'error' });
      return;
    }

    if (!scheduleData.scheduledDate || !scheduleData.scheduledTime) {
      setToast({ message: 'Please select date and time', type: 'error' });
      return;
    }

    if (!scheduleData.message || !scheduleData.description) {
      setToast({ message: 'Please provide message and description', type: 'error' });
      return;
    }

    setLoading(true);

    try {
      const res = await createVivaSchedule({
        studentId: selectedStudent.id,
        subjectId: selectedSubjectId,
        scheduledDate: scheduleData.scheduledDate,
        scheduledTime: scheduleData.scheduledTime,
        message: scheduleData.message,
        description: scheduleData.description,
      });

      if (!res.success) {
        setToast({ message: res.error || 'Failed to create viva schedule', type: 'error' });
        setLoading(false);
        return;
      }

      setToast({ message: 'Viva schedule created successfully!', type: 'success' });
      setShowScheduleModal(false);
      setSelectedStudent(null);
      setSelectedSubjectId('');
      setScheduleData({
        scheduledDate: '',
        scheduledTime: '',
        message: '',
        description: '',
      });
      // Reload schedules after creating a new one
      loadVivaSchedules();
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setToast({ message: 'Error creating viva schedule', type: 'error' });
      setLoading(false);
    }
  };

  const handleEndViva = () => {
    setActiveViva(null);
    setSelectedStudent(null);
    setSelectedSubjectId('');
    setDurationMinutes(30);
  };

  const getUniqueValues = (key: string) => {
    const values = students.map(s => s[key]).filter(Boolean);
    const uniqueValues = [...new Set(values)];

    // Sort numerically if all values are numbers, otherwise sort as strings
    return uniqueValues.sort((a, b) => {
      const numA = Number(a);
      const numB = Number(b);

      if (!isNaN(numA) && !isNaN(numB)) {
        return numA - numB;
      }
      return String(a).localeCompare(String(b));
    });
  };

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('...');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  if (activeViva) {
    return (
      <div className="p-6 bg-white dark:bg-gray-950 min-h-screen">
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}

        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Live Viva Session</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Student: <span className="text-blue-600 dark:text-blue-400 font-semibold">{activeViva.fullname}</span>
              </p>
              <p className="text-gray-600 dark:text-gray-400">
                Subject: <span className="text-blue-600 dark:text-blue-400 font-semibold">{activeViva.subjectName}</span>
              </p>
            </div>
          </div>
        </div>

        <VivaRoom
          roomId={activeViva.roomName}
          vivaId={activeViva.id}
          role="faculty"
          durationMinutes={durationMinutes}
          expiresAt={activeViva.expiresAt}
          onEnd={handleEndViva}
        />
      </div>
    );
  }

  return (
    <div className="p-6 bg-white dark:bg-gray-950 min-h-screen">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Header with Filters */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Viva Sessions</h1>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Course Filter */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Course
              </label>
              <select
                value={selectedCourse}
                onChange={(e) => {
                  setSelectedCourse(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
                disabled={coursesLoading}
              >
                <option value="">All Courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code} - {course.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Email Search */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Search by Email
              </label>
              <input
                type="text"
                placeholder="Enter email..."
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* Year Filter */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              >
                <option value="">All Years</option>
                {getUniqueValues('year').map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            {/* Division Filter */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Division
              </label>
              <select
                value={selectedDivision}
                onChange={(e) => setSelectedDivision(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              >
                <option value="">All Divisions</option>
                {getUniqueValues('division').map((division) => (
                  <option key={division} value={division}>
                    {division}
                  </option>
                ))}
              </select>
            </div>

            {/* Semester Filter */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Semester
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              >
                <option value="">All Semesters</option>
                {getUniqueValues('semester').map((semester) => (
                  <option key={semester} value={semester}>
                    {semester}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Clear Filters Button */}
          {(searchEmail || selectedYear || selectedDivision || selectedSemester) && (
            <div className="mt-4">
              <button
                onClick={() => {
                  setSearchEmail('');
                  setSelectedYear('');
                  setSelectedDivision('');
                  setSelectedSemester('');
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition text-sm font-medium"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Students For Viva Sessions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Available Students For Viva Sessions</h2>

        {studentsLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="text-gray-600 dark:text-gray-400 text-lg">⏳ Loading students...</div>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="flex justify-center items-center py-20">
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-400 text-lg mb-2">No students found</p>
              <p className="text-gray-500 dark:text-gray-500 text-sm">
                {students.length === 0 ? 'No students available' : 'Try adjusting your filters'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Results Info */}
            <div className="mb-4 flex justify-between items-center">
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalStudents)} of {totalStudents} students
              </p>
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 dark:text-gray-400">Items per page:</label>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
                >
                  <option value={4}>4</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={75}>75</option>
                  <option value={100}>100</option>
                  <option value={200}>200</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-xl transition-shadow"
                >
                  {/* Student Avatar */}
                  <div className="flex justify-center mb-4">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
                      {(student.name || student.fullname || 'U').charAt(0).toUpperCase()}
                    </div>
                  </div>

                  {/* Student Info */}
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                      {student.name || student.fullname || 'Unknown'}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{student.email}</p>

                    <div className="flex flex-wrap justify-center gap-2 mt-3">
                      {student.year && (
                        <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded-full">
                          {student.year}
                        </span>
                      )}
                      {student.division && (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs rounded-full">
                          Div {student.division}
                        </span>
                      )}
                      {student.semester && (
                        <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs rounded-full">
                          Sem {student.semester}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Start Viva Button */}
                  <button
                    onClick={() => handleStartVivaClick(student)}
                    className="w-full py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 !text-white font-semibold rounded-lg transition"
                  >
                    Start Viva
                  </button>

                  {/* Create Schedule Button */}
                  <button
                    onClick={() => handleScheduleVivaClick(student)}
                    className="w-full py-2 mt-2 bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 !text-white font-semibold rounded-lg transition"
                  >
                    Create Schedule
                  </button>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center items-center gap-2">
                {/* Previous Button */}
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                <div className="flex gap-2">
                  {getPageNumbers().map((page, index) => (
                    page === '...' ? (
                      <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-500 dark:text-gray-400">
                        ...
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => goToPage(page as number)}
                        className={`px-4 py-2 rounded-lg transition ${currentPage === page
                          ? 'bg-blue-600 !text-white font-semibold'
                          : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                      >
                        {page}
                      </button>
                    )
                  ))}
                </div>

                {/* Next Button */}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Viva Schedules Section */}
      <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700 mt-5">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Scheduled Viva Sessions</h2>

        {schedulesLoading ? (
          <div className="flex justify-center items-center py-10">
            <div className="text-gray-600 dark:text-gray-400 text-lg">⏳ Loading schedules...</div>
          </div>
        ) : vivaSchedules.length === 0 ? (
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-8 border border-gray-200 dark:border-gray-700 text-center">
            <p className="text-gray-600 dark:text-gray-400 text-lg">No scheduled viva sessions found</p>
            <p className="text-gray-500 dark:text-gray-500 text-sm mt-2">Create a schedule by clicking "Create Schedule" on a student card below</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {vivaSchedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-shadow"
                >
                  {/* Schedule Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1 truncate">
                        {schedule.subject?.name || 'Unknown Subject'}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
                        {schedule.message}
                      </p>
                    </div>
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${schedule.isActive === 1
                      ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                      }`}>
                      {schedule.isActive === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Student Info */}
                  <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900 dark:bg-opacity-20 rounded">
                    <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                      {schedule.student?.fullname || 'Unknown Student'}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                      {schedule.student?.email}
                    </p>
                  </div>

                  {/* Schedule Details */}
                  <div className="space-y-1 mb-3">
                    <div className="flex items-center text-xs">
                      <span className="text-gray-600 dark:text-gray-400 mr-1">📅</span>
                      <span className="text-gray-900 dark:text-white">
                        {new Date(schedule.scheduledDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                    <div className="flex items-center text-xs">
                      <span className="text-gray-600 dark:text-gray-400 mr-1">⏰</span>
                      <span className="text-gray-900 dark:text-white">
                        {schedule.scheduledTime}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="mb-3">
                    <p className="text-xs text-gray-900 dark:text-white line-clamp-2">
                      {schedule.description}
                    </p>
                  </div>

                  {/* Created Date */}
                  <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      {new Date(schedule.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination for Schedules */}
            {schedulePagination.totalPages > 1 && (
              <div className="mt-8 flex justify-center items-center gap-2">
                {/* Previous Button */}
                <button
                  onClick={() => setSchedulePagination({ ...schedulePagination, page: schedulePagination.page - 1 })}
                  disabled={schedulePagination.page === 1}
                  className="px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                <div className="flex gap-2">
                  {(() => {
                    const pages = [];
                    const maxVisiblePages = 5;
                    const currentPage = schedulePagination.page;
                    const totalPages = schedulePagination.totalPages;

                    if (totalPages <= maxVisiblePages) {
                      for (let i = 1; i <= totalPages; i++) {
                        pages.push(i);
                      }
                    } else {
                      if (currentPage <= 3) {
                        for (let i = 1; i <= 4; i++) pages.push(i);
                        pages.push('...');
                        pages.push(totalPages);
                      } else if (currentPage >= totalPages - 2) {
                        pages.push(1);
                        pages.push('...');
                        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
                      } else {
                        pages.push(1);
                        pages.push('...');
                        pages.push(currentPage - 1);
                        pages.push(currentPage);
                        pages.push(currentPage + 1);
                        pages.push('...');
                        pages.push(totalPages);
                      }
                    }

                    return pages.map((page, index) => (
                      page === '...' ? (
                        <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-500 dark:text-gray-400">
                          ...
                        </span>
                      ) : (
                        <button
                          key={page}
                          onClick={() => setSchedulePagination({ ...schedulePagination, page: page as number })}
                          className={`px-4 py-2 rounded-lg transition ${currentPage === page
                            ? 'bg-blue-600 !text-white font-semibold'
                            : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                            }`}
                        >
                          {page}
                        </button>
                      )
                    ));
                  })()}
                </div>

                {/* Next Button */}
                <button
                  onClick={() => setSchedulePagination({ ...schedulePagination, page: schedulePagination.page + 1 })}
                  disabled={schedulePagination.page === schedulePagination.totalPages}
                  className="px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Ongoing Vivas Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border border-gray-200 dark:border-gray-700 mt-5">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">Ongoing Viva Sessions</h2>

        {ongoingLoading ? (
          <div className="flex justify-center items-center py-8">
            <div className="text-gray-600 dark:text-gray-400">⏳ Loading ongoing vivas...</div>
          </div>
        ) : ongoingVivas.length === 0 ? (
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
            <p className="text-gray-600 dark:text-gray-400">No ongoing viva sessions</p>
            <p className="text-gray-500 dark:text-gray-500 text-xs mt-1">Active viva sessions will appear here</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {ongoingVivas.map((viva) => (
                <div
                  key={viva.id}
                  className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900 dark:to-indigo-900 dark:bg-opacity-20 rounded-lg shadow-lg border-2 border-blue-300 dark:border-blue-700 p-4 hover:shadow-xl transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">
                        {viva.subject?.name || 'Unknown Subject'}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                        {viva.student?.fullname || 'Unknown Student'}
                      </p>
                    </div>
                    <span className="ml-2 px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 animate-pulse">
                      🔴 LIVE
                    </span>
                  </div>

                  <div className="space-y-2 mb-3 text-sm">
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 mr-2">🚪</span>
                      <span className="text-gray-900 dark:text-white font-mono text-xs truncate">
                        {viva.roomName}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 mr-2">⏰</span>
                      <span className="text-gray-900 dark:text-white text-xs">
                        Started: {new Date(viva.startedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 mr-2">⏱️</span>
                      <span className="text-gray-900 dark:text-white text-xs">
                        Expires: {new Date(viva.expiresAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-blue-200 dark:border-blue-700 flex items-center justify-between">
                    <div className="flex gap-1">
                      <span className={`px-2 py-0.5 rounded text-xs ${viva.facultyJoined
                          ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                          : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                        }`}>
                        👨‍🏫 {viva.facultyJoined ? '✓' : '✗'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs ${viva.studentJoined
                          ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                          : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                        }`}>
                        👨‍🎓 {viva.studentJoined ? '✓' : '✗'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleReenterViva(viva)}
                      className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 !text-white text-sm font-semibold rounded-lg transition shadow-md hover:shadow-lg"
                    >
                      Re-enter Viva
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {ongoingPagination.totalPages > 1 && (
              <div className="mt-4 flex justify-center items-center gap-2">
                <button
                  onClick={() => setOngoingPagination({ ...ongoingPagination, page: ongoingPagination.page - 1 })}
                  disabled={ongoingPagination.page === 1}
                  className="px-3 py-1.5 text-sm rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                <div className="flex gap-1">
                  {(() => {
                    const pages = [];
                    const maxVisiblePages = 5;

                    if (ongoingPagination.totalPages <= maxVisiblePages) {
                      for (let i = 1; i <= ongoingPagination.totalPages; i++) pages.push(i);
                    } else {
                      if (ongoingPagination.page <= 3) {
                        for (let i = 1; i <= 4; i++) pages.push(i);
                        pages.push('...');
                        pages.push(ongoingPagination.totalPages);
                      } else if (ongoingPagination.page >= ongoingPagination.totalPages - 2) {
                        pages.push(1);
                        pages.push('...');
                        for (let i = ongoingPagination.totalPages - 3; i <= ongoingPagination.totalPages; i++) pages.push(i);
                      } else {
                        pages.push(1);
                        pages.push('...');
                        pages.push(ongoingPagination.page - 1);
                        pages.push(ongoingPagination.page);
                        pages.push(ongoingPagination.page + 1);
                        pages.push('...');
                        pages.push(ongoingPagination.totalPages);
                      }
                    }

                    return pages.map((page, index) => (
                      page === '...' ? (
                        <span key={`ellipsis-${index}`} className="px-2 py-1.5 text-sm text-gray-500 dark:text-gray-400">...</span>
                      ) : (
                        <button
                          key={page}
                          onClick={() => setOngoingPagination({ ...ongoingPagination, page: page as number })}
                          className={`px-3 py-1.5 text-sm rounded-lg transition ${ongoingPagination.page === page
                              ? 'bg-blue-600 !text-white font-semibold'
                              : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                            }`}
                        >
                          {page}
                        </button>
                      )
                    ));
                  })()}
                </div>

                <button
                  onClick={() => setOngoingPagination({ ...ongoingPagination, page: ongoingPagination.page + 1 })}
                  disabled={ongoingPagination.page === ongoingPagination.totalPages}
                  className="px-3 py-1.5 text-sm rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Viva History Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border border-gray-200 dark:border-gray-700 mt-5">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">Viva History</h2>

        {historyLoading ? (
          <div className="flex justify-center items-center py-8">
            <div className="text-gray-600 dark:text-gray-400">⏳ Loading history...</div>
          </div>
        ) : vivaHistory.length === 0 ? (
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
            <p className="text-gray-600 dark:text-gray-400">No viva history found</p>
            <p className="text-gray-500 dark:text-gray-500 text-xs mt-1">Your completed viva sessions will appear here</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {vivaHistory.map((viva) => (
                <div
                  key={viva.id}
                  className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-3 hover:shadow-lg transition-all"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {viva.subject?.name || 'Unknown Subject'}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                        {viva.student?.fullname || 'Unknown Student'}
                      </p>
                    </div>
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${viva.status === 'COMPLETED'
                      ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      : viva.status === 'ACTIVE'
                        ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                      }`}>
                      {viva.status}
                    </span>
                  </div>

                  <div className="space-y-1 mb-2 text-xs">
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 mr-1">�</span>
                      <span className="text-gray-900 dark:text-white">
                        {new Date(viva.startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 mr-1">⏰</span>
                      <span className="text-gray-900 dark:text-white">
                        {new Date(viva.startedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        {' - '}
                        {new Date(viva.expiresAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-600 dark:text-gray-400 mr-1">⏱️</span>
                      <span className="text-gray-900 dark:text-white">
                        {Math.round((new Date(viva.expiresAt).getTime() - new Date(viva.startedAt).getTime()) / 60000)} min
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex gap-1">
                    <span className={`px-2 py-0.5 rounded text-xs ${viva.facultyJoined
                      ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                      }`}>
                      👨‍🏫 {viva.facultyJoined ? 'Joined' : 'Absent'}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs ${viva.studentJoined
                      ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                      }`}>
                      👨‍🎓 {viva.studentJoined ? 'Joined' : 'Absent'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {historyPagination.totalPages > 1 && (
              <div className="mt-4 flex justify-center items-center gap-2">
                <button
                  onClick={() => setHistoryPagination({ ...historyPagination, page: historyPagination.page - 1 })}
                  disabled={historyPagination.page === 1}
                  className="px-3 py-1.5 text-sm rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                <div className="flex gap-1">
                  {(() => {
                    const pages = [];
                    const maxVisiblePages = 5;

                    if (historyPagination.totalPages <= maxVisiblePages) {
                      for (let i = 1; i <= historyPagination.totalPages; i++) pages.push(i);
                    } else {
                      if (historyPagination.page <= 3) {
                        for (let i = 1; i <= 4; i++) pages.push(i);
                        pages.push('...');
                        pages.push(historyPagination.totalPages);
                      } else if (historyPagination.page >= historyPagination.totalPages - 2) {
                        pages.push(1);
                        pages.push('...');
                        for (let i = historyPagination.totalPages - 3; i <= historyPagination.totalPages; i++) pages.push(i);
                      } else {
                        pages.push(1);
                        pages.push('...');
                        pages.push(historyPagination.page - 1);
                        pages.push(historyPagination.page);
                        pages.push(historyPagination.page + 1);
                        pages.push('...');
                        pages.push(historyPagination.totalPages);
                      }
                    }

                    return pages.map((page, index) => (
                      page === '...' ? (
                        <span key={`ellipsis-${index}`} className="px-2 py-1.5 text-sm text-gray-500 dark:text-gray-400">...</span>
                      ) : (
                        <button
                          key={page}
                          onClick={() => setHistoryPagination({ ...historyPagination, page: page as number })}
                          className={`px-3 py-1.5 text-sm rounded-lg transition ${historyPagination.page === page
                            ? 'bg-blue-600 !text-white font-semibold'
                            : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                            }`}
                        >
                          {page}
                        </button>
                      )
                    ));
                  })()}
                </div>

                <button
                  onClick={() => setHistoryPagination({ ...historyPagination, page: historyPagination.page + 1 })}
                  disabled={historyPagination.page === historyPagination.totalPages}
                  className="px-3 py-1.5 text-sm rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Viva Configuration Modal */}
      {showVivaModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 border border-gray-200 dark:border-gray-700">
            <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
              Configure Viva Session
            </h2>

            {/* Selected Student Info */}
            <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900 dark:bg-opacity-30 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Student</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {selectedStudent?.name || selectedStudent?.fullname || 'Unknown'}
              </p>
            </div>

            {/* Subject Selection */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                📖 Select Subject
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                disabled={subjectsLoading || !facultyId}
                className="w-full px-4 py-3 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition disabled:opacity-50"
              >
                <option value="">
                  {subjectsLoading ? '⏳ Loading subjects...' : !facultyId ? '-- Load faculty first --' : '-- Select a Subject --'}
                </option>
                {subjects.length > 0 ? (
                  subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))
                ) : (
                  !subjectsLoading && facultyId && (
                    <option disabled>No subjects available</option>
                  )
                )}
              </select>
            </div>

            {/* Duration Selection */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                ⏱️ Duration (minutes)
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={5}
                  max={180}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="flex-1 h-2 bg-gray-300 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
                />
                <div className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold min-w-20 text-center">
                  {durationMinutes} min
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowVivaModal(false);
                  setSelectedStudent(null);
                  setSelectedSubjectId('');
                  setDurationMinutes(30);
                }}
                className="flex-1 py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateViva}
                disabled={loading || !selectedSubjectId}
                className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '⏳ Creating...' : '🚀 Start Viva'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Viva Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
              Schedule Viva Session
            </h2>

            {/* Selected Student Info */}
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900 dark:bg-opacity-30 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Student</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {selectedStudent?.name || selectedStudent?.fullname || 'Unknown'}
              </p>
            </div>

            {/* Subject Selection */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                📖 Select Subject
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                disabled={subjectsLoading || !facultyId}
                className="w-full px-4 py-3 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition disabled:opacity-50"
              >
                <option value="">
                  {subjectsLoading ? '⏳ Loading subjects...' : !facultyId ? '-- Load faculty first --' : '-- Select a Subject --'}
                </option>
                {subjects.length > 0 ? (
                  subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))
                ) : (
                  !subjectsLoading && facultyId && (
                    <option disabled>No subjects available</option>
                  )
                )}
              </select>
            </div>

            {/* Date Selection */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                📅 Scheduled Date
              </label>
              <input
                type="date"
                value={scheduleData.scheduledDate}
                onChange={(e) => setScheduleData({ ...scheduleData, scheduledDate: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* Time Selection */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                ⏰ Scheduled Time
              </label>
              <input
                type="time"
                value={scheduleData.scheduledTime}
                onChange={(e) => setScheduleData({ ...scheduleData, scheduledTime: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* Message */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                💬 Message
              </label>
              <input
                type="text"
                placeholder="e.g., Viva for Chapter 5"
                value={scheduleData.message}
                onChange={(e) => setScheduleData({ ...scheduleData, message: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* Description */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                📝 Description
              </label>
              <textarea
                placeholder="e.g., Oral examination covering topics 1-5"
                value={scheduleData.description}
                onChange={(e) => setScheduleData({ ...scheduleData, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:outline-none transition resize-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowScheduleModal(false);
                  setSelectedStudent(null);
                  setSelectedSubjectId('');
                  setScheduleData({
                    scheduledDate: '',
                    scheduledTime: '',
                    message: '',
                    description: '',
                  });
                }}
                className="flex-1 py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSchedule}
                disabled={loading || !selectedSubjectId || !scheduleData.scheduledDate || !scheduleData.scheduledTime || !scheduleData.message || !scheduleData.description}
                className="flex-1 py-3 bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '⏳ Creating...' : '📅 Create Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyViva;