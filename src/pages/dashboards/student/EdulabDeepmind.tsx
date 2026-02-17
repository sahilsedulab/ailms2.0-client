import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../../contexts/ThemeContext';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Card, CardContent } from '../../../components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../components/ui/alert-dialog';
import { 
  Send, 
  Sparkles, 
  Trash2, 
  Plus, 
  MessageSquare,
  Loader2,
  Bot,
  User,
  History,
  X,
  RefreshCw,
  Cloud,
  CloudOff,
  AlertCircle,
  ArrowLeft
} from 'lucide-react';
import { streamChatCommand } from '../../../api/topicPlanApi';
import { useChatHistory } from '../../../hooks/useChatHistory';
import type { ChatMessage } from '../../../api/chatHistoryApi';

const EdulabDeepmind: React.FC = () => {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; message: string }>({
    open: false,
    message: ''
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Use the chat history hook
  const {
    chatHistories,
    isSyncing,
    error: historyError,
    createChat,
    updateChat,
    deleteChat: deleteChatFromHistory,
    loadChat,
    syncWithServer
  } = useChatHistory();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const startNewChat = async () => {
    // Save current chat if exists
    if (messages.length > 0 && currentChatId) {
      await updateChat(currentChatId, undefined, messages);
    }

    // Create new chat
    const newChat = await createChat('New Conversation', []);
    if (newChat) {
      setCurrentChatId(newChat.id);
      setMessages([]);
      setShowHistory(false);
    }
  };

  const loadChatById = (chatId: string) => {
    const chat = loadChat(chatId);
    if (chat) {
      setCurrentChatId(chatId);
      setMessages(Array.isArray(chat.messages) ? chat.messages : []);
      setShowHistory(false);
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    await deleteChatFromHistory(chatId);
    
    if (currentChatId === chatId) {
      setCurrentChatId(null);
      setMessages([]);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    };

    let chatId = currentChatId;

    if (!chatId) {
      const title = userMessage.content.slice(0, 50) + (userMessage.content.length > 50 ? '...' : '');
      const newChat = await createChat(title, [userMessage]);
      if (newChat) {
        chatId = newChat.id;
        setCurrentChatId(chatId);
        setMessages([userMessage]);
      } else {
        setMessages([userMessage]);
      }
    } else {
      setMessages(prev => [...(Array.isArray(prev) ? prev : []), userMessage]);
    }

    setInputValue('');
    setIsLoading(true);

    const assistantMessageId = `msg_${Date.now()}_assistant`;
    const currentMessages = Array.isArray(messages) ? messages : [];

    try {
      await streamChatCommand(
        userMessage.content,
        currentMessages,
        (chunk: string) => {
          setMessages(prev => {
            let newMessages = [...prev];
            let messageIndex = newMessages.findIndex(m => m.id === assistantMessageId);
            
            // Create message on first chunk
            if (messageIndex === -1) {
              const assistantMessage: ChatMessage = {
                id: assistantMessageId,
                role: 'assistant',
                content: chunk,
                timestamp: new Date()
              };
              newMessages.push(assistantMessage);
            } else {
              // Append to existing message
              newMessages[messageIndex] = {
                ...newMessages[messageIndex],
                content: newMessages[messageIndex].content + chunk
              };
            }
            return newMessages;
          });
        },
        (error: string) => {
          setErrorDialog({ open: true, message: error });
        }
      );

      setMessages(prev => {
        const finalMessages = [...prev];
        if (chatId) {
          updateChat(chatId, undefined, finalMessages);
        }
        return finalMessages;
      });
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: `msg_${Date.now()}_error`,
        role: 'assistant',
        content: `Error: ${error.message || 'Failed to process your request'}`,
        timestamp: new Date()
      };
      setMessages(prev => {
        const newMessages = [...prev];
        const messageIndex = newMessages.findIndex(m => m.id === assistantMessageId);
        if (messageIndex !== -1) {
          newMessages[messageIndex] = errorMessage;
        }
        return newMessages;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className={`h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-200 overflow-hidden relative`}>
      {/* Error Dialog */}
      <AlertDialog open={errorDialog.open} onOpenChange={(open) => setErrorDialog({ ...errorDialog, open })}>
        <AlertDialogContent className={isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <AlertDialogTitle className={isDarkMode ? 'text-white' : 'text-gray-900'}>
                Generation Failed
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>
              {errorDialog.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => setErrorDialog({ open: false, message: '' })}
              className="bg-purple-600 hover:bg-purple-700"
            >
              Got it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="h-full flex flex-col p-4 gap-3">
        {/* Compact Header */}
        <Card className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} shadow-xl`}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-4">
                {/* Back Button */}
                <button
                  onClick={() => navigate('/dashboard/ai-learning')}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-all duration-300 ${
                    isDarkMode
                      ? 'bg-gray-700 hover:bg-gray-600 border-gray-600 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-700'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="font-medium text-sm">Back</span>
                </button>

                {/* Compact AI Avatar */}
                <div className="relative">
                  <div className={`absolute inset-0 rounded-full ${isDarkMode ? 'bg-purple-600' : 'bg-purple-500'} opacity-20 animate-ping`}></div>
                  <div className={`absolute inset-0 rounded-full ${isDarkMode ? 'bg-blue-600' : 'bg-blue-500'} opacity-20 animate-pulse`} style={{ animationDelay: '0.5s' }}></div>
                  
                  <div className={`relative w-12 h-12 rounded-full ${isDarkMode ? 'bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600' : 'bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500'} flex items-center justify-center shadow-xl transform hover:scale-110 transition-transform duration-300`}>
                    <Bot className="w-6 h-6 text-white" />
                  </div>
                  
                  <div className="absolute -bottom-0.5 -right-0.5">
                    <div className="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h1 className={`text-2xl font-bold bg-gradient-to-r ${isDarkMode ? 'from-purple-400 via-blue-400 to-cyan-400' : 'from-purple-600 via-blue-600 to-cyan-600'} bg-clip-text text-transparent`}>
                    Deepmind
                  </h1>
                  <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'} flex items-center gap-1.5`}>
                    <Sparkles className="w-3 h-3" />
                    Your AI companion for learning anything
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content - Flex container that fills remaining space */}
        <div className="flex-1 flex gap-3 overflow-hidden min-h-0">
          {/* Chat Area */}
          <Card className={`flex-1 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} shadow-xl flex flex-col min-h-0`}>
            {/* Messages - Scrollable area */}
            <div 
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-4 space-y-3"
            >
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <div className={`w-16 h-16 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'} flex items-center justify-center mb-3`}>
                    <Bot className={`w-8 h-8 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                  </div>
                  <h3 className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Start a conversation
                  </h3>
                  <p className={`text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-500'} max-w-md mb-4`}>
                    Ask me anything! I'm here to help you learn and explore any topic.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-w-xl w-full">
                    {[
                      'Explain quantum computing',
                      'How can I improve my focus?',
                      'What is biodiversity?',
                      'Tips for learning programming'
                    ].map((suggestion, idx) => (
                      <button
                        key={idx}
                        onClick={() => setInputValue(suggestion)}
                        className={`p-2 rounded-lg text-xs text-left ${
                          isDarkMode 
                            ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' 
                            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        } transition-colors`}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
                    >
                      {message.role === 'assistant' && (
                        <div className={`w-7 h-7 rounded-full ${isDarkMode ? 'bg-purple-600' : 'bg-purple-500'} flex items-center justify-center flex-shrink-0`}>
                          <Bot className="w-4 h-4 text-white" />
                        </div>
                      )}
                      
                      <div
                        className={`max-w-[70%] rounded-xl px-3 py-2 ${
                          message.role === 'user'
                            ? 'bg-purple-600' // Keep only the background here
                            : isDarkMode
                              ? 'bg-gray-700'
                              : 'bg-gray-200'
                        }`}
                      >
                        <p className={`text-xs whitespace-pre-wrap ${
                          message.role === 'user' 
                            ? '!text-white'  // The '!' makes it !important
                            : isDarkMode 
                              ? 'text-gray-100' 
                              : 'text-gray-800'
                        }`}
                      >
                          {message.content.split(/(\*\*.*?\*\*)/g).map((part, idx) => 
                            part.startsWith('**') && part.endsWith('**') 
                              ? <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>
                              : part
                          )}
                        </p>
                        
                        <p className={`text-[10px] mt-1 ${
                          message.role === 'user' 
                            ? 'text-purple-200' 
                            : 'text-gray-500'
                        }`}>
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>

                      {message.role === 'user' && (
                        <div className={`w-7 h-7 rounded-full ${isDarkMode ? 'bg-blue-600' : 'bg-blue-500'} flex items-center justify-center flex-shrink-0`}>
                          <User className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </div>
                  ))}
                  {isLoading && messages.every(m => m.role === 'user' || m.content.length === 0) && (
                    <div className="flex gap-2 justify-start animate-fadeIn">
                      <div className={`w-7 h-7 rounded-full ${isDarkMode ? 'bg-purple-600' : 'bg-purple-500'} flex items-center justify-center flex-shrink-0`}>
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className={`rounded-xl px-3 py-2 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                        <div className="flex gap-1">
                          <div className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-gray-400' : 'bg-gray-600'} animate-bounce`} style={{ animationDelay: '0s' }}></div>
                          <div className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-gray-400' : 'bg-gray-600'} animate-bounce`} style={{ animationDelay: '0.2s' }}></div>
                          <div className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-gray-400' : 'bg-gray-600'} animate-bounce`} style={{ animationDelay: '0.4s' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Input Area - Fixed at bottom */}
            <div className={`border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} p-3`}>
              <div className="flex gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message..."
                  disabled={isLoading}
                  className={`flex-1 h-9 text-sm ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white'}`}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isLoading}
                  size="sm"
                  className="px-4"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </Card>

          {/* History Sidebar - Compact */}
          <Card className={`w-64 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} shadow-xl flex-col min-h-0 ${showHistory ? 'flex' : 'hidden lg:flex'}`}>
            <div className={`p-3 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} flex items-center justify-between flex-shrink-0`}>
              <div className="flex items-center gap-1.5">
                <History className={`w-4 h-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                <h2 className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  History
                </h2>
                {isSyncing && (
                  <RefreshCw className={`w-3 h-3 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'} animate-spin`} />
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={syncWithServer}
                  disabled={isSyncing}
                  className={`p-1 rounded ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} transition-colors`}
                  title="Sync with server"
                >
                  {isSyncing ? (
                    <Cloud className={`w-3.5 h-3.5 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`} />
                  ) : historyError ? (
                    <CloudOff className="w-3.5 h-3.5 text-red-500" />
                  ) : (
                    <Cloud className={`w-3.5 h-3.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                  )}
                </button>
                <Button
                  onClick={startNewChat}
                  size="sm"
                  variant="ghost"
                  className="gap-1 h-7 px-2 text-xs"
                >
                  <Plus className="w-3 h-3" />
                  New
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 min-h-0">
              {chatHistories.length === 0 ? (
                <div className="text-center py-6">
                  <MessageSquare className={`w-10 h-10 mx-auto mb-2 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`} />
                  <p className={`text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                    No history yet
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {chatHistories.map((chat) => (
                    <div
                      key={chat.id}
                      className={`group p-2 rounded-lg cursor-pointer transition-colors ${
                        currentChatId === chat.id
                          ? isDarkMode
                            ? 'bg-purple-900/30 border border-purple-700'
                            : 'bg-purple-50 border border-purple-200'
                          : isDarkMode
                          ? 'hover:bg-gray-700'
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => loadChatById(chat.id)}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-medium truncate ${
                            isDarkMode ? 'text-gray-200' : 'text-gray-900'
                          }`}>
                            {chat.title}
                          </p>
                          <p className={`text-[10px] mt-0.5 ${
                            isDarkMode ? 'text-gray-500' : 'text-gray-500'
                          }`}>
                            {chat.messages.length} msgs • {new Date(chat.lastUpdated).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteChat(chat.id);
                          }}
                          className={`opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded ${
                            isDarkMode
                              ? 'hover:bg-red-900/30 text-red-400'
                              : 'hover:bg-red-50 text-red-600'
                          }`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Mobile History Toggle */}
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`lg:hidden fixed bottom-20 right-4 w-11 h-11 rounded-full ${
              isDarkMode ? 'bg-purple-600' : 'bg-purple-500'
            } text-white shadow-lg flex items-center justify-center z-50`}
          >
            {showHistory ? <X className="w-5 h-5" /> : <History className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EdulabDeepmind;
