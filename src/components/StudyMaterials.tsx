import React, { useState, useEffect } from 'react';
import { studyMaterialApi, getMyAssignedSubjects } from '../api/studyMaterialApi';
import type { StudyMaterial, GetStudyMaterialsParams } from '../api/studyMaterialApi';
import { getAllSubjects } from '../api/organizationApi';
import type { Subject } from '../api/organizationApi';
import StudyMaterialCard from './StudyMaterialCard';
import UploadStudyMaterial from './UploadStudyMaterial';
import { Toast } from './Toast';

const StudyMaterials: React.FC = () => {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');
  // New filter states
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedSemester, setSelectedSemester] = useState<string>('');
  const [selectedDivision, setSelectedDivision] = useState<string>('');
  const [customDivision, setCustomDivision] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'subject' | 'department'>('subject');
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const materialTypes = [
    { value: '', label: 'All Types' },
    { value: 'syllabus', label: 'Syllabus' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'note', label: 'Notes' },
    { value: 'pyq', label: 'Previous Year Questions' },
    { value: 'video', label: 'Video Lectures' }
  ];

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    if (filterMode === 'subject' && selectedSubject) {
      fetchMaterials();
    } else if (filterMode === 'department') {
      fetchMaterials();
    }
  }, [selectedSubject, selectedType, selectedYear, selectedSemester, selectedDivision, customDivision, filterMode]);

  const fetchSubjects = async () => {
    try {
      // Check user role to determine which subjects to fetch
      const userRole = localStorage.getItem('user_role');
      let subjects: Subject[] = [];
      
      console.log('🔍 Fetching subjects for role:', userRole);
      
      if (userRole === 'faculty' || userRole === 'hod') {
        // Both Faculty and HOD: Only get assigned subjects from faculty_subjects table
        console.log('📚 Fetching assigned subjects...');
        subjects = await getMyAssignedSubjects();
        console.log('📚 Assigned subjects received:', subjects.length, subjects);
      } else {
        // Other roles: Get all subjects
        console.log('📚 Fetching all subjects...');
        subjects = await getAllSubjects();
        console.log('📚 All subjects received:', subjects.length);
      }
      
      setSubjects(subjects || []);
      
      if (subjects.length === 0) {
        if (userRole === 'faculty' || userRole === 'hod') {
          showToast('No subjects assigned to you. Contact your admin for subject assignments.', 'error');
          console.warn(`⚠️ No subjects found for ${userRole}. This might be normal if no subjects are assigned.`);
        } else {
          showToast('No subjects available in the system.', 'error');
          console.warn('⚠️ No subjects found in the system.');
        }
      } else {
        console.log('✅ Successfully loaded', subjects.length, 'subjects');
      }
    } catch (error) {
      console.error('❌ Error fetching subjects:', error);
      showToast('Failed to fetch subjects. Please check your connection and try again.', 'error');
      setSubjects([]);
    }
  };

  const fetchMaterials = async () => {
    // Skip if subject mode but no subject selected
    if (filterMode === 'subject' && !selectedSubject) return;
    
    setLoading(true);
    try {
      const params: GetStudyMaterialsParams = {};
      
      if (filterMode === 'subject') {
        params.subjectId = selectedSubject;
      } else {
        // Department mode - get user's department from localStorage
        const userDepartmentId = localStorage.getItem('department_id');
        if (userDepartmentId) {
          params.departmentId = userDepartmentId;
        }
      }
      
      if (selectedType) {
        params.type = selectedType as any;
      }
      if (selectedYear) {
        params.year = parseInt(selectedYear);
      }
      if (selectedSemester) {
        params.semester = selectedSemester;
      }
      if (selectedDivision && selectedDivision !== 'all') {
        if (selectedDivision === 'other') {
          if (customDivision.trim()) {
            params.division = customDivision.trim();
          }
        } else {
          params.division = selectedDivision;
        }
      }
      
      const response = await studyMaterialApi.getMaterials(params);
      setMaterials(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching materials:', error);
      showToast('Failed to fetch study materials', 'error');
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSuccess = () => {
    setShowUploadModal(false);
    fetchMaterials();
    showToast('Study material uploaded successfully!', 'success');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this material?')) return;
    
    try {
      await studyMaterialApi.deleteMaterial(id);
      fetchMaterials();
      showToast('Material deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting material:', error);
      showToast('Failed to delete material', 'error');
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'syllabus': return '📋';
      case 'assignment': return '📝';
      case 'note': return '📚';
      case 'pyq': return '❓';
      case 'video': return '🎥';
      default: return '📄';
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Study Materials
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {localStorage.getItem('user_role') === 'faculty' 
                ? 'Upload materials for your assigned subjects'
                : 'Manage study materials for all subjects'
              }
            </p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white !text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <span>+</span>
            Upload Material
          </button>
        </div>

        {/* Filters */}
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
          {/* Filter Mode Toggle */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter Mode
            </label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="filterMode"
                  value="subject"
                  checked={filterMode === 'subject'}
                  onChange={(e) => setFilterMode(e.target.value as 'subject' | 'department')}
                  className="mr-2"
                />
                <span className="text-gray-700 dark:text-gray-300">By Subject</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="filterMode"
                  value="department"
                  checked={filterMode === 'department'}
                  onChange={(e) => setFilterMode(e.target.value as 'subject' | 'department')}
                  className="mr-2"
                />
                <span className="text-gray-700 dark:text-gray-300">By Department/Year/Semester</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Subject Filter (only in subject mode) */}
            {filterMode === 'subject' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Subject
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose a subject...</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} ({subject.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Material Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Material Type
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {materialTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Year Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Academic Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Years</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>

            {/* Semester Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Semester
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Semesters</option>
                <option value="1">Semester 1</option>
                <option value="2">Semester 2</option>
                <option value="3">Semester 3</option>
                <option value="4">Semester 4</option>
                <option value="5">Semester 5</option>
                <option value="6">Semester 6</option>
                <option value="7">Semester 7</option>
                <option value="8">Semester 8</option>
              </select>
            </div>

            {/* Division Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Division
              </label>
              <select
                value={selectedDivision}
                onChange={(e) => setSelectedDivision(e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Divisions</option>
                <option value="A">Division A</option>
                <option value="B">Division B</option>
                <option value="C">Division C</option>
                <option value="D">Division D</option>
                <option value="other">Other</option>
              </select>
              {selectedDivision === 'other' && (
                <input
                  type="text"
                  value={customDivision}
                  onChange={(e) => setCustomDivision(e.target.value)}
                  placeholder="Enter division name"
                  className="w-full p-3 mt-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          </div>
        </div>

        {/* Materials Grid */}
        {(filterMode === 'subject' && selectedSubject) || filterMode === 'department' ? (
          <div>
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : materials.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {materials.map((material) => (
                  <StudyMaterialCard
                    key={material.id}
                    material={material}
                    onDelete={handleDelete}
                    icon={getTypeIcon(material.type)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📚</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  No materials found
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedType 
                    ? `No ${selectedType} materials available with the current filters.`
                    : 'No study materials available with the current filters.'
                  }
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {filterMode === 'subject' 
                ? (subjects.length === 0 ? 'No Subjects Available' : 'Select a Subject')
                : 'Department Materials'
              }
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {filterMode === 'subject' 
                ? (subjects.length === 0 
                    ? (localStorage.getItem('user_role') === 'faculty' 
                        ? 'No subjects are assigned to you. Contact your HOD for subject assignments.'
                        : 'No subjects are available in the system.'
                      )
                    : 'Choose a subject from the dropdown above to view study materials.'
                  )
                : 'Viewing materials from your department. Use filters to narrow down results.'
              }
            </p>
          </div>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <UploadStudyMaterial
            subjects={subjects}
            onClose={() => setShowUploadModal(false)}
            onSuccess={handleUploadSuccess}
          />
        )}

        {/* Toast */}
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
};

export default StudyMaterials;