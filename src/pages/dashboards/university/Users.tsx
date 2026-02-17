import { useState, useEffect } from 'react';
import { getUsersByRole, activateUser, deactivateUser } from '../../../api/userApi';
import type { User } from '../../../api/userApi';
import { getAllColleges, type College } from '../../../api/organizationApi';
import { CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import { Button } from "@/components/ui/button";
import { RefreshCw, Loader2 } from "lucide-react";
import StatusFilter from '../../../components/StatusFilter';

const UniversityUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const universityId = localStorage.getItem('university_id') || '';

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch both users and colleges in parallel
      const [usersResult, collegesData] = await Promise.all([
        getUsersByRole('college_admin'),
        getAllColleges()
      ]);

      if (usersResult.success && usersResult.data) {
        const filteredUsers = usersResult.data.filter(user => user.universityId === universityId);
        setUsers(filteredUsers);
      } else {
        setToast({ message: usersResult.error || 'Failed to fetch college admins', type: 'error' });
      }

      setColleges(collegesData);
    } catch (error) {
      console.error('Error fetching data:', error);
      setToast({ message: 'Failed to fetch data', type: 'error' });
    }
    setLoading(false);
  };

  const fetchUsers = async () => {
    // Keep the original fetchUsers function for the refresh button
    await fetchData();
  };

  // Helper function to get college name by collegeId
  const getCollegeName = (collegeId?: string) => {
    if (!collegeId) return 'No College Assigned';
    const college = colleges.find(c => c.id === collegeId);
    return college ? college.name : 'Unknown College';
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
        fetchData(); // Refresh the data to get updated counts
      } else {
        setToast({ message: result.error || 'Failed to update user status', type: 'error' });
      }
    } catch (error) {
      console.error('Error toggling user status:', error);
      setToast({ message: 'Failed to update user status', type: 'error' });
    }

    setActionLoading(null);
  };

  const getRoleColor = () => {
    return 'from-blue-500 to-cyan-500'; // College Admin color
  };

  const getRoleDisplayName = () => {
    return 'College Admin';
  };

  const getStatusCounts = () => {
    return {
      active: users.filter(u => u.isActive).length,
      inactive: users.filter(u => !u.isActive).length,
      total: users.length
    };
  };

  const statusCounts = getStatusCounts();

  const filteredUsers = users.filter(user => {
    const collegeName = getCollegeName(user.collegeId);
    const matchesSearch = user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      collegeName.toLowerCase().includes(searchTerm.toLowerCase());

    // Apply status filter
    let matchesStatus = true;
    if (statusFilter === 'active') {
      matchesStatus = user.isActive;
    } else if (statusFilter === 'inactive') {
      matchesStatus = !user.isActive;
    }

    return matchesSearch && matchesStatus;
  });

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">College Admins</h2>
            <p className="text-gray-400">Manage college administrators in your university</p>
          </div>
          <Button
            onClick={fetchUsers}
            className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 animate-bounce-in"
          >
            <RefreshCw className="w-5 h-5 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Search and Status Filter */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
          <div className="max-w-md mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">Search College Admins</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, or college..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
            />
          </div>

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
              <div className={`w-10 h-10 bg-gradient-to-r ${getRoleColor()} rounded-lg flex items-center justify-center animate-scale-pulse`}>
                <span className="text-xl">🏫</span>
              </div>
              <span className="gradient-text">College Admins ({filteredUsers.length})</span>
            </h3>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading users...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <div className={`w-16 h-16 bg-gradient-to-r ${getRoleColor()} bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4`}>
                <span className="text-3xl">🏫</span>
              </div>
              <p className="text-gray-400 mb-4">No college admins found</p>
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
                      <div className={`w-12 h-12 bg-gradient-to-r ${getRoleColor()} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <span className="text-xl">🏫</span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{user.fullname}</h4>
                          <span className={`px-2 py-1 rounded-md text-xs font-medium bg-gradient-to-r ${getRoleColor()} text-white`}>
                            {getRoleDisplayName()}
                          </span>
                        </div>

                        <div className="flex items-center gap-6 text-sm text-gray-400">
                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <span className="truncate">{user.email}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                            <span className="truncate font-medium text-cyan-400">{getCollegeName(user.collegeId)}</span>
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
                        className={user.isActive ? "text-white hover:text-white" : "bg-green-600 hover:bg-green-700 text-white hover:text-white"}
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

export default UniversityUsers;