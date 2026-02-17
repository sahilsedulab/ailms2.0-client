import { useState, useEffect, useRef } from 'react';
import { sendMessage, sendMessageWithImage, getChatHistory, markAsRead, type ChatMessage } from '../api/chatApi';
import { getMyProfile } from '../api/userApi';
import socketService from '../services/socketService';
import OnlineStatusIndicator from './OnlineStatusIndicator';
import { useTheme } from '../contexts/ThemeContext';
import AlertModal from './AlertModal';

interface MessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiverId: string;
  receiverName: string;
  receiverProfilePicture?: string;
  onMessageRead?: () => void; // Callback to refresh unread count
}

const MessageModal = ({ isOpen, onClose, receiverId, receiverName, receiverProfilePicture, onMessageRead }: MessageModalProps) => {
  const { isDarkMode } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' | 'warning' | 'info' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchCurrentUser();
      // Focus input when modal opens
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, receiverId]);

  // Fetch messages when currentUserId is available
  useEffect(() => {
    if (isOpen && currentUserId) {
      fetchMessages();
    }
  }, [isOpen, currentUserId, receiverId]);

  // Socket connection and real-time message handling
  useEffect(() => {
    if (isOpen && currentUserId) {
      // Connect to socket
      socketService.connect(currentUserId);
      
      // Listen for incoming messages
      socketService.onReceiveMessage((message: ChatMessage) => {
        // Only add message if it's from the current conversation
        if (message.senderId === receiverId || message.receiverId === receiverId) {
          setMessages(prev => [...prev, message]);
          scrollToBottom();
          
          // Mark as read if the message is from the receiver
          if (message.senderId === receiverId) {
            markAsRead(receiverId, currentUserId);
          }
        }
      });
    }

    return () => {
      if (isOpen) {
        socketService.offReceiveMessage();
      }
    };
  }, [isOpen, currentUserId, receiverId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchCurrentUser = async () => {
    try {
      const result = await getMyProfile();
      if (result.success && result.data) {
        setCurrentUserId(result.data.id);
      }
    } catch (error) {
      console.error('MessageModal: Error fetching current user:', error);
    }
  };

  const fetchMessages = async () => {
    if (!currentUserId) {
      return;
    }
    
    setLoading(true);
    try {
      const result = await getChatHistory(currentUserId, receiverId);
      if (result.success && result.data) {
        setMessages(result.data || []);
        // Mark messages as read
        const markReadResult = await markAsRead(receiverId, currentUserId);
        if (markReadResult.success) {
          // Refresh messages to show updated read status
          const updatedResult = await getChatHistory(currentUserId, receiverId);
          if (updatedResult.success && updatedResult.data) {
            setMessages(updatedResult.data || []);
          }
        }
        // Dispatch event to refresh unread count
        window.dispatchEvent(new CustomEvent('messageRead'));
        if (onMessageRead) {
          onMessageRead();
        }
      }
    } catch (error) {
      console.error('MessageModal: Error fetching messages:', error);
    }
    setLoading(false);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        setAlertModal({
          isOpen: true,
          message: 'Please select an image file',
          type: 'error'
        });
        return;
      }
      
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setAlertModal({
          isOpen: true,
          message: 'Image size should be less than 5MB',
          type: 'error'
        });
        return;
      }
      
      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedImage) || sending || !currentUserId) return;

    setSending(true);
    try {
      let result;
      
      if (selectedImage) {
        // Send message with image
        result = await sendMessageWithImage({
          senderId: currentUserId,
          receiverId,
          message: newMessage.trim() || undefined,
          image: selectedImage,
        });
      } else {
        // Send text-only message
        result = await sendMessage({
          senderId: currentUserId,
          receiverId,
          message: newMessage.trim(),
        });
      }

      if (result.success && result.data) {
        // Add the new message to the list
        setMessages(prev => [...prev, result.data!]);
        setNewMessage('');
        clearImage();
        scrollToBottom();
        // Dispatch event to refresh unread count
        window.dispatchEvent(new CustomEvent('messageSent'));
        if (onMessageRead) {
          onMessageRead();
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
    setSending(false);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 ${isDarkMode ? 'bg-black/50' : 'bg-white/50'} backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in`}>
      <div className="bg-theme-secondary border border-theme-primary rounded-2xl w-full max-w-2xl h-[600px] flex flex-col animate-bounce-in shadow-2xl transform transition-all duration-300">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-theme-primary">
          <div className="flex items-center gap-3">
            {receiverProfilePicture ? (
              <img
                src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${receiverProfilePicture}`}
                alt={receiverName}
                className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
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
              className={`w-10 h-10 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold border-2 border-white/20 ${receiverProfilePicture ? 'hidden' : 'flex'}`}
            >
              {receiverName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-theme-primary font-semibold">{receiverName}</h3>
              <OnlineStatusIndicator 
                userId={receiverId} 
                showText={true} 
                size="sm" 
              />
            </div>
          </div>
          <button
            onClick={onClose}
            className={`text-theme-secondary hover:text-theme-primary transition-colors p-2 ${isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/10'} rounded-lg`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
            </div>
          ) : messages.length > 0 ? (
            <>
              {messages.map((message, index) => {
                // Handle both direct ID fields and nested objects
                const messageSenderId = message.senderId || message.sender?.id;
                const isOwnMessage = messageSenderId === currentUserId;
                // Debug: console.log('Message:', message.message, 'senderId:', messageSenderId, 'currentUserId:', currentUserId, 'isOwnMessage:', isOwnMessage);
                
                const prevMessageSenderId = index > 0 ? (messages[index - 1].senderId || messages[index - 1].sender?.id) : null;
                const showAvatar = index === 0 || prevMessageSenderId !== messageSenderId;
                
                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isOwnMessage && showAvatar && (
                      <div className="flex-shrink-0">
                        {receiverProfilePicture ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${receiverProfilePicture}`}
                            alt={receiverName}
                            className="w-8 h-8 rounded-full object-cover"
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
                          className={`w-8 h-8 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-sm font-bold ${receiverProfilePicture ? 'hidden' : 'flex'}`}
                        >
                          {receiverName.charAt(0).toUpperCase()}
                        </div>
                      </div>
                    )}
                    {!isOwnMessage && !showAvatar && <div className="w-8"></div>}
                    
                    <div className={`max-w-xs lg:max-w-md ${isOwnMessage ? 'order-1' : ''}`}>
                      <div
                        className={`rounded-2xl ${
                          isOwnMessage
                            ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white ml-auto'
                            : isDarkMode ? 'bg-white/10 text-white' : 'bg-black/10 text-black'
                        } ${message.mediaUrl ? 'p-2' : 'px-4 py-2'}`}
                      >
                        {/* Image display */}
                        {message.mediaUrl && message.mediaType === 'image' && (
                          <div className="mb-2">
                            <img
                              src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${message.mediaUrl?.replace('uploads/chat-media/', 'uploads/chats-images/')}`}
                              alt="Shared image"
                              className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                              style={{ maxHeight: '300px' }}
                              onClick={() => {
                                // Open image in new tab for full view
                                if (message.mediaUrl) {
                                  window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/${message.mediaUrl.replace('uploads/chat-media/', 'uploads/chats-images/')}`, '_blank');
                                }
                              }}
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                // Show error message
                                const errorDiv = document.createElement('div');
                                errorDiv.className = 'text-red-400 text-sm p-2';
                                errorDiv.textContent = 'Failed to load image';
                                target.parentNode?.appendChild(errorDiv);
                              }}
                            />
                          </div>
                        )}
                        
                        {/* Text message */}
                        {message.message && (
                          <p className={`text-sm leading-relaxed break-words ${message.mediaUrl ? 'mt-2' : ''}`}>
                            {message.message}
                          </p>
                        )}
                      </div>
                      <div className={`flex items-center gap-1 mt-1 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                        <p className="text-xs text-theme-secondary">
                          {formatTime(message.createdAt)}
                        </p>
                        {/* Read receipt indicators - only show for own messages */}
                        {isOwnMessage && (
                          <div className="flex items-center ml-1">
                            {message.isRead ? (
                              // Blue double checkmark - message read
                              <div className="flex items-center text-blue-400 animate-pulse" title="Read">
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
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-center">
              <div>
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                  💬
                </div>
                <h3 className="text-theme-primary font-semibold mb-2">Start a conversation</h3>
                <p className="text-theme-secondary text-sm mb-4">Send a message to {receiverName}</p>
                {currentUserId && (
                  <button
                    onClick={() => fetchMessages()}
                    className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors text-sm"
                  >
                    Load Messages
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Message Input */}
        <div className="p-4 border-t border-theme-primary">
          {/* Image Preview */}
          {imagePreview && (
            <div className="mb-4 relative inline-block">
              <img
                src={imagePreview}
                alt="Preview"
                className="max-w-32 h-auto rounded-lg border-2 border-purple-500"
              />
              <button
                type="button"
                onClick={clearImage}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
              >
                ×
              </button>
            </div>
          )}
          
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <div className="flex-1 flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={selectedImage ? "Add a caption..." : `Message ${receiverName}...`}
                className={`flex-1 px-4 py-3 ${isDarkMode ? 'bg-white/10 border-white/20 text-white placeholder-gray-400' : 'bg-black/10 border-black/20 text-black placeholder-gray-600'} border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                disabled={sending}
              />
              
              {/* Image Upload Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`px-3 py-3 ${isDarkMode ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-black/10 hover:bg-black/20 text-black'} border border-theme-primary rounded-xl transition-all duration-300 flex items-center justify-center`}
                disabled={sending}
                title="Attach image"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
              
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
            </div>
            
            <button
              type="submit"
              disabled={(!newMessage.trim() && !selectedImage) || sending}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {sending ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </form>
        </div>
      </div>

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
};

export default MessageModal;