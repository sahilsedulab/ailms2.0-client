import React, { useState, useEffect } from 'react';
import { EditableCard } from './EditableCard';
import { InfoRow } from './InfoRow';
import { getMyProfile, updateUserProfile, type User } from '../../api/userApi';
import { getMyStudentProfile, updateMyStudentProfile, type StudentProfile } from '../../api/studentProfileApi';

export const PersonalInfoCard: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    mobileNumber: '',
    dateOfBirth: '',
    gender: '',
    bio: ''
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [userResponse, profileResponse] = await Promise.all([
        getMyProfile(),
        getMyStudentProfile()
      ]);

      if (userResponse.success && userResponse.data) {
        setUser(userResponse.data);
      }

      if (profileResponse.success && profileResponse.data) {
        setStudentProfile(profileResponse.data.profile);
        setFormData({
          username: profileResponse.data.profile.username || '',
          mobileNumber: userResponse.data?.mobileNumber || '',
          dateOfBirth: profileResponse.data.profile.dateOfBirth 
            ? profileResponse.data.profile.dateOfBirth.split('T')[0] 
            : '',
          gender: profileResponse.data.profile.gender || '',
          bio: profileResponse.data.profile.bio || ''
        });
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);

    try {
      // Update user mobile number
      const userUpdate = await updateUserProfile({
        mobileNumber: formData.mobileNumber
      });

      // Update student profile
      const profileUpdate = await updateMyStudentProfile({
        username: formData.username,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        bio: formData.bio
      });

      if (userUpdate.success && profileUpdate.success) {
        setIsEditing(false);
        await fetchData();
      } else {
        setError('Failed to update profile');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (user && studentProfile) {
      setFormData({
        username: studentProfile.username || '',
        mobileNumber: user.mobileNumber || '',
        dateOfBirth: studentProfile.dateOfBirth 
          ? studentProfile.dateOfBirth.split('T')[0] 
          : '',
        gender: studentProfile.gender || '',
        bio: studentProfile.bio || ''
      });
    }
    setIsEditing(false);
    setError(null);
  };

  return (
    <EditableCard
      title="Personal Information"
      icon="👤"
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
              Username
            </label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="Enter username"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-500 dark:text-gray-400 cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Email cannot be changed</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Mobile Number
            </label>
            <input
              type="tel"
              value={formData.mobileNumber}
              onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              placeholder="+91 1234567890"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Date of Birth
              </label>
              <input
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Gender
              </label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="" className="bg-white dark:bg-gray-800">Select Gender</option>
                <option value="Male" className="bg-white dark:bg-gray-800">Male</option>
                <option value="Female" className="bg-white dark:bg-gray-800">Female</option>
                <option value="Other" className="bg-white dark:bg-gray-800">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Bio
            </label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Tell us about yourself..."
              rows={4}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <InfoRow
            icon="@"
            label="Username"
            value={formData.username}
            iconBg="bg-purple-100 dark:bg-purple-900/30"
          />
          <InfoRow
            icon="✉️"
            label="Email Address"
            value={user?.email || 'Not set'}
            iconBg="bg-pink-100 dark:bg-pink-900/30"
          />
          <InfoRow
            icon="📱"
            label="Mobile Number"
            value={formData.mobileNumber}
            iconBg="bg-purple-100 dark:bg-purple-900/30"
          />
          <InfoRow
            icon="🎂"
            label="Date of Birth"
            value={formData.dateOfBirth ? new Date(formData.dateOfBirth).toLocaleDateString() : 'Not set'}
            iconBg="bg-pink-100 dark:bg-pink-900/30"
          />
          <InfoRow
            icon="⚧"
            label="Gender"
            value={formData.gender || 'Not set'}
            iconBg="bg-purple-100 dark:bg-purple-900/30"
          />
          <InfoRow
            icon="✍️"
            label="Bio"
            value={formData.bio || 'Not set'}
            iconBg="bg-blue-100 dark:bg-blue-900/30"
          />
        </div>
      )}
    </EditableCard>
  );
};
