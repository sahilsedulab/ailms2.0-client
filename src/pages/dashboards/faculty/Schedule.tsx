import { useState, useEffect } from 'react';
import { CalendarIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { getLecturesForFaculty } from '../../../api/lectureApi';
import { getMyFacultySubjects } from '../../../api/organizationApi';
import { useNavigate } from 'react-router-dom';
import { makeOnlineLecture } from '../../../api/onlinelectureApi';
import {
  markFacultyAttendance,
} from '../../../api/attendanceApi';
import Notification from '../../../components/Notification';
import { formatNumber } from '@/utils/numberUtils';



const FacultySchedule = () => {


  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];


  interface FacultyLectureUI {
    id: string;              // 👈 ADD THIS
    time: string;
    subject: string;
    room: string;
    year: string;
    semester: string;
    division: string;
    students: number;
    lectureType: 'theory' | 'lab';
    location: string | undefined,
  }



  type WeekSchedule = Record<string, FacultyLectureUI[]>;

  const [selectedDay, setSelectedDay] = useState('Monday');
  const [schedule, setSchedule] = useState<WeekSchedule>({});
  const [loading, setLoading] = useState(true);
  const [lectureTypeFilter, setLectureTypeFilter] = useState<'all' | 'theory' | 'lab'>('all');
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [selectedLecture, setSelectedLecture] = useState<any>(null);
  const navigate = useNavigate();
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [selectedLectureForAttendance, setSelectedLectureForAttendance] = useState<any>(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string; isVisible: boolean; }>({
    type: 'info',
    message: '',
    isVisible: false,
  });
  const [startingLecture, setStartingLecture] = useState(false);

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

  // Check if current time is within lecture time window
  const isTimeValid = (lectureTime: string) => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Current time in minutes

    // Check if it's the correct day
    if (selectedDay !== currentDay) {
      return false;
    }

    // Parse lecture time
    const [startTime, endTime] = lectureTime.split(' - ');
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const lectureStartTime = startHour * 60 + startMinute;
    const lectureEndTime = endHour * 60 + endMinute;

    // Allow attendance 15 minutes before start and during the lecture
    return currentTime >= lectureStartTime - 15 && currentTime <= lectureEndTime;
  };


  const handleMakeOnline = (lecture: any) => {
    setSelectedLecture(lecture);
    setShowOnlineModal(true);
  };


  const currentSchedule = (schedule[selectedDay] || []).filter(cls =>
    lectureTypeFilter === 'all' || cls.lectureType === lectureTypeFilter
  );


  useEffect(() => {
    const fetchLectures = async () => {
      setLoading(true);

      try {
        // Fetch faculty's assigned subjects
        const subjectsResponse = await getMyFacultySubjects();
        const assignedSubjectIds = new Set(subjectsResponse.map(s => s.id));

        // Fetch all lectures for this faculty
        const res = await getLecturesForFaculty();

        if (!res.success || !res.data) {
          setLoading(false);
          return;
        }

        // Filter lectures to only include those for assigned subjects
        const filteredLectures = res.data.filter(lecture => 
          assignedSubjectIds.has(lecture.subjectId)
        );

        const grouped: WeekSchedule = {};

        filteredLectures.forEach((lecture) => {
          const day =
            lecture.week_day.charAt(0).toUpperCase() +
            lecture.week_day.slice(1).toLowerCase();

          if (!grouped[day]) grouped[day] = [];

          grouped[day].push({
            id: lecture.id, // 👈 VERY IMPORTANT
            time: `${lecture.startTime.slice(0, 5)} - ${lecture.endTime.slice(0, 5)}`,
            subject: lecture.subject?.name ?? lecture.title,
            room: lecture.lectureType === 'lab' ? 'Lab' : 'Classroom',
            year: `${lecture.year} Year`,
            semester: lecture.semester,
            division: lecture.division.toUpperCase(),
            students: 0,
            lectureType: lecture.lectureType === 'lab' ? 'lab' : 'theory',
            location: lecture.location,
          });

        });

        setSchedule(grouped);
      } catch (error) {
        console.error('Error fetching lectures:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLectures();
  }, []);

  const handleStartOnlineLecture = async () => {
    if (!selectedLecture?.id) return;

    try {
      setStartingLecture(true);

      const res = await makeOnlineLecture(selectedLecture.id);

      if (!res.success || !res.data) {
        return;
      }

      // Close modal
      setShowOnlineModal(false);

      // Redirect faculty into WebRTC room
      navigate(`/dashboard/online-lecture/${res.data.id}`, {
        state: { role: 'faculty' }
      });

    } catch (err) {
      console.error(err);
    } finally {
      setStartingLecture(false);
    }
  };

  const handleMarkFacultyAttendance = (lecture: any) => {
  setSelectedLectureForAttendance(lecture);
  setShowAttendanceModal(true);
};

const handleFacultyAttendanceSubmit = async () => {
  if (!selectedLectureForAttendance) return;

  try {
    setAttendanceLoading(true);
    setAttendanceError(null);

    const res = await markFacultyAttendance({
      lectureId: selectedLectureForAttendance.id,
      status: 'present',
      remarks: 'Lecture conducted'
    });

    if (res.success) {
      showNotification('success', 'Faculty attendance marked successfully!');
      setShowAttendanceModal(false);
      setSelectedLectureForAttendance(null);
    } else {
      const errorMsg = res.error || 'Failed to mark attendance';
      setAttendanceError(errorMsg);
      showNotification('error', errorMsg);
    }
  } catch (err: any) {
    const errorMsg = err.message || 'Failed to mark attendance';
    setAttendanceError(errorMsg);
    showNotification('error', errorMsg);
  } finally {
    setAttendanceLoading(false);
  }
};






  return (
    
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Notification */}
      {notification.isVisible && (
        <Notification
          type={notification.type}
          message={notification.message}
          isVisible={notification.isVisible}
          onClose={hideNotification}
        />
      )}

      {/* Header */}
      <div className="relative z-10 animate-slide-up-fade">
        <h2 className="text-4xl font-bold gradient-text mb-2">My Schedule</h2>
        <p className="text-gray-400">View and manage your teaching schedule</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <CalendarIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Total Classes</h3>
              <p className="text-3xl font-bold text-white">
                {formatNumber(Object.values(schedule).reduce((total, daySchedule) => total + daySchedule.length, 0))}
              </p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Lab Sessions</h3>
              <p className="text-3xl font-bold text-white">
                {formatNumber(Object.values(schedule).reduce((total, daySchedule) =>
                  total + daySchedule.filter(cls => cls.lectureType === 'lab').length, 0
                ))}
              </p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Theory Classes</h3>
              <p className="text-3xl font-bold text-white">
                {formatNumber(Object.values(schedule).reduce((total, daySchedule) =>
                  total + daySchedule.filter(cls => cls.lectureType === 'theory').length, 0
                ))}
              </p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Today's Classes</h3>
              <p className="text-3xl font-bold text-white">
                {formatNumber(schedule[selectedDay]?.length) || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Day Selector and Lecture Type Filter */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {weekDays.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-6 py-3 rounded-xl font-medium transition-all whitespace-nowrap ${selectedDay === day
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white !text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
              >
                {day}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400 mr-2">Filter:</span>
            <button
              onClick={() => setLectureTypeFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${lectureTypeFilter === 'all'
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white !text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
            >
              All
            </button>
            <button
              onClick={() => setLectureTypeFilter('theory')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${lectureTypeFilter === 'theory'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white !text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
            >
              📚 Theory
            </button>
            <button
              onClick={() => setLectureTypeFilter('lab')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${lectureTypeFilter === 'lab'
                ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white !text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
            >
              🧪 Lab
            </button>
          </div>
        </div>
      </div>

      {/* Schedule for Selected Day */}
      <div className="glass-effect rounded-lg p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-500 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.5s' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <CalendarIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-bold text-white gradient-text">
            {selectedDay}'s Schedule
            {lectureTypeFilter !== 'all' && (
              <span className="text-sm text-gray-400 ml-2">
                ({lectureTypeFilter === 'theory' ? '📚 Theory' : '🧪 Lab'} only)
              </span>
            )}
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">
            Loading lectures...
          </div>
        ) : currentSchedule.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <p className="text-gray-400 text-lg mb-2">No classes scheduled</p>
            <p className="text-gray-500 text-sm">Enjoy your free day!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentSchedule.map((cls, i) => (
              <div
                key={i}
                className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-8 rounded-lg flex items-center justify-center ${cls.lectureType === 'lab'
                        ? 'bg-gradient-to-r from-green-600 to-emerald-600'
                        : 'bg-gradient-to-r from-purple-600 to-cyan-600'
                        }`}
                    >
                      {cls.lectureType === 'lab' ? '🧪' : '📚'}
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-white leading-tight">
                        {cls.subject}
                      </h4>
                      <p className="text-xs text-gray-400">{cls.time}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] rounded-full font-medium ${cls.lectureType === 'lab'
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-purple-500/20 text-purple-400'
                      }`}
                  >
                    {cls.lectureType === 'lab' ? 'Lab' : 'Theory'}
                  </span>
                </div>

                {/* Info row */}
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{cls.room}</span>
                  <span>{cls.students} students</span>
                </div>

                <div className="text-xs text-gray-500 mt-1">
                  {cls.year} · {cls.semester} sem · Div {cls.division} · {cls.location}
                </div>

                <button
  onClick={() => handleMarkFacultyAttendance(cls)}
  disabled={!isTimeValid(cls.time)}
  className={`mt-2 w-full py-2 rounded-lg text-sm font-semibold transition ${
    isTimeValid(cls.time)
      ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:opacity-90'
      : 'bg-gray-600 text-gray-400 cursor-not-allowed'
  }`}
  title={isTimeValid(cls.time) ? 'Mark attendance' : 'Attendance can only be marked during lecture time'}
>
  ✅ Mark My Attendance
</button>


                {/* Make Online Button */}
                <button
                  onClick={() => handleMakeOnline(cls)}
                  className="mt-4 w-full py-2 rounded-lg text-sm font-semibold
                  bg-gradient-to-r from-blue-600 to-cyan-600
                  text-white !text-white hover:opacity-90 transition"
                >
                  🌐 Make Online
                </button>

              </div>

            ))}
          </div>
        )}
      </div>

      {showOnlineModal && selectedLecture && (
        <div className="
    fixed inset-0 z-50 flex items-center justify-center
    bg-black/40 dark:bg-black/70
    backdrop-blur-sm
  ">

          <div className="
      w-full max-w-lg rounded-2xl p-6 animate-scale-in
      bg-white dark:bg-zinc-900
      border border-gray-200 dark:border-gray-700
      shadow-xl
    ">

            {/* Header */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="
          text-xl font-bold
          text-gray-900 dark:text-white
        ">
                Start Online Lecture
              </h3>
              <button
                onClick={() => setShowOnlineModal(false)}
                className="
            text-gray-500 dark:text-gray-400
            hover:text-gray-900 dark:hover:text-white
            text-xl transition
          "
              >
                ✕
              </button>
            </div>

            {/* Lecture Details */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Subject</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {selectedLecture.subject}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Time</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedLecture.time}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Type</span>
                <span
                  className={`font-medium ${selectedLecture.lectureType === 'lab'
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-purple-600 dark:text-purple-400'
                    }`}
                >
                  {selectedLecture.lectureType === 'lab' ? 'Lab' : 'Theory'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Class</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedLecture.year} Year · {selectedLecture.semester} Sem · Div {selectedLecture.division}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Students</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedLecture.students}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Room</span>
                <span className="text-gray-900 dark:text-white">
                  {selectedLecture.room}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowOnlineModal(false)}
                className="
            flex-1 py-2 rounded-lg
            bg-gray-100 dark:bg-white/10
            text-gray-700 dark:text-white
            hover:bg-gray-200 dark:hover:bg-white/20
            transition
          "
              >
                Cancel
              </button>

              <button
                onClick={handleStartOnlineLecture}
                disabled={startingLecture}
                className="
            flex-1 py-2 rounded-lg font-semibold
            bg-gray-900 dark:bg-white
            text-white dark:text-black
            hover:opacity-90 transition
            disabled:opacity-50
          "
              >
                {startingLecture ? 'Starting...' : '▶ Start Online Lecture'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAttendanceModal && selectedLectureForAttendance && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto" onClick={() => {
            setShowAttendanceModal(false);
            setSelectedLectureForAttendance(null);
          }}></div>
          <div className="bg-gray-900 rounded-2xl p-8 border border-gray-700 max-w-md w-full mx-4 animate-bounce-in pointer-events-auto shadow-2xl relative z-10">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Mark Faculty Attendance</h2>
              <p className="text-gray-400">Confirm your attendance for this lecture</p>
            </div>

            {/* Lecture Details */}
            <div className="bg-gray-800 rounded-xl p-4 mb-6 border border-gray-600">
              <h3 className="text-lg font-semibold text-white mb-2">{selectedLectureForAttendance.subject}</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="text-gray-400">
                  <span className="block">Time:</span>
                  <span className="text-white">{selectedLectureForAttendance.time}</span>
                </div>
                <div className="text-gray-400">
                  <span className="block">Type:</span>
                  <span className={`text-white font-medium ${selectedLectureForAttendance.lectureType === 'lab' ? 'text-green-400' : 'text-purple-400'}`}>
                    {selectedLectureForAttendance.lectureType === 'lab' ? 'Lab' : 'Theory'}
                  </span>
                </div>
              </div>
              <div className="mt-3 text-sm text-gray-400">
                <span className="block">{selectedLectureForAttendance.year} · {selectedLectureForAttendance.semester} · Div {selectedLectureForAttendance.division}</span>
              </div>
            </div>

            {/* Current Date and Time */}
            <div className="bg-gradient-to-r from-purple-500/20 to-cyan-500/20 rounded-xl p-4 mb-6 border border-purple-500/30">
              <h4 className="text-white font-semibold mb-3 text-center">Current Date & Time</h4>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-gray-400 text-xs uppercase tracking-wide">Date</p>
                  <p className="text-white font-bold text-lg">
                    {new Date().getDate().toString().padStart(2, '0')}/{(new Date().getMonth() + 1).toString().padStart(2, '0')}/{new Date().getFullYear()}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs uppercase tracking-wide">Time</p>
                  <p className="text-white font-bold text-lg">
                    {new Date().toLocaleTimeString('en-US', {
                      hour12: true,
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Time Validation Warning */}
            {selectedLectureForAttendance && !isTimeValid(selectedLectureForAttendance.time) && (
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
                  setSelectedLectureForAttendance(null);
                }}
                className="flex-1 px-4 py-3 bg-gray-800 border border-gray-600 text-gray-400 rounded-xl font-semibold hover:border-red-500/50 hover:text-red-400 transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={handleFacultyAttendanceSubmit}
                disabled={attendanceLoading || (selectedLectureForAttendance && !isTimeValid(selectedLectureForAttendance.time))}
                className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${attendanceLoading || (selectedLectureForAttendance && !isTimeValid(selectedLectureForAttendance.time))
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
            </div>
          </div>
        </div>
      )}



      {/* Weekly Overview */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.6s' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">Weekly Distribution</h3>
        </div>

        <div className="h-48 flex items-end justify-between gap-2">
          {weekDays.map((day, i) => {
            const daySchedule = schedule[day as keyof typeof schedule] || [];
            const classCount = daySchedule.length;
            const maxClasses = 4;
            const percentage = (classCount / maxClasses) * 100;

            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div className="text-sm font-semibold text-white">{classCount}</div>
                <div
                  className={`w-full bg-gradient-to-t ${classCount >= 3 ? 'from-red-600 to-orange-600' :
                    classCount >= 2 ? 'from-yellow-600 to-orange-600' :
                      'from-green-600 to-emerald-600'
                    } rounded-t-lg animate-growUp`}
                  style={{ height: `${Math.max(percentage, 10)}%`, animationDelay: `${i * 0.1}s` }}
                ></div>
                <span className="text-xs text-gray-400">{day.slice(0, 3)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>


  );
  
};

export default FacultySchedule;
