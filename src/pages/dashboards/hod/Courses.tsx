import { useEffect, useState } from 'react';
import { getSubjectsByDepartment, toggleSubjectStatus, createSubject, updateSubject } from '../../../api/organizationApi';
import type { Subject } from '../../../api/organizationApi';
import { getCoursesByDepartment } from '../../../api/courseApi';
import type { Course } from '../../../api/courseApi';
import { BookIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import AlertModal from '../../../components/AlertModal';
import StatusFilter from '../../../components/StatusFilter';
// import UploadStudyMaterialModal from '../../../components/UploadStudyMaterialModal';

const HODCourses = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [expandedCourses, setExpandedCourses] = useState<Set<string>>(new Set());
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    credits: '',
    year: '',
    semester: '',
    division: '',
    customDivisions: '',
    courseId: ''
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [availableSemesters, setAvailableSemesters] = useState<{ value: string; label: string }[]>([]);
  const departmentId = localStorage.getItem('department_id') || '';
  const collegeId = localStorage.getItem('college_id') || '';
  const universityId = localStorage.getItem('university_id') || '';

  // Update available semesters when year changes
  useEffect(() => {
    if (formData.year) {
      const yearNum = parseInt(formData.year);
      const semesterStart = (yearNum - 1) * 2 + 1;
      const semesterEnd = yearNum * 2;

      setAvailableSemesters([
        { value: semesterStart.toString(), label: `Semester ${semesterStart}` },
        { value: semesterEnd.toString(), label: `Semester ${semesterEnd}` }
      ]);

      // Reset semester if it's not in the new range
      if (formData.semester) {
        const currentSem = parseInt(formData.semester);
        if (currentSem < semesterStart || currentSem > semesterEnd) {
          setFormData(prev => ({ ...prev, semester: '' }));
        }
      }
    } else {
      setAvailableSemesters([]);
      setFormData(prev => ({ ...prev, semester: '' }));
    }
  }, [formData.year, formData.semester]);

  useEffect(() => {
    setSearchTerm(''); // Reset search when filters change
  }, [statusFilter]);

  useEffect(() => {
    fetchData();
  }, [searchTerm, statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [coursesResult, subjectsResult] = await Promise.all([
        getCoursesByDepartment(departmentId, true),
        getSubjectsByDepartment(departmentId)
      ]);

      if (coursesResult.success && coursesResult.courses) {
        setCourses(coursesResult.courses);
      }

      if (subjectsResult.subjects) {
        let filtered = subjectsResult.subjects;

        // Apply search filter
        if (searchTerm) {
          filtered = filtered.filter(subject =>
            subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            subject.code.toLowerCase().includes(searchTerm.toLowerCase())
          );
        }

        // Apply status filter
        if (statusFilter !== 'all') {
          filtered = filtered.filter(subject =>
            statusFilter === 'active' ? subject.isActive : !subject.isActive
          );
        }

        setSubjects(filtered);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setAlertModal({
        isOpen: true,
        message: 'Failed to fetch data',
        type: 'error'
      });
    }
    setLoading(false);
  };

  const handleToggleStatus = async (subjectId: string) => {
    const result = await toggleSubjectStatus(subjectId);
    if (result.success) {
      fetchData();
    } else {
      setAlertModal({
        isOpen: true,
        message: result.error || 'Failed to toggle status',
        type: 'error'
      });
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);

    // Parse custom divisions - split by comma OR treat each character as separate division
    const customDivs: string[] = [];
    if (formData.customDivisions.trim()) {
      const parts = formData.customDivisions.split(',').map(d => d.trim());
      parts.forEach(part => {
        if (part.length === 1) {
          // Single character - add as is
          customDivs.push(part.toUpperCase());
        } else if (part.length > 1) {
          // Multiple characters without comma - split into individual characters
          part.split('').forEach(char => {
            const trimmed = char.trim().toUpperCase();
            if (trimmed) customDivs.push(trimmed);
          });
        }
      });
    }

    const allDivisions = formData.division
      ? [formData.division, ...customDivs]
      : customDivs;

    const divisionsString = allDivisions.length > 0 ? allDivisions.join(',') : undefined;

    const result = await createSubject({
      code: formData.code,
      name: formData.name,
      description: formData.description,
      credits: formData.credits ? parseInt(formData.credits) : undefined,
      year: formData.year ? parseInt(formData.year) : undefined,
      semester: formData.semester || undefined,
      division: divisionsString,
      universityId,
      collegeId,
      departmentId,
      courseId: formData.courseId || undefined
    });

    if (result.success) {
      setAlertModal({
        isOpen: true,
        message: 'Subject created successfully!',
        type: 'success'
      });
      setShowCreateModal(false);
      setFormData({ code: '', name: '', description: '', credits: '', year: '', semester: '', division: '', customDivisions: '', courseId: '' });
      fetchData();
    } else {
      setAlertModal({
        isOpen: true,
        message: result.error || 'Failed to create subject',
        type: 'error'
      });
    }

    setCreateLoading(false);
  };

  const handleEditSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;

    setCreateLoading(true);

    // Parse custom divisions - split by comma OR treat each character as separate division
    const customDivs: string[] = [];
    if (formData.customDivisions.trim()) {
      const parts = formData.customDivisions.split(',').map(d => d.trim());
      parts.forEach(part => {
        if (part.length === 1) {
          // Single character - add as is
          customDivs.push(part.toUpperCase());
        } else if (part.length > 1) {
          // Multiple characters without comma - split into individual characters
          part.split('').forEach(char => {
            const trimmed = char.trim().toUpperCase();
            if (trimmed) customDivs.push(trimmed);
          });
        }
      });
    }

    const allDivisions = formData.division
      ? [formData.division, ...customDivs]
      : customDivs;

    const divisionsString = allDivisions.length > 0 ? allDivisions.join(',') : undefined;

    const result = await updateSubject(editingSubject.id, {
      code: formData.code,
      name: formData.name,
      description: formData.description,
      credits: formData.credits ? parseInt(formData.credits) : undefined,
      year: formData.year ? parseInt(formData.year) : undefined,
      semester: formData.semester || undefined,
      division: divisionsString,
      courseId: formData.courseId || undefined
    });

    if (result.success) {
      setAlertModal({
        isOpen: true,
        message: 'Subject updated successfully!',
        type: 'success'
      });
      setShowEditModal(false);
      setEditingSubject(null);
      setFormData({ code: '', name: '', description: '', credits: '', year: '', semester: '', division: '', customDivisions: '', courseId: '' });
      fetchData();
    } else {
      setAlertModal({
        isOpen: true,
        message: result.error || 'Failed to update subject',
        type: 'error'
      });
    }

    setCreateLoading(false);
  };

  const openEditModal = (subject: Subject) => {
    setEditingSubject(subject);

    // Parse existing divisions - first one goes to dropdown, rest to customDivisions
    const divisions = subject.division ? subject.division.split(',').map(d => d.trim()) : [];
    const mainDivision = divisions.length > 0 ? divisions[0] : '';
    const additionalDivisions = divisions.length > 1 ? divisions.slice(1).join(', ') : '';

    setFormData({
      code: subject.code,
      name: subject.name,
      description: subject.description || '',
      credits: subject.credits?.toString() || '',
      year: subject.year?.toString() || '',
      semester: subject.semester || '',
      division: mainDivision,
      customDivisions: additionalDivisions,
      courseId: (subject as any).courseId || ''
    });
    setShowEditModal(true);
  };

  // Paginate filtered subjects for client-side filtering
  const filteredSubjects = subjects;

  // Group subjects by course
  const groupedByCourse = () => {
    const grouped: { [courseId: string]: { course: Course | null; subjects: Subject[] } } = {};

    // Initialize with all courses
    courses.forEach(course => {
      grouped[course.id] = { course, subjects: [] };
    });

    // Add subjects without course
    grouped['no-course'] = { course: null, subjects: [] };

    // Group subjects
    filteredSubjects.forEach(subject => {
      const courseId = (subject as any).courseId;
      if (courseId && grouped[courseId]) {
        grouped[courseId].subjects.push(subject);
      } else {
        grouped['no-course'].subjects.push(subject);
      }
    });

    return grouped;
  };

  const toggleCourseExpanded = (courseId: string) => {
    const newExpanded = new Set(expandedCourses);
    if (newExpanded.has(courseId)) {
      newExpanded.delete(courseId);
    } else {
      newExpanded.add(courseId);
    }
    setExpandedCourses(newExpanded);
  };

  const getCourseStats = (courseId: string) => {
    const grouped = groupedByCourse();
    const courseData = grouped[courseId];
    if (!courseData) return { total: 0, active: 0, inactive: 0, credits: 0 };

    const courseSubjects = courseData.subjects;
    return {
      total: courseSubjects.length,
      active: courseSubjects.filter(s => s.isActive).length,
      inactive: courseSubjects.filter(s => !s.isActive).length,
      credits: courseSubjects.reduce((sum, s) => sum + (s.credits || 0), 0)
    };
  };

  const getStatusCounts = () => {
    return {
      active: subjects.filter(s => s.isActive).length,
      inactive: subjects.filter(s => !s.isActive).length,
      total: subjects.length
    };
  };

  const statusCounts = getStatusCounts();
  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  return (
    <>
      {/* Create Subject Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black border border-gray-200 dark:border-gray-800 rounded-2xl p-6 sm:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl animate-scaleIn">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Create New Subject</h3>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Subject Code *</label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., CS101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Data Structures"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Course *</label>
                <select
                  required
                  value={formData.courseId}
                  onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="" className="bg-white dark:bg-gray-800">Select Course</option>
                  {loading ? (
                    <option className="bg-white dark:bg-gray-800">Loading courses...</option>
                  ) : courses.length === 0 ? (
                    <option className="bg-white dark:bg-gray-800">No courses available</option>
                  ) : (
                    courses.map((course) => (
                      <option key={course.id} value={course.id} className="bg-white dark:bg-gray-800">
                        {course.code} - {course.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Credits</label>
                <input
                  type="number"
                  value={formData.credits}
                  onChange={(e) => setFormData({ ...formData, credits: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., 4"
                  min="1"
                  max="10"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Year</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="" className="bg-white dark:bg-gray-800">Select Year</option>
                    <option value="1" className="bg-white dark:bg-gray-800">Year 1</option>
                    <option value="2" className="bg-white dark:bg-gray-800">Year 2</option>
                    <option value="3" className="bg-white dark:bg-gray-800">Year 3</option>
                    <option value="4" className="bg-white dark:bg-gray-800">Year 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Semester</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    disabled={!formData.year}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="" className="bg-white dark:bg-gray-800">
                      {formData.year ? 'Select Semester' : 'Select year first'}
                    </option>
                    {availableSemesters.map((sem) => (
                      <option key={sem.value} value={sem.value} className="bg-white dark:bg-gray-800">
                        {sem.label}
                      </option>
                    ))}
                  </select>
                  {formData.year && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Year {formData.year} → Sem {availableSemesters.map(s => s.value).join(', ')}
                    </p>
                  )}
                </div>
              </div>

              {/* Division */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Division
                </label>
                <select
                  value={formData.division || 'A'}
                  onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="A" className="bg-white dark:bg-gray-800">A</option>
                  <option value="B" className="bg-white dark:bg-gray-800">B</option>
                  <option value="C" className="bg-white dark:bg-gray-800">C</option>
                  <option value="D" className="bg-white dark:bg-gray-800">D</option>
                  <option value="E" className="bg-white dark:bg-gray-800">E</option>
                  <option value="F" className="bg-white dark:bg-gray-800">F</option>
                  <option value="G" className="bg-white dark:bg-gray-800">G</option>
                </select>
              </div>

              {/* Additional Divisions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Additional Divisions
                </label>
                <input
                  type="text"
                  value={formData.customDivisions}
                  onChange={(e) => setFormData({ ...formData, customDivisions: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                  placeholder="e.g., HIJ or H,I,J or H, Special Batch"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Type divisions together (HIJ) or separated by commas (H,I,J). Each character becomes a division.
                </p>
                {(() => {
                  const customDivs: string[] = [];
                  if (formData.customDivisions.trim()) {
                    const parts = formData.customDivisions.split(',').map(d => d.trim());
                    parts.forEach(part => {
                      if (part.length === 1) {
                        customDivs.push(part.toUpperCase());
                      } else if (part.length > 1) {
                        part.split('').forEach(char => {
                          const trimmed = char.trim().toUpperCase();
                          if (trimmed) customDivs.push(trimmed);
                        });
                      }
                    });
                  }
                  const allDivisions = formData.division
                    ? [formData.division, ...customDivs]
                    : customDivs;
                  return allDivisions.length > 0 ? (
                    <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        <strong>All divisions ({allDivisions.length}):</strong> {allDivisions.join(', ')}
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="Subject description"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {createLoading ? 'Creating...' : 'Create Subject'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-gray-200 dark:bg-white/5 text-gray-900 dark:text-white rounded-xl hover:bg-gray-300 dark:hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {showEditModal && editingSubject && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gradient-to-br dark:from-gray-900 dark:to-black border border-gray-200 dark:border-gray-800 rounded-2xl p-6 sm:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl animate-scaleIn">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Edit Subject</h3>
            <form onSubmit={handleEditSubject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Subject Code *</label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., CS101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., Data Structures"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Course *</label>
                <select
                  required
                  value={formData.courseId}
                  onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="" className="bg-white dark:bg-gray-800">Select Course</option>
                  {loading ? (
                    <option className="bg-white dark:bg-gray-800">Loading courses...</option>
                  ) : courses.length === 0 ? (
                    <option className="bg-white dark:bg-gray-800">No courses available</option>
                  ) : (
                    courses.map((course) => (
                      <option key={course.id} value={course.id} className="bg-white dark:bg-gray-800">
                        {course.code} - {course.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Credits</label>
                <input
                  type="number"
                  value={formData.credits}
                  onChange={(e) => setFormData({ ...formData, credits: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="e.g., 4"
                  min="1"
                  max="10"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Year</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="" className="bg-white dark:bg-gray-800">Select Year</option>
                    <option value="1" className="bg-white dark:bg-gray-800">Year 1</option>
                    <option value="2" className="bg-white dark:bg-gray-800">Year 2</option>
                    <option value="3" className="bg-white dark:bg-gray-800">Year 3</option>
                    <option value="4" className="bg-white dark:bg-gray-800">Year 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Semester</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    disabled={!formData.year}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="" className="bg-white dark:bg-gray-800">
                      {formData.year ? 'Select Semester' : 'Select year first'}
                    </option>
                    {availableSemesters.map((sem) => (
                      <option key={sem.value} value={sem.value} className="bg-white dark:bg-gray-800">
                        {sem.label}
                      </option>
                    ))}
                  </select>
                  {formData.year && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Year {formData.year} → Sem {availableSemesters.map(s => s.value).join(', ')}
                    </p>
                  )}
                </div>
              </div>

              {/* Division */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Division
                </label>
                <select
                  value={formData.division || 'A'}
                  onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="A" className="bg-white dark:bg-gray-800">A</option>
                  <option value="B" className="bg-white dark:bg-gray-800">B</option>
                  <option value="C" className="bg-white dark:bg-gray-800">C</option>
                  <option value="D" className="bg-white dark:bg-gray-800">D</option>
                  <option value="E" className="bg-white dark:bg-gray-800">E</option>
                  <option value="F" className="bg-white dark:bg-gray-800">F</option>
                  <option value="G" className="bg-white dark:bg-gray-800">G</option>
                </select>
              </div>

              {/* Additional Divisions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Additional Divisions
                </label>
                <input
                  type="text"
                  value={formData.customDivisions}
                  onChange={(e) => setFormData({ ...formData, customDivisions: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                  placeholder="e.g., HIJ or H,I,J or H, Special Batch"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Type divisions together (HIJ) or separated by commas (H,I,J). Each character becomes a division.
                </p>
                {(() => {
                  const customDivs: string[] = [];
                  if (formData.customDivisions.trim()) {
                    const parts = formData.customDivisions.split(',').map(d => d.trim());
                    parts.forEach(part => {
                      if (part.length === 1) {
                        customDivs.push(part.toUpperCase());
                      } else if (part.length > 1) {
                        part.split('').forEach(char => {
                          const trimmed = char.trim().toUpperCase();
                          if (trimmed) customDivs.push(trimmed);
                        });
                      }
                    });
                  }
                  const allDivisions = formData.division
                    ? [formData.division, ...customDivs]
                    : customDivs;
                  return allDivisions.length > 0 ? (
                    <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        <strong>All divisions ({allDivisions.length}):</strong> {allDivisions.join(', ')}
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-purple-500"
                  placeholder="Subject description"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {createLoading ? 'Updating...' : 'Update Subject'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingSubject(null);
                    setFormData({ code: '', name: '', description: '', credits: '', year: '', semester: '', division: '', customDivisions: '', courseId: '' });
                  }}
                  className="px-4 py-2 bg-gray-200 dark:bg-white/5 text-gray-900 dark:text-white rounded-xl hover:bg-gray-300 dark:hover:bg-white/10 transition-all"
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
            <h2 className="text-4xl font-bold gradient-text mb-2">Department Courses</h2>
            <p className="text-gray-400">Manage courses and subjects in your department</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 !text-white rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-2 animate-bounce-in group"
          >
            <svg className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Subject
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <BookIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Subjects</h3>
                <p className="text-3xl font-bold text-white">{subjects.length}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Active</h3>
                <p className="text-3xl font-bold text-white">{statusCounts.active}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Inactive</h3>
                <p className="text-3xl font-bold text-white">{statusCounts.inactive}</p>
              </div>
            </div>
          </div>
          <div className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-float-up-down">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-medium">Total Credits</h3>
                <p className="text-3xl font-bold text-white">{totalCredits}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search subjects by name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
              />
            </div>
            <StatusFilter
              value={statusFilter}
              onChange={setStatusFilter}
              activeCount={statusCounts.active}
              inactiveCount={statusCounts.inactive}
              totalCount={statusCounts.total}
            />
          </div>
        </div>

        {/* Courses and Subjects List */}
        <div className="space-y-4 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.5s' }}>
          {loading ? (
            <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading courses and subjects...</p>
            </div>
          ) : courses.length === 0 && filteredSubjects.length === 0 ? (
            <div className="glass-effect rounded-2xl border border-white/10 p-12 text-center">
              <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookIcon className="w-8 h-8 text-orange-400" />
              </div>
              <p className="text-gray-400 text-lg mb-2">No courses or subjects found</p>
              <p className="text-gray-500 text-sm">Create a course first, then add subjects to it</p>
            </div>
          ) : (
            <>
              {/* Courses with Subjects */}
              {courses.map((course, courseIdx) => {
                const courseSubjects = filteredSubjects.filter(s => (s as any).courseId === course.id);
                const isExpanded = expandedCourses.has(course.id);
                const stats = getCourseStats(course.id);

                return (
                  <div key={course.id} className="glass-effect rounded-2xl border border-white/10 overflow-hidden animate-bounce-in" style={{ animationDelay: `${courseIdx * 0.1}s` }}>
                    {/* Course Header */}
                    <button
                      onClick={() => toggleCourseExpanded(course.id)}
                      className="w-full px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-all"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                          <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                        <div className="text-left">
                          <h3 className="text-lg font-semibold text-white">{course.code} - {course.name}</h3>
                          <p className="text-sm text-gray-400">{course.description || 'No description'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-sm font-medium text-white">{stats.total} Subjects</div>
                          <div className="text-xs text-gray-400">{stats.credits} Credits</div>
                        </div>
                      </div>
                    </button>

                    {/* Subjects Table */}
                    {isExpanded && (
                      <div className="border-t border-white/10">
                        {courseSubjects.length === 0 ? (
                          <div className="px-6 py-8 text-center">
                            <p className="text-gray-400">No subjects in this course</p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="min-w-full">
                              <thead className="bg-white/5 border-b border-white/10">
                                <tr>
                                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Subject</th>
                                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Year/Sem</th>
                                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Description</th>
                                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Credits</th>
                                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/10">
                                {courseSubjects.map((subject, i) => (
                                  <tr key={subject.id} className="hover:bg-white/5 transition-all animate-slideInUp" style={{ animationDelay: `${i * 0.05}s` }}>
                                    <td className="px-6 py-4">
                                      <div>
                                        <div className="font-semibold text-white">{subject.name}</div>
                                        <div className="text-sm text-gray-400">{subject.code}</div>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="text-sm">
                                        {subject.year && subject.semester ? (
                                          <>
                                            <div className="text-white font-medium">Year {subject.year}</div>
                                            <div className="text-gray-400">Sem {subject.semester}</div>
                                          </>
                                        ) : (
                                          <span className="text-gray-500 italic">Not assigned</span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="text-sm text-gray-400 max-w-xs truncate">
                                        {subject.description || 'No description'}
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                                          <span className="text-purple-400 font-bold text-sm">{subject.credits || 'N/A'}</span>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className={`px-3 py-1 text-xs font-medium rounded-lg ${subject.isActive
                                        ? 'bg-green-500/20 text-green-400'
                                        : 'bg-red-500/20 text-red-400'
                                        }`}>
                                        {subject.isActive ? 'Active' : 'Inactive'}
                                      </span>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="flex gap-2">
                                        <button
                                          onClick={() => openEditModal(subject)}
                                          className="px-4 py-2 rounded-lg text-sm font-medium transition-all bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          onClick={() => handleToggleStatus(subject.id)}
                                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${subject.isActive
                                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                                            }`}
                                        >
                                          {subject.isActive ? 'Deactivate' : 'Activate'}
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Subjects without Course */}
              {(() => {
                const noCourseSubs = filteredSubjects.filter(s => !(s as any).courseId);
                if (noCourseSubs.length === 0) return null;

                const isExpanded = expandedCourses.has('no-course');
                return (
                  <div key="no-course" className="glass-effect rounded-2xl border border-white/10 overflow-hidden animate-bounce-in" style={{ animationDelay: `${courses.length * 0.1}s` }}>
                    <button
                      onClick={() => toggleCourseExpanded('no-course')}
                      className="w-full px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-all"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                          <svg className="w-5 h-5 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                        <div className="text-left">
                          <h3 className="text-lg font-semibold text-white">Unassigned Subjects</h3>
                          <p className="text-sm text-gray-400">Subjects not assigned to any course</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-white">{noCourseSubs.length} Subjects</div>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-white/10">
                        <div className="overflow-x-auto">
                          <table className="min-w-full">
                            <thead className="bg-white/5 border-b border-white/10">
                              <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Subject</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Year/Sem</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Description</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Credits</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10">
                              {noCourseSubs.map((subject, i) => (
                                <tr key={subject.id} className="hover:bg-white/5 transition-all animate-slideInUp" style={{ animationDelay: `${i * 0.05}s` }}>
                                  <td className="px-6 py-4">
                                    <div>
                                      <div className="font-semibold text-white">{subject.name}</div>
                                      <div className="text-sm text-gray-400">{subject.code}</div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="text-sm">
                                      {subject.year && subject.semester ? (
                                        <>
                                          <div className="text-white font-medium">Year {subject.year}</div>
                                          <div className="text-gray-400">Sem {subject.semester}</div>
                                        </>
                                      ) : (
                                        <span className="text-gray-500 italic">Not assigned</span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="text-sm text-gray-400 max-w-xs truncate">
                                      {subject.description || 'No description'}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                                        <span className="text-purple-400 font-bold text-sm">{subject.credits || 'N/A'}</span>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={`px-3 py-1 text-xs font-medium rounded-lg ${subject.isActive
                                      ? 'bg-green-500/20 text-green-400'
                                      : 'bg-red-500/20 text-red-400'
                                      }`}>
                                      {subject.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => openEditModal(subject)}
                                        className="px-4 py-2 rounded-lg text-sm font-medium transition-all bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        onClick={() => handleToggleStatus(subject.id)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${subject.isActive
                                          ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                                          : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                                          }`}
                                      >
                                        {subject.isActive ? 'Deactivate' : 'Activate'}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </div>

      </div>

      {/* Upload Study Material Modal */}
      {/* {showUploadModal && (
        <UploadStudyMaterialModal
          subjects={subjects}
          preSelectedSubjectId={selectedSubjectForUpload || undefined}
          onClose={() => {
            setShowUploadModal(false);
            setSelectedSubjectForUpload(null);
          }}
          onSuccess={() => {
            setShowUploadModal(false);
            setSelectedSubjectForUpload(null);
            setAlertModal({
              isOpen: true,
              message: 'Study material uploaded successfully!',
              type: 'success'
            });
          }}
        />
      )} */}

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </>
  );
};

export default HODCourses;


