import { useState, useEffect, useRef } from 'react';
import { Brain, FileText, MessageSquare, Lightbulb, Volume2, Video, Map, BookOpen, Sparkles, Mic, HelpCircle, ArrowLeft, /*Upload,*/ Calendar, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
//import DocumentUpload from './DocumentUpload';
import MindMap from './MindMap';
import Quiz from './Quiz';
import Flashcards from './Flashcards';
import VideoOverview from './VideoOverview';
import AudioOverview from './AudioOverview';
import VoiceQuiz from './VoiceQuiz';
import AILoader from '../AILoader';
import { useTheme } from '../../contexts/ThemeContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import {
  /*processDocument,*/
  getContent,
  getMyDocuments,
  generateFromTopic,
  chatWithDocument,
  type Document,
  type AiContent,
  type ChatMessage
} from '../../api/aiDoubt';

type ViewType = 'home' | 'doubt-solver' | 'voice-quiz' | 'documents' | 'mindmap' | 'quiz' | 'flashcards' | 'video' | 'audio' | 'chat' | 'select';
//type DoubtSolverTab = 'topic' | 'upload';

export default function AILearningHub() {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [currentView, setCurrentView] = useState<ViewType>('home');
  //const [doubtSolverTab, setDoubtSolverTab] = useState<DoubtSolverTab>('topic');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [currentDocument, setCurrentDocument] = useState<string | null>(null);
  const [content, setContent] = useState<AiContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [topicInput, setTopicInput] = useState('');
  const [selectedContent, setSelectedContent] = useState<Set<string>>(new Set());
  const [pendingTopic, setPendingTopic] = useState('');
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (chatMessagesEndRef.current) {
      chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    const result = await getMyDocuments();
    if (result.success && result.data) {
      setDocuments(result.data);
    }
  };

  // const handleUploadSuccess = async (uploadResult: { documentId: string; filename: string }) => {
  //   setLoading(true);
  //   setError(null);

  //   try {
  //     // Process the document
  //     const processResult = await processDocument(uploadResult.documentId);

  //     if (processResult.success && processResult.data) {
  //       setContent(processResult.data);
  //       setCurrentDocument(uploadResult.documentId);
  //       setCurrentView('mindmap');
  //       await loadDocuments();
  //     } else {
  //       setError(processResult.error || 'Failed to process document');
  //     }
  //   } catch (err) {
  //     setError('Failed to process document');
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const handleDocumentSelect = async (documentId: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await getContent(documentId);

      if (result.success && result.data) {
        setContent(result.data);
        setCurrentDocument(documentId);
        setCurrentView('mindmap');
      } else {
        setError(result.error || 'Failed to load document content');
      }
    } catch (err) {
      setError('Failed to load document content');
    } finally {
      setLoading(false);
    }
  };

  const handleTopicSubmit = () => {
    if (!topicInput.trim()) return;
    setPendingTopic(topicInput);
    setCurrentView('select');
  };

  const toggleContentType = (type: string) => {
    const newSelected = new Set(selectedContent);
    if (newSelected.has(type)) {
      newSelected.delete(type);
    } else {
      newSelected.add(type);
    }
    setSelectedContent(newSelected);
  };

  const handleDirectGenerate = async () => {
    if (!topicInput.trim()) return;

    setLoading(true);
    setError(null);

    try {
      // Generate all content types
      const allContentTypes = ['mindmap', 'flashcards', 'quiz', 'video', 'audio', 'chat'];
      const result = await generateFromTopic(topicInput, allContentTypes);

      if (result.success && result.data) {
        setContent(result.data);
        setCurrentDocument(result.data.documentId);
        setCurrentView('mindmap');
        setTopicInput('');
        await loadDocuments();
      } else {
        setError(result.error || 'Failed to generate content from topic');
      }
    } catch (err) {
      setError('Failed to generate content from topic');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSelected = async () => {
    if (selectedContent.size === 0) {
      setError('Please select at least one content type');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const contentTypesArray = Array.from(selectedContent);
      const result = await generateFromTopic(pendingTopic, contentTypesArray);

      if (result.success && result.data) {
        setContent(result.data);
        setCurrentDocument(result.data.documentId);
        // Navigate to first selected content type
        const firstSelected = contentTypesArray[0] as ViewType;
        setCurrentView(firstSelected);
        setTopicInput('');
        setPendingTopic('');
        setSelectedContent(new Set());
        await loadDocuments();
      } else {
        setError(result.error || 'Failed to generate content from topic');
      }
    } catch (err) {
      setError('Failed to generate content from topic');
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async () => {
    if (!chatInput.trim() || !currentDocument) return;

    const userMessage: ChatMessage = { role: 'user', content: chatInput };
    const newMessages = [...chatMessages, userMessage];
    setChatMessages(newMessages);
    setChatInput('');

    // Add a loading message
    const loadingMessage: ChatMessage = { role: 'assistant', content: '...' };
    setChatMessages([...newMessages, loadingMessage]);

    try {
      const result = await chatWithDocument(currentDocument, chatInput, chatMessages);

      if (result.success && result.data) {
        const assistantMessage: ChatMessage = { role: 'assistant', content: result.data.answer };
        // Replace loading message with actual response
        setChatMessages([...newMessages, assistantMessage]);
      } else {
        // Remove loading message on error
        setChatMessages(newMessages);
        setError(result.error || 'Failed to get chat response');
      }
    } catch (err) {
      // Remove loading message on error
      setChatMessages(newMessages);
      setError('Failed to get chat response');
    }
  };

  // Render content selection screen
  const renderContentSelection = () => {
    const contentOptions: { id: string; label: string; icon: any; color: string; description: string }[] = [
      {
        id: 'mindmap',
        label: 'Mind Map',
        icon: Map,
        color: 'from-blue-500 to-purple-600',
        description: 'Visual hierarchical representation of concepts'
      },
      {
        id: 'flashcards',
        label: 'Flashcards',
        icon: BookOpen,
        color: 'from-green-500 to-emerald-600',
        description: 'Quick revision cards for memorization'
      },
      {
        id: 'quiz',
        label: 'Quiz',
        icon: Brain,
        color: 'from-yellow-500 to-orange-600',
        description: 'Test your knowledge with questions'
      },
      {
        id: 'video',
        label: 'Video Overview',
        icon: Video,
        color: 'from-red-500 to-pink-600',
        description: 'Video script and overview'
      },
      {
        id: 'audio',
        label: 'Audio Overview',
        icon: Volume2,
        color: 'from-purple-500 to-indigo-600',
        description: 'Audio script for listening'
      },
      {
        id: 'chat',
        label: 'AI Chat',
        icon: MessageSquare,
        color: 'from-pink-500 to-red-600',
        description: 'Interactive AI conversation'
      },
    ];

    return (
      <div className={`min-h-screen p-6 ${isDarkMode
        ? 'bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900'
        : 'bg-gradient-to-br from-blue-50 via-purple-50 to-indigo-50'
        }`}>
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className={`text-4xl md:text-5xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>
              What would you like to generate?
            </h1>
            <p className={`text-xl max-w-3xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
              Select one or more content types for <span className="font-semibold text-green-300">"{pendingTopic}"</span>
            </p>
          </div>

          {/* Content Selection Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contentOptions.map((option) => {
              const isSelected = selectedContent.has(option.id);
              const Icon = option.icon;

              return (
                <button
                  key={option.id}
                  onClick={() => toggleContentType(option.id)}
                  className={`relative group rounded-2xl p-6 border-2 transition-all duration-300 text-left ${isSelected
                    ? `bg-gradient-to-br ${option.color} border-white/50 shadow-xl`
                    : isDarkMode
                      ? 'bg-gray-800/50 backdrop-blur-xl border-gray-600 hover:bg-gray-700/50 hover:border-gray-500'
                      : 'bg-white/70 backdrop-blur-xl border-gray-200 hover:bg-white/90 hover:border-gray-300'
                    }`}
                >
                  {/* Checkmark */}
                  {isSelected && (
                    <div className="absolute top-4 right-4 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                      <span className="text-green-600 font-bold">✓</span>
                    </div>
                  )}

                  {/* Icon */}
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 ${isSelected
                    ? 'bg-white/20'
                    : 'bg-gradient-to-br ' + option.color
                    }`}>
                    <Icon className={`w-7 h-7 ${isSelected ? 'text-white' : 'text-white'}`} />
                  </div>

                  {/* Content */}
                  <h3 className={`font-bold text-lg mb-2 ${isSelected ? 'text-white' : isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {option.label}
                  </h3>
                  <p className={`text-sm ${isSelected ? 'text-white/90' : isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
            <button
              onClick={() => {
                setCurrentView('doubt-solver');
                setPendingTopic('');
                setSelectedContent(new Set());
              }}
              className={`px-8 py-4 font-bold rounded-2xl transition-all duration-300 ${isDarkMode
                ? 'bg-gray-800/50 hover:bg-gray-700/50 border border-gray-600 text-white'
                : 'bg-white/70 hover:bg-white/90 border border-gray-200 text-gray-700'
                }`}
            >
              Back
            </button>

            <button
              onClick={handleGenerateSelected}
              disabled={selectedContent.size === 0 || loading}
              className="px-12 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <div className="flex items-center space-x-3 justify-center">
                <Sparkles className="w-6 h-6" />
                <span>Generate ({selectedContent.size})</span>
              </div>
            </button>
          </div>

          {/* Info Box */}
          <div className={`rounded-2xl p-6 border ${isDarkMode
            ? 'bg-blue-500/20 border-blue-500/30'
            : 'bg-blue-50 border-blue-200'
            }`}>
            <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}>
              💡 Tip: Select multiple content types to get a comprehensive learning experience. You can switch between them after generation.
            </p>
          </div>
        </div>
      </div>
    );
  };

  // Render home page with game cards
  const renderHomePage = () => {
    const learningCards = [
      {
        id: 'doubt-solver',
        title: 'AI Doubt Solver',
        description: 'Generate mind maps, quizzes, flashcards, and more from your documents',
        icon: HelpCircle,
        gradient: 'from-blue-500 via-cyan-500 to-teal-500',
        bgGradient: 'from-blue-500/10 via-cyan-500/10 to-teal-500/10',
        features: ['Upload PDFs', 'Mind Maps', 'AI Chat', 'Flashcards', 'Video Overview', 'Audio Summary'],
        badge: 'Prompt Based',
        badgeColor: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
        onClick: () => setCurrentView('doubt-solver')
      },
      {
        id: 'voice-quiz',
        title: 'AI Voice Quiz',
        description: 'Voice-based interactive quiz with instant AI feedback',
        icon: Mic,
        gradient: 'from-purple-500 via-pink-500 to-rose-500',
        bgGradient: 'from-purple-500/10 via-pink-500/10 to-rose-500/10',
        features: ['Voice Based', 'MCQ Format', 'Difficulty Levels', 'Real-time Score', 'Audio Feedback', 'Progress Tracking'],
        badge: 'Voice Interactive',
        badgeColor: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
        onClick: () => setCurrentView('voice-quiz')
      },
      {
        id: 'deepmind',
        title: 'Deepmind',
        description: 'AI-powered learning assistant with personalized study plans',
        icon: Brain,
        gradient: 'from-indigo-500 via-violet-500 to-purple-500',
        bgGradient: 'from-indigo-500/10 via-violet-500/10 to-purple-500/10',
        features: ['Topic Plans', 'Smart Learning', 'AI Guidance', 'Progress Track', 'Adaptive Content', 'Deep Analysis'],
        badge: 'AI Assistant',
        badgeColor: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
        onClick: () => navigate('/dashboard/edulab-deepmind')
      },
      {
        id: 'study-plan',
        title: 'Study Plan',
        description: 'Create personalized study schedules with AI assistance',
        icon: Calendar,
        gradient: 'from-emerald-500 via-green-500 to-teal-500',
        bgGradient: 'from-emerald-500/10 via-green-500/10 to-teal-500/10',
        features: ['Custom Plans', 'Task Management', 'Goal Setting', 'Time Tracking', 'Reminders', 'Analytics'],
        badge: 'Planning Tool',
        badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        onClick: () => navigate('/dashboard/study-plan')
      }
    ];

    return (
      <div className="min-h-screen">
        {/* Compact Hero Section */}
        <div className="relative overflow-hidden">
          {/* Animated Background Blobs */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className={`absolute top-10 left-10 w-64 h-64 rounded-full blur-3xl animate-pulse ${isDarkMode ? 'bg-blue-600/10' : 'bg-blue-400/10'
              }`}></div>
            <div className={`absolute top-20 right-10 w-64 h-64 rounded-full blur-3xl animate-pulse ${isDarkMode ? 'bg-purple-600/10' : 'bg-purple-400/10'
              }`} style={{ animationDelay: '1s' }}></div>
          </div>

          {/* Compact Header */}
          <div className="relative max-w-6xl mx-auto px-6 pt-8 pb-6 text-center space-y-3">
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-md rounded-full px-4 py-1.5 border border-blue-500/20">
              <Sparkles className={`w-3.5 h-3.5 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'
                }`} />
              <span className={`font-medium text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>AI-Powered Learning</span>
            </div>

            <h1 className={`text-3xl md:text-4xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>
              Choose Your Learning Tool
            </h1>

            <p className={`text-sm max-w-2xl mx-auto ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
              }`}>
              Explore AI-powered tools to enhance your learning experience
            </p>
          </div>
        </div>

        {/* Compact Learning Cards Grid */}
        <div className="relative max-w-6xl mx-auto px-6 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {learningCards.map((card, index) => (
              <Card
                key={card.id}
                onClick={card.onClick}
                className={`group relative cursor-pointer border transition-all duration-300 hover:scale-105 hover:shadow-xl overflow-hidden ${isDarkMode
                  ? 'bg-gray-900/50 border-gray-700 hover:border-gray-600 backdrop-blur-xl'
                  : 'bg-white/80 border-gray-200 hover:border-gray-300 backdrop-blur-xl'
                  }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Gradient Background on Hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${card.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>

                {/* Animated Glow */}
                <div className={`absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br ${card.gradient} rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-300`}></div>

                <CardHeader className="relative space-y-3 pb-3 pt-4 px-4">
                  <div className="flex items-start justify-between">
                    <div className={`w-10 h-10 bg-gradient-to-br ${card.gradient} rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                      <card.icon className="w-5 h-5 text-white" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <CardTitle className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                      }`}>
                      {card.title}
                    </CardTitle>
                    <CardDescription className={`text-xs leading-relaxed line-clamp-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                      {card.description}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="relative px-4 pb-4 space-y-3">
                  {/* Compact Badge */}
                  <div className={`inline-flex items-center px-2 py-1 rounded-md border text-xs font-medium ${card.badgeColor}`}>
                    {card.badge}
                  </div>

                  {/* Action Button */}
                  <Button
                    className={`w-full bg-gradient-to-r ${card.gradient} hover:opacity-90 text-white text-xs font-semibold shadow-md group-hover:shadow-lg transition-all duration-300 h-8`}
                  >
                    <span>Start</span>
                    <ArrowLeft className="w-3 h-3 ml-1.5 rotate-180 group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Compact Info Banner */}
          <Card className={`mt-6 border ${isDarkMode
            ? 'bg-gradient-to-r from-blue-900/20 via-purple-900/20 to-pink-900/20 border-blue-800/30 backdrop-blur-xl'
            : 'bg-gradient-to-r from-blue-50/50 via-purple-50/50 to-pink-50/50 border-blue-200/30'
            }`}>
            <CardContent className="py-3">
              <div className="flex items-center justify-center space-x-2">
                <Zap className={`w-4 h-4 ${isDarkMode ? 'text-yellow-400' : 'text-yellow-600'
                  }`} />
                <p className={`text-xs font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                  <span className="font-bold">AI-Powered:</span> Doubt Solver, Voice Quiz, Deepmind,Study Planner
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  // Render doubt solver navigation
  const renderDoubtSolverNav = () => {
    // Don't show navigation on the main doubt-solver view
    if (currentView === 'doubt-solver') return null;

    const menuItems = [
      { id: 'doubt-solver' as ViewType, icon: HelpCircle, label: 'Generate Again', color: 'from-green-500 to-emerald-600', disabled: false },
      { id: 'mindmap' as ViewType, icon: Map, label: 'Mind Map', color: 'from-blue-500 to-purple-600', disabled: !content || !content.mindMap },
      { id: 'quiz' as ViewType, icon: Brain, label: 'Quiz', color: 'from-yellow-500 to-orange-600', disabled: !content || !content.quiz || content.quiz.length === 0 },
      { id: 'flashcards' as ViewType, icon: BookOpen, label: 'Flashcards', color: 'from-emerald-500 to-teal-600', disabled: !content || !content.flashcards || content.flashcards.length === 0 },
      { id: 'video' as ViewType, icon: Video, label: 'Video', color: 'from-purple-500 to-indigo-600', disabled: !content || !content.videoOverview },
      { id: 'audio' as ViewType, icon: Volume2, label: 'Audio', color: 'from-teal-500 to-cyan-600', disabled: !content || !content.audioOverview },
      { id: 'chat' as ViewType, icon: MessageSquare, label: 'Chat', color: 'from-pink-500 to-red-600', disabled: !content },
    ];

    return (
      <div className={`border-b sticky top-0 z-10 backdrop-blur-xl ${isDarkMode
        ? 'bg-gray-900/90 border-gray-700'
        : 'bg-white/90 border-gray-200'
        }`}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setCurrentView('home')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl border transition-all duration-300 ${isDarkMode
                  ? 'bg-gray-800/50 hover:bg-gray-700/50 border-gray-600 text-white'
                  : 'bg-white/70 hover:bg-white/90 border-gray-200 text-gray-700'
                  }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="font-medium">Back</span>
              </button>
            </div>

            <div className="flex items-center space-x-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-full px-4 py-2 border border-yellow-500/30">
              <Sparkles className={`w-4 h-4 animate-pulse ${isDarkMode ? 'text-yellow-300' : 'text-yellow-600'
                }`} />
              <span className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-yellow-700'
                }`}>AI Generated</span>
            </div>
          </div>

          <div className="flex space-x-2 overflow-x-auto pb-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => !item.disabled && setCurrentView(item.id)}
                disabled={item.disabled}
                title={item.disabled && item.id !== 'doubt-solver' ? `${item.label} was not generated` : ''}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 whitespace-nowrap ${currentView === item.id
                  ? `bg-gradient-to-r ${item.color} text-white ai-doubt-white-text shadow-lg`
                  : item.disabled
                    ? isDarkMode
                      ? 'bg-gray-800/30 text-gray-500 cursor-not-allowed border border-gray-700/50'
                      : 'bg-gray-100/50 text-gray-400 cursor-not-allowed border border-gray-200/50'
                    : isDarkMode
                      ? 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50 hover:text-white border border-gray-600/50'
                      : 'bg-white/70 text-gray-700 hover:bg-white/90 hover:text-gray-900 border border-gray-200/50'
                  }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="text-sm">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Render voice quiz with back button
  const renderVoiceQuizPage = () => {
    return (
      <div className="space-y-4">
        <div className={`shadow-sm border-b rounded-xl p-3 ${isDarkMode
          ? 'bg-gray-800 border-gray-700'
          : 'bg-white border-gray-200'
          }`}>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setCurrentView('home')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-colors text-sm ${isDarkMode
                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="font-medium">Back</span>
            </button>
            <div className="flex items-center space-x-2">
              <Mic className="w-4 h-4 text-purple-500" />
              <h2 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                }`}>AI Voice Quiz</h2>
            </div>
          </div>
        </div>
        <VoiceQuiz />
      </div>
    );
  };

  const renderContent = () => {
    if (loading) {
      return <AILoader />;
    }

    // Show content selection screen
    if (currentView === 'select') {
      return renderContentSelection();
    }

    // Show home page with game cards
    if (currentView === 'home') {
      return renderHomePage();
    }

    // Show voice quiz page
    if (currentView === 'voice-quiz') {
      return renderVoiceQuizPage();
    }

    // Show doubt solver content
    switch (currentView) {

      case 'doubt-solver':
        return (
          <div className={`min-h-screen p-6 ${isDarkMode
            ? 'bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900'
            : 'bg-gradient-to-br from-blue-50 via-purple-50 to-indigo-50'
            }`}>
            <div className="max-w-7xl mx-auto space-y-8">
              {/* Back Button and Documents Button */}
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrentView('home')}
                  className={`flex items-center space-x-2 px-4 py-2 backdrop-blur-md rounded-xl border transition-all duration-300 ${isDarkMode
                    ? 'bg-gray-800/50 hover:bg-gray-700/50 border-gray-600 text-white'
                    : 'bg-white/70 hover:bg-white/90 border-gray-200 text-gray-700'
                    }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="font-medium">Back to Home</span>
                </button>

                <button
                  onClick={() => setCurrentView('documents')}
                  className={`flex items-center space-x-2 px-4 py-2 backdrop-blur-md rounded-xl border transition-all duration-300 ${isDarkMode
                    ? 'bg-gray-800/50 hover:bg-gray-700/50 border-gray-600 text-white'
                    : 'bg-white/70 hover:bg-white/90 border-gray-200 text-gray-700'
                    }`}
                >
                  <FileText className="w-4 h-4" />
                  <span className="font-medium">My Documents ({documents.length})</span>
                </button>
              </div>

              {/* Header */}
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center space-x-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-full px-6 py-3 border border-yellow-500/30 w-fit mx-auto">
                  <Sparkles className={`w-5 h-5 animate-pulse ${isDarkMode ? 'text-yellow-300' : 'text-yellow-600'
                    }`} />
                  <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-yellow-700'
                    }`}>Powered by AI</span>
                </div>
                <h1 className={`text-5xl md:text-6xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                  }`}>
                  AI Doubt Solver
                </h1>
                <p className={`text-xl max-w-3xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                  Upload documents or enter topics to generate mind maps, quizzes, flashcards, audio summaries, video overviews, and interactive AI chat
                </p>
              </div>

              <div className="space-y-8">
                {/* Feature Preview Cards */}
                {/* <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {[
                    { icon: Map, label: 'Mind Maps', gradient: 'from-blue-500 to-purple-600' },
                    { icon: BookOpen, label: 'Flashcards', gradient: 'from-green-500 to-emerald-600' },
                    { icon: Brain, label: 'Quizzes', gradient: 'from-yellow-500 to-orange-600' },
                    { icon: MessageSquare, label: 'AI Chat', gradient: 'from-pink-500 to-red-600' },
                    { icon: Video, label: 'Video Overview', gradient: 'from-purple-500 to-indigo-600' },
                    { icon: Volume2, label: 'Audio Summary', gradient: 'from-teal-500 to-cyan-600' }
                  ].map((item) => (
                    <div key={item.label} className={`backdrop-blur-xl rounded-2xl p-4 border text-center transition-all duration-300 group ${
                      isDarkMode
                        ? 'bg-gray-800/30 border-gray-700 hover:bg-gray-800/50'
                        : 'bg-white/70 border-gray-200 hover:bg-white/90'
                    }`}>
                      <div className={`w-12 h-12 bg-gradient-to-br ${item.gradient} rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform`}>
                        <item.icon className="w-6 h-6 text-white ai-doubt-white-text" />
                      </div>
                      <h3 className={`font-bold text-sm ${
                        isDarkMode ? 'text-white' : 'text-gray-900'
                      }`}>{item.label}</h3>
                    </div>
                  ))}
                </div> */}

                {/* Tab Switching Input Section - REMOVED TOGGLE, SHOW ONLY TOPIC */}
                <div className={`backdrop-blur-xl rounded-3xl border shadow-2xl overflow-hidden ${isDarkMode
                  ? 'bg-gray-800/30 border-gray-700'
                  : 'bg-white/80 border-gray-200'
                  }`}>
                  {/* Tab Switcher - COMMENTED OUT */}
                  {/* <div className={`backdrop-blur-md border-b p-6 ${
                    isDarkMode
                      ? 'bg-gray-900/20 border-gray-700'
                      : 'bg-gray-50/80 border-gray-200'
                  }`}>
                    <div className="flex justify-center">
                      <div className={`backdrop-blur-md rounded-2xl p-2 border ${
                        isDarkMode
                          ? 'bg-gray-800/50 border-gray-600'
                          : 'bg-gray-100 border-gray-200'
                      }`}>
                        <button
                          onClick={() => setDoubtSolverTab('topic')}
                          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
                            doubtSolverTab === 'topic'
                              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white ai-doubt-white-text shadow-lg'
                              : isDarkMode
                              ? 'text-gray-300 hover:text-white hover:bg-gray-700/50'
                              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <Lightbulb className="w-5 h-5" />
                            <span>Enter Topic</span>
                          </div>
                        </button>
                        <button
                          onClick={() => setDoubtSolverTab('upload')}
                          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
                            doubtSolverTab === 'upload'
                              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white ai-doubt-white-text shadow-lg'
                              : isDarkMode
                              ? 'text-gray-300 hover:text-white hover:bg-gray-700/50'
                              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <Upload className="w-5 h-5" />
                            <span>Upload PDF</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div> */}

                  {/* Tab Content - ALWAYS SHOW TOPIC INPUT */}
                  <div className="p-8 text-center space-y-6">
                    {/* {doubtSolverTab === 'topic' ? ( */}
                    <>
                      <div className="space-y-4">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${isDarkMode ? 'bg-blue-500/20' : 'bg-blue-100'
                          }`}>
                          <Lightbulb className={`w-8 h-8 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'
                            }`} />
                        </div>
                        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                          }`}>Enter Any Topic</h2>
                        <p className={`text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                          }`}>AI will create mind maps, flashcards, quizzes, and more</p>
                      </div>

                      <div className="max-w-2xl mx-auto">
                        <textarea
                          value={topicInput}
                          onChange={(e) => setTopicInput(e.target.value)}
                          placeholder="e.g., Photosynthesis, Machine Learning, World War II..."
                          className={`w-full h-32 px-6 py-4 backdrop-blur-md border rounded-2xl resize-none text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isDarkMode
                            ? 'bg-gray-800/50 border-gray-600 text-white placeholder-gray-400'
                            : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500'
                            }`}
                          maxLength={500}
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button
                          onClick={handleDirectGenerate}
                          disabled={!topicInput.trim() || loading}
                          className="px-12 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white ai-doubt-white-text font-bold text-lg rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                        >
                          <div className="flex items-center space-x-3 justify-center">
                            <Sparkles className="w-6 h-6" />
                            <span>Generate Learning Materials</span>
                          </div>
                        </button>

                        <button
                          onClick={handleTopicSubmit}
                          disabled={!topicInput.trim() || loading}
                          className="px-12 py-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white ai-doubt-white-text font-bold text-lg rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                        >
                          <div className="flex items-center space-x-3 justify-center">
                            <Sparkles className="w-6 h-6" />
                            <span>Choose Content</span>
                          </div>
                        </button>
                      </div>
                    </>
                    {/* ) : (
                      <>
                        UPLOAD SECTION COMMENTED OUT
                      </>
                    )} */}

                    {/* Quick Features */}
                    <div className="flex flex-wrap justify-center gap-6 pt-4">
                      {[
                        { icon: Map, label: 'Mind Maps' },
                        { icon: BookOpen, label: 'Flashcards' },
                        { icon: Brain, label: 'Quizzes' },
                        { icon: MessageSquare, label: 'AI Chat' },
                        { icon: Video, label: 'Video' },
                        { icon: Volume2, label: 'Audio' }
                      ].map((feature) => (
                        <div key={feature.label} className={`flex items-center space-x-2 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                          <feature.icon className="w-4 h-4" />
                          <span>{feature.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Feature Highlights - REMOVED */}
            </div>
          </div>
        );

      case 'documents':
        return (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setCurrentView('doubt-solver')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl border transition-all duration-300 ${isDarkMode
                    ? 'bg-gray-800/50 hover:bg-gray-700/50 border-gray-600 text-white'
                    : 'bg-white/70 hover:bg-white/90 border-gray-200 text-gray-700'
                    }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="font-medium">Back</span>
                </button>
                <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                  }`}>My Documents</h1>
              </div>
            </div>

            {/* Documents List */}
            <div className={`rounded-2xl p-6 border ${isDarkMode
              ? 'bg-gray-800/50 border-gray-700'
              : 'bg-white border-gray-200 shadow-sm'
              }`}>
              <div className="space-y-4">
                {documents.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className={`w-16 h-16 mx-auto mb-4 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'
                      }`} />
                    <p className={`text-xl ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}>No documents uploaded yet</p>
                    <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'
                      }`}>Upload a document to get started with AI learning</p>
                  </div>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => handleDocumentSelect(doc.id)}
                      className={`p-6 rounded-xl cursor-pointer transition-all duration-300 border ${isDarkMode
                        ? 'bg-gray-700/50 border-gray-600 hover:bg-gray-700 hover:border-gray-500'
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
                        }`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDarkMode ? 'bg-blue-500/20' : 'bg-blue-100'
                          }`}>
                          <FileText className={`w-6 h-6 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'
                            }`} />
                        </div>
                        <div className="flex-1">
                          <h3 className={`font-semibold text-lg ${isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}>{doc.filename}</h3>
                          <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                            Uploaded on {new Date(doc.uploadedAt).toLocaleDateString()}
                          </p>
                          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 ${doc.processed
                            ? isDarkMode
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : 'bg-green-100 text-green-800 border border-green-200'
                            : isDarkMode
                              ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                              : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                            }`}>
                            {doc.processed ? '✓ Processed' : '⏳ Processing...'}
                          </div>
                        </div>
                        <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                          Click to view →
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );

      case 'mindmap':
        return content?.mindMap ? <MindMap data={content.mindMap} /> : <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}><p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Mind Map not available</p></div>;

      case 'quiz':
        return content?.quiz ? <Quiz questions={content.quiz} /> : <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}><p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Quiz not available</p></div>;

      case 'flashcards':
        return content?.flashcards ? <Flashcards cards={content.flashcards} /> : <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}><p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Flashcards not available</p></div>;

      case 'video':
        return content?.videoOverview ? <VideoOverview text={content.videoOverview} /> : <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}><p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Video Overview not available</p></div>;

      case 'audio':
        return content?.audioOverview ? <AudioOverview text={content.audioOverview} /> : <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}><p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Audio Overview not available</p></div>;

      case 'chat':
        return (
          <div className="max-w-4xl mx-auto h-screen flex flex-col">
            <div className={`rounded-t-2xl shadow-lg p-6 border-b ${isDarkMode
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
              }`}>
              <h2 className={`text-2xl font-bold flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
                }`}>
                <MessageSquare className="w-6 h-6 text-blue-500" />
                <span>Chat with Document</span>
              </h2>
            </div>

            <div className={`flex-1 p-6 overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'
              }`}>
              <div className="space-y-4">
                {chatMessages.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className={`w-16 h-16 mx-auto mb-4 ${isDarkMode ? 'text-gray-600' : 'text-gray-300'
                      }`} />
                    <p className={`text-xl ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}>Start a conversation about your document</p>
                  </div>
                ) : (
                  chatMessages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${message.role === 'user'
                          ? 'bg-blue-500 text-white'
                          : isDarkMode
                            ? 'bg-gray-700 text-white'
                            : 'bg-gray-200 text-gray-900'
                          }`}
                      >
                        {message.content === '...' ? (
                          // Typing indicator
                          <div className="flex items-center space-x-2 py-1">
                            <div className={`w-2 h-2 rounded-full animate-bounce ${isDarkMode ? 'bg-gray-400' : 'bg-gray-600'
                              }`} style={{ animationDelay: '0s' }}></div>
                            <div className={`w-2 h-2 rounded-full animate-bounce ${isDarkMode ? 'bg-gray-400' : 'bg-gray-600'
                              }`} style={{ animationDelay: '0.2s' }}></div>
                            <div className={`w-2 h-2 rounded-full animate-bounce ${isDarkMode ? 'bg-gray-400' : 'bg-gray-600'
                              }`} style={{ animationDelay: '0.4s' }}></div>
                          </div>
                        ) : (
                          message.content
                        )}
                      </div>
                    </div>
                  ))
                )}
                {/* Scroll anchor */}
                <div ref={chatMessagesEndRef} />
              </div>
            </div>

            <div className={`rounded-b-2xl shadow-lg p-6 border-t ${isDarkMode
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
              }`}>
              <div className="flex space-x-4">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleChat()}
                  placeholder="Ask a question about your document..."
                  className={`flex-1 px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isDarkMode
                    ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                    : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                    }`}
                />
                <button
                  onClick={handleChat}
                  disabled={!chatInput.trim()}
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-colors"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        );

      default:
        return <div>Select an option from the menu</div>;
    }
  };

  return (
    <div className={`min-h-screen ${isDarkMode
      ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
      : 'bg-gradient-to-br from-gray-50 via-white to-gray-50'
      }`}>
      {/* Compact Header - Only show on home page */}
      {currentView === 'home' && (
        <div className={`backdrop-blur-md shadow-sm border-b sticky top-0 z-10 ${isDarkMode
          ? 'bg-gray-900/80 border-gray-700'
          : 'bg-white/80 border-gray-200'
          }`}>
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>AI Learning Hub</h1>
                  <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                    }`}>Your personalized learning companion</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation for Doubt Solver */}
      {currentView !== 'home' && currentView !== 'voice-quiz' && currentView !== 'doubt-solver' && currentView !== 'documents' && renderDoubtSolverNav()}

      {/* Error Display */}
      {error && (
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className={`border rounded-xl p-4 ${isDarkMode
            ? 'bg-red-900/20 border-red-800 text-red-400'
            : 'bg-red-50 border-red-200 text-red-700'
            }`}>
            <p>{error}</p>
            <button
              onClick={() => setError(null)}
              className={`mt-2 text-sm underline transition-colors ${isDarkMode
                ? 'text-red-400 hover:text-red-300'
                : 'text-red-600 hover:text-red-800'
                }`}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={currentView === 'home' ? '' : 'max-w-7xl mx-auto px-6 py-8'}>
        {renderContent()}
      </div>
    </div>
  );
}