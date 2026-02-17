import { useEffect, useState } from 'react';
import { getCollegesByUniversity, toggleCollegeStatus, createCollege } from '../../../api/organizationApi';
import type { College } from '../../../api/organizationApi';
import { CollegeIcon, CheckCircleIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
import StatusFilter from '../../../components/StatusFilter';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, RefreshCw, ArrowLeft } from "lucide-react";
import { useTheme } from '../../../contexts/ThemeContext';

const UniversityColleges = () => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [currentView, setCurrentView] = useState<'colleges' | 'users'>('colleges');
  const [selectedCollege, setSelectedCollege] = useState<College | null>(null);
  const [collegeUsers, setCollegeUsers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>('hod');
  const [searchTerm, setSearchTerm] = useState('');
  const [collegeSearchTerm, setCollegeSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [createLoading, setCreateLoading] = useState(false);
  const { isDarkMode } = useTheme();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [collegeToToggle, setCollegeToToggle] = useState<{ id: string; name: string; isActive: boolean } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    address: '',
    contactEmail: '',
    contactPhone: ''
  });
  const universityId = localStorage.getItem('university_id') || '';

  // User tabs for different roles - using 'faculty' to match backend expectations
  const userTabs = [
    { id: 'hod', label: 'HODs', icon: '👔' },
    { id: 'faculty', label: 'Faculty', icon: '👨‍🏫' },
    { id: 'student', label: 'Students', icon: '🎓' }
  ];

  useEffect(() => {
    fetchColleges();
  }, []);

  useEffect(() => {
    if (currentView === 'users' && selectedCollege) {
      fetchCollegeUsers(selectedCollege.id);
    }
  }, [activeTab]);

  const fetchColleges = async () => {
    setLoading(true);
    const data = await getCollegesByUniversity(universityId);
    setColleges(data);
    setLoading(false);
  };

  const handleToggleStatus = async (collegeId: string) => {
    const result = await toggleCollegeStatus(collegeId);
    if (result.success) {
      setToast({ message: 'College status updated successfully!', type: 'success' });
      fetchColleges();
    } else {
      setToast({ message: result.error || 'Failed to toggle status', type: 'error' });
    }
    setShowConfirmDialog(false);
    setCollegeToToggle(null);
  };

  const handleToggleClick = (college: College) => {
    setCollegeToToggle({ id: college.id, name: college.name, isActive: college.isActive });
    setShowConfirmDialog(true);
  };

  const handleCreateCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);

    // Debug logging
    console.log('Form data:', formData);
    console.log('University ID from localStorage:', universityId);
    console.log('Payload being sent:', {
      ...formData,
      universityId
    });

    if (!universityId) {
      setSuccessMessage('University ID is missing. Please log out and log in again.');
      setShowSuccessModal(true);
      setCreateLoading(false);
      return;
    }

    const result = await createCollege({
      ...formData,
      universityId
    });

    if (result.success) {

      setToast({ message: "College created successfully!", type: "success" });
      setShowCreateModal(false);
      setFormData({ code: '', name: '', address: '', contactEmail: '', contactPhone: '' });
      fetchColleges();
    } else {
      setToast({
        message: result.error || "Failed to create college",
        type: "error",
      });
    }

    setCreateLoading(false);
  };

  const handleCollegeClick = async (college: College) => {
    setSelectedCollege(college);
    setCurrentView('users');
    await fetchCollegeUsers(college.id);
  };

  const fetchCollegeUsers = async (collegeId: string) => {
    setLoading(true);
    try {
      console.log(`Fetching users for role: ${activeTab}, collegeId: ${collegeId}`);
      const { getUsersByRole } = await import('../../../api/userApi');
      const result = await getUsersByRole(activeTab);

      console.log(`API response for role ${activeTab}:`, result);

      if (result.success && result.data) {
        const filteredUsers = result.data.filter(user => user.collegeId === collegeId);
        console.log(`Filtered users for college ${collegeId}:`, filteredUsers);
        setCollegeUsers(filteredUsers);
      } else {
        console.error(`Failed to fetch ${activeTab} users:`, result.error);
        setToast({ message: result.error || `Failed to fetch ${userTabs.find(t => t.id === activeTab)?.label}`, type: 'error' });
      }
    } catch (error) {
      console.error(`Error fetching ${activeTab}:`, error);
      setToast({ message: `Failed to fetch ${userTabs.find(t => t.id === activeTab)?.label}`, type: 'error' });
    }
    setLoading(false);
  };

  const handleBackToColleges = () => {
    setCurrentView('colleges');
    setSelectedCollege(null);
    setCollegeUsers([]);
    setSearchTerm('');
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
    return role === activeTab ? collegeUsers.length : 0;
  };

  // Filter colleges by search and status
  const filteredColleges = colleges.filter(college => {
    // Apply search filter
    const matchesSearch = !collegeSearchTerm ||
      college.name.toLowerCase().includes(collegeSearchTerm.toLowerCase()) ||
      college.code.toLowerCase().includes(collegeSearchTerm.toLowerCase()) ||
      (college.contactEmail && college.contactEmail.toLowerCase().includes(collegeSearchTerm.toLowerCase())) ||
      (college.address && college.address.toLowerCase().includes(collegeSearchTerm.toLowerCase()));

    // Apply status filter
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && college.isActive) ||
      (statusFilter === 'inactive' && !college.isActive);

    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredColleges.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedColleges = filteredColleges.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [collegeSearchTerm, statusFilter]);

  const getStatusCounts = () => {
    return {
      active: colleges.filter(c => c.isActive).length,
      inactive: colleges.filter(c => !c.isActive).length,
      total: colleges.length
    };
  };

  const statusCounts = getStatusCounts();

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {collegeToToggle && (
                <>
                  Do you want to {collegeToToggle.isActive ? 'deactivate' : 'activate'} <strong>{collegeToToggle.name}</strong>?
                  {collegeToToggle.isActive && (
                    <span className="block mt-2 text-yellow-600 dark:text-yellow-500">
                      Deactivating this college will affect all associated users and data.
                    </span>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCollegeToToggle(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => collegeToToggle && handleToggleStatus(collegeToToggle.id)}
              className={collegeToToggle?.isActive ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
            >
              {collegeToToggle?.isActive ? 'Deactivate' : 'Activate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scaleIn text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">Success!</h3>
            <p className="text-gray-300 mb-6">{successMessage}</p>
            <Button
              onClick={() => setShowSuccessModal(false)}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90"
            >
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Create College Modal */}
      {showCreateModal && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-all duration-300 ${isDarkMode ? "bg-black/80" : "bg-black/40"
            }`}
        >
          <div
            className={`relative w-full max-w-lg transform overflow-hidden rounded-2xl p-8 shadow-2xl transition-all animate-scaleIn border ${isDarkMode
              ? "bg-gradient-to-br from-gray-900 to-black border-gray-800"
              : "bg-white border-gray-100"
              }`}
          >
            {/* Header & Close Button */}
            <div className="flex items-center justify-between mb-8">
              <h3 className={`text-2xl font-bold ${isDarkMode ? "text-white" : "text-gray-900"
                }`}>
                Create New College
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className={`p-2 rounded-lg transition-colors ${isDarkMode
                  ? "text-gray-400 hover:bg-white/10 hover:text-white"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Create New College</DialogTitle>
                  <DialogDescription>
                    Enter the college details below. Click create when you're done.
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleCreateCollege} className="grid gap-4 py-4">

                  {/* College Code & Name */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="code">College Code <span className="text-red-500">*</span></Label>
                      <Input
                        id="code"
                        placeholder="e.g. COE"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="name">College Name <span className="text-red-500">*</span></Label>
                      <Input
                        id="name"
                        placeholder="College of Engineering"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div className="grid gap-2">
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      placeholder="Full physical address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>

                  {/* Contact Details (Grid Layout) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="email">Contact Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="admin@college.edu"
                        value={formData.contactEmail}
                        onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="phone">Contact Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 234 567 890"
                        value={formData.contactPhone}
                        onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      />
                    </div>
                  </div>

                  <DialogFooter className="mt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCreateModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createLoading}
                      className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 transition-opacity"
                    >
                      {createLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {createLoading ? "Creating..." : "Create College"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      )}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            {currentView === 'colleges' ? (
              <>
                <h2 className="text-4xl font-bold gradient-text mb-2">Colleges Management</h2>
                <p className="text-gray-400">Manage all colleges under your university</p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-2">
                  <Button
                    onClick={handleBackToColleges}
                    variant="outline"
                    size="icon"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                  <h2 className="text-4xl font-bold gradient-text">Users in {selectedCollege?.name}</h2>
                </div>
                <p className="text-gray-400">Manage users in {selectedCollege?.name}</p>
              </>
            )}
          </div>
          {currentView === 'colleges' && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 animate-bounce-in"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create College
            </Button>
          )}
        </div>

        {/* Content Area */}
        {currentView === 'colleges' ? (
          /* Colleges List */
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                  <CollegeIcon className="w-6 h-6 text-white" />
                </div>
                <span className="gradient-text">All Colleges ({colleges.length})</span>
              </h3>
              <Button
                onClick={fetchColleges}
                variant="outline"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>

            {/* Search and Filter */}
            <div className="mb-6 space-y-4">
              {/* Search Bar */}
              <div className="max-w-md">
                <label className="block text-sm font-medium text-gray-300 mb-2">Search Colleges</label>
                <input
                  type="text"
                  value={collegeSearchTerm}
                  onChange={(e) => setCollegeSearchTerm(e.target.value)}
                  placeholder="Search by name, code, email, or address..."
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

            {loading ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400">Loading colleges...</p>
              </div>
            ) : filteredColleges.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CollegeIcon className="w-8 h-8 text-blue-400" />
                </div>
                <p className="text-gray-400 mb-4">No colleges found</p>
                {collegeSearchTerm || statusFilter !== 'all' ? (
                  <Button
                    onClick={() => {
                      setCollegeSearchTerm('');
                      setStatusFilter('all');
                    }}
                    variant="outline"
                  >
                    Clear Filters
                  </Button>
                ) : (
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90"
                  >
                    Create Your First College
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedColleges.map((college, i) => (
                  <div
                    key={college.id}
                    onClick={() => handleCollegeClick(college)}
                    className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5 cursor-pointer hover:scale-105"
                    style={{ animationDelay: `${i * 0.02}s` }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <CollegeIcon className="w-6 h-6 text-white" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{college.name}</h4>
                            <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-md text-xs font-medium">
                              {college.code}
                            </span>
                          </div>

                          <div className="flex items-center gap-6 text-sm text-gray-400">
                            {college.contactEmail && (
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span className="truncate">{college.contactEmail}</span>
                              </div>
                            )}

                            {college.contactPhone && (
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                <span>{college.contactPhone}</span>
                              </div>
                            )}
                          </div>

                          {college.address && (
                            <p className="text-sm text-gray-500 mt-1 truncate">{college.address}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${college.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                          }`}>
                          {college.isActive ? 'Active' : 'Inactive'}
                        </span>

                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleClick(college);
                          }}
                          variant={college.isActive ? "destructive" : "default"}
                          size="sm"
                          className={college.isActive ? "bg-red-500/20 text-red-400 hover:bg-red-500/30" : "bg-green-500/20 text-green-400 hover:bg-green-500/30"}
                        >
                          <CheckCircleIcon className="w-4 h-4 mr-2" />
                          {college.isActive ? 'Deactivate' : 'Activate'}
                        </Button>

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
            {!loading && filteredColleges.length > itemsPerPage && (
              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 text-white"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-2 rounded-lg transition-all ${currentPage === pageNum
                          ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                          : 'bg-white/5 hover:bg-white/10 text-gray-400'
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 text-white"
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
                  <span className="gradient-text">{userTabs.find(t => t.id === activeTab)?.label} ({collegeUsers.filter(user =>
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
              ) : collegeUsers.filter(user =>
                user.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase())
              ).length === 0 ? (
                <div className="text-center py-12">
                  <div className={`w-16 h-16 bg-gradient-to-r ${getRoleColor(activeTab)} bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4`}>
                    <span className="text-3xl">{userTabs.find(t => t.id === activeTab)?.icon}</span>
                  </div>
                  <p className="text-gray-400 mb-4">No {userTabs.find(t => t.id === activeTab)?.label.toLowerCase()} found in this college</p>
                  {searchTerm && (
                    <p className="text-gray-500 text-sm">Try adjusting your search terms</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {collegeUsers.filter(user =>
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
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default UniversityColleges;
