import React from 'react';
import AudioSection from '../../../components/AudioSection';

const AudioManagement: React.FC = () => {
  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <AudioSection userRole="super_admin" />
      </div>
    </div>
  );
};

export default AudioManagement;