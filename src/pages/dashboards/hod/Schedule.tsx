import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { CalendarIcon, ClockIcon, BookIcon, FacultyIcon } from '../../../components/icons/DashboardIcons';
import { createLecture, deleteLecture, getLecturesForHOD, type Lecture } from '../../../api/lectureApi';
import type { Subject } from '../../../api/organizationApi';
import { getAllSubjects, getSubjectFaculty, getDivisionsByDepartment } from '../../../api/organizationApi';
import { getUsersByRole } from '../../../api/userApi';
import { getCoursesByDepartment, type Course } from '../../../api/courseApi';
import LectureCalendar from './LectureCalendar';
import AlertModal from '../../../components/AlertModal';

type Day = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

interface ScheduleSlot {
  id: string;
  lectureId?: string;
  day: Day;
  startTime: string;
  endTime: string;
  subjectId: string;
  facultyId: string;
  lectureType: 'theory' | 'practical';
  location?: string; // Add location field
}

interface FacultyMember {
  id: string;
  fullname: string;
  email: string;
  departmentId?: string;
}


const years = ['FE', 'SE', 'TE', 'BE'];
const semesters = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];
const days: Day[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const HODSchedule: React.FC = () => {
  const [currentView, setCurrentView] = useState<'create' | 'calendar'>('create');
  const [selectedYear, setSelectedYear] = useState<string>('SE');
  const [selectedSemester, setSelectedSemester] = useState<string>('Sem 3');
  const [selectedDivision, setSelectedDivision] = useState<string>('A');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<Day>('Monday');
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });

  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [subjectFacultyMap, setSubjectFacultyMap] = useState<Record<string, FacultyMember[]>>({});
  const [loading, setLoading] = useState(false);
  const [loadingLectures, setLoadingLectures] = useState(false);
  const [availableDivisions, setAvailableDivisions] = useState<string[]>([]);
  const [loadingDivisions, setLoadingDivisions] = useState(false);

  const departmentId = localStorage.getItem('department_id') || '';
  const hodId = localStorage.getItem('user_id') || '';

  const getDayEnum = (day: Day): string => day.toLowerCase();

  useEffect(() => {
    fetchSubjectsAndFaculty();
    fetchAvailableDivisions();
    fetchCourses();
  }, []);

  useEffect(() => {
    fetchExistingLectures();
  }, [selectedYear, selectedSemester, selectedDivision, selectedDay, hodId]);

  useEffect(() => {
    fetchSubjectsAndFaculty();
  }, [selectedCourse]);

  const fetchExistingLectures = async () => {
    if (!hodId) {
      console.log('No HOD ID found, skipping lecture fetch');
      return;
    }

    console.log('Fetching existing lectures for:', {
      hodId,
      year: getYearNumber(selectedYear),
      semester: getSemesterEnum(selectedSemester),
      division: selectedDivision.toLowerCase(),
      week_day: getDayEnum(selectedDay)
    });

    setLoadingLectures(true);
    try {
      const response = await getLecturesForHOD({
        hodId: hodId,
        year: getYearNumber(selectedYear),
        semester: getSemesterEnum(selectedSemester),
        division: selectedDivision.toUpperCase(),
        week_day: getDayEnum(selectedDay)
      });

      console.log('Lectures API response:', response);

      if (response.success && response.data) {
        const existingSlots = response.data.map((lecture: Lecture) => ({
          id: `existing-${lecture.id}`,
          lectureId: lecture.id,
          day: capitalizeFirstLetter(lecture.week_day) as Day,
          startTime: lecture.startTime,
          endTime: lecture.endTime,
          subjectId: lecture.subjectId,
          facultyId: lecture.facultyId,
          lectureType: lecture.lectureType === 'lab' ? 'practical' : 'theory' as 'theory' | 'practical',
          location: lecture.location || '' // Include location from existing lecture
        }));

        console.log('Converted to slots:', existingSlots);
        setSlots(existingSlots);
      } else {
        console.log('No lectures found or API error:', response.error);
        setSlots([]);
      }
    } catch (error) {
      console.error('Error fetching existing lectures:', error);
      setSlots([]);
    } finally {
      setLoadingLectures(false);
    }
  };

  const capitalizeFirstLetter = (str: string): string => {
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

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
    return semesterMap[semester] || 'first';
  };

  const fetchSubjectsAndFaculty = async () => {
    setLoading(true);
    try {
      const subjectsResponse = await getAllSubjects();
      let departmentSubjects = subjectsResponse?.filter(subject =>
        subject.departmentId === departmentId
      ) || [];

      // Filter by selected course if one is selected
      if (selectedCourse) {
        departmentSubjects = departmentSubjects.filter(subject =>
          (subject as any).courseId === selectedCourse
        );
      }

      setSubjects(departmentSubjects);

      const facultyResponse = await getUsersByRole('faculty');
      if (facultyResponse.success && facultyResponse.data) {
        const departmentFaculty = facultyResponse.data.filter(member =>
          member.departmentId === departmentId
        );
        setFaculty(departmentFaculty);
      }

      const subjectFacultyMapping: Record<string, FacultyMember[]> = {};
      for (const subject of departmentSubjects) {
        try {
          const subjectFacultyResponse = await getSubjectFaculty(subject.id);
          if (subjectFacultyResponse.success && subjectFacultyResponse.faculty) {
            const assignedFaculty = subjectFacultyResponse.faculty.map(f => ({
              id: f.id,
              fullname: f.fullname || f.name,
              email: f.email,
              departmentId: f.departmentId
            }));
            subjectFacultyMapping[subject.id] = assignedFaculty;
          } else {
            subjectFacultyMapping[subject.id] = [];
          }
        } catch (error) {
          subjectFacultyMapping[subject.id] = [];
        }
      }

      setSubjectFacultyMap(subjectFacultyMapping);
    } catch (error) {
      console.error('Error fetching subjects and faculty:', error);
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

      // Use the new API to get divisions for the department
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
        // Set first course as selected if available
        if (response.courses.length > 0 && !selectedCourse) {
          setSelectedCourse(response.courses[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const getNextDateForDay = (day: Day): string => {
    const dayIndexMap: Record<Day, number> = {
      Monday: 1,
      Tuesday: 2,
      Wednesday: 3,
      Thursday: 4,
      Friday: 5,
      Saturday: 6,
    };

    const today = new Date();
    const targetDay = dayIndexMap[day];
    const currentDay = today.getDay();

    const diff = (targetDay + 7 - currentDay) % 7 || 7;
    const result = new Date(today);
    result.setDate(today.getDate() + diff);

    return result.toISOString().split('T')[0]; // YYYY-MM-DD
  };

  const handleAddSlot = () => {
    const newSlot: ScheduleSlot = {
      id: crypto.randomUUID(),
      day: selectedDay,
      startTime: '09:00',
      endTime: '10:00',
      subjectId: '',
      facultyId: '',
      lectureType: 'theory',
      location: '', // Initialize with empty location
    };
    setSlots(prev => [...prev, newSlot]);
  };

  const handleSaveSlot = async (slot: ScheduleSlot) => {
    if (!slot.subjectId || !slot.facultyId || !slot.startTime || !slot.endTime) {
      setAlertModal({
        isOpen: true,
        message: 'Please fill in all required fields (subject, faculty, start time, end time)',
        type: 'warning'
      });
      return;
    }

    if (!departmentId) {
      setAlertModal({
        isOpen: true,
        message: 'Department ID not found. Please ensure you are logged in as HOD.',
        type: 'error'
      });
      return;
    }

    const facultyConflict = slots.find(s =>
      s.id !== slot.id &&
      s.facultyId === slot.facultyId &&
      s.day === slot.day &&
      (
        slot.startTime < s.endTime &&
        slot.endTime > s.startTime
      )
    );

    if (facultyConflict) {
      setAlertModal({
        isOpen: true,
        message: 'This faculty already has a lecture at this time',
        type: 'warning'
      });
      return;
    }

    const response = await createLecture({
      title: subjects.find(s => s.id === slot.subjectId)?.name || 'Lecture',
      lectureDate: getNextDateForDay(slot.day),
      startTime: slot.startTime,
      endTime: slot.endTime,
      facultyId: slot.facultyId,
      subjectId: slot.subjectId,
      departmentId: departmentId || 'unknown-dept',
      semester: getSemesterEnum(selectedSemester),
      division: selectedDivision.toUpperCase(),
      year: getYearNumber(selectedYear),
      week_day: getDayEnum(slot.day),
      lectureType: slot.lectureType,
      location: slot.location || '', // Use the location from the form input
    });

    if (!response.success || !response.data) {
      console.error('Failed to create lecture:', response.error);
      setAlertModal({
        isOpen: true,
        message: response.error || 'Failed to save lecture',
        type: 'error'
      });
      return;
    }

    const lectureId = response.data.id;

    setSlots(prev =>
      prev.map(s =>
        s.id === slot.id ? { ...s, lectureId } : s
      )
    );

    setAlertModal({
      isOpen: true,
      message: 'Lecture saved successfully!',
      type: 'success'
    });
  };

  const getYearNumber = (year: string): number => {
    const yearMap: Record<string, number> = {
      'FE': 1,
      'SE': 2,
      'TE': 3,
      'BE': 4
    };
    return yearMap[year] || 1;
  };

  const updateSlot = (id: string, field: keyof Omit<ScheduleSlot, 'id' | 'day'>, value: string) => {
    setSlots(prev =>
      prev.map(slot => {
        if (slot.id === id) {
          const updatedSlot = { ...slot, [field]: value };

          if (field === 'subjectId' && value) {
            const subjectFaculty = getFacultyForSubject(value);
            if (subjectFaculty.length === 1) {
              updatedSlot.facultyId = subjectFaculty[0].id;
            } else if (subjectFaculty.length === 0) {
              updatedSlot.facultyId = '';
            } else {
              updatedSlot.facultyId = '';
            }
          }

          return updatedSlot;
        }
        return slot;
      })
    );
  };

  const getFacultyForSubject = (subjectId: string) => {
    const assignedFaculty = subjectFacultyMap[subjectId] || [];
    return assignedFaculty;
  };

  const getAvailableFacultyForSlot = (slot: ScheduleSlot) => {
    if (!slot.subjectId) {
      return faculty;
    }

    const assignedFaculty = getFacultyForSubject(slot.subjectId);

    if (assignedFaculty.length === 0) {
      return faculty;
    }

    return assignedFaculty;
  };

  const removeSlot = async (id: string) => {
    const slot = slots.find(s => s.id === id);
    if (!slot) return;

    if (slot.lectureId) {
      const response = await deleteLecture(slot.lectureId);
      if (!response.success) {
        setAlertModal({
          isOpen: true,
          message: response.error || 'Failed to delete lecture',
          type: 'error'
        });
        return;
      }
    }

    setSlots(prev => prev.filter(slot => slot.id !== id));
  };


  const filteredSlots = slots
    .filter(slot => slot.day === selectedDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Header with View Toggle */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="animate-slide-up-fade">
          <h1 className="text-4xl font-bold gradient-text mb-2">
            {currentView === 'create' ? 'Create Weekly Schedule' : 'Weekly Timetable'}
          </h1>
          <p className="text-gray-400">
            {currentView === 'create'
              ? 'Design a weekly timetable for your department. Subjects are filtered by your department, and faculty selection is automatically optimized based on subject choice.'
              : 'View the complete weekly timetable in traditional format with time slots and days'
            }
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="glass-effect rounded-2xl p-1 border border-white/10 flex">
            <button
              onClick={() => setCurrentView('create')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${currentView === 'create'
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
                }`}
            >
              Create Schedule
            </button>
            <button
              onClick={() => setCurrentView('calendar')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${currentView === 'calendar'
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
                }`}
            >
              View Timetable
            </button>
          </div>

          <div className="glass-effect rounded-2xl px-4 py-2 border border-white/10 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-white" />
            <span className="text-sm text-gray-400">
              {loading ? 'Loading data...' : `${subjects.length} subjects, ${faculty.length} faculty`}
            </span>
            <button
              onClick={() => {
                fetchSubjectsAndFaculty();
                fetchAvailableDivisions();
                fetchCourses();
                fetchExistingLectures();
              }}
              className="ml-2 px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded hover:bg-blue-500/30 transition-all"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {currentView === 'calendar' ? (
        <LectureCalendar />
      ) : (
        <>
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

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[2fr,1fr] gap-6">
            <div className="glass-effect rounded-2xl p-4 border border-white/10">
              <div className="flex flex-wrap gap-3 mb-4">
                {days.map(day => (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${selectedDay === day
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                      }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <ClockIcon className="w-5 h-5 text-white" />
                  {selectedDay} slots
                  {filteredSlots.length > 0 && (
                    <span className="text-xs text-gray-400 ml-2">
                      ({filteredSlots.filter(s => s.lectureId).length} saved, {filteredSlots.filter(s => !s.lectureId).length} new)
                    </span>
                  )}
                </h2>
                <button onClick={handleAddSlot} className="px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl text-sm font-medium hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center gap-2">
                  <span>+ Add Time Slot</span>
                </button>
              </div>

             {loadingLectures ? (
  <div className="border border-dashed border-gray-300 dark:border-white/15 
                  rounded-2xl p-8 text-center 
                  text-gray-600 dark:text-gray-400 text-sm
                  bg-white dark:bg-transparent">
    Loading existing lectures for {selectedDay}...
  </div>
) : filteredSlots.length === 0 ? (
  <div className="border border-dashed border-gray-300 dark:border-white/15 
                  rounded-2xl p-8 text-center 
                  text-gray-600 dark:text-gray-400 text-sm
                  bg-white dark:bg-transparent">
    No slots added for {selectedDay}. Click “Add Time Slot” to start building the timetable.
  </div>
) : (
  <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
    {filteredSlots.map(slot => (
      <div
        key={slot.id}
        className={`rounded-2xl p-4 border transition-all duration-300 
                    flex flex-col md:flex-row gap-3 items-start md:items-center
                    bg-white dark:bg-black/40
                    ${
                      slot.lectureId
                        ? 'border-green-500/40 bg-green-50 dark:bg-green-500/5'
                        : 'border-gray-200 dark:border-white/10 hover:border-purple-400 dark:hover:border-purple-500/50'
                    }`}
      >
        

        {/* TIME */}
        <div className="flex items-center gap-3 w-full md:w-2/12">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 
                          rounded-xl flex items-center justify-center">
            <ClockIcon className="w-5 h-5 text-white" />
          </div>

          <div className="flex flex-col gap-1">
            <input
              type="time"
              value={slot.startTime}
              onChange={e => updateSlot(slot.id, 'startTime', e.target.value)}
              disabled={!!slot.lectureId}
              className={`border border-gray-300 dark:border-gray-600
                         rounded-lg px-2 py-1 text-xs
                         text-gray-900 dark:text-white
                         focus:outline-none focus:border-purple-500
                         ${!!slot.lectureId 
                           ? 'bg-gray-200 dark:bg-gray-700/50 cursor-not-allowed opacity-60' 
                           : 'bg-gray-100 dark:bg-gray-800'
                         }`}
            />
            <input
              type="time"
              value={slot.endTime}
              onChange={e => updateSlot(slot.id, 'endTime', e.target.value)}
              disabled={!!slot.lectureId}
              className={`border border-gray-300 dark:border-gray-600
                         rounded-lg px-2 py-1 text-xs
                         text-gray-900 dark:text-white
                         focus:outline-none focus:border-purple-500
                         ${!!slot.lectureId 
                           ? 'bg-gray-200 dark:bg-gray-700/50 cursor-not-allowed opacity-60' 
                           : 'bg-gray-100 dark:bg-gray-800'
                         }`}
            />
          </div>
        </div>

        {/* FORM GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 flex-1 w-full">
          {/* COURSE INFO */}
          {selectedCourse && (
            <div>
              <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                Course
              </label>
              <div className="px-3 py-2 rounded-lg text-sm
                           bg-blue-50 dark:bg-blue-500/10
                           border border-blue-200 dark:border-blue-500/30
                           text-blue-900 dark:text-blue-300">
                <p className="font-semibold">{courses.find(c => c.id === selectedCourse)?.code}</p>
                <p className="text-xs opacity-75">{courses.find(c => c.id === selectedCourse)?.name}</p>
              </div>
            </div>
          )}

          {/* SUBJECT */}
          <div>
            <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
              Subject
            </label>
            <div className="relative">
              <span className="absolute left-2 top-1/2 -translate-y-1/2">
                <BookIcon className="w-4 h-4 text-purple-500" />
              </span>
              <select
                value={slot.subjectId}
                onChange={e => updateSlot(slot.id, 'subjectId', e.target.value)}
                disabled={!!slot.lectureId}
                className={`w-full pl-8 pr-3 py-2 rounded-lg text-sm
                           border border-gray-300 dark:border-white/10
                           text-gray-900 dark:text-white
                           focus:outline-none focus:border-purple-500
                           ${!!slot.lectureId 
                             ? 'bg-gray-200 dark:bg-gray-700/50 cursor-not-allowed opacity-60' 
                             : 'bg-gray-100 dark:bg-black/40'
                           }`}
              >
                <option value="">Select Subject</option>
                {subjects.length > 0 ? (
                  subjects.map(subject => (
                    <option
                      key={subject.id}
                      value={subject.id}
                      className="bg-white dark:bg-gray-800"
                    >
                      {subject.name} ({subject.code})
                    </option>
                  ))
                ) : (
                  <option disabled className="bg-white dark:bg-gray-800 text-gray-500">
                    {loading ? 'Loading subjects...' : 'No subjects available'}
                  </option>
                )}
              </select>
            </div>
            {subjects.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                {selectedCourse ? 'Subjects from selected course' : 'All department subjects'}
              </p>
            )}
          </div>

          {/* FACULTY */}
          <div>
            <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
              Faculty
            </label>
            <div className="relative">
              <span className="absolute left-2 top-1/2 -translate-y-1/2">
                <FacultyIcon className="w-4 h-4 text-cyan-500" />
              </span>
              <select
                value={slot.facultyId}
                onChange={e => updateSlot(slot.id, 'facultyId', e.target.value)}
                disabled={!!slot.lectureId}
                className={`w-full pl-8 pr-3 py-2 rounded-lg text-sm
                           border border-gray-300 dark:border-white/10
                           text-gray-900 dark:text-white
                           focus:outline-none focus:border-purple-500
                           ${!!slot.lectureId 
                             ? 'bg-gray-200 dark:bg-gray-700/50 cursor-not-allowed opacity-60' 
                             : 'bg-gray-100 dark:bg-black/40'
                           }`}
              >
                <option value="">Select Faculty</option>
                {getAvailableFacultyForSlot(slot).length > 0 ? (
                  getAvailableFacultyForSlot(slot).map(f => (
                    <option key={f.id} value={f.id} className="bg-white dark:bg-gray-800">
                      {f.fullname}
                    </option>
                  ))
                ) : (
                  <option disabled className="bg-white dark:bg-gray-800 text-gray-500">
                    {loading
                      ? 'Loading faculty...'
                      : slot.subjectId
                      ? 'No faculty assigned'
                      : 'Select subject first'}
                  </option>
                )}
              </select>
            </div>

            {slot.subjectId && (
              <p className="text-xs text-gray-500 mt-1">
                {(() => {
                  const assignedFaculty = getFacultyForSubject(slot.subjectId);
                  if (assignedFaculty.length === 0) return 'No faculty assigned';
                  if (assignedFaculty.length === 1) return 'Auto-selected assigned faculty';
                  return `${assignedFaculty.length} faculty assigned`;
                })()}
              </p>
            )}
          </div>

          {/* LECTURE TYPE */}
          <div>
            <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
              Lecture Type
            </label>
            <select
              value={slot.lectureType}
              onChange={e => updateSlot(slot.id, 'lectureType', e.target.value as any)}
              disabled={!!slot.lectureId}
              className={`w-full px-3 py-2 rounded-lg text-sm
                         border border-gray-300 dark:border-white/10
                         text-gray-900 dark:text-white
                         ${!!slot.lectureId 
                           ? 'bg-gray-200 dark:bg-gray-700/50 cursor-not-allowed opacity-60' 
                           : 'bg-gray-100 dark:bg-black/40'
                         }`}
            >
              <option value="theory">Theory</option>
              <option value="practical">Practical</option>
            </select>
          </div>

          {/* LOCATION */}
          <div>
            <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
              Location
            </label>
            <input
              type="text"
              value={slot.location || ''}
              onChange={e => updateSlot(slot.id, 'location', e.target.value)}
              disabled={!!slot.lectureId}
              placeholder="e.g., Room 301, Lab A, Hall B"
              className={`w-full px-3 py-2 rounded-lg text-sm
                         border border-gray-300 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-500 dark:placeholder-gray-400
                         focus:outline-none focus:border-purple-500
                         ${!!slot.lectureId 
                           ? 'bg-gray-200 dark:bg-gray-700/50 cursor-not-allowed opacity-60' 
                           : 'bg-gray-100 dark:bg-black/40'
                         }`}
            />
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex gap-2 self-stretch md:self-center">
          <button
            onClick={() => handleSaveSlot(slot)}
            disabled={!!slot.lectureId}
            className={`text-xs px-3 py-1 rounded-lg transition-all
              ${
                slot.lectureId
                  ? 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400 cursor-not-allowed'
                  : 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-500/30'
              }`}
          >
            {slot.lectureId ? 'Saved' : 'Save'}
          </button>

          <button
            onClick={() => removeSlot(slot.id)}
            className="text-xs px-3 py-1 rounded-lg transition-all
                       bg-red-100 dark:bg-red-500/10
                       text-red-600 dark:text-red-400
                       hover:bg-red-200 dark:hover:bg-red-500/20"
          >
            {slot.lectureId ? 'Delete' : 'Remove'}
          </button>
        </div>
      </div>
    ))}
  </div>
)}

            </div>

            <div className="glass-effect rounded-2xl p-5 border border-white/10 flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-white" />
                Weekly Overview
              </h3>

              <div className="space-y-2 text-sm text-gray-300">
                {selectedCourse && (
                  <p>
                    <span className="text-gray-400">Course:</span>{' '}
                    <span className="font-semibold text-white">
                      {courses.find(c => c.id === selectedCourse)?.code} - {courses.find(c => c.id === selectedCourse)?.name}
                    </span>
                  </p>
                )}
                <p>
                  <span className="text-gray-400">Year:</span>{' '}
                  <span className="font-semibold text-white">{selectedYear}</span>
                </p>
                <p>
                  <span className="text-gray-400">Semester:</span>{' '}
                  <span className="font-semibold text-white">{selectedSemester}</span>
                </p>
                <p>
                  <span className="text-gray-400">Division:</span>{' '}
                  <span className="font-semibold text-white">{selectedDivision}</span>
                </p>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2 text-sm text-gray-300">
                <p>
                  <span className="text-gray-400">Total Slots (week):</span>{' '}
                  <span className="font-semibold text-white">{slots.length}</span>
                </p>
                <p>
                  <span className="text-gray-400">Days configured:</span>{' '}
                  <span className="font-semibold text-white">
                    {new Set(slots.map(s => s.day)).size}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
};

export default HODSchedule;


