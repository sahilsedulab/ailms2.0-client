import { Routes, Route, Navigate } from 'react-router-dom';
import Overview from './faculty/Overview';
import Courses from './faculty/Courses';
import Students from './faculty/Students';
import Schedule from './faculty/Schedule';
import Grading from './faculty/Grading';
import Attendance from './faculty/Attendance';
import SubjectRequests from './faculty/SubjectRequests';
import StudyMaterials from '../../components/StudyMaterials';
 import VideoManagement from './faculty/VideoManagement';
import AssignmentSubmissions from './faculty/AssignmentSubmissions';
import Viva from './faculty/Viva';
import TestManagement from './faculty/TestManagement';
import AddQuestions from '../../components/AddQuestions';
import LiveTest from './faculty/LiveTest';
import CheckTest from './faculty/CheckTest';
import TestResult from './faculty/TestResult';
import OnlineLectureRoom from '../../components/onlinelectureroom';


const FacultyDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="subjects" element={<Courses />} />
      <Route path="students" element={<Students />} />
      <Route path="schedule" element={<Schedule />} />
      <Route path="grading" element={<Grading />} />
      <Route path="subject-requests" element={<SubjectRequests />} />
      <Route path="attendance" element={<Attendance />} />
      <Route path="attendance/:lectureId" element={<Attendance />} />
      <Route path="study-materials" element={<StudyMaterials />} />
      <Route path="video-management" element={<VideoManagement />} />
      <Route path="test-management" element={<TestManagement />} />
      <Route path="tests/live/:testId" element={<LiveTest />} />
      <Route path="tests/questions/:testname/:testId" element={<AddQuestions />} />
      <Route path="tests/result/:testId/:testname" element={<CheckTest />} />
      <Route path="tests/test-result/:testname/:studentname/:testId/:studentId" element={<TestResult />} />
      <Route path="assignment-submissions" element={<AssignmentSubmissions />} />
      <Route path="viva" element={<Viva />} />

      {/* ✅ ONLINE LECTURE — MUST BE ABOVE "*" */}
     <Route
  path="online-lecture/:lectureId"
  element={<OnlineLectureRoom />}
/>


      {/* ❗ KEEP "*" ALWAYS LAST */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};


export default FacultyDashboard;
