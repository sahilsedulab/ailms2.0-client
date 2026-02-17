import React from 'react';
import AudioSection from '../../../components/AudioSection';

const AudioLibrary: React.FC = () => {
  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <AudioSection userRole="student" />
      </div>
    </div>
  );
};

export default AudioLibrary;