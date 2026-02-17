import React, { useState } from 'react';
import { studyMaterialApi } from '../api/studyMaterialApi';

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface UploadStudyMaterialProps {
  subjects: Subject[];
  onClose: () => void;
  onSuccess: () => void;
}

const UploadStudyMaterial: React.FC<UploadStudyMaterialProps> = ({
  subjects,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'note' as 'syllabus' | 'assignment' | 'pyq' | 'note' | 'video',
    subjectId: '',
    tags: '', // For video materials
    // New academic context fields - now mandatory
    year: '',
    semester: '',
    division: [] as string[], // Multi-select divisions from checkboxes
    additionalDivisions: '', // Text field for extra divisions
    // Assignment-specific fields
    dueDate: '',
    totalMarks: '',
    acceptingSubmissions: true
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const materialTypes = [
    { value: 'note', label: 'Notes' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'syllabus', label: 'Syllabus' },
    { value: 'pyq', label: 'Previous Year Questions' },
    { value: 'video', label: 'Video Lecture' }
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (name === 'year') {
      // Reset semester when year changes
      setFormData(prev => ({ ...prev, [name]: value, semester: '' }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleDivisionChange = (division: string) => {
    setFormData(prev => ({
      ...prev,
      division: prev.division.includes(division)
        ? prev.division.filter(d => d !== division)
        : [...prev.division, division]
    }));
  };

  // Get available semesters based on selected year
  const getAvailableSemesters = () => {
    const year = parseInt(formData.year);
    if (!year) return [];
    
    const semesterMap: { [key: number]: number[] } = {
      1: [1, 2],
      2: [3, 4],
      3: [5, 6],
      4: [7, 8]
    };
    
    return semesterMap[year] || [];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Different validation based on material type
      if (formData.type === 'video') {
        // Video file validation
        const allowedVideoTypes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
        if (!allowedVideoTypes.includes(selectedFile.type)) {
          setError('Please select a valid video file (MP4, MPEG, MOV, AVI, WebM)');
          return;
        }
        
        // Video file size limit (500MB)
        if (selectedFile.size > 500 * 1024 * 1024) {
          setError('Video file size must be less than 500MB');
          return;
        }
      } else {
        // Only PDF files allowed for study materials
        if (selectedFile.type !== 'application/pdf') {
          setError('Please select a PDF file only');
          return;
        }
        
        // PDF file size limit (20MB)
        if (selectedFile.size > 20 * 1024 * 1024) {
          setError('File size must be less than 20MB');
          return;
        }
      }
      
      setFile(selectedFile);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    if (!formData.title.trim()) {
      setError('Please enter a title');
      return;
    }

    if (!formData.subjectId) {
      setError('Please select a subject');
      return;
    }

    if (!formData.year) {
      setError('Please select an academic year');
      return;
    }

    if (!formData.semester) {
      setError('Please select a semester');
      return;
    }

    // Combine divisions from checkboxes and text field
    const combinedDivisions = [...formData.division];
    
    // Parse additional divisions from text field
    if (formData.additionalDivisions.trim()) {
      // Parse consecutive letters (e.g., "ABC" -> ["A", "B", "C"])
      const additionalDivs = formData.additionalDivisions
        .trim()
        .toUpperCase()
        .split('')
        .filter(div => div.match(/[A-Z]/) && !combinedDivisions.includes(div));
      
      combinedDivisions.push(...additionalDivs);
    }

    if (combinedDivisions.length === 0) {
      setError('Please select at least one division or enter additional divisions');
      return;
    }

    setUploading(true);
    setError('');

    try {
      if (formData.type === 'video') {
        // Upload video to YouTube and create study material
        await studyMaterialApi.uploadVideoMaterial(file, {
          title: formData.title,
          description: formData.description,
          tags: formData.tags,
          subjectId: formData.subjectId
        });
      } else {
        // Upload regular file and create study material
        const materialData = {
          title: formData.title,
          description: formData.description,
          type: formData.type,
          subjectId: formData.subjectId,
          // New academic context fields - now mandatory
          year: parseInt(formData.year),
          semester: formData.semester,
          division: combinedDivisions, // Use combined divisions
          // Assignment-specific fields
          ...(formData.type === 'assignment' && {
            dueDate: formData.dueDate || undefined,
            totalMarks: formData.totalMarks ? parseInt(formData.totalMarks) : undefined,
            acceptingSubmissions: formData.acceptingSubmissions ? 1 : 0
          })
        };

        await studyMaterialApi.uploadMaterialWithFile(file, materialData);
      }
      
      onSuccess();
    } catch (error: any) {
      console.error('Upload error:', error);
      setError(error.response?.data?.message || 'Failed to upload study material');
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf': return '📄';
      case 'jpg':
      case 'jpeg':
      case 'png': return '🖼️';
      case 'mp4':
      case 'mpeg':
      case 'mov':
      case 'avi':
      case 'webm': return '🎥';
      default: return '📎';
    }
  };

  return (
    <div className="fixed inset-0 z-50 p-4 flex items-center justify-center bg-black/30 dark:bg-black/70 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Upload Study Material
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                placeholder="Enter material title..."
                required
              />
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Subject *
              </label>
              <select
                name="subjectId"
                value={formData.subjectId}
                onChange={handleInputChange}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select a subject...</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} ({subject.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Material Type *
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                required
              >
                {materialTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Academic Context Fields - Now Mandatory */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Year */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Academic Year *
                </label>
                <select
                  name="year"
                  value={formData.year}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select year</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>

              {/* Semester */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Semester *
                </label>
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={!formData.year}
                >
                  <option value="">Select semester</option>
                  {getAvailableSemesters().map(sem => (
                    <option key={sem} value={sem.toString()}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
                {!formData.year && (
                  <p className="text-xs text-gray-500 mt-1">
                    Please select a year first
                  </p>
                )}
              </div>
            </div>

            {/* Division Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Divisions *
              </label>
              
              {/* Checkbox Options */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                {['A', 'B', 'C', 'D'].map(division => (
                  <label key={division} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.division.includes(division)}
                      onChange={() => handleDivisionChange(division)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Division {division}
                    </span>
                  </label>
                ))}
              </div>
              
              {/* Additional Divisions Text Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Additional Divisions (Optional)
                </label>
                <input
                  type="text"
                  name="additionalDivisions"
                  value={formData.additionalDivisions}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter consecutive letters (e.g., EFG)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter consecutive letters (e.g., "EFG" will create divisions E, F, G). These will be combined with the selected checkboxes above.
                </p>
              </div>
              
              {/* Preview Combined Divisions */}
              {(formData.division.length > 0 || formData.additionalDivisions.trim()) && (
                <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
                    Selected Divisions:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {/* Show checkbox selections */}
                    {formData.division.map(division => (
                      <span key={division} className="inline-block bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-200 px-2 py-1 rounded text-sm">
                        {division}
                      </span>
                    ))}
                    {/* Show additional divisions */}
                    {formData.additionalDivisions.trim() && 
                      formData.additionalDivisions
                        .trim()
                        .toUpperCase()
                        .split('')
                        .filter(div => div.match(/[A-Z]/) && !formData.division.includes(div))
                        .map(division => (
                          <span key={division} className="inline-block bg-green-100 dark:bg-green-800 text-green-800 dark:text-green-200 px-2 py-1 rounded text-sm">
                            {division}
                          </span>
                        ))
                    }
                  </div>
                </div>
              )}
              
              <p className="text-xs text-gray-500 mt-2">
                Select from the options above and/or enter consecutive letters in the text field (e.g., "EFG")
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                placeholder="Enter description (optional)..."
              />
            </div>

            {/* Tags (for video materials) */}
            {formData.type === 'video' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tags
                </label>
                <input
                  type="text"
                  name="tags"
                  value={formData.tags}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter tags separated by commas (optional)..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Example: education, tutorial, programming
                </p>
              </div>
            )}

            {/* Assignment-specific fields */}
            {formData.type === 'assignment' && (
              <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200">
                  Assignment Settings
                </h3>
                
                {/* Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Due Date
                  </label>
                  <input
                    type="datetime-local"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Leave empty if no specific due date
                  </p>
                </div>

                {/* Total Marks */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    name="totalMarks"
                    value={formData.totalMarks}
                    onChange={handleInputChange}
                    min="1"
                    max="1000"
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter total marks (e.g., 100)"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Maximum marks for this assignment
                  </p>
                </div>

                {/* Accepting Submissions */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name="acceptingSubmissions"
                    checked={formData.acceptingSubmissions}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  />
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Accept student submissions
                  </label>
                </div>
                <p className="text-xs text-gray-500">
                  Students can submit their assignments if this is enabled. You can toggle this later.
                </p>
              </div>
            )}

            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {formData.type === 'video' ? 'Video File *' : 'File *'}
              </label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept={formData.type === 'video' 
                    ? "video/mp4,video/mpeg,video/quicktime,video/x-msvideo,video/webm"
                    : ".pdf"
                  }
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  {file ? (
                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                      <span className="text-2xl">{getFileIcon(file.name)}</span>
                      <div className="text-left">
                        <div className="font-medium">{file.name}</div>
                        <div className="text-sm text-gray-500">
                          ({(file.size / 1024 / 1024).toFixed(2)} MB)
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="text-4xl mb-2">
                        {formData.type === 'video' ? '🎥' : '📁'}
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-1">
                        Click to select a {formData.type === 'video' ? 'video' : 'file'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formData.type === 'video' 
                          ? 'MP4, MPEG, MOV, AVI, WebM (max 500MB)'
                          : 'PDF only (max 20MB)'
                        }
                      </p>
                    </>
                  )}
                </label>
              </div>
              
              {formData.type === 'video' && (
                <div className="mt-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                  <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                    <strong>Note:</strong> Videos will be uploaded to YouTube as private. 
                    You can change privacy settings later from the video management section.
                  </p>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 !text-white rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Uploading...
                  </>
                ) : (
                  'Upload Material'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UploadStudyMaterial;