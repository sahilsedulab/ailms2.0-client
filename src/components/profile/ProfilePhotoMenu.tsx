import React, { useRef } from 'react';

interface ProfilePhotoMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdatePhoto: (file: File) => void;
  onShareStory: () => void;
  position?: { x: number; y: number };
}

export const ProfilePhotoMenu: React.FC<ProfilePhotoMenuProps> = ({
  isOpen,
  onClose,
  onUpdatePhoto,
  onShareStory
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpdatePhoto(file);
      onClose();
    }
  };

  const handleUpdatePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handleShareStoryClick = () => {
    onShareStory();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Menu */}
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
  {/* Backdrop */}
  <div 
    className="absolute inset-0 bg-black/50 backdrop-blur-sm"
    onClick={onClose}
  />

  {/* Modal */}
  <div className="relative w-80 bg-white dark:bg-black rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden transition-colors duration-300">

    {/* Header */}
    <div className="p-5 border-b border-gray-200 dark:border-gray-800">
      <h3 className="text-lg font-semibold text-black dark:text-white">
        Profile Picture
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        Choose an action
      </p>
    </div>

    {/* Actions */}
    <div className="p-2 space-y-1">

      {/* Update Photo */}
      <button
        onClick={handleUpdatePhotoClick}
        className="w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 hover:bg-gray-100 dark:hover:bg-white/10 group"
      >
        <div className="bg-gray-200 dark:bg-white/10 p-3 rounded-xl group-hover:scale-105 transition-transform">
          <span className="text-xl text-black dark:text-white">📸</span>
        </div>
        <div className="text-left">
          <p className="text-black dark:text-white font-medium">
            Update Profile Picture
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Upload a new photo
          </p>
        </div>
      </button>

      {/* Share Story */}
      <button
        onClick={handleShareStoryClick}
        className="w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 hover:bg-gray-100 dark:hover:bg-white/10 group"
      >
        <div className="bg-gray-200 dark:bg-white/10 p-3 rounded-xl group-hover:scale-105 transition-transform">
          <span className="text-xl text-black dark:text-white">📖</span>
        </div>
        <div className="text-left">
          <p className="text-black dark:text-white font-medium">
            Share Story
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Post a new story
          </p>
        </div>
      </button>

    </div>

    {/* Footer */}
    <div className="p-4 border-t border-gray-200 dark:border-gray-800">
      <button
        onClick={onClose}
        className="w-full px-4 py-2 rounded-lg bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-black dark:text-white transition-all duration-200"
      >
        Cancel
      </button>
    </div>

  </div>
</div>


      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </>
  );
};
