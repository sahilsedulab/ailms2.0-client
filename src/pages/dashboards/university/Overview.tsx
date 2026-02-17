import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Plus, RefreshCw } from "lucide-react"
import { getPendingApprovals, approveUser, rejectUser } from '../../../api/approvalApi';
import type { PendingUser } from '../../../api/approvalApi';
import { getCollegesByUniversity, toggleCollegeStatus, createCollege } from '../../../api/organizationApi';
import { 
  CollegeIcon, StudentIcon, FacultyIcon, PendingIcon,
  ChartIcon, TrophyIcon, CheckCircleIcon
} from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { useTheme } from '../../../contexts/ThemeContext';
import { Toast } from '../../../components/Toast';
import { formatNumber } from '@/utils/numberUtils';

const UniversityOverview = () => {
  const navigate = useNavigate();
  const [pendingApprovals, setPendingApprovals] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [colleges, setColleges] = useState<any[]>([]);
  const [showCreateCollegeModal, setShowCreateCollegeModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const {isDarkMode} = useTheme();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [collegeToToggle, setCollegeToToggle] = useState<{ id: string; name: string; isActive: boolean } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info"; } | null>(null);
  const [collegeFormData, setCollegeFormData] = useState({
    code: '',
    name: '',
    address: '',
    contactEmail: '',
    contactPhone: ''
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [stats, setStats] = useState({
    totalColleges: 0,
    totalStudents: 0,
    totalFaculty: 0,
    pendingApprovals: 0
  });
  // const [recentActivity, setRecentActivity] = useState<any[]>([]);

  const universityId = localStorage.getItem('university_id') || '';
  const universityName = localStorage.getItem('university_name') || '';
  console.log("University name :",universityName)
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchPendingApprovals(),
      fetchCollegesData(),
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
      const { getUsersByRole } = await import('../../../api/userApi');
      const [studentsRes, facultyRes] = await Promise.all([
        getUsersByRole('student'),
        getUsersByRole('faculty'),
      ]);

      const students = studentsRes.data?.filter(s => s.universityId === universityId) || [];
      const faculty = facultyRes.data?.filter(f => f.universityId === universityId) || [];

      setStats(prev => ({
        ...prev,
        totalStudents: students.length,
        totalFaculty: faculty.length
      }));
    } catch (error) {
      console.error('Error fetching users data:', error);
    }
  };

  const fetchCollegesData = async () => {
    try {
      const collegesData = await getCollegesByUniversity(universityId);
      setColleges(collegesData);
      setStats(prev => ({
        ...prev,
        totalColleges: collegesData.length
      }));

      // Generate recent activity from colleges and approvals
      // const activities: any[] = [];
      
      // // Add college activities
      // collegesData.slice(0, 2).forEach((college) => {
      //   activities.push({
      //     action: 'College registered',
      //     detail: college.name,
      //     time: 'Recently',
      //     Icon: CollegeIcon,
      //     color: 'from-blue-500 to-cyan-500'
      //   });
      // });

      // // Add approval activities
      // if (pendingApprovals.length > 0) {
      //   activities.push({
      //     action: 'Pending approval',
      //     detail: `${pendingApprovals.length} users awaiting approval`,
      //     time: 'Now',
      //     Icon: CheckCircleIcon,
      //     color: 'from-green-500 to-emerald-500'
      //   });
      // }

      // // Add student/faculty activities
      // activities.push({
      //   action: 'Active users',
      //   detail: `${stats.totalStudents} students, ${stats.totalFaculty} faculty`,
      //   time: 'Current',
      //   Icon: StudentIcon,
      //   color: 'from-purple-500 to-pink-500'
      // });

      // setRecentActivity(activities);
    } catch (error) {
      console.error('Error fetching colleges data:', error);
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

  const handleCreateCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    
    const result = await createCollege({
      ...collegeFormData,
      universityId
    });

    if (result.success) {

     setToast({ message: "College created successfully!", type: "success" });
      setShowCreateCollegeModal(false);
      setCollegeFormData({ code: '', name: '', address: '', contactEmail: '', contactPhone: '' });
      fetchCollegesData();
    } else {
      setSuccessMessage(result.error || 'Failed to create college');
      setShowSuccessModal(true);
    }

    setCreateLoading(false);
  };

  const handleToggleCollegeStatus = async (collegeId: string) => {
    const result = await toggleCollegeStatus(collegeId);
    if (result.success) {
      fetchCollegesData();
    }
    setShowConfirmDialog(false);
    setCollegeToToggle(null);
  };

  // const handleToggleClick = (college: any) => {
  //   setCollegeToToggle({ id: college.id, name: college.name, isActive: college.isActive });
  //   setShowConfirmDialog(true);
  // };

  return (
    <>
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
              onClick={() => collegeToToggle && handleToggleCollegeStatus(collegeToToggle.id)}
              className={collegeToToggle?.isActive ? "bg-red-600 hover:bg-red-700 text-white hover:text-white" : "bg-green-600 hover:bg-green-700 text-white hover:text-white"}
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
      {showCreateCollegeModal && (
        <div 
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-all duration-300 ${
            isDarkMode ? "bg-black/80" : "bg-black/40"
          }`}
        >
          <div 
            className={`relative w-full max-w-lg transform overflow-hidden rounded-2xl p-8 shadow-2xl transition-all animate-scaleIn border ${
              isDarkMode 
                ? "bg-gradient-to-br from-gray-900 to-black border-gray-800" 
                : "bg-white border-gray-100"
            }`}
          >
            {/* Header & Close Button */}
            <div className="flex items-center justify-between mb-8">
              <h3 className={`text-2xl font-bold ${
                isDarkMode ? "text-white" : "text-gray-900"
              }`}>
                Create New College
              </h3>
              <button 
                onClick={() => setShowCreateCollegeModal(false)}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode 
                    ? "text-gray-400 hover:bg-white/10 hover:text-white" 
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <Dialog open={showCreateCollegeModal} onOpenChange={setShowCreateCollegeModal}>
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
                        value={collegeFormData.code}
                        onChange={(e) => setCollegeFormData({...collegeFormData, code: e.target.value})}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="name">College Name <span className="text-red-500">*</span></Label>
                      <Input
                        id="name"
                        placeholder="College of Engineering"
                        value={collegeFormData.name}
                        onChange={(e) => setCollegeFormData({...collegeFormData, name: e.target.value})}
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
                      value={collegeFormData.address}
                      onChange={(e) => setCollegeFormData({...collegeFormData, address: e.target.value})}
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
                        value={collegeFormData.contactEmail}
                        onChange={(e) => setCollegeFormData({...collegeFormData, contactEmail: e.target.value})}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="phone">Contact Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 234 567 890"
                        value={collegeFormData.contactPhone}
                        onChange={(e) => setCollegeFormData({...collegeFormData, contactPhone: e.target.value})}
                      />
                    </div>
                  </div>

                  <DialogFooter className="mt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowCreateCollegeModal(false)}
                    >
                      Cancel
                    </Button>
                    {/* Kept your gradient style but applied to Shadcn Button */}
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
        
        {/* Header with Create Button */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">{universityName} Dashboard</h2>
            <p className="text-gray-400">Manage your university and colleges</p>
          </div>
          <Button
            onClick={() => setShowCreateCollegeModal(true)}
            className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90 animate-fade-in"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create College
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          {[
            { title: 'Total Colleges', value: formatNumber(stats.totalColleges), Icon: CollegeIcon, gradient: 'from-blue-500 to-cyan-500', change: '+2 this month', onClick: () => navigate('/dashboard/colleges') },
            { title: 'Total Students', value: formatNumber(stats.totalStudents).toLocaleString(), Icon: StudentIcon, gradient: 'from-purple-500 to-pink-500', change: '+145 this month', onClick: () => navigate('/dashboard/colleges') },
            { title: 'Total Faculty', value: formatNumber(stats.totalFaculty), Icon: FacultyIcon, gradient: 'from-orange-500 to-red-500', change: '+12 this month', onClick: () => navigate('/dashboard/colleges') },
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
                <p className="text-4xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">{stat.value}</p>
                <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">{stat.change}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
          {/* Enrollment Trend */}
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade particle-bg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <ChartIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Enrollment Trend</span>
            </h3>
            <div className="h-64 flex items-end justify-between gap-2">
              {[65, 75, 85, 70, 90, 95, 88, 92, 98, 100, 105, 110].map((height, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full bg-gradient-to-t from-purple-600 to-cyan-600 rounded-t-lg hover:from-purple-500 hover:to-cyan-500 transition-all duration-300 animate-growUp"
                    style={{ height: `${height}%`, animationDelay: `${i * 0.1}s` }}
                  ></div>
                  <span className="text-xs text-gray-500">{['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* College Performance */}
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade" style={{ animationDelay: '0.2s' }}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <TrophyIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">Top Performing Colleges</span>
            </h3>
            <div className="space-y-4">
              {colleges.slice(0, 4).map((college, i) => (
                <div key={i} className="animate-slideInRight" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-300">{college.name}</span>
                    <span className="text-sm font-bold text-cyan-400">{95 - i * 3}%</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full animate-expandWidth"
                      style={{ width: `${95 - i * 3}%`, animationDelay: `${i * 0.1}s` }}
                    ></div>
                  </div>
                </div>
              ))}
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
              <span className="gradient-text">Pending Approvals ({pendingApprovals.length})</span>
            </h3>
            <Button
              onClick={fetchPendingApprovals}
              variant="outline"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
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
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center font-bold text-lg">
                        {user.fullname.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-semibold text-white">{user.fullname}</h4>
                        <p className="text-sm text-gray-400">{user.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-lg">
                            {user.role.replace('_', ' ').toUpperCase()}
                          </span>
                          <span className="text-xs text-gray-500">{user.mobileNumber}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => handleApprove(user.id)}
                        className="bg-green-600 hover:bg-green-700 text-white hover:text-white"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleReject(user.id)}
                        variant="destructive"
                        className="text-white hover:text-white"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Colleges Management */}
        {/* <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center animate-scale-pulse">
                <CollegeIcon className="w-6 h-6 text-white" />
              </div>
              <span className="gradient-text">My Colleges ({colleges.length})</span>
            </h3>
            <Button
              onClick={fetchCollegesData}
              variant="outline"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {colleges.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CollegeIcon className="w-8 h-8 text-blue-400" />
              </div>
              <p className="text-gray-400 mb-4">No colleges found</p>
              <Button
                onClick={() => setShowCreateCollegeModal(true)}
                className="bg-gradient-to-r from-purple-600 to-cyan-600 !text-white hover:opacity-90"
              >
                Create Your First College
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {colleges.map((college, i) => (
                <div
                  key={college.id}
                  className="glass-effect rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all duration-300 animate-bounce-in"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-semibold text-white mb-1">{college.name}</h4>
                      <p className="text-xs text-gray-400">Code: {college.code}</p>
                      {college.contactEmail && (
                        <p className="text-xs text-gray-500 mt-1">{college.contactEmail}</p>
                      )}
                    </div>
                    <Button
                      onClick={() => handleToggleClick(college)}
                      variant={college.isActive ? "default" : "destructive"}
                      size="sm"
                      className={college.isActive ? "bg-green-500/20 text-green-400 hover:bg-green-500/30" : ""}
                    >
                      {college.isActive ? 'Active' : 'Inactive'}
                    </Button>
                  </div>
                  {college.address && (
                    <p className="text-xs text-gray-500 mt-2">{college.address}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div> */}

        {/* Recent Activity */}
        {/* <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/30 transition-all duration-500 animate-slide-up-fade relative z-10" style={{ animationDelay: '0.7s' }}>
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center animate-scale-pulse">
              <ActivityIcon className="w-6 h-6 text-white" />
            </div>
            <span className="gradient-text">Recent Activity</span>
          </h3>
          <div className="space-y-3">
            {recentActivity.length === 0 ? (
              <div className="text-center py-8 text-gray-400">No recent activity</div>
            ) : (
              recentActivity.map((activity, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 p-4 glass-effect rounded-xl hover:bg-white/10 transition-all duration-300 hover:scale-102 animate-slide-up-fade group cursor-pointer"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className={`w-12 h-12 bg-gradient-to-r ${activity.color} rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-all duration-300 group-hover:rotate-6`}>
                    <activity.Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white group-hover:text-purple-300 transition-colors">{activity.action}</p>
                    <p className="text-xs text-gray-400">{activity.detail}</p>
                  </div>
                  <span className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">{activity.time}</span>
                </div>
              ))
            )}
           
          </div>
        </div> */}
        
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

export default UniversityOverview;
