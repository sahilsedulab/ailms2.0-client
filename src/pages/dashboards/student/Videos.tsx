import React from 'react';
import VideoSection from '../../../components/VideoSection';

const VideoManagement: React.FC = () => {
  return (
    <div className="p-6 bg-white dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <VideoSection userRole="student" />
      </div>
    </div>
  );
};

export default VideoManagement;