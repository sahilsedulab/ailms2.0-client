import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { CalendarIcon, ClockIcon, BookIcon } from '../../../components/icons/DashboardIcons';
import { getLecturesForStudent, getTestsForStudent, type Lecture } from '../../../api/lectureApi';
import { getStudentVivas, joinViva, getVivaSchedulesForStudent } from '../../../api/vivaApi';
import {
  markAttendance,
  checkAttendanceStatus,
  type MarkAttendanceRequest
} from '../../../api/attendanceApi';
import Notification from '../../../components/Notification';
import { useNavigate } from 'react-router-dom';
import { getTestAttemptByStudent } from '../../../api/onlineTestApi';
import VivaRoom from '../../../components/vivaroom';
import { getOnlineLectureForLecture, joinOnlineLecture } from '../../../api/onlinelectureApi';
import { io } from 'socket.io-client';
import { formatNumber } from '@/utils/numberUtils';

interface StudentLectureUI {
  id: string;
  day: string;
  time: string;
  courseName: string;
  courseCode: string;
  instructor: string;
  room: string;
  type: 'theory' | 'lab';
  year: string;
  semester: string;
  division: string;
  attendanceStatus?: {
    isMarked: boolean;
    status?: 'present' | 'absent' | 'late';
    markedAt?: Date;
  };
}
interface StudentTestUI {
  id: string;
  name: string;
  subject: string;
  date: string;
  time: string;
  duration: string;
  status: 'ACTIVE';
  hasAttempt?: boolean;
  attemptStatus?: 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATED' | 'VIOLATEDRULES';
}

