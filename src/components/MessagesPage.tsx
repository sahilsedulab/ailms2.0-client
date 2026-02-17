import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getConversations, type Conversation } from '../api/chatApi';
import { getMyProfile } from '../api/userApi';
import { getAllPublicStudentProfiles, type StudentProfile } from '../api/studentProfileApi';
import { getFollowing, type FollowProfile } from '../api/followApi';
import { FloatingParticles } from './FloatingParticles';
import socketService from '../services/socketService';
import OnlineStatusIndicator from './OnlineStatusIndicator';
import { useTheme } from '../contexts/ThemeContext';

const MessagesPage = () => {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [currentUserProfileId, setCurrentUserProfileId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [studentProfiles, setStudentProfiles] = useState<StudentProfile[]>([]);
  const [followingUsers, setFollowingUsers] = useState<FollowProfile[]>([]);
  const [searchResults, setSearchResults] = useState<FollowProfile[]>([]);

  useEffect(() => {
    fetchCurrentUser();
    fetchStudentProfiles();
  }, []);

  useEffect(() => {
    if (currentUserProfileId) {
      fetchFollowingUsers();
    }
  }, [currentUserProfileId]);

  // Update profile ID when both currentUserId and studentProfiles are available
  useEffect(() => {
    if (currentUserId && studentProfiles.length > 0 && !currentUserProfileId) {
      const profile = studentProfiles.find(p => p.userId === currentUserId);
      if (profile) {
        setCurrentUserProfileId(profile.id);
      }
    }
  }, [currentUserId, studentProfiles, currentUserProfileId]);

  useEffect(() => {
    if (currentUserId) {
      fetchConversations();
      
      // Connect to socket for real-time updates
      socketService.connect(currentUserId);
      
      // Listen for new messages to update conversation list
      socketService.onReceiveMessage(() => {
        // Refresh conversations when new message arrives
        fetchConversations();
      });
    }

    return () => {
      socketService.offReceiveMessage();
    };
  }, [currentUserId]);

  const fetchCurrentUser = async () => {
    try {
      const result = await getMyProfile();
      if (result.success && result.data) {
        setCurrentUserId(result.data.id);
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  const fetchStudentProfiles = async () => {
    try {
      const result = await getAllPublicStudentProfiles();
      if (result.success && result.data) {
        setStudentProfiles(result.data.profiles || []);
        
        // Find current user's profile ID after profiles are loaded
        if (currentUserId) {
          const profile = result.data.profiles?.find((p: StudentProfile) => p.userId === currentUserId);
          if (profile) {
            setCurrentUserProfileId(profile.id);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching student profiles:', error);
    }
  };

  const fetchFollowingUsers = async () => {
    if (!currentUserProfileId) return;
    
    try {
      const result = await getFollowing(currentUserProfileId);
      if (result.success && result.data) {
        setFollowingUsers(result.data.following || []);
      }
    } catch (error) {
      console.error('Error fetching following users:', error);
    }
  };

  const fetchConversations = async () => {
    if (!currentUserId) {
      console.warn('Cannot fetch conversations: currentUserId is not set');
      return;
    }

    setLoading(true);
    try {
      const result = await getConversations(currentUserId);
      
      if (result.success && result.data) {
        // Process raw chat messages into conversations
        const messages: any[] = result.data || [];
        const conversationsMap = new Map();

        for (const message of messages) {
          
          // Skip if message doesn't have required fields
          if (!message.senderId && !message.sender && !message.receiverId && !message.receiver && !message.message) {
            console.warn('Skipping invalid message - no sender/receiver info:', message);
            continue;
          }

          // Handle both direct ID fields and nested objects
          const senderId = message.senderId || message.sender?.id;
          const receiverId = message.receiverId || message.receiver?.id;
          
          const partnerId = senderId === currentUserId ? receiverId : senderId;
          const partner = senderId === currentUserId ? message.receiver : message.sender;

          // Skip if we can't determine the partner
          if (!partnerId || !partner) {
            console.warn('Skipping message with missing partner info:', message);
            continue;
          }

          if (!conversationsMap.has(partnerId)) {
            // Count unread messages from this partner
            const unreadCount = messages.filter((msg: any) => {
              const msgSenderId = msg.senderId || msg.sender?.id;
              const msgReceiverId = msg.receiverId || msg.receiver?.id;
              return msgSenderId === partnerId && 
                     msgReceiverId === currentUserId && 
                     !msg.isRead;
            }).length;

            // Find the corresponding StudentProfile for profile picture
            const studentProfile = studentProfiles.find(profile => profile.userId === partnerId);

            conversationsMap.set(partnerId, {
              userId: partnerId,
              fullname: partner?.fullname || 'Unknown User',
              profilePicture: studentProfile?.profilePicture,
              lastMessage: message.message || (message.mediaType === 'image' ? '📷 Image' : '📎 Media'),
              lastMessageTime: message.createdAt,
              lastMessageSenderId: senderId,
              lastMessageIsRead: message.isRead,
              unreadCount: unreadCount
            });
          }
        }

        const conversationsList = Array.from(conversationsMap.values());
        setConversations(conversationsList);
      } else {
        setConversations([]);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setConversations([]);
    }
    setLoading(false);
  };

  // Filter existing conversations
  const filteredConversations = conversations.filter(conversation =>
    conversation.fullname?.toLowerCase()?.includes(searchTerm.toLowerCase()) || false
  );

  // Search in followed users when there's a search term
  useEffect(() => {
    if (searchTerm.trim()) {
      const results = followingUsers.filter(user =>
        user.fullname?.toLowerCase()?.includes(searchTerm.toLowerCase()) &&
        !conversations.some(conv => conv.userId === user.userId) // Exclude users with existing conversations
      );
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  }, [searchTerm, followingUsers, conversations]);

  const startNewConversation = (user: FollowProfile) => {
    // Navigate to chat page
    navigate(`/dashboard/chat/${user.userId}`);
    setSearchTerm(''); // Clear search after selecting
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  return (
    <div className="relative min-h-screen p-4 md:p-6">
      <FloatingParticles />
      
      <div className="relative z-10 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold gradient-text animate-fade-in">Messages</h1>
          <p className="text-theme-secondary animate-fade-in">
            Stay connected with your fellow students
          </p>
        </div>

        {/* Search Bar */}
        <div className="glass-effect-theme rounded-2xl border border-theme-primary p-6">
          <div className="relative max-w-md mx-auto">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search conversations or find people you follow..."
              className={`w-full px-4 py-3 ${isDarkMode ? 'bg-white/10 border-white/20 text-white placeholder-gray-400' : 'bg-black/10 border-black/20 text-black placeholder-gray-600'} border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 pl-12`}
            />
            <svg 
              className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-theme-secondary"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Search Results for Following Users */}
        {searchTerm && searchResults.length > 0 && (
          <div className="glass-effect-theme rounded-2xl border border-theme-primary overflow-hidden">
            <div className="p-4 border-b border-theme-primary">
              <h3 className="text-lg font-semibold text-theme-primary flex items-center gap-2">
                <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                People you follow
              </h3>
              <p className="text-sm text-theme-secondary">Start a new conversation</p>
            </div>
            <div className="divide-y divide-theme-primary">
              {searchResults.map((user, index) => (
                <div
                  key={user.userId}
                  className={`p-6 ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'} transition-all duration-300 cursor-pointer group animate-fade-in`}
                  style={{ animationDelay: `${index * 0.1}s` }}
                  onClick={() => startNewConversation(user)}
                >
                  <div className="flex items-center gap-4">
                    {/* Profile Picture */}
                    <div className="flex-shrink-0 relative">
                      {(() => {
                        const studentProfile = studentProfiles.find(profile => profile.userId === user.userId);
                        return studentProfile?.profilePicture ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${studentProfile.profilePicture}`}
                            alt={user.fullname}
                            className="w-14 h-14 rounded-full object-cover border-2 border-white/20 group-hover:border-purple-500/50 transition-colors"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              const fallback = target.nextElementSibling as HTMLElement;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                          />
                        ) : null;
                      })()}
                      <div 
                        className={`w-14 h-14 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-lg font-bold border-2 border-white/20 group-hover:border-purple-500/50 transition-colors ${
                          studentProfiles.find(profile => profile.userId === user.userId)?.profilePicture ? 'hidden' : 'flex'
                        }`}
                      >
                        {user.fullname.charAt(0).toUpperCase()}
                      </div>
                      {/* Online indicator */}
                      <div className="absolute bottom-0 right-0">
                        <OnlineStatusIndicator 
                          userId={user.userId} 
                          size="lg" 
                          className="border-2 border-gray-900"
                        />
                      </div>
                    </div>

                    {/* User Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-theme-primary font-semibold text-lg group-hover:text-purple-400 transition-colors truncate">
                        {user.fullname}
                      </h3>
                      <p className="text-theme-secondary text-sm">
                        Start a conversation
                      </p>
                    </div>

                    {/* Message Icon */}
                    <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Search Results Message */}
        {searchTerm && searchResults.length === 0 && filteredConversations.length === 0 && !loading && (
          <div className="glass-effect-theme rounded-2xl border border-theme-primary p-8 text-center">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
              🔍
            </div>
            <h3 className="text-xl font-bold text-theme-primary mb-2">No Results Found</h3>
            <p className="text-theme-secondary mb-4">
              No conversations or followed users found for "{searchTerm}"
            </p>
            <button
              onClick={() => setSearchTerm('')}
              className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors"
            >
              Clear Search
            </button>
          </div>
        )}

        {/* Conversations List */}
        <div className="glass-effect-theme rounded-2xl border border-theme-primary overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-theme-secondary">Loading conversations...</p>
            </div>
          ) : filteredConversations.length > 0 ? (
            <div className="divide-y divide-theme-primary">
              {filteredConversations.map((conversation, index) => (
                <div
                  key={conversation.userId}
                  className={`p-6 ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'} transition-all duration-300 cursor-pointer group animate-fade-in`}
                  style={{ animationDelay: `${index * 0.1}s` }}
                  onClick={() => {
                    // Navigate to chat page
                    navigate(`/dashboard/chat/${conversation.userId}`);
                    // Dispatch event to refresh unread count when conversation is opened
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent('messageRead'));
                    }, 500);
                  }}
                >
                  <div className="flex items-center gap-4">
                    {/* Profile Picture */}
                    <div className="flex-shrink-0 relative">
                      {conversation.profilePicture ? (
                        <img
                          src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${conversation.profilePicture}`}
                          alt={conversation.fullname}
                          className="w-14 h-14 rounded-full object-cover border-2 border-white/20 group-hover:border-purple-500/50 transition-colors"
                          onError={(e) => {
                            // Fallback to avatar if image fails to load
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const fallback = target.nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className={`w-14 h-14 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-lg font-bold border-2 border-white/20 group-hover:border-purple-500/50 transition-colors ${conversation.profilePicture ? 'hidden' : 'flex'}`}
                      >
                        {conversation.fullname.charAt(0).toUpperCase()}
                      </div>
                      {/* Online indicator */}
                      <div className="absolute bottom-0 right-0">
                        <OnlineStatusIndicator 
                          userId={conversation.userId} 
                          size="lg" 
                          className="border-2 border-gray-900"
                        />
                      </div>
                    </div>

                    {/* Conversation Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-theme-primary font-semibold text-lg group-hover:text-purple-400 transition-colors truncate">
                          {conversation.fullname}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="text-theme-secondary text-sm">
                            {formatTime(conversation.lastMessageTime)}
                          </span>
                          {conversation.unreadCount > 0 && (
                            <div className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[20px] text-center">
                              {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-theme-secondary text-sm truncate flex-1">
                          {conversation.lastMessage || '📷 Image'}
                        </p>
                        {/* Show read receipt for last message if it was sent by current user */}
                        {conversation.lastMessageSenderId === currentUserId && (
                          <div className="flex-shrink-0 ml-2">
                            {conversation.lastMessageIsRead ? (
                              // Blue double checkmark - message read
                              <div className="flex items-center text-blue-400" title="Read">
                                <svg className="w-3 h-3 transition-colors duration-300" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/>
                                </svg>
                                <svg className="w-3 h-3 -ml-1 transition-colors duration-300" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/>
                                </svg>
                              </div>
                            ) : (
                              // Gray double checkmark - message delivered but not read
                              <div className="flex items-center text-gray-500" title="Delivered">
                                <svg className="w-3 h-3 transition-colors duration-300" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/>
                                </svg>
                                <svg className="w-3 h-3 -ml-1 transition-colors duration-300" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/>
                                </svg>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Message Icon */}
                    <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-cyan-600 rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
                💬
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">No Conversations Yet</h3>
              <p className="text-gray-400 mb-6 max-w-md mx-auto">
                {searchTerm ? 
                  `No conversations or followed users found for "${searchTerm}"` : 
                  "Start chatting with fellow students by visiting their profiles and clicking the message button, or search for people you follow above."
                }
              </p>
              {!searchTerm && (
                <button
                  onClick={() => fetchConversations()}
                  className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors"
                >
                  Refresh Conversations
                </button>
              )}
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors"
                >
                  Clear Search
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;