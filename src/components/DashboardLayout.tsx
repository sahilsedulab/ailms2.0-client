import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { logout } from '../api/authApi';
import { getUnreadMessageCount } from '../api/chatApi';
import { getUnreadNotificationsCount } from '../api/notificationApi';
import { getMyProfile } from '../api/userApi';
import ActivityModal from './ActivityModal';
import LogoUploadModal from './LogoUploadModal';
import { socketService } from '../services/socketService';
import { OnlineUsersProvider } from '../contexts/OnlineUsersContext';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ThemeToggle';
import { 
  CrownIcon, UniversityIcon, CollegeIcon, CheckCircleIcon, UsersIcon, 
  ChartIcon, SettingsIcon, DepartmentIcon, FacultyIcon, StudentIcon,
  BookIcon, CalendarIcon, AssignmentIcon, AttendanceIcon, TargetIcon,
  TieIcon, UserIcon, LogoutIcon, GraduationCapIcon, DocumentIcon, BrainwaveIcon, AudioIcon, GamepadIcon, SelfStudyIcon
} from './icons/DashboardIcons';
import { useGlobalTimeTracking } from '../hooks/useGlobalTimeTracking';

interface DashboardLayoutProps {
  children: ReactNode;
  userRole: string;
  userName: string;
}