const StudentSchedule: React.FC = () => {
  const studentId = localStorage.getItem('user_id') || '';
  const [showStartTestModal, setShowStartTestModal] = useState(false);
  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [startTestLoading, setStartTestLoading] = useState(false);
  const [tests, setTests] = useState<StudentTestUI[]>([]);
  const [testsLoading, setTestsLoading] = useState(false);
  const [testsError, setTestsError] = useState<string | null>(null);
  const [vivas, setVivas] = useState<any[]>([]);
  const [vivasLoading, setVivasLoading] = useState(false);
  const [activeViva, setActiveViva] = useState<any>(null);
  const [vivaSchedules, setVivaSchedules] = useState<any[]>([]);
  const [vivaSchedulesLoading, setVivaSchedulesLoading] = useState(false);
  const navigate = useNavigate();
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [schedule, setSchedule] = useState<StudentLectureUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showAttendanceCalendar, setShowAttendanceCalendar] = useState(false);
  const [selectedLecture, setSelectedLecture] = useState<StudentLectureUI | null>(null);
  const [selectedCalendarLecture, setSelectedCalendarLecture] = useState<StudentLectureUI | null>(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [attendanceStatuses, setAttendanceStatuses] = useState<Map<string, any>>(new Map());
  const [checkingAttendance, setCheckingAttendance] = useState<Set<string>>(new Set());
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string; isVisible: boolean; }>({
    type: 'info',
    message: '',
    isVisible: false,
  });
  const [onlineLectures, setOnlineLectures] = useState<Map<string, any>>(new Map());
  const [loadingOnlineLectures, setLoadingOnlineLectures] = useState<Set<string>>(new Set());
  const [showJoinOnlineModal, setShowJoinOnlineModal] = useState(false);
  const [selectedOnlineLecture, setSelectedOnlineLecture] = useState<any>(null);
  const [joiningOnlineLecture, setJoiningOnlineLecture] = useState(false);
  const [activeLectures, setActiveLectures] = useState<Set<string>>(new Set());

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({
      type,
      message,
      isVisible: true,
    });
  };

  const hideNotification = () => {
    setNotification(prev => ({ ...prev, isVisible: false }));
  };

  // Check if online lecture exists for a specific lecture
  const checkOnlineLecture = async (lectureId: string) => {
    if (loadingOnlineLectures.has(lectureId)) return;

    setLoadingOnlineLectures(prev => new Set(prev).add(lectureId));

    try {
      const response = await getOnlineLectureForLecture(lectureId);
      if (response.success && response.data) {
        setOnlineLectures(prev => new Map(prev).set(lectureId, response.data));
        // If online lecture exists, add to active lectures
        setActiveLectures(prev => {
          const newSet = new Set(prev);
          newSet.add(lectureId);
          return newSet;
        });
      } else {
        setOnlineLectures(prev => new Map(prev).set(lectureId, null));
        // Remove from active if it doesn't exist
        setActiveLectures(prev => {
          const newSet = new Set(prev);
          newSet.delete(lectureId);
          return newSet;
        });
      }
    } catch (error) {
      console.error('Failed to check online lecture:', error);
      setOnlineLectures(prev => new Map(prev).set(lectureId, null));
    } finally {
      setLoadingOnlineLectures(prev => {
        const newSet = new Set(prev);
        newSet.delete(lectureId);
        return newSet;
      });
    }
  };

  // Check online lectures for all lectures of the selected day
  const checkAllOnlineLectures = async (lectures: StudentLectureUI[]) => {
    const promises = lectures.map(lecture => checkOnlineLecture(lecture.id));
    await Promise.all(promises);
  };

  // Handle joining online lecture
  const handleJoinOnlineLecture = (lecture: StudentLectureUI) => {
    const onlineLecture = onlineLectures.get(lecture.id);
    if (onlineLecture) {
      setSelectedOnlineLecture({ ...onlineLecture, lecture });
      setShowJoinOnlineModal(true);
    }
  };

  // Confirm joining online lecture
  const handleConfirmJoinOnlineLecture = async () => {
    if (!selectedOnlineLecture) return;

    // ✅ 🔥 ADD THIS CHECK HERE
    const lectureId = selectedOnlineLecture.lecture?.id;

    if (!lectureId || !activeLectures.has(lectureId)) {
      showNotification('error', 'Lecture has already ended');
      setShowJoinOnlineModal(false);
      return;
    }

    try {
      setJoiningOnlineLecture(true);

      const res = await joinOnlineLecture(selectedOnlineLecture.id);

      if (!res.success || !res.data) {
        showNotification('error', 'Failed to join online lecture');
        return;
      }

      showNotification('success', 'Joined online lecture successfully');
      setShowJoinOnlineModal(false);

      navigate(`/dashboard/online-lecture/${res.data.id}`, {
        state: { role: 'student' }
      });

    } catch (err) {
      console.error(err);
      showNotification('error', 'Failed to join online lecture');
    } finally {
      setJoiningOnlineLecture(false);
    }
  };


  // Check attendance status for a lecture
  const checkLectureAttendanceStatus = async (lectureId: string) => {
    if (checkingAttendance.has(lectureId)) return;

    setCheckingAttendance(prev => new Set(prev).add(lectureId));

    try {
      const response = await checkAttendanceStatus(lectureId);
      if (response.success && response.data) {
        setAttendanceStatuses(prev => new Map(prev).set(lectureId, response.data));
      }
    } catch (error) {
      console.error('Failed to check attendance status:', error);
    } finally {
      setCheckingAttendance(prev => {
        const newSet = new Set(prev);
        newSet.delete(lectureId);
        return newSet;
      });
    }
  };

  // Check attendance status for all lectures of the selected day
  const checkAllAttendanceStatuses = async (lectures: StudentLectureUI[]) => {
    const promises = lectures.map(lecture => checkLectureAttendanceStatus(lecture.id));
    await Promise.all(promises);
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    const fetchLectures = async () => {
      setLoading(true);
      setError(null);

      try {
        console.log('Fetching lectures for student...');
        const res = await getLecturesForStudent();

        console.log('API Response:', res);

        if (!res.success) {
          const errorMessage = res.error || 'Failed to fetch lectures';
          console.error('API Error:', errorMessage);
          setError(errorMessage);
          setLoading(false);
          return;
        }

        if (!res.data || res.data.length === 0) {
          console.log('No lectures found for student');
          setSchedule([]);
          setLoading(false);
          return;
        }

        console.log('Raw lecture data:', res.data);

        // Transform API data to UI format
        const transformedSchedule: StudentLectureUI[] = res.data.map((lecture: Lecture) => {
          console.log('Processing lecture:', lecture);

          return {
            id: lecture.id,
            day: lecture.week_day.charAt(0).toUpperCase() + lecture.week_day.slice(1).toLowerCase(),
            time: `${lecture.startTime.slice(0, 5)} - ${lecture.endTime.slice(0, 5)}`,
            courseName: lecture.subject?.name ?? lecture.title,
            courseCode: lecture.subject?.code ?? 'N/A',
            instructor: lecture.faculty ? `${lecture.faculty.firstName} ${lecture.faculty.lastName}` : 'Faculty',
            room: lecture.lectureType === 'lab' ? 'Lab' : 'Classroom',
            type: lecture.lectureType === 'lab' ? 'lab' : 'theory',
            year: `${lecture.year} Year`,
            semester: lecture.semester,
            division: lecture.division.toUpperCase(),
          };
        });

        console.log('Transformed schedule:', transformedSchedule);
        setSchedule(transformedSchedule);
        setLoading(false);

        // Check attendance statuses for all lectures
        if (transformedSchedule.length > 0) {
          checkAllAttendanceStatuses(transformedSchedule);
        }
      } catch (error: any) {
        console.error('Error fetching lectures:', error);
        setError(error.message || 'Network error occurred while fetching lectures');
        setLoading(false);
      }
    };

    fetchLectures();
  }, []);

  // Check attendance statuses when selected day changes
  useEffect(() => {
    const dayLectures = schedule.filter(item => item.day === selectedDay);
    if (dayLectures.length > 0) {
      checkAllAttendanceStatuses(dayLectures);
      checkAllOnlineLectures(dayLectures);
    }
  }, [selectedDay, schedule]);

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'theory': return 'from-blue-500 to-cyan-500';
      case 'lab': return 'from-purple-500 to-pink-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getTypeIcon = () => {
    return BookIcon;
  };

  const handleMarkAttendance = (lecture: StudentLectureUI) => {
    setSelectedLecture(lecture);
    setShowAttendanceModal(true);
  };

  // const handleShowAttendanceCalendar = async (lecture: StudentLectureUI) => {
  //   setSelectedCalendarLecture(lecture);
  //   setShowAttendanceCalendar(true);

  //   // Fetch student's own attendance data and filter for this lecture
  //   setAttendanceLoading(true);
  //   setAttendanceError(null);

  //   try {
  //     const response = await getMyAttendance();
  //     if (response.success && response.data) {
  //       // Filter attendance records for this specific lecture
  //       const lectureAttendance = response.data.filter((record: AttendanceRecord) => record.lectureId === lecture.id);
  //       setAttendanceData(lectureAttendance);
  //     } else {
  //       setAttendanceError(response.error || 'Failed to fetch attendance data');
  //     }
  //   } catch (error: any) {
  //     setAttendanceError(error.message || 'Failed to fetch attendance data');
  //   } finally {
  //     setAttendanceLoading(false);
  //   }
  // };

  const isTimeValid = (lectureTime: string) => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Current time in minutes

    // Check if it's the correct day
    if (selectedLecture && selectedLecture.day !== currentDay) {
      return false;
    }

    // Parse lecture time
    const [startTime, endTime] = lectureTime.split(' - ');
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const lectureStartTime = startHour * 60 + startMinute;
    const lectureEndTime = endHour * 60 + endMinute;

    // Allow attendance 15 minutes before start and during the lecture
    const allowedStartTime = lectureStartTime - 15;

    return currentTime >= allowedStartTime && currentTime <= lectureEndTime;
  };

  const handleAttendanceSubmit = async () => {
    if (!selectedLecture || !isTimeValid(selectedLecture.time)) {
      return;
    }

    setAttendanceLoading(true);
    setAttendanceError(null);

    try {
      // First test authentication
      // console.log('Testing authentication...');
      // const authTest = await testAuthentication('student');

      // if (!authTest.success) {
      //   const errorMessage = `Authentication failed: ${authTest.error}`;
      //   setAttendanceError(errorMessage);
      //   showNotification('error', errorMessage);
      //   return;
      // }

      // console.log('Authentication test passed, proceeding with attendance marking...');

      const request: MarkAttendanceRequest = {
        lectureId: selectedLecture.id,
        status: 'present',
        // remarks is optional
      };

      const response = await markAttendance(request);

      if (response.success) {
        showNotification('success', 'Attendance marked successfully!');
        setShowAttendanceModal(false);
        setSelectedLecture(null);
        setAttendanceError(null);

        // Refresh attendance status for this lecture
        await checkLectureAttendanceStatus(selectedLecture.id);
      } else {
        const errorMessage = response.error || 'Failed to mark attendance';
        setAttendanceError(errorMessage);
        showNotification('error', errorMessage);
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to mark attendance';
      setAttendanceError(errorMessage);
      showNotification('error', errorMessage);
    } finally {
      setAttendanceLoading(false);
    }
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    const date = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();
    const time = now.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });

    return { date, month, year, time };
  };

  // Get attendance status for a lecture
  const getAttendanceStatus = (lectureId: string) => {
    return attendanceStatuses.get(lectureId);
  };

  // Get attendance status badge
  const getAttendanceStatusBadge = (lectureId: string) => {
    const status = getAttendanceStatus(lectureId);
    const isChecking = checkingAttendance.has(lectureId);

    if (isChecking) {
      return (
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-gray-500/20 text-gray-400 text-xs">
          <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-400"></div>
          Checking...
        </div>
      );
    }

    if (!status || !status.isMarked) {
      return (
        <div className="px-3 py-1 rounded-lg bg-gray-500/20 text-gray-400 text-xs font-medium">
          Not Marked
        </div>
      );
    }

    const attendanceRecord = status.attendance;
    const statusColors = {
      present: 'bg-green-500/20 text-green-400 border-green-500/30',
      late: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      absent: 'bg-red-500/20 text-red-400 border-red-500/30'
    };

    return (
      <div className={`px-3 py-1 rounded-lg border text-xs font-medium ${statusColors[attendanceRecord.status as keyof typeof statusColors]}`}>
        {attendanceRecord.status.charAt(0).toUpperCase() + attendanceRecord.status.slice(1)}
      </div>
    );
  };

  // Get online lecture status badge
  const getOnlineLectureStatusBadge = (lectureId: string) => {
    const isLoading = loadingOnlineLectures.has(lectureId);
    const onlineLecture = onlineLectures.get(lectureId);
    const isActive = activeLectures.has(lectureId);

    if (isLoading) {
      return (
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-gray-500/20 text-gray-400 text-xs">
          <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-400"></div>
          Checking...
        </div>
      );
    }

    if (!onlineLecture || !isActive) {
      return null;
    }

    if (onlineLecture.expired) {
      return (
        <div className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 text-xs font-medium">
          Expired
        </div>
      );
    }

    return (
      <div className="px-3 py-1 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-medium">
        🌐 Online Available
      </div>
    );
  };

  // Get real attendance data from API
  const getAttendanceData = (): Array<{ date: number, status: string }> => {
    // For now, return empty array since we removed attendanceData
    // This function can be enhanced later when we implement the attendance calendar feature
    return [];
  };

  const renderCalendar = () => {
    if (!selectedCalendarLecture) return null;

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

    const attendanceRecords = getAttendanceData();
    const attendanceMap = new Map(attendanceRecords.map(item => [item.date, item.status]));

    const calendarDays = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="h-10"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const status = attendanceMap.get(day);
      const isToday = day === currentDate.getDate();

      calendarDays.push(
        <div
          key={day}
          className={`h-10 w-10 rounded-lg flex items-center justify-center text-sm font-medium transition-all duration-200 ${isToday
            ? 'bg-purple-500 text-white ring-2 ring-purple-300'
            : status === 'present'
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : status === 'absent'
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : status === 'late'
                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                  : 'text-gray-400 hover:bg-white/5'
            }`}
          title={status ? `${status.charAt(0).toUpperCase() + status.slice(1)} on ${day}` : ''}
        >
          {day}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-7 gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="h-8 flex items-center justify-center text-xs font-semibold text-gray-400 uppercase">
            {day}
          </div>
        ))}
        {calendarDays}
      </div>
    );
  };

  const filteredSchedule = schedule.filter(item => item.day === selectedDay);
  const totalClassesThisWeek = schedule.length;
  const totalHoursThisWeek = schedule.reduce((sum, item) => {
    const [start, end] = item.time.split(' - ');
    const startHour = parseInt(start.split(':')[0]);
    const endHour = parseInt(end.split(':')[0]);
    return sum + (endHour - startHour);
  }, 0);
  const uniqueCourses = new Set(schedule.map(s => s.courseCode)).size;

  const fetchAttempt = async (testId: string) => {
    const res = await getTestAttemptByStudent(testId);
    if (!res.success || !res.data) return null;
    return res.data;
  };

  const fetchTests = async () => {
    setTestsLoading(true);
    setTestsError(null);

    try {
      const res = await getTestsForStudent();
      if (!res.success) {
        setTestsError(res.error || 'Failed to fetch tests');
        setTests([]);
        return;
      }

      if (!res.data || res.data.length === 0) {
        setTests([]);
        return;
      }

      const formatted: StudentTestUI[] = res.data.map((test) => ({
        id: test.id,
        name: test.testname,
        subject: test.subject?.name ?? 'Subject',
        date: test.date,
        time: test.time,
        duration: `${test.test_duration} mins`,
        status: test.status,
      }));

      const withAttemptInfo = await Promise.all(
        formatted.map(async (test) => {
          if (test.status !== 'ACTIVE') {
            return { ...test, hasAttempt: false };
          }

          const attempt = await fetchAttempt(test.id);
          return {
            ...test,
            hasAttempt: !!attempt,
            attemptStatus: attempt?.status,
          };
        })
      );

      setTests(withAttemptInfo);

    } catch (err: any) {
      console.error('Fetch tests error:', err);
      setTestsError(err.message || 'Failed to load tests');
    } finally {
      setTestsLoading(false);
    }
  };

  const fetchVivas = async () => {
    setVivasLoading(true);
    try {
      const res = await getStudentVivas();
      if (res.success) {
        // Vivas already have subjectId, we'll display it
        setVivas(res.data || []);
      } else {
        setVivas([]);
      }
    } catch (err) {
      console.error('Error fetching vivas:', err);
      setVivas([]);
    } finally {
      setVivasLoading(false);
    }
  };

  const fetchVivaSchedules = async () => {
    setVivaSchedulesLoading(true);
    try {
      console.log('🔍 Fetching viva schedules for student...');
      const res = await getVivaSchedulesForStudent();

      console.log('📦 Viva Schedules Response:', res);

      if (res.success) {
        console.log('✅ Viva schedules fetched successfully:', res.data);
        setVivaSchedules(res.data || []);
      } else {
        console.error('❌ Failed to fetch viva schedules:', res.error);
        setVivaSchedules([]);
      }
    } catch (err) {
      console.error('💥 Error fetching viva schedules:', err);
      setVivaSchedules([]);
    } finally {
      setVivaSchedulesLoading(false);
    }
  };

  const handleJoinViva = async (viva: any) => {
    try {
      const res = await joinViva(viva.id);
      if (res.success && res.data) {
        setActiveViva({
          id: viva.id,
          roomName: res.data.roomName,
          expiresAt: res.data.expiresAt,
        });
      }
    } catch (error) {
      console.error('Error joining viva:', error);
    }
  };

  const handleEndViva = () => {
    setActiveViva(null);
    fetchVivas();
  };

  const handleStartTest = async () => {
    if (!selectedTest) return;

    setStartTestLoading(true);

    try {
      // 🔥 Future API call (jab backend ready ho)
      // await startTest(selectedTest.id);

      console.log('Starting test:', selectedTest.id);

      setShowStartTestModal(false);
      setSelectedTest(null);

      // Redirect to live test page
      navigate(`/dashboard/test/${selectedTest.name}/${selectedTest.id}/${studentId}`);
    } catch (error) {
      console.error('Failed to start test:', error);
    } finally {
      setStartTestLoading(false);
    }
  };


  useEffect(() => {
    fetchTests();
    fetchVivas();
    fetchVivaSchedules();
  }, []);

  // Listen for lecture started/ended events
  useEffect(() => {
    const socket = io('http://localhost:3000', {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    socket.on('connect', () => {
      console.log('✅ Socket connected for lecture events');
      console.log('Socket ID:', socket.id);
    });

    // Debug: Log all events
    socket.onAny((eventName, ...args) => {
      if (eventName === 'lecture-started' || eventName === 'lecture-ended-global') {
        console.log(`🔔 Event received: ${eventName}`, args);
      }
    });

    // When teacher starts a lecture
    socket.on('lecture-started', ({ lectureId }) => {
      console.log('📢 Lecture started event received:', lectureId);
      setActiveLectures(prev => {
        const newSet = new Set(prev);
        newSet.add(lectureId);
        console.log('✅ Active lectures updated:', Array.from(newSet));
        return newSet;
      });
    });

    // When teacher ends a lecture
    socket.on('lecture-ended-global', ({ lectureId }) => {
      console.log('📢 Lecture ended (global):', lectureId);

      // ❌ REMOVE online lecture completely
      setOnlineLectures(prev => {
        const newMap = new Map(prev);
        newMap.delete(lectureId);
        return newMap;
      });

      // ❌ REMOVE from active lectures
      setActiveLectures(prev => {
        const newSet = new Set(prev);
        newSet.delete(lectureId);
        return newSet;
      });

      showNotification('info', 'Online lecture has ended');
    });


    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Polling: Check for active online lectures every 3 seconds
  // useEffect(() => {
  //   const pollInterval = setInterval(async () => {
  //     // Check all lectures in the schedule
  //     const allLectures = Object.values(schedule).flat();

  //     for (const lecture of allLectures) {
  //       const response = await getOnlineLectureForLecture(lecture.id);

  //       if (response.success && response.data) {
  //         // Online lecture exists
  //         setOnlineLectures(prev => {
  //           const current = prev.get(lecture.id);
  //           if (!current) {
  //             // New online lecture detected
  //             console.log('🆕 New online lecture detected:', lecture.id);
  //             setActiveLectures(prev => {
  //               const newSet = new Set(prev);
  //               newSet.add(lecture.id);
  //               return newSet;
  //             });
  //           }
  //           return new Map(prev).set(lecture.id, response.data);
  //         });
  //       } else {
  //         // Online lecture doesn't exist
  //         setOnlineLectures(prev => {
  //           const current = prev.get(lecture.id);
  //           if (current) {
  //             // Online lecture was removed
  //             console.log('❌ Online lecture ended:', lecture.id);
  //             setActiveLectures(prev => {
  //               const newSet = new Set(prev);
  //               newSet.delete(lecture.id);
  //               return newSet;
  //             });
  //           }
  //           return new Map(prev).set(lecture.id, null);
  //         });
  //       }
  //     }
  //   }, 3000);

  //   return () => clearInterval(pollInterval);
  // }, [schedule]);

  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Viva Room */}
      {activeViva && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-6xl bg-gray-950 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-3xl font-bold text-white">Viva Session</h1>
              <button
                onClick={handleEndViva}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold"
              >
                Exit
              </button>
            </div>
            <VivaRoom
              roomId={activeViva.roomName}
              vivaId={activeViva.id}
              role="student"
              durationMinutes={30}
              expiresAt={activeViva.expiresAt}
              onEnd={handleEndViva}
            />
          </div>
        </div>
      )}

      {/* Start Test Modal */}
      {showStartTestModal && selectedTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6 shadow-xl animate-bounce-in">

            <h3 className="text-xl font-semibold text-white mb-3">
              Start Test
            </h3>

            <p className="text-gray-400 mb-4">
              You are about to start the test:
            </p>

            <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 mb-6">
              <p className="text-white font-semibold">{selectedTest.name}</p>
              <p className="text-purple-400 text-sm">{selectedTest.subject}</p>

              <div className="mt-3 space-y-1 text-sm text-gray-400">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4" />
                  <span>{selectedTest.date}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ClockIcon className="w-4 h-4" />
                  <span>{selectedTest.time} · {selectedTest.duration}</span>
                </div>
              </div>
            </div>

            <div className="bg-yellow-900/20 border border-yellow-600/30 rounded-lg p-4 mb-6">
              <h4 className="text-yellow-400 font-semibold mb-3 flex items-center gap-2">
                <span>⚠️</span> Test Rules - Please Read Carefully
              </h4>
              <ul className="text-gray-300 text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-yellow-400 mt-0.5">1.</span>
                  <span>If you switch tabs/windows more than 3 times, it will be considered a violation. You will be redirected to the dashboard and cannot retake the test.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-yellow-400 mt-0.5">2.</span>
                  <span>You cannot exit fullscreen mode. The test can only be taken in fullscreen mode.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-yellow-400 mt-0.5">3.</span>
                  <span>You cannot disable your microphone and camera during the test.</span>
                </li>
              </ul>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowStartTestModal(false);
                  setSelectedTest(null);
                }}
                disabled={startTestLoading}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleStartTest}
                disabled={startTestLoading}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
              >
                {startTestLoading ? 'Starting...' : 'Yes, Start Test'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Schedule</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>View your weekly class schedule</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white hover:from-purple-600 hover:to-cyan-600 hover:scale-105 hover:shadow-lg shadow-purple-500/25"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        {[
          { title: 'Classes This Week', value: formatNumber(totalClassesThisWeek), Icon: CalendarIcon, gradient: 'from-purple-500 to-pink-500' },
          { title: 'Total Hours', value: formatNumber(totalHoursThisWeek), Icon: ClockIcon, gradient: 'from-blue-500 to-cyan-500' },
          { title: 'Active Courses', value: formatNumber(uniqueCourses), Icon: BookIcon, gradient: 'from-green-500 to-emerald-500' },
        ].map((stat, index) => (
          <div
            key={stat.title}
            className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
            <div className="relative">
              <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg mb-4 group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                <stat.Icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Viva Schedules Section */}
      <div className="relative z-10 mt-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="text-2xl">📅</span>
              Scheduled Viva Sessions
            </h2>
            <p className="text-gray-400 text-xs mt-0.5">Upcoming viva sessions scheduled by your faculty</p>
          </div>
          <button
            onClick={fetchVivaSchedules}
            disabled={vivaSchedulesLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-green-500 to-teal-500 text-white hover:from-green-600 hover:to-teal-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            {vivaSchedulesLoading ? (
              <>
                <div className="animate-spin h-3 w-3 border-b-2 border-white"></div>
                Loading...
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </>
            )}
          </button>
        </div>

        {vivaSchedulesLoading ? (
          <div className="glass-effect rounded-xl p-6 border border-white/10 text-center">
            <div className="animate-spin h-8 w-8 border-b-2 border-green-500 mx-auto mb-3"></div>
            <p className="text-gray-400">Loading viva schedules...</p>
          </div>
        ) : vivaSchedules.length === 0 ? (
          <div className="glass-effect rounded-xl p-8 border border-white/10 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-gray-500 to-gray-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-3xl">📭</span>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No Scheduled Vivas</h3>
            <p className="text-gray-400 text-sm">You don't have any upcoming viva sessions scheduled yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {vivaSchedules.map((schedule, index) => {
              const scheduleDate = new Date(schedule.scheduledDate);
              const isToday = scheduleDate.toDateString() === new Date().toDateString();
              const isPast = scheduleDate < new Date() && !isToday;

              return (
                <div
                  key={schedule.id}
                  className={`glass-effect rounded-xl p-4 border transition-all duration-300 hover:scale-[1.02] animate-fade-in ${isPast
                    ? 'border-gray-500/20 opacity-60'
                    : isToday
                      ? 'border-yellow-500/50 shadow-lg shadow-yellow-500/20'
                      : 'border-white/10 hover:border-green-500/50'
                    }`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-white mb-0.5 flex items-center gap-1.5 truncate">
                        <span className="text-base">📚</span>
                        <span className="truncate">{schedule.subject?.name || 'Unknown Subject'}</span>
                      </h3>
                      <p className="text-xs text-gray-400 line-clamp-1">{schedule.message}</p>
                    </div>
                    <div className={`px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ml-2 ${schedule.isActive === 1
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-gray-500/20 text-gray-400'
                      }`}>
                      {schedule.isActive === 1 ? '✓' : '✗'}
                    </div>
                  </div>

                  {/* Faculty Info */}
                  <div className="mb-3 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm">👨‍🏫</span>
                      <span className="text-xs font-semibold text-white truncate">
                        {schedule.faculty?.fullname || 'Unknown Faculty'}
                      </span>
                    </div>
                  </div>

                  {/* Date & Time */}
                  <div className="space-y-1.5 mb-3">
                    <div className={`flex items-center gap-1.5 p-1.5 rounded text-xs ${isToday ? 'bg-yellow-500/20 border border-yellow-500/30' : 'bg-white/5'
                      }`}>
                      <span>📅</span>
                      <span className="text-gray-400">
                        {new Date(schedule.scheduledDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                      {isToday && (
                        <span className="ml-auto px-1.5 py-0.5 bg-yellow-500 text-black text-xs font-bold rounded">
                          TODAY
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 p-1.5 bg-white/5 rounded text-xs">
                      <span>⏰</span>
                      <span className="text-gray-400">{schedule.scheduledTime.slice(0, 5)}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="mb-3 p-2 bg-white/5 rounded text-xs">
                    <p className="text-gray-400 line-clamp-2">{schedule.description}</p>
                  </div>

                  {/* Footer */}
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-gray-500">
                      {new Date(schedule.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                    {isToday && schedule.isActive === 1 && (
                      <div className="flex items-center gap-0.5 text-yellow-400 font-semibold animate-pulse">
                        <span>⚡</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Student Tests */}
      <div className="relative z-10 mt-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Live Tests & Live Vivas</h2>

          <div className="flex gap-2">
            <button
              onClick={fetchTests}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-purple-500 to-cyan-500 text-white hover:from-purple-600 hover:to-cyan-600 transition-all"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Vivas Section */}
        {vivasLoading ? (
          <div className="glass-effect rounded-xl p-6 border border-white/10 text-center">
            <div className="animate-spin h-8 w-8 border-b-2 border-purple-500 mx-auto mb-3"></div>
            <p className="text-gray-400">Loading vivas...</p>
          </div>
        ) : vivas.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
            {vivas.map((viva, index) => {
              const expiresAt = new Date(viva.expiresAt);
              const now = new Date();
              const timeRemaining = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
              const minutes = Math.floor(timeRemaining / 60);
              const seconds = timeRemaining % 60;

              return (
                <div
                  key={viva.id}
                  className="glass-effect rounded-2xl p-6 border border-white/10 dark:border-white/10 hover:border-purple-500/50 dark:hover:border-purple-500/50 transition-all duration-300 hover:scale-[1.03] animate-fade-in bg-white/5 dark:bg-gray-900/50"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">Viva Session</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Room: {viva.roomName}</p>
                    </div>
                    <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                      🟢 Active
                    </div>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span className="text-lg">📚</span>
                      <span className="text-sm">
                        Subject: <strong>{viva.subject?.name || 'Unknown'}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span className="text-lg">⏱️</span>
                      <span className="text-sm">
                        Time Remaining: <strong>{minutes}m {seconds}s</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <span className="text-lg">👨‍🏫</span>
                      <span className="text-sm">Faculty is waiting for you</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleJoinViva(viva)}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold rounded-lg transition disabled:opacity-50"
                  >
                    📞 Join Viva
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Tests Section */}

        {testsLoading ? (
          <div className="glass-effect rounded-xl p-6 border border-white/10 text-center">
            <div className="animate-spin h-8 w-8 border-b-2 border-purple-500 mx-auto mb-3"></div>
            <p className="text-gray-400">Loading tests...</p>
          </div>
        ) : testsError ? (
          <div className="glass-effect rounded-xl p-6 border border-red-500/20 text-center">
            <p className="text-red-400">{testsError}</p>
          </div>
        ) : tests.length === 0 ? (
          <div className="glass-effect rounded-xl p-6 border border-white/10 text-center">
            <p className="text-gray-400">No tests is live</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tests.map((test, index) => (
              <div
                key={test.id}
                className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-300 hover:scale-[1.03] animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-bold text-white">
                    {test.name}
                  </h3>

                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${test.status === 'ACTIVE'
                      ? 'bg-green-500/20 text-green-400'
                      : test.status === 'UPCOMING'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-gray-500/20 text-gray-400'
                      }`}
                  >
                    {test.status}
                  </span>
                </div>

                {/* Subject */}
                <p className="text-purple-400 text-sm mb-4">
                  {test.subject}
                </p>

                {/* Meta */}
                <div className="space-y-2 text-sm text-gray-400">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    <span>{test.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ClockIcon className="w-4 h-4" />
                    <span>{test.time} · {test.duration}</span>
                  </div>
                </div>

                {/* Action */}
                {test.status === 'ACTIVE' ? (
                  test.hasAttempt ? (
                    <button
                      disabled
                      className="mt-5 w-full py-2 rounded-lg font-semibold text-sm bg-gray-700 text-gray-400 cursor-not-allowed"
                    >
                      {test.attemptStatus}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedTest(test);
                        setShowStartTestModal(true);
                      }}
                      className="mt-5 w-full py-2 rounded-lg font-semibold text-sm bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 hover:scale-105 transition-all"
                    >
                      Start Test
                    </button>
                  )
                ) : (
                  <button
                    disabled
                    className="mt-5 w-full py-2 rounded-lg font-semibold text-sm bg-gray-700 text-gray-400 cursor-not-allowed"
                  >
                    Not Available
                  </button>
                )}

              </div>
            ))}
          </div>
        )}
      </div>

      {/* Day Selector */}
      <h2 className="text-2xl font-bold text-white">Lectures</h2>
      <div className="relative z-10 flex gap-3 overflow-x-auto pb-2">
        {days.map((day, index) => (
          <button
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 whitespace-nowrap animate-bounce-in ${selectedDay === day
              ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg shadow-purple-500/50 scale-105'
              : 'glass-effect border border-white/10 text-gray-400 hover:border-purple-500/50 hover:text-white'
              }`}
            style={{ animationDelay: `${0.3 + index * 0.05}s` }}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Schedule for Selected Day */}
      <div className="relative z-10 space-y-4">
        {loading ? (
          <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading your schedule...</p>
          </div>
        ) : error ? (
          <div className="glass-effect rounded-2xl p-12 border border-red-500/20 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-red-400 mb-2">Failed to load schedule</p>
            <p className="text-gray-500 text-sm mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-lg hover:from-purple-600 hover:to-cyan-600 transition-all duration-300"
            >
              Try Again
            </button>
          </div>
        ) : filteredSchedule.length === 0 ? (
          <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
            <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">No classes scheduled for {selectedDay}</p>
          </div>
        ) : (
          filteredSchedule.map((item, index) => {
            const TypeIcon = getTypeIcon();
            return (
              <div
                key={item.id}
                className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl animate-fade-in"
                style={{ animationDelay: `${0.4 + index * 0.1}s` }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>

                <div className="relative">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className={`w-12 h-12 bg-gradient-to-r ${getTypeColor(item.type)} rounded-lg flex items-center justify-center shadow-lg flex-shrink-0`}>
                        <TypeIcon className="w-6 h-6 text-white" />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                            {item.courseName}
                          </h3>
                          <span className={`px-3 py-1 rounded-lg bg-gradient-to-r ${getTypeColor(item.type)} text-white text-xs font-semibold uppercase`}>
                            {item.type}
                          </span>
                          {/* Attendance Status Badge */}
                          {getAttendanceStatusBadge(item.id)}
                          {/* Online Lecture Status Badge */}
                          {getOnlineLectureStatusBadge(item.id)}
                        </div>
                        <p className="text-sm text-purple-400 font-mono mb-3">{item.courseCode}</p>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <div className="flex items-center gap-2 text-gray-400">
                            <ClockIcon className="w-4 h-4" />
                            <span className="text-sm">{item.time}</span>
                          </div>
                          {/* <div className="flex items-center gap-2 text-gray-400">
                            <BookIcon className="w-4 h-4" />
                            <span className="text-sm">{item.instructor}</span>
                          </div> */}
                          <div className="flex items-center gap-2 text-gray-400">
                            <CalendarIcon className="w-4 h-4" />
                            <span className="text-sm">{item.room}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1z" />
                            </svg>
                            <span className="text-sm">{item.year} · {item.semester} Semester · Div {item.division}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex-shrink-0 ml-4 flex gap-2">
                      <button
                        onClick={() => checkLectureAttendanceStatus(item.id)}
                        className="px-3 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg font-semibold text-sm hover:from-gray-600 hover:to-gray-700 transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-gray-500/25"
                        title="Refresh Attendance Status"
                        disabled={checkingAttendance.has(item.id)}
                      >
                        {checkingAttendance.has(item.id) ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        )}
                      </button>
                      {/* <button
                        onClick={() => handleShowAttendanceCalendar(item)}
                        className="px-3 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-semibold text-sm hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-blue-500/25"
                        title="View Attendance Calendar"
                      >
                        <CalendarIcon className="w-4 h-4" />
                      </button> */}

                      {(() => {
                        const attendanceStatus = getAttendanceStatus(item.id);
                        const isAlreadyMarked = attendanceStatus?.isMarked;

                        if (isAlreadyMarked) {
                          return (
                            <button
                              disabled
                              className="px-4 py-2 bg-gray-600 text-gray-400 rounded-lg font-semibold text-sm cursor-not-allowed"
                              title="Attendance already marked"
                            >
                              Already Marked
                            </button>
                          );
                        }

                        return (
                          <button
                            onClick={() => handleMarkAttendance(item)}
                            className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-semibold text-sm hover:from-green-600 hover:to-emerald-600 transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-green-500/25"
                          >
                            Mark Attendance
                          </button>
                        );
                      })()}

                      {(() => {
                        const onlineLecture = onlineLectures.get(item.id);
                        const isLoading = loadingOnlineLectures.has(item.id);
                        const isActive = activeLectures.has(item.id);

                        if (isLoading) {
                          return (
                            <button
                              disabled
                              className="px-4 py-2 bg-gray-600 text-gray-400 rounded-lg font-semibold text-sm cursor-not-allowed"
                            >
                              Checking...
                            </button>
                          );
                        }

                        if (!onlineLecture || onlineLecture.expired || !isActive) {
                          return null;
                        }

                        return (
                          <button
                            onClick={() => handleJoinOnlineLecture(item)}
                            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-semibold text-sm hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-blue-500/25"
                          >
                            🌐 Join Online
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Attendance Modal */}
      {showAttendanceModal && selectedLecture && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto" onClick={() => {
            setShowAttendanceModal(false);
            setSelectedLecture(null);
          }}></div>
          <div className="bg-gray-900 rounded-2xl p-8 border border-gray-700 max-w-md w-full mx-4 animate-bounce-in pointer-events-auto shadow-2xl relative z-10">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Mark Attendance</h2>
              <p className="text-gray-400">Confirm your attendance for this class</p>
            </div>

            {/* Lecture Details */}
            <div className="bg-gray-800 rounded-xl p-4 mb-6 border border-gray-600">
              <h3 className="text-lg font-semibold text-white mb-2">{selectedLecture.courseName}</h3>
              <p className="text-purple-400 text-sm mb-3">{selectedLecture.courseCode}</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="text-gray-400">
                  <span className="block">Instructor:</span>
                  <span className="text-white">{selectedLecture.instructor}</span>
                </div>
                <div className="text-gray-400">
                  <span className="block">Time:</span>
                  <span className="text-white">{selectedLecture.time}</span>
                </div>
              </div>
            </div>

            {/* Current Date and Time */}
            <div className="bg-gradient-to-r from-purple-500/20 to-cyan-500/20 rounded-xl p-4 mb-6 border border-purple-500/30">
              <h4 className="text-white font-semibold mb-3 text-center">Current Date & Time</h4>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-gray-400 text-xs uppercase tracking-wide">Date</p>
                  <p className="text-white font-bold text-lg">
                    {getCurrentDateTime().date}/{getCurrentDateTime().month}/{getCurrentDateTime().year}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs uppercase tracking-wide">Time</p>
                  <p className="text-white font-bold text-lg">{getCurrentDateTime().time}</p>
                </div>
              </div>
            </div>

            {/* Attendance Already Marked Warning */}
            {(() => {
              const attendanceStatus = selectedLecture ? getAttendanceStatus(selectedLecture.id) : null;
              if (attendanceStatus?.isMarked) {
                return (
                  <div className="bg-blue-500/20 border border-blue-500/30 rounded-xl p-4 mb-6">
                    <div className="flex items-center gap-3 mb-2">
                      <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h4 className="text-blue-400 font-semibold">Attendance Already Marked</h4>
                    </div>
                    <p className="text-blue-300 text-sm mb-2">
                      You have already marked your attendance for this lecture as:
                      <span className="font-semibold ml-1">
                        {attendanceStatus.attendance?.status?.charAt(0).toUpperCase() + attendanceStatus.attendance?.status?.slice(1)}
                      </span>
                    </p>
                    {attendanceStatus.attendance?.markedAt && (
                      <p className="text-blue-300 text-xs">
                        Marked on: {new Date(attendanceStatus.attendance.markedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                );
              }
              return null;
            })()}

            {/* Time Validation Warning */}
            {selectedLecture && !isTimeValid(selectedLecture.time) && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 mb-6">
                <div className="flex items-center gap-3 mb-2">
                  <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h4 className="text-red-400 font-semibold">Cannot Mark Attendance</h4>
                </div>
                <p className="text-red-300 text-sm">
                  Attendance can only be marked during the lecture time (15 minutes before start until end) and on the correct day.
                </p>
              </div>
            )}

            {/* Error Message */}
            {attendanceError && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 mb-6">
                <div className="flex items-center gap-3 mb-2">
                  <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h4 className="text-red-400 font-semibold">Error</h4>
                </div>
                <p className="text-red-300 text-sm">{attendanceError}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowAttendanceModal(false);
                  setSelectedLecture(null);
                }}
                className="flex-1 px-4 py-3 bg-gray-800 border border-gray-600 text-gray-400 rounded-xl font-semibold hover:border-red-500/50 hover:text-red-400 transition-all duration-300"
              >
                Cancel
              </button>
              {(() => {
                const attendanceStatus = selectedLecture ? getAttendanceStatus(selectedLecture.id) : null;
                const isAlreadyMarked = attendanceStatus?.isMarked;
                const isTimeInvalid = selectedLecture && !isTimeValid(selectedLecture.time);

                if (isAlreadyMarked) {
                  return (
                    <button
                      disabled
                      className="flex-1 px-4 py-3 bg-gray-600 text-gray-400 rounded-xl font-semibold cursor-not-allowed"
                    >
                      Already Marked
                    </button>
                  );
                }

                return (
                  <button
                    onClick={handleAttendanceSubmit}
                    disabled={attendanceLoading || isTimeInvalid}
                    className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${attendanceLoading
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : isTimeInvalid
                        ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 hover:scale-105 hover:shadow-lg shadow-green-500/25'
                      }`}
                  >
                    {attendanceLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Marking...
                      </>
                    ) : (
                      'Confirm Attendance'
                    )}
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Attendance Calendar Modal */}
      {showAttendanceCalendar && selectedCalendarLecture && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto" onClick={() => {
            setShowAttendanceCalendar(false);
            setSelectedCalendarLecture(null);
          }}></div>
          <div className="bg-gray-900 rounded-2xl p-8 border border-gray-700 max-w-2xl w-full mx-4 animate-bounce-in pointer-events-auto shadow-2xl relative z-10">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarIcon className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Attendance Calendar</h2>
              <p className="text-gray-400">Monthly attendance record for {selectedCalendarLecture.courseName}</p>
            </div>

            {/* Course Info */}
            <div className="bg-gray-800 rounded-xl p-4 mb-6 border border-gray-600">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-white">{selectedCalendarLecture.courseName}</h3>
                <span className="text-purple-400 text-sm font-mono">{selectedCalendarLecture.courseCode}</span>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span>Instructor: {selectedCalendarLecture.instructor}</span>
                <span>Time: {selectedCalendarLecture.time}</span>
                <span>Day: {selectedCalendarLecture.day}</span>
              </div>
            </div>

            {/* Calendar */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-white">
                  {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h4>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded"></div>
                    <span className="text-gray-400">Present</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                    <span className="text-gray-400">Late</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded"></div>
                    <span className="text-gray-400">Absent</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-purple-500 rounded"></div>
                    <span className="text-gray-400">Today</span>
                  </div>
                </div>
              </div>

              {attendanceLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
                  <span className="ml-3 text-gray-400">Loading attendance data...</span>
                </div>
              ) : attendanceError ? (
                <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 text-center">
                  <p className="text-red-400">{attendanceError}</p>
                </div>
              ) : (
                renderCalendar()
              )}
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              {(() => {
                const attendanceRecords = getAttendanceData();
                const totalClasses = attendanceRecords.length;
                const presentCount = attendanceRecords.filter(item => item.status === 'present').length;
                const lateCount = attendanceRecords.filter(item => item.status === 'late').length;
                const attendancePercentage = totalClasses > 0 ? Math.round(((presentCount + lateCount) / totalClasses) * 100) : 0;

                return [
                  { label: 'Total Classes', value: totalClasses, color: 'from-blue-500 to-cyan-500' },
                  { label: 'Present/Late', value: presentCount + lateCount, color: 'from-green-500 to-emerald-500' },
                  { label: 'Attendance %', value: `${attendancePercentage}%`, color: 'from-purple-500 to-pink-500' }
                ].map((stat, index) => (
                  <div key={stat.label} className="bg-gray-800 rounded-xl p-4 border border-gray-600 text-center">
                    <div className={`w-8 h-8 bg-gradient-to-r ${stat.color} rounded-lg flex items-center justify-center mx-auto mb-2`}>
                      <span className="text-white text-xs font-bold">{index + 1}</span>
                    </div>
                    <p className="text-gray-400 text-xs mb-1">{stat.label}</p>
                    <p className="text-white font-bold text-lg">{stat.value}</p>
                  </div>
                ));
              })()}
            </div>

            {/* Close Button */}
            <div className="text-center">
              <button
                onClick={() => {
                  setShowAttendanceCalendar(false);
                  setSelectedCalendarLecture(null);
                }}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl font-semibold hover:from-purple-700 hover:to-cyan-700 transition-all duration-300 hover:scale-105"
              >
                Close Calendar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Online Lecture Modal */}
      {showJoinOnlineModal && selectedOnlineLecture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center 
                  bg-black/40 dark:bg-black/70 
                  backdrop-blur-sm">

          <div className="w-full max-w-lg 
                    bg-white dark:bg-[#0f172a] 
                    rounded-2xl 
                    border border-gray-200 dark:border-white/10 
                    p-6 shadow-2xl">

            {/* Header */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Join Online Lecture
              </h3>

              <button
                onClick={() => setShowJoinOnlineModal(false)}
                className="text-gray-500 dark:text-gray-400 
                     hover:text-gray-900 dark:hover:text-white 
                     text-xl transition"
              >
                ✕
              </button>
            </div>

            {/* Lecture Details */}
            <div className="space-y-3 text-sm mb-6">

              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Subject</span>
                <span className="text-gray-900 dark:text-white font-medium">
                  {selectedOnlineLecture.lecture?.subject?.name || selectedOnlineLecture.lecture?.title}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Instructor</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedOnlineLecture.lecture?.faculty
                    ? `${selectedOnlineLecture.lecture.faculty.firstName} ${selectedOnlineLecture.lecture.faculty.lastName}`
                    : 'Faculty'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Time</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedOnlineLecture.lecture?.startTime?.slice(0, 5)} - {selectedOnlineLecture.lecture?.endTime?.slice(0, 5)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Type</span>
                <span className="text-purple-600 dark:text-purple-400 font-medium">
                  {selectedOnlineLecture.lecture?.lectureType === 'lab' ? 'Lab' : 'Theory'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Class</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedOnlineLecture.lecture?.year} Year · {selectedOnlineLecture.lecture?.semester} Sem · Div {selectedOnlineLecture.lecture?.division?.toUpperCase()}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Status</span>
                <span className="text-blue-600 dark:text-blue-400 font-medium">
                  🌐 Online Available
                </span>
              </div>

            </div>

            {/* Actions */}
            <div className="flex gap-3">

              <button
                onClick={() => setShowJoinOnlineModal(false)}
                className="flex-1 py-2 rounded-lg 
                     bg-gray-200 dark:bg-white/10 
                     text-gray-800 dark:text-white 
                     hover:bg-gray-300 dark:hover:bg-white/20 
                     transition"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmJoinOnlineLecture}
                disabled={
                  joiningOnlineLecture ||
                  !activeLectures.has(selectedOnlineLecture.lecture.id)
                }
                className="flex-1 py-2 rounded-lg font-semibold
                     text-white
                     bg-gradient-to-r from-blue-600 to-cyan-600
                     hover:from-blue-700 hover:to-cyan-700
                     disabled:opacity-50 disabled:cursor-not-allowed
                     transition"
              >
                {joiningOnlineLecture ? 'Joining...' : '▶ Join Lecture'}
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Notification */}
      <Notification
        type={notification.type}
        message={notification.message}
        isVisible={notification.isVisible}
        onClose={hideNotification}
      />
    </div>
  );
};

export default StudentSchedule;
