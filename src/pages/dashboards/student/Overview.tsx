import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllSubjects, getSubjectsByDepartment } from '../../../api/organizationApi';
import { getMyStudentProfile } from '../../../api/studentProfileApi';
import { BookIcon, AssignmentIcon, AttendanceIcon, TargetIcon, ChartIcon, CalendarIcon, ClockIcon, TrendingUpIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { InstagramStoriesSection } from '../../../components/InstagramStoriesSection';
import ChallengeStatsCard from '../../../components/ChallengeStatsCard';
// import { MyStoriesSection } from '../../../components/MyStoriesSection';
import { getStudentNotices, type Notice } from '../../../api/notice';
import { studyMaterialApi, type StudyMaterial } from '../../../api/studyMaterialApi';
import { assignmentSubmissionApi, type AssignmentSubmission } from '../../../api/assignmentSubmissionApi';
import { getMyAttendanceStats } from '../../../api/attendanceApi';
import { getLecturesForStudent, type Lecture } from '../../../api/lectureApi';
import { formatNumber } from '@/utils/numberUtils';
import { AskAIIcon } from '../../../components/icons/AskAIIcon';



interface UpcomingClass {
  id: string;
  courseName: string;
  time: string;
  room: string;
  courseCode: string;
  instructor: string;
  type: 'theory' | 'lab';
}

interface RecentActivity {
  id: string;
  type: 'assignment' | 'grade' | 'attendance';
  title: string;
  description: string;
  time: string;
}

interface Assignment extends StudyMaterial {
  course: string;
  courseCode: string;
  status: 'pending' | 'submitted' | 'graded' | 'late';
  grade?: number;
  submission?: AssignmentSubmission;
  isFromStudyMaterial?: boolean;
}

const StudentOverview = () => {
  const [stats, setStats] = useState({
    enrolledCourses: 0,
    assignments: 0,
    attendance: 0,
    monthlyAttendance: 0,
    yearlyAttendance: 0,
    gpa: 0,
  });
  const [attendanceView, setAttendanceView] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [currentUserProfileId, setCurrentUserProfileId] = useState<string | null>(null);
  const departmentId = localStorage.getItem('department_id')?.trim() || '';
  console.log('🔍 Department ID from localStorage:', `"${departmentId}"`);
  console.log('🔍 Department ID length:', departmentId.length);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [noticeLoading, setNoticeLoading] = useState(true);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [todaySchedule, setTodaySchedule] = useState<UpcomingClass[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);

  // Fetch assignments and submissions
  useEffect(() => {
    const fetchAssignmentsAndSubmissions = async () => {
      try {
        // First fetch submissions
        const submissionsResponse = await assignmentSubmissionApi.getMySubmissions();
        const submissionsData = Array.isArray(submissionsResponse.data) ? submissionsResponse.data : [];

        // Then fetch assignments
        const subjectsData = await getAllSubjects();
        const studyMaterialAssignments: Assignment[] = [];

        for (const subject of subjectsData || []) {
          try {
            const response = await studyMaterialApi.getMaterials({
              subjectId: subject.id,
              type: 'assignment'
            });

            const materials = Array.isArray(response.data) ? response.data : [];

            console.log("Fetched assignments for student dashboard: ", materials);

            // Convert study materials to assignments
            const subjectAssignments = materials.map((material: StudyMaterial) => {
              // Find submission for this assignment
              const submission = submissionsData.find((sub: AssignmentSubmission) => sub.assignmentId === material.id);

              let status: 'pending' | 'submitted' | 'graded' | 'late' = 'pending';
              let grade: number | undefined;

              if (submission) {
                status = submission.status as 'pending' | 'submitted' | 'graded' | 'late';
                if (submission.marks !== undefined && submission.totalMarks !== undefined) {
                  grade = Math.round((submission.marks / submission.totalMarks) * 100);
                }
              }

              return {
                ...material,
                course: subject.name,
                courseCode: subject.code,
                status,
                grade,
                submission,
                isFromStudyMaterial: true
              } as Assignment;
            });

            studyMaterialAssignments.push(...subjectAssignments);
          } catch (error) {
            console.error(`Error fetching assignments for subject ${subject.name}:`, error);
          }
        }

        // Set assignments
        setAssignments(studyMaterialAssignments);
      } catch (error) {
        console.error('Error fetching assignments and submissions:', error);
        setAssignments([]);
      }
    };

    fetchAssignmentsAndSubmissions();
  }, []);

  // Fetch today's schedule
  useEffect(() => {
    const fetchTodaySchedule = async () => {
      setScheduleLoading(true);
      try {
        const response = await getLecturesForStudent();
        console.log("📅 All lectures response:", response);

        if (response.success && response.data) {
          const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
          console.log("📅 Today is:", today);

          // Log all lecture days for debugging
          response.data.forEach((lecture: Lecture, index: number) => {
            const lectureDay = lecture.week_day.charAt(0).toUpperCase() + lecture.week_day.slice(1).toLowerCase();
            console.log(`📅 Lecture ${index + 1}: ${lecture.subject?.name || lecture.title} - Day: "${lecture.week_day}" -> Formatted: "${lectureDay}" - Matches today: ${lectureDay === today}`);
          });

          // Transform and filter for today's lectures
          const todayLectures: UpcomingClass[] = response.data
            .filter((lecture: Lecture) => {
              const lectureDay = lecture.week_day.charAt(0).toUpperCase() + lecture.week_day.slice(1).toLowerCase();
              const todayLower = today.toLowerCase();
              const lectureDayLower = lecture.week_day.toLowerCase();

              // Try multiple comparison methods
              const exactMatch = lectureDay === today;
              const lowerCaseMatch = lectureDayLower === todayLower;
              const partialMatch = todayLower.includes(lectureDayLower) || lectureDayLower.includes(todayLower);

              console.log(`📅 Comparing: "${lectureDay}" vs "${today}" | Lower: "${lectureDayLower}" vs "${todayLower}" | Exact: ${exactMatch} | Lower: ${lowerCaseMatch} | Partial: ${partialMatch}`);

              return exactMatch || lowerCaseMatch;
            })
            .map((lecture: Lecture) => ({
              id: lecture.id,
              courseName: lecture.subject?.name ?? lecture.title,
              time: `${lecture.startTime.slice(0, 5)} - ${lecture.endTime.slice(0, 5)}`,
              room: lecture.lectureType === 'lab' ? 'Lab' : 'Classroom',
              courseCode: lecture.subject?.code ?? 'N/A',
              instructor: lecture.faculty ? `${lecture.faculty.firstName} ${lecture.faculty.lastName}` : 'Faculty',
              type: lecture.lectureType === 'lab' ? 'lab' : 'theory'
            }));

          console.log("📅 Filtered today's lectures:", todayLectures);
          setTodaySchedule(todayLectures);
        } else {
          console.log("📅 No lectures data or API failed:", response);
          setTodaySchedule([]);
        }
      } catch (error) {
        console.error('Error fetching today\'s schedule:', error);
        setTodaySchedule([]);
      } finally {
        setScheduleLoading(false);
      }
    };

    fetchTodaySchedule();
  }, []);


  // Mock data for upcoming classes - removed since we're using real data now

  // Mock data for recent activities
  const recentActivities: RecentActivity[] = [
    {
      id: '1',
      type: 'assignment',
      title: 'New Assignment Posted',
      description: 'Data Structures Project - Due in 5 days',
      time: '2 hours ago'
    },
    {
      id: '2',
      type: 'grade',
      title: 'Grade Published',
      description: 'Database Design Assignment - 95/100',
      time: '5 hours ago'
    },
    {
      id: '3',
      type: 'attendance',
      title: 'Attendance Marked',
      description: 'Operating Systems - Present',
      time: '1 day ago'
    },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Get current user's profile
        const currentUserResult = await getMyStudentProfile();
        if (currentUserResult.success && currentUserResult.data) {
          setCurrentUserProfileId(currentUserResult.data.profile.id);
        }

        // Get subjects for stats
        const subjectsRes = await getSubjectsByDepartment(departmentId);

        // Get real attendance stats
        let attendancePercentage = Math.floor(Math.random() * 30) + 70; // fallback to random
        let monthlyAttendancePercentage = Math.floor(Math.random() * 30) + 70;
        let yearlyAttendancePercentage = Math.floor(Math.random() * 30) + 70;
        try {
          const attendanceStatsResponse = await getMyAttendanceStats();
          if (attendanceStatsResponse.success && attendanceStatsResponse.data) {
            attendancePercentage = attendanceStatsResponse.data.overallPercentage;
            monthlyAttendancePercentage = attendanceStatsResponse.data.monthlyPercentage;
            yearlyAttendancePercentage = attendanceStatsResponse.data.yearlyPercentage;
          }
        } catch (error) {
          console.error('Error fetching attendance stats:', error);
        }

        // Calculate pending assignments count from the assignments state
        const pendingAssignmentsCount = assignments.filter((a: Assignment) => a.status === 'pending').length;

        setStats({
          enrolledCourses: subjectsRes.subjects.filter((s: any) => s.isActive).length,
          assignments: pendingAssignmentsCount, // Use real pending assignments count
          attendance: attendancePercentage, // Use real attendance percentage
          monthlyAttendance: monthlyAttendancePercentage,
          yearlyAttendance: yearlyAttendancePercentage,
          gpa: parseFloat((Math.random() * 2 + 2).toFixed(2)),
        });

        // ✅ GET NOTICES (student can see student + both)
        const noticeRes = await getStudentNotices();

        if (noticeRes.success && noticeRes.data) {
          setNotices(noticeRes.data.data || []);
          console.log('✅ Student notices fetched:', noticeRes.data.count);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
        setNoticeLoading(false);
      }
    };

    if (departmentId) {
      fetchData();
    }
  }, [departmentId, assignments]); // Add assignments as dependency


  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'assignment': return AssignmentIcon;
      case 'grade': return TargetIcon;
      case 'attendance': return AttendanceIcon;
      default: return ChartIcon;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'assignment': return 'from-orange-500 to-red-500';
      case 'grade': return 'from-green-500 to-emerald-500';
      case 'attendance': return 'from-blue-500 to-cyan-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };


  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* My Stories Section - Where user can see who viewed their stories */}
      {/* {currentUserProfileId && (
        <div className="relative z-10">
          <MyStoriesSection profileId={currentUserProfileId} />
        </div>
      )} */}

      {/* Instagram-style Stories Section - Stories from other users */}
      {currentUserProfileId && (
        <div className="relative z-10">
          <InstagramStoriesSection profileId={currentUserProfileId} />
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        {/* Enrolled Courses */}
        <Link
          to="/dashboard/courses"
          className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-fade-in cursor-pointer"
          style={{ animationDelay: '0s' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500 animate-shimmer"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down">
                <BookIcon className="w-7 h-7 text-white" />
              </div>
              <TrendingUpIcon className="w-6 h-6 text-gray-600 group-hover:text-purple-400 transition-colors duration-300" />
            </div>
            <h3 className="text-gray-400 text-sm font-medium mb-1">Enrolled Courses</h3>
            <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
              {loading ? '...' : formatNumber(stats.enrolledCourses)}
            </p>
            <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">This semester</p>
          </div>
        </Link>

        {/* Pending Tasks */}
        <Link
          to="/dashboard/assignments"
          className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-fade-in cursor-pointer"
          style={{ animationDelay: '0.1s' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500 animate-shimmer"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down">
                <AssignmentIcon className="w-7 h-7 text-white" />
              </div>
              <TrendingUpIcon className="w-6 h-6 text-gray-600 group-hover:text-purple-400 transition-colors duration-300" />
            </div>
            <h3 className="text-gray-400 text-sm font-medium mb-1">Pending Tasks</h3>
            <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
              {loading ? '...' : formatNumber(stats.assignments)}
            </p>
            <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">Assignments</p>
          </div>
        </Link>

        {/* Attendance with Toggle */}
        <Link
          to="/dashboard/attendance"
          className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-fade-in cursor-pointer"
          style={{ animationDelay: '0.2s' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500 animate-shimmer"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down">
                <AttendanceIcon className="w-7 h-7 text-white" />
              </div>
              {/* Toggle Button */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setAttendanceView(attendanceView === 'monthly' ? 'yearly' : 'monthly');
                }}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-xs text-gray-300 hover:text-white"
              >
                {attendanceView === 'monthly' ? (
                  <>
                    <CalendarIcon className="w-3 h-3" />
                    <span>Month</span>
                  </>
                ) : (
                  <>
                    <ClockIcon className="w-3 h-3" />
                    <span>Year</span>
                  </>
                )}
              </button>
            </div>
            <h3 className="text-gray-400 text-sm font-medium mb-1">
              {attendanceView === 'monthly' ? 'Monthly' : 'Yearly'} Attendance
            </h3>
            <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
              {loading ? '...' : `${attendanceView === 'monthly' ? stats.monthlyAttendance : stats.yearlyAttendance}%`}
            </p>
            <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">
              {attendanceView === 'monthly' ? 'This month' : 'This year'}
            </p>
          </div>
        </Link>

        {/* GPA */}
        <Link
          to="/dashboard/grades"
          className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-fade-in cursor-pointer"
          style={{ animationDelay: '0.3s' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500 animate-shimmer"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down">
                <TargetIcon className="w-7 h-7 text-white" />
              </div>
              <TrendingUpIcon className="w-6 h-6 text-gray-600 group-hover:text-purple-400 transition-colors duration-300" />
            </div>
            <h3 className="text-gray-400 text-sm font-medium mb-1">GPA</h3>
            <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
              {loading ? '...' : stats.gpa}
            </p>
            <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">Current</p>
          </div>
        </Link>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
        {/* Today's Schedule */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <CalendarIcon className="w-6 h-6 text-purple-400" />
              Today's Schedule
            </h2>
            <Link to="/dashboard/schedule" className="text-sm text-purple-400 hover:text-purple-300 transition-colors">
              View All →
            </Link>
          </div>

          {scheduleLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
          ) : todaySchedule.length === 0 ? (
            <div className="text-center py-8">
              <CalendarIcon className="w-12 h-12 mx-auto mb-3 text-gray-600" />
              <p className="text-gray-400">No classes scheduled for today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySchedule.map((classItem) => (
                <div
                  key={classItem.id}
                  className="group p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-purple-500/50 transition-all duration-300 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
  <div className="flex items-center gap-3">
    <div
      className={`w-10 h-10 bg-gradient-to-r ${
        classItem.type === 'lab'
          ? 'from-purple-500 to-pink-500'
          : 'from-blue-500 to-cyan-500'
      } rounded-lg flex items-center justify-center`}
    >
      <BookIcon className="w-5 h-5 text-white" />
    </div>
    <div>
      <h3 className="text-white font-semibold group-hover:gradient-text transition-all">
        {classItem.courseName}
      </h3>
      <p className="text-xs text-gray-400">{classItem.room}</p>
    </div>
  </div>

  {/* Right Side (Time + Ask AI) */}
  <div className="flex items-center gap-3">
    <div className="flex items-center gap-2 text-purple-400">
      <ClockIcon className="w-4 h-4" />
      <span className="text-sm font-semibold">{classItem.time}</span>
    </div>

    {/* Ask AI Button */}
    <button
      onClick={(e) => {
        e.stopPropagation();
        console.log("Ask AI for:", classItem.courseName);
      }}
      className="flex items-center gap-1 px-2 py-1 text-xs bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-md shadow-md transition-all duration-300 hover:scale-105"
    >
      <AskAIIcon className="w-3 h-3" />
      Ask AI
    </button>
  </div>
</div>

                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <ChartIcon className="w-6 h-6 text-purple-400" />
              Recent Activity
            </h2>
          </div>

          <div className="space-y-3">
            {recentActivities.map((activity) => {
              const ActivityIcon = getActivityIcon(activity.type);
              return (
                <div
                  key={activity.id}
                  className="group p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-purple-500/50 transition-all duration-300 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 bg-gradient-to-r ${getActivityColor(activity.type)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                      <ActivityIcon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-semibold mb-1 group-hover:gradient-text transition-all">
                        {activity.title}
                      </h3>
                      <p className="text-sm text-gray-400 mb-1">{activity.description}</p>
                      <p className="text-xs text-gray-500">{activity.time}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Notices Section - Course Wise */}
      <div
        className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in"
        style={{ animationDelay: '0.55s' }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <svg
              className="w-6 h-6 text-indigo-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V4a2 2 0 10-4 0v1.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0a3 3 0 11-6 0h6z"
              />
            </svg>
            Notices
          </h2>

          <Link
            to="/dashboard/notices"
            className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            View All →
          </Link>
        </div>

        {/* Notice List - Grouped by Course */}
        <div className="space-y-6">
          {noticeLoading ? (
            <p className="text-gray-400 text-center py-6">Loading notices...</p>
          ) : notices.length === 0 ? (
            <p className="text-gray-400 text-center py-6">
              No notices available
            </p>
          ) : (
            <>
              {/* Department-wide notices (no courseId) */}
              {notices.filter(n => !n.courseId).length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-indigo-300 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-indigo-400 rounded-full"></span>
                    Department Notices
                  </h3>
                  <div className="space-y-3 ml-4">
                    {notices
                      .filter(n => !n.courseId)
                      .slice(0, 2)
                      .map((notice) => (
                        <div
                          key={notice.id}
                          className="p-4 bg-white/5 rounded-xl border border-white/10 hover:border-indigo-500/40 transition-all"
                        >
                          <h4 className="text-white font-semibold mb-1">
                            {notice.title}
                          </h4>
                          <p className="text-sm text-gray-400 line-clamp-2">
                            {notice.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-2">
                            {new Date(notice.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Course-wise notices */}
              {(() => {
                const courseNotices = notices.filter(n => n.courseId);
                const groupedByCourse = courseNotices.reduce((acc, notice) => {
                  const courseId = notice.courseId || 'unknown';
                  if (!acc[courseId]) {
                    acc[courseId] = [];
                  }
                  acc[courseId].push(notice);
                  return acc;
                }, {} as Record<string, typeof notices>);

                return Object.entries(groupedByCourse).length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(groupedByCourse).slice(0, 2).map(([courseId, courseNoticesList]) => (
                      <div key={courseId}>
                        <h3 className="text-lg font-semibold text-purple-300 mb-3 flex items-center gap-2">
                          <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                          {courseNoticesList[0]?.courseId ? `Course: ${courseId}` : 'Course Notices'}
                        </h3>
                        <div className="space-y-3 ml-4">
                          {courseNoticesList.slice(0, 2).map((notice) => (
                            <div
                              key={notice.id}
                              className="p-4 bg-white/5 rounded-xl border border-white/10 hover:border-purple-500/40 transition-all"
                            >
                              <h4 className="text-white font-semibold mb-1">
                                {notice.title}
                              </h4>
                              <p className="text-sm text-gray-400 line-clamp-2">
                                {notice.message}
                              </p>
                              <p className="text-xs text-gray-500 mt-2">
                                {new Date(notice.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null;
              })()}
            </>
          )}
        </div>
      </div>

      {/* Challenge Stats Widget */}
      <div className="relative z-10 animate-fade-in" style={{ animationDelay: '0.5s' }}>
        <ChallengeStatsCard />
      </div>

      {/* Quick Actions */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.6s' }}>
        <h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            // { title: 'View Courses', Icon: BookIcon, gradient: 'from-blue-500 to-cyan-500', link: '/dashboard/courses' },
            { title: 'Submit Assignment', Icon: AssignmentIcon, gradient: 'from-orange-500 to-red-500', link: '/dashboard/assignments' },
            { title: 'Check Attendance', Icon: AttendanceIcon, gradient: 'from-green-500 to-emerald-500', link: '/dashboard/attendance' },
            // { title: 'View Grades', Icon: TargetIcon, gradient: 'from-purple-500 to-pink-500', link: '/dashboard/grades' },
          ].map((action) => (
            <Link
              key={action.title}
              to={action.link}
              className="group p-6 glass-effect rounded-xl border border-white/10 hover:border-purple-500/50 transition-all duration-300 hover:scale-105 cursor-pointer text-center"
            >
              <div className={`w-12 h-12 bg-gradient-to-r ${action.gradient} rounded-xl flex items-center justify-center shadow-lg mx-auto mb-3 group-hover:shadow-2xl transition-all duration-300`}>
                <action.Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-white font-semibold text-sm group-hover:gradient-text transition-all">
                {action.title}
              </h3>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentOverview;
