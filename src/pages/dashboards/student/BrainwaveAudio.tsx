import React from 'react';
import AudioSection from '../../../components/AudioSection';

const BrainwaveAudio: React.FC = () => {
  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            🧠 Brainwave Entertainment
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Discover and listen to specially curated brainwave audio files designed to enhance your learning experience.
          </p>
        </div>
        <AudioSection userRole="student" />
      </div>
    </div>
  );
};

export default BrainwaveAudio;