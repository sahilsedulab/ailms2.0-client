import React, { useState, useEffect } from 'react';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { useTheme } from '../../../contexts/ThemeContext';
import { formatNumber } from '../../../utils/numberUtils';
import {
  tokenAnalyticsApi,
  type TokenOverview,
  type FeatureStats,
  type UserTypeStats,
  type UserFeatureMatrix
} from '../../../api/tokenAnalyticsApi';
import { getAllUsers, type User } from '../../../api/userApi';
import { 
  getUniversities, 
  getAllColleges, 
  getAllDepartments,
  getCollegesByUniversity,
  getDepartmentsByCollege,
  type University,
  type College,
  type Department
} from '../../../api/organizationApi';
import { 
  Search, 
  Calendar, 
  Users, 
  Zap, 
  TrendingUp, 
  ChevronLeft,
  ChevronRight,
  Filter,
  Building2,
  GraduationCap,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';

const TokenAnalytics: React.FC = () => {
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [overview, setOverview] = useState<TokenOverview | null>(null);
  const [featureStats, setFeatureStats] = useState<FeatureStats[]>([]);
  const [userTypeStats, setUserTypeStats] = useState<UserTypeStats[]>([]);
  const [userFeatureMatrix, setUserFeatureMatrix] = useState<UserFeatureMatrix[]>([]);
  // const [dateRangeStats, setDateRangeStats] = useState<DateRangeStats | null>(null);
  
  const [refreshing, setRefreshing] = useState(false);
  
  // User lookup cache
  const [userLookup, setUserLookup] = useState<Map<string, {
    name: string;
    universityId?: string;
    collegeId?: string;
    departmentId?: string;
  }>>(new Map());
  
  // Organization lookup caches
  const [universityLookup, setUniversityLookup] = useState<Map<string, string>>(new Map());
  const [collegeLookup, setCollegeLookup] = useState<Map<string, string>>(new Map());
  const [departmentLookup, setDepartmentLookup] = useState<Map<string, string>>(new Map());
  
  // Filter options - hierarchical
  const [universities, setUniversities] = useState<University[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  // Organizational chart filter state
  const [orgChartFilter, setOrgChartFilter] = useState<'feature' | 'university'>('feature');
  
  // Collapsible sections state - all closed by default
  const [collapsedSections, setCollapsedSections] = useState({
    userFeature: true,
    organization: true
  });
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState<'ALL' | 'STUDENT' | 'FACULTY'>('ALL');
  const [featureFilter, setFeatureFilter] = useState<string>('ALL');
  const [universityFilter, setUniversityFilter] = useState<string>('ALL');
  const [collegeFilter, setCollegeFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Chart colors
  const colors = isDarkMode 
    ? ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316']
    : ['#1E40AF', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2', '#65A30D', '#EA580C'];

  useEffect(() => {
    loadDashboardData();
    loadUserLookup();
    loadOrganizationData();
  }, []);

  // const loadDateRangeDataForChart = async (start: string, end: string) => {
  //   try {
  //     const response = await tokenAnalyticsApi.getDateRangeStats(start, end);
  //     if (response.success && response.data) {
  //       setDateRangeStats(response.data);
  //       console.log('Chart date range data loaded:', response.data);
  //     } else {
  //       console.warn('Failed to load chart date range data:', (response as any).error || 'Unknown error');
  //       setDateRangeStats(null);
  //     }
  //   } catch (error) {
  //     console.error('Error loading chart date range data:', error);
  //     setDateRangeStats(null);
  //   }
  // };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      console.log('Loading dashboard data...');
      
      // Calculate date ranges for today, this week, and this month
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0] + 'T00:00:00.000Z';
      const todayEndStr = today.toISOString().split('T')[0] + 'T23:59:59.999Z';
      
      // For today's usage, we want from start of today (00:00:00) to end of today (23:59:59)
      // The API should handle this by using the same date for start and end
      // This captures all usage for the entire day, not just from current time
      console.log('Fetching today\'s usage for date:', todayStr);
      
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay()); // Start of this week (Sunday)
      const weekStartStr = weekStart.toISOString().split('T')[0] + 'T00:00:00.000Z';
      
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthStartStr = monthStart.toISOString().split('T')[0] + 'T00:00:00.000Z';
      
      console.log('Date ranges for stats:', {
        today: `${todayStr} to ${todayEndStr}`,
        week: `${weekStartStr} to ${todayEndStr}`,
        month: `${monthStartStr} to ${todayEndStr}`
      });
      
      const [overviewRes, matrixRes, todayRes, weekRes, monthRes] = await Promise.all([
        tokenAnalyticsApi.getOverview().catch(err => ({ success: false, data: null, error: err })),
        tokenAnalyticsApi.getUserFeatureMatrix().catch(err => ({ success: false, data: null, error: err })),
        tokenAnalyticsApi.getDateRangeStats(todayStr, todayEndStr).catch(err => ({ success: false, data: null, error: err })),
        tokenAnalyticsApi.getDateRangeStats(weekStartStr, todayEndStr).catch(err => ({ success: false, data: null, error: err })),
        tokenAnalyticsApi.getDateRangeStats(monthStartStr, todayEndStr).catch(err => ({ success: false, data: null, error: err }))
      ]);

      console.log('API responses:', { 
        overview: overviewRes.success ? 'Success' : overviewRes.error,
        matrix: matrixRes.success ? `${matrixRes.data?.rawMatrix?.length || 0} records` : matrixRes.error,
        today: todayRes.success ? `${todayRes.data?.summary?.totalTokens || 0} tokens` : todayRes.error,
        week: weekRes.success ? `${weekRes.data?.summary?.totalTokens || 0} tokens` : weekRes.error,
        month: monthRes.success ? `${monthRes.data?.summary?.totalTokens || 0} tokens` : monthRes.error
      });

      // Process overview data and combine with date range data
      let combinedOverview: TokenOverview | null = null;
      if (overviewRes.success && overviewRes.data) {
        combinedOverview = {
          ...overviewRes.data,
          todayTokens: todayRes.success && todayRes.data?.summary?.totalTokens || 0,
          weekTokens: weekRes.success && weekRes.data?.summary?.totalTokens || 0,
          monthTokens: monthRes.success && monthRes.data?.summary?.totalTokens || 0
        };
        setOverview(combinedOverview);
        console.log('Combined overview data:', {
          todayTokens: combinedOverview.todayTokens,
          weekTokens: combinedOverview.weekTokens,
          monthTokens: combinedOverview.monthTokens,
          totalTokens: combinedOverview.overall.totalTokens,
          totalUsers: combinedOverview.overall.totalUsers,
          featuresCount: combinedOverview.byFeature.length,
          userTypesCount: combinedOverview.byUserType.length
        });
        
        // Debug today's usage specifically
        if (todayRes.success && todayRes.data) {
          console.log('Today\'s detailed stats:', {
            summary: todayRes.data.summary,
            dailyStats: todayRes.data.dailyStats,
            dateRange: `${todayRes.data.startDate} to ${todayRes.data.endDate}`
          });
        } else {
          console.warn('Today\'s stats failed:', todayRes.error);
        }
        
        // Use byFeature data from overview response
        if (overviewRes.data.byFeature) {
          setFeatureStats(overviewRes.data.byFeature);
          console.log('Feature stats from overview:', overviewRes.data.byFeature.map(f => `${f.feature}: ${f.totalTokens} tokens, ${f.userCount} users`));
        }
        
        // Use byUserType data from overview response
        if (overviewRes.data.byUserType) {
          setUserTypeStats(overviewRes.data.byUserType);
          console.log('User type stats from overview:', overviewRes.data.byUserType.map(u => `${u.userType}: ${u.totalTokens} tokens, ${u.userCount} users`));
        }
      } else {
        // If overview fails, fall back to separate API calls
        console.warn('Overview failed, falling back to separate API calls');
        const [featureRes, userTypeRes] = await Promise.all([
          tokenAnalyticsApi.getFeatureStats().catch(err => ({ success: false, data: null, error: err })),
          tokenAnalyticsApi.getUserTypeStats().catch(err => ({ success: false, data: null, error: err }))
        ]);

        if (featureRes.success && featureRes.data?.features) {
          setFeatureStats(featureRes.data.features);
          console.log('Feature stats from fallback API:', featureRes.data.features);
        } else {
          console.warn('Failed to load feature stats from fallback:', (featureRes as any).error || 'Unknown error');
          setFeatureStats([]);
        }

        if (userTypeRes.success && userTypeRes.data?.userTypes) {
          setUserTypeStats(userTypeRes.data.userTypes);
          console.log('User type stats from fallback API:', userTypeRes.data.userTypes);
        } else {
          console.warn('Failed to load user type stats from fallback:', (userTypeRes as any).error || 'Unknown error');
          setUserTypeStats([]);
        }

        // Create minimal overview from date range data
        combinedOverview = {
          overall: {
            totalTokens: 0,
            totalUsers: 0,
            totalUsages: 0,
            averageTokensPerUser: 0,
            averageTokensPerUsage: 0
          },
          byFeature: [],
          byUserType: [],
          todayTokens: todayRes.success && todayRes.data?.summary?.totalTokens || 0,
          weekTokens: weekRes.success && weekRes.data?.summary?.totalTokens || 0,
          monthTokens: monthRes.success && monthRes.data?.summary?.totalTokens || 0
        };
        setOverview(combinedOverview);
        console.warn('Failed to load overview data, using date range data:', (overviewRes as any).error || 'Unknown error');
      }

      if (matrixRes.success && matrixRes.data?.rawMatrix) {
        setUserFeatureMatrix(matrixRes.data.rawMatrix);
        console.log('User feature matrix loaded:', matrixRes.data.rawMatrix);
      } else {
        console.warn('Failed to load user feature matrix:', (matrixRes as any).error || 'Unknown error');
        setUserFeatureMatrix([]);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set empty states on error to prevent undefined access
      setOverview(null);
      setFeatureStats([]);
      setUserTypeStats([]);
      setUserFeatureMatrix([]);
    } finally {
      setLoading(false);
      console.log('Dashboard data loading completed');
    }
  };

  const loadOrganizationData = async () => {
    try {
      console.log('Loading organization data...');
      const [universitiesRes, collegesRes, departmentsRes] = await Promise.all([
        getUniversities().catch(err => {
          console.error('Failed to load universities:', err);
          return [];
        }),
        getAllColleges().catch(err => {
          console.error('Failed to load colleges:', err);
          return [];
        }),
        getAllDepartments().catch(err => {
          console.error('Failed to load departments:', err);
          return [];
        })
      ]);

      // Create lookup maps for organization names
      const uniLookup = new Map<string, string>();
      const colLookup = new Map<string, string>();
      const deptLookup = new Map<string, string>();

      if (Array.isArray(universitiesRes)) {
        universitiesRes.forEach((uni: University) => {
          if (uni && uni.id && uni.name) {
            uniLookup.set(uni.id, uni.name);
          }
        });
        setUniversities(universitiesRes);
      }

      if (Array.isArray(collegesRes)) {
        collegesRes.forEach((college: College) => {
          if (college && college.id && college.name) {
            colLookup.set(college.id, college.name);
          }
        });
        setColleges(collegesRes);
      }

      if (Array.isArray(departmentsRes)) {
        departmentsRes.forEach((dept: Department) => {
          if (dept && dept.id && dept.name) {
            deptLookup.set(dept.id, dept.name);
          }
        });
        setDepartments(departmentsRes);
      }

      setUniversityLookup(uniLookup);
      setCollegeLookup(colLookup);
      setDepartmentLookup(deptLookup);

      console.log('Organization data loaded successfully:', {
        universities: uniLookup.size,
        colleges: colLookup.size,
        departments: deptLookup.size
      });

      // Log sample data for debugging
      if (uniLookup.size > 0) {
        const sampleUni = Array.from(uniLookup.entries())[0];
        console.log('Sample university:', sampleUni);
      }
      if (colLookup.size > 0) {
        const sampleCol = Array.from(colLookup.entries())[0];
        console.log('Sample college:', sampleCol);
      }
      if (deptLookup.size > 0) {
        const sampleDept = Array.from(deptLookup.entries())[0];
        console.log('Sample department:', sampleDept);
      }
    } catch (error) {
      console.error('Error loading organization data:', error);
    }
  };

  const loadUserLookup = async () => {
    try {
      console.log('Loading user lookup data...');
      const response = await getAllUsers();
      if (response.success && response.data) {
        const lookup = new Map<string, {
          name: string;
          universityId?: string;
          collegeId?: string;
          departmentId?: string;
        }>();
        
        response.data.forEach((user: User) => {
          // Use fullname from the API response
          lookup.set(user.id, {
            name: user.fullname || user.email, // Fallback to email if fullname is not available
            universityId: user.universityId,
            collegeId: user.collegeId,
            departmentId: user.departmentId
          });
        });
        
        setUserLookup(lookup);
        
        console.log('User lookup loaded:', {
          totalUsers: lookup.size
        });
        
        // Log sample user data for debugging
        const sampleUser = response.data[0];
        if (sampleUser) {
          console.log('Sample user data:', {
            id: sampleUser.id,
            fullname: sampleUser.fullname,
            email: sampleUser.email,
            universityId: sampleUser.universityId,
            collegeId: sampleUser.collegeId,
            departmentId: sampleUser.departmentId
          });
        }
      } else {
        console.warn('Failed to load user data:', response.error);
      }
    } catch (error) {
      console.error('Error loading user lookup:', error);
    }
  };

  const getUserDisplayName = (userId: string): string => {
    const user = userLookup.get(userId);
    if (!user) {
      console.warn(`User not found in lookup: ${userId}`);
      return userId.substring(0, 8) + '...';
    }
    return user.name || userId.substring(0, 8) + '...';
  };

  const getUserUniversity = (userId: string): string => {
    const user = userLookup.get(userId);
    if (!user?.universityId) {
      return 'Unknown University';
    }
    const universityName = universityLookup.get(user.universityId);
    if (!universityName) {
      console.warn(`University name not found for ID: ${user.universityId}`);
      return user.universityId;
    }
    return universityName;
  };

  const getUserCollege = (userId: string): string => {
    const user = userLookup.get(userId);
    if (!user?.collegeId) {
      return 'Unknown College';
    }
    const collegeName = collegeLookup.get(user.collegeId);
    if (!collegeName) {
      console.warn(`College name not found for ID: ${user.collegeId}`);
      return user.collegeId;
    }
    return collegeName;
  };

  const getUserDepartment = (userId: string): string => {
    const user = userLookup.get(userId);
    if (!user?.departmentId) {
      return 'Unknown Department';
    }
    const departmentName = departmentLookup.get(user.departmentId);
    if (!departmentName) {
      console.warn(`Department name not found for ID: ${user.departmentId}`);
      return user.departmentId;
    }
    return departmentName;
  };

  // Toggle collapsible sections
  const toggleSection = (section: 'userFeature' | 'organization') => {
    setCollapsedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Handle hierarchical organization filter changes
  const handleUniversityChange = async (universityId: string) => {
    setUniversityFilter(universityId);
    setCollegeFilter('ALL');
    setDepartmentFilter('ALL');
    
    if (universityId === 'ALL') {
      setColleges([]);
      setDepartments([]);
    } else {
      try {
        const collegesRes = await getCollegesByUniversity(universityId);
        setColleges(collegesRes);
        setDepartments([]);
      } catch (error) {
        console.error('Error loading colleges:', error);
        setColleges([]);
        setDepartments([]);
      }
    }
  };

  const handleCollegeChange = async (collegeId: string) => {
    setCollegeFilter(collegeId);
    setDepartmentFilter('ALL');
    
    if (collegeId === 'ALL') {
      setDepartments([]);
    } else {
      try {
        const result = await getDepartmentsByCollege(collegeId);
        setDepartments(result.departments);
      } catch (error) {
        console.error('Error loading departments:', error);
        setDepartments([]);
      }
    }
  };

  const handleDepartmentChange = (departmentId: string) => {
    setDepartmentFilter(departmentId);
  };

  // Get hierarchical organization usage data
  const getHierarchicalOrganizationUsage = () => {
    const hierarchicalData = new Map<string, {
      name: string;
      usage: number;
      children: Map<string, {
        name: string;
        usage: number;
        children: Map<string, {
          name: string;
          usage: number;
        }>;
      }>;
    }>();

    (userFeatureMatrix || []).forEach(item => {
      const user = userLookup.get(item.userId);
      if (!user) return;

      const universityId = user.universityId;
      const collegeId = user.collegeId;
      const departmentId = user.departmentId;

      if (!universityId || !collegeId || !departmentId) return;

      const universityName = universityLookup.get(universityId) || universityId;
      const collegeName = collegeLookup.get(collegeId) || collegeId;
      const departmentName = departmentLookup.get(departmentId) || departmentId;

      // Initialize university if not exists
      if (!hierarchicalData.has(universityId)) {
        hierarchicalData.set(universityId, {
          name: universityName,
          usage: 0,
          children: new Map()
        });
      }

      const university = hierarchicalData.get(universityId)!;
      university.usage += item.totalTokens || 0;

      // Initialize college if not exists
      if (!university.children.has(collegeId)) {
        university.children.set(collegeId, {
          name: collegeName,
          usage: 0,
          children: new Map()
        });
      }

      const college = university.children.get(collegeId)!;
      college.usage += item.totalTokens || 0;

      // Initialize department if not exists
      if (!college.children.has(departmentId)) {
        college.children.set(departmentId, {
          name: departmentName,
          usage: 0
        });
      }

      const department = college.children.get(departmentId)!;
      department.usage += item.totalTokens || 0;
    });

    return hierarchicalData;
  };

  // Refresh all data
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      console.log('Refreshing all dashboard data...');
      await Promise.all([
        loadDashboardData(),
        loadUserLookup(),
        loadOrganizationData()
      ]);
      console.log('Dashboard refresh completed');
    } catch (error) {
      console.error('Error during refresh:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Filter and paginate data
  const filteredData = (userFeatureMatrix || []).filter(item => {
    const displayName = getUserDisplayName(item?.userId || '');
    const user = userLookup.get(item?.userId || '');
    
    const matchesSearch = displayName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesUserType = userTypeFilter === 'ALL' || item?.userType === userTypeFilter;
    const matchesFeature = featureFilter === 'ALL' || item?.feature === featureFilter;
    const matchesUniversity = universityFilter === 'ALL' || user?.universityId === universityFilter;
    const matchesCollege = collegeFilter === 'ALL' || user?.collegeId === collegeFilter;
    const matchesDepartment = departmentFilter === 'ALL' || user?.departmentId === departmentFilter;
    
    return matchesSearch && matchesUserType && matchesFeature && matchesUniversity && matchesCollege && matchesDepartment;
  });

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );


  if (loading) {
    return (
      <div className={`min-h-screen p-6 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">AI Token Usage Analytics</h1>
          <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Monitor and analyze AI token consumption across the platform
          </p>
        </div>
        
        {/* Refresh Button */}
        <Button
          onClick={handleRefresh}
          disabled={refreshing}
          variant="outline"
          className={`flex items-center gap-2 ${
            isDarkMode 
              ? 'border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white hover:border-gray-500' 
              : 'border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
          }`}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh Data'}
        </Button>
      </div>

      {/* Summary Cards */}
      {overview ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Today's Usage
                </p>
                <p className="text-2xl font-bold">{(formatNumber(overview?.todayTokens) || 0).toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900">
                <Zap className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </Card>

          <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  This Week
                </p>
                <p className="text-2xl font-bold">{(formatNumber(overview?.weekTokens) || 0).toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-full bg-green-100 dark:bg-green-900">
                <Calendar className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </Card>

          <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  This Month
                </p>
                <p className="text-2xl font-bold">{(formatNumber(overview?.monthTokens) || 0).toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-full bg-yellow-100 dark:bg-yellow-900">
                <TrendingUp className="h-8 w-8 text-yellow-600" />
              </div>
            </div>
          </Card>

          <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Tokens
                </p>
                <p className="text-2xl font-bold">{(formatNumber(overview?.overall?.totalTokens) || 0).toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-full bg-purple-100 dark:bg-purple-900">
                <Zap className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </Card>

          <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Users
                </p>
                <p className="text-2xl font-bold">{formatNumber(overview?.overall?.totalUsers || 0).toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-full bg-indigo-100 dark:bg-indigo-900">
                <Users className="h-8 w-8 text-indigo-600" />
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className={`h-4 w-20 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'} animate-pulse mb-2`}></div>
                  <div className={`h-8 w-16 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'} animate-pulse`}></div>
                </div>
                <div className={`h-8 w-8 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'} animate-pulse`}></div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* User Type Distribution */}
        <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-2 mb-4">
            <Users className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold">User Type Distribution</h3>
          </div>
          <div className="space-y-4">
            {userTypeStats && userTypeStats.length > 0 ? userTypeStats.map((userType, index) => (
                <div key={userType?.userType || index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">{userType?.userType || 'Unknown'}</span>
                    <span className="text-sm text-gray-500">
                      {formatNumber(userType?.totalTokens || 0).toLocaleString()} tokens
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                    <div
                      className="h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${userTypeStats.length > 0 ? ((userType?.totalTokens || 0) / Math.max(...userTypeStats.map(u => u?.totalTokens || 0))) * 100 : 0}%`,
                        backgroundColor: colors[index % colors.length]
                      }}
                    />
                  </div>
                </div>
              )) : (
              <div className="text-center py-4 text-gray-500">
                No user type data available
              </div>
            )}
          </div>
        </Card>

        {/* Organizational Usage Chart */}
        <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="mb-4">
            <div className="relative">
              <button
                onClick={() => setOrgChartFilter(orgChartFilter === 'feature' ? 'university' : 'feature')}
                className={`flex items-center gap-2 text-lg font-semibold hover:opacity-80 transition-all duration-200 group ${
                  isDarkMode ? 'text-white hover:text-blue-400' : 'text-gray-900 hover:text-blue-600'
                } rounded-lg p-2 -m-2 hover:bg-opacity-10 hover:bg-blue-500`}
              >
                {orgChartFilter === 'feature' && <BookOpen className="h-5 w-5 text-green-600" />}
                {orgChartFilter === 'university' && <Building2 className="h-5 w-5 text-indigo-600" />}
                <span>
                  {orgChartFilter === 'feature' && 'Feature Usage'}
                  {orgChartFilter === 'university' && 'Hierarchical Usage'}
                </span>
                <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${
                  isDarkMode ? 'text-gray-400' : 'text-gray-500'
                } group-hover:translate-x-0.5`} />
              </button>
              
              {/* Subtle indicator dots */}
              <div className="flex gap-1 mt-2">
                {[
                  { key: 'feature', color: 'bg-green-600' },
                  { key: 'university', color: 'bg-indigo-600' }
                ].map(({ key, color }) => (
                  <div
                    key={key}
                    className={`w-2 h-2 rounded-full transition-all duration-200 ${
                      orgChartFilter === key 
                        ? `${color} opacity-100` 
                        : isDarkMode 
                        ? 'bg-gray-600 opacity-40' 
                        : 'bg-gray-300 opacity-40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
          
          {/* Scrollable container with fixed height */}
          <div className={`transition-all duration-300 ease-in-out ${
            orgChartFilter === 'university' ? 'max-h-80 overflow-y-auto' : 'space-y-4'
          } ${isDarkMode ? 'scrollbar-dark' : 'scrollbar-light'}`}>
            {(() => {
              if (orgChartFilter === 'feature') {
                const data = (featureStats || []).slice(0, 5).map(feature => ({
                  name: feature?.feature || 'Unknown',
                  usage: feature?.totalTokens || 0
                }));
                
                const maxUsage = Math.max(...data.map(d => d.usage));
                
                return (
                  <div className="space-y-4">
                    {data.length > 0 ? data.map((item, index) => (
                      <div key={`feature-${item.name}`} className="space-y-2 opacity-0 animate-[fadeIn_0.3s_ease-in-out_forwards]" style={{ animationDelay: `${index * 50}ms` }}>
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-sm font-medium truncate flex-1 min-w-0" title={item.name}>
                            {item.name}
                          </span>
                          <span className="text-sm text-gray-500 flex-shrink-0 text-right">
                            {formatNumber(item.usage).toLocaleString()}
                            <br />
                            <span className="text-xs">tokens</span>
                          </span>
                        </div>
                        <div className={`w-full h-2 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                          <div
                            className="h-2 rounded-full transition-all duration-700 ease-out"
                            style={{
                              width: `${maxUsage > 0 ? (item.usage / maxUsage) * 100 : 0}%`,
                              backgroundColor: colors[index % colors.length]
                            }}
                          />
                        </div>
                      </div>
                    )) : (
                      <div className="text-center py-8 text-gray-500 opacity-0 animate-[fadeIn_0.3s_ease-in-out_forwards]">
                        <BookOpen className="h-8 w-8 mx-auto opacity-50 mb-2" />
                        No feature data available
                      </div>
                    )}
                  </div>
                );
              } else if (orgChartFilter === 'university') {
                // Show hierarchical view with scrolling
                const hierarchicalData = getHierarchicalOrganizationUsage();
                const sortedUniversities = Array.from(hierarchicalData.entries())
                  .sort(([,a], [,b]) => b.usage - a.usage);

                return sortedUniversities.length > 0 ? (
                  <div className="space-y-4 pr-2">
                    {sortedUniversities.map(([universityId, university], uniIndex) => (
                      <div key={`hierarchy-${universityId}`} className="space-y-2 opacity-0 animate-[fadeIn_0.3s_ease-in-out_forwards]" style={{ animationDelay: `${uniIndex * 100}ms` }}>
                        {/* University Level */}
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800">
                          <Building2 className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                          <span className="font-semibold text-indigo-800 dark:text-indigo-200 flex-1 min-w-0 truncate">
                            {university.name}
                          </span>
                          <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400 flex-shrink-0">
                            {formatNumber(university.usage).toLocaleString()} tokens
                          </span>
                        </div>
                        
                        {/* Colleges Level */}
                        <div className="ml-6 space-y-2">
                          {Array.from(university.children.entries())
                            .sort(([,a], [,b]) => b.usage - a.usage)
                            .map(([collegeId, college]) => (
                            <div key={`college-${collegeId}`} className="space-y-1">
                              <div className="flex items-center gap-2 p-2 rounded-md bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                                <GraduationCap className="h-3 w-3 text-orange-600 flex-shrink-0" />
                                <span className="text-sm font-medium text-orange-800 dark:text-orange-200 flex-1 min-w-0 truncate">
                                  {college.name}
                                </span>
                                <span className="text-xs text-orange-600 dark:text-orange-400 flex-shrink-0">
                                  {formatNumber(college.usage).toLocaleString()}
                                </span>
                              </div>
                              
                              {/* Departments Level */}
                              <div className="ml-4 space-y-1">
                                {Array.from(college.children.entries())
                                  .sort(([,a], [,b]) => b.usage - a.usage)
                                  .map(([departmentId, department]) => (
                                  <div key={`dept-${departmentId}`} className="flex items-center gap-2 p-1 rounded text-xs">
                                    <Users className="h-2 w-2 text-teal-600 flex-shrink-0" />
                                    <span className="text-teal-800 dark:text-teal-200 flex-1 min-w-0 truncate">
                                      {department.name}
                                    </span>
                                    <span className="text-teal-600 dark:text-teal-400 flex-shrink-0">
                                      {formatNumber(department.usage).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 opacity-0 animate-[fadeIn_0.3s_ease-in-out_forwards]">
                    <Building2 className="h-8 w-8 mx-auto opacity-50 mb-2" />
                    No hierarchical data available
                  </div>
                );
              }
            })()}
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className={`mb-6 filter-card animate-filter-slide-in ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8 animate-filter-fade-in">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg filter-icon-container ${isDarkMode ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
                <Filter className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Advanced Filters</h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Refine your search to find specific token usage patterns
                </p>
              </div>
            </div>
            <div className={`px-4 py-2 rounded-full text-sm font-medium animate-filter-scale-in ${
              isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
            }`}>
              {filteredData.length} of {(userFeatureMatrix || []).length} records
            </div>
          </div>

          {/* Search Bar */}
          <div className="mb-8 filter-section">
            <label className={`block text-sm font-medium mb-3 filter-label ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Quick Search
            </label>
            <div className="relative">
              <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 ${
                isDarkMode ? 'text-gray-400' : 'text-gray-500'
              }`} />
              <Input
                placeholder="Search by user name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`pl-12 h-14 text-base rounded-xl border-2 filter-input filter-transition ${
                  isDarkMode 
                    ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500 focus:bg-gray-700 hover:border-gray-500' 
                    : 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:bg-white hover:border-gray-300'
                }`}
              />
            </div>
          </div>

          {/* Filter Categories */}
          <div className="space-y-6">
            {/* User & Feature Filters */}
            <div className="filter-section">
              <button
                onClick={() => toggleSection('userFeature')}
                className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 ${
                  isDarkMode 
                    ? 'bg-gray-700/30 border-gray-600 hover:bg-gray-700/50 hover:border-gray-500' 
                    : 'bg-gray-50/50 border-gray-200 hover:bg-gray-100/50 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-1 rounded bg-blue-100 dark:bg-blue-900/30 filter-icon-container">
                    <Users className="h-4 w-4 text-blue-600" />
                  </div>
                  <h4 className={`text-lg font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                    User & Feature Filters
                  </h4>
                </div>
                {collapsedSections.userFeature ? (
                  <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                ) : (
                  <ChevronUp className={`h-5 w-5 transition-transform duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                )}
              </button>
              
              {!collapsedSections.userFeature && (
                <div className="mt-4 p-4 rounded-lg border-2 border-dashed transition-all duration-300 animate-filter-fade-in" style={{
                  borderColor: isDarkMode ? '#374151' : '#e5e7eb',
                  backgroundColor: isDarkMode ? 'rgba(55, 65, 81, 0.1)' : 'rgba(249, 250, 251, 0.5)'
                }}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* User Type Filter */}
                    <div className="space-y-3">
                      <label className={`text-sm font-medium flex items-center gap-2 filter-label ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="p-1 rounded bg-blue-100 dark:bg-blue-900/30 filter-icon-container">
                          <Users className="h-3 w-3 text-blue-600" />
                        </div>
                        User Type
                      </label>
                      <select
                        value={userTypeFilter}
                        onChange={(e) => setUserTypeFilter(e.target.value as any)}
                        className={`w-full h-12 px-4 rounded-xl border-2 filter-select filter-transition ${
                          isDarkMode 
                            ? 'bg-gray-700/50 border-gray-600 text-white focus:border-blue-500 focus:bg-gray-700 hover:border-gray-500' 
                            : 'bg-gray-50/50 border-gray-200 text-gray-900 focus:border-blue-500 focus:bg-white hover:border-gray-300'
                        }`}
                      >
                        <option value="ALL">All User Types</option>
                        <option value="STUDENT">Students</option>
                        <option value="FACULTY">Faculty</option>
                      </select>
                    </div>

                    {/* Feature Filter */}
                    <div className="space-y-3">
                      <label className={`text-sm font-medium flex items-center gap-2 filter-label ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="p-1 rounded bg-green-100 dark:bg-green-900/30 filter-icon-container">
                          <BookOpen className="h-3 w-3 text-green-600" />
                        </div>
                        AI Feature
                      </label>
                      <select
                        value={featureFilter}
                        onChange={(e) => setFeatureFilter(e.target.value)}
                        className={`w-full h-12 px-4 rounded-xl border-2 filter-select filter-transition ${
                          isDarkMode 
                            ? 'bg-gray-700/50 border-gray-600 text-white focus:border-blue-500 focus:bg-gray-700 hover:border-gray-500' 
                            : 'bg-gray-50/50 border-gray-200 text-gray-900 focus:border-blue-500 focus:bg-white hover:border-gray-300'
                        }`}
                      >
                        <option value="ALL">All Features</option>
                        {featureStats && featureStats.length > 0 && featureStats.map(feature => (
                          <option key={feature?.feature || 'unknown'} value={feature?.feature || ''}>
                            {feature?.feature || 'Unknown Feature'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Organization Filters */}
            <div className="filter-section">
              <button
                onClick={() => toggleSection('organization')}
                className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 ${
                  isDarkMode 
                    ? 'bg-gray-700/30 border-gray-600 hover:bg-gray-700/50 hover:border-gray-500' 
                    : 'bg-gray-50/50 border-gray-200 hover:bg-gray-100/50 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-1 rounded bg-indigo-100 dark:bg-indigo-900/30 filter-icon-container">
                    <Building2 className="h-4 w-4 text-indigo-600" />
                  </div>
                  <h4 className={`text-lg font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                    Organization Filters
                  </h4>
                </div>
                {collapsedSections.organization ? (
                  <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                ) : (
                  <ChevronUp className={`h-5 w-5 transition-transform duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                )}
              </button>
              
              {!collapsedSections.organization && (
                <div className="mt-4 p-4 rounded-lg border-2 border-dashed transition-all duration-300 animate-filter-fade-in" style={{
                  borderColor: isDarkMode ? '#374151' : '#e5e7eb',
                  backgroundColor: isDarkMode ? 'rgba(55, 65, 81, 0.1)' : 'rgba(249, 250, 251, 0.5)'
                }}>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {/* University Filter */}
                    <div className="space-y-3">
                      <label className={`text-sm font-medium flex items-center gap-2 filter-label ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="p-1 rounded bg-indigo-100 dark:bg-indigo-900/30 filter-icon-container">
                          <Building2 className="h-3 w-3 text-indigo-600" />
                        </div>
                        University
                      </label>
                      <select
                        value={universityFilter}
                        onChange={(e) => handleUniversityChange(e.target.value)}
                        className={`w-full h-12 px-4 rounded-xl border-2 filter-select filter-transition ${
                          isDarkMode 
                            ? 'bg-gray-700/50 border-gray-600 text-white focus:border-blue-500 focus:bg-gray-700 hover:border-gray-500' 
                            : 'bg-gray-50/50 border-gray-200 text-gray-900 focus:border-blue-500 focus:bg-white hover:border-gray-300'
                        }`}
                      >
                        <option value="ALL">All Universities</option>
                        {universities.map(university => (
                          <option key={university.id} value={university.id}>
                            {university.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* College Filter */}
                    <div className="space-y-3">
                      <label className={`text-sm font-medium flex items-center gap-2 filter-label ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="p-1 rounded bg-orange-100 dark:bg-orange-900/30 filter-icon-container">
                          <GraduationCap className="h-3 w-3 text-orange-600" />
                        </div>
                        College
                      </label>
                      <select
                        value={collegeFilter}
                        onChange={(e) => handleCollegeChange(e.target.value)}
                        disabled={universityFilter === 'ALL'}
                        className={`w-full h-12 px-4 rounded-xl border-2 filter-select filter-transition ${
                          universityFilter === 'ALL' 
                            ? isDarkMode 
                              ? 'bg-gray-800 border-gray-700 text-gray-500 cursor-not-allowed' 
                              : 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed'
                            : isDarkMode 
                            ? 'bg-gray-700/50 border-gray-600 text-white focus:border-blue-500 focus:bg-gray-700 hover:border-gray-500' 
                            : 'bg-gray-50/50 border-gray-200 text-gray-900 focus:border-blue-500 focus:bg-white hover:border-gray-300'
                        }`}
                      >
                        <option value="ALL">
                          {universityFilter === 'ALL' ? 'Select University First' : 'All Colleges'}
                        </option>
                        {colleges.map(college => (
                          <option key={college.id} value={college.id}>
                            {college.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Department Filter */}
                    <div className="space-y-3">
                      <label className={`text-sm font-medium flex items-center gap-2 filter-label ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        <div className="p-1 rounded bg-teal-100 dark:bg-teal-900/30 filter-icon-container">
                          <Users className="h-3 w-3 text-teal-600" />
                        </div>
                        Department
                      </label>
                      <select
                        value={departmentFilter}
                        onChange={(e) => handleDepartmentChange(e.target.value)}
                        disabled={collegeFilter === 'ALL'}
                        className={`w-full h-12 px-4 rounded-xl border-2 filter-select filter-transition ${
                          collegeFilter === 'ALL' 
                            ? isDarkMode 
                              ? 'bg-gray-800 border-gray-700 text-gray-500 cursor-not-allowed' 
                              : 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed'
                            : isDarkMode 
                            ? 'bg-gray-700/50 border-gray-600 text-white focus:border-blue-500 focus:bg-gray-700 hover:border-gray-500' 
                            : 'bg-gray-50/50 border-gray-200 text-gray-900 focus:border-blue-500 focus:bg-white hover:border-gray-300'
                        }`}
                      >
                        <option value="ALL">
                          {collegeFilter === 'ALL' ? 'Select College First' : 'All Departments'}
                        </option>
                        {departments.map(department => (
                          <option key={department.id} value={department.id}>
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Reset Filters Button */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium opacity-0">Actions</label>
                      <Button
                        onClick={() => {
                          setSearchTerm('');
                          setUserTypeFilter('ALL');
                          setFeatureFilter('ALL');
                          setUniversityFilter('ALL');
                          setCollegeFilter('ALL');
                          setDepartmentFilter('ALL');
                          setColleges([]);
                          setDepartments([]);
                        }}
                        variant="outline"
                        className={`w-full h-12 rounded-xl border-2 filter-button filter-transition font-medium ${
                          isDarkMode 
                            ? 'border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white hover:border-gray-500' 
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
                        }`}
                      >
                        <Filter className="h-4 w-4 mr-2" />
                        Reset All Filters
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Data Table */}
      <Card className={`p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Token Usage Details</h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">
              Page {currentPage} of {totalPages}
            </span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <th className="text-left py-3 px-4">User Name</th>
                <th className="text-left py-3 px-4">User Type</th>
                <th className="text-left py-3 px-4">University</th>
                <th className="text-left py-3 px-4">College</th>
                <th className="text-left py-3 px-4">Department</th>
                <th className="text-left py-3 px-4">Feature</th>
                <th className="text-left py-3 px-4">Tokens Used</th>
                <th className="text-left py-3 px-4">Usage Count</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData && paginatedData.length > 0 ? paginatedData.map((item, index) => {
                const displayName = getUserDisplayName(item.userId);
                const university = getUserUniversity(item.userId);
                const college = getUserCollege(item.userId);
                const department = getUserDepartment(item.userId);
                
                // Debug logging for first few items
                if (index < 3) {
                  console.log(`Table row ${index}:`, {
                    userId: item.userId,
                    displayName,
                    university,
                    college,
                    department,
                    userType: item.userType,
                    feature: item.feature,
                    totalTokens: item.totalTokens
                  });
                }
                
                return (
                  <tr 
                    key={`${item.userId}-${item.feature}-${index}`}
                    className={`border-b hover:bg-opacity-50 ${
                      isDarkMode 
                        ? 'border-gray-700 hover:bg-gray-700' 
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <td className="py-3 px-4 font-medium">
                      {displayName}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        item.userType === 'STUDENT' 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                          : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      }`}>
                        {item.userType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm">{university}</td>
                    <td className="py-3 px-4 text-sm">{college}</td>
                    <td className="py-3 px-4 text-sm">{department}</td>
                    <td className="py-3 px-4">{item.feature}</td>
                    <td className="py-3 px-4 font-semibold">{(formatNumber(item.totalTokens) || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">{(formatNumber(item.usageCount) || 0).toLocaleString()}</td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-500">
                    {(userFeatureMatrix || []).length === 0 
                      ? 'No token usage data available' 
                      : 'No results match your current filters'
                    }
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-gray-500">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} results
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              
              <div className="flex gap-1">
                {/* {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = Math.max(1, Math.min(currentPage - 2 + i, totalPages - 4 + i));
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1 text-sm rounded ${
                        currentPage === page
                          ? 'bg-blue-600 text-white'
                          : isDarkMode
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })} */}
                {(() => {
                  let pages: number[] = [];

                  if (totalPages <= 5) {
                    // Simple case: show all pages
                    pages = Array.from({ length: totalPages }, (_, i) => i + 1);
                  } else {
                    // Sliding window
                    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                    pages = Array.from({ length: 5 }, (_, i) => start + i);
                  }

                  return pages.map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1 text-sm rounded transition ${
                        currentPage === page
                          ? 'bg-blue-600 text-white'
                          : isDarkMode
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {page}
                    </button>
                  ));
                })()}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default TokenAnalytics;