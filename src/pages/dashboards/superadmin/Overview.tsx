import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPendingApprovals, approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { tokenAnalyticsApi } from '../../../api/tokenAnalyticsApi';
import { 
  UniversityIcon, CollegeIcon, StudentIcon, FacultyIcon, PendingIcon,
  ChartIcon, TrophyIcon, CheckCircleIcon
} from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { formatNumber } from '@/utils/numberUtils';
import { useTheme } from '../../../contexts/ThemeContext';

const SuperAdminOverview = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [universities, setUniversities] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalUniversities: 0,
    totalColleges: 0,
    totalStudents: 0,
    totalFaculty: 0,
    pendingApprovals: 0
  });

  const [monthlyStats, setMonthlyStats] = useState({
    universitiesThisMonth: 0,
    collegesThisMonth: 0,
    studentsThisMonth: 0,
    facultyThisMonth: 0
  });

  const [monthlyTokenUsage, setMonthlyTokenUsage] = useState<{
    month: string;
    tokens: number;
    monthName: string;
  }[]>([]);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchPendingApprovalsData(),
      fetchOrganizationData(),
      fetchMonthlyTokenUsage()
    ]);
    setLoading(false);
  };

  const fetchPendingApprovalsData = async () => {
    const result = await getPendingApprovals();
    if (result.success && result.data) {
      const approvals = (result.data as any).pendingApprovals || result.data;
      setPendingApprovals(Array.isArray(approvals) ? approvals : []);
      setStats(prev => ({ ...prev, pendingApprovals: result.data?.length || 0 }));
    }
  };

  const handleApprove = async (userId: string) => {
    const result = await approveUser(userId);
    if (result.success) {
      setToast({ message: 'User approved successfully!', type: 'success' });
      fetchPendingApprovalsData();
    } else {
      setToast({ message: result.error || 'Failed to approve user', type: 'error' });
    }
  };

  const handleReject = async (userId: string) => {
    const reason = prompt('Enter rejection reason (optional):');
    const result = await rejectUser(userId, reason || undefined);
    if (result.success) {
      setToast({ message: 'User rejected successfully!', type: 'success' });
      fetchPendingApprovalsData();
    } else {
      setToast({ message: result.error || 'Failed to reject user', type: 'error' });
    }
  };

  const getItemsAddedThisMonth = (items: any[]) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    return items.filter(item => {
      if (!item.createdAt) return false;
      const itemDate = new Date(item.createdAt);
      return itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYear;
    }).length;
  };

  const getMonthlyChangeText = (count: number, type: string) => {
    if (count === 0) {
      return `No new ${type.toLowerCase()} this month`;
    } else if (count === 1) {
      return `+${count} new ${type.toLowerCase().slice(0, -1)} this month`;
    } else {
      return `+${count} new ${type.toLowerCase()} this month`;
    }
  };

  const fetchOrganizationData = async () => {
    try {
      const { getUniversities, getAllColleges } = await import('../../../api/organizationApi');
      const { getUsersByRole } = await import('../../../api/userApi');
      
      const [universitiesData, collegesData, studentsData, facultyData] = await Promise.all([
        getUniversities(),
        getAllColleges(),
        getUsersByRole('student'),
        getUsersByRole('faculty')
      ]);
      
      // Calculate monthly additions
      const universitiesThisMonth = getItemsAddedThisMonth(universitiesData);
      const collegesThisMonth = getItemsAddedThisMonth(collegesData);
      const studentsThisMonth = getItemsAddedThisMonth(studentsData.data || []);
      const facultyThisMonth = getItemsAddedThisMonth(facultyData.data || []);
      
      // Calculate colleges and students per university
      const universitiesWithStats = universitiesData.map(uni => {
        const uniColleges = collegesData.filter(c => c.universityId === uni.id);
        const uniStudents = studentsData.data?.filter(s => s.universityId === uni.id) || [];
        return {
          ...uni,
          collegesCount: uniColleges.length,
          studentsCount: uniStudents.length
        };
      });
      
      setUniversities(universitiesWithStats);
      
      setStats(prev => ({
        ...prev,
        totalUniversities: universitiesData.length,
        totalColleges: collegesData.length,
        totalStudents: studentsData.data?.length || 0,
        totalFaculty: facultyData.data?.length || 0
      }));

      setMonthlyStats({
        universitiesThisMonth,
        collegesThisMonth,
        studentsThisMonth,
        facultyThisMonth
      });
    } catch (error) {
      console.error('Error fetching organization data:', error);
    }
  };

  const fetchMonthlyTokenUsage = async () => {
    try {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const monthlyData = [];

      // Get data for the last 12 months
      for (let i = 11; i >= 0; i--) {
        const date = new Date(currentYear, currentDate.getMonth() - i, 1);
        const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
        const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
        
        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];
        
        try {
          const result = await tokenAnalyticsApi.getDateRangeStats(startDateStr, endDateStr);
          
          const monthName = date.toLocaleDateString('en-US', { month: 'short' });
          const totalTokens = result.success ? result.data.summary.totalTokens : 0;
          
          // Always add the month, even if tokens are 0
          monthlyData.push({
            month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
            tokens: totalTokens,
            monthName: monthName
          });
        } catch (error) {
          console.error(`Error fetching token data for ${startDateStr} to ${endDateStr}:`, error);
          // Add zero data for failed months
          monthlyData.push({
            month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
            tokens: 0,
            monthName: date.toLocaleDateString('en-US', { month: 'short' })
          });
        }
      }

      setMonthlyTokenUsage(monthlyData);
    } catch (error) {
      console.error('Error fetching monthly token usage:', error);
      // Set empty data on error
      setMonthlyTokenUsage([]);
    }
  };

  // Navigation handlers for stats cards
  const handleStatsCardClick = (cardType: string) => {
    switch (cardType) {
      case 'universities':
      case 'colleges':
        navigate('/dashboard/universities');
        break;
      case 'students':
        navigate('/dashboard/users', { state: { activeTab: 'student' } });
        break;
      case 'faculty':
        navigate('/dashboard/users', { state: { activeTab: 'faculty' } });
        break;
      case 'approvals':
        navigate('/dashboard/approvals');
        break;
      case 'token-analytics':
        navigate('/dashboard/token-analytics');
        break;
      default:
        break;
    }
  };

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="relative space-y-8">
        <FloatingParticles />
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 relative z-10">
        {[
          { 
            title: 'Total Universities', 
            value: formatNumber(stats.totalUniversities), 
            Icon: UniversityIcon, 
            gradient: 'from-indigo-500 to-purple-500', 
            change: getMonthlyChangeText(monthlyStats.universitiesThisMonth, 'Universities'),
            monthlyCount: monthlyStats.universitiesThisMonth,
            clickHandler: () => handleStatsCardClick('universities')
          },
          { 
            title: 'Total Colleges', 
            value: formatNumber(stats.totalColleges), 
            Icon: CollegeIcon, 
            gradient: 'from-blue-500 to-cyan-500', 
            change: getMonthlyChangeText(monthlyStats.collegesThisMonth, 'Colleges'),
            monthlyCount: monthlyStats.collegesThisMonth,
            clickHandler: () => handleStatsCardClick('colleges')
          },
          { 
            title: 'Total Students', 
            value: formatNumber(stats.totalStudents).toLocaleString(), 
            Icon: StudentIcon, 
            gradient: 'from-purple-500 to-pink-500', 
            change: getMonthlyChangeText(monthlyStats.studentsThisMonth, 'Students'),
            monthlyCount: monthlyStats.studentsThisMonth,
            clickHandler: () => handleStatsCardClick('students')
          },
          { 
            title: 'Total Faculty', 
            value: formatNumber(stats.totalFaculty), 
            Icon: FacultyIcon, 
            gradient: 'from-orange-500 to-red-500', 
            change: getMonthlyChangeText(monthlyStats.facultyThisMonth, 'Faculty'),
            monthlyCount: monthlyStats.facultyThisMonth,
            clickHandler: () => handleStatsCardClick('faculty')
          },
          { 
            title: 'Pending Approvals', 
            value: formatNumber(stats.pendingApprovals), 
            Icon: PendingIcon, 
            gradient: 'from-yellow-500 to-orange-500', 
            change: stats.pendingApprovals > 0 ? 'Needs attention' : 'All caught up!',
            monthlyCount: 0,
            isSpecial: true,
            clickHandler: () => handleStatsCardClick('approvals')
          },
        ].map((stat, index) => (
          <div
            key={stat.title}
            onClick={stat.clickHandler}
            className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-fade-in cursor-pointer transform hover:-translate-y-1"
            style={{ animationDelay: `${index * 0.1}s` }}
            title={`Click to view ${stat.title.toLowerCase()}`}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500 animate-shimmer"></div>
            
            {/* Click indicator */}
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300">
              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </div>
            
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                  <stat.Icon className="w-7 h-7 text-white" />
                </div>
                <ChartIcon className="w-6 h-6 text-gray-600 group-hover:text-purple-400 transition-colors duration-300 animate-pulse" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">{stat.value}</p>
              <p className={`text-xs transition-colors group-hover:text-gray-300 ${
                stat.isSpecial 
                  ? (stats.pendingApprovals > 0 ? 'text-yellow-400' : 'text-green-400')
                  : (stat.monthlyCount > 0 ? 'text-green-400' : 'text-gray-500')
              }`}>
                {stat.change}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
        {/* Platform Growth */}
        <div 
          className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade particle-bg cursor-pointer group hover:scale-105"
          onClick={() => handleStatsCardClick('token-analytics')}
          title="Click to view detailed token analytics"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-xl font-bold flex items-center gap-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <ChartIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">AI Token Usage (Monthly)</span>
            </h3>
            
            {/* Click indicator */}
            <div className="opacity-0 group-hover:opacity-100 transition-all duration-300">
              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </div>
          </div>
          
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Loading token usage data...</p>
              </div>
            </div>
          ) : monthlyTokenUsage.length === 0 ? (
            <div className="h-64 flex items-center justify-center">
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  isDarkMode ? 'bg-purple-500/20' : 'bg-purple-100'
                }`}>
                  <ChartIcon className={`w-8 h-8 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`} />
                </div>
                <p className={`mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Unable to load token usage data</p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>Please try refreshing the page</p>
              </div>
            </div>
          ) : monthlyTokenUsage.every(month => month.tokens === 0) ? (
            <div className="h-64 flex items-center justify-center">
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  isDarkMode ? 'bg-purple-500/20' : 'bg-purple-100'
                }`}>
                  <ChartIcon className={`w-8 h-8 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`} />
                </div>
                <p className={`mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>No AI token usage yet</p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>Start using AI features to see usage data</p>
              </div>
            </div>
          ) : (
            <>
              {/* Token Usage Summary */}
              <div className={`mb-4 p-3 rounded-lg ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                <div className="flex items-center justify-between text-sm">
                  <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Total Tokens (12 months):</span>
                  <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {formatNumber(monthlyTokenUsage.reduce((sum, month) => sum + month.tokens, 0))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Average per month:</span>
                  <span className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>
                    {formatNumber(Math.round(monthlyTokenUsage.reduce((sum, month) => sum + month.tokens, 0) / 12))}
                  </span>
                </div>
              </div>

              {/* Bar Chart */}
              <div className="h-52 flex items-end justify-between gap-1 px-2">
                {monthlyTokenUsage.map((monthData, i) => {
                  const maxTokens = Math.max(...monthlyTokenUsage.map(m => m.tokens));
                  const hasTokens = monthData.tokens > 0;
                  const maxHeight = 160; // Maximum height in pixels
                  const height = hasTokens && maxTokens > 0 ? Math.max((monthData.tokens / maxTokens) * maxHeight, 8) : 0;
                  
                  return (
                    <div key={monthData.month} className="flex-1 flex flex-col items-center gap-2 group">
                      <div className="relative w-full flex justify-center">
                        {/* Tooltip - only show for months with tokens */}
                        {hasTokens && (
                          <div className={`absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1 text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-lg ${
                            isDarkMode 
                              ? 'bg-black/90 text-white' 
                              : 'bg-gray-800 text-white'
                          }`}>
                            <div className="text-center">
                              <div className="font-semibold">{monthData.monthName}</div>
                              <div>{formatNumber(monthData.tokens)} tokens</div>
                            </div>
                            {/* Arrow */}
                            <div className={`absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent ${
                              isDarkMode ? 'border-t-black/90' : 'border-t-gray-800'
                            }`}></div>
                          </div>
                        )}
                        
                        {/* Bar - only show if there are tokens */}
                        {hasTokens && (
                          <div
                            className="w-full max-w-[24px] bg-gradient-to-t from-green-600 to-emerald-500 rounded-t-lg hover:from-green-500 hover:to-emerald-400 transition-all duration-300 animate-growUp shadow-sm"
                            style={{ 
                              height: `${height}px`,
                              animationDelay: `${i * 0.1}s` 
                            }}
                          ></div>
                        )}
                      </div>
                      
                      {/* Month Label - always show */}
                      <span className={`text-xs font-medium transition-colors ${
                        isDarkMode 
                          ? 'text-gray-500 group-hover:text-gray-300' 
                          : 'text-gray-600 group-hover:text-gray-800'
                      }`}>
                        {monthData.monthName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Top Universities */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade" style={{ animationDelay: '0.2s' }}>
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <TrophyIcon className="w-6 h-6 text-white" />
            </div>
            <span className="gradient-text">Top Universities</span>
          </h3>
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                <p className="text-gray-400 text-sm">Loading universities...</p>
              </div>
            ) : universities.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-400">No universities found</p>
              </div>
            ) : (
              universities.slice(0, 5).map((uni, i) => {
                const maxStudents = Math.max(...universities.map(u => u.studentsCount || 0));
                const performance = maxStudents > 0 ? Math.round((uni.studentsCount / maxStudents) * 100) : 0;
                
                return (
                  <div key={uni.id} className="animate-slideInRight" style={{ animationDelay: `${i * 0.1}s` }}>
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="text-sm font-medium text-gray-300">{uni.name}</span>
                        <p className="text-xs text-gray-500">{uni.collegesCount} colleges • {uni.studentsCount} students</p>
                      </div>
                      <span className="text-sm font-bold text-cyan-400">{performance}%</span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full animate-expandWidth"
                        style={{ width: `${performance}%`, animationDelay: `${i * 0.1}s` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Pending University Admin Approvals */}
      <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <CheckCircleIcon className="w-6 h-6 text-white" />
            </div>
            <span className="gradient-text">Pending University Admin Approvals ({pendingApprovals.length})</span>
          </h3>
          <button
            onClick={fetchPendingApprovalsData}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading approvals...</p>
          </div>
        ) : pendingApprovals.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-gray-400">No pending approvals</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingApprovals.map((user, i) => (
              <div
                key={user.id}
                className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all animate-slideInUp"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center font-bold text-lg">
                      {user.fullname.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-semibold text-white">{user.fullname}</h4>
                      <p className="text-sm text-gray-400">{user.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-1 bg-indigo-500/20 text-indigo-400 text-xs rounded-lg">
                          {user.role.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="text-xs text-gray-500">{user.mobileNumber}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(user.id)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-xl transition-all flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(user.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-xl transition-all flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </>
  );
};

export default SuperAdminOverview;
