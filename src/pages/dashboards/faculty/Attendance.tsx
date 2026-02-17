import React, { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { 
  CheckCircleIcon, 
  ClockIcon, 
  UserIcon, 
  CalendarIcon, 
  ChartIcon,
  BookIcon,
  AttendanceIcon 
} from '../../../components/icons/DashboardIcons';
import { 
  getLectureAttendanceWithAllStudents,
  getLectureStats,
  updateAttendance,
  verifyAttendance,
  deleteAttendance,
  getStudentAttendance,
  type AttendanceRecord,
  type UpdateAttendanceRequest,
  type AttendanceStats
} from '../../../api/attendanceApi';
import { getLecturesForFaculty, type Lecture } from '../../../api/lectureApi';
import Notification from '../../../components/Notification';
import { formatNumber } from '@/utils/numberUtils';

interface LectureWithAttendance extends Lecture {
  attendanceRecords: AttendanceRecord[];
  attendanceStats: AttendanceStats;
  attendanceSummary: {
    totalStudents: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    attendancePercentage: number;
  };
}

interface StudentAttendanceInfo {
  id: string;
  name: string;
  email: string;
  enrollmentNumber?: string;
  attendanceRecord?: AttendanceRecord;
  status?: 'present' | 'absent' | 'late';
  isVerified?: boolean;
}

interface BatchStudentInfo {
  id: string;
  name: string;
  email: string;
  enrollmentNumber?: string;
  semester: string;
  division: string;
  year: number;
  department: string;
  overallAttendance: {
    totalLectures: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    attendancePercentage: number;
  };
  subjectWiseAttendance: Array<{
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    totalLectures: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    attendancePercentage: number;
  }>;
  recentAttendance: AttendanceRecord[];
}

const FacultyAttendance: React.FC = () => {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [todayLectures, setTodayLectures] = useState<LectureWithAttendance[]>([]);
  const [selectedLecture, setSelectedLecture] = useState<LectureWithAttendance | null>(null);
  const [students, setStudents] = useState<StudentAttendanceInfo[]>([]);
  const [batchStudents, setBatchStudents] = useState<BatchStudentInfo[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<{semester: string, division: string, year: number} | null>(null);
  const [availableBatches, setAvailableBatches] = useState<Array<{semester: string, division: string, year: number}>>([]);
  const [activeTab, setActiveTab] = useState<'lectures' | 'students'>('lectures');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<'present' | 'absent' | 'late'>('present');
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [overallStats, setOverallStats] = useState<{
    totalLectures: number;
    totalStudents: number;
    averageAttendance: number;
  }>({ totalLectures: 0, totalStudents: 0, averageAttendance: 0 });
  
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

  const getStatusColor = (status?: 'present' | 'absent' | 'late') => {
    switch (status) {
      case 'present': return 'bg-green-500/20 text-green-400 border border-green-500/30';
      case 'late': return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
      case 'absent': return 'bg-red-500/20 text-red-400 border border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border border-gray-500/30';
    }
  };

  const getAttendanceStatusColor = (percentage: number) => {
    if (percentage >= 75) return 'text-green-400';
    if (percentage >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  useEffect(() => {
    fetchFacultyLectures();
  }, []);

  useEffect(() => {
    if (lectures.length > 0) {
      fetchTodayLectures();
      extractAvailableBatches();
    }
  }, [selectedDate, lectures]);

  useEffect(() => {
    if (selectedBatch && activeTab === 'students') {
      fetchBatchStudents();
    }
  }, [selectedBatch, activeTab]);

  const fetchFacultyLectures = async () => {
    setLoading(true);
    setError(null);

    try {
      const lecturesResponse = await getLecturesForFaculty();
      if (lecturesResponse.success && lecturesResponse.data) {
        setLectures(lecturesResponse.data);
      } else {
        setError(lecturesResponse.error || 'Failed to fetch lectures');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const extractAvailableBatches = () => {
    const batchMap = new Map<string, {semester: string, division: string, year: number}>();
    
    lectures.forEach(lecture => {
      if (lecture.semester && lecture.division && lecture.year) {
        const key = `${lecture.semester}-${lecture.division}-${lecture.year}`;
        if (!batchMap.has(key)) {
          batchMap.set(key, {
            semester: lecture.semester,
            division: lecture.division,
            year: lecture.year
          });
        }
      }
    });
    
    const batches = Array.from(batchMap.values());
    setAvailableBatches(batches);
    
    // Auto-select first batch if none selected
    if (batches.length > 0 && !selectedBatch) {
      setSelectedBatch(batches[0]);
    }
  };

  const fetchBatchStudents = async () => {
    if (!selectedBatch) return;
    
    try {
      setLoading(true);
      
      // Get all lectures for the selected batch
      const batchLectures = lectures.filter(lecture => 
        lecture.semester === selectedBatch.semester &&
        lecture.division === selectedBatch.division &&
        lecture.year === selectedBatch.year
      );

      // Collect all unique students from all lectures in this batch
      const studentMap = new Map<string, BatchStudentInfo>();
      
      for (const lecture of batchLectures) {
        try {
          const attendanceResponse = await getLectureAttendanceWithAllStudents(lecture.id);

          
          if (attendanceResponse.success && attendanceResponse.data) {
            attendanceResponse.data.forEach(record => {
              if (record.student) {
                const studentId = record.studentId;
                
                if (!studentMap.has(studentId)) {
                  studentMap.set(studentId, {
                    id: studentId,
                    name: record.student?.fullName || 'Unknown Student',
                    email: record.student.email,
                    enrollmentNumber: `${selectedBatch.semester.toUpperCase()}${selectedBatch.division}${studentId.slice(-3)}`,
                    semester: selectedBatch.semester,
                    division: selectedBatch.division,
                    year: selectedBatch.year,
                    department: lecture.department?.name || 'Unknown',
                    overallAttendance: {
                      totalLectures: 0,
                      presentCount: 0,
                      lateCount: 0,
                      absentCount: 0,
                      attendancePercentage: 0
                    },
                    subjectWiseAttendance: [],
                    recentAttendance: []
                  });
                }
              }
            });
          }
        } catch (error) {
          console.error(`Error fetching attendance for lecture ${lecture.id}:`, error);
        }
      }

      // Now calculate attendance statistics for each student
      const studentsWithStats = await Promise.all(
        Array.from(studentMap.values()).map(async (student) => {
          try {
            // Get all attendance records for this student
            const studentAttendanceResponse = await getStudentAttendance(student.id);
            
            if (studentAttendanceResponse.success && studentAttendanceResponse.data) {
              const allRecords = studentAttendanceResponse.data;
              
              // Filter records for current batch lectures
              const batchRecords = allRecords.filter(record => 
                batchLectures.some(lecture => lecture.id === record.lectureId)
              );

              // Calculate overall attendance
              const totalLectures = batchRecords.length;
              const presentCount = batchRecords.filter(r => r.status === 'present').length;
              const lateCount = batchRecords.filter(r => r.status === 'late').length;
              const absentCount = batchRecords.filter(r => r.status === 'absent').length;
              const attendancePercentage = totalLectures > 0 
                ? Math.round(((presentCount + lateCount) / totalLectures) * 100) 
                : 0;

              // Calculate subject-wise attendance
              const subjectMap = new Map();
              batchRecords.forEach(record => {
                if (record.lecture?.subject) {
                  const subjectId = record.lecture.subject.id;
                  if (!subjectMap.has(subjectId)) {
                    subjectMap.set(subjectId, {
                      subjectId,
                      subjectName: record.lecture.subject.name,
                      subjectCode: record.lecture.subject.code,
                      totalLectures: 0,
                      presentCount: 0,
                      lateCount: 0,
                      absentCount: 0,
                      attendancePercentage: 0
                    });
                  }
                  
                  const subjectStats = subjectMap.get(subjectId);
                  subjectStats.totalLectures++;
                  if (record.status === 'present') subjectStats.presentCount++;
                  else if (record.status === 'late') subjectStats.lateCount++;
                  else if (record.status === 'absent') subjectStats.absentCount++;
                }
              });

              // Calculate percentages for subjects
              const subjectWiseAttendance = Array.from(subjectMap.values()).map((subject: any) => ({
                ...subject,
                attendancePercentage: subject.totalLectures > 0 
                  ? Math.round(((subject.presentCount + subject.lateCount) / subject.totalLectures) * 100)
                  : 0
              }));

              // Get recent attendance (last 10 records)
              const recentAttendance = batchRecords
                .sort((a, b) => new Date(b.markedAt).getTime() - new Date(a.markedAt).getTime())
                .slice(0, 10);

              return {
                ...student,
                overallAttendance: {
                  totalLectures,
                  presentCount,
                  lateCount,
                  absentCount,
                  attendancePercentage
                },
                subjectWiseAttendance,
                recentAttendance
              };
            }
            
            return student;
          } catch (error) {
            console.error(`Error calculating stats for student ${student.id}:`, error);
            return student;
          }
        })
      );

      setBatchStudents(studentsWithStats);
      
    } catch (error: any) {
      showNotification('error', `Failed to fetch batch students: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchSelect = (batch: {semester: string, division: string, year: number}) => {
    setSelectedBatch(batch);
    setBatchStudents([]);
    setSelectedStudents(new Set());
  };

  const fetchTodayLectures = async () => {
    try {
      // Filter lectures for selected date
      const selectedDateObj = new Date(selectedDate);
      const dayOfWeek = selectedDateObj.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
      
      const dayLectures = lectures.filter(lecture => {
        const lectureDate = new Date(lecture.lectureDate);
        return lectureDate.toISOString().split('T')[0] === selectedDate ||
               lecture.week_day?.toLowerCase() === dayOfWeek;
      });

      // Fetch attendance data for each lecture
      const lecturesWithAttendance = await Promise.all(
        dayLectures.map(async (lecture) => {
          try {
           const [attendanceResponse, statsResponse] = await Promise.all([
  getLectureAttendanceWithAllStudents(lecture.id), // 👈 HERE
  getLectureStats(lecture.id)
]);


            const attendanceRecords = attendanceResponse.success ? attendanceResponse.data || [] : [];
            const attendanceStats = statsResponse.success ? statsResponse.data || { total: 0, present: 0, late: 0, absent: 0, percentage: 0 } : { total: 0, present: 0, late: 0, absent: 0, percentage: 0 };

            const attendanceSummary = {
              totalStudents: attendanceRecords.length,
              presentCount: attendanceRecords.filter(r => r.status === 'present').length,
              lateCount: attendanceRecords.filter(r => r.status === 'late').length,
              absentCount: attendanceRecords.filter(r => r.status === 'absent').length,
              attendancePercentage: attendanceRecords.length > 0 
                ? Math.round(((attendanceRecords.filter(r => r.status === 'present' || r.status === 'late').length) / attendanceRecords.length) * 100)
                : 0
            };

            return {
              ...lecture,
              attendanceRecords,
              attendanceStats,
              attendanceSummary
            } as LectureWithAttendance;
          } catch (error) {
            console.error(`Error fetching attendance for lecture ${lecture.id}:`, error);
            return {
              ...lecture,
              attendanceRecords: [],
              attendanceStats: { total: 0, present: 0, late: 0, absent: 0, percentage: 0 },
              attendanceSummary: { totalStudents: 0, presentCount: 0, lateCount: 0, absentCount: 0, attendancePercentage: 0 }
            } as LectureWithAttendance;
          }
        })
      );

      setTodayLectures(lecturesWithAttendance);

      // Calculate overall stats
      const totalLectures = lecturesWithAttendance.length;
      const totalStudents = lecturesWithAttendance.reduce((sum, lecture) => sum + lecture.attendanceSummary.totalStudents, 0);
      const averageAttendance = totalLectures > 0 
        ? Math.round(lecturesWithAttendance.reduce((sum, lecture) => sum + lecture.attendanceSummary.attendancePercentage, 0) / totalLectures)
        : 0;

      setOverallStats({ totalLectures, totalStudents, averageAttendance });

    } catch (error: any) {
      showNotification('error', `Failed to fetch today's lectures: ${error.message}`);
    }
  };

  const handleLectureSelect = (lecture: LectureWithAttendance) => {
    setSelectedLecture(lecture);
    
    // Transform attendance records to student info
    const studentInfo: StudentAttendanceInfo[] = lecture.attendanceRecords.map(record => ({
      id: record.studentId,
     name: record.student?.fullName || 'Unknown Student',
      email: record.student?.email || 'unknown@email.com',
      enrollmentNumber: `${lecture.semester?.toUpperCase() || 'UNK'}${lecture.division || 'A'}${record.studentId.slice(-3)}`,
      attendanceRecord: record,
      status: record.status,
      isVerified: record.isVerified === 1
    }));

    setStudents(studentInfo);
    setSelectedStudents(new Set());
  };

  const handleUpdateAttendance = async (attendanceId: string, status: 'present' | 'absent' | 'late', remarks?: string) => {
    try {
      const updateRequest: UpdateAttendanceRequest = { status, remarks };
      const response = await updateAttendance(attendanceId, updateRequest);
      
      if (response.success) {
        showNotification('success', 'Attendance updated successfully!');
        
        // Update local state
        setStudents(prev => prev.map(student => 
          student.attendanceRecord?.id === attendanceId 
            ? { ...student, status, attendanceRecord: { ...student.attendanceRecord!, status } }
            : student
        ));

        // Refresh lecture data
        if (selectedLecture) {
          await fetchTodayLectures();
        }
      } else {
        showNotification('error', response.error || 'Failed to update attendance');
      }
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to update attendance');
    }
  };

  const handleVerifyAttendance = async (attendanceId: string) => {
    try {
      const response = await verifyAttendance(attendanceId);
      
      if (response.success) {
        showNotification('success', 'Attendance verified successfully!');
        
        // Update local state
        setStudents(prev => prev.map(student => 
          student.attendanceRecord?.id === attendanceId 
            ? { ...student, isVerified: true }
            : student
        ));
      } else {
        showNotification('error', response.error || 'Failed to verify attendance');
      }
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to verify attendance');
    }
  };

  const handleDeleteAttendance = async (attendanceId: string) => {
    if (!confirm('Are you sure you want to delete this attendance record?')) {
      return;
    }

    try {
      const response = await deleteAttendance(attendanceId);
      
      if (response.success) {
        showNotification('success', 'Attendance record deleted successfully!');
        
        // Remove from local state
        setStudents(prev => prev.filter(student => student.attendanceRecord?.id !== attendanceId));
        
        // Refresh lecture data
        if (selectedLecture) {
          await fetchTodayLectures();
        }
      } else {
        showNotification('error', response.error || 'Failed to delete attendance');
      }
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to delete attendance');
    }
  };

  const handleBulkUpdate = async () => {
    if (selectedStudents.size === 0) {
      showNotification('error', 'Please select students to update attendance');
      return;
    }

    const updates = Array.from(selectedStudents)
      .map(studentId => {
        const student = students.find(s => s.id === studentId);
        return student?.attendanceRecord?.id;
      })
      .filter(Boolean);

    if (updates.length === 0) {
      showNotification('error', 'No valid attendance records found for selected students');
      return;
    }

    try {
      let successCount = 0;
      let failCount = 0;

      for (const attendanceId of updates) {
        try {
          await handleUpdateAttendance(attendanceId!, bulkStatus, `Bulk updated to ${bulkStatus}`);
          successCount++;
        } catch (error) {
          failCount++;
        }
      }

      if (successCount > 0) {
        showNotification('success', `Successfully updated ${successCount} attendance records`);
      }
      if (failCount > 0) {
        showNotification('error', `Failed to update ${failCount} attendance records`);
      }

      setSelectedStudents(new Set());
      setShowBulkActions(false);
    } catch (error: any) {
      showNotification('error', error.message || 'Failed to bulk update attendance');
    }
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(studentId)) {
        newSet.delete(studentId);
      } else {
        newSet.add(studentId);
      }
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Faculty Attendance</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>Manage student attendance for your lectures</p>
        </div>
        <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading attendance data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Faculty Attendance</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>Manage student attendance for your lectures</p>
        </div>
        <div className="glass-effect rounded-2xl p-12 border border-red-500/20 text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-red-400 mb-2">Failed to load attendance data</p>
          <p className="text-gray-500 text-sm">{error}</p>
          <button
            onClick={fetchFacultyLectures}
            className="mt-4 px-4 py-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-lg hover:from-purple-600 hover:to-cyan-600 transition-all duration-300"
          >
            Retry
          </button>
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
          <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">Faculty Attendance</h1>
          <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Manage student attendance for your lectures and batches
          </p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'lectures' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-purple-500 focus:outline-none"
            />
          )}
          <button
            onClick={activeTab === 'lectures' ? fetchTodayLectures : fetchBatchStudents}
            className="px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white !text-white hover:from-purple-600 hover:to-cyan-600 hover:scale-105 hover:shadow-lg shadow-purple-500/25"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="relative z-10 glass-effect rounded-2xl p-2 border border-white/10 flex">
        <button
          onClick={() => setActiveTab('lectures')}
          className={`flex-1 px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'lectures'
              ? 'bg-gradient-to-r from-purple-500 to-cyan-500 text-white !text-white shadow-lg'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <CalendarIcon className="w-5 h-5" />
          Today's Lectures
        </button>
        <button
          onClick={() => setActiveTab('students')}
          className={`flex-1 px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'students'
              ? 'bg-gradient-to-r from-purple-500 to-cyan-500 text-white !text-white shadow-lg'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <UserIcon className="w-5 h-5" />
          Batch Students
        </button>
      </div>

      {/* Lectures Tab Content */}
      {activeTab === 'lectures' && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            {[
              { 
                title: 'Today\'s Lectures', 
                value: formatNumber(overallStats.totalLectures), 
                Icon: BookIcon, 
                gradient: 'from-blue-500 to-cyan-500' 
              },
              { 
                title: 'Total Students', 
                value: formatNumber(overallStats.totalStudents), 
                Icon: UserIcon, 
                gradient: 'from-green-500 to-emerald-500' 
              },
              { 
                title: 'Average Attendance', 
                value: `${overallStats.averageAttendance}%`, 
                Icon: ChartIcon, 
                gradient: 'from-purple-500 to-pink-500' 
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

          {/* Today's Lectures */}
          <div className="relative z-10 space-y-4">
            <h2 className="text-2xl font-bold text-white mb-4">
              Lectures for {new Date(selectedDate).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </h2>
            
            {todayLectures.length === 0 ? (
              <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
                <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                <p className="text-gray-400">No lectures scheduled for this date</p>
                <p className="text-gray-500 text-sm mt-2">Select a different date to view lectures</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {todayLectures.map((lecture, index) => (
                  <div
                    key={lecture.id}
                    className={`relative group glass-effect rounded-2xl p-6 border transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl animate-fade-in cursor-pointer ${
                      selectedLecture?.id === lecture.id 
                        ? 'border-purple-500/50 bg-purple-500/10' 
                        : 'border-white/10 hover:border-purple-500/50'
                    }`}
                    style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                    onClick={() => handleLectureSelect(lecture)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shadow-lg">
                          <BookIcon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                            {lecture.subject?.name || lecture.title}
                          </h3>
                          <p className="text-sm text-purple-400 font-mono">{lecture.subject?.code}</p>
                          <p className="text-sm text-gray-400">
                            {lecture.startTime} - {lecture.endTime} | {lecture.semester} Semester, Division {lecture.division}
                          </p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-2xl font-bold text-white">
                            {lecture.attendanceSummary.attendancePercentage}%
                          </span>
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            lecture.attendanceSummary.attendancePercentage >= 75 
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : lecture.attendanceSummary.attendancePercentage >= 60
                              ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}>
                            {lecture.attendanceSummary.attendancePercentage >= 75 ? 'Good' : 
                             lecture.attendanceSummary.attendancePercentage >= 60 ? 'Average' : 'Poor'}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-2 text-xs">
                          <div className="text-center">
                            <p className="text-gray-400">Total</p>
                            <p className="text-white font-bold">{lecture.attendanceSummary.totalStudents}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-gray-400">Present</p>
                            <p className="text-green-400 font-bold">{lecture.attendanceSummary.presentCount}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-gray-400">Late</p>
                            <p className="text-yellow-400 font-bold">{lecture.attendanceSummary.lateCount}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-gray-400">Absent</p>
                            <p className="text-red-400 font-bold">{lecture.attendanceSummary.absentCount}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Attendance Management for Selected Lecture */}
          {selectedLecture && students.length > 0 && (
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">
                  Student Attendance - {selectedLecture.subject?.name || selectedLecture.title}
                </h2>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-400">
                    {selectedStudents.size} selected
                  </span>
                  <button
                    onClick={() => setShowBulkActions(!showBulkActions)}
                    className="px-4 py-2 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-lg font-semibold text-sm hover:from-purple-600 hover:to-cyan-600 transition-all duration-300"
                  >
                    Bulk Actions
                  </button>
                </div>
              </div>

              {showBulkActions && (
                <div className="glass-effect rounded-xl p-4 border border-white/10">
                  <div className="flex items-center gap-4">
                    <select
                      value={bulkStatus}
                      onChange={(e) => setBulkStatus(e.target.value as any)}
                      className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                    >
                      <option value="present" className="bg-gray-800">Present</option>
                      <option value="late" className="bg-gray-800">Late</option>
                      <option value="absent" className="bg-gray-800">Absent</option>
                    </select>
                    <button
                      onClick={handleBulkUpdate}
                      disabled={selectedStudents.size === 0}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-semibold text-sm hover:from-green-600 hover:to-emerald-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Update Selected as {bulkStatus}
                    </button>
                    <button
                      onClick={() => setSelectedStudents(new Set())}
                      className="px-4 py-2 glass-effect border border-white/10 text-gray-400 rounded-lg hover:border-red-500/50 hover:text-red-400 transition-all duration-300"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>
              )}

              <div className="glass-effect rounded-2xl p-6 border border-white/10">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-left py-3 px-4">
                          <input
                            type="checkbox"
                            checked={students.length > 0 && selectedStudents.size === students.length}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudents(new Set(students.map(s => s.id)));
                              } else {
                                setSelectedStudents(new Set());
                              }
                            }}
                            className="rounded border-gray-400"
                          />
                        </th>
                        <th className="text-left py-3 px-4 text-gray-400 font-semibold">Student</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-semibold">Enrollment</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-semibold">Status</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-semibold">Verified</th>
                        <th className="text-left py-3 px-4 text-gray-400 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4">
                            <input
                              type="checkbox"
                              checked={selectedStudents.has(student.id)}
                              onChange={() => toggleStudentSelection(student.id)}
                              className="rounded border-gray-400"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div>
                              <p className="text-white font-medium">{student.name}</p>
                              <p className="text-gray-400 text-sm">{student.email}</p>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-300">{student.enrollmentNumber || 'N/A'}</td>
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium ${getStatusColor(student.status)}`}>
                              {student.status ? student.status.charAt(0).toUpperCase() + student.status.slice(1) : 'Not Marked'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                              student.isVerified 
                                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                            }`}>
                              {student.isVerified ? 'Verified' : 'Pending'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => student.attendanceRecord && handleUpdateAttendance(student.attendanceRecord.id, 'present')}
                                className="p-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                                title="Mark Present"
                              >
                                <CheckCircleIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => student.attendanceRecord && handleUpdateAttendance(student.attendanceRecord.id, 'late')}
                                className="p-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors"
                                title="Mark Late"
                              >
                                <ClockIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => student.attendanceRecord && handleUpdateAttendance(student.attendanceRecord.id, 'absent')}
                                className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                                title="Mark Absent"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                              {!student.isVerified && student.attendanceRecord && (
                                <button
                                  onClick={() => handleVerifyAttendance(student.attendanceRecord!.id)}
                                  className="p-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors"
                                  title="Verify Attendance"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </button>
                              )}
                              {student.attendanceRecord && (
                                <button
                                  onClick={() => handleDeleteAttendance(student.attendanceRecord!.id)}
                                  className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                                  title="Delete Attendance"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Students Tab Content */}
      {activeTab === 'students' && (
        <>
          {/* Batch Selection */}
          <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <UserIcon className="w-6 h-6 text-purple-400" />
              Select Batch
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {availableBatches.map((batch) => (
                <button
                  key={`${batch.semester}-${batch.division}-${batch.year}`}
                  onClick={() => handleBatchSelect(batch)}
                  className={`p-4 rounded-xl border transition-all duration-300 text-left ${
                    selectedBatch?.semester === batch.semester && 
                    selectedBatch?.division === batch.division && 
                    selectedBatch?.year === batch.year
                      ? 'border-purple-500/50 bg-purple-500/10'
                      : 'border-white/10 hover:border-purple-500/30 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold text-sm">{batch.division}</span>
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">
                        {batch.semester} Semester - Division {batch.division}
                      </h3>
                      <p className="text-gray-400 text-sm">Year {batch.year}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Batch Students List */}
          {selectedBatch && (
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">
                  Students - {selectedBatch.semester} Semester, Division {selectedBatch.division}, Year {selectedBatch.year}
                </h2>
                <span className="text-sm text-gray-400">
                  {batchStudents.length} students
                </span>
              </div>

              {batchStudents.length === 0 ? (
                <div className="glass-effect rounded-2xl p-12 border border-white/10 text-center">
                  <UserIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                  <p className="text-gray-400">No students found for this batch</p>
                  <p className="text-gray-500 text-sm mt-2">Students will appear here once they have attendance records</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {batchStudents.map((student) => (
                    <div
                      key={student.id}
                      className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl animate-fade-in"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow-lg">
                            <UserIcon className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-white group-hover:gradient-text transition-all duration-300">
                              {student.name}
                            </h3>
                            <p className="text-sm text-purple-400 font-mono">{student.enrollmentNumber}</p>
                            <p className="text-sm text-gray-400">{student.email}</p>
                            <p className="text-xs text-gray-500 mt-1">{student.department}</p>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`text-2xl font-bold ${getAttendanceStatusColor(student.overallAttendance.attendancePercentage)}`}>
                              {student.overallAttendance.attendancePercentage}%
                            </span>
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                              student.overallAttendance.attendancePercentage >= 75 
                                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                : student.overallAttendance.attendancePercentage >= 60
                                ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                                : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}>
                              {student.overallAttendance.attendancePercentage >= 75 ? 'Good' : 
                               student.overallAttendance.attendancePercentage >= 60 ? 'Average' : 'Poor'}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-xs">
                            <div className="text-center">
                              <p className="text-gray-400">Total</p>
                              <p className="text-white font-bold">{student.overallAttendance.totalLectures}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-gray-400">Present</p>
                              <p className="text-green-400 font-bold">{student.overallAttendance.presentCount}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-gray-400">Late</p>
                              <p className="text-yellow-400 font-bold">{student.overallAttendance.lateCount}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-gray-400">Absent</p>
                              <p className="text-red-400 font-bold">{student.overallAttendance.absentCount}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Subject-wise Attendance */}
                      {student.subjectWiseAttendance.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-white/10">
                          <h4 className="text-sm font-semibold text-gray-400 mb-3">Subject-wise Attendance</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {student.subjectWiseAttendance.map((subject) => (
                              <div key={subject.subjectId} className="bg-white/5 rounded-lg p-3 border border-white/10">
                                <div className="flex items-center justify-between mb-2">
                                  <div>
                                    <p className="text-white font-medium text-sm">{subject.subjectName}</p>
                                    <p className="text-gray-400 text-xs">{subject.subjectCode}</p>
                                  </div>
                                  <span className={`text-lg font-bold ${getAttendanceStatusColor(subject.attendancePercentage)}`}>
                                    {subject.attendancePercentage}%
                                  </span>
                                </div>
                                <div className="grid grid-cols-4 gap-1 text-xs">
                                  <div className="text-center">
                                    <p className="text-gray-500">Total</p>
                                    <p className="text-white font-bold">{subject.totalLectures}</p>
                                  </div>
                                  <div className="text-center">
                                    <p className="text-gray-500">Present</p>
                                    <p className="text-green-400 font-bold">{subject.presentCount}</p>
                                  </div>
                                  <div className="text-center">
                                    <p className="text-gray-500">Late</p>
                                    <p className="text-yellow-400 font-bold">{subject.lateCount}</p>
                                  </div>
                                  <div className="text-center">
                                    <p className="text-gray-500">Absent</p>
                                    <p className="text-red-400 font-bold">{subject.absentCount}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Recent Attendance */}
                      {student.recentAttendance.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-white/10">
                          <h4 className="text-sm font-semibold text-gray-400 mb-3">Recent Attendance</h4>
                          <div className="space-y-2">
                            {student.recentAttendance.slice(0, 5).map((record) => (
                              <div key={record.id} className="flex items-center justify-between bg-white/5 rounded-lg p-2 border border-white/10">
                                <div>
                                  <p className="text-white text-sm font-medium">
                                    {record.lecture?.subject?.name || 'Unknown Subject'}
                                  </p>
                                  <p className="text-gray-400 text-xs">
                                    {new Date(record.date).toLocaleDateString()} at {record.time}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(record.status)}`}>
                                    {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                                  </span>
                                  {record.isVerified === 1 && (
                                    <span className="text-blue-400 text-xs">✓</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Attendance Guidelines */}
      <div className="relative z-10 glass-effect rounded-2xl p-6 border border-white/10 animate-fade-in" style={{ animationDelay: '0.7s' }}>
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-3">
          <AttendanceIcon className="w-6 h-6 text-purple-400" />
          Faculty Attendance Management Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-semibold text-green-400">Good Attendance</span>
            </div>
            <p className="text-xs text-gray-400">75% or above - Students eligible for exams</p>
          </div>
          <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-sm font-semibold text-yellow-400">Average Attendance</span>
            </div>
            <p className="text-xs text-gray-400">60-74% - Monitor and encourage students</p>
          </div>
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-sm font-semibold text-red-400">Poor Attendance</span>
            </div>
            <p className="text-xs text-gray-400">Below 60% - Immediate intervention required</p>
          </div>
        </div>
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

export default FacultyAttendance;