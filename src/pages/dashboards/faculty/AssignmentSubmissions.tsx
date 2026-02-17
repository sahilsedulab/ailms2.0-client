import React, { useState, useEffect } from 'react';
import { studyMaterialApi, getMyAssignedSubjects } from '../../../api/studyMaterialApi';
import { assignmentSubmissionApi } from '../../../api/assignmentSubmissionApi';
import type { StudyMaterial } from '../../../api/studyMaterialApi';
import type { SubmissionStats } from '../../../api/assignmentSubmissionApi';
import AssignmentSubmissionsManager from '../../../components/AssignmentSubmissionsManager';
import { formatNumber } from '@/utils/numberUtils';

interface AssignmentWithSubmissions extends StudyMaterial {
  subjectName: string;
  submissionCount: number;
  pendingCount: number;
  gradedCount: number;
  stats?: SubmissionStats;
}

const FacultyAssignmentSubmissions: React.FC = () => {
  const [assignments, setAssignments] = useState<AssignmentWithSubmissions[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedSemester, setSelectedSemester] = useState<string>('');
  const [selectedDivision, setSelectedDivision] = useState<string>('');
  const [customDivision, setCustomDivision] = useState<string>('');
  const [selectedAssignment, setSelectedAssignment] = useState<StudyMaterial | null>(null);
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalAssignments: 0,
    totalSubmissions: 0,
    pendingGrading: 0,
    averageGrade: 0
  });

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      fetchAssignments();
    }
  }, [selectedSubject, selectedYear, selectedSemester, selectedDivision, customDivision]);

  const fetchSubjects = async () => {
    try {
      // Both Faculty and HOD get their assigned subjects from faculty_subjects table
      const userRole = localStorage.getItem('user_role');
      let subjectsData: any[] = [];
      
      if (userRole === 'faculty' || userRole === 'hod') {
        subjectsData = await getMyAssignedSubjects();
      }
      
      setSubjects(subjectsData || []);
      
      if (subjectsData.length === 0) {
        console.warn(`No subjects assigned to ${userRole}`);
      }
    } catch (error) {
      console.error('Error fetching subjects:', error);
      setSubjects([]);
    }
  };

  const fetchAssignments = async () => {
    if (!selectedSubject) return;
    
    setLoading(true);
    try {
      // Fetch assignments for the selected subject
      const response = await studyMaterialApi.getMaterials({
        subjectId: selectedSubject,
        type: 'assignment',
        year: selectedYear ? parseInt(selectedYear) : undefined,
        semester: selectedSemester || undefined,
        division: selectedDivision === 'other' ? customDivision.trim() || undefined : selectedDivision || undefined
      });
      
      const assignmentMaterials = Array.isArray(response.data) ? response.data : [];
      const subject = subjects.find(s => s.id === selectedSubject);
      
      // Fetch submission stats for each assignment
      const assignmentsWithStats: AssignmentWithSubmissions[] = [];
      let totalSubmissions = 0;
      let totalPendingGrading = 0;
      let totalGradedSubmissions = 0;
      let totalMarks = 0;
      
      for (const assignment of assignmentMaterials) {
        try {
          const submissionsResponse = await assignmentSubmissionApi.getAssignmentSubmissions(assignment.id);
          const stats = submissionsResponse.stats;
          
          assignmentsWithStats.push({
            ...assignment,
            subjectName: subject?.name || 'Unknown Subject',
            submissionCount: stats?.submittedCount || 0,
            pendingCount: stats?.pendingCount || 0,
            gradedCount: stats?.gradedCount || 0,
            stats
          });
          
          if (stats) {
            totalSubmissions += stats.submittedCount;
            totalPendingGrading += (stats.submittedCount - stats.gradedCount);
            totalGradedSubmissions += stats.gradedCount;
            if (stats.averageMarks) {
              totalMarks += stats.averageMarks * stats.gradedCount;
            }
          }
        } catch (error) {
          console.error(`Error fetching submissions for assignment ${assignment.id}:`, error);
          assignmentsWithStats.push({
            ...assignment,
            subjectName: subject?.name || 'Unknown Subject',
            submissionCount: 0,
            pendingCount: 0,
            gradedCount: 0
          });
        }
      }
      
      setAssignments(assignmentsWithStats);
      
      // Calculate overall stats
      setStats({
        totalAssignments: assignmentsWithStats.length,
        totalSubmissions,
        pendingGrading: totalPendingGrading,
        averageGrade: totalGradedSubmissions > 0 ? totalMarks / totalGradedSubmissions : 0
      });
      
    } catch (error) {
      console.error('Error fetching assignments:', error);
      setAssignments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewSubmissions = (assignment: StudyMaterial) => {
    setSelectedAssignment(assignment);
    setShowSubmissionsModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            My Assignment Submissions
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            View and grade student submissions for your assignments
          </p>
        </div>

        {/* Overall Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">My Assignments</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{formatNumber(stats.totalAssignments)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 dark:bg-green-900/20">
                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Submissions</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{formatNumber(stats.totalSubmissions)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100 dark:bg-yellow-900/20">
                <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending Grading</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{formatNumber(stats.pendingGrading)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 dark:bg-purple-900/20">
                <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Grade</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {stats.averageGrade > 0 ? `${stats.averageGrade.toFixed(1)}%` : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Subject Filter */}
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

            {/* Year Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Year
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
          
          {subjects.length === 0 && (
            <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-4">
              No subjects assigned to you. Contact your HOD for subject assignments.
            </p>
          )}
        </div>

        {/* Assignments List */}
        {selectedSubject ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : assignments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Assignment
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Due Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Submissions
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {assignments.map((assignment) => (
                      <tr key={assignment.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
                                <svg className="w-5 h-5 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {assignment.title}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {assignment.subjectName}
                              </div>
                              {assignment.totalMarks && (
                                <div className="text-xs text-gray-400">
                                  Max Marks: {assignment.totalMarks}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {assignment.dueDate ? formatDate(assignment.dueDate) : 'No due date'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            Total: {assignment.submissionCount}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleViewSubmissions(assignment)}
                            className="text-orange-600 hover:text-orange-900 dark:text-orange-400 dark:hover:text-orange-300 mr-4"
                          >
                            View Submissions
                          </button>
                          {assignment.acceptingSubmissions === 1 ? (
                            <span className="text-green-600 dark:text-green-400 text-xs">
                              ✓ Open
                            </span>
                          ) : (
                            <span className="text-red-600 dark:text-red-400 text-xs">
                              ✗ Closed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  No Assignments Found
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  You haven't created any assignments for this subject yet.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🎯</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {subjects.length === 0 ? 'No Subjects Assigned' : 'Select a Subject'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {subjects.length === 0 
                  ? 'No subjects are assigned to you. Contact your HOD for subject assignments.'
                  : 'Choose a subject from the dropdown above to view assignment submissions.'
                }
              </p>
            </div>
          </div>
        )}

        {/* Assignment Submissions Modal */}
        {selectedAssignment && (
          <AssignmentSubmissionsManager
            assignment={selectedAssignment}
            isOpen={showSubmissionsModal}
            onClose={() => {
              setShowSubmissionsModal(false);
              setSelectedAssignment(null);
              // Refresh data after closing modal
              if (selectedSubject) {
                fetchAssignments();
              }
            }}
          />
        )}
      </div>
    </div>
  );
};

export default FacultyAssignmentSubmissions;