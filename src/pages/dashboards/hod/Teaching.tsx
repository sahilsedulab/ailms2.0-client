import { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { BookIcon, CalendarIcon, ClockIcon } from '../../../components/icons/DashboardIcons';
import { getAllFacultySubjects } from '../../../api/organizationApi';
import { getLecturesForHOD, type Lecture } from '../../../api/lectureApi';
import { Toast } from '../../../components/Toast';
import { useTheme } from '../../../contexts/ThemeContext';

interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  year: string;
  semester: string;
  division?: string;
}

interface ScheduleItem {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  subjectCode: string;
  subjectName: string;
  lectureType: string;
  division: string;
}

const HODTeaching = () => {
  const { isDarkMode } = useTheme();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  const [activeTab, setActiveTab] = useState<'subjects' | 'schedule'>('subjects');

  const hodId = localStorage.getItem('user_id') || '';

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    fetchTeachingData();
  }, []);

  const fetchTeachingData = async () => {
    setLoading(true);
    try {
      // Fetch HOD's assigned subjects
      const facultyResult = await getAllFacultySubjects();
      
      if (facultyResult.success && facultyResult.faculty) {
        // Find the current HOD in the faculty list
        const hodData = facultyResult.faculty.find((f: any) => f.id === hodId);
        if (hodData && hodData.subjects) {
          setSubjects(hodData.subjects);
        }
      }

      // Fetch HOD's schedule for all days
      if (hodId) {
        const allSchedules: ScheduleItem[] = [];
        
        for (const day of days) {
          try {
            const lectureResponse = await getLecturesForHOD({
              hodId: hodId,
              year: 1,
              semester: '1',
              division: 'A',
              week_day: day.toLowerCase()
            });

            if (lectureResponse.success && lectureResponse.data) {
              const daySchedules = lectureResponse.data.map((lecture: Lecture) => ({
                id: lecture.id,
                day: day,
                startTime: lecture.startTime,
                endTime: lecture.endTime,
                subjectCode: lecture.subject?.code || 'N/A',
                subjectName: lecture.subject?.name || 'Unknown Subject',
                lectureType: lecture.lectureType === 'lab' ? 'Practical' : 'Theory',
                division: lecture.division || 'A'
              }));
              allSchedules.push(...daySchedules);
            }
          } catch (error) {
            console.error(`Error fetching schedule for ${day}:`, error);
          }
        }
        
        setSchedule(allSchedules);
      }
    } catch (error) {
      console.error('Error fetching teaching data:', error);
      setToast({ message: 'Failed to load teaching data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getDaySchedule = () => {
    return schedule.filter(item => item.day === selectedDay);
  };

  const formatTime = (time: string) => {
    if (!time) return 'N/A';
    return time.substring(0, 5);
  };

  if (loading) {
    return (
      <div className="relative space-y-8">
        <FloatingParticles />
        <div className="flex items-center justify-center h-96 relative z-10">
          <div className="text-theme-primary text-xl">Loading teaching information...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <FloatingParticles />
      
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="mb-8 animate-slide-up-fade">
          <h2 className="text-4xl font-bold gradient-text mb-2">My Teaching</h2>
          <p className="text-gray-400">View your assigned subjects and teaching schedule</p>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-8 flex-wrap">
          <button
            onClick={() => setActiveTab('subjects')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'subjects'
                ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg shadow-purple-500/20'
                : `${isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'} text-gray-400 hover:text-gray-300`
            }`}
          >
            <BookIcon className="inline mr-2 w-5 h-5" />
            My Subjects
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'schedule'
                ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg shadow-purple-500/20'
                : `${isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'} text-gray-400 hover:text-gray-300`
            }`}
          >
            <CalendarIcon className="inline mr-2 w-5 h-5" />
            My Schedule
          </button>
        </div>

        {/* Subjects Tab */}
        {activeTab === 'subjects' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {subjects.length > 0 ? (
              subjects.map((subject) => (
                <div
                  key={subject.id}
                  className={`glass-effect rounded-2xl p-6 border transition-all duration-300 hover:scale-105 hover:shadow-lg ${
                    isDarkMode
                      ? 'border-white/10 hover:border-purple-500/50'
                      : 'border-black/10 hover:border-purple-500/30'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-theme-primary mb-1">{subject.name}</h3>
                      <p className={`font-mono text-sm ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>{subject.code}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDarkMode ? 'bg-purple-500/20' : 'bg-purple-500/10'}`}>
                      <BookIcon className={`w-6 h-6 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`} />
                    </div>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Credits:</span>
                      <span className="text-theme-primary font-semibold">{subject.credits}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Year:</span>
                      <span className="text-theme-primary font-semibold">{subject.year}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Semester:</span>
                      <span className="text-theme-primary font-semibold">{subject.semester}</span>
                    </div>
                    {subject.division && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Division:</span>
                        <span className="text-theme-primary font-semibold">{subject.division}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <BookIcon className={`w-16 h-16 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'} mx-auto mb-4`} />
                <p className="text-gray-400 text-lg">No subjects assigned yet</p>
              </div>
            )}
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === 'schedule' && (
          <div>
            {/* Day Selector */}
            <div className="mb-6 flex gap-2 flex-wrap">
              {days.map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                    selectedDay === day
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg shadow-purple-500/20'
                      : `${isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-black/5 hover:bg-black/10'} text-gray-400 hover:text-gray-300`
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>

            {/* Schedule for Selected Day */}
            <div className={`glass-effect rounded-2xl p-6 border ${isDarkMode ? 'border-white/10' : 'border-black/10'}`}>
              <h3 className="text-2xl font-bold text-theme-primary mb-6">
                <CalendarIcon className="inline mr-2 w-6 h-6" />
                {selectedDay}'s Schedule
              </h3>

              {getDaySchedule().length > 0 ? (
                <div className="space-y-4">
                  {getDaySchedule().map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-lg p-4 border transition-all ${
                        isDarkMode
                          ? 'bg-white/5 border-white/10 hover:border-purple-500/50'
                          : 'bg-black/5 border-black/10 hover:border-purple-500/30'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="text-lg font-bold text-theme-primary mb-2">{item.subjectName}</h4>
                          <p className={`font-mono text-sm mb-3 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>{item.subjectCode}</p>
                          
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="flex items-center text-gray-400">
                              <ClockIcon className={`w-4 h-4 mr-2 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`} />
                              {formatTime(item.startTime)} - {formatTime(item.endTime)}
                            </div>
                            <div className="flex items-center text-gray-400">
                              <span className={`mr-2 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>Type:</span>
                              {item.lectureType}
                            </div>
                            <div className="flex items-center text-gray-400">
                              <span className={`mr-2 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>Division:</span>
                              {item.division}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CalendarIcon className={`w-16 h-16 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'} mx-auto mb-4`} />
                  <p className="text-gray-400 text-lg">No classes scheduled for {selectedDay}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HODTeaching;
