import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookIcon, AssignmentIcon, AttendanceIcon, TargetIcon, ChartIcon, CalendarIcon, TrendingUpIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { getApprovedChildren, getMyChildren } from '../../../api/parentApi';
import type { ApprovedChild } from '../../../api/parentApi';

// Static data for demonstration (will be replaced with real data)
const stats = {
  overallGrade: 'A',
  averagePercentage: 92.2,
  attendance: 91.4,
  totalSubjects: 5,
  upcomingEvents: 3
};

const recentActivities = [
  { 
    id: '1',
    type: 'quiz',
    title: 'Math Quiz Completed', 
    description: 'Score: 18/20 - Excellent performance',
    time: '2 hours ago'
  },
  { 
    id: '2',
    type: 'assignment',
    title: 'Science Project Submitted', 
    description: 'Awaiting teacher review',
    time: '5 hours ago'
  },
  { 
    id: '3',
    type: 'grade',
    title: 'English Essay Graded', 
    description: 'Score: 42/50 - Good work',
    time: '1 day ago'
  },
];

const upcomingEvents = [
  { date: '2024-12-10', event: 'Parent-Teacher Meeting', time: '10:00 AM', room: 'Main Hall' },
  { date: '2024-12-15', event: 'Science Fair', time: '2:00 PM', room: 'Auditorium' },
  { date: '2024-12-20', event: 'Winter Break Begins', time: 'All Day', room: '-' }
];

const subjects = [
  { name: 'Mathematics', teacher: 'Mr. Robert Smith', grade: 'A', marks: 92 },
  { name: 'Science', teacher: 'Ms. Emily Davis', grade: 'A+', marks: 96 },
  { name: 'English', teacher: 'Mrs. Jennifer Wilson', grade: 'B+', marks: 85 },
  { name: 'History', teacher: 'Mr. Michael Brown', grade: 'A', marks: 90 },
  { name: 'Computer Science', teacher: 'Dr. David Lee', grade: 'A+', marks: 98 }
];

