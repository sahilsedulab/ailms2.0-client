import { Routes, Route, Navigate } from 'react-router-dom';
import Overview from './hod/Overview';
import Faculty from './hod/Faculty';
import Students from './hod/Students';
import Courses from './hod/Courses';
import CourseManagement from './hod/CourseManagement';
import MyCourses from './hod/MyCourses';
import SubjectAssignment from './hod/SubjectAssignment';
import SubjectRequests from './hod/SubjectRequests';
import ManageRequests from './hod/ManageRequests';
import Approvals from './hod/Approvals';
import ParentApprovals from './hod/ParentApprovals';
import Reports from './hod/Reports';
import Settings from './hod/Settings';
import Schedule from './hod/Schedule';
import Teaching from './hod/Teaching';
import StudyMaterials from '../../components/StudyMaterials';
import VideoManagement from './hod/VideoManagement';
import AssignmentSubmissions from './hod/AssignmentSubmissions';
import AttendanceOverview from './hod/AttendanceOverview';
import Notices from './hod/Notices';
import Schedules from '../dashboards/faculty/Schedule';


const HODDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="faculty" element={<Faculty />} />
      <Route path="students" element={<Students />} />
      <Route path="courses" element={<Courses />} />
      <Route path="course-management" element={<CourseManagement />} />
      <Route path="my-courses" element={<MyCourses />} />
      <Route path="teaching" element={<Teaching />} />
      <Route path="subject-assignment" element={<SubjectAssignment />} />
      <Route path="subject-requests" element={<SubjectRequests />} />
      <Route path="manage-requests" element={<ManageRequests />} />
      <Route path="approvals" element={<Approvals />} />
      <Route path="parent-approvals" element={<ParentApprovals />} />
      <Route path="schedule" element={<Schedule />} />
      <Route path="study-materials" element={<StudyMaterials />} />
      <Route path="video-management" element={<VideoManagement />} />
      <Route path="assignment-submissions" element={<AssignmentSubmissions />} />
      <Route path="attendance-overview" element={<AttendanceOverview />} />
      <Route path="notices" element={<Notices />} />
      <Route path="reports" element={<Reports />} />
      <Route path="settings" element={<Settings />} />
      <Route path="schedules" element={<Schedules />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default HODDashboard;
