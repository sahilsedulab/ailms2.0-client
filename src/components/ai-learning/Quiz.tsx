import { useState } from 'react';
import type { QuizQuestion } from '../../api/aiDoubt';
import { CheckCircle, XCircle, Brain, Trophy, RotateCcw } from 'lucide-react';

interface Props {
  questions: QuizQuestion[];
}

export default function Quiz({ questions }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(new Set());

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <Brain className="w-16 h-16 text-white/50 ai-doubt-white-text mx-auto" />
          <p className="text-xl text-white/70 ai-doubt-white-text font-medium">No quiz questions available</p>
          <p className="text-sm text-white/50 ai-doubt-white-text">Upload a document to generate quiz questions</p>
        </div>
      </div>
    );
  }

  const question = questions[currentIndex];

  const handleAnswer = (index: number) => {
    if (showResult) return;
    
    setSelectedAnswer(index);
    setShowResult(true);
    
    if (!answeredQuestions.has(currentIndex)) {
      setAnsweredQuestions(prev => new Set(prev).add(currentIndex));
      if (index === question.correctAnswer) {
        setScore(score + 1);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setAnsweredQuestions(new Set());
  };

  const isFinished = currentIndex === questions.length - 1 && showResult;
  const progress = ((answeredQuestions.size / questions.length) * 100).toFixed(0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-2xl">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-4">
              <div className="p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
                <Brain className="w-8 h-8 text-white ai-doubt-white-text" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white ai-doubt-white-text mb-1">AI Quiz Challenge</h1>
                <p className="text-white/70 ai-doubt-white-text text-sm">Test your knowledge with AI-generated questions</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-white ai-doubt-white-text">{score}</p>
                <p className="text-white/70 ai-doubt-white-text text-sm">Score</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-white ai-doubt-white-text">{progress}%</p>
                <p className="text-white/70 ai-doubt-white-text text-sm">Progress</p>
              </div>
            </div>
          </div>
        </div>

        {!isFinished ? (
          <>
            {/* Progress Bar */}
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-4 border border-white/20 shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/80 ai-doubt-white-text text-sm font-medium">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="text-white/80 ai-doubt-white-text text-sm font-medium">
                  {answeredQuestions.size} answered
                </span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl">
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
                    <Brain className="w-4 h-4 text-white/80 ai-doubt-white-text" />
                    <span className="text-white/80 ai-doubt-white-text text-sm font-medium">Question {currentIndex + 1}</span>
                  </div>
                  <h3 className="text-2xl md:text-3xl font-bold text-white ai-doubt-white-text leading-relaxed">
                    {question.question}
                  </h3>
                </div>

                <div className="grid gap-4">
                  {question.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => handleAnswer(index)}
                      disabled={showResult}
                      className={`group relative p-6 rounded-2xl border-2 transition-all duration-300 text-left ${
                        showResult
                          ? index === question.correctAnswer
                            ? 'border-green-400 bg-green-500/20 shadow-lg shadow-green-500/25'
                            : index === selectedAnswer
                            ? 'border-red-400 bg-red-500/20 shadow-lg shadow-red-500/25'
                            : 'border-white/20 bg-white/5'
                          : 'border-white/30 bg-white/10 hover:border-white/50 hover:bg-white/20 hover:shadow-xl hover:shadow-white/10 hover:scale-[1.02]'
                      } ${!showResult ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            showResult && index === question.correctAnswer
                              ? 'bg-green-500 text-white ai-doubt-white-text'
                              : showResult && index === selectedAnswer
                              ? 'bg-red-500 text-white ai-doubt-white-text'
                              : 'bg-white/20 text-white/80 ai-doubt-white-text group-hover:bg-white/30'
                          }`}>
                            {String.fromCharCode(65 + index)}
                          </div>
                          <span className="text-white ai-doubt-white-text text-lg font-medium">{option}</span>
                        </div>
                        
                        {showResult && (
                          <div className="flex-shrink-0">
                            {index === question.correctAnswer ? (
                              <CheckCircle className="w-6 h-6 text-green-400" />
                            ) : index === selectedAnswer ? (
                              <XCircle className="w-6 h-6 text-red-400" />
                            ) : null}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                {showResult && (
                  <div className="bg-blue-500/20 backdrop-blur-md rounded-2xl p-6 border border-blue-500/30">
                    <div className="flex items-start space-x-3">
                      <div className="p-2 bg-blue-500/30 rounded-lg">
                        <Brain className="w-5 h-5 text-blue-300" />
                      </div>
                      <div>
                        <h4 className="text-white ai-doubt-white-text font-semibold mb-2">Explanation</h4>
                        <p className="text-white/90 ai-doubt-white-text leading-relaxed">{question.explanation}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl border border-white/20 text-white ai-doubt-white-text font-medium transition-all duration-300"
              >
                Previous
              </button>

              {showResult && (
                <button
                  onClick={handleNext}
                  className="px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 rounded-xl text-white ai-doubt-white-text font-semibold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  {currentIndex < questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
                </button>
              )}
            </div>
          </>
        ) : (
          /* Results Screen */
          <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl rounded-3xl p-12 border border-white/20 shadow-2xl text-center space-y-8">
            <div className="space-y-4">
              <div className="w-24 h-24 mx-auto bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-2xl">
                <Trophy className="w-12 h-12 text-white ai-doubt-white-text" />
              </div>
              <h3 className="text-4xl font-bold text-white ai-doubt-white-text mb-2">Quiz Complete!</h3>
              <p className="text-white/80 ai-doubt-white-text text-lg">Congratulations on completing the challenge!</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <div className="text-3xl font-bold text-white ai-doubt-white-text mb-2">{score}</div>
                <div className="text-white/70 ai-doubt-white-text">Correct Answers</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <div className="text-3xl font-bold text-white ai-doubt-white-text mb-2">{questions.length}</div>
                <div className="text-white/70 ai-doubt-white-text">Total Questions</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <div className="text-3xl font-bold text-white ai-doubt-white-text mb-2">{Math.round((score / questions.length) * 100)}%</div>
                <div className="text-white/70 ai-doubt-white-text">Accuracy</div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-center">
                <p className="text-white/80 ai-doubt-white-text text-lg mb-4">
                  {score === questions.length
                    ? "Perfect score! You're a master! 🎉"
                    : score >= questions.length * 0.8
                    ? "Excellent work! Well done! 👏"
                    : score >= questions.length * 0.6
                    ? "Good job! Keep practicing! 💪"
                    : "Keep learning and try again! 📚"}
                </p>
              </div>

              <button
                onClick={handleRestart}
                className="inline-flex items-center space-x-2 px-8 py-4 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 rounded-xl text-white ai-doubt-white-text font-semibold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Restart Quiz</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}