const Overview = () => {
  const [approvedChildren, setApprovedChildren] = useState<ApprovedChild[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    try {
      setIsLoading(true);
      const [approvedResponse, pendingResponse] = await Promise.all([
        getApprovedChildren(),
        getMyChildren()
      ]);
      
      setApprovedChildren(approvedResponse.children || []);
      const pending = pendingResponse.children?.filter((c: any) => c.status !== 'fully_approved') || [];
      setPendingCount(pending.length);
    } catch (error: any) {
      console.error('Error fetching children:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'assignment': return AssignmentIcon;
      case 'grade': return TargetIcon;
      case 'quiz': return BookIcon;
      default: return ChartIcon;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'assignment': return 'from-orange-500 to-red-500';
      case 'grade': return 'from-green-500 to-emerald-500';
      case 'quiz': return 'from-blue-500 to-cyan-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Children Info Banner */}
      {isLoading ? (
        <div className="relative z-10 glass-effect rounded-2xl p-12 border border-white/10 text-center">
          <svg className="animate-spin h-12 w-12 text-pink-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-400">Loading children...</p>
        </div>
      ) : approvedChildren.length === 0 ? (
        <div className="relative z-10 glass-effect rounded-2xl p-8 border border-white/10 animate-bounce-in">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">No Children Added Yet</h2>
            <p className="text-gray-400 mb-6">
              {pendingCount > 0 
                ? `You have ${pendingCount} pending approval${pendingCount > 1 ? 's' : ''}. Once approved, you'll see your children here.`
                : 'Add your child to start tracking their progress'}
            </p>
            <Link
              to="/dashboard/children"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold rounded-xl hover:from-pink-700 hover:to-rose-700 transition-all shadow-lg hover:shadow-pink-500/50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Child
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-bounce-in">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Your Children ({approvedChildren.length})</h2>
            <Link
              to="/dashboard/children"
              className="text-sm text-pink-400 hover:text-pink-300 transition-colors flex items-center gap-1"
            >
              Manage Children
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {approvedChildren.map((child) => (
              <div
                key={child.id}
                className="group p-4 glass-effect rounded-xl border border-white/10 hover:border-pink-500/50 transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {child.fullname.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold group-hover:gradient-text transition-all">
                      {child.fullname}
                    </h3>
                    <p className="text-xs text-gray-400">Year {child.year}</p>
                  </div>
                </div>
                <p className="text-xs text-gray-500">{child.email}</p>
              </div>
            ))}
          </div>
          {pendingCount > 0 && (
            <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <p className="text-sm text-yellow-400">
                {pendingCount} child{pendingCount > 1 ? 'ren' : ''} pending approval
              </p>
            </div>
          )}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        {[
          { title: 'Overall Grade', value: stats.overallGrade, Icon: TargetIcon, gradient: 'from-green-500 to-emerald-500', change: `${stats.averagePercentage}% Average`, link: '/dashboard/grades' },
          { title: 'Attendance', value: `${stats.attendance}%`, Icon: AttendanceIcon, gradient: 'from-blue-500 to-cyan-500', change: 'Overall', link: '/dashboard/attendance' },
          { title: 'Total Subjects', value: stats.totalSubjects, Icon: BookIcon, gradient: 'from-purple-500 to-pink-500', change: 'All Active', link: '/dashboard' },
          { title: 'Upcoming Events', value: stats.upcomingEvents, Icon: CalendarIcon, gradient: 'from-orange-500 to-yellow-500', change: 'This Month', link: '/dashboard/activities' },
        ].map((stat, index) => (
          <Link
            key={stat.title}
            to={stat.link}
            className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-pink-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in cursor-pointer"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-pink-600/0 to-rose-600/0 group-hover:from-pink-600/10 group-hover:to-rose-600/10 rounded-2xl transition-all duration-500 animate-shimmer"></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                  <stat.Icon className="w-7 h-7 text-white" />
                </div>
                <TrendingUpIcon className="w-6 h-6 text-gray-600 group-hover:text-pink-400 transition-colors duration-300" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
                {stat.value}
              </p>
              <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">{stat.change}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
        {/* Upcoming Events */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <CalendarIcon className="w-6 h-6 text-pink-400" />
              Upcoming Events
            </h2>
            <Link to="/dashboard/activities" className="text-sm text-pink-400 hover:text-pink-300 transition-colors">
              View All →
            </Link>
          </div>
          
          <div className="space-y-3">
            {upcomingEvents.map((event, idx) => (
              <div
                key={idx}
                className="group p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-pink-500/50 transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-rose-500 rounded-lg flex items-center justify-center">
                      <CalendarIcon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold group-hover:gradient-text transition-all">
                        {event.event}
                      </h3>
                      <p className="text-xs text-gray-400">{event.room}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-pink-400">{event.time}</p>
                    <p className="text-xs text-gray-500">{event.date}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <ChartIcon className="w-6 h-6 text-pink-400" />
              Recent Activity
            </h2>
          </div>
          
          <div className="space-y-3">
            {recentActivities.map((activity) => {
              const ActivityIcon = getActivityIcon(activity.type);
              return (
                <div
                  key={activity.id}
                  className="group p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-pink-500/50 transition-all duration-300 cursor-pointer"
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

      {/* Subject Performance */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.6s' }}>
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <BookIcon className="w-6 h-6 text-pink-400" />
          Subject Performance
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subject, idx) => (
            <div
              key={idx}
              className="group p-5 glass-effect rounded-xl border border-white/10 hover:border-pink-500/50 transition-all duration-300 hover:scale-105 cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-white font-semibold mb-1 group-hover:gradient-text transition-all">
                    {subject.name}
                  </h3>
                  <p className="text-xs text-gray-400">{subject.teacher}</p>
                </div>
                <span className={`px-3 py-1 rounded-lg text-sm font-bold ${
                  subject.grade.startsWith('A') ? 'bg-green-500/20 text-green-400' :
                  subject.grade.startsWith('B') ? 'bg-blue-500/20 text-blue-400' :
                  'bg-yellow-500/20 text-yellow-400'
                }`}>
                  {subject.grade}
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Score</span>
                  <span className="text-white font-semibold">{subject.marks}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${
                      subject.marks >= 90 ? 'bg-gradient-to-r from-green-500 to-emerald-500' :
                      subject.marks >= 80 ? 'bg-gradient-to-r from-blue-500 to-cyan-500' :
                      'bg-gradient-to-r from-yellow-500 to-orange-500'
                    }`}
                    style={{ width: `${subject.marks}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.7s' }}>
        <h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { title: 'View Progress', Icon: ChartIcon, gradient: 'from-pink-500 to-rose-500', link: '/dashboard/progress' },
            { title: 'Check Attendance', Icon: AttendanceIcon, gradient: 'from-blue-500 to-cyan-500', link: '/dashboard/attendance' },
            { title: 'View Grades', Icon: TargetIcon, gradient: 'from-green-500 to-emerald-500', link: '/dashboard/grades' },
            { title: 'All Activities', Icon: CalendarIcon, gradient: 'from-orange-500 to-yellow-500', link: '/dashboard/activities' },
          ].map((action) => (
            <Link
              key={action.title}
              to={action.link}
              className="group p-6 glass-effect rounded-xl border border-white/10 hover:border-pink-500/50 transition-all duration-300 hover:scale-105 cursor-pointer text-center"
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

export default Overview;
