import React, { useState } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { ChartIcon, TargetIcon, TrendingUpIcon } from '../../../components/icons/DashboardIcons';

interface Grade {
  id: string;
  courseName: string;
  courseCode: string;
  grade: string;
  credits: number;
  semester: string;
  gradePoint: number;
}

const StudentGrades: React.FC = () => {
  // Mock data - replace with actual API call
  const [grades] = useState<Grade[]>([
    { id: '1', courseName: 'Data Structures', courseCode: 'CS201', grade: 'A', credits: 4, semester: 'Fall 2024', gradePoint: 4.0 },
    { id: '2', courseName: 'Database Systems', courseCode: 'CS301', grade: 'A-', credits: 3, semester: 'Fall 2024', gradePoint: 3.7 },
    { id: '3', courseName: 'Web Development', courseCode: 'CS202', grade: 'B+', credits: 3, semester: 'Fall 2024', gradePoint: 3.3 },
    { id: '4', courseName: 'Operating Systems', courseCode: 'CS302', grade: 'A', credits: 4, semester: 'Fall 2024', gradePoint: 4.0 },
  ]);

  const calculateGPA = () => {
    const totalPoints = grades.reduce((sum, g) => sum + (g.gradePoint * g.credits), 0);
    const totalCredits = grades.reduce((sum, g) => sum + g.credits, 0);
    return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00';
  };

  const getGradeColor = (grade: string) => {
    if (grade.startsWith('A')) return 'from-green-500 to-emerald-500';
    if (grade.startsWith('B')) return 'from-blue-500 to-cyan-500';
    if (grade.startsWith('C')) return 'from-yellow-500 to-orange-500';
    return 'from-red-500 to-pink-500';
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10">
        <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Grades</h1>
        <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>View your academic performance</p>
      </div>

      {/* GPA Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        {[
          { title: 'Current GPA', value: calculateGPA(), Icon: TargetIcon, gradient: 'from-purple-500 to-pink-500' },
          { title: 'Total Credits', value: grades.reduce((sum, g) => sum + g.credits, 0), Icon: ChartIcon, gradient: 'from-blue-500 to-cyan-500' },
          { title: 'Courses Completed', value: grades.length, Icon: TrendingUpIcon, gradient: 'from-green-500 to-emerald-500' },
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

      {/* Grades Table */}
      <div className="relative z-10 glass-effect rounded-2xl border border-white/10 overflow-hidden animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <div className="p-6 border-b border-white/10">
          <h2 className="text-2xl font-bold text-white">Course Grades</h2>
          <p className="text-gray-400 mt-1">Detailed breakdown of your academic performance</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Course</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Code</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Credits</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Semester</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Grade</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Grade Point</th>
              </tr>
            </thead>
            <tbody>
              {grades.map((grade, index) => (
                <tr 
                  key={grade.id} 
                  className="border-b border-white/5 hover:bg-white/5 transition-colors duration-200 animate-fade-in"
                  style={{ animationDelay: `${0.4 + index * 0.05}s` }}
                >
                  <td className="px-6 py-4 text-white font-medium">{grade.courseName}</td>
                  <td className="px-6 py-4 text-purple-400 font-mono text-sm">{grade.courseCode}</td>
                  <td className="px-6 py-4 text-gray-400">{grade.credits}</td>
                  <td className="px-6 py-4 text-gray-400">{grade.semester}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-lg bg-gradient-to-r ${getGradeColor(grade.grade)} text-white font-bold text-sm shadow-lg`}>
                      {grade.grade}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-white font-semibold">{grade.gradePoint.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentGrades;
