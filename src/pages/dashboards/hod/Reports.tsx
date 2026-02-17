import { useState, useEffect } from 'react';
import { getUsersByRole } from '../../../api/userApi';
import { getSubjectsByDepartment } from '../../../api/organizationApi';
import { BarChartIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';

const HODReports = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    faculty: 0,
    students: 0,
    subjects: 0,
    activeSubjects: 0
  });
  const [selectedReport, setSelectedReport] = useState<'overview' | 'faculty' | 'students' | 'subjects'>('overview');
  const departmentId = localStorage.getItem('department_id') || '';

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [facultyRes, studentsRes, subjectsRes] = await Promise.all([
        getUsersByRole('faculty'),
        getUsersByRole('student'),
        getSubjectsByDepartment(departmentId),
      ]);

      const deptFaculty = facultyRes.data?.filter(f => f.departmentId === departmentId) || [];
      const deptStudents = studentsRes.data?.filter(s => s.departmentId === departmentId) || [];

      setStats({
        faculty: deptFaculty.length,
        students: deptStudents.length,
        subjects: subjectsRes.subjects.length,
        activeSubjects: subjectsRes.subjects.filter((s: any) => s.isActive).length
      });
    } catch (error) {
      console.error('Error fetching report data:', error);
    }
    setLoading(false);
  };

  const reportTypes = [
    { id: 'overview', name: 'Overview', icon: '📊', color: 'from-blue-500 to-cyan-500' },
    { id: 'faculty', name: 'Faculty Report', icon: '👨‍🏫', color: 'from-purple-500 to-pink-500' },
    { id: 'students', name: 'Student Report', icon: '👨‍🎓', color: 'from-green-500 to-emerald-500' },
    { id: 'subjects', name: 'Subject Report', icon: '📚', color: 'from-orange-500 to-red-500' },
  ];

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div className="animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">Department Reports</h2>
          <p className="text-gray-400">View and analyze department performance</p>
        </div>
        <button
          onClick={fetchReportData}
          className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Report Type Selector */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative z-10">
        {reportTypes.map((report, i) => (
          <button
            key={report.id}
            onClick={() => setSelectedReport(report.id as any)}
            className={`glass-effect rounded-2xl p-6 border transition-all duration-500 hover:scale-105 animate-bounce-in ${
              selectedReport === report.id
                ? 'border-purple-500/50 bg-white/10'
                : 'border-white/10 hover:border-white/20'
            }`}
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            <div className={`w-12 h-12 bg-gradient-to-r ${report.color} rounded-xl flex items-center justify-center text-2xl mb-3 mx-auto`}>
              {report.icon}
            </div>
            <h3 className="text-white font-semibold text-center">{report.name}</h3>
          </button>
        ))}
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Faculty</h3>
              <p className="text-3xl font-bold text-white">{loading ? '...' : stats.faculty}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Students</h3>
              <p className="text-3xl font-bold text-white">{loading ? '...' : stats.students}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.6s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Total Subjects</h3>
              <p className="text-3xl font-bold text-white">{loading ? '...' : stats.subjects}</p>
            </div>
          </div>
        </div>
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.7s' }}>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-gray-400 text-sm font-medium">Active Subjects</h3>
              <p className="text-3xl font-bold text-white">{loading ? '...' : stats.activeSubjects}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="glass-effect rounded-2xl p-8 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.8s' }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
            <BarChartIcon className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-white gradient-text">
            {reportTypes.find(r => r.id === selectedReport)?.name}
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading report data...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Performance Chart */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h4 className="text-white font-semibold mb-4">Department Performance</h4>
              <div className="h-64 flex items-end justify-between gap-4">
                {[
                  { label: 'Faculty', value: stats.faculty, max: 50, color: 'from-blue-600 to-cyan-600' },
                  { label: 'Students', value: stats.students, max: 500, color: 'from-purple-600 to-pink-600' },
                  { label: 'Subjects', value: stats.subjects, max: 30, color: 'from-orange-600 to-red-600' },
                  { label: 'Active', value: stats.activeSubjects, max: 30, color: 'from-green-600 to-emerald-600' },
                ].map((item, i) => {
                  const percentage = (item.value / item.max) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2">
                      <div className="text-sm font-semibold text-white">{item.value}</div>
                      <div 
                        className={`w-full bg-gradient-to-t ${item.color} rounded-t-lg animate-growUp`}
                        style={{ height: `${Math.min(percentage, 100)}%`, animationDelay: `${i * 0.1}s` }}
                      ></div>
                      <span className="text-xs text-gray-400">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  Faculty-Student Ratio
                </h4>
                <p className="text-3xl font-bold text-white">
                  1:{stats.faculty > 0 ? Math.round(stats.students / stats.faculty) : 0}
                </p>
                <p className="text-sm text-gray-400 mt-2">Average students per faculty member</p>
              </div>

              <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  Subject Utilization
                </h4>
                <p className="text-3xl font-bold text-white">
                  {stats.subjects > 0 ? Math.round((stats.activeSubjects / stats.subjects) * 100) : 0}%
                </p>
                <p className="text-sm text-gray-400 mt-2">Active subjects out of total</p>
              </div>
            </div>

            {/* Export Options */}
            <div className="flex gap-3 pt-4">
              <button className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export as PDF
              </button>
              <button className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export as Excel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HODReports;
