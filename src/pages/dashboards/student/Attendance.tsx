import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { AttendanceIcon, BookIcon, CalendarIcon, CheckCircleIcon, ChartIcon } from '../../../components/icons/DashboardIcons';
import { 
  getMyAttendance, 
  getAttendanceByDateRange, 
  getAttendanceBySubject,
  getAttendanceSummary,
  updateAttendance,
  deleteAttendance,
  verifyAttendance,
  type AttendanceRecord,
  type UpdateAttendanceRequest
} from '../../../api/attendanceApi';
import Notification from '../../../components/Notification';
import { formatNumber } from '@/utils/numberUtils';

interface AttendanceRecordUI {
  id: string;
  courseName: string;
  courseCode: string;
  totalClasses: number;
  attended: number;
  late: number;
  percentage: number;
  status: 'good' | 'warning' | 'critical';
}

const StudentAttendance: React.FC = () => {
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<{start: string, end: string}>({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
 const [attendanceSummary, setAttendanceSummary] = useState<any>(null);
  const [rawAttendanceData, setRawAttendanceData] = useState<AttendanceRecord[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<Array<{id: string, name: string, code: string}>>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<AttendanceRecord | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
    isVisible: boolean;
  }>({
    type: 'info',
    message: '',
    isVisible: false,
  });

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({
      type,
      message,
      isVisible: true,
    });
  };

  const hideNotification = () => {
    setNotification(prev => ({ ...prev, isVisible: false }));
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  useEffect(() => {
    if (selectedDateRange.start && selectedDateRange.end) {
      fetchFilteredAttendance();
    }
  }, [selectedDateRange, selectedSubject]);

const fetchAttendance = async () => {
  setLoading(true);
  setError(null);

  try {
    const [attendanceResponse, summaryResponse] = await Promise.all([
      getMyAttendance(),
      getAttendanceSummary()
    ]);

    // Raw attendance (for table + filters)
    if (attendanceResponse.success && attendanceResponse.data) {
      setRawAttendanceData(attendanceResponse.data);

      // Extract subjects
      const subjects = Array.from(
        new Map(
          attendanceResponse.data
            .filter(record => record.lecture?.subject)
            .map(record => [
              record.lecture!.subject!.id,
              {
                id: record.lecture!.subject!.id,
                name: record.lecture!.subject!.name,
                code: record.lecture!.subject!.code
              }
            ])
        ).values()
      );

      setAvailableSubjects(subjects);
    }

    // Attendance summary (main dashboard data)
    if (summaryResponse.success && summaryResponse.data) {
      setAttendanceSummary(summaryResponse.data);
    } else {
      setError(summaryResponse.error || 'Failed to fetch attendance summary');
    }

  } catch (error: any) {
    setError(error.message || 'Failed to fetch attendance data');
  } finally {
    setLoading(false);
  }
};


  const fetchFilteredAttendance = async () => {
    if (!selectedDateRange.start || !selectedDateRange.end) return;

    try {
      let filteredData: AttendanceRecord[] = [];

      if (selectedSubject) {
        // Filter by subject
        const subjectResponse = await getAttendanceBySubject(selectedSubject);
        if (subjectResponse.success && subjectResponse.data) {
          filteredData = subjectResponse.data;
        }
      } else {
        // Filter by date range
        const dateResponse = await getAttendanceByDateRange(selectedDateRange.start, selectedDateRange.end);
        if (dateResponse.success && dateResponse.data) {
          filteredData = dateResponse.data;
        }
      }

      // Update UI with filtered data
      if (filteredData.length > 0) {
        const groupedData = filteredData.reduce((acc: { [key: string]: AttendanceRecord[] }, record) => {
          const courseKey = record.lecture?.subject?.id || record.lectureId;
          if (!acc[courseKey]) {
            acc[courseKey] = [];
          }
          acc[courseKey].push(record);
          return acc;
        }, {});

        const transformedRecords: AttendanceRecordUI[] = Object.entries(groupedData).map(([courseId, records]) => {
          const firstRecord = records[0];
          const courseName = firstRecord.lecture?.subject?.name || firstRecord.lecture?.title || 'Unknown Course';
          const courseCode = firstRecord.lecture?.subject?.code || 'N/A';
          
          const totalClasses = records.length;
          const attended = records.filter(r => r.status === 'present').length;
          const late = records.filter(r => r.status === 'late').length;
          const percentage = totalClasses > 0 ? Math.round(((attended + late) / totalClasses) * 100) : 0;
          
          let status: 'good' | 'warning' | 'critical' = 'good';
          if (percentage < 65) status = 'critical';
          else if (percentage < 75) status = 'warning';

          return {
            id: courseId,
            courseName,
            courseCode,
            totalClasses,
            attended,
            late,
            percentage,
            status,
          };
        });

        setAttendanceRecords(transformedRecords);
      }
    } catch (error: any) {
      showNotification('error', `Failed to filter attendance: ${error.message}`);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAttendance();
    setRefreshing(false);
  };

  const handleEditAttendance = (record: AttendanceRecord) => {
    setSelectedRecord(record);
    setShowEditModal(true);
  };

  const handleUpdateAttendance = async (status: 'present' | 'absent' | 'late', remarks?: string) => {
    if (!selectedRecord) return;

    try {
      const updateRequest: UpdateAttendanceRequest = {
        status,
        remarks
      };

      const response = await updateAttendance(selectedRecord.id, updateRequest);
      
      if (response.success) {
        showNotification('success', 'Attendance updated successfully!');
        setShowEditModal(false);
        setSelectedRecord(null);
        await fetchAttendance(); // Refresh data
      } else {
        showNotification('error', response.error || 'Failed to update attendance');
      }
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to update attendance');
    }
  };

  const handleDeleteAttendance = async () => {
    if (!recordToDelete) return;

    try {
      const response = await deleteAttendance(recordToDelete.id);
      
      if (response.success) {
        showNotification('success', 'Attendance record deleted successfully!');
        setShowDeleteConfirm(false);
        setRecordToDelete(null);
        await fetchAttendance(); // Refresh data
      } else {
        showNotification('error', response.error || 'Failed to delete attendance');
      }
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to delete attendance');
    }
  };

  const handleVerifyAttendance = async (record: AttendanceRecord) => {
    try {
      const response = await verifyAttendance(record.id);
      
      if (response.success) {
        showNotification('success', 'Attendance verified successfully!');
        await fetchAttendance(); // Refresh data
      } else {
        showNotification('error', response.error || 'Failed to verify attendance');
      }
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to verify attendance');
    }
  };

  const clearFilters = () => {
    setSelectedSubject(null);
    setSelectedDateRange({
      start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
    });
    fetchAttendance();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'from-green-500 to-emerald-500';
      case 'warning': return 'from-yellow-500 to-orange-500';
      case 'critical': return 'from-red-500 to-pink-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'good': return 'Good Standing';
      case 'warning': return 'Below Target';
      case 'critical': return 'Critical';
      default: return status;
    }
  };
// const overallAttendance = attendanceSummary?.overallPercentage || 0;
const totalClasses = attendanceSummary?.subjectWise
  ?.reduce((sum: number, s: any) => sum + s.total, 0) || 0;

const totalAttended = attendanceSummary?.subjectWise
  ?.reduce((sum: number, s: any) => sum + s.present + s.late, 0) || 0;


  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Attendance</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>Track your class attendance and maintain good standing</p>
        </div>
        <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your attendance data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Attendance</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>Track your class attendance and maintain good standing</p>
        </div>
        <div className="glass-effect rounded-2xl p-12 border border-red-500/20 text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-red-400 mb-2">Failed to load attendance data</p>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Attendance</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>Track your class attendance and maintain good standing</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:from-blue-600 hover:to-cyan-600 hover:scale-105 hover:shadow-lg shadow-blue-500/25"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.707A1 1 0 013 7V4z" />
            </svg>
            Filters
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2 ${
              refreshing
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-purple-500 to-cyan-500 text-white hover:from-purple-600 hover:to-cyan-600 hover:scale-105 hover:shadow-lg shadow-purple-500/25'
            }`}
          >
            {refreshing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Refreshing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in">
          <h3 className="text-lg font-semibold text-white mb-4">Filter Attendance Records</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Date Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Start Date</label>
              <input
                type="date"
                value={selectedDateRange.start}
                onChange={(e) => setSelectedDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">End Date</label>
              <input
                type="date"
                value={selectedDateRange.end}
                onChange={(e) => setSelectedDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            {/* Subject Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Subject</label>
              <select
                value={selectedSubject || ''}
                onChange={(e) => setSelectedSubject(e.target.value || null)}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-purple-500 focus:outline-none"
              >
                <option value="">All Subjects</option>
                {availableSubjects.map(subject => (
                  <option key={subject.id} value={subject.id} className="bg-gray-800">
                    {subject.name} ({subject.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <button
              onClick={clearFilters}
              className="px-4 py-2 glass-effect border border-white/10 text-gray-400 rounded-lg hover:border-red-500/50 hover:text-red-400 transition-all duration-300"
            >
              Clear Filters
            </button>
            <button
              onClick={fetchFilteredAttendance}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-lg hover:from-purple-600 hover:to-cyan-600 transition-all duration-300"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
        {[
          { 
            title: 'Overall Attendance', 
            value: `${attendanceSummary?.overallPercentage || 0}%`,
            Icon: ChartIcon, 
            gradient: 'from-purple-500 to-pink-500' 
          },
          { 
            title: 'Total Classes', 
            value: formatNumber(totalClasses), 
            Icon: CalendarIcon, 
            gradient: 'from-blue-500 to-cyan-500' 
          },
          { 
            title: 'Classes Attended', 
            value: formatNumber(totalAttended),
            Icon: CheckCircleIcon, 
            gradient: 'from-green-500 to-emerald-500' 
          },
          { 
            title: 'Subjects', 
            value: formatNumber(attendanceSummary?.subjectWise?.length) || 0, 
            Icon: BookIcon, 
            gradient: 'from-orange-500 to-red-500' 
          },
        ].map((stat, index) => (
          <div
            key={stat.title}
            className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
            <div className="relative">
              <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg mb-4 group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                <stat.Icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-4xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Attendance Records */}
      {rawAttendanceData.length > 0 && (
        <div className="relative z-10 space-y-4">
          <h2 className="text-2xl font-bold text-white mb-4">Detailed Attendance Records</h2>
          
          <div className="glass-effect rounded-2xl p-6 border border-white/10">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Date</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Subject</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Time</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Status</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Verified</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rawAttendanceData.slice(0, 10).map((record) => (
                    <tr key={record.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 text-white">
                        {new Date(record.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-white font-medium">{record.lecture?.subject?.name || 'N/A'}</p>
                          <p className="text-gray-400 text-sm">{record.lecture?.subject?.code || 'N/A'}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-300">{record.time}</td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          record.status === 'present' 
                            ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                            : record.status === 'late'
                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}>
                          {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          record.isVerified 
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                        }`}>
                          {record.isVerified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditAttendance(record)}
                            className="p-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors"
                            title="Edit Attendance"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          {!record.isVerified && (
                            <button
                              onClick={() => handleVerifyAttendance(record)}
                              className="p-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                              title="Verify Attendance"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setRecordToDelete(record);
                              setShowDeleteConfirm(true);
                            }}
                            className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                            title="Delete Attendance"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rawAttendanceData.length > 10 && (
              <div className="mt-4 text-center">
                <p className="text-gray-400 text-sm">Showing first 10 records. Use filters to view specific data.</p>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Recent Attendance (from backend summary) */}
{attendanceSummary?.recent && (
  <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10">
    <h2 className="text-xl font-bold text-white mb-4">
      Recent Attendance
    </h2>

    {attendanceSummary.recent.map((r: any, i: number) => (
      <div
        key={i}
        className="flex justify-between items-center text-gray-300 py-2 border-b border-white/10"
      >
        <span>{new Date(r.date).toLocaleDateString()}</span>
        <span className="text-white">{r.subject}</span>
        <span className="capitalize font-semibold">{r.status}</span>
      </div>
    ))}
  </div>
)}

      <div className="relative z-10 space-y-4">
        <h2 className="text-2xl font-bold text-white mb-4">Course-wise Attendance</h2>
        
        {attendanceRecords.length === 0 ? (
          <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
            <BookIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400">No attendance records found</p>
            <p className="text-gray-500 text-sm mt-2">Start attending classes to see your attendance data here</p>
          </div>
        ) : (
          attendanceRecords.map((record, index) => (
            <div
              key={record.id}
              className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl animate-fade-in"
              style={{ animationDelay: `${0.3 + index * 0.1}s` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
              
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 bg-gradient-to-r ${getStatusColor(record.status)} rounded-lg flex items-center justify-center shadow-lg`}>
                      <BookIcon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                        {record.courseName}
                      </h3>
                      <p className="text-sm text-purple-400 font-mono">{record.courseCode}</p>
                    </div>
                  </div>
                  
                  <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r ${getStatusColor(record.status)} text-white font-semibold text-sm shadow-lg`}>
                    {getStatusText(record.status)}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">Attendance Progress</span>
                    <span className="text-lg font-bold text-white">{record.percentage}%</span>
                  </div>
                  <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-gradient-to-r ${getStatusColor(record.status)} rounded-full transition-all duration-1000 animate-progress-fill`}
                      style={{ width: `${record.percentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-4 pt-4 border-t border-white/10">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Total Classes</p>
                    <p className="text-lg font-bold text-white">{record.totalClasses}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Present</p>
                    <p className="text-lg font-bold text-green-400">{record.attended}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Late</p>
                    <p className="text-lg font-bold text-yellow-400">{record.late}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Missed</p>
                    <p className="text-lg font-bold text-red-400">{record.totalClasses - record.attended - record.late}</p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Attendance Guidelines */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.7s' }}>
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
          <AttendanceIcon className="w-6 h-6 text-purple-400" />
          Attendance Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-semibold text-green-400">Good Standing</span>
            </div>
            <p className="text-xs text-gray-400">75% or above - Eligible for exams</p>
          </div>
          <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-sm font-semibold text-yellow-400">Below Target</span>
            </div>
            <p className="text-xs text-gray-400">65-74% - Needs improvement</p>
          </div>
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-sm font-semibold text-red-400">Critical</span>
            </div>
            <p className="text-xs text-gray-400">Below 65% - Risk of detention</p>
          </div>
        </div>
      </div>

      {/* Edit Attendance Modal */}
      {showEditModal && selectedRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-effect rounded-2xl p-8 border border-white/10 max-w-md w-full mx-4 animate-bounce-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Edit Attendance</h2>
              <p className="text-gray-400">Update attendance status for this record</p>
            </div>

            <div className="bg-white/5 rounded-xl p-4 mb-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-2">{selectedRecord.lecture?.subject?.name || 'N/A'}</h3>
              <p className="text-purple-400 text-sm mb-3">{selectedRecord.lecture?.subject?.code || 'N/A'}</p>
              <div className="text-sm text-gray-400">
                <p>Date: {new Date(selectedRecord.date).toLocaleDateString()}</p>
                <p>Time: {selectedRecord.time}</p>
                <p>Current Status: <span className="text-white">{selectedRecord.status}</span></p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <p className="text-white font-medium">Select new status:</p>
              {['present', 'late', 'absent'].map(status => (
                <button
                  key={status}
                  onClick={() => handleUpdateAttendance(status as any)}
                  className={`w-full p-3 rounded-xl font-semibold text-sm transition-all duration-300 ${
                    status === 'present'
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600'
                      : status === 'late'
                      ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:from-yellow-600 hover:to-orange-600'
                      : 'bg-gradient-to-r from-red-500 to-pink-500 text-white hover:from-red-600 hover:to-pink-600'
                  }`}
                >
                  Mark as {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedRecord(null);
                }}
                className="flex-1 px-4 py-3 glass-effect border border-white/10 text-gray-400 rounded-xl font-semibold hover:border-red-500/50 hover:text-red-400 transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && recordToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-effect rounded-2xl p-8 border border-white/10 max-w-md w-full mx-4 animate-bounce-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Delete Attendance</h2>
              <p className="text-gray-400">Are you sure you want to delete this attendance record?</p>
            </div>

            <div className="bg-white/5 rounded-xl p-4 mb-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-2">{recordToDelete.lecture?.subject?.name || 'N/A'}</h3>
              <div className="text-sm text-gray-400">
                <p>Date: {new Date(recordToDelete.date).toLocaleDateString()}</p>
                <p>Status: <span className="text-white">{recordToDelete.status}</span></p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setRecordToDelete(null);
                }}
                className="flex-1 px-4 py-3 glass-effect border border-white/10 text-gray-400 rounded-xl font-semibold hover:border-gray-500/50 hover:text-gray-300 transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAttendance}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl font-semibold hover:from-red-600 hover:to-pink-600 transition-all duration-300"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Course-wise Attendance */}
     {/* Course-wise Attendance (from backend summary) */}
<div className="relative z-10 space-y-4">
  <h2 className="text-2xl font-bold text-white mb-4">
    Course-wise Attendance Summary
  </h2>

  {attendanceSummary?.subjectWise?.length === 0 ? (
    <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
      <BookIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
      <p className="text-gray-400">No attendance records found</p>
    </div>
  ) : (
    attendanceSummary?.subjectWise?.map((record: any, index: number) => (
      <div key={index} className="glass-effect rounded-2xl p-6 border border-white/10">
        <div className="flex justify-between items-center">
          <h3 className="text-xl text-white font-bold">
            {record.subject}
          </h3>
          <span className="text-2xl font-bold text-purple-400">
            {record.percentage}%
          </span>
        </div>

        <div className="grid grid-cols-4 gap-4 mt-4 text-center">
          <div>
            <p className="text-xs text-gray-400">Total</p>
            <p className="text-lg text-white font-bold">{record.total}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Present</p>
            <p className="text-lg text-green-400 font-bold">{record.present}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Late</p>
            <p className="text-lg text-yellow-400 font-bold">{record.late}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Absent</p>
            <p className="text-lg text-red-400 font-bold">{record.absent}</p>
          </div>
        </div>
      </div>
    ))
  )}
</div>

      {/* Notification */}
      <Notification
        type={notification.type}
        message={notification.message}
        isVisible={notification.isVisible}
        onClose={hideNotification}
      />
    </div>
  );
};

export default StudentAttendance;
