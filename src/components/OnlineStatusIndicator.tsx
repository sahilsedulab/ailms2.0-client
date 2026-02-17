import { useOnlineUsers } from '../contexts/OnlineUsersContext';

interface OnlineStatusIndicatorProps {
  userId: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const OnlineStatusIndicator = ({ 
  userId, 
  showText = false, 
  size = 'md',
  className = '' 
}: OnlineStatusIndicatorProps) => {
  const { isUserOnline } = useOnlineUsers();
  const online = isUserOnline(userId);

  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  if (showText) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className={`${sizeClasses[size]} rounded-full ${
          online ? 'bg-green-500' : 'bg-gray-500'
        } ${online ? 'animate-pulse' : ''}`}></div>
        <span className={`${textSizeClasses[size]} ${
          online ? 'text-green-400' : 'text-theme-secondary'
        }`}>
          {online ? 'Online' : 'Offline'}
        </span>
      </div>
    );
  }

  return (
    <div 
      className={`${sizeClasses[size]} rounded-full ${
        online ? 'bg-green-500' : 'bg-gray-500'
      } ${online ? 'animate-pulse' : ''} ${className}`}
      title={online ? 'Online' : 'Offline'}
    />
  );
};

export default OnlineStatusIndicator;