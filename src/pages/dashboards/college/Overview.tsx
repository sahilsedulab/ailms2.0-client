import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPendingApprovals, approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { getDepartmentsByCollege, toggleDepartmentStatus, createDepartment } from '../../../api/organizationApi';
import { getUsersByRole } from '../../../api/userApi';
import { 
  DepartmentIcon, StudentIcon, FacultyIcon, PendingIcon,
  ChartIcon, BarChartIcon, CheckCircleIcon
} from '../../../components/icons/DashboardIcons';
import { Toast } from "../../../components/Toast";
import { FloatingParticles } from '../../../components/FloatingParticles';
import { formatNumber } from '@/utils/numberUtils';

const CollegeOverview = () => {
  const navigate = useNavigate();
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; } | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: ''
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [stats, setStats] = useState({
    departments: 0,
    students: 0,
    faculty: 0,
    pendingApprovals: 0
  });

  const collegeId = localStorage.getItem('college_id') || '';
  const universityId = localStorage.getItem('university_id') || '';
  const collegeName = localStorage.getItem('college_name') || '';

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchPendingApprovals(),
      fetchDepartments(),
      fetchUsersData()
    ]);
    setLoading(false);
  };

  const fetchPendingApprovals = async () => {
    const result = await getPendingApprovals();
    if (result.success && result.data) {
      const approvals = (result.data as any).pendingApprovals || result.data;
      setPendingApprovals(Array.isArray(approvals) ? approvals : []);
      setStats(prev => ({ ...prev, pendingApprovals: result.data?.length || 0 }));
    }
  };

  const fetchUsersData = async () => {
    try {
      const [studentsRes, facultyRes] = await Promise.all([
        getUsersByRole('student'),
        getUsersByRole('faculty'),
      ]);

      const students = studentsRes.data?.filter(s => s.collegeId === collegeId) || [];
      const faculty = facultyRes.data?.filter(f => f.collegeId === collegeId) || [];

      setStats(prev => ({
        ...prev,
        students: students.length,
        faculty: faculty.length
      }));
    } catch (error) {
      console.error('Error fetching users data:', error);
    }
  };

  const fetchDepartments = async () => {
    try {
      const result = await getDepartmentsByCollege(collegeId);
      setDepartments(result.departments);
      setStats(prev => ({ ...prev, departments: result.departments.length }));
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const handleApprove = async (userId: string) => {
    const result = await approveUser(userId);
    if (result.success) {
      fetchPendingApprovals();
    }
  };

  const handleReject = async (userId: string) => {
    const result = await rejectUser(userId);
    if (result.success) {
      fetchPendingApprovals();
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);

    const result = await createDepartment({
      ...formData,
      universityId,
      collegeId
    });

    if (result.success) {
      setSuccessMessage('Department created successfully!');
      setToast({ message: "Department created successfully!", type: "success" });
      setShowCreateModal(false);
      setFormData({ code: '', name: '', description: '' });
      fetchDepartments();
    } else {
        setToast({
          message: result.error || "Failed to create department",
          type: "error",
        });      setShowSuccessModal(true);
    }
    setCreateLoading(false);
  };

  const handleToggleDepartmentStatus = async (deptId: string) => {
    const result = await toggleDepartmentStatus(deptId);
    if (result.success) {
      fetchDepartments();
    }
  };

  return (
    <>
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">Success!</h3>
            <p className="text-gray-300 mb-6">{successMessage}</p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Create Department Modal */}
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
                  onChange={(e) => setFormData({...formData, code: e.target.value})}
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
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Computer Science"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                  placeholder="Department description"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {createLoading ? 'Creating...' : 'Create Department'}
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
        
        {/* Header with Create Button */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">{collegeName} Dashboard</h2>
            <p className="text-gray-400">Manage your college and departments</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-fade-in group"
          >
            <svg className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Department
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          {[
            { title: 'Total Departments', value: formatNumber(stats.departments), Icon: DepartmentIcon, gradient: 'from-blue-500 to-cyan-500', change: '+1 this month', onClick: () => navigate('/dashboard/departments') },
            { title: 'Total Students', value: formatNumber(stats.students), Icon: StudentIcon, gradient: 'from-purple-500 to-pink-500', change: '+45 this month', onClick: () => navigate('/dashboard/departments') },
            { title: 'Total Faculty', value: formatNumber(stats.faculty), Icon: FacultyIcon, gradient: 'from-orange-500 to-red-500', change: '+5 this month', onClick: () => navigate('/dashboard/departments') },
            { title: 'Pending Approvals', value: formatNumber(stats.pendingApprovals), Icon: PendingIcon, gradient: 'from-yellow-500 to-orange-500', change: 'Needs attention', onClick: () => navigate('/dashboard/approvals') },
          ].map((stat, index) => (
            <div
              key={stat.title}
              onClick={stat.onClick}
              className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-fade-in cursor-pointer"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                    <stat.Icon className="w-7 h-7 text-white" />
                  </div>
                  <ChartIcon className="w-6 h-6 text-gray-600 group-hover:text-purple-400 transition-colors duration-300 animate-pulse" />
                </div>
                <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
                <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
                  {loading ? '...' : stat.value}
                </p>
                <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">{stat.change}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-6 relative z-10">
          {/* Student Distribution */}
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade particle-bg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <BarChartIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Student Distribution</span>
            </h3>
            <div className="h-64 flex items-end justify-between gap-2">
              {departments.slice(0, 5).map((dept, i) => {
                const height = 100 - i * 15;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="text-xs text-gray-400 font-semibold">{Math.floor(height * 3)}</div>
                    <div
                      className="w-full bg-gradient-to-t from-purple-600 to-cyan-600 rounded-t-lg hover:from-purple-500 hover:to-cyan-500 transition-all duration-300 animate-growUp"
                      style={{ height: `${height}%`, animationDelay: `${i * 0.1}s` }}
                    ></div>
                    <span className="text-xs text-gray-500 truncate w-full text-center">{dept.code}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <CheckCircleIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Pending HOD Approvals ({pendingApprovals.length})</span>
            </h3>
            <button
              onClick={fetchPendingApprovals}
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
              {pendingApprovals.slice(0, 3).map((user, i) => (
                <div
                  key={user.id}
                  className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all animate-slideInUp"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center font-bold text-lg">
                        {user.fullname.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-semibold text-white">{user.fullname}</h4>
                        <p className="text-sm text-gray-400">{user.email}</p>
                        <span className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-lg mt-1 inline-block">
                          {user.role.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleApprove(user.id)}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-xl transition-all"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(user.id)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-xl transition-all"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Departments Management */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <DepartmentIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">My Departments ({departments.length})</span>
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

          {departments.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <DepartmentIcon className="w-8 h-8 text-blue-400" />
              </div>
              <p className="text-gray-400 mb-4">No departments found</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
              >
                Create Your First Department
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {departments.map((dept, i) => (
                <div
                  key={dept.id}
                  className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-semibold text-white mb-1">{dept.name}</h4>
                      <p className="text-xs text-gray-400">Code: {dept.code}</p>
                      {dept.description && (
                        <p className="text-xs text-gray-500 mt-1">{dept.description}</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleDepartmentStatus(dept.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-all duration-300 ${
                        dept.isActive
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                      }`}
                    >
                      {dept.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
};

export default CollegeOverview;
