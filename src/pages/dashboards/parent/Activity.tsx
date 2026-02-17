import { useState, useEffect } from 'react';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { ChartIcon } from '../../../components/icons/DashboardIcons';
import { TimeSpentChart } from '../../../components/timeSpentChart';
import { getApprovedChildren } from '../../../api/parentApi';
import type { ApprovedChild } from '../../../api/parentApi';

const Activity = () => {
  const [approvedChildren, setApprovedChildren] = useState<ApprovedChild[]>([]);
  const [selectedChild, setSelectedChild] = useState<ApprovedChild | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    try {
      setIsLoading(true);
      const response = await getApprovedChildren();
      setApprovedChildren(response.children || []);
      
      // Auto-select first child if available
      if (response.children && response.children.length > 0) {
        setSelectedChild(response.children[0]);
      }
    } catch (error: any) {
      console.error('Error fetching children:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative space-y-8">
      <FloatingParticles />

      {/* Header */}
      <div className="relative z-10">
        <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
          <ChartIcon className="w-8 h-8 text-pink-400" />
          Time Tracking
        </h1>
        <p className="text-gray-400">Monitor your children's daily activity and time spent on different features</p>
      </div>

      {isLoading ? (
        <div className="relative z-10 glass-effect rounded-2xl p-12 border border-white/10 text-center">
          <svg className="animate-spin h-12 w-12 text-pink-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-400">Loading children...</p>
        </div>
      ) : approvedChildren.length === 0 ? (
        <div className="relative z-10 glass-effect rounded-2xl p-12 border border-white/10 text-center animate-fade-in">
          <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No Children Added Yet</h3>
          <p className="text-gray-400">Add your child to start tracking their activity</p>
        </div>
      ) : (
        <div className="relative z-10 space-y-6">
          {/* Children Selection */}
          <div className="glass-effect rounded-2xl p-6 border border-white/10 animate-bounce-in">
            <h2 className="text-lg font-bold text-white mb-4">Select a Child</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {approvedChildren.map((child) => (
                <button
                  key={child.id}
                  onClick={() => setSelectedChild(child)}
                  className={`group p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                    selectedChild?.id === child.id
                      ? 'bg-pink-500/20 border-pink-500 shadow-lg shadow-pink-500/30'
                      : 'bg-white/5 border-white/10 hover:border-pink-500/50 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg transition-all ${
                      selectedChild?.id === child.id
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white'
                        : 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white'
                    }`}>
                      {child.fullname.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <h3 className={`font-semibold transition-all ${
                        selectedChild?.id === child.id ? 'text-white' : 'text-gray-300 group-hover:text-white'
                      }`}>
                        {child.fullname}
                      </h3>
                      <p className="text-xs text-gray-500">Year {child.year}</p>
                    </div>
                  </div>
                  {selectedChild?.id === child.id && (
                    <div className="flex items-center gap-1 text-pink-400 text-sm font-semibold">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Selected
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Time Tracking Chart for Selected Child */}
          {selectedChild && (
            <div className="relative z-10 animate-fade-in">
              <TimeSpentChart studentId={selectedChild.studentProfileId} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Activity;
