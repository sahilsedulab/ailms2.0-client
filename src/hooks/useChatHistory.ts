import { useState, useEffect, useCallback } from 'react';
import * as chatHistoryApi from '../api/chatHistoryApi';
import type { ChatHistory, ChatMessage } from '../api/chatHistoryApi';

// Get user-specific storage key to prevent cross-user data leakage
const getUserStorageKey = (): string => {
  try {
    // Get user ID from token or session
    const token = localStorage.getItem('token');
    if (token) {
      // Parse JWT to get user ID (sub claim)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.sub || payload.userId || 'unknown';
      return `edulab_chat_histories_${userId}`;
    }
  } catch (err) {
    console.error('Error getting user ID from token:', err);
  }
  return 'edulab_chat_histories_default';
};

const getUserSyncKey = (): string => {
  try {
    const token = localStorage.getItem('token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.sub || payload.userId || 'unknown';
      return `edulab_last_sync_${userId}`;
    }
  } catch (err) {
    console.error('Error getting user ID from token:', err);
  }
  return 'edulab_last_sync_default';
};

const SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Helper to ensure dates are Date objects
const normalizeChatHistory = (chat: any): ChatHistory => ({
  ...chat,
  createdAt: chat.createdAt instanceof Date ? chat.createdAt : new Date(chat.createdAt),
  lastUpdated: chat.lastUpdated instanceof Date ? chat.lastUpdated : new Date(chat.lastUpdated),
  messages: Array.isArray(chat.messages) ? chat.messages.map((m: any) => ({
    ...m,
    timestamp: m.timestamp instanceof Date ? m.timestamp : new Date(m.timestamp)
  })) : []
});

interface UseChatHistoryReturn {
  chatHistories: ChatHistory[];
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  createChat: (title: string, messages?: ChatMessage[]) => Promise<ChatHistory | null>;
  updateChat: (id: string, title?: string, messages?: ChatMessage[]) => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
  loadChat: (id: string) => ChatHistory | null;
  syncWithServer: () => Promise<void>;
  refreshFromServer: () => Promise<void>;
}

