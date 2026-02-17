import { useState, useEffect } from 'react';
import { 
  Brain, 
  Map, 
  BookOpen, 
  Video, 
  Volume2, 
  MessageSquare,
  Sparkles,
  ArrowLeft,
  FileText,
  Zap,
  Shield
} from 'lucide-react';
import { generateFromTopic } from '../../../api/aiDoubt';
import type { AiContent } from '../../../api/aiDoubt';
import MindMap from '../../../components/ai-learning/MindMap';
import Quiz from '../../../components/ai-learning/Quiz';
import Flashcards from '../../../components/ai-learning/Flashcards';
import VideoOverview from '../../../components/ai-learning/VideoOverview';
import AudioOverview from '../../../components/ai-learning/AudioOverview';

type ViewType = 'home' | 'mindmap' | 'quiz' | 'flashcards' | 'video' | 'audio' | 'chat' | 'select';
type ContentType = 'mindmap' | 'quiz' | 'flashcards' | 'video' | 'audio' | 'chat';

const StudentAiDoubts = () => {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [content, setContent] = useState<AiContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topicInput, setTopicInput] = useState('');
  const [selectedContent, setSelectedContent] = useState<Set<ContentType>>(new Set());
  const [pendingTopic, setPendingTopic] = useState('');

  useEffect(() => {
    // Load documents if needed in the future
  }, []);

  const handleTopicSubmit = () => {
    if (!topicInput.trim()) return;
    setPendingTopic(topicInput);
    setCurrentView('select');
  };

  const handleDirectGenerate = async () => {
    if (!topicInput.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Generate all content types
      const allContentTypes: ContentType[] = ['mindmap', 'flashcards', 'quiz', 'video', 'audio', 'chat'];
      const res = await generateFromTopic(topicInput, allContentTypes);
      
      if (res.success && res.data) {
        setContent(res.data);
        setCurrentView('mindmap');
        setTopicInput('');
        setPendingTopic('');
        setSelectedContent(new Set());
      } else {
        setError(res.error || 'Failed to generate content from topic');
      }
    } catch (err) {
      setError('Failed to generate content from topic');
    } finally {
      setLoading(false);
    }
  };

  const toggleContentType = (type: ContentType) => {
    const newSelected = new Set(selectedContent);
    if (newSelected.has(type)) {
      newSelected.delete(type);
    } else {
      newSelected.add(type);
    }
    setSelectedContent(newSelected);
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
      const res = await generateFromTopic(pendingTopic, contentTypesArray);
      
      if (res.success && res.data) {
        setContent(res.data);
        // Navigate to first selected content type
        const firstSelected = contentTypesArray[0];
        setCurrentView(firstSelected);
        setTopicInput('');
        setPendingTopic('');
        setSelectedContent(new Set());
      } else {
        setError(res.error || 'Failed to generate content from topic');
      }
    } catch (err) {
      setError('Failed to generate content from topic');
    } finally {
      setLoading(false);
    }
  };

  const renderContentSelection = () => {
    const contentOptions: { id: ContentType; label: string; icon: any; color: string; description: string }[] = [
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
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              What would you like to generate?
            </h1>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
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
                  className={`relative group rounded-2xl p-6 border-2 transition-all duration-300 text-left ${
                    isSelected
                      ? `bg-gradient-to-br ${option.color} border-white/50 shadow-xl`
                      : 'bg-white/10 backdrop-blur-xl border-white/20 hover:bg-white/15 hover:border-white/30'
                  }`}
                >
                  {/* Checkmark */}
                  {isSelected && (
                    <div className="absolute top-4 right-4 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                      <span className="text-green-600 font-bold">✓</span>
                    </div>
                  )}
                  
                  {/* Icon */}
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 ${
                    isSelected 
                      ? 'bg-white/20' 
                      : 'bg-gradient-to-br ' + option.color
                  }`}>
                    <Icon className={`w-7 h-7 ${isSelected ? 'text-white' : 'text-white'}`} />
                  </div>
                  
                  {/* Content */}
                  <h3 className={`font-bold text-lg mb-2 ${isSelected ? 'text-white' : 'text-white'}`}>
                    {option.label}
                  </h3>
                  <p className={`text-sm ${isSelected ? 'text-white/90' : 'text-white/70'}`}>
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
                setCurrentView('home');
                setPendingTopic('');
                setSelectedContent(new Set());
              }}
              className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold rounded-2xl transition-all duration-300"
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
          <div className="bg-blue-500/20 backdrop-blur-xl rounded-2xl p-6 border border-blue-500/30">
            <p className="text-white/80 text-center">
              💡 Tip: Select multiple content types to get a comprehensive learning experience. You can switch between them after generation.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderHomePage = () => {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-full px-6 py-3 border border-yellow-500/30 w-fit mx-auto">
              <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
              <span className="text-white font-semibold">Powered by AI</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
              Transform Your Documents
            </h1>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
              Enter a Topic and let AI generate mind maps, flashcards, quizzes, and more
            </p>
          </div>

          {/* Feature Preview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300 group">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Map className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Mind Maps</h3>
            </div>
            
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300 group">
              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Flashcards</h3>
            </div>
            
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300 group">
              <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Quizzes</h3>
            </div>
            
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300 group">
              <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <MessageSquare className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">AI Chat</h3>
            </div>
          </div>

          {/* Main Input Section */}
          <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden">
            <div className="p-12 text-center space-y-8">
              <div className="space-y-4">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto">
                  <FileText className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-white">Enter Any Topic</h2>
                <p className="text-white/70 text-lg">AI will create mind maps, flashcards, quizzes, and more</p>
              </div>
              
              <div className="max-w-2xl mx-auto">
                <textarea
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="e.g., Photosynthesis, Machine Learning, World War II..."
                  className="w-full h-32 px-6 py-4 bg-white/10 backdrop-blur-md border border-white/30 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-lg"
                  maxLength={500}
                />
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={handleDirectGenerate}
                  disabled={!topicInput.trim() || loading}
                  className="px-12 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <div className="flex items-center space-x-3 justify-center">
                    <Sparkles className="w-6 h-6" />
                    <span>Generate Learning Materials</span>
                  </div>
                </button>

                <button
                  onClick={handleTopicSubmit}
                  disabled={!topicInput.trim() || loading}
                  className="px-12 py-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <div className="flex items-center space-x-3 justify-center">
                    <Sparkles className="w-6 h-6" />
                    <span>Choose Content</span>
                  </div>
                </button>
              </div>

              {/* Quick Features */}
              <div className="flex flex-wrap justify-center gap-6 pt-8">
                <div className="flex items-center space-x-2 text-white/70 text-sm">
                  <Map className="w-4 h-4" />
                  <span>Mind Maps</span>
                </div>
                <div className="flex items-center space-x-2 text-white/70 text-sm">
                  <BookOpen className="w-4 h-4" />
                  <span>Flashcards</span>
                </div>
                <div className="flex items-center space-x-2 text-white/70 text-sm">
                  <Brain className="w-4 h-4" />
                  <span>Quizzes</span>
                </div>
                <div className="flex items-center space-x-2 text-white/70 text-sm">
                  <MessageSquare className="w-4 h-4" />
                  <span>AI Chat</span>
                </div>
              </div>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Fast Processing</h3>
              <p className="text-white/70 text-sm">2-3 minutes average</p>
            </div>
            
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Local AI</h3>
              <p className="text-white/70 text-sm">100% private & secure</p>
            </div>
            
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 text-center hover:bg-white/15 transition-all duration-300">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Smart Analysis</h3>
              <p className="text-white/70 text-sm">Powered by Qwen 2.5</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContentTabs = () => {
    if (!content) return null;

    const tabs = [
      { id: 'mindmap', label: 'Mind Map', icon: Map, color: 'from-blue-500 to-purple-600', hasContent: !!content.mindMap },
      { id: 'audio', label: 'Audio', icon: Volume2, color: 'from-green-500 to-emerald-600', hasContent: !!content.audioOverview },
      { id: 'video', label: 'Video', icon: Video, color: 'from-red-500 to-pink-600', hasContent: !!content.videoOverview },
      { id: 'flashcards', label: 'Flashcards', icon: BookOpen, color: 'from-yellow-500 to-orange-600', hasContent: !!content.flashcards && content.flashcards.length > 0 },
      { id: 'quiz', label: 'Quiz', icon: Brain, color: 'from-purple-500 to-pink-600', hasContent: !!content.quiz && content.quiz.length > 0 },
      { id: 'chat', label: 'Chat', icon: MessageSquare, color: 'from-pink-500 to-red-600', hasContent: true },
    ];

    return (
      <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 border-b border-white/20 sticky top-0 z-10 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setCurrentView('home')}
                className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl border border-white/20 text-white transition-all duration-300"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="font-medium">Back</span>
              </button>
              
              <button
                onClick={() => {
                  setContent(null);
                  setCurrentView('home');
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 rounded-xl text-white transition-all duration-300 shadow-lg"
              >
                <Sparkles className="w-4 h-4" />
                <span className="font-medium">Generate Again</span>
              </button>
            </div>
            
            <div className="flex items-center space-x-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-full px-4 py-2 border border-yellow-500/30">
              <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
              <span className="text-white font-semibold text-sm">AI Generated</span>
            </div>
          </div>
          
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => tab.hasContent && setCurrentView(tab.id as ViewType)}
                disabled={!tab.hasContent}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 whitespace-nowrap ${
                  currentView === tab.id
                    ? `bg-gradient-to-r ${tab.color} text-white shadow-lg`
                    : tab.hasContent
                    ? 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-white border border-white/20 cursor-pointer'
                    : 'bg-white/5 text-white/40 border border-white/10 cursor-not-allowed opacity-50'
                }`}
                title={!tab.hasContent ? `${tab.label} was not generated` : ''}
              >
                <tab.icon className="w-4 h-4" />
                <span className="text-sm">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
          <div className="text-center space-y-6">
            <div className="w-20 h-20 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <div className="space-y-2">
              <p className="text-2xl font-bold text-white">Processing with AI...</p>
              <p className="text-white/70">This may take a few minutes</p>
            </div>
          </div>
        </div>
      );
    }

    if (currentView === 'select') {
      return renderContentSelection();
    }

    if (currentView === 'home') {
      return renderHomePage();
    }

    if (!content) {
      return renderHomePage();
    }

    switch (currentView) {
      case 'mindmap':
        return content?.mindMap ? <MindMap data={content.mindMap} /> : <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center"><div className="text-center"><p className="text-white text-lg">Mind Map not available</p></div></div>;
      case 'quiz':
        return content?.quiz ? <Quiz questions={content.quiz} /> : <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center"><div className="text-center"><p className="text-white text-lg">Quiz not available</p></div></div>;
      case 'flashcards':
        return content?.flashcards ? <Flashcards cards={content.flashcards} /> : <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center"><div className="text-center"><p className="text-white text-lg">Flashcards not available</p></div></div>;
      case 'video':
        return content?.videoOverview ? <VideoOverview text={content.videoOverview} /> : <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center"><div className="text-center"><p className="text-white text-lg">Video Overview not available</p></div></div>;
      case 'audio':
        return content?.audioOverview ? <AudioOverview text={content.audioOverview} /> : <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center"><div className="text-center"><p className="text-white text-lg">Audio Overview not available</p></div></div>;
      case 'chat':
        return (
          <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-8 border border-white/20">
                <div className="text-center space-y-4">
                  <MessageSquare className="w-16 h-16 text-white/50 mx-auto" />
                  <h3 className="text-2xl font-bold text-white">AI Chat</h3>
                  <p className="text-white/70">Chat functionality coming soon...</p>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return renderHomePage();
    }
  };

  return (
    <div className="min-h-screen">
      {/* Error Display */}
      {error && (
        <div className="fixed top-4 right-4 z-50 bg-red-500/90 backdrop-blur-md text-white px-6 py-4 rounded-xl border border-red-400 shadow-2xl">
          <div className="flex items-center justify-between">
            <p className="font-medium">{error}</p>
            <button
              onClick={() => setError(null)}
              className="ml-4 text-white/80 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Content Tabs - Only show when content is available */}
      {content && currentView !== 'home' && renderContentTabs()}

      {/* Main Content */}
      {renderContent()}
    </div>
  );
};

export default StudentAiDoubts;
