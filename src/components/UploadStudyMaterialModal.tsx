import React, { useState, useEffect } from 'react';
import { studyMaterialApi } from '../api/studyMaterialApi';

interface Subject {
  id: string;
  name: string;
  code: string;
  year?: number;
  semester?: string;
}

interface UploadStudyMaterialModalProps {
  subjects: Subject[];
  onClose: () => void;
  onSuccess: () => void;
  preSelectedSubjectId?: string;
}

const UploadStudyMaterialModal: React.FC<UploadStudyMaterialModalProps> = ({
  subjects,
  onClose,
  onSuccess,
  preSelectedSubjectId
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'note' as 'syllabus' | 'assignment' | 'pyq' | 'note' | 'video',
    subjectId: preSelectedSubjectId || '',
    tags: '',
    year: '',
    semester: '',
    divisions: [] as string[],
    customDivisions: '',
    dueDate: '',
    totalMarks: '',
    acceptingSubmissions: true
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [availableSemesters, setAvailableSemesters] = useState<{ value: string; label: string }[]>([]);

  const materialTypes = [
    { value: 'note', label: 'Notes' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'syllabus', label: 'Syllabus' },
    { value: 'pyq', label: 'Previous Year Questions' },
    { value: 'video', label: 'Video Lecture' }
  ];

  const divisionOptions = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleDivisionChange = (division: string) => {
    setFormData(prev => ({
      ...prev,
      divisions: prev.divisions.includes(division)
        ? prev.divisions.filter(d => d !== division)
        : [...prev.divisions, division]
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (formData.type === 'video') {
        const allowedVideoTypes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
        if (!allowedVideoTypes.includes(selectedFile.type)) {
          setError('Please select a valid video file (MP4, MPEG, MOV, AVI, WebM)');
          return;
        }
        if (selectedFile.size > 500 * 1024 * 1024) {
          setError('Video file size must be less than 500MB');
          return;
        }
      } else {
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
        if (!allowedTypes.includes(selectedFile.type)) {
          setError('Please select a PDF, JPEG, or PNG file');
          return;
        }
        if (selectedFile.size > 20 * 1024 * 1024) {
          setError('File size must be less than 20MB');
          return;
        }
      }
      
      setFile(selectedFile);
      setError('');
    }
  };

  const getCombinedDivisions = () => {
    const customDivs = formData.customDivisions
      .split(',')
      .map(d => d.trim())
      .filter(d => d.length > 0);
    
    return [...formData.divisions, ...customDivs];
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

    setUploading(true);
    setError('');

    try {
      // Combine selected divisions and custom divisions
      const allDivisions = getCombinedDivisions();
      const divisionsString = allDivisions.length > 0 ? allDivisions.join(',') : undefined;

      if (formData.type === 'video') {
        await studyMaterialApi.uploadVideoMaterial(file, {
          title: formData.title,
          description: formData.description,
          tags: formData.tags,
          subjectId: formData.subjectId,
          year: formData.year ? parseInt(formData.year) : undefined,
          semester: formData.semester || undefined,
          divisions: divisionsString
        });
      } else {
        const materialData = {
          title: formData.title,
          description: formData.description,
          type: formData.type,
          subjectId: formData.subjectId,
          year: formData.year ? parseInt(formData.year) : undefined,
          semester: formData.semester || undefined,
          divisions: divisionsString,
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

  const combinedDivisions = getCombinedDivisions();

  return (
    <div className="fixed inset-0 z-50 p-4 flex items-center justify-center bg-black/30 dark:bg-black/70 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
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
                disabled={!!preSelectedSubjectId}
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

            {/* Year & Semester */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Year */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Academic Year
                </label>
                <select
                  name="year"
                  value={formData.year}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select year (optional)</option>
                  <option value="1">Year 1</option>
                  <option value="2">Year 2</option>
                  <option value="3">Year 3</option>
                  <option value="4">Year 4</option>
                </select>
              </div>

              {/* Semester */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Semester
                </label>
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={handleInputChange}
                  disabled={!formData.year}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">
                    {formData.year ? 'Select semester (optional)' : 'Select year first'}
                  </option>
                  {availableSemesters.map((sem) => (
                    <option key={sem.value} value={sem.value}>
                      {sem.label}
                    </option>
                  ))}
                </select>
                {formData.year && (
                  <p className="text-xs text-gray-500 mt-1">
                    Year {formData.year} → Semester {availableSemesters.map(s => s.value).join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* Divisions */}
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Divisions
              </label>
              
              {/* Standard Divisions Checkboxes */}
              <div className="flex flex-wrap gap-3 mb-3">
                {divisionOptions.map((division) => (
                  <label
                    key={division}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={formData.divisions.includes(division)}
                      onChange={() => handleDivisionChange(division)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      Division {division}
                    </span>
                  </label>
                ))}
              </div>

              {/* Custom Divisions Text Field */}
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                  Custom Divisions (comma-separated)
                </label>
                <input
                  type="text"
                  name="customDivisions"
                  value={formData.customDivisions}
                  onChange={handleInputChange}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Special Batch, Evening Batch"
                />
              </div>

              {/* Combined Divisions Preview */}
              {combinedDivisions.length > 0 && (
                <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    <strong>Selected divisions ({combinedDivisions.length}):</strong> {combinedDivisions.join(', ')}
                  </p>
                </div>
              )}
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
                    : ".pdf,.jpg,.jpeg,.png"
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
                          : 'PDF, JPEG, PNG (max 20MB)'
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
                disabled={uploading}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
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

export default UploadStudyMaterialModal;
