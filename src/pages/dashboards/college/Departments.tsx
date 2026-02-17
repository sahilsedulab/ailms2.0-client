import { useEffect, useState } from 'react';
import { getDepartmentsByCollege, toggleDepartmentStatus, createDepartment } from '../../../api/organizationApi';
import type { Department } from '../../../api/organizationApi';
import { DepartmentIcon, CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import AlertModal from '../../../components/AlertModal';
import { Toast } from "../../../components/Toast";
import StatusFilter from '../../../components/StatusFilter';

const CollegeDepartments = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allDepartments, setAllDepartments] = useState<Department[]>([]); // Store all departments for counting
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currentView, setCurrentView] = useState<'departments' | 'users'>('departments');
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; } | null>(null);
  const [departmentUsers, setDepartmentUsers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>('hod');
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentSearchTerm, setDepartmentSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalDepartments, setTotalDepartments] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: ''
  });
  const collegeId = localStorage.getItem('college_id') || '';
  const universityId = localStorage.getItem('university_id') || '';

  const userTabs = [
    { id: 'hod', label: 'HOD', icon: '👔' },
    { id: 'faculty', label: 'Faculty', icon: '👨‍🏫' },
    { id: 'student', label: 'Students', icon: '🎓' }
  ];

  useEffect(() => {
    fetchDepartments();
  }, [currentPage, departmentSearchTerm, statusFilter]);

  useEffect(() => {
    if (currentView === 'users' && selectedDepartment) {
      fetchDepartmentUsers(selectedDepartment.id);
    }
  }, [activeTab]);

  // Reset to page 1 when search term or status filter changes
  useEffect(() => {
    if (departmentSearchTerm || statusFilter !== 'all') {
      setCurrentPage(1);
    }
  }, [departmentSearchTerm, statusFilter]);

  const getStatusCounts = () => {
    return {
      active: allDepartments.filter(d => d.isActive).length,
      inactive: allDepartments.filter(d => !d.isActive).length,
      total: allDepartments.length
    };
  };

  const statusCounts = getStatusCounts();

  const fetchDepartments = async () => {
    setLoading(true);

    // Always fetch all departments for counting purposes
    const allResult = await getDepartmentsByCollege(collegeId);
    setAllDepartments(allResult.departments); // Store all departments for counting

    // If there's a search term or status filter, fetch all and filter client-side
    // Otherwise use server-side pagination
    if (departmentSearchTerm || statusFilter !== 'all') {
      const result = await getDepartmentsByCollege(collegeId);
      let filtered = result.departments;

      // Apply status filter
      if (statusFilter === 'active') {
        filtered = filtered.filter(dept => dept.isActive);
      } else if (statusFilter === 'inactive') {
        filtered = filtered.filter(dept => !dept.isActive);
      }

      // Apply search filter
      if (departmentSearchTerm) {
        filtered = filtered.filter(dept =>
          dept.name.toLowerCase().includes(departmentSearchTerm.toLowerCase()) ||
          dept.code.toLowerCase().includes(departmentSearchTerm.toLowerCase()) ||
          (dept.description && dept.description.toLowerCase().includes(departmentSearchTerm.toLowerCase()))
        );
      }

      setDepartments(filtered);
      setTotalDepartments(filtered.length);
      setTotalPages(Math.ceil(filtered.length / itemsPerPage));
    } else {
      const result = await getDepartmentsByCollege(collegeId, currentPage, itemsPerPage);
      setDepartments(result.departments);
      if (result.pagination) {
        setTotalDepartments(result.pagination.total);
        setTotalPages(result.pagination.totalPages);
      }
    }

    setLoading(false);
  };

  const handleToggleStatus = async (departmentId: string) => {
    const result = await toggleDepartmentStatus(departmentId);
    if (result.success) {
      fetchDepartments();
    } else {
      setAlertModal({
        isOpen: true,
        message: result.error || 'Failed to toggle status',
        type: 'error'
      });
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await createDepartment({
      ...formData,
      universityId,
      collegeId
    });

    if (result.success) {
      setAlertModal({
        isOpen: true,
        message: 'Department created successfully!',
        type: 'success'
      });
      setShowCreateModal(false);
      setFormData({ code: '', name: '', description: '' });
      fetchDepartments();
    } else {
      setAlertModal({
        isOpen: true,
        message: result.error || 'Failed to create department',
        type: 'error'
      });
    }
  };

  const handleDepartmentClick = async (department: Department) => {
    setSelectedDepartment(department);
    setCurrentView('users');
    await fetchDepartmentUsers(department.id);
  };

  const fetchDepartmentUsers = async (departmentId: string) => {
    setLoading(true);
    try {
      const { getUsersByRole } = await import('../../../api/userApi');
      const result = await getUsersByRole(activeTab);

      if (result.success && result.data) {
        const filteredUsers = result.data.filter(user => user.departmentId === departmentId);
        setDepartmentUsers(filteredUsers);
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || `Failed to fetch ${userTabs.find(t => t.id === activeTab)?.label}`,
          type: 'error'
        });
      }
    } catch (error) {
      console.error(`Error fetching ${activeTab}:`, error);
      setAlertModal({
        isOpen: true,
        message: `Failed to fetch ${userTabs.find(t => t.id === activeTab)?.label}`,
        type: 'error'
      });
    }
    setLoading(false);
  };

  const handleBackToDepartments = () => {
    setCurrentView('departments');
    setSelectedDepartment(null);
    setDepartmentUsers([]);
    setSearchTerm('');
  };

  const handleToggleUserStatus = async (userId: string, isActive: boolean) => {
    setActionLoading(userId);
    try {
      const { activateUser, deactivateUser } = await import('../../../api/userApi');
      const result = isActive
        ? await deactivateUser(userId)
        : await activateUser(userId);

      if (result.success) {
        setAlertModal({
          isOpen: true,
          message: result.message || `User ${isActive ? 'deactivated' : 'activated'} successfully!`,
          type: 'success'
        });
        if (selectedDepartment) {
          fetchDepartmentUsers(selectedDepartment.id);
        }
      } else {
        setAlertModal({
          isOpen: true,
          message: result.error || 'Failed to update user status',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error toggling user status:', error);
      setAlertModal({
        isOpen: true,
        message: 'Failed to update user status',
        type: 'error'
      });
    }
    setActionLoading(null);
  };

  const getRoleColor = (role: string) => {
    const colors = {
      hod: 'from-green-500 to-emerald-500',
      faculty: 'from-yellow-500 to-orange-500',
      student: 'from-purple-500 to-pink-500'
    };
    return colors[role as keyof typeof colors] || 'from-gray-500 to-slate-500';
  };

  const getRoleDisplayName = (role: string) => {
    const names = {
      hod: 'HOD',
      faculty: 'Faculty',
      student: 'Student'
    };
    return names[role as keyof typeof names] || role;
  };

  const getUserCountByRole = (role: string) => {
    return role === activeTab ? departmentUsers.length : 0;
  };

  return (
    <>
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-theme-secondary border border-theme-primary glass-effect-theme rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn">
            <h3 className="text-2xl font-bold text-white mb-6">Create New Department</h3>
            <form onSubmit={handleCreateDepartment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Department Code *</label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., CS"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Department Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Computer Science"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                  placeholder="Department description"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all"
                >
                  Create Department
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-white/5 text-white rounded-xl hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            {currentView === 'departments' ? (
              <>
                <h2 className="text-4xl font-bold gradient-text mb-2">Departments Management</h2>
                <p className="text-gray-400">Manage all departments in your college</p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-2">
                  <button
                    onClick={handleBackToDepartments}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <h2 className="text-4xl font-bold gradient-text">Users in {selectedDepartment?.name}</h2>
                </div>
                <p className="text-gray-400">Manage users in {selectedDepartment?.name} department</p>
              </>
            )}
          </div>
          {currentView === 'departments' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
            >
              <svg className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create Department
            </button>
          )}
        </div>

        {/* Content Area */}
        {currentView === 'departments' ? (
          /* Departments List */
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                  <DepartmentIcon className="w-6 h-6 text-white" />
                </div>
                <span className="gradient-text">All Departments ({totalDepartments})</span>
              </h3>
              <button
                onClick={fetchDepartments}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>

            {/* Search Bar for Departments */}
            <div className="mb-6">
              <div className="relative max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={departmentSearchTerm}
                  onChange={(e) => setDepartmentSearchTerm(e.target.value)}
                  placeholder="Search departments by name, code, or description..."
                  className="block w-full pl-10 pr-3 py-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
                {departmentSearchTerm && (
                  <button
                    onClick={() => setDepartmentSearchTerm('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    <svg className="h-5 w-5 text-gray-400 hover:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
              {departmentSearchTerm && (
                <p className="mt-2 text-sm text-gray-400">
                  Found {totalDepartments} department{totalDepartments !== 1 ? 's' : ''} matching "{departmentSearchTerm}"
                </p>
              )}
            </div>

            {/* Status Filter */}
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Filter by Status</h3>
              <StatusFilter
                value={statusFilter}
                onChange={setStatusFilter}
                activeCount={statusCounts.active}
                inactiveCount={statusCounts.inactive}
                totalCount={statusCounts.total}
              />
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400">Loading departments...</p>
              </div>
            ) : departments.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DepartmentIcon className="w-8 h-8 text-blue-400" />
                </div>
                {departmentSearchTerm ? (
                  <>
                    <p className="text-gray-400 mb-2">No departments found matching "{departmentSearchTerm}"</p>
                    <p className="text-gray-500 text-sm mb-4">Try adjusting your search terms</p>
                    <button
                      onClick={() => setDepartmentSearchTerm('')}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all text-sm"
                    >
                      Clear Search
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-gray-400 mb-4">No departments found</p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
                    >
                      Create Your First Department
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {departments.map((dept, i) => (
                  <div
                    key={dept.id}
                    onClick={() => handleDepartmentClick(dept)}
                    className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5 cursor-pointer hover:scale-105"
                    style={{ animationDelay: `${i * 0.02}s` }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <DepartmentIcon className="w-6 h-6 text-white" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{dept.name}</h4>
                            <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-md text-xs font-medium">
                              {dept.code}
                            </span>
                          </div>

                          {dept.description && (
                            <p className="text-sm text-gray-400 mt-1 truncate">{dept.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${dept.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                          }`}>
                          {dept.isActive ? 'Active' : 'Inactive'}
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStatus(dept.id);
                          }}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 ${dept.isActive
                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            }`}
                        >
                          <CheckCircleIcon className="w-4 h-4" />
                          {dept.isActive ? 'Deactivate' : 'Activate'}
                        </button>

                        <div className="text-gray-400">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {!loading && totalDepartments > itemsPerPage && (
              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-2 rounded-lg transition-all ${currentPage === page
                        ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                        : 'bg-white/5 hover:bg-white/10 text-gray-400'
                        }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  Next
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Users View */
          <>
            {/* Tabs */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
              <div className="flex flex-wrap gap-2 mb-6">
                {userTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 flex items-center gap-2 ${activeTab === tab.id
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                      }`}
                  >
                    <span className="text-lg">{tab.icon}</span>
                    <span>{tab.label}</span>
                    <span className="px-2 py-1 bg-white/20 rounded-full text-xs">
                      {getUserCountByRole(tab.id)}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="max-w-md">
                <label className="block text-sm font-medium text-gray-300 mb-2">Search {userTabs.find(t => t.id === activeTab)?.label}</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {/* Users List */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-3">
                  <div className={`w-10 h-10 bg-gradient-to-r ${getRoleColor(activeTab)} rounded-lg flex items-center justify-center animate-scale-pulse`}>
                    <span className="text-xl">{userTabs.find(t => t.id === activeTab)?.icon}</span>
                  </div>
                  <span className="gradient-text">{userTabs.find(t => t.id === activeTab)?.label} ({departmentUsers.filter(user =>
                    user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    user.email.toLowerCase().includes(searchTerm.toLowerCase())
                  ).length})</span>
                </h3>
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-400">Loading users...</p>
                </div>
              ) : departmentUsers.filter(user =>
                user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase())
              ).length === 0 ? (
                <div className="text-center py-12">
                  <div className={`w-16 h-16 bg-gradient-to-r ${getRoleColor(activeTab)} bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4`}>
                    <span className="text-3xl">{userTabs.find(t => t.id === activeTab)?.icon}</span>
                  </div>
                  <p className="text-gray-400 mb-4">No {userTabs.find(t => t.id === activeTab)?.label.toLowerCase()} found in this department</p>
                  {searchTerm && (
                    <p className="text-gray-500 text-sm">Try adjusting your search terms</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {departmentUsers.filter(user =>
                    user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    user.email.toLowerCase().includes(searchTerm.toLowerCase())
                  ).map((user, i) => (
                    <div
                      key={user.id}
                      className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                      style={{ animationDelay: `${i * 0.02}s` }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`w-12 h-12 bg-gradient-to-r ${getRoleColor(user.role)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                            <span className="text-xl">{userTabs.find(t => t.id === user.role)?.icon || '👤'}</span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-1">
                              <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{user.fullname}</h4>
                              <span className={`px-2 py-1 rounded-md text-xs font-medium bg-gradient-to-r ${getRoleColor(user.role)} text-white`}>
                                {getRoleDisplayName(user.role)}
                              </span>
                            </div>

                            <div className="flex items-center gap-6 text-sm text-gray-400">
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span className="truncate">{user.email}</span>
                              </div>

                              {user.mobileNumber && (
                                <div className="flex items-center gap-1">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                  </svg>
                                  <span>{user.mobileNumber}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 flex-shrink-0">
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium ${user.isApproved
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-yellow-500/20 text-yellow-400'
                              }`}>
                              {user.isApproved ? 'Approved' : 'Pending'}
                            </span>
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium ${user.isActive
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-red-500/20 text-red-400'
                              }`}>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>

                          <button
                            onClick={() => handleToggleUserStatus(user.id, user.isActive)}
                            disabled={actionLoading === user.id}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 disabled:opacity-50 ${user.isActive
                              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                              : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                              }`}
                          >
                            {actionLoading === user.id ? (
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <CheckCircleIcon className="w-4 h-4" />
                            )}
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </>

  );
};

export default CollegeDepartments;
