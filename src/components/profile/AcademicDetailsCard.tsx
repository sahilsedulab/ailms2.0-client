import React, { useState, useEffect } from 'react';
import { EditableCard } from './EditableCard';
import { InfoRow } from './InfoRow';
import { getMyProfile, updateUserProfile, type User } from '../../api/userApi';
import { getDepartmentsByCollege } from '../../api/organizationApi';

export const AcademicDetailsCard: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    departmentId: '',
    year: 1,
    semester: '1',
    division: ''
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await getMyProfile();
      if (response.success && response.data) {
        setUser(response.data);
        setFormData({
          departmentId: response.data.departmentId || '',
          year: response.data.year || 1,
          semester: response.data.semester || '1',
          division: response.data.division || ''
        });

        // Fetch departments
        if (response.data.collegeId) {
          const result = await getDepartmentsByCollege(response.data.collegeId);
          if (result.departments && Array.isArray(result.departments)) {
            setDepartments(result.departments);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch user data:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);

    try {
      const response = await updateUserProfile(formData);
      if (response.success) {
        setIsEditing(false);
        await fetchData(); // Refresh data
      } else {
        setError(response.error || 'Failed to update');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    // Reset form data
    if (user) {
      setFormData({
        departmentId: user.departmentId || '',
        year: user.year || 1,
        semester: user.semester || '1',
        division: user.division || ''
      });
    }
    setIsEditing(false);
    setError(null);
  };

  const getDepartmentName = () => {
    const dept = departments.find(d => d.id === formData.departmentId);
    return dept?.name || 'Not set';
  };

  return (
    <EditableCard
      title="Academic Details"
      icon="🎓"
      isEditing={isEditing}
      isSaving={isSaving}
      onEdit={() => setIsEditing(true)}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      {error && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 px-4 py-2 rounded-lg mb-4">
          {error}
        </div>
      )}

      {isEditing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Department
            </label>
            <select
              value={formData.departmentId}
              onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="" className="bg-white dark:bg-gray-800">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id} className="bg-white dark:bg-gray-800">
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Year
              </label>
              <select
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="1" className="bg-white dark:bg-gray-800">1st Year</option>
                <option value="2" className="bg-white dark:bg-gray-800">2nd Year</option>
                <option value="3" className="bg-white dark:bg-gray-800">3rd Year</option>
                <option value="4" className="bg-white dark:bg-gray-800">4th Year</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Semester
              </label>
              <select
                value={formData.semester}
                onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                  <option key={sem} value={sem.toString()} className="bg-white dark:bg-gray-800">
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Division (Optional)
            </label>
            <input
              type="text"
              value={formData.division}
              onChange={(e) => setFormData({ ...formData, division: e.target.value })}
              placeholder="e.g., A, B, C"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <InfoRow
            icon="🏛️"
            label="Department"
            value={getDepartmentName()}
            iconBg="bg-blue-100 dark:bg-blue-900/30"
          />
          <InfoRow
            icon="📚"
            label="Current Year"
            value={`Year ${formData.year}`}
            iconBg="bg-cyan-100 dark:bg-cyan-900/30"
          />
          <InfoRow
            icon="📅"
            label="Current Semester"
            value={`Semester ${formData.semester}`}
            iconBg="bg-indigo-100 dark:bg-indigo-900/30"
          />
          {formData.division && (
            <InfoRow
              icon="👥"
              label="Division"
              value={formData.division}
              iconBg="bg-purple-100 dark:bg-purple-900/30"
            />
          )}
        </div>
      )}
    </EditableCard>
  );
};
