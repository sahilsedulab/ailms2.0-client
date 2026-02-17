import React, { useState, useEffect } from 'react';
import { studyMaterialApi } from '../api/studyMaterialApi';
import type { StudyMaterial, GetStudyMaterialsParams } from '../api/studyMaterialApi';
import { getSubjectsByCourse } from '../api/organizationApi';
import type { Subject } from '../api/organizationApi';
import StudyMaterialCard from './StudyMaterialCard';
import { Toast } from './Toast';
import { getMyProfile } from '../api/userApi';

const StudyMaterialsStudent: React.FC = () => {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const materialTypes = [
    { value: '', label: 'All Types' },
    { value: 'syllabus', label: 'Syllabus' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'note', label: 'Notes' },
    { value: 'pyq', label: 'Previous Year Questions' }
  ];

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      fetchMaterials();
    }
  }, [selectedSubject, selectedType]);

  const fetchSubjects = async () => {
    try {
      // Get student's enrolled course ID
      let courseId = localStorage.getItem('course_id') || '';
      
      // If courseId is not in localStorage, fetch from user profile
      if (!courseId) {
        try {
          const response = await getMyProfile();
          if (response.success && response.data?.courseId) {
            courseId = response.data.courseId;
            localStorage.setItem('course_id', courseId);
          }
        } catch (error) {
          console.error('Error fetching user course ID:', error);
        }
      }

      // Fetch subjects for the student's enrolled course only
      if (courseId) {
        const response = await getSubjectsByCourse(courseId);
        if (response.success && response.subjects) {
          setSubjects(response.subjects || []);
        } else {
          setSubjects([]);
        }
      } else {
        setSubjects([]);
      }
    } catch (error) {
      console.error('Error fetching subjects:', error);
      showToast('Failed to fetch subjects', 'error');
    }
  };

  const fetchMaterials = async () => {
    // Skip if no subject selected
    if (!selectedSubject) return;
    
    setLoading(true);
    try {
      const params: GetStudyMaterialsParams = {
        subjectId: selectedSubject
      };
      
      // For students, automatically filter by their year, semester, and division
      const userRole = localStorage.getItem('user_role');
      if (userRole === 'student') {
        const userYear = localStorage.getItem('user_year');
        const userSemester = localStorage.getItem('user_semester');
        const userDivision = localStorage.getItem('user_division');
        
        if (userYear) {
          params.year = parseInt(userYear);
        }
        if (userSemester) {
          params.semester = userSemester;
        }
        if (userDivision) {
          params.division = userDivision;
        }
      }
      
      // Apply type filter if selected
      if (selectedType) {
        params.type = selectedType as any;
      }
      
      const response = await studyMaterialApi.getMaterials(params);
      setMaterials(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching materials:', error);
      showToast('Failed to fetch study materials', 'error');
    } finally {
      setLoading(false);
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
      default: return '📄';
    }
  };

  // Student version - no delete functionality
  const handleDelete = () => {
    // Students cannot delete materials
    showToast('You do not have permission to delete materials', 'error');
  };

  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Study Materials
          </h1>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            📚 Browse and download study materials
          </div>
        </div>

        {/* Filters */}
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Subject Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Subject *
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Choose a subject...</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} ({subject.code})
                  </option>
                ))}
              </select>
            </div>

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
          </div>
        </div>

        {/* Materials Grid */}
        {selectedSubject ? (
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
                    isStudent={true}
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
                    ? `No ${selectedType} materials available for this subject.`
                    : 'No study materials available for this subject.'
                  }
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {subjects.length === 0 ? 'No Subjects Available' : 'Select a Subject'}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {subjects.length === 0 
                ? 'No subjects are available in the system.'
                : 'Choose a subject from the dropdown above to view study materials.'
              }
            </p>
          </div>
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

export default StudyMaterialsStudent;