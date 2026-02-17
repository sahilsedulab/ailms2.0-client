import { Routes, Route, Navigate } from 'react-router-dom';
import Overview from './university/Overview';
import Colleges from './university/Colleges';
import Programs from './university/Programs';
import Users from './university/Users';
import Approvals from './university/Approvals';
// import Reports from './university/Reports';
import Settings from './university/Settings';

const UniversityDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="colleges" element={<Colleges />} />
      <Route path="programs" element={<Programs />} />
      <Route path="users" element={<Users />} />
      <Route path="approvals" element={<Approvals />} />
      {/* <Route path="reports" element={<Reports />} /> */}
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default UniversityDashboard;
