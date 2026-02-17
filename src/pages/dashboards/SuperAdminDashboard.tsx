import { Routes, Route, Navigate } from 'react-router-dom';
import Overview from './superadmin/Overview';
import Universities from './superadmin/Universities';
import Approvals from './superadmin/Approvals';
import Users from './superadmin/Users';
import Reports from './superadmin/Reports';
import Settings from './superadmin/Settings';
import AudioManagement from './superadmin/AudioManagement';
import TokenAnalytics from './superadmin/TokenAnalytics';
import AchievementManagement from './superadmin/AchievementManagement';

const SuperAdminDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="universities" element={<Universities />} />
      <Route path="approvals" element={<Approvals />} />
      <Route path="users" element={<Users />} />
      <Route path="reports" element={<Reports />} />
      <Route path="settings" element={<Settings />} />
      <Route path="audio-management" element={<AudioManagement />} />
      <Route path="token-analytics" element={<TokenAnalytics />} />
      <Route path="achievement-management" element={<AchievementManagement />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default SuperAdminDashboard;
