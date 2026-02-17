import React from 'react';
import { Swords, Clock, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PendingChallenge {
  id: string;
  challengerId: string;
  challengerName: string;
  challengerAvatar?: string;
  subject: string;
  topic: string;
  createdAt: string;
}

interface PendingChallengeNotificationProps {
  challenge: PendingChallenge;
  onDismiss?: () => void;
}

/**
 * Notification component for pending challenges
 * Can be used in notification dropdown or as a banner
 */
const PendingChallengeNotification: React.FC<PendingChallengeNotificationProps> = ({
  challenge,
  onDismiss,
}) => {
  const navigate = useNavigate();

  const handleAccept = () => {
    navigate(`/dashboard/challenge/${challenge.id}`);
    onDismiss?.();
  };

  const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  return (
    <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-2 border-purple-300 dark:border-purple-700 rounded-xl p-4 hover:shadow-lg transition-all">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="flex-shrink-0">
          {challenge.challengerAvatar ? (
            <img
              src={challenge.challengerAvatar}
              alt={challenge.challengerName}
              className="w-12 h-12 rounded-full border-2 border-purple-500"
            />
          ) : (
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <User className="w-6 h-6 text-white" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {challenge.challengerName} challenged you!
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
                  {challenge.subject}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">•</span>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {challenge.topic}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
              <Clock className="w-3 h-3" />
              <span className="text-xs">{timeAgo(challenge.createdAt)}</span>
            </div>
          </div>

          {/* Action Button */}
          <button
            onClick={handleAccept}
            className="w-full mt-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
          >
            <Swords className="w-4 h-4" />
            Accept Challenge
          </button>
        </div>
      </div>
    </div>
  );
};

export default PendingChallengeNotification;
