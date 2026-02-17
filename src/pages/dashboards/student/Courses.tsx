import React, { useEffect, useState } from 'react';
import { getSubjectsByCourse } from '../../../api/organizationApi';
import type { Subject } from '../../../api/organizationApi';
import { BookIcon, ClockIcon } from '../../../components/icons/DashboardIcons';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { getMyProfile } from '../../../api/userApi';

const StudentCourses: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [courseId, setCourseId] = useState<string>(localStorage.getItem('course_id') || '');

  useEffect(() => {
    fetchSubjects();
  }, [courseId]);

  const fetchSubjects = async () => {
    setLoading(true);
    
    // If courseId is not in localStorage, try to fetch it from user profile
    let finalCourseId = courseId;
    if (!finalCourseId) {
      try {
        const response = await getMyProfile();
        if (response.success && response.data?.courseId) {
          finalCourseId = response.data.courseId;
          setCourseId(finalCourseId);
          localStorage.setItem('course_id', finalCourseId);
        }
      } catch (error) {
        console.error('Error fetching user course ID:', error);
      }
    }

    if (!finalCourseId) {
      setSubjects([]);
      setLoading(false);
      return;
    }

    const response = await getSubjectsByCourse(finalCourseId);
    if (response.success && response.subjects) {
      setSubjects(response.subjects.filter((s: any) => s.isActive));
    } else {
      setSubjects([]);
    }
    setLoading(false);
  };

  const gradients = [
    'from-blue-500 to-cyan-500',
    'from-purple-500 to-pink-500',
    'from-orange-500 to-red-500',
    'from-green-500 to-emerald-500',
    'from-indigo-500 to-blue-500',
    'from-yellow-500 to-orange-500',
  ];

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {/* Header */}
      <div className="relative z-10">
        <h1 className="text-4xl font-bold gradient-text mb-2 animate-fade-in">My Courses</h1>
        <p className="text-gray-400 animate-fade-in" style={{ animationDelay: '0.1s' }}>View and manage your enrolled courses</p>
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
        {loading ? (
          <div className="col-span-full text-center text-gray-400 py-12 glass-effect rounded-2xl border border-white/10">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
            <p>Loading courses...</p>
          </div>
        ) : subjects.length === 0 ? (
          <div className="col-span-full text-center text-gray-400 py-12 glass-effect rounded-2xl border border-white/10">
            <BookIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p>No courses available</p>
          </div>
        ) : (
          subjects.map((subject, index) => (
            <div
              key={subject.id}
              className="relative group glass-effect rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl animate-bounce-in cursor-pointer"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-cyan-600/0 group-hover:from-purple-600/10 group-hover:to-cyan-600/10 rounded-2xl transition-all duration-500"></div>
              
              <div className="relative">
                {/* Course Icon */}
                <div className={`w-14 h-14 bg-gradient-to-r ${gradients[index % gradients.length]} rounded-xl flex items-center justify-center shadow-lg mb-4 group-hover:shadow-2xl transition-all duration-300 animate-float-up-down`}>
                  <BookIcon className="w-7 h-7 text-white" />
                </div>

                {/* Course Info */}
                <h3 className="text-xl font-bold text-white mb-2 group-hover:gradient-text transition-all duration-300">
                  {subject.name}
                </h3>
                <p className="text-sm text-purple-400 mb-3 font-mono">Code: {subject.code}</p>
                <p className="text-sm text-gray-400 mb-4 line-clamp-2">
                  {subject.description || 'No description available'}
                </p>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <div className="flex items-center gap-2 text-gray-400">
                    <ClockIcon className="w-4 h-4" />
                    <span className="text-sm">{subject.credits || 'N/A'} Credits</span>
                  </div>
                  <button className="px-4 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-sm rounded-lg hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105">
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudentCourses;
