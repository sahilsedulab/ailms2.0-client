import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import socketService from '../services/socketService';

interface OnlineUsersContextType {
  onlineUsers: Set<string>;
  isUserOnline: (userId: string) => boolean;
}

const OnlineUsersContext = createContext<OnlineUsersContextType | undefined>(undefined);

interface OnlineUsersProviderProps {
  children: ReactNode;
  currentUserId?: string;
}

export const OnlineUsersProvider: React.FC<OnlineUsersProviderProps> = ({ 
  children, 
  currentUserId 
}) => {
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!currentUserId) {
      console.log('⚠️ OnlineUsersContext: No currentUserId provided');
      return;
    }

    console.log('🔌 OnlineUsersContext: Setting up for user:', currentUserId);

    // Connect to socket
    const socket = socketService.connect(currentUserId);
    if (!socket) {
      console.error('❌ Failed to connect socket');
      return;
    }

    // Clear any existing listeners first
    socketService.offOnlineStatusListeners();

    // Listen for initial online users list
    socketService.onOnlineUsers((userIds: string[]) => {
      console.log('📋 Received online users list:', userIds);
      setOnlineUsers(new Set(userIds));
    });

    // Listen for user coming online
    socketService.onUserOnline(({ userId }: { userId: string }) => {
      console.log('� User acame online:', userId);
      setOnlineUsers(prev => {
        const newSet = new Set([...prev, userId]);
        console.log('📊 Updated online users (add):', Array.from(newSet));
        return newSet;
      });
    });

    // Listen for user going offline
    socketService.onUserOffline(({ userId }: { userId: string }) => {
      console.log('🔴 User went offline:', userId);
      setOnlineUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        console.log('📊 Updated online users (remove):', Array.from(newSet));
        return newSet;
      });
    });

    // Listen for test event to verify socket communication
    socketService.getSocket()?.on("test_event", (data: any) => {
      console.log('🧪 Received test event:', data);
    });

    // Test if socket is actually connected and can receive events
    setTimeout(() => {
      console.log('🔍 Socket connection status:', {
        connected: socketService.isConnected(),
        socketId: socketService.getSocket()?.id
      });
    }, 2000);

    return () => {
      console.log('🧹 Cleaning up online status listeners');
      socketService.offOnlineStatusListeners();
    };
  }, [currentUserId]);

  const isUserOnline = (userId: string): boolean => {
    const isOnline = onlineUsers.has(userId);
    // Only log if we're checking for a user that should be online but isn't
    if (!isOnline && onlineUsers.size > 0) {
      console.log(`🔍 User ${userId} not found in online users:`, Array.from(onlineUsers));
    }
    return isOnline;
  };

  return (
    <OnlineUsersContext.Provider value={{ onlineUsers, isUserOnline }}>
      {children}
    </OnlineUsersContext.Provider>
  );
};

export const useOnlineUsers = (): OnlineUsersContextType => {
  const context = useContext(OnlineUsersContext);
  if (!context) {
    throw new Error('useOnlineUsers must be used within an OnlineUsersProvider');
  }
  return context;
};