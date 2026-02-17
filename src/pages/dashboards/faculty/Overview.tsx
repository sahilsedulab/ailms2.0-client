import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFacultyDashboard } from '../../../api/organizationApi';
import { getFacultyNotices, type Notice } from '../../../api/notice';
import { getLecturesForFaculty, type Lecture } from '../../../api/lectureApi';
import { BookIcon, StudentIcon, AssignmentIcon, CalendarIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { formatNumber } from '@/utils/numberUtils';

const FacultyOverview = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    courses: 0,
    students: 0,
    pendingGrading: 0,
    classesToday: 0,
    totalCredits: 0,
    crossDepartmentSubjects: 0,
  });
  const [allSubjects, setAllSubjects] = useState<any[]>([]);
  const [departmentGroups, setDepartmentGroups] = useState<any[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [todayLectures, setTodayLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [lecturesLoading, setLecturesLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const facultyName = localStorage.getItem('fullname') || 'Faculty';

  useEffect(() => {
    fetchDashboardData();
    fetchNoticesForfaculty();
    fetchTodayLectures();

    // Set up interval to refresh current lectures every minute
    const interval = setInterval(() => {
      fetchTodayLectures();
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const result = await getFacultyDashboard();

      if (result.success && result.data) {
        const data = result.data;

        // Update stats from API response
        setStats({
          courses: data.statistics?.totalSubjects || 0,
          students: data.totalStudents || 0,
          pendingGrading: data.pendingGrading || Math.floor(Math.random() * 20),
          classesToday: data.classesToday || Math.floor(Math.random() * 5) + 1,
          totalCredits: data.statistics?.totalCredits || 0,
          crossDepartmentSubjects: data.statistics?.crossDepartmentSubjects || 0,
        });

        // Set all subjects
        const allSubjectsData = data.teachingAssignments?.allSubjects || [];
        setAllSubjects(allSubjectsData);

        // Set department groups
        setDepartmentGroups(data.teachingAssignments?.byDepartment || []);
      } else {
        console.error('Failed to fetch dashboard data:', result.error);
        // Fallback to empty state
        setStats({
          courses: 0,
          students: 0,
          pendingGrading: 0,
          classesToday: 0,
          totalCredits: 0,
          crossDepartmentSubjects: 0,
        });
        setAllSubjects([]);
        setDepartmentGroups([]);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNoticesForfaculty = async () => {
    try {
      const result = await getFacultyNotices();

      if (result.success && result.data) {
        setNotices(result.data.data || []);
        console.log('✅ Faculty notices fetched:', result.data.count);
      } else {
        console.error('Failed to fetch faculty notices:', result.error);
        setNotices([]);
      }
    } catch (error) {
      console.error('Error fetching faculty notices:', error);
      setNotices([]);
    }
  };

  const fetchTodayLectures = async () => {
    setLecturesLoading(true);
    try {
      const result = await getLecturesForFaculty();
      
      if (result.success && result.data) {
        // Get today's date in YYYY-MM-DD format
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        
        // Get today's day name
        const todayDayName = today.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
        
        // Get current time in minutes since midnight for accurate comparison
        const currentTimeInMinutes = today.getHours() * 60 + today.getMinutes();
        
        // Helper function to convert HH:mm time string to minutes since midnight
        const timeToMinutes = (timeStr: string): number => {
          if (!timeStr) return 0;
          const [hours, minutes] = timeStr.split(':').map(Number);
          return (hours || 0) * 60 + (minutes || 0);
        };
        
        // Filter lectures for today
        const todaySchedule = result.data.filter((lecture: Lecture) => {
          // Check if lecture date matches today or if it's a recurring lecture for today's weekday
          const lectureDate = lecture.lectureDate ? lecture.lectureDate.split('T')[0] : null;
          const lectureWeekDay = lecture.week_day?.toLowerCase();
          
          const isToday = lectureDate === todayStr || lectureWeekDay === todayDayName;
          
          if (!isToday) return false;
          
          // Check if current time falls between lecture start and end time
          const startTime = lecture.startTime || '00:00';
          const endTime = lecture.endTime || '23:59';
          
          const startTimeInMinutes = timeToMinutes(startTime);
          const endTimeInMinutes = timeToMinutes(endTime);
          
          // Check if current time is within the lecture time range
          const isCurrentlyActive = currentTimeInMinutes >= startTimeInMinutes && currentTimeInMinutes <= endTimeInMinutes;
          
          // Debug logging for troubleshooting
          console.log(`Lecture: ${lecture.title || lecture.subject?.name}`, {
            startTime,
            endTime,
            startTimeInMinutes,
            endTimeInMinutes,
            currentTimeInMinutes,
            isCurrentlyActive,
            currentTimeFormatted: `${Math.floor(currentTimeInMinutes / 60)}:${(currentTimeInMinutes % 60).toString().padStart(2, '0')}`
          });
          
          return isCurrentlyActive;
        });
        
        // Sort by start time
        todaySchedule.sort((a, b) => {
          const timeA = a.startTime || '00:00';
          const timeB = b.startTime || '00:00';
          return timeA.localeCompare(timeB);
        });
        
        setTodayLectures(todaySchedule);
        
        // Update the classesToday stat with all today's lectures (not just current ones)
        const allTodayLectures = result.data.filter((lecture: Lecture) => {
          const lectureDate = lecture.lectureDate ? lecture.lectureDate.split('T')[0] : null;
          const lectureWeekDay = lecture.week_day?.toLowerCase();
          return lectureDate === todayStr || lectureWeekDay === todayDayName;
        });
        
        setStats(prev => ({
          ...prev,
          classesToday: allTodayLectures.length
        }));
      } else {
        console.error('Failed to fetch lectures:', result.error);
        setTodayLectures([]);
      }
    } catch (error) {
      console.error('Error fetching today\'s lectures:', error);
      setTodayLectures([]);
    } finally {
      setLecturesLoading(false);
      setLastUpdated(new Date());
    }
  };

  // Helper function to format time from 24-hour to 12-hour format
  const formatTime = (time: string) => {
    if (!time) return 'N/A';
    try {
      const [hours, minutes] = time.split(':');
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minutes} ${ampm}`;
    } catch {
      return time;
    }
  };

  // const recentActivity = [
  //   { action: 'Graded Assignment 3', course: 'Data Structures', time: '2 hours ago' },
  //   { action: 'Posted new lecture notes', course: 'Algorithms', time: '5 hours ago' },
  //   { action: 'Updated attendance', course: 'Database Systems', time: '1 day ago' },
  // ];

  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Header */}
      <div className="relative z-10 animate-slide-up-fade">
        <h2 className="text-4xl font-bold gradient-text mb-2">Welcome back, {facultyName}!</h2>
        <p className="text-gray-400">Here's your teaching overview for today</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
        {[
          { title: 'My Courses', value: stats.courses, Icon: BookIcon, gradient: 'from-blue-500 to-cyan-500', change: 'Active courses', onClick: () => navigate('/dashboard/courses') },
          { title: 'Total Students', value: stats.students, Icon: StudentIcon, gradient: 'from-green-500 to-emerald-500', change: 'Enrolled students', onClick: () => navigate('/dashboard/students') },
          { title: 'Classes Today', value: stats.classesToday, Icon: CalendarIcon, gradient: 'from-cyan-500 to-blue-500', change: 'Scheduled', onClick: () => navigate('/dashboard/schedule') },
        ].map((stat, index) => (
          <div
            key={stat.title}
            onClick={stat.onClick}
            className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in cursor-pointer"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg mb-4 animate-float-up-down`}>
              <stat.Icon className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
            <p className="text-4xl font-bold text-white mb-2">
              {loading ? '...' : formatNumber(stat.value)}
            </p>
            <p className="text-xs text-gray-500">{stat.change}</p>
          </div>
        ))}
      </div>

      {/* Notices Section */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.3s' }}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white gradient-text">Notices</h3>
              {notices.length > 0 && (
                <p className="text-sm text-gray-400">{notices.length} active notice{notices.length > 1 ? 's' : ''}</p>
              )}
            </div>
          </div>
        </div>

        {notices.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-500/20 to-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <p className="text-gray-400 text-lg mb-2">No notices available</p>
            <p className="text-gray-500 text-sm">You're all caught up! Check back later for updates.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((notice, index) => {
              const publishDate = notice.publishAt ? new Date(notice.publishAt) : null;
              const expireDate = notice.expireAt ? new Date(notice.expireAt) : null;
              const isExpiringSoon = expireDate && (expireDate.getTime() - Date.now()) < 7 * 24 * 60 * 60 * 1000; // 7 days

              return (
                <div
                  key={notice.id}
                  className="bg-white/5 rounded-xl p-5 border border-white/10 hover:border-yellow-500/30 transition-all animate-slideInUp group"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h4 className="text-lg font-semibold text-white group-hover:text-yellow-400 transition-colors">
                          {notice.title}
                        </h4>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {isExpiringSoon && (
                            <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Expiring Soon
                            </span>
                          )}
                          {notice.targetAudience === 'faculty' && (
                            <span className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-lg">
                              Faculty
                            </span>
                          )}
                          {notice.targetAudience === 'everyone' && (
                            <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg">
                              EveryOne
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                        {notice.message}
                      </p>

                      {/* Footer Info */}
                      <div className="flex items-center gap-4 text-xs text-gray-400">
                        {publishDate && (
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Published: {publishDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </div>
                        )}
                        {expireDate && (
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>Expires: {expireDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <span>By {notice.createdByRole.toUpperCase()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All Assigned Subjects */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <BookIcon className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white gradient-text">My Teaching Assignments</h3>
          </div>
          <div className="text-sm text-gray-400">
            {allSubjects.length} subjects • {stats.totalCredits} total credits
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading assignments...</p>
          </div>
        ) : allSubjects.length === 0 ? (
          <div className="text-center py-12">
            <BookIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg mb-2">No subjects assigned</p>
            <p className="text-gray-500 text-sm">Contact your HOD for subject assignments</p>
          </div>
        ) : (
          <div className="space-y-6">
            {departmentGroups.map((dept, deptIndex) => (
              <div key={dept.departmentId} className="animate-slideInUp" style={{ animationDelay: `${deptIndex * 0.1}s` }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${dept.isPrimaryDepartment
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                    : 'bg-gradient-to-r from-orange-500 to-red-500'
                    }`}>
                    {dept.isPrimaryDepartment ? (
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-white">
                      {dept.departmentName || 'Unknown Department'}
                      {dept.isPrimaryDepartment && (
                        <span className="ml-2 px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg">
                          Primary
                        </span>
                      )}
                      {!dept.isPrimaryDepartment && (
                        <span className="ml-2 px-2 py-1 bg-orange-500/20 text-orange-400 text-xs rounded-lg">
                          Cross-Department
                        </span>
                      )}
                    </h4>
                    <p className="text-sm text-gray-400">
                      {dept.subjectCount} subjects • {dept.departmentCode || 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ml-11">
                  {dept.subjects.map((subject: any, subjectIndex: number) => (
                    <div
                      key={subject.id}
                      className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all animate-slideInUp"
                      style={{ animationDelay: `${(deptIndex * 0.1) + (subjectIndex * 0.05)}s` }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h5 className="text-white font-semibold mb-1">{subject.name}</h5>
                          <p className="text-sm text-gray-400 mb-2">{subject.code}</p>
                          {subject.description && (
                            <p className="text-xs text-gray-500 line-clamp-2">{subject.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg">
                            {subject.credits || 3} Credits
                          </span>
                          {subject.isActive ? (
                            <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg">
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-lg">
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
        {/* Today's Schedule */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <CalendarIcon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white gradient-text">Current Lectures</h3>
              <p className="text-xs text-gray-400">
                {new Date().toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  month: 'short', 
                  day: 'numeric' 
                })} • {new Date().toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
                {lastUpdated && (
                  <span className="ml-2 text-gray-500">
                    • Updated {lastUpdated.toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={fetchTodayLectures}
              disabled={lecturesLoading}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all flex items-center gap-2 text-sm text-gray-400 hover:text-white disabled:opacity-50"
            >
              <svg className={`w-4 h-4 ${lecturesLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
          
          {lecturesLoading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-gray-400 text-sm">Loading current lectures...</p>
            </div>
          ) : todayLectures.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <CalendarIcon className="w-6 h-6 text-green-400" />
              </div>
              <p className="text-gray-400 text-lg mb-1">No lectures right now</p>
              <p className="text-gray-500 text-sm">No lectures are currently in session</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayLectures.map((lecture, i) => (
                <div key={lecture.id} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all animate-slideInUp" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-purple-400 font-semibold">
                        {formatTime(lecture.startTime)} - {formatTime(lecture.endTime)}
                      </span>
                      <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg">
                        {lecture.lectureType || 'Theory'}
                      </span>
                      <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-lg animate-pulse">
                        LIVE
                      </span>
                    </div>
                    <span className="px-3 py-1 bg-green-500/20 text-green-400 text-xs rounded-lg">
                      Sem {lecture.semester}
                    </span>
                  </div>
                  <h4 className="text-white font-semibold mb-1">
                    {lecture.subject?.name || lecture.title}
                  </h4>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-400">
                      {lecture.subject?.code || 'N/A'} • {lecture.division || 'All Divisions'}
                      {lecture.location && (
                        <>
                          <span className="mx-1">•</span>
                          <span className="text-cyan-400">{lecture.location}</span>
                        </>
                      )}
                    </p>
                    {lecture.year && (
                      <span className="text-xs text-gray-500">
                        Year {lecture.year}
                      </span>
                    )}
                  </div>
                  {lecture.description && (
                    <p className="text-xs text-gray-500 mt-2 line-clamp-1">
                      {lecture.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade" style={{ animationDelay: '0.6s' }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white gradient-text">Quick Actions</h3>
          </div>
          <div className="space-y-3">
            <button className="w-full bg-white/5 rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all text-left group">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <BookIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h4 className="text-white font-semibold group-hover:gradient-text transition-all">View All Courses</h4>
                  <p className="text-sm text-gray-400">Manage your teaching assignments</p>
                </div>
              </div>
            </button>

            <button className="w-full bg-white/5 rounded-xl p-4 border border-white/10 hover:border-orange-500/30 transition-all text-left group">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-semibold group-hover:gradient-text transition-all">Request Subjects</h4>
                  <p className="text-sm text-gray-400">Request to teach new subjects</p>
                </div>
              </div>
            </button>

            <button className="w-full bg-white/5 rounded-xl p-4 border border-white/10 hover:border-green-500/30 transition-all text-left group">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                  <AssignmentIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h4 className="text-white font-semibold group-hover:gradient-text transition-all">Grade Assignments</h4>
                  <p className="text-sm text-gray-400">{stats.pendingGrading} pending reviews</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyOverview;
