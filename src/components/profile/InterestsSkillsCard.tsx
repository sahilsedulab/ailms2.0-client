import React, { useState, useEffect } from 'react';
import { EditableCard } from './EditableCard';
import { getMyStudentProfile, updateMyStudentProfile, type StudentProfile } from '../../api/studentProfileApi';

export const InterestsSkillsCard: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [formData, setFormData] = useState({
    skills: [] as string[],
    interests: [] as string[]
  });
  const [skillsInput, setSkillsInput] = useState('');
  const [interestsInput, setInterestsInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await getMyStudentProfile();
      if (response.success && response.data) {
        setStudentProfile(response.data.profile);
        const skills = response.data.profile.skills || [];
        const interests = response.data.profile.interests || [];
        
        setFormData({
          skills,
          interests
        });
        setSkillsInput(skills.join(', '));
        setInterestsInput(interests.join(', '));
      }
    } catch (err) {
      console.error('Failed to fetch student profile:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);

    try {
      const response = await updateMyStudentProfile({
        skills: formData.skills,
        interests: formData.interests
      });

      if (response.success) {
        setIsEditing(false);
        await fetchData();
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
    if (studentProfile) {
      const skills = studentProfile.skills || [];
      const interests = studentProfile.interests || [];
      
      setFormData({ skills, interests });
      setSkillsInput(skills.join(', '));
      setInterestsInput(interests.join(', '));
    }
    setIsEditing(false);
    setError(null);
  };

  const handleSkillsChange = (value: string) => {
    setSkillsInput(value);
    const skillsArray = value.split(',').map(item => item.trim()).filter(item => item);
    setFormData({ ...formData, skills: skillsArray });
  };

  const handleInterestsChange = (value: string) => {
    setInterestsInput(value);
    const interestsArray = value.split(',').map(item => item.trim()).filter(item => item);
    setFormData({ ...formData, interests: interestsArray });
  };

  return (
    <EditableCard
      title="Interests & Skills"
      icon="✨"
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
              Technical Skills
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => handleSkillsChange(e.target.value)}
              placeholder="e.g., Python, JavaScript, React, Machine Learning"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Separate skills with commas</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Interests
            </label>
            <input
              type="text"
              value={interestsInput}
              onChange={(e) => handleInterestsChange(e.target.value)}
              placeholder="e.g., AI, Web Development, Music, Photography"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Separate interests with commas</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Skills Section */}
          <div>
            <h4 className="text-purple-600 dark:text-purple-400 font-semibold mb-3 flex items-center gap-2">
              <span>💻</span>
              Technical Skills
            </h4>
            {formData.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {formData.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-sm border border-purple-200 dark:border-purple-700 hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-gray-500 dark:text-gray-400 italic text-sm bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                No skills added yet. Click "Edit" to add your technical skills!
              </div>
            )}
          </div>

          {/* Interests Section */}
          <div>
            <h4 className="text-cyan-600 dark:text-cyan-400 font-semibold mb-3 flex items-center gap-2">
              <span>🎯</span>
              Interests
            </h4>
            {formData.interests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {formData.interests.map((interest, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 rounded-full text-sm border border-cyan-200 dark:border-cyan-700 hover:bg-cyan-200 dark:hover:bg-cyan-900/50 transition-colors"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-gray-500 dark:text-gray-400 italic text-sm bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                No interests added yet. Click "Edit" to add your interests!
              </div>
            )}
          </div>
        </div>
      )}
    </EditableCard>
  );
};
