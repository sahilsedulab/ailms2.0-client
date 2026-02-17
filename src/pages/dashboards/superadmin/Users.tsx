import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { getAllUsers, activateUser, deactivateUser } from '../../../api/userApi';
import type { User } from '../../../api/userApi';
import { Button } from "@/components/ui/button";
import { RefreshCw, Loader2 } from "lucide-react";
import { formatNumber } from '@/utils/numberUtils';
import StatusFilter from '../../../components/StatusFilter';

const Users = () => {
  const location = useLocation();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [activeTab, setActiveTab] = useState<string>('student');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const tabs = [
    { id: 'student', label: 'Students', icon: '🎓' },
    { id: 'faculty', label: 'Faculty', icon: '👨‍🏫' },
    { id: 'university_admin', label: 'University Admin', icon: '🏛️' },
    { id: 'college_admin', label: 'College Admin', icon: '🏫' },
    { id: 'hod', label: 'HOD', icon: '👔' },
    { id: 'parent', label: 'Parents', icon: '👨‍👩‍👧‍👦' }
  ];

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle navigation state to set active tab
  useEffect(() => {
    if (location.state && (location.state as any).activeTab) {
      setActiveTab((location.state as any).activeTab);
    }
  }, [location.state]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const result = await getAllUsers();
      if (result.success && result.data) {
        setUsers(result.data);
      } else {
        setToast({ message: result.error || 'Failed to fetch users', type: 'error' });
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setToast({ message: 'Failed to fetch users', type: 'error' });
    }
    setLoading(false);
  };

  const handleToggleUserStatus = async (userId: string, isActive: boolean) => {
    setActionLoading(userId);

    try {
      const result = isActive
        ? await deactivateUser(userId)
        : await activateUser(userId);

      if (result.success) {
        setToast({
          message: result.message || `User ${isActive ? 'deactivated' : 'activated'} successfully!`,
          type: 'success'
        });
        fetchUsers(); // Refresh the data to get updated counts
      } else {
        setToast({ message: result.error || 'Failed to update user status', type: 'error' });
      }
    } catch (error) {
      console.error('Error toggling user status:', error);
      setToast({ message: 'Failed to update user status', type: 'error' });
    }

    setActionLoading(null);
  };


  const getRoleColor = (role: string) => {
    const colors = {
      super_admin: 'from-red-500 to-pink-500',
      university_admin: 'from-purple-500 to-indigo-500',
      college_admin: 'from-blue-500 to-cyan-500',
      hod: 'from-green-500 to-emerald-500',
      teacher: 'from-yellow-500 to-orange-500',
      student: 'from-gray-500 to-slate-500',
      parent: 'from-teal-500 to-cyan-500'
    };
    return colors[role as keyof typeof colors] || 'from-gray-500 to-slate-500';
  };

  const getRoleDisplayName = (role: string) => {
    const names = {
      super_admin: 'Super Admin',
      university_admin: 'University Admin',
      college_admin: 'College Admin',
      hod: 'HOD',
      teacher: 'Teacher',
      student: 'Student',
      parent: 'Parent'
    };
    return names[role as keyof typeof names] || role;
  };

  const getStatusCounts = () => {
    const roleUsers = users.filter(user => user.role === activeTab);
    return {
      active: roleUsers.filter(u => u.isActive).length,
      inactive: roleUsers.filter(u => !u.isActive).length,
      total: roleUsers.length
    };
  };

  const statusCounts = getStatusCounts();

  const filteredUsers = users.filter(user => {
    const matchesRole = user.role === activeTab;
    const matchesSearch = user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());

    // Apply status filter
    let matchesStatus = true;
    if (statusFilter === 'active') {
      matchesStatus = user.isActive;
    } else if (statusFilter === 'inactive') {
      matchesStatus = !user.isActive;
    }

    return matchesRole && matchesSearch && matchesStatus;
  });

  const getUserCountByRole = (role: string) => {
    return users.filter(user => user.role === role).length;
  };

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">Users Management</h2>
            <p className="text-gray-400">Manage all users in the system</p>
          </div>
          <Button
            onClick={fetchUsers}
            className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 animate-bounce-in"
          >
            <RefreshCw className="w-5 h-5 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Tabs */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
          <div className="flex flex-wrap gap-2 mb-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 flex items-center gap-2 ${activeTab === tab.id
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 !text-white shadow-lg'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span>{tab.label}</span>
                <span className="px-2 py-1 bg-white/20 rounded-full text-xs">
                  {formatNumber(getUserCountByRole(tab.id))}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="max-w-md mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">Search {tabs.find(t => t.id === activeTab)?.label}</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Filter by Status</h3>
            <StatusFilter
              value={statusFilter}
              onChange={setStatusFilter}
              activeCount={statusCounts.active}
              inactiveCount={statusCounts.inactive}
              totalCount={statusCounts.total}
            />
          </div>
        </div>

        {/* Users List */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className={`w-10 h-10 bg-gradient-to-r ${getRoleColor(activeTab)} rounded-lg flex items-center justify-center animate-scale-pulse`}>
                <span className="text-xl">{tabs.find(t => t.id === activeTab)?.icon}</span>
              </div>
              <span className="gradient-text">{tabs.find(t => t.id === activeTab)?.label} ({formatNumber(filteredUsers.length)})</span>
            </h3>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading users...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <div className={`w-16 h-16 bg-gradient-to-r ${getRoleColor(activeTab)} bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4`}>
                <span className="text-3xl">{tabs.find(t => t.id === activeTab)?.icon}</span>
              </div>
              <p className="text-gray-400 mb-4">No {tabs.find(t => t.id === activeTab)?.label.toLowerCase()} found</p>
              {searchTerm && (
                <p className="text-gray-500 text-sm">Try adjusting your search terms</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((user, i) => (
                <div
                  key={user.id}
                  className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
                  style={{ animationDelay: `${i * 0.02}s` }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-12 h-12 bg-gradient-to-r ${getRoleColor(user.role)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <span className="text-xl">{tabs.find(t => t.id === user.role)?.icon || '👤'}</span>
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
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${user.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                          }`}>
                          Status: {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <Button
                        onClick={() => handleToggleUserStatus(user.id, user.isActive)}
                        disabled={actionLoading === user.id}
                        variant={user.isActive ? "destructive" : "default"}
                        size="sm"
                        className={user.isActive ? "!text-white" : "bg-green-600 hover:bg-green-700 !text-white"}
                      >
                        {actionLoading === user.id ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircleIcon className="w-4 h-4 mr-2" />
                        )}
                        {user.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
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

export default Users;