const DashboardLayout = ({ children, userRole, userName }: DashboardLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkMode } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showLogoUploadModal, setShowLogoUploadModal] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [organizationName, setOrganizationName] = useState<string>('');
  const [departmentName, setDepartmentName] = useState<string>('');
  const [organizationId, setOrganizationId] = useState<string | null>(null);


  const handleLogout = () => {
    logout();
    navigate('/login');
  };

   useEffect(() => {
    const fetchProfile = async () => {
      try {
        const result = await getMyProfile();
        if (!result.success || !result.data) return;

        const user = result.data;
        setCurrentUserId(user.id);

        // ---------------------------
        // ORGANIZATION + DEPARTMENT
        // ---------------------------

        if (userRole === 'university_admin' && user.universityId) {
          const { getUniversityById } = await import('../api/organizationApi');
          const uni = await getUniversityById(user.universityId);
          if (uni.success && uni.university) {
            setOrganizationName(uni.university.name);
            setLogoUrl(uni.university.logoUrl || null);
            setOrganizationId(user.universityId);
          }
        }

        else if (user.collegeId) {
          const { getCollegeById} =
            await import('../api/organizationApi');

          const college = await getCollegeById(user.collegeId);
          if (college.success && college.college) {
            setOrganizationName(college.college.name);
            setLogoUrl(college.college.logoUrl || null);
            setOrganizationId(user.collegeId);
          }

         if (['hod', 'faculty', 'student'].includes(userRole)) {
  const departmentId =
    user.departmentId || user.departmentId;

  if (departmentId && user.collegeId) {
    const { getDepartmentsByCollege } =
      await import('../api/organizationApi');

    const deptResult = await getDepartmentsByCollege(user.collegeId);

    const dept = deptResult.departments.find(
      (d: any) => d.id === departmentId
    );

    if (dept) {
      setDepartmentName(dept.name);
    }
  }



          }
        }

        // ---------------------------
        // STUDENT UNREAD COUNTS
        // ---------------------------

        if (userRole === 'student') {
          const unreadMsg = await getUnreadMessageCount(user.id);
          if (unreadMsg.success && unreadMsg.data !== undefined) {
            setUnreadMessageCount(unreadMsg.data);
          }

          const unreadNoti = await getUnreadNotificationsCount();
          if (unreadNoti.success && unreadNoti.data !== undefined) {
            setUnreadNotificationCount(unreadNoti.data);
          }
        }

      } catch (error) {
        console.error('DashboardLayout profile error:', error);
      }
    };

    fetchProfile();
  }, [userRole]);

  // ✅ Auto Refresh Unread Counts (Student Only)
  useEffect(() => {
    if (userRole !== 'student' || !currentUserId) return;

    const interval = setInterval(async () => {
      try {
        const unreadMsg = await getUnreadMessageCount(currentUserId);
        if (unreadMsg.success && unreadMsg.data !== undefined) {
          setUnreadMessageCount(unreadMsg.data);
        }

        const unreadNoti = await getUnreadNotificationsCount();
        if (unreadNoti.success && unreadNoti.data !== undefined) {
          setUnreadNotificationCount(unreadNoti.data);
        }
      } catch (error) {
        console.error('Unread refresh error:', error);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [userRole, currentUserId]);

  // ✅ Custom Event Listeners
  useEffect(() => {
    const handleMessageEvent = () => {
      if (!currentUserId) return;
      getUnreadMessageCount(currentUserId).then((res) => {
        if (res.success && res.data !== undefined) {
          setUnreadMessageCount(res.data);
        }
      });
    };

    const handleNotificationEvent = () => {
      getUnreadNotificationsCount().then((res) => {
        if (res.success && res.data !== undefined) {
          setUnreadNotificationCount(res.data);
        }
      });
    };

    window.addEventListener('messageRead', handleMessageEvent);
    window.addEventListener('messageSent', handleMessageEvent);
    window.addEventListener('notificationRead', handleNotificationEvent);
    window.addEventListener('notificationDeleted', handleNotificationEvent);

    return () => {
      window.removeEventListener('messageRead', handleMessageEvent);
      window.removeEventListener('messageSent', handleMessageEvent);
      window.removeEventListener('notificationRead', handleNotificationEvent);
      window.removeEventListener('notificationDeleted', handleNotificationEvent);
    };
  }, [currentUserId]);

  // ✅ Socket Live Updates
  useEffect(() => {
    if (userRole === 'student' && currentUserId) {
      if (!socketService.isConnected()) {
        socketService.connect(currentUserId);
      }

      socketService.onNewActivity(() => {
        getUnreadNotificationsCount().then((res) => {
          if (res.success && res.data !== undefined) {
            setUnreadNotificationCount(res.data);
          }
        });
      });

      return () => {
        socketService.offNewActivity();
      };
    }
  }, [userRole, currentUserId]);

  useGlobalTimeTracking(userRole, true);

  // Fetch current user and unread message count for students
  useEffect(() => {
    const fetchUserAndUnreadCount = async () => {
      if (userRole === 'student') {
        try {
          const userResult = await getMyProfile();
          if (userResult.success && userResult.data) {
            console.log('🆔 DashboardLayout: Setting currentUserId to:', userResult.data.id);
            setCurrentUserId(userResult.data.id);
            
            // Fetch unread message count
            const unreadResult = await getUnreadMessageCount(userResult.data.id);
            if (unreadResult.success && unreadResult.data !== undefined) {
              setUnreadMessageCount(unreadResult.data);
            }

            // Fetch unread notification count
            const notificationResult = await getUnreadNotificationsCount();
            if (notificationResult.success && notificationResult.data !== undefined) {
              setUnreadNotificationCount(notificationResult.data);
            }
          }
        } catch (error) {
          console.error('Error fetching user or unread count:', error);
        }
      }
    };

    fetchUserAndUnreadCount();

 

    
    // Refresh unread count every 30 seconds for students
    let interval: number | null = null;
    if (userRole === 'student' && currentUserId) {
      interval = setInterval(async () => {
        try {
          const unreadResult = await getUnreadMessageCount(currentUserId);
          if (unreadResult.success && unreadResult.data !== undefined) {
            setUnreadMessageCount(unreadResult.data);
          }

          const notificationResult = await getUnreadNotificationsCount();
          if (notificationResult.success && notificationResult.data !== undefined) {
            setUnreadNotificationCount(notificationResult.data);
          }
        } catch (error) {
          console.error('Error refreshing unread count:', error);
        }
      }, 30000); // 30 seconds
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [userRole, currentUserId]);

  // Fetch logo for university and college admins, and college logo for other roles
  useEffect(() => {
    const fetchLogo = async () => {
      try {
        const userResult = await getMyProfile();
        if (userResult.success && userResult.data) {
          console.log('User data:', userResult.data);
          
          if (userRole === 'university_admin' && userResult.data.universityId) {
            const { getUniversityById } = await import('../api/organizationApi');
            const universityResult = await getUniversityById(userResult.data.universityId);
            console.log('University result:', universityResult);
            
            if (universityResult.success && universityResult.university?.logoUrl) {
              console.log('Logo URL from API:', universityResult.university.logoUrl);
              setLogoUrl(universityResult.university.logoUrl);
              setOrganizationId(userResult.data.universityId);
            } else {
              console.log('No logo URL found in university data');
              setOrganizationId(userResult.data.universityId);
            }
          } else if (userRole === 'college_admin' && userResult.data.collegeId) {
            const { getCollegeById } = await import('../api/organizationApi');
            const collegeResult = await getCollegeById(userResult.data.collegeId);
            console.log('College result:', collegeResult);
            
            if (collegeResult.success && collegeResult.college?.logoUrl) {
              console.log('Logo URL from API:', collegeResult.college.logoUrl);
              setLogoUrl(collegeResult.college.logoUrl);
              setOrganizationId(userResult.data.collegeId);
            } else {
              console.log('No logo URL found in college data');
              setOrganizationId(userResult.data.collegeId);
            }
          } else if (['hod', 'faculty', 'student', 'parent'].includes(userRole) && userResult.data.collegeId) {
            // For HOD, Faculty, Student, and Parent - fetch college logo
            const { getCollegeById } = await import('../api/organizationApi');
            const collegeResult = await getCollegeById(userResult.data.collegeId);
            console.log('College result for', userRole, ':', collegeResult);
            
            if (collegeResult.success && collegeResult.college?.logoUrl) {
              console.log('College logo URL from API:', collegeResult.college.logoUrl);
              setLogoUrl(collegeResult.college.logoUrl);
            } else {
              console.log('No logo URL found in college data');
            }
          }
        }
      } catch (error) {
        console.error('Error fetching logo:', error);
      }
    };

    if (userRole === 'university_admin' || userRole === 'college_admin' || ['hod', 'faculty', 'student', 'parent'].includes(userRole)) {
      fetchLogo();
    }
  }, [userRole]);

  // Function to refresh unread count (can be called when user opens messages)
  const refreshUnreadCount = async () => {
    if (currentUserId) {
      try {
        const unreadResult = await getUnreadMessageCount(currentUserId);
        if (unreadResult.success && unreadResult.data !== undefined) {
          setUnreadMessageCount(unreadResult.data);
        }
      } catch (error) {
        console.error('Error refreshing unread count:', error);
      }
    }
  };

  // Function to refresh notification count
  const refreshNotificationCount = async () => {
    try {
      const notificationResult = await getUnreadNotificationsCount();
      if (notificationResult.success && notificationResult.data !== undefined) {
        setUnreadNotificationCount(notificationResult.data);
      }
    } catch (error) {
      console.error('Error refreshing notification count:', error);
    }
  };

  // Listen for message events to refresh unread count
  useEffect(() => {
    const handleMessageEvent = () => {
      refreshUnreadCount();
    };

    const handleNotificationEvent = () => {
      refreshNotificationCount();
    };

    // Listen for custom events
    window.addEventListener('messageRead', handleMessageEvent);
    window.addEventListener('messageSent', handleMessageEvent);
    window.addEventListener('notificationRead', handleNotificationEvent);
    window.addEventListener('notificationDeleted', handleNotificationEvent);

    return () => {
      window.removeEventListener('messageRead', handleMessageEvent);
      window.removeEventListener('messageSent', handleMessageEvent);
      window.removeEventListener('notificationRead', handleNotificationEvent);
      window.removeEventListener('notificationDeleted', handleNotificationEvent);
    };
  }, [currentUserId]);

  // Listen for real-time activity updates via socket
  useEffect(() => {
    if (userRole === 'student' && currentUserId) {
      // Connect socket if not already connected
      if (!socketService.isConnected()) {
        socketService.connect(currentUserId);
      }

      // Listen for new activities
      const handleNewActivity = () => {
        refreshNotificationCount();
      };

      socketService.onNewActivity(handleNewActivity);

      return () => {
        socketService.offNewActivity();
      };
    }
  }, [userRole, currentUserId]);

  const roleConfig = {
    super_admin: {
      title: 'Super Admin',
      Icon: CrownIcon,
      gradient: 'from-yellow-500 to-orange-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'Universities', Icon: UniversityIcon, path: '/dashboard/universities' },
        { name: 'Approvals', Icon: CheckCircleIcon, path: '/dashboard/approvals' },
        { name: 'All Users', Icon: UsersIcon, path: '/dashboard/users' },
        { name: 'Achievement Management', Icon: TargetIcon, path: '/dashboard/achievement-management' },
        { name: 'Token Analytics', Icon: ChartIcon, path: '/dashboard/token-analytics' },
        // { name: 'System Reports', Icon: ChartIcon, path: '/dashboard/reports' },
        { name: 'Settings', Icon: SettingsIcon, path: '/dashboard/settings' },
        { name: 'Audio Management', Icon: AudioIcon, path: '/dashboard/audio-management' },
      ]
    },
    university_admin: {
      title: 'University Admin',
      Icon: UniversityIcon,
      gradient: 'from-indigo-500 to-purple-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'Colleges', Icon: CollegeIcon, path: '/dashboard/colleges' },
        { name: 'College Admins', Icon: UsersIcon, path: '/dashboard/users' },
        { name: 'Approvals', Icon: CheckCircleIcon, path: '/dashboard/approvals' },
        // { name: 'Reports', Icon: ChartIcon, path: '/dashboard/reports' },
        { name: 'Settings', Icon: SettingsIcon, path: '/dashboard/settings' },
      ]
    },
    college_admin: {
      title: 'College Admin',
      Icon: CollegeIcon,
      gradient: 'from-purple-500 to-pink-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'Departments', Icon: DepartmentIcon, path: '/dashboard/departments' },
        { name: 'HODs', Icon: UsersIcon, path: '/dashboard/users' },
        { name: 'Approvals', Icon: CheckCircleIcon, path: '/dashboard/approvals' },
        // { name: 'Faculty', Icon: FacultyIcon, path: '/dashboard/faculty' },
        // { name: 'Students', Icon: StudentIcon, path: '/dashboard/students' },
        { name: 'Reports', Icon: ChartIcon, path: '/dashboard/reports' },
      ]
    },
    hod: {
      title: 'Head of Department',
      Icon: TieIcon,
      gradient: 'from-pink-500 to-red-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'Faculty', Icon: FacultyIcon, path: '/dashboard/faculty' },
        { name: 'Students', Icon: StudentIcon, path: '/dashboard/students' },
        { name: 'Courses', Icon: BookIcon, path: '/dashboard/course-management' },
        { name: 'Subjects', Icon: BookIcon, path: '/dashboard/courses' },
        { name: 'Notices', Icon: BookIcon, path: '/dashboard/notices' },
        { name: 'My Teaching', Icon: BookIcon, path: '/dashboard/schedules' },
        { name: 'Subject Assignment', Icon: AssignmentIcon, path: '/dashboard/subject-assignment' },
        { name: 'Request Subjects', Icon: AssignmentIcon, path: '/dashboard/subject-requests' },
        { name: 'Manage Requests', Icon: CheckCircleIcon, path: '/dashboard/manage-requests' },
        { name: 'Create Schedule', Icon: CalendarIcon, path: '/dashboard/schedule' },
        { name: 'Study Materials', Icon: DocumentIcon, path: '/dashboard/study-materials' },
        { name: 'Assignment Submissions', Icon: TargetIcon, path: '/dashboard/assignment-submissions' },
        { name: 'Video Management', Icon: DocumentIcon, path: '/dashboard/video-management' },
        { name: 'Attendance Overview', Icon: AttendanceIcon, path: '/dashboard/attendance-overview' },
        { name: 'Approvals', Icon: CheckCircleIcon, path: '/dashboard/approvals' },
        { name: 'Parent Approvals', Icon: UsersIcon, path: '/dashboard/parent-approvals' },
        { name: 'Reports', Icon: ChartIcon, path: '/dashboard/reports' },
        // { name: 'Settings', Icon: SettingsIcon, path: '/dashboard/settings' },
      ]
    },
    faculty: {
      title: 'Faculty',
      Icon: FacultyIcon,
      gradient: 'from-orange-500 to-yellow-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'My Subjects', Icon: BookIcon, path: '/dashboard/subjects' },
        { name: 'Subject Requests', Icon: AssignmentIcon, path: '/dashboard/subject-requests' },
        { name: 'Students', Icon: StudentIcon, path: '/dashboard/students' },
        { name: 'Schedule', Icon: CalendarIcon, path: '/dashboard/schedule' },
        // { name: 'Grading', Icon: TargetIcon, path: '/dashboard/grading' },
        { name: 'Attendance', Icon: AttendanceIcon, path: '/dashboard/attendance' },
        { name: 'Study Materials', Icon: DocumentIcon, path: '/dashboard/study-materials' },
        { name: 'Assignment Submissions', Icon: CheckCircleIcon, path: '/dashboard/assignment-submissions' },
        { name: 'Video Management', Icon: DocumentIcon, path: '/dashboard/video-management' },
        { name: 'Viva', Icon: BookIcon, path: '/dashboard/viva' },
        { name: 'Test Management', Icon: DocumentIcon, path: '/dashboard/test-management' },
      ]
    },
    student: {
      title: 'Student',
      Icon: GraduationCapIcon,
      gradient: 'from-green-500 to-emerald-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'AI Learning Hub', Icon: BookIcon, path: '/dashboard/ai-learning' },
        { name: 'Tournament & Games', Icon: GamepadIcon, path: '/dashboard/tournament-game' },
        { name: 'Challenges', Icon: TargetIcon, path: '/dashboard/challenges' },
        { name: 'Posts Feed', Icon: ChartIcon, path: '/dashboard/posts' },
        // { name: 'Browse Profiles', Icon: UsersIcon, path: '/dashboard/browse-profiles' },
        // { name: 'My Courses', Icon: BookIcon, path: '/dashboard/courses' },
        { name: 'Assignments', Icon: AssignmentIcon, path: '/dashboard/assignments' },
        { name: 'Attendance', Icon: AttendanceIcon, path: '/dashboard/attendance' },
        // { name: 'Grades', Icon: TargetIcon, path: '/dashboard/grades' },
        { name: 'Schedule', Icon: CalendarIcon, path: '/dashboard/schedule' },
        { name: 'My Tests', Icon: CalendarIcon, path: '/dashboard/my-tests' },
        { name: 'Study Materials', Icon: DocumentIcon, path: '/dashboard/study-materials' },
        { name: 'My Parents', Icon: UsersIcon, path: '/dashboard/parent-approvals' },
        { name: 'Videos', Icon: DocumentIcon, path: '/dashboard/videos' },
        { name: 'Brainwave Entertainment', Icon: BrainwaveIcon, path: '/dashboard/brainwave-entertainment' },
        { name: 'Self Study', Icon: SelfStudyIcon, path: '/dashboard/self-study' },
        // { name: 'Viva', Icon: BookIcon, path: '/dashboard/viva' },
      ]
    },
    parent: {
      title: 'Parent',
      Icon: UsersIcon,
      gradient: 'from-pink-500 to-rose-500',
      menuItems: [
        { name: 'Dashboard', Icon: ChartIcon, path: '/dashboard' },
        { name: 'Manage Children', Icon: UsersIcon, path: '/dashboard/children' },
        { name: 'Student Activity', Icon: ChartIcon, path: '/dashboard/activity' },
        // { name: 'Child Progress', Icon: TargetIcon, path: '/dashboard/progress' },
        // { name: 'Attendance', Icon: AttendanceIcon, path: '/dashboard/attendance' },
        // { name: 'Grades', Icon: BookIcon, path: '/dashboard/grades' },
        // { name: 'Activities', Icon: CalendarIcon, path: '/dashboard/activities' },
      ]
    }
  };

  const config = roleConfig[userRole as keyof typeof roleConfig] || roleConfig.student;

  useGlobalTimeTracking(userRole, true);

  return (
    <OnlineUsersProvider currentUserId={currentUserId || undefined}>
      <div className="min-h-screen bg-theme-primary text-theme-primary overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {userRole === 'parent' ? (
          <>
            <div className={`absolute top-20 left-10 w-96 h-96 ${isDarkMode ? 'bg-pink-600/10' : 'bg-pink-600/5'} rounded-full blur-3xl animate-pulse`}></div>
            <div className={`absolute top-40 right-10 w-96 h-96 ${isDarkMode ? 'bg-rose-600/10' : 'bg-rose-600/5'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
            <div className={`absolute bottom-20 left-1/2 w-96 h-96 ${isDarkMode ? 'bg-purple-600/10' : 'bg-purple-600/5'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '2s' }}></div>
          </>
        ) : (
          <>
            <div className={`absolute top-20 left-10 w-96 h-96 ${isDarkMode ? 'bg-purple-600/10' : 'bg-purple-600/5'} rounded-full blur-3xl animate-pulse`}></div>
            <div className={`absolute top-40 right-10 w-96 h-96 ${isDarkMode ? 'bg-cyan-600/10' : 'bg-cyan-600/5'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
            <div className={`absolute bottom-20 left-1/2 w-96 h-96 ${isDarkMode ? 'bg-blue-600/10' : 'bg-blue-600/5'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '2s' }}></div>
          </>
        )}
      </div>

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 h-full glass-effect-theme border-r border-theme-primary transition-all duration-500 z-50 ${isSidebarOpen ? 'w-64' : 'w-20'} animate-slide-up-fade`}>
        {/* Logo */}
        <div className="p-6 border-b border-theme-primary">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <div className="relative rounded-xl shadow-lg overflow-hidden w-12 h-12 flex items-center justify-center bg-gradient-to-br from-white/10 to-white/5 flex-shrink-0 group cursor-pointer"
                onClick={() => {
                  if (['university_admin', 'college_admin'].includes(userRole)) {
                    setShowLogoUploadModal(true);
                  }
                }}
              >
                <img 
                  src={
                    logoUrl.startsWith('http') 
                      ? logoUrl 
                      : `${import.meta.env.VITE_API_URL}/${logoUrl}`
                  }
                  alt="Organization Logo" 
                  className="w-full h-full object-contain p-1"
                  style={{ maxWidth: '100%', maxHeight: '100%' }}
                  onError={(e) => {
                    const img = e.target as HTMLImageElement;
                    const fullUrl = logoUrl.startsWith('http') 
                      ? logoUrl 
                      : `${import.meta.env.VITE_API_URL}/${logoUrl}`;
                    console.error('Failed to load logo from URL:', fullUrl);
                    console.error('Logo URL from DB:', logoUrl);
                    console.error('API URL:', import.meta.env.VITE_API_URL);
                    // Show fallback icon
                    img.style.display = 'none';
                    const parent = img.parentElement;
                    if (parent) {
                      parent.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-gradient-to-r ${config.gradient}"><svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg></div>`;
                    }
                  }}
                  onLoad={() => {
                    const fullUrl = logoUrl.startsWith('http') 
                      ? logoUrl 
                      : `${import.meta.env.VITE_API_URL}/${logoUrl}`;
                    console.log('Logo loaded successfully from:', fullUrl);
                  }}
                />
                {['university_admin', 'college_admin'].includes(userRole) && (
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                )}
              </div>
            ) : (
              <div className={`relative bg-gradient-to-r ${config.gradient} p-3 rounded-xl shadow-lg animate-scale-pulse flex-shrink-0 group cursor-pointer`}
                onClick={() => {
                  if (['university_admin', 'college_admin'].includes(userRole)) {
                    setShowLogoUploadModal(true);
                  }
                }}
              >
                <config.Icon className="w-6 h-6 text-white" />
                {['university_admin', 'college_admin'].includes(userRole) && (
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100 rounded-xl">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                )}
              </div>
            )}
            {isSidebarOpen && (
              <div className="flex-1 animate-fadeIn min-w-0">
                <h1 className="text-lg font-bold gradient-text truncate">
                  EduLab
                </h1>
                <p className="text-xs text-theme-secondary truncate">{config.title}</p>
              </div>
            )}
          </div>
        </div>

        {/* Menu Items */}
        <nav className="p-4 space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          {config.menuItems.map((item, index) => {
            const isActive = location.pathname === item.path;
            return (
            <Link
              key={item.name}
              to={item.path}
              className={`group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 animate-slide-up-fade hover:scale-105 hover:shadow-lg ${
                isActive
                  ? userRole === 'parent'
                    ? 'bg-gradient-to-r from-pink-600/30 to-rose-600/30 border border-pink-500/50 shadow-lg shadow-pink-500/20'
                    : 'bg-gradient-to-r from-purple-600/30 to-cyan-600/30 border border-purple-500/50 shadow-lg shadow-purple-500/20'
                  : `hover:bg-gradient-to-r ${
                      userRole === 'parent' 
                        ? 'hover:from-pink-600/20 hover:to-rose-600/20' 
                        : 'hover:from-purple-600/20 hover:to-cyan-600/20'
                    }`
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-300 group-hover:rotate-12 ${
                isActive
                  ? userRole === 'parent'
                    ? 'bg-pink-500/30'
                    : 'bg-purple-500/30'
                  : isDarkMode ? 'bg-white/5 group-hover:bg-white/10' : 'bg-black/5 group-hover:bg-black/10'
              }`}>
                <item.Icon className={`w-5 h-5 transition-colors ${
                  isActive
                    ? userRole === 'parent'
                      ? 'text-pink-400'
                      : 'text-purple-400'
                    : `text-theme-secondary ${
                        userRole === 'parent' 
                          ? 'group-hover:text-pink-400' 
                          : 'group-hover:text-purple-400'
                      }`
                }`} />
              </div>
              {isSidebarOpen && (
                <span className={`text-sm font-medium transition-colors ${
                  isActive
                    ? userRole === 'parent'
                      ? 'text-pink-400 font-semibold'
                      : 'text-purple-400 font-semibold'
                    : `text-theme-secondary group-hover:text-theme-primary`
                }`}>
                  {item.name}
                </span>
              )}
            </Link>
            );
          })}
        </nav>

        {/* Toggle Button */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className={`absolute -right-3 top-20 w-8 h-8 bg-gradient-to-r ${
            userRole === 'parent' 
              ? 'from-pink-600 to-rose-600' 
              : 'from-purple-600 to-cyan-600'
          } rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-all duration-300 animate-pulse-glow`}
        >
          <svg className={`w-4 h-4 text-white transition-transform duration-300 ${isSidebarOpen ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </aside>

      {/* Main Content */}
      <div className={`transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
        {/* Top Bar */}
        <header className="fixed top-0 right-0 z-40 glass-effect-theme backdrop-blur-xl border-b border-theme-primary" style={{ left: isSidebarOpen ? '256px' : '80px', transition: 'left 0.3s ease' }}>
          <div className="flex items-center justify-between px-8 py-4">
          <div className="flex flex-col">
  {/* Organization Name - Bigger */}
  <h2 className="text-2xl font-bold text-theme-primary">
    {organizationName}
    {departmentName && ` • ${departmentName}`}
  </h2>

  {/* Welcome Text - Smaller */}
  <p className="text-sm text-theme-secondary mt-1">
    Welcome back, {userName}!
  </p>
</div>



            <div className="flex items-center gap-4">
              {/* Theme Toggle */}
              <ThemeToggle />
              
              {/* Student-specific icons */}
              {userRole === 'student' && (
                <div className="flex items-center gap-3">
                  {/* Activity/Notifications Heart Icon */}
                  <button 
                    onClick={() => {
                      setShowActivityModal(true);
                      // Refresh notification count when opened
                      setTimeout(() => refreshNotificationCount(), 1000);
                    }}
                    className={`w-10 h-10 ${isDarkMode ? 'bg-white/10 hover:bg-white/20' : 'bg-black/10 hover:bg-black/20'} rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 group relative`}
                    title={`Activity${unreadNotificationCount > 0 ? ` (${unreadNotificationCount} new)` : ''}`}
                  >
                    <svg className="w-5 h-5 text-theme-secondary group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    {/* Unread notification count badge */}
                    {unreadNotificationCount > 0 && (
                      <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center text-xs text-white font-bold shadow-lg animate-pulse">
                        {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                      </div>
                    )}
                  </button>
                  
                  {/* Messages Icon */}
                  <button 
                    onClick={() => {
                      navigate('/dashboard/messages');
                      // Refresh unread count when user opens messages
                      setTimeout(() => refreshUnreadCount(), 1000);
                    }}
                    className={`w-10 h-10 ${isDarkMode ? 'bg-white/10 hover:bg-white/20' : 'bg-black/10 hover:bg-black/20'} rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 group relative`}
                    title={`Messages${unreadMessageCount > 0 ? ` (${unreadMessageCount} unread)` : ''}`}
                  >
                    <svg className="w-5 h-5 text-theme-secondary group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    {/* Unread message count badge */}
                    {unreadMessageCount > 0 && (
                      <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center text-xs text-white font-bold shadow-lg animate-pulse">
                        {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                      </div>
                    )}
                  </button>

                  {/* Search Icon */}
                  <button 
                    onClick={() => navigate('/dashboard/browse-profiles')}
                    className={`w-10 h-10 ${isDarkMode ? 'bg-white/10 hover:bg-white/20' : 'bg-black/10 hover:bg-black/20'} rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 group`}
                    title="Browse Profiles"
                  >
                    <svg className="w-5 h-5 text-theme-secondary group-hover:text-purple-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
  </button>
                </div>
              )}

              {/* Profile Menu */}
              <div className="relative">
                <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className={`flex items-center gap-3 px-4 py-2 rounded-xl glass-effect-theme ${isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/10'} transition-all duration-300 hover:scale-105 group`}
              >
                <div className={`w-10 h-10 bg-gradient-to-r ${config.gradient} rounded-full flex items-center justify-center font-bold shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-scale-pulse`}>
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold group-hover:gradient-text transition-all text-theme-primary">{userName}</p>
                  <p className="text-xs text-theme-secondary">{config.title}</p>
                </div>
                <svg className={`w-4 h-4 transition-transform duration-300 ${showProfileMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-theme-secondary border border-theme-primary rounded-xl shadow-2xl overflow-hidden animate-bounce-in z-50">
                  <Link to="/dashboard/profile" className={`block px-4 py-3 hover:bg-gradient-to-r ${
                    userRole === 'parent' 
                      ? 'hover:from-pink-600/20 hover:to-rose-600/20' 
                      : 'hover:from-purple-600/20 hover:to-cyan-600/20'
                  } transition-all duration-300 group`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 ${isDarkMode ? 'bg-white/5 group-hover:bg-white/10' : 'bg-black/5 group-hover:bg-black/10'} rounded-lg flex items-center justify-center transition-all`}>
                        <UserIcon className={`w-5 h-5 text-theme-secondary ${
                          userRole === 'parent' 
                            ? 'group-hover:text-pink-400' 
                            : 'group-hover:text-purple-400'
                        } transition-colors`} />
                      </div>
                      <span className="text-sm group-hover:text-theme-primary transition-colors text-theme-secondary">My Profile</span>
                    </div>
                  </Link>

                  <Link to="/dashboard/settings" className={`block px-4 py-3 hover:bg-gradient-to-r ${
                    userRole === 'parent' 
                      ? 'hover:from-pink-600/20 hover:to-rose-600/20' 
                      : 'hover:from-purple-600/20 hover:to-cyan-600/20'
                  } transition-all duration-300 group`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 ${isDarkMode ? 'bg-white/5 group-hover:bg-white/10' : 'bg-black/5 group-hover:bg-black/10'} rounded-lg flex items-center justify-center transition-all`}>
                        <SettingsIcon className={`w-5 h-5 text-theme-secondary ${
                          userRole === 'parent' 
                            ? 'group-hover:text-pink-400' 
                            : 'group-hover:text-purple-400'
                        } transition-colors`} />
                      </div>
                      <span className="text-sm group-hover:text-theme-primary transition-colors text-theme-secondary">Settings</span>
                    </div>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-3 hover:bg-red-500/20 transition-all duration-300 border-t border-theme-primary group"
                  >
                    <div className="flex items-center gap-3 text-red-400">
                      <div className="w-8 h-8 bg-red-500/10 rounded-lg flex items-center justify-center group-hover:bg-red-500/20 transition-all">
                        <LogoutIcon className="w-5 h-5" />
                      </div>
                      <span className="text-sm group-hover:text-red-300 transition-colors">Logout</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-8 relative" style={{ paddingTop: '120px' }}>
          {children}
        </main>
      </div>

      {/* Activity Modal */}
      <ActivityModal 
        isOpen={showActivityModal}
        onClose={() => setShowActivityModal(false)}
        onNotificationUpdate={refreshNotificationCount}
      />

      {/* Logo Upload Modal */}
      {organizationId && (
        <LogoUploadModal
          isOpen={showLogoUploadModal}
          onClose={() => setShowLogoUploadModal(false)}
          organizationId={organizationId}
          organizationType={userRole === 'university_admin' ? 'university' : 'college'}
          organizationName={organizationName}
          currentLogoUrl={logoUrl || undefined}
          onSuccess={(newLogoUrl) => {
            setLogoUrl(newLogoUrl);
          }}
        />
      )}
      </div>
    </OnlineUsersProvider>
  );
};

export default DashboardLayout;