export const useChatHistory = (): UseChatHistoryReturn => {
  const [chatHistories, setChatHistories] = useState<ChatHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load from localStorage
  const loadFromLocalStorage = useCallback((): ChatHistory[] => {
    try {
      const storageKey = getUserStorageKey();
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log(`[ChatHistory] Loaded ${parsed.length} chats from localStorage (key: ${storageKey})`);
        return parsed.map((h: any) => normalizeChatHistory(h));
      }
    } catch (err) {
      console.error('Error loading from localStorage:', err);
    }
    return [];
  }, []);

  // Save to localStorage
  const saveToLocalStorage = useCallback((histories: ChatHistory[]) => {
    try {
      const storageKey = getUserStorageKey();
      localStorage.setItem(storageKey, JSON.stringify(histories));
      console.log(`[ChatHistory] Saved ${histories.length} chats to localStorage (key: ${storageKey})`);
    } catch (err) {
      console.error('Error saving to localStorage:', err);
    }
  }, []);

  // Get last sync time
  const getLastSyncTime = useCallback((): number => {
    const syncKey = getUserSyncKey();
    const lastSync = localStorage.getItem(syncKey);
    return lastSync ? parseInt(lastSync, 10) : 0;
  }, []);

  // Set last sync time
  const setLastSyncTime = useCallback(() => {
    const syncKey = getUserSyncKey();
    localStorage.setItem(syncKey, Date.now().toString());
  }, []);

  // Check if sync is needed
  const needsSync = useCallback((): boolean => {
    const lastSync = getLastSyncTime();
    return Date.now() - lastSync > SYNC_INTERVAL;
  }, [getLastSyncTime]);

  // Sync with server
  const syncWithServer = useCallback(async () => {
    if (isSyncing) return;
    
    setIsSyncing(true);
    setError(null);

    try {
      const localChats = loadFromLocalStorage();
      
      console.log(`[ChatHistory] Syncing ${localChats.length} local chats with server`);
      
      // Sync with server
      const response = await chatHistoryApi.syncChats(localChats);
      
      if (response.success && response.data) {
        // Normalize dates from server response
        const normalizedData = response.data.map(normalizeChatHistory);
        
        // SECURITY: Verify all returned chats have the same userId
        const userIds = new Set(normalizedData.map(chat => chat.userId));
        if (userIds.size > 1) {
          console.error('[ChatHistory] SECURITY WARNING: Server returned chats from multiple users!', Array.from(userIds));
          // Filter to only keep chats from the first userId (should be current user)
          const primaryUserId = normalizedData[0]?.userId;
          const filteredData = normalizedData.filter(chat => chat.userId === primaryUserId);
          setChatHistories(filteredData);
          saveToLocalStorage(filteredData);
          setError('Security issue detected: received chats from multiple users. Filtered to your chats only.');
        } else {
          // Update local storage with server data
          setChatHistories(normalizedData);
          saveToLocalStorage(normalizedData);
        }
        
        setLastSyncTime();
        console.log(`✅ Synced ${response.synced || 0} chats with server, total: ${normalizedData.length}`);
      }
    } catch (err: any) {
      console.error('Sync error:', err);
      setError(err.message || 'Failed to sync with server');
      // On error, continue with local data
      const localChats = loadFromLocalStorage();
      setChatHistories(localChats);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, loadFromLocalStorage, saveToLocalStorage, setLastSyncTime]);

  // Refresh from server (force fetch)
  const refreshFromServer = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await chatHistoryApi.getAllChats(false, 'topic_plan');
      
      if (response.success && response.data) {
        // Normalize dates from server response
        const normalizedData = response.data.map(normalizeChatHistory);
        
        // SECURITY: Verify all returned chats have the same userId
        const userIds = new Set(normalizedData.map(chat => chat.userId));
        if (userIds.size > 1) {
          console.error('[ChatHistory] SECURITY WARNING: Server returned chats from multiple users!', Array.from(userIds));
          // Filter to only keep chats from the first userId (should be current user)
          const primaryUserId = normalizedData[0]?.userId;
          const filteredData = normalizedData.filter(chat => chat.userId === primaryUserId);
          setChatHistories(filteredData);
          saveToLocalStorage(filteredData);
          setError('Security issue detected: received chats from multiple users. Filtered to your chats only.');
        } else {
          setChatHistories(normalizedData);
          saveToLocalStorage(normalizedData);
        }
        
        setLastSyncTime();
        console.log(`[ChatHistory] Refreshed ${normalizedData.length} chats from server`);
      }
    } catch (err: any) {
      console.error('Refresh error:', err);
      setError(err.message || 'Failed to refresh from server');
      // Fallback to local storage
      const localChats = loadFromLocalStorage();
      setChatHistories(localChats);
    } finally {
      setIsLoading(false);
    }
  }, [loadFromLocalStorage, saveToLocalStorage, setLastSyncTime]);

  // Create a new chat
  const createChat = useCallback(async (
    title: string, 
    messages: ChatMessage[] = []
  ): Promise<ChatHistory | null> => {
    try {
      // Create on server first
      const response = await chatHistoryApi.createChat({
        title,
        messages,
        chatType: 'topic_plan'
      });

      if (response.success && response.data) {
        const newChat = normalizeChatHistory(response.data);
        
        // Update local state and storage
        const updated = [newChat, ...chatHistories];
        setChatHistories(updated);
        saveToLocalStorage(updated);
        
        return newChat;
      }
    } catch (err: any) {
      console.error('Create chat error:', err);
      setError(err.message || 'Failed to create chat');
      
      // Fallback: create locally only
      const localChat: ChatHistory = {
        id: `chat_${Date.now()}`,
        userId: 'local',
        title,
        messages,
        chatType: 'topic_plan',
        isArchived: false,
        createdAt: new Date(),
        lastUpdated: new Date()
      };
      
      const updated = [localChat, ...chatHistories];
      setChatHistories(updated);
      saveToLocalStorage(updated);
      
      return localChat;
    }
    
    return null;
  }, [chatHistories, saveToLocalStorage]);

  // Update a chat
  const updateChat = useCallback(async (
    id: string,
    title?: string,
    messages?: ChatMessage[]
  ) => {
    try {
      // Update on server
      const response = await chatHistoryApi.updateChat(id, { title, messages });

      if (response.success && response.data) {
        const normalizedChat = normalizeChatHistory(response.data);
        // Update local state and storage
        const updated = chatHistories.map(h =>
          h.id === id ? normalizedChat : h
        );
        setChatHistories(updated);
        saveToLocalStorage(updated);
      }
    } catch (err: any) {
      console.error('Update chat error:', err);
      setError(err.message || 'Failed to update chat');
      
      // Fallback: update locally only
      const updated = chatHistories.map(h =>
        h.id === id
          ? { ...h, title: title || h.title, messages: messages || h.messages, lastUpdated: new Date() }
          : h
      );
      setChatHistories(updated);
      saveToLocalStorage(updated);
    }
  }, [chatHistories, saveToLocalStorage]);

  // Delete a chat
  const deleteChat = useCallback(async (id: string) => {
    try {
      // Delete from server
      await chatHistoryApi.deleteChat(id);
      
      // Update local state and storage
      const updated = chatHistories.filter(h => h.id !== id);
      setChatHistories(updated);
      saveToLocalStorage(updated);
    } catch (err: any) {
      console.error('Delete chat error:', err);
      setError(err.message || 'Failed to delete chat');
      
      // Fallback: delete locally only
      const updated = chatHistories.filter(h => h.id !== id);
      setChatHistories(updated);
      saveToLocalStorage(updated);
    }
  }, [chatHistories, saveToLocalStorage]);

  // Load a specific chat
  const loadChat = useCallback((id: string): ChatHistory | null => {
    return chatHistories.find(h => h.id === id) || null;
  }, [chatHistories]);

  // Initial load
  useEffect(() => {
    const initialize = async () => {
      // Clear any old non-user-specific storage keys
      const oldStorageKey = 'edulab_chat_histories';
      const oldSyncKey = 'edulab_last_sync';
      if (localStorage.getItem(oldStorageKey)) {
        console.warn('[ChatHistory] Removing old non-user-specific storage key');
        localStorage.removeItem(oldStorageKey);
      }
      if (localStorage.getItem(oldSyncKey)) {
        console.warn('[ChatHistory] Removing old non-user-specific sync key');
        localStorage.removeItem(oldSyncKey);
      }

      // Load from localStorage immediately
      const localChats = loadFromLocalStorage();
      setChatHistories(localChats);
      setIsLoading(false);

      // Check if sync is needed
      if (needsSync()) {
        await syncWithServer();
      }
    };

    initialize();
  }, [loadFromLocalStorage, needsSync, syncWithServer]);

  // Auto-sync periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (needsSync()) {
        syncWithServer();
      }
    }, SYNC_INTERVAL);

    return () => clearInterval(interval);
  }, [needsSync, syncWithServer]);

  return {
    chatHistories,
    isLoading,
    isSyncing,
    error,
    createChat,
    updateChat,
    deleteChat,
    loadChat,
    syncWithServer,
    refreshFromServer
  };
};
