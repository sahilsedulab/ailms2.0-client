import { Routes, Route, Navigate } from 'react-router-dom';
import Overview from './college/Overview';
import Departments from './college/Departments';
import Users from './college/Users';
import Students from './college/Students';
import Faculty from './college/Faculty';
import Approvals from './college/Approvals';
import Reports from './college/Reports';
import Settings from './college/Settings';

const CollegeDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="departments" element={<Departments />} />
      <Route path="users" element={<Users />} />
      <Route path="students" element={<Students />} />
      <Route path="faculty" element={<Faculty />} />
      <Route path="approvals" element={<Approvals />} />
      <Route path="reports" element={<Reports />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default CollegeDashboard;
