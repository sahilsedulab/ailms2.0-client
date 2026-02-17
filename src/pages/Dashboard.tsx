import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAuthenticated, logout } from '../api/authApi';
import { getMyProfile } from '../api/userApi';
import DashboardLayout from '../components/DashboardLayout';
import SuperAdminDashboard from './dashboards/SuperAdminDashboard.tsx';
import UniversityDashboard from './dashboards/UniversityDashboard.tsx';
import CollegeDashboard from './dashboards/CollegeDashboard.tsx';
import HODDashboard from './dashboards/HODDashboard.tsx';
import FacultyDashboard from './dashboards/FacultyDashboard.tsx';
import StudentDashboard from './dashboards/StudentDashboard.tsx';
import ParentDashboard from './dashboards/ParentDashboard.tsx';
import { setupSessionTimeout, setupTokenExpirationMonitor } from '../utils/sessionManager';

const Dashboard = () => {
  const navigate = useNavigate();
  const [userRole, setUserRole] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initDashboard = async () => {
      // Check authentication
      if (!isAuthenticated()) {
        navigate('/login');
        return;
      }

      // Fetch user profile to get latest data including universityId
      const profileResult = await getMyProfile();
      
      // If profile fetch fails with 401, session expired
      if (!profileResult.success && profileResult.error?.includes('authenticated')) {
        localStorage.clear();
        navigate('/login');
        return;
      }
      
      if (profileResult.success && profileResult.data) {
        const user = profileResult.data;
        
        // Update localStorage with latest user data
        if (user.universityId) {
          localStorage.setItem('university_id', user.universityId);
        }
        if (user.collegeId) {
          localStorage.setItem('college_id', user.collegeId);
        }
        if (user.departmentId) {
          localStorage.setItem('department_id', user.departmentId);
        }
        // Store student-specific data
        if (user.year) {
          localStorage.setItem('user_year', user.year.toString());
        }
        if (user.semester) {
          localStorage.setItem('user_semester', user.semester);
        }
        if (user.division) {
          localStorage.setItem('user_division', user.division);
        }
        
        setUserRole(user.role);
        setUserName(user.fullname || user.email.split('@')[0]);
      } else {
        // Fallback to localStorage if API fails
        const role = localStorage.getItem('user_role') || '';
        const email = localStorage.getItem('user_email') || '';
        const name = email.split('@')[0];
        
        setUserRole(role);
        setUserName(name);
      }
      
      setLoading(false);
    };

    initDashboard();

    // Set up inactivity timeout (1 hour of inactivity)
    const cleanupSessionTimeout = setupSessionTimeout(() => {
      logout();
      navigate('/login');
    });

    // Set up automatic token expiration monitoring
    const cleanupTokenMonitor = setupTokenExpirationMonitor(() => {
      logout();
      navigate('/login');
    });

    return () => {
      cleanupSessionTimeout();
      cleanupTokenMonitor();
    };
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const renderDashboard = () => {
    switch (userRole) {
      case 'super_admin':
        return <SuperAdminDashboard />;
      case 'university_admin':
        return <UniversityDashboard />;
      case 'college_admin':
        return <CollegeDashboard />;
      case 'hod':
        return <HODDashboard />;
      case 'faculty':
        return <FacultyDashboard />;
      case 'student':
        return <StudentDashboard />;
      case 'parent':
        return <ParentDashboard />;
      default:
        return <StudentDashboard />;
    }
  };

  return (
    <DashboardLayout userRole={userRole} userName={userName}>
      {renderDashboard()}
    </DashboardLayout>
  );
};

export default Dashboard;
