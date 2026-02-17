import { Routes, Route, Navigate } from 'react-router-dom';
import Overview from './parent/Overview';
import ManageChildren from './parent/ManageChildren';
import Activity from './parent/Activity';

const ParentDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="children" element={<ManageChildren />} />
      <Route path="activity" element={<Activity />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default ParentDashboard;
