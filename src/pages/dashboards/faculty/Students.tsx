import { useEffect, useState } from 'react';
import { getUsersByRole } from '../../../api/userApi';
import type { User } from '../../../api/userApi';
import { StudentIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { formatNumber } from '@/utils/numberUtils';

const FacultyStudents = () => {
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterYear, setFilterYear] = useState<'all' | '1' | '2' | '3' | '4'>('all');
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const departmentId = localStorage.getItem('department_id') || '';

  useEffect(() => {
    fetchStudents();
  }, [currentPage, itemsPerPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      fetchStudents();
    }
  }, [searchTerm, filterYear]);

  const fetchStudents = async () => {
    setLoading(true);
    const result = await getUsersByRole('student', currentPage, itemsPerPage, searchTerm);
    if (result.success && result.data) {
      const filteredStudents = result.data.filter(s => s.departmentId === departmentId);
      setStudents(filteredStudents);

      // Set pagination info from backend
      if (result.pagination) {
        setTotalStudents(result.pagination.total);
        setTotalPages(result.pagination.totalPages);
      } else if (result.count !== undefined) {
        setTotalStudents(result.count);
        setTotalPages(1);
      }
    }
    setLoading(false);
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesYear = filterYear === 'all' || student.year?.toString() === filterYear;
    return matchesSearch && matchesYear;
  });

  const yearCounts = {
    1: students.filter(s => s.year === 1).length,
    2: students.filter(s => s.year === 2).length,
    3: students.filter(s => s.year === 3).length,
    4: students.filter(s => s.year === 4).length,
  };

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('...');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  return (
    <>
      {/* Student Details Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-8 max-w-2xl w-full shadow-2xl animate-scaleIn">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">Student Details</h3>
              <button
                onClick={() => setSelectedStudent(null)}
                className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center justify-center"
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-20 h-20 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center text-3xl font-bold">
                {selectedStudent.fullname.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4 className="text-2xl font-bold text-white">{selectedStudent.fullname}</h4>
                <p className="text-gray-400">{selectedStudent.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Mobile Number</p>
                <p className="text-white font-semibold">{selectedStudent.mobileNumber}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Year</p>
                <p className="text-white font-semibold">Year {selectedStudent.year || 'N/A'}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Status</p>
                <span className={`px-3 py-1 text-xs font-medium rounded-lg ${selectedStudent.isActive
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-red-500/20 text-red-400'
                  }`}>
                  {selectedStudent.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Attendance</p>
                <p className="text-white font-semibold">85%</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/20 text-center">
                <p className="text-2xl font-bold text-white">8.5</p>
                <p className="text-xs text-gray-400">GPA</p>
              </div>
              <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/20 text-center">
                <p className="text-2xl font-bold text-white">12</p>
                <p className="text-xs text-gray-400">Completed</p>
              </div>
              <div className="bg-purple-500/10 rounded-xl p-4 border border-purple-500/20 text-center">
                <p className="text-2xl font-bold text-white">6</p>
                <p className="text-xs text-gray-400">Ongoing</p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all">
                View Performance
              </button>
              <button className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all">
                Contact
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative space-y-8">
        <FloatingParticles />

        {/* Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="animate-slide-up-fade">
            <h2 className="text-4xl font-bold gradient-text mb-2">My Students</h2>
            <p className="text-gray-400">View and manage your students</p>
          </div>
          <button
            onClick={fetchStudents}
            className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 animate-bounce-in"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Stats by Year */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
          {[
            { year: '1st Year', count: yearCounts[1], gradient: 'from-blue-500 to-cyan-500' },
            { year: '2nd Year', count: yearCounts[2], gradient: 'from-purple-500 to-pink-500' },
            { year: '3rd Year', count: yearCounts[3], gradient: 'from-orange-500 to-red-500' },
            { year: '4th Year', count: yearCounts[4], gradient: 'from-green-500 to-emerald-500' },
          ].map((stat, i) => (
            <div
              key={stat.year}
              className="glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 animate-bounce-in"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className={`w-14 h-14 bg-gradient-to-r ${stat.gradient} rounded-xl flex items-center justify-center mb-4 animate-float-up-down`}>
                <StudentIcon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-gray-400 text-sm font-medium mb-1">{stat.year}</h3>
              <p className="text-3xl font-bold text-white">{formatNumber(stat.count)}</p>
            </div>
          ))}
        </div>

        {/* Search and Filter */}
        <div className="glass-effect rounded-2xl p-6 border border-white/10 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search students by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
              />
            </div>
            <div className="flex gap-2">
              {(['all', '1', '2', '3', '4'] as const).map((year) => (
                <button
                  key={year}
                  onClick={() => setFilterYear(year)}
                  className={`px-6 py-3 rounded-xl font-medium transition-all ${filterYear === year
                    ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white !text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                >
                  {year === 'all' ? 'All' : `Year ${year}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="glass-effect rounded-2xl border border-white/10 overflow-hidden relative z-10 animate-slide-up-fade" style={{ animationDelay: '0.5s' }}>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading students...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <StudentIcon className="w-8 h-8 text-purple-400" />
              </div>
              <p className="text-gray-400 text-lg mb-2">No students found</p>
              <p className="text-gray-500 text-sm">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Year</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredStudents.map((student, i) => (
                    <tr key={student.id} className="hover:bg-white/5 transition-all animate-slideInUp" style={{ animationDelay: `${i * 0.05}s` }}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center font-bold text-white">
                            {student.fullname.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-white">{student.fullname}</div>
                            <div className="text-sm text-gray-400">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {student.mobileNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-lg font-medium">
                          Year {student.year || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-medium rounded-lg ${student.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                          }`}>
                          {student.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => setSelectedStudent(student)}
                          className="text-purple-400 hover:text-purple-300 transition-all flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {!loading && filteredStudents.length > 0 && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <p className="text-sm text-gray-400">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalStudents)} of {totalStudents} students
                </p>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                >
                  <option value={5}>5 per page</option>
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                {/* Previous Button */}
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-white/10"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                <div className="flex gap-2">
                  {getPageNumbers().map((page, index) => (
                    page === '...' ? (
                      <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-400">
                        ...
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => goToPage(page as number)}
                        className={`px-4 py-2 rounded-lg transition-all ${currentPage === page
                          ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold'
                          : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                          }`}
                      >
                        {page}
                      </button>
                    )
                  ))}
                </div>

                {/* Next Button */}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-white/10"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default FacultyStudents;
