import { useEffect, useState } from 'react';
import { getFacultyDashboard, requestSubjects, getAllSubjects } from '../../../api/organizationApi';
import type { Subject } from '../../../api/organizationApi';
import { BookIcon, StudentIcon, AssignmentIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { Toast } from '../../../components/Toast';

interface FacultySubject {
  id: string;
  code: string;
  name: string;
  credits?: number;
  departmentId: string;
  isCrossDepartment: boolean;
  isActive: boolean;
  description?: string;
}

const FacultyCourses = () => {
  const [subjects, setSubjects] = useState<FacultySubject[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<FacultySubject | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedRequestSubjects, setSelectedRequestSubjects] = useState<string[]>([]);
  const [requestLoading, setRequestLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    fetchSubjects();
    fetchAllSubjects();
  }, []);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const result = await getFacultyDashboard();
      if (result.success && result.data) {
        // Get subjects from the correct path in the response
        const allSubjectsData = result.data.teachingAssignments?.allSubjects || [];
        console.log('Faculty subjects loaded:', allSubjectsData);
        setSubjects(allSubjectsData);
      } else {
        console.error('Failed to fetch faculty dashboard:', result.error);
        setToast({ message: result.error || 'Failed to fetch your subjects', type: 'error' });
      }
    } catch (error) {
      console.error('Error fetching faculty subjects:', error);
      setToast({ message: 'Failed to fetch your subjects', type: 'error' });
    }
    setLoading(false);
  };

  const fetchAllSubjects = async () => {
    try {
      const data = await getAllSubjects();
      setAllSubjects(data.filter(s => s.isActive));
    } catch (error) {
      console.error('Error fetching all subjects:', error);
    }
  };

  const handleRequestSubjects = async () => {
    if (selectedRequestSubjects.length === 0) {
      setToast({ message: 'Please select at least one subject', type: 'error' });
      return;
    }

    setRequestLoading(true);
    try {
      const result = await requestSubjects(selectedRequestSubjects);

      if (result.success) {
        setToast({ message: result.message || 'Subject request sent successfully!', type: 'success' });
        setShowRequestModal(false);
        setSelectedRequestSubjects([]);
      } else {
        setToast({ message: result.error || 'Failed to send request', type: 'error' });
      }
    } catch (error) {
      console.error('Error requesting subjects:', error);
      setToast({ message: 'Failed to send request', type: 'error' });
    }
    setRequestLoading(false);
  };

  const filteredSubjects = subjects.filter(subject =>
    subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    subject.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Request Subjects Modal */}
      {showRequestModal && (
        <div className="
    fixed inset-0 z-50 flex items-center justify-center p-4
    bg-black/40 dark:bg-black/80
    backdrop-blur-sm animate-fadeIn
  ">
          <div className="
      w-full max-w-2xl max-h-[90vh] overflow-y-auto
      rounded-2xl p-8 shadow-2xl animate-scaleIn
      bg-white dark:bg-zinc-900
      border border-gray-200 dark:border-gray-700
    ">

            {/* HEADER */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Request Subjects
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Request to teach additional subjects
                </p>
              </div>

              <button
                onClick={() => setShowRequestModal(false)}
                className="
            text-gray-500 dark:text-gray-400
            hover:text-gray-900 dark:hover:text-white
            transition-colors
          "
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* SUBJECT LIST */}
            <div className="space-y-4 mb-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                Available Subjects
              </h4>

              <div className="grid grid-cols-1 gap-3 max-h-60 overflow-y-auto">
                {allSubjects
                  .filter(subject => !subjects.some(s => s.id === subject.id))
                  .map(subject => (
                    <label
                      key={subject.id}
                      className="
                  flex items-center gap-3 p-3 rounded-xl cursor-pointer
                  bg-gray-50 dark:bg-white/5
                  hover:bg-gray-100 dark:hover:bg-white/10
                  transition-all
                "
                    >
                      <input
                        type="checkbox"
                        checked={selectedRequestSubjects.includes(subject.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRequestSubjects([...selectedRequestSubjects, subject.id]);
                          } else {
                            setSelectedRequestSubjects(
                              selectedRequestSubjects.filter(id => id !== subject.id)
                            );
                          }
                        }}
                        className="
                    w-5 h-5 rounded
                    text-purple-600
                    bg-white dark:bg-gray-700
                    border-gray-300 dark:border-gray-600
                    focus:ring-purple-500
                  "
                      />

                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {subject.name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {subject.code} • {subject.credits || 'N/A'} credits
                        </div>
                      </div>
                    </label>
                  ))}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex gap-3">
              <button
                onClick={handleRequestSubjects}
                disabled={requestLoading || selectedRequestSubjects.length === 0}
                className="
            flex-1 px-6 py-3 rounded-xl
            bg-gray-900 dark:bg-white
            text-white dark:text-black
            hover:opacity-90 transition-all
            disabled:opacity-50
            flex items-center justify-center gap-2
          "
              >
                {requestLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white dark:border-black border-t-transparent rounded-full animate-spin" />
                    Sending Request...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    Send Request ({selectedRequestSubjects.length})
                  </>
                )}
              </button>

              <button
                onClick={() => setShowRequestModal(false)}
                className="
            px-6 py-3 rounded-xl
            bg-gray-100 dark:bg-white/5
            text-gray-700 dark:text-white
            hover:bg-gray-200 dark:hover:bg-white/10
            transition-all
          "
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Course Details Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl animate-scaleIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">{selectedCourse.name}</h3>
              <button
                onClick={() => setSelectedCourse(null)}
                className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center justify-center"
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Course Code</p>
                <p className="text-white font-semibold">{selectedCourse.code}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Credits</p>
                <p className="text-white font-semibold">{selectedCourse.credits || 'N/A'}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Description</p>
                <p className="text-white">{selectedCourse.description || 'No description available'}</p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4">
                <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/20">
                  <StudentIcon className="w-8 h-8 text-blue-400 mb-2" />
                  <p className="text-2xl font-bold text-white">45</p>
                  <p className="text-xs text-gray-400">Students</p>
                </div>
                <div className="bg-purple-500/10 rounded-xl p-4 border border-purple-500/20">
                  <AssignmentIcon className="w-8 h-8 text-purple-400 mb-2" />
                  <p className="text-2xl font-bold text-white">12</p>
                  <p className="text-xs text-gray-400">Assignments</p>
                </div>
                <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/20">
                  <svg className="w-8 h-8 text-green-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-2xl font-bold text-white">85%</p>
                  <p className="text-xs text-gray-400">Avg Score</p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all">
                  Manage Course
                </button>
                <button className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all">
                  View Students
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-4xl font-bold gradient-text">My Subject</h2>
              <span className="px-4 py-2 bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border border-purple-500/30 rounded-xl text-white font-semibold text-sm">
                Subject Assign to you: {subjects.length}
              </span>
            </div>
            <p className="text-gray-400">Manage your teaching subject and materials</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowRequestModal(true)}
              className="px-6 py-3 rounded-xl
              bg-gradient-to-r from-purple-600 to-cyan-600
              text-white !text-white
              hover:shadow-lg transition-all
              flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Request Subjects
            </button>
            <button
              onClick={fetchSubjects}
              className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.3s' }}>
          <div className="relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search courses by name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
            />
          </div>
        </div>

        {/* Courses Grid */}
        <div className="relative z-10">
          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading courses...</p>
            </div>
          ) : filteredSubjects.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookIcon className="w-8 h-8 text-blue-400" />
              </div>
              <p className="text-gray-400 text-lg mb-2">No courses found</p>
              <p className="text-gray-500 text-sm">Try adjusting your search</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSubjects.map((subject, i) => (
                <div
                  key={subject.id}
                  className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in cursor-pointer group"
                  style={{ animationDelay: `${i * 0.1}s` }}
                  onClick={() => setSelectedCourse(subject)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${subject.isCrossDepartment
                      ? 'bg-gradient-to-r from-orange-600 to-red-600'
                      : 'bg-gradient-to-r from-blue-600 to-cyan-600'
                      }`}>
                      {subject.isCrossDepartment ? (
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4" />
                        </svg>
                      ) : (
                        <BookIcon className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg font-medium">
                        {subject.credits || 3} Credits
                      </span>
                      {subject.isCrossDepartment && (
                        <span className="px-3 py-1 bg-orange-500/20 text-orange-400 text-xs rounded-lg font-medium">
                          Cross-Dept
                        </span>
                      )}
                      {!subject.isActive && (
                        <span className="px-3 py-1 bg-red-500/20 text-red-400 text-xs rounded-lg font-medium">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2 group-hover:gradient-text transition-all">
                    {subject.name}
                  </h3>
                  <p className="text-sm text-gray-400 mb-2">{subject.code}</p>

                  {subject.description && (
                    <p className="text-xs text-gray-500 mb-4 line-clamp-2">{subject.description}</p>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <div className="flex items-center gap-2 text-gray-400">
                      <StudentIcon className="w-4 h-4" />
                      <span className="text-sm">42 students</span>
                    </div>
                    <button className="text-purple-400 hover:text-purple-300 transition-all flex items-center gap-1 text-sm font-medium">
                      View Details
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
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

export default FacultyCourses;
