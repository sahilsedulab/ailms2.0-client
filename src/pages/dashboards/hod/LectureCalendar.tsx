import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { CalendarIcon, ClockIcon, BookIcon, FacultyIcon } from '../../../components/icons/DashboardIcons';
import { getLecturesForHOD,  type Lecture, type HODLectureFilters, type CreateLecturePayload } from '../../../api/lectureApi';
import { getAllSubjects, getDivisionsByDepartment, type Subject } from '../../../api/organizationApi';
import { getUsersByRole } from '../../../api/userApi';
import { getCoursesByDepartment, type Course } from '../../../api/courseApi';
import AlertModal from '../../../components/AlertModal';
import { editLecture, deleteLecture } from '../../../api/lectureApi';


interface FacultyMember {
  id: string;
  fullname: string;
  email: string;
  departmentId?: string;
}

interface TimeSlot {
  startTime: string;
  endTime: string;
  label: string;
}

// Extended Lecture interface with dayOfWeek for easier filtering
interface ExtendedLecture extends Lecture {
  dayOfWeek?: string;
}

const years = ['FE', 'SE', 'TE', 'BE'];
const semesters = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TimetableView: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<string>('SE');
  const [selectedSemester, setSelectedSemester] = useState<string>('Sem 3');
  const [selectedDivision, setSelectedDivision] = useState<string>('A');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [availableDivisions, setAvailableDivisions] = useState<string[]>([]);
  const [loadingDivisions, setLoadingDivisions] = useState(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  
  const [lectures, setLectures] = useState<ExtendedLecture[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [useDynamicSlots, setUseDynamicSlots] = useState(true);

  const [editingLecture, setEditingLecture] = useState<Lecture | null>(null);
const [editForm, setEditForm] = useState<Partial<CreateLecturePayload>>({});


  // Get department ID from localStorage
  const departmentId = localStorage.getItem('department_id') || '';

  // Generate dynamic time slots based on actual lecture times
  const generateDynamicTimeSlots = (): TimeSlot[] => {
    if (lectures.length === 0) {
      // Return default slots if no lectures
      return [
        { startTime: '08:00', endTime: '09:00', label: '8:00 - 9:00 AM' },
        { startTime: '09:00', endTime: '10:00', label: '9:00 - 10:00 AM' },
        { startTime: '10:00', endTime: '11:00', label: '10:00 - 11:00 AM' },
        { startTime: '11:00', endTime: '12:00', label: '11:00 - 12:00 PM' },
        { startTime: '12:00', endTime: '13:00', label: '12:00 - 1:00 PM' },
        { startTime: '13:00', endTime: '14:00', label: '1:00 - 2:00 PM' },
        { startTime: '14:00', endTime: '15:00', label: '2:00 - 3:00 PM' },
        { startTime: '15:00', endTime: '16:00', label: '3:00 - 4:00 PM' },
        { startTime: '16:00', endTime: '17:00', label: '4:00 - 5:00 PM' },
      ];
    }

    // Collect all unique time periods from lectures
    const timeSet = new Set<string>();
    
    lectures.forEach((lecture: ExtendedLecture) => {
      timeSet.add(lecture.startTime);
      timeSet.add(lecture.endTime);
    });

    // Convert to sorted array
    const times = Array.from(timeSet).sort();
    
    // Create time slots from consecutive time periods
    const dynamicSlots: TimeSlot[] = [];
    
    for (let i = 0; i < times.length - 1; i++) {
      const startTime = times[i];
      const endTime = times[i + 1];
      
      // Format time for display
      const formatTime = (time: string) => {
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        return `${displayHour}:${minutes} ${ampm}`;
      };

      dynamicSlots.push({
        startTime,
        endTime,
        label: `${formatTime(startTime)} - ${formatTime(endTime)}`
      });
    }

    return dynamicSlots;
  };

  // Fixed time slots for fallback
  const fixedTimeSlots: TimeSlot[] = [
    { startTime: '08:00', endTime: '09:00', label: '8:00 - 9:00 AM' },
    { startTime: '09:00', endTime: '10:00', label: '9:00 - 10:00 AM' },
    { startTime: '10:00', endTime: '11:00', label: '10:00 - 11:00 AM' },
    { startTime: '11:00', endTime: '12:00', label: '11:00 - 12:00 PM' },
    { startTime: '12:00', endTime: '13:00', label: '12:00 - 1:00 PM' },
    { startTime: '13:00', endTime: '14:00', label: '1:00 - 2:00 PM' },
    { startTime: '14:00', endTime: '15:00', label: '2:00 - 3:00 PM' },
    { startTime: '15:00', endTime: '16:00', label: '3:00 - 4:00 PM' },
    { startTime: '16:00', endTime: '17:00', label: '4:00 - 5:00 PM' },
  ];

  // Get time slots based on user preference
  const timeSlots = useDynamicSlots ? generateDynamicTimeSlots() : fixedTimeSlots;

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
    fetchAvailableDivisions();
    fetchCourses();
  }, []);

  // Fetch lectures when filters change
  useEffect(() => {
    if (subjects.length > 0 && faculty.length > 0) {
      fetchLectures();
    }
  }, [selectedYear, selectedSemester, selectedDivision, subjects, faculty, selectedCourse]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // Fetch subjects
      const subjectsResponse = await getAllSubjects();
      const departmentSubjects = subjectsResponse?.filter(subject => 
        subject.departmentId === departmentId
      ) || [];
      setSubjects(departmentSubjects);

      // Fetch faculty
      const facultyResponse = await getUsersByRole('faculty');
      if (facultyResponse.success && facultyResponse.data) {
        const departmentFaculty = facultyResponse.data.filter(member => 
          member.departmentId === departmentId
        );
        setFaculty(departmentFaculty);
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableDivisions = async () => {
    setLoadingDivisions(true);
    try {
      if (!departmentId) {
        console.log('No department ID found');
        setAvailableDivisions(['A', 'B', 'C']);
        return;
      }

      // Use the API to get divisions for the department
      const response = await getDivisionsByDepartment(departmentId);
      
      if (response.success && response.divisions) {
        setAvailableDivisions(response.divisions);
        
        // Set first division as selected if current selection is not available
        if (response.divisions.length > 0 && !response.divisions.includes(selectedDivision)) {
          setSelectedDivision(response.divisions[0]);
        }
        
        console.log('Available divisions for department:', response.divisions);
      } else {
        console.error('Failed to fetch divisions:', response.error);
        // Fallback to default divisions
        setAvailableDivisions(['A', 'B', 'C']);
      }
    } catch (error) {
      console.error('Error fetching available divisions:', error);
      // Fallback to default divisions
      setAvailableDivisions(['A', 'B', 'C']);
    } finally {
      setLoadingDivisions(false);
    }
  };

  const fetchCourses = async () => {
    try {
      if (!departmentId) {
        console.log('No department ID found');
        return;
      }

      const response = await getCoursesByDepartment(departmentId, true);
      if (response.success && response.courses) {
        setCourses(response.courses);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const fetchLectures = async () => {
    setLoading(true);
    try {
      // Convert semester to backend format
      const getSemesterEnum = (semester: string): string => {
        const semesterMap: Record<string, string> = {
          'Sem 1': '1',
          'Sem 2': '2', 
          'Sem 3': '3',
          'Sem 4': '4',
          'Sem 5': '5',
          'Sem 6': '6',
          'Sem 7': '7',
          'Sem 8': '8'
        };
        return semesterMap[semester] || '1';
      };

      // Convert year to number
      const getYearNumber = (year: string): number => {
        const yearMap: Record<string, number> = {
          'FE': 1,
          'SE': 2,
          'TE': 3,
          'BE': 4
        };
        return yearMap[year] || 1;
      };

      // Get HOD ID from localStorage
      const hodId = localStorage.getItem('user_id') || '';
      
      if (!hodId) {
        console.error('HOD ID not found in localStorage. Please ensure you are logged in.');
        setLectures([]);
        return;
      }

      // Fetch lectures for each day of the week with current filters
      const allLectures: ExtendedLecture[] = [];
      const currentFilters = {
        semester: getSemesterEnum(selectedSemester),
        division: selectedDivision.toLowerCase(),
        year: getYearNumber(selectedYear)
      };

      console.log('Fetching lectures with current filters:', currentFilters);

      for (const weekDay of days) {
        try {
          const filters: HODLectureFilters = {
            hodId: hodId,
            semester: currentFilters.semester,
            division: currentFilters.division,
            year: currentFilters.year,
            week_day: weekDay
          };

          console.log(`Fetching lectures for ${weekDay} with filters:`, filters);
          const response = await getLecturesForHOD(filters);
          
          if (response.success && response.data) {
            // Add day information to each lecture for easier filtering
            const dayLectures = response.data.map(lecture => ({
              ...lecture,
              dayOfWeek: weekDay
            }));
            
            allLectures.push(...dayLectures);
            console.log(`Found ${response.data.length} lectures for ${weekDay}`);
          } else {
            console.log(`No lectures found for ${weekDay}:`, response.error);
          }
        } catch (error) {
          console.error(`Error fetching lectures for ${weekDay}:`, error);
        }
      }
      
      console.log('Total lectures fetched from database:', allLectures);
      
      // Filter by course if selected
      let filteredLectures = allLectures;
      if (selectedCourse) {
        filteredLectures = allLectures.filter(lecture => {
          const subject = subjects.find(s => s.id === lecture.subjectId);
          return (subject as any)?.courseId === selectedCourse;
        });
      }
      
      setLectures(filteredLectures);

      if (filteredLectures.length === 0) {
        console.log('No lectures found in database for the selected filters.');
      }

    } catch (error) {
      console.error('Error fetching lectures:', error);
      setLectures([]);
    } finally {
      setLoading(false);
    }
  };

  // Get lecture for specific day and time slot - improved for both dynamic and fixed slots
  const getLectureForSlot = (day: string, timeSlot: TimeSlot): ExtendedLecture | null => {
    return lectures.find(lecture => {
      // Check if lecture matches the day
      const lectureDay = (lecture as any).dayOfWeek || getDayFromDate(lecture.lectureDate);
      
      const lectureStart = lecture.startTime;
      const lectureEnd = lecture.endTime;
      
      const dayMatches = lectureDay === day;
      
      let timeMatches = false;
      
      if (useDynamicSlots) {
        // For dynamic slots, check if lecture exactly matches the time slot
        timeMatches = lectureStart === timeSlot.startTime && lectureEnd === timeSlot.endTime;
      } else {
        // For fixed slots, check if lecture overlaps with the time slot
        timeMatches = (
          (lectureStart >= timeSlot.startTime && lectureStart < timeSlot.endTime) ||
          (lectureEnd > timeSlot.startTime && lectureEnd <= timeSlot.endTime) ||
          (lectureStart <= timeSlot.startTime && lectureEnd >= timeSlot.endTime)
        );
      }
      
      return dayMatches && timeMatches;
    }) || null;
  };

  // Helper function to get day name from date (for real API data)
  const getDayFromDate = (dateString: string): string => {
    const date = new Date(dateString);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return dayNames[date.getDay()];
  };

  // Get subject name by ID
  const getSubjectName = (subjectId: string): string => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject ? subject.name : 'Unknown Subject';
  };

  // Get subject code by ID
  const getSubjectCode = (subjectId: string): string => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject ? subject.code : 'N/A';
  };

  

  // Get faculty name by ID
  const getFacultyName = (facultyId: string): string => {
    const facultyMember = faculty.find(f => f.id === facultyId);
    return facultyMember ? facultyMember.fullname : 'Unknown Faculty';
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Header */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* <div className="animate-slide-up-fade">
          <h1 className="text-4xl font-bold gradient-text mb-2">Weekly Timetable</h1>
          <p className="text-gray-400">
            View the complete weekly timetable for {selectedYear} - {selectedSemester} - Division {selectedDivision}
          </p>
        </div> */}

        <div className="flex flex-wrap gap-3">
          <div className="glass-effect rounded-2xl px-4 py-2 border border-white/10 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-purple-400" />
            <span className="text-sm text-gray-400">
              {loading ? 'Loading...' : `${lectures.length} lectures scheduled`}
            </span>
            {lectures.length > 0 && (
              <span className="text-xs text-green-400 ml-2">
                • {useDynamicSlots ? 'Dynamic' : 'Fixed'} time slots
              </span>
            )}
          </div>
          
          {/* Refresh Button */}
          <button
            onClick={() => {
              fetchLectures();
              fetchAvailableDivisions();
              fetchCourses();
            }}
            disabled={loading}
            className="glass-effect rounded-2xl px-4 py-2 border border-white/10 flex items-center gap-2 hover:border-purple-500/30 transition-all disabled:opacity-50"
          >
            <svg 
              className={`w-4 h-4 text-purple-400 ${loading ? 'animate-spin' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className="text-sm text-gray-400">
              {loading ? 'Refreshing...' : 'Refresh'}
            </span>
          </button>

          {/* Test Server Button */}
          {/* <button
            onClick={async () => {
              console.log('Testing server connection...');
              const result = await testServerConnection();
              console.log('Server test result:', result);
              setAlertModal({
                isOpen: true,
                message: result.success ? 'Server is running!' : `Server error: ${result.error}`,
                type: result.success ? 'success' : 'error'
              });
            }}
            className="glass-effect rounded-2xl px-4 py-2 border border-white/10 flex items-center gap-2 hover:border-green-500/30 transition-all"
          >
            <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm text-gray-400">Test Server</span>
          </button> */}

          {/* Test Lecture Routes Button */}
          {/* <button
            onClick={async () => {
              console.log('Testing lecture routes...');
              const result = await testLectureRoutes();
              console.log('Lecture routes test result:', result);
              setAlertModal({
                isOpen: true,
                message: result.success ? `Routes OK: ${result.message}` : `Route error: ${result.error}`,
                type: result.success ? 'success' : 'error'
              });
            }}
            className="glass-effect rounded-2xl px-4 py-2 border border-white/10 flex items-center gap-2 hover:border-yellow-500/30 transition-all"
          >
            <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm text-gray-400">Test Routes</span>
          </button> */}

          {/* Time Slot Mode Toggle */}
          <button
            onClick={() => setUseDynamicSlots(!useDynamicSlots)}
            className={`glass-effect rounded-2xl px-4 py-2 border transition-all flex items-center gap-2 ${
              useDynamicSlots 
                ? 'border-green-500/30 bg-green-500/10 text-green-400' 
                : 'border-white/10 text-gray-400 hover:border-purple-500/30'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="text-sm">
              {useDynamicSlots ? 'Dynamic Slots' : 'Fixed Slots'}
            </span>
          </button>

          {/* Filter Status */}
          <div className="glass-effect rounded-2xl px-4 py-2 border border-white/10 flex items-center gap-2">
            <span className="text-xs text-gray-500">
              Showing: {selectedYear} • {selectedSemester} • Div {selectedDivision}
            </span>
          </div>
        </div>
      </div>

      {/* Filters: Course / Year / Sem / Division */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-effect rounded-2xl p-4 border border-white/10">
          <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
            Course
          </label>
          <div className="flex flex-wrap gap-2">
            {courses.length === 0 ? (
              <div className="px-4 py-2 bg-white/5 rounded-xl text-sm text-gray-400">
                No courses available
              </div>
            ) : (
              <>
                <button
                  onClick={() => setSelectedCourse('')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${selectedCourse === ''
                    ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                >
                  All
                </button>
                {courses.map(course => (
                  <button
                    key={course.id}
                    onClick={() => setSelectedCourse(course.id)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${selectedCourse === course.id
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                      }`}
                    title={course.name}
                  >
                    {course.code}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>

        <div className="glass-effect rounded-2xl p-4 border border-white/10">
          <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
            Year
          </label>
          <div className="flex flex-wrap gap-2">
            {years.map(year => (
              <button
                key={year}
                onClick={() => setSelectedYear(year)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${selectedYear === year
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
              >
                {year}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-effect rounded-2xl p-4 border border-white/10">
          <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
            Semester
          </label>
          <div className="flex flex-wrap gap-2">
            {semesters.map(sem => (
              <button
                key={sem}
                onClick={() => setSelectedSemester(sem)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${selectedSemester === sem
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
              >
                {sem}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-effect rounded-2xl p-4 border border-white/10">
          <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
            Division
          </label>
          <div className="flex flex-wrap gap-2">
            {loadingDivisions ? (
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl">
                <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-gray-400">Loading divisions...</span>
              </div>
            ) : availableDivisions.length === 0 ? (
              <div className="px-4 py-2 bg-white/5 rounded-xl text-sm text-gray-400">
                No divisions available
              </div>
            ) : (
              availableDivisions.map(div => (
                <button
                  key={div}
                  onClick={() => setSelectedDivision(div)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${selectedDivision === div
                    ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                >
                  {div}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Timetable Grid */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 overflow-x-auto">
        {/* Dynamic Time Slots Info */}
        {lectures.length > 0 && useDynamicSlots && (
          <div className="mb-4 p-3 bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-lg border border-green-500/20">
            <div className="flex items-center gap-2 text-sm">
              <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span className="text-green-400 font-medium">Dynamic Time Slots Active</span>
              <span className="text-gray-400">
                - Showing {timeSlots.length} time periods based on actual lecture schedules
              </span>
            </div>
          </div>
        )}

        {!useDynamicSlots && (
          <div className="mb-4 p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg border border-blue-500/20">
            <div className="flex items-center gap-2 text-sm">
              <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-blue-400 font-medium">Fixed Time Slots Active</span>
              <span className="text-gray-400">
                - Showing standard hourly time slots (8 AM - 5 PM)
              </span>
            </div>
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm rounded-2xl flex items-center justify-center z-20">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-gray-400">Loading timetable...</p>
            </div>
          </div>
        )}
        
        <div className="min-w-[900px]">
          {/* Header Row */}
          <div className="grid grid-cols-7 gap-3 mb-4">
            <div className="p-4 text-center font-semibold text-gray-400 text-sm bg-white/5 rounded-lg border border-white/10">
              Time
            </div>
            {days.map(day => (
              <div key={day} className="p-4 text-center font-semibold text-white bg-gradient-to-r from-purple-600/20 to-cyan-600/20 rounded-lg border border-purple-500/30">
                {day}
              </div>
            ))}
          </div>

          {/* Time Slots Rows */}
          {lectures.length === 0 && !loading ? (
            <div className="col-span-7 text-center py-12">
              <div className="w-16 h-16 bg-gray-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarIcon className="w-8 h-8 text-gray-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-400 mb-2">No Lectures Found</h3>
              <p className="text-sm text-gray-500 mb-2">
                No lectures are scheduled for {selectedYear} - {selectedSemester} - Division {selectedDivision}
              </p>
              <p className="text-xs text-gray-600 mb-4">
                💡 Time slots are generated dynamically based on actual lecture times. 
                Create some lectures in the "Create Schedule" tab to see dynamic time slots here.
              </p>
              <button
                onClick={fetchLectures}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl text-sm font-medium hover:shadow-lg transition-all"
              >
                Refresh Data
              </button>
            </div>
          ) : (
            timeSlots.map((timeSlot, timeIndex) => (
            <div key={timeIndex} className="grid grid-cols-7 gap-3 mb-3">
              {/* Time Column */}
              <div className="p-4 text-center text-sm text-gray-400 font-medium bg-white/5 rounded-lg border border-white/10 flex items-center justify-center">
                <div>
                  <ClockIcon className="w-4 h-4 mx-auto mb-2 text-purple-400" />
                  <div className="text-xs font-semibold">{timeSlot.startTime}</div>
                  <div className="text-xs">to</div>
                  <div className="text-xs font-semibold">{timeSlot.endTime}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {(() => {
                      const start = new Date(`2000-01-01T${timeSlot.startTime}`);
                      const end = new Date(`2000-01-01T${timeSlot.endTime}`);
                      const duration = (end.getTime() - start.getTime()) / (1000 * 60);
                      return `${duration}min`;
                    })()}
                  </div>
                </div>
              </div>

              {/* Day Columns */}
              {days.map(day => {
                const lecture = getLectureForSlot(day, timeSlot);
                
                return (
                  <div key={day} className="min-h-[100px] p-3 bg-white/5 rounded-lg border border-white/10 hover:border-purple-500/30 transition-all">
                  {lecture ? (
<div
  className="h-full rounded-lg p-3 border transition-all cursor-pointer group"
  onClick={() => {
    setEditingLecture(lecture);
    setEditForm({
      title: lecture.title,
      lectureDate: lecture.lectureDate,
      startTime: lecture.startTime,
      endTime: lecture.endTime,
      location: lecture.location,
      lectureType: lecture.lectureType,
      notes: lecture.notes,
      semester: lecture.semester,
      division: lecture.division,
      year: lecture.year,
      subjectId: lecture.subjectId,
      facultyId: lecture.facultyId,
      departmentId: lecture.departmentId,
      week_day: lecture.week_day,
    });
  }}
>

    {/* SUBJECT CODE */}
    <div className="flex items-center gap-2 mb-2">
      <BookIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
      <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
        {getSubjectCode(lecture.subjectId)}
      </span>
    </div>

    {/* SUBJECT NAME */}
    <div className="text-xs text-gray-700 dark:text-gray-200 mb-2 line-clamp-2">
      {getSubjectName(lecture.subjectId)}
    </div>

    {/* FACULTY */}
    <div className="flex items-center gap-2 mb-2">
      <FacultyIcon className="w-3 h-3 text-green-600 dark:text-green-400" />
      <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
        {getFacultyName(lecture.facultyId)}
      </span>
    </div>

     {/* LOCATION */}
{lecture.location && (
  <div className="flex items-center gap-2 mb-2">
    <svg
      className="w-3 h-3 text-orange-500 dark:text-orange-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
    <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
      {lecture.location}
    </span>
  </div>
)}


    {/* NOTES */}
    {lecture.notes && (
      <div className="text-xs text-purple-600 dark:text-purple-300 truncate mb-1">
        📍 {lecture.notes}
      </div>
    )}

    {/* FOOTER */}
    <div className="flex items-center justify-between">
      <div className="text-xs text-gray-600 dark:text-gray-400">
        {lecture.lectureType === 'lab' ? '🧪 Lab' : '📚 Theory'}
      </div>

      {/* <div
        className="text-xs text-purple-600 dark:text-purple-300
                   opacity-0 group-hover:opacity-100 transition-opacity"
      >
        Click for details
      </div> */}
    </div>
  </div>
) : (
  <div className="h-full flex items-center justify-center">
    <div className="text-center text-gray-500 dark:text-gray-400">
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center mx-auto mb-2
                   bg-gray-200 dark:bg-gray-600/20"
      >
        <span className="text-sm">-</span>
      </div>
      <div className="text-xs">Free Period</div>
    </div>
  </div>
)}

                  </div>
                );
              })}
            </div>
          ))
          )}
        </div>
      </div>

      {/* Debug Info (can be removed in production) */}
      {!loading && (
        <div className="relative z-10 glass-effect rounded-2xl p-4 border border-white/10 bg-black/20">
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>API Status:</span>
            <span>Dept: {departmentId ? '✅' : '❌'}</span>
            <span>HOD ID: {localStorage.getItem('user_id') ? '✅' : '❌'}</span>
            <span>Subjects: {subjects.length}</span>
            <span>Faculty: {faculty.length}</span>
            <span>Lectures: {lectures.length}</span>
            <span>Divisions: {availableDivisions.length} ({availableDivisions.join(', ')})</span>
            <span>Filters: {selectedYear}-{selectedSemester}-{selectedDivision}</span>
            {lectures.length === 0 && (
              <span className="text-yellow-400">⚠️ No lectures found in database</span>
            )}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-effect rounded-2xl p-4 border border-white/10 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mx-auto mb-2">
            <CalendarIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-bold text-white">{lectures.length}</h3>
          <p className="text-sm text-gray-400">Total Lectures</p>
        </div>

        <div className="glass-effect rounded-2xl p-4 border border-white/10 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mx-auto mb-2">
            <BookIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-bold text-white">{new Set(lectures.map(l => l.subjectId)).size}</h3>
          <p className="text-sm text-gray-400">Subjects</p>
        </div>

        <div className="glass-effect rounded-2xl p-4 border border-white/10 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mx-auto mb-2">
            <FacultyIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-bold text-white">{new Set(lectures.map(l => l.facultyId)).size}</h3>
          <p className="text-sm text-gray-400">Faculty</p>
        </div>

        <div className="glass-effect rounded-2xl p-4 border border-white/10 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center mx-auto mb-2">
            <ClockIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-bold text-white">
            {lectures.reduce((total, lecture) => {
              const start = new Date(`2000-01-01T${lecture.startTime}`);
              const end = new Date(`2000-01-01T${lecture.endTime}`);
              return total + (end.getTime() - start.getTime()) / (1000 * 60 * 60);
            }, 0).toFixed(1)}
          </h3>
          <p className="text-sm text-gray-400">Hours/Week</p>
        </div>
      </div>

      

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
      {editingLecture && (
  <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
    <div className="bg-gray-900 p-6 rounded-2xl w-full max-w-lg border border-white/10 overflow-y-auto max-h-[90vh]">
      <h2 className="text-lg font-bold mb-4 text-white">Edit Lecture</h2>

      {/* SUBJECT */}
      <label className="text-xs text-gray-400">Subject</label>
      <select
        value={editForm.subjectId || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, subjectId: e.target.value })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      >
        {subjects.map(sub => (
          <option key={sub.id} value={sub.id}>
            {sub.name} ({sub.code})
          </option>
        ))}
      </select>

      {/* FACULTY */}
      <label className="text-xs text-gray-400">Faculty</label>
      <select
        value={editForm.facultyId || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, facultyId: e.target.value })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      >
        {faculty.map(f => (
          <option key={f.id} value={f.id}>
            {f.fullname}
          </option>
        ))}
      </select>

      {/* DATE */}
      <label className="text-xs text-gray-400">Date</label>
      <input
        type="date"
        value={editForm.lectureDate?.split('T')[0] || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, lectureDate: e.target.value })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      />

      {/* START TIME */}
      <label className="text-xs text-gray-400">Start Time</label>
      <input
        type="time"
        value={editForm.startTime || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, startTime: e.target.value })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      />

      {/* END TIME */}
      <label className="text-xs text-gray-400">End Time</label>
      <input
        type="time"
        value={editForm.endTime || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, endTime: e.target.value })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      />

      {/* LOCATION */}
      <label className="text-xs text-gray-400">Location</label>
      <input
        type="text"
        value={editForm.location || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, location: e.target.value })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      />

      {/* TYPE */}
      <label className="text-xs text-gray-400">Lecture Type</label>
      <select
        value={editForm.lectureType || 'theory'}
        onChange={(e) =>
          setEditForm({
            ...editForm,
            lectureType: e.target.value as 'theory' | 'lab',
          })
        }
        className="w-full mb-3 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      >
        <option value="theory">Theory</option>
        <option value="lab">Lab</option>
      </select>

      {/* NOTES */}
      <label className="text-xs text-gray-400">Notes</label>
      <textarea
        value={editForm.notes || ''}
        onChange={(e) =>
          setEditForm({ ...editForm, notes: e.target.value })
        }
        className="w-full mb-4 p-2 rounded-lg bg-white/10 text-white border border-white/10"
      />

      <div className="flex justify-between">
        {/* DELETE BUTTON */}
        <button
          onClick={async () => {
            if (!editingLecture) return;
            await deleteLecture(editingLecture.id);
            setEditingLecture(null);
            fetchLectures();
          }}
          className="px-4 py-2 bg-red-600 rounded-lg text-white"
        >
          Delete
        </button>

        <div className="flex gap-3">
          <button
            onClick={() => setEditingLecture(null)}
            className="px-4 py-2 bg-gray-600 rounded-lg text-white"
          >
            Cancel
          </button>

          <button
            onClick={async () => {
              if (!editingLecture) return;

              const result = await editLecture(
                editingLecture.id,
                editForm
              );

              if (result.success) {
                setEditingLecture(null);
                fetchLectures();
              } else {
                alert(result.error);
              }
            }}
            className="px-4 py-2 bg-purple-600 rounded-lg text-white"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  </div>
)}

    </div>
  );
};

export default TimetableView;