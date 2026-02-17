import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { 
  ChartIcon,
  BookIcon,
  UserIcon,
  AttendanceIcon 
} from '../../../components/icons/DashboardIcons';
import { getHODAttendanceSummary } from '../../../api/attendanceApi';
import Notification from '../../../components/Notification';

interface HODAttendanceSummary {
  summary: {
    studentStats: {
      total: number;
      present: number;
      late: number;
      absent: number;
      percentage: number;
    };
    facultyStats: {
      total: number;
      present: number;
      late: number;
      absent: number;
      percentage: number;
    };
    uniqueStudents: number;
    uniqueFaculty: number;
  };
  subjectWiseStats: Array<{
    subjectId: string;
    subjectName: string;
    studentAttendance: { total: number; present: number; late: number; absent: number };
    facultyAttendance: { total: number; present: number; late: number; absent: number };
    studentPercentage: number;
    facultyPercentage: number;
  }>;
}

const HODAttendanceOverview: React.FC = () => {
  const [stats, setStats] = useState<HODAttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
    isVisible: boolean;
  }>({
    type: 'info',
    message: '',
    isVisible: false,
  });

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({
      type,
      message,
      isVisible: true,
    });
  };

  const hideNotification = () => {
    setNotification(prev => ({ ...prev, isVisible: false }));
  };

  const getAttendanceStatusColor = (percentage: number) => {
    if (percentage >= 75) return 'text-green-400';
    if (percentage >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getAttendanceStatusBadge = (percentage: number) => {
    if (percentage >= 75) return 'bg-green-500/20 text-green-400 border border-green-500/30';
    if (percentage >= 60) return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
    return 'bg-red-500/20 text-red-400 border border-red-500/30';
  };

  const getAttendanceStatusText = (percentage: number) => {
    if (percentage >= 75) return 'Excellent';
    if (percentage >= 60) return 'Good';
    return 'Needs Attention';
  };

  useEffect(() => {
    fetchHODStats();
  }, []);

  const fetchHODStats = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getHODAttendanceSummary();
      if (response.success && response.data) {
        setStats(response.data);
      } else {
        setError(response.error || 'Failed to fetch HOD statistics');
        showNotification('error', response.error || 'Failed to fetch HOD statistics');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to fetch data');
      showNotification('error', error.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Department Attendance Overview</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Overall attendance statistics for all subjects in your department
          </p>
        </div>
        <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading attendance statistics...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Department Attendance Overview</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Overall attendance statistics for all subjects in your department
          </p>
        </div>
        <div className="glass-effect rounded-2xl p-12 border border-red-500/20 text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-red-400 mb-2">Failed to load attendance statistics</p>
          <p className="text-gray-500 text-sm">{error}</p>
          <button
            onClick={fetchHODStats}
            className="mt-4 px-4 py-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-lg hover:from-purple-600 hover:to-cyan-600 transition-all duration-300"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Department Attendance Overview</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Overall attendance statistics for all subjects in your department
          </p>
        </div>
        <button
          onClick={fetchHODStats}
          className="px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2 bg-gradient-to-r from-purple-500 to-cyan-500 !text-white hover:from-purple-600 hover:to-cyan-600 hover:scale-105 hover:shadow-lg shadow-purple-500/25"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Overall Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        {[
          { 
            title: 'Student Attendance', 
            value: `${stats.summary.studentStats.percentage}%`, 
            Icon: UserIcon, 
            gradient: 'from-blue-500 to-cyan-500',
            subtext: `${stats.summary.studentStats.present + stats.summary.studentStats.late}/${stats.summary.studentStats.total}`
          },
          { 
            title: 'Faculty Attendance', 
            value: `${stats.summary.facultyStats.percentage}%`, 
            Icon: BookIcon, 
            gradient: 'from-green-500 to-emerald-500',
            subtext: `${stats.summary.facultyStats.present + stats.summary.facultyStats.late}/${stats.summary.facultyStats.total}`
          },
          { 
            title: 'Total Students', 
            value: stats.summary.uniqueStudents, 
            Icon: UserIcon, 
            gradient: 'from-orange-500 to-red-500' 
          },
          { 
            title: 'Total Faculty', 
            value: stats.summary.uniqueFaculty, 
            Icon: ChartIcon, 
            gradient: 'from-purple-500 to-pink-500' 
          },
        ].map((stat, index) => (
          <div
            key={stat.title}
            className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
            <div className="relative">
              <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg mb-4 group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                <stat.Icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                {stat.value}
              </p>
              {stat.subtext && <p className="text-xs text-gray-500 mt-1">{stat.subtext}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Statistics */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <AttendanceIcon className="w-7 h-7 text-purple-400" />
          Attendance Breakdown
        </h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Student Attendance */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white mb-4">Student Attendance</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Total Records</h4>
                <p className="text-2xl font-bold text-white">{stats.summary.studentStats.total.toLocaleString()}</p>
              </div>
              <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/30">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Present</h4>
                <p className="text-2xl font-bold text-green-400">{stats.summary.studentStats.present.toLocaleString()}</p>
              </div>
              <div className="bg-yellow-500/10 rounded-xl p-4 border border-yellow-500/30">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Late</h4>
                <p className="text-2xl font-bold text-yellow-400">{stats.summary.studentStats.late.toLocaleString()}</p>
              </div>
              <div className="bg-red-500/10 rounded-xl p-4 border border-red-500/30">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Absent</h4>
                <p className="text-2xl font-bold text-red-400">{stats.summary.studentStats.absent.toLocaleString()}</p>
              </div>
            </div>
            <div className={`rounded-xl p-4 border ${getAttendanceStatusBadge(stats.summary.studentStats.percentage)}`}>
              <h4 className="text-sm font-medium mb-2">Overall Attendance Rate</h4>
              <p className="text-3xl font-bold">{stats.summary.studentStats.percentage}%</p>
              <p className="text-xs mt-2">{getAttendanceStatusText(stats.summary.studentStats.percentage)}</p>
            </div>
          </div>

          {/* Faculty Attendance */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white mb-4">Faculty Attendance</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Total Records</h4>
                <p className="text-2xl font-bold text-white">{stats.summary.facultyStats.total.toLocaleString()}</p>
              </div>
              <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/30">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Present</h4>
                <p className="text-2xl font-bold text-green-400">{stats.summary.facultyStats.present.toLocaleString()}</p>
              </div>
              <div className="bg-yellow-500/10 rounded-xl p-4 border border-yellow-500/30">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Late</h4>
                <p className="text-2xl font-bold text-yellow-400">{stats.summary.facultyStats.late.toLocaleString()}</p>
              </div>
              <div className="bg-red-500/10 rounded-xl p-4 border border-red-500/30">
                <h4 className="text-gray-400 text-sm font-medium mb-2">Absent</h4>
                <p className="text-2xl font-bold text-red-400">{stats.summary.facultyStats.absent.toLocaleString()}</p>
              </div>
            </div>
            <div className={`rounded-xl p-4 border ${getAttendanceStatusBadge(stats.summary.facultyStats.percentage)}`}>
              <h4 className="text-sm font-medium mb-2">Overall Attendance Rate</h4>
              <p className="text-3xl font-bold">{stats.summary.facultyStats.percentage}%</p>
              <p className="text-xs mt-2">{getAttendanceStatusText(stats.summary.facultyStats.percentage)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Subject-wise Statistics */}
      <div className="relative z-10 space-y-4">
        <h2 className="text-2xl font-bold text-white mb-4">Subject-wise Attendance Statistics</h2>
        
        {stats.subjectWiseStats.length === 0 ? (
          <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
            <BookIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">No subject data available</p>
            <p className="text-gray-500 text-sm mt-2">Subject statistics will appear here once attendance is recorded</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {stats.subjectWiseStats.map((subject, index) => (
              <div
                key={subject.subjectId}
                className={`relative group glass-effect rounded-2xl p-6 border transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl animate-fade-in cursor-pointer ${
                  selectedSubject === subject.subjectId 
                    ? 'border-purple-500/50 bg-purple-500/10' 
                    : 'border-white/10 hover:border-purple-500/50'
                }`}
                style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                onClick={() => setSelectedSubject(selectedSubject === subject.subjectId ? null : subject.subjectId)}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shadow-lg">
                      <BookIcon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                        {subject.subjectName}
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Student and Faculty Attendance Side by Side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Student Attendance */}
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <h4 className="text-sm font-semibold text-white mb-3">Student Attendance</h4>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-2xl font-bold ${getAttendanceStatusColor(subject.studentPercentage)}`}>
                        {subject.studentPercentage}%
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getAttendanceStatusBadge(subject.studentPercentage)}`}>
                        {getAttendanceStatusText(subject.studentPercentage)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div className="text-center">
                        <p className="text-gray-400">Total</p>
                        <p className="text-white font-bold">{subject.studentAttendance.total}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-400">Present</p>
                        <p className="text-green-400 font-bold">{subject.studentAttendance.present}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-400">Late</p>
                        <p className="text-yellow-400 font-bold">{subject.studentAttendance.late}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-400">Absent</p>
                        <p className="text-red-400 font-bold">{subject.studentAttendance.absent}</p>
                      </div>
                    </div>
                  </div>

                  {/* Faculty Attendance */}
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <h4 className="text-sm font-semibold text-white mb-3">Faculty Attendance</h4>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-2xl font-bold ${getAttendanceStatusColor(subject.facultyPercentage)}`}>
                        {subject.facultyPercentage}%
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getAttendanceStatusBadge(subject.facultyPercentage)}`}>
                        {getAttendanceStatusText(subject.facultyPercentage)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div className="text-center">
                        <p className="text-gray-400">Total</p>
                        <p className="text-white font-bold">{subject.facultyAttendance.total}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-400">Present</p>
                        <p className="text-green-400 font-bold">{subject.facultyAttendance.present}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-400">Late</p>
                        <p className="text-yellow-400 font-bold">{subject.facultyAttendance.late}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-400">Absent</p>
                        <p className="text-red-400 font-bold">{subject.facultyAttendance.absent}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attendance Guidelines */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.7s' }}>
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
          <AttendanceIcon className="w-6 h-6 text-purple-400" />
          HOD Attendance Management Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-semibold text-green-400">Excellent (75%+)</span>
            </div>
            <p className="text-xs text-gray-400">Department performing well. Continue monitoring and support faculty.</p>
          </div>
          <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-sm font-semibold text-yellow-400">Good (60-74%)</span>
            </div>
            <p className="text-xs text-gray-400">Review subject-specific issues and provide targeted support.</p>
          </div>
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-sm font-semibold text-red-400">Needs Attention (&lt;60%)</span>
            </div>
            <p className="text-xs text-gray-400">Immediate intervention required. Meet with faculty and students.</p>
          </div>
        </div>
      </div>

      {/* Notification */}
      <Notification
        type={notification.type}
        message={notification.message}
        isVisible={notification.isVisible}
        onClose={hideNotification}
      />
    </div>
  );
};

export default HODAttendanceOverview;