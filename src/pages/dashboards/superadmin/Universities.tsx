import { useState, useEffect } from 'react';
import { 
  UniversityIcon, CollegeIcon, CheckCircleIcon
} from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';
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
import { Button } from "@/components/ui/button";
import StatusFilter from '../../../components/StatusFilter';

const Universities = () => {
  const [universities, setUniversities] = useState<any[]>([]);
  const [colleges, setColleges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage] = useState(''); // Removed setSuccessMessage as it's unused
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [currentView, setCurrentView] = useState<'universities' | 'colleges'>('universities');
  const [selectedUniversity, setSelectedUniversity] = useState<any>(null);
  const [universityColleges, setUniversityColleges] = useState<any[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [universityToToggle, setUniversityToToggle] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    address: '',
    contactEmail: '',
    contactPhone: ''
  });

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { getUniversities, getAllColleges } = await import('../../../api/organizationApi');
      const [universitiesData, collegesData] = await Promise.all([
        getUniversities(),
        getAllColleges()
      ]);
      
      console.log('Universities:', universitiesData);
      console.log('Colleges:', collegesData);
      
      setUniversities(universitiesData);
      setColleges(collegesData);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setLoading(false);
  };

  const handleCreateUniversity = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);

    const { createUniversity } = await import('../../../api/organizationApi');
    const result = await createUniversity(formData);

    if (result.success) {
    setToast({ message: "University created successfully", type: "success" });
      setShowCreateModal(false);
      setFormData({
        code: '',
        name: '',
        address: '',
        contactEmail: '',
        contactPhone: ''
      });
      fetchData();
    } else {
       setToast({ message: "Failed to create university", type: "error" });
      setShowSuccessModal(true);
    }

    setCreateLoading(false);
  };

  const handleToggleStatus = async (universityId: string) => {
    const { toggleUniversityStatus } = await import('../../../api/organizationApi');
    const result = await toggleUniversityStatus(universityId);
    if (result.success) {
      setToast({ message: 'University status updated successfully!', type: 'success' });
      fetchData();
    } else {
      setToast({ message: result.error || 'Failed to toggle status', type: 'error' });
    }
    setShowConfirmModal(false);
    setUniversityToToggle(null);
  };

  const handleToggleClick = (university: any, e: React.MouseEvent) => {
    e.stopPropagation();
    // If university is active, show confirmation modal
    if (university.isActive) {
      setUniversityToToggle(university);
      setShowConfirmModal(true);
    } else {
      // If inactive, toggle directly to active
      handleToggleStatus(university.id);
    }
  };

  const handleUniversityClick = async (university: any) => {
    setSelectedUniversity(university);
    setLoading(true);
    try {
      const { getCollegesByUniversity } = await import('../../../api/organizationApi');
      const collegesData = await getCollegesByUniversity(university.id);
      setUniversityColleges(collegesData);
      setCurrentView('colleges');
    } catch (error) {
      console.error('Error fetching colleges:', error);
      setToast({ message: 'Failed to load colleges', type: 'error' });
    }
    setLoading(false);
  };

  const handleBackToUniversities = () => {
    setCurrentView('universities');
    setSelectedUniversity(null);
    setUniversityColleges([]);
    setSearchTerm(''); // Clear search when going back to universities
  };

  const getStatusCounts = () => {
    return {
      active: universities.filter(u => u.isActive === true || u.isActive === 1 || u.isActive).length,
      inactive: universities.filter(u => u.isActive === false || u.isActive === 0 || !u.isActive).length,
      total: universities.length
    };
  };

  const statusCounts = getStatusCounts();

  // Filter universities based on search term and status
  const filteredUniversities = universities.filter(university => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = (university.name || '').toLowerCase().includes(searchLower) ||
                         (university.code || '').toLowerCase().includes(searchLower) ||
                         (university.contactEmail || '').toLowerCase().includes(searchLower) ||
                         (university.address || '').toLowerCase().includes(searchLower);
    
    // Apply status filter
    let matchesStatus = true;
    if (statusFilter === 'active') {
      matchesStatus = university.isActive === true || university.isActive === 1 || university.isActive;
    } else if (statusFilter === 'inactive') {
      matchesStatus = university.isActive === false || university.isActive === 0 || !university.isActive;
    }
    
    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredUniversities.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedUniversities = filteredUniversities.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Deactivation</AlertDialogTitle>
            <AlertDialogDescription>
              {universityToToggle && (
                <>
                  Are you sure you want to deactivate <strong>{universityToToggle.name}</strong>?
                  <span className="block mt-2 text-yellow-600 dark:text-yellow-500">
                    This will hide the university from the active system and may affect all associated colleges and users.
                  </span>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setUniversityToToggle(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => universityToToggle && handleToggleStatus(universityToToggle.id)}
              className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white hover:text-white"
            >
              Deactivate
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

      {/* Create University Modal */}
     {showCreateModal && (
  <div className="fixed inset-0 bg-black/50 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black 
                    border border-gray-200 dark:border-gray-800 
                    rounded-2xl p-8 max-w-md w-full shadow-2xl">
      
      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Create New University
      </h3>

      <form onSubmit={handleCreateUniversity} className="space-y-4">
        
        {/* University Code */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            University Code *
          </label>
          <input
            type="text"
            required
            value={formData.code}
            onChange={(e) => setFormData({...formData, code: e.target.value})}
            className="w-full px-4 py-2 
                       bg-gray-100 dark:bg-white/5
                       border border-gray-300 dark:border-white/10
                       rounded-xl 
                       text-gray-900 dark:text-white
                       placeholder-gray-500 dark:placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="e.g., STAN"
          />
        </div>

        {/* University Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            University Name *
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="w-full px-4 py-2 
                       bg-gray-100 dark:bg-white/5
                       border border-gray-300 dark:border-white/10
                       rounded-xl 
                       text-gray-900 dark:text-white
                       placeholder-gray-500 dark:placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="e.g., Stanford University"
          />
        </div>

        {/* Address */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address
          </label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData({...formData, address: e.target.value})}
            className="w-full px-4 py-2 
                       bg-gray-100 dark:bg-white/5
                       border border-gray-300 dark:border-white/10
                       rounded-xl 
                       text-gray-900 dark:text-white
                       placeholder-gray-500 dark:placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="University address"
          />
        </div>

        {/* Contact Email */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Contact Email
          </label>
          <input
            type="email"
            value={formData.contactEmail}
            onChange={(e) => setFormData({...formData, contactEmail: e.target.value})}
            className="w-full px-4 py-2 
                       bg-gray-100 dark:bg-white/5
                       border border-gray-300 dark:border-white/10
                       rounded-xl 
                       text-gray-900 dark:text-white
                       placeholder-gray-500 dark:placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="contact@university.edu"
          />
        </div>

        {/* Contact Phone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Contact Phone
          </label>
          <input
            type="tel"
            value={formData.contactPhone}
            onChange={(e) => setFormData({...formData, contactPhone: e.target.value})}
            className="w-full px-4 py-2 
                       bg-gray-100 dark:bg-white/5
                       border border-gray-300 dark:border-white/10
                       rounded-xl 
                       text-gray-900 dark:text-white
                       placeholder-gray-500 dark:placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="+1234567890"
          />
        </div>

        <div className="flex gap-3 mt-6">
          <Button
            type="submit"
            disabled={createLoading}
            className="flex-1 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 disabled:opacity-50"
          >
            {createLoading ? 'Creating...' : 'Create University'}
          </Button>

          <Button
            type="button"
            onClick={() => setShowCreateModal(false)}
            variant="outline"
            className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-white"
          >
            Cancel
          </Button>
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
            {currentView === 'universities' ? (
              <>
                <h2 className="text-4xl font-bold gradient-text mb-2">Universities Management</h2>
                <p className="text-gray-400">Manage all universities in the system</p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-2">
                  <Button
                    onClick={handleBackToUniversities}
                    variant="outline"
                    size="icon"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </Button>
                  <h2 className="text-4xl font-bold gradient-text">Colleges in {selectedUniversity?.name}</h2>
                </div>
                <p className="text-gray-400">Manage colleges under {selectedUniversity?.name}</p>
              </>
            )}
          </div>
          {currentView === 'universities' && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 animate-bounce-in"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create University
            </Button>
          )}
        </div>

        {/* Content Area */}
        {currentView === 'universities' ? (
          /* Universities List */
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                  <UniversityIcon className="w-6 h-6 text-white" />
                </div>
                <span className="gradient-text">All Universities ({filteredUniversities.length})</span>
              </h3>
              <Button
                onClick={fetchData}
                variant="outline"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </Button>
            </div>

            {/* Search */}
            <div className="max-w-md mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">Search Universities</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, code, email, or address..."
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
              />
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
                <p className="text-gray-400">Loading universities...</p>
              </div>
            ) : filteredUniversities.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UniversityIcon className="w-8 h-8 text-indigo-400" />
                </div>
                {searchTerm ? (
                  <>
                    <p className="text-gray-400 mb-4">No universities found matching "{searchTerm}"</p>
                    <p className="text-gray-500 text-sm">Try adjusting your search terms</p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-400 mb-4">No universities found</p>
                    <Button
                      onClick={() => setShowCreateModal(true)}
                      className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90"
                    >
                      Create Your First University
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedUniversities.map((university, i) => (
                  <div
                    key={university.id}
                    onClick={() => handleUniversityClick(university)}
                    className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group cursor-pointer hover:bg-white/5"
                    style={{ animationDelay: `${i * 0.02}s` }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <UniversityIcon className="w-6 h-6 text-white" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="font-semibold text-white group-hover:gradient-text transition-all text-lg">{university.name}</h4>
                            <span className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded-md text-xs font-medium">
                              {university.code}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-6 text-sm text-gray-400">
                            {university.contactEmail && (
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span className="truncate">{university.contactEmail}</span>
                              </div>
                            )}
                            
                            {university.contactPhone && (
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                <span>{university.contactPhone}</span>
                              </div>
                            )}
                            
                            <div className="flex items-center gap-1">
                              <CollegeIcon className="w-4 h-4" />
                              <span>{colleges.filter(c => c.universityId === university.id).length} colleges</span>
                            </div>
                          </div>
                          
                          {university.address && (
                            <p className="text-sm text-gray-500 mt-1 truncate">{university.address}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          university.isActive
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {university.isActive ? 'Active' : 'Inactive'}
                        </span>
                        
                        <Button
                          onClick={(e) => handleToggleClick(university, e)}
                          variant={university.isActive ? "destructive" : "default"}
                          size="sm"
                          className={university.isActive ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 hover:text-red-400" : "bg-green-500/20 text-green-400 hover:bg-green-500/30 hover:text-green-400"}
                        >
                          <CheckCircleIcon className="w-4 h-4 mr-2" />
                          {university.isActive ? 'Deactivate' : 'Activate'}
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
            {!loading && filteredUniversities.length > itemsPerPage && (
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
                        className={`px-3 py-2 rounded-lg transition-all ${
                          currentPage === pageNum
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
          /* Colleges List */
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                  <CollegeIcon className="w-6 h-6 text-white" />
                </div>
                <span className="gradient-text">Colleges ({universityColleges.length})</span>
              </h3>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400">Loading colleges...</p>
              </div>
            ) : universityColleges.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CollegeIcon className="w-8 h-8 text-blue-400" />
                </div>
                <p className="text-gray-400 mb-4">No colleges found in this university</p>
              </div>
            ) : (
              <div className="space-y-3">
                {universityColleges.map((college, i) => (
                  <div
                    key={college.id}
                    className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in group hover:bg-white/5"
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
                        <div className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
                          college.isActive
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          <CheckCircleIcon className="w-4 h-4" />
                          {college.isActive ? 'Active' : 'Inactive'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default Universities;
