import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Overview from './student/Overview';
import Courses from './student/Courses';
import Assignments from './student/Assignments';
import Attendance from './student/Attendance';
import Grades from './student/Grades';
import Schedule from './student/Schedule';
import StudyMaterialsStudent from '../../components/StudyMaterialsStudent';
import Videos from './student/Videos';
import AILearningHub from '../../components/ai-learning/AILearningHub';
import ChallengesPage from '../ChallengesPage';
import ChallengeGameScreen from '../ChallengeGameScreen';
import CreateChallengePage from '../CreateChallengePage';
import { StudyPlanPage } from './student/StudyPlanPage';
import OnlineLectureRoom from '../../components/onlinelectureroom';
import EdulabDeepmind from './student/EdulabDeepmind';
import GamesHub from './student/GamesHub';
import { OdysseyPage } from './student/OdysseyPage';
import TournamentPage from '../TournamentPage';

const Profile = lazy(() => import('./student/Profile'));
const BrowseProfiles = lazy(() => import('./student/BrowseProfiles'));
const Posts = lazy(() => import('./student/Posts'));
const Messages = lazy(() => import('../../components/MessagesPage'));
const ChatPage = lazy(() => import('../../components/ChatPage'));
const BrainwaveAudio = lazy(() => import('./student/BrainwaveAudio'));
const SelfStudy = lazy(() => import('./student/SelfStudy'));
//const Setting = lazy(() => import('./student/Settings'));
import ProfileManagement from './student/ProfileManagement';
import ParentApprovals from './student/ParentApprovals';
import StudentViva from './student/viva';
import StudentTestLive from './student/studentTestLive';
import MyTests from './student/MyTests';
import StudentSettings from './student/Settings';

const StudentDashboard = () => {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="ai-learning" element={<AILearningHub />} />
      <Route path="study-plan" element={<StudyPlanPage />} />
      <Route path="edulab-deepmind" element={<EdulabDeepmind />} />
      <Route path="tournament-game" element={<GamesHub />} />
      <Route path="odyssey" element={<OdysseyPage />} />
      <Route path="tournament" element={<TournamentPage />} />
      <Route path="tournament/:tournamentId" element={<TournamentPage />} />
      <Route path="courses" element={<Courses />} />
      <Route path="assignments" element={<Assignments />} />
      <Route path="attendance" element={<Attendance />} />
      <Route path="grades" element={<Grades />} />
      <Route path="schedule" element={<Schedule />} />
      <Route path="study-materials" element={<StudyMaterialsStudent />} />
      <Route path="parent-approvals" element={<ParentApprovals />} />
      <Route path="videos" element={<Videos />} />
      <Route 
        path="brainwave-entertainment" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <BrainwaveAudio />
          </Suspense>
        } 
      />
      <Route 
        path="self-study" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <SelfStudy />
          </Suspense>
        } 
      />
      <Route path="challenges" element={<ChallengesPage />} />
      <Route path="create-challenge" element={<CreateChallengePage />} />
      <Route path="challenge/:challengeId" element={<ChallengeGameScreen />} />
      <Route path="my-tests" element={<MyTests />} />
      <Route path="viva" element={<StudentViva />} />
      <Route path="test/:testname/:testId/:studentId" element={<StudentTestLive />} />
      
      {/* ✅ ONLINE LECTURE — MUST BE ABOVE "*" */}
      <Route path="online-lecture/:lectureId" element={<OnlineLectureRoom />} />
      
      <Route 
        path="profile" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <Profile />
          </Suspense>
        } 
      />
      <Route path="profile-management" element={<ProfileManagement />} />
      <Route 
        path="browse-profiles" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <BrowseProfiles />
          </Suspense>
        } 
      />
      <Route 
        path="browse-profile/:username" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <BrowseProfiles />
          </Suspense>
        } 
      />
      <Route 
        path="posts" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <Posts />
          </Suspense>
        } 
      />
      <Route 
        path="messages" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <Messages />
          </Suspense>
        } 
      />
      <Route 
        path="chat/:userId" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <ChatPage />
          </Suspense>
        } 
      />
      <Route 
        path="settings" 
        element={
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div></div>}>
            <StudentSettings />
          </Suspense>
        } 
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default StudentDashboard;