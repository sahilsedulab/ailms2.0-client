"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useParams, useLocation, useNavigate } from "react-router-dom"
import { Clock, Trophy, Loader2, CheckCircle2, XCircle } from "lucide-react"
import { submitChallenge, getChallengeById } from "../api/challengeApi"
import type { ChallengeQuestion } from "../api/challengeApi"

interface LocationState {
  questions?: ChallengeQuestion[]
  challengeId: string
  isChallenger?: boolean
}

const ChallengeGameScreen: React.FC = () => {
  const { challengeId } = useParams<{ challengeId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as LocationState

  const [questions, setQuestions] = useState<ChallengeQuestion[]>(state?.questions || [])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [timeRemaining, setTimeRemaining] = useState(15)
  const [totalScore, setTotalScore] = useState(0)
  const [isAnswered, setIsAnswered] = useState(false)
  const [isLoading, setIsLoading] = useState(!state?.questions)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [gameComplete, setGameComplete] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [isChallenger] = useState(state?.isChallenger || false)
  const [startTime] = useState(Date.now()) // Track start time

  // Fetch challenge if questions not provided
  useEffect(() => {
    if (!questions.length && challengeId) {
      const fetchChallenge = async () => {
        try {
          const response = await getChallengeById(challengeId)
          if (response.success && response.data.questions) {
            setQuestions(response.data.questions)
            setIsLoading(false)
          }
        } catch (err) {
          console.error("Failed to fetch challenge:", err)
          navigate("/dashboard")
        }
      }
      fetchChallenge()
    }
  }, [challengeId, questions.length, navigate])

  // Timer countdown
  useEffect(() => {
    if (isAnswered || gameComplete || isLoading) return

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handleTimeUp()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isAnswered, gameComplete, isLoading])

  const handleTimeUp = () => {
    setIsAnswered(true)
    setTimeout(() => {
      moveToNextQuestion()
    }, 1500)
  }

  const handleAnswerSelect = (answerIndex: number) => {
    if (isAnswered) return

    setSelectedAnswer(answerIndex)
    setIsAnswered(true)

    const currentQuestion = questions[currentQuestionIndex]
    const isCorrect = answerIndex === currentQuestion.correctAnswer

    if (isCorrect) {
      const baseScore = 10
      const timeBonus = timeRemaining * 2
      const questionScore = baseScore + timeBonus
      setTotalScore((prev) => prev + questionScore)
    }

    setTimeout(() => {
      moveToNextQuestion()
    }, 1500)
  }

  const moveToNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1)
      setSelectedAnswer(null)
      setIsAnswered(false)
      setTimeRemaining(15)
    } else {
      handleGameComplete()
    }
  }

  const handleGameComplete = async () => {
    if (!challengeId) return

    // Calculate actual time taken in seconds
    const endTime = Date.now()
    const timeTakenSeconds = Math.floor((endTime - startTime) / 1000)

    setIsSubmitting(true)
    try {
      const response = await submitChallenge({
        challengeId,
        score: totalScore,
        timeTaken: timeTakenSeconds,
      })

      if (response.success) {
        setResult(response.data)
        setGameComplete(true)
      }
    } catch (err) {
      console.error("Failed to submit challenge:", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin"></div>
            </div>
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-lg font-medium animate-pulse">Loading challenge...</p>
        </div>
      </div>
    )
  }

  if (gameComplete) {
    const hasResult = result?.result
    const isWinner = hasResult && result.result.winnerId === "me"
    const isDraw = hasResult && result.result.winnerId === null

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800/50 p-8 text-center relative overflow-hidden animate-[fadeIn_0.5s_ease-in-out]">
          {/* Animated background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-pink-500/5 animate-pulse"></div>

          <div className="relative z-10">
            {isChallenger && !hasResult ? (
              <>
                <div className="w-24 h-24 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-[bounce_2s_ease-in-out_infinite]">
                  <Clock className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-3">
                  Waiting for Opponent
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-2">Your challenge has been sent!</p>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/20 rounded-full border border-indigo-500/30 mb-6">
                  <span className="text-indigo-700 dark:text-indigo-300 font-semibold">Your score:</span>
                  <span className="text-gray-900 dark:text-white font-bold text-xl">{totalScore}</span>
                </div>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="w-full px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 dark:from-slate-700 dark:to-slate-600 dark:hover:from-slate-600 dark:hover:to-slate-500 text-white font-semibold rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-gray-500/20 dark:hover:shadow-slate-500/20"
                >
                  Back to Dashboard
                </button>
              </>
            ) : (
              <>
                {/* Victory/Draw/Loss Icon with animation */}
                <div
                  className={`w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-6 animate-[scaleIn_0.6s_ease-out] ${
                    isWinner
                      ? "bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg shadow-emerald-500/50"
                      : isDraw
                        ? "bg-gradient-to-br from-slate-600 to-slate-700 shadow-lg shadow-slate-500/30"
                        : "bg-gradient-to-br from-rose-500 to-red-600 shadow-lg shadow-rose-500/50"
                  }`}
                >
                  <Trophy className="w-14 h-14 text-white" />
                </div>

                <h2 className="text-4xl font-bold mb-2">
                  <span
                    className={`bg-gradient-to-r ${
                      isWinner
                        ? "from-emerald-600 to-green-600 dark:from-emerald-400 dark:to-green-400"
                        : isDraw
                          ? "from-gray-700 to-gray-600 dark:from-slate-300 dark:to-slate-400"
                          : "from-rose-600 to-red-600 dark:from-rose-400 dark:to-red-400"
                    } bg-clip-text text-transparent`}
                  >
                    {isWinner ? "Victory!" : isDraw ? "Draw!" : "Good Try!"}
                  </span>
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-8">
                  {isWinner ? "Outstanding performance!" : isDraw ? "It was a close match!" : "Keep practicing!"}
                </p>

                {/* Score cards with stagger animation */}
                <div className="space-y-3 mb-8">
                  <div className="p-4 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-2xl border border-indigo-500/20 backdrop-blur-sm animate-[slideInLeft_0.5s_ease-out]">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400 font-medium">Your Score</span>
                      <span className="text-3xl font-bold text-gray-900 dark:text-white">
                        {hasResult ? result.result.myScore : totalScore}
                      </span>
                    </div>
                  </div>
                  {hasResult && (
                    <div className="p-4 bg-gradient-to-r from-gray-200/50 to-gray-300/50 dark:from-slate-800/50 dark:to-slate-700/50 rounded-2xl border border-gray-300/50 dark:border-slate-700/50 backdrop-blur-sm animate-[slideInRight_0.5s_ease-out]">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400 font-medium">Opponent Score</span>
                        <span className="text-3xl font-bold text-gray-900 dark:text-white">
                          {result.result.opponentScore}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => navigate("/dashboard")}
                  className="w-full px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-indigo-500/30"
                >
                  Back to Dashboard
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  const currentQuestion = questions[currentQuestionIndex]
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-950 p-3 sm:p-4 md:p-6">
      <div className="max-w-4xl mx-auto pt-4 sm:pt-6 md:pt-8">
        <div className="bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800/50 p-4 sm:p-5 md:p-6 mb-4 sm:mb-5 md:mb-6 animate-[slideDown_0.5s_ease-out]">
          <div className="flex items-center justify-between mb-4 sm:mb-5 md:mb-6 flex-wrap gap-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <div className="px-3 py-2 sm:px-4 sm:py-2.5 md:px-5 md:py-2.5 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-lg sm:rounded-xl border border-indigo-500/30 backdrop-blur-sm">
                <span className="text-xs sm:text-sm font-bold bg-gradient-to-r from-indigo-700 to-purple-700 dark:from-indigo-300 dark:to-purple-300 bg-clip-text text-transparent">
                  Question {currentQuestionIndex + 1}/{questions.length}
                </span>
              </div>
              <div className="px-3 py-2 sm:px-4 sm:py-2.5 md:px-5 md:py-2.5 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-lg sm:rounded-xl border border-blue-500/30 backdrop-blur-sm">
                <span className="text-xs sm:text-sm font-bold bg-gradient-to-r from-blue-700 to-cyan-700 dark:from-blue-300 dark:to-cyan-300 bg-clip-text text-transparent">
                  Score: {totalScore}
                </span>
              </div>
            </div>

            {/* Animated timer */}
            <div
              className={`flex items-center gap-2 sm:gap-3 px-3 py-2 sm:px-4 sm:py-2.5 md:px-5 md:py-2.5 rounded-lg sm:rounded-xl border backdrop-blur-sm transition-all duration-300 ${
                timeRemaining <= 5
                  ? "bg-gradient-to-r from-rose-500/20 to-red-500/20 border-rose-500/30 animate-pulse"
                  : "bg-gradient-to-r from-emerald-500/20 to-green-500/20 border-emerald-500/30"
              }`}
            >
              <Clock
                className={`w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 transition-colors duration-300 ${
                  timeRemaining <= 5 ? "text-rose-500 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
                }`}
              />
              <span
                className={`text-lg sm:text-xl md:text-2xl font-bold transition-colors duration-300 ${
                  timeRemaining <= 5 ? "text-rose-500 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {timeRemaining}s
              </span>
            </div>
          </div>

          {/* Progress Bar with gradient animation */}
          <div className="relative w-full h-3 bg-gray-200 dark:bg-slate-800/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-500 ease-out relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite]"></div>
            </div>
          </div>
        </div>

        {/* Question Card with modern styling */}
        <div className="bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800/50 p-5 sm:p-7 md:p-10 mb-4 sm:mb-5 md:mb-6 animate-[fadeIn_0.5s_ease-in-out]">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6 sm:mb-8 md:mb-10 leading-relaxed">
            {currentQuestion.question}
          </h2>

          {/* Options with hover animations */}
          <div className="space-y-3 sm:space-y-4">
            {currentQuestion.options.map((option, index) => {
              const isSelected = selectedAnswer === index
              const isCorrect = index === currentQuestion.correctAnswer
              const showResult = isAnswered
              
              // Option labels in order: A, B, C, D (static, based on position)
              const optionLabel = String.fromCharCode(65 + index) // 65 is 'A' in ASCII
              
              // Remove any existing letter/number prefix from the option text
              // Handles: "A. ", "A) ", "a. ", "a) ", "1. ", "1) ", etc.
              const cleanOptionText = option
                .replace(/^[A-Za-z0-9]+[\.\)]\s*/, '') // Remove letter/number followed by . or ) and spaces
                .replace(/^[A-Za-z0-9]+\s*[\.\)]\s*/, '') // Remove letter/number with spaces before . or )
                .replace(/^\([A-Za-z0-9]+\)\s*/, '') // Remove (A), (B), etc.
                .trim() // Remove any leading/trailing whitespace

              let buttonClass =
                "group w-full p-3 sm:p-4 md:p-5 text-left rounded-xl sm:rounded-2xl border-2 transition-all duration-300 relative overflow-hidden "

              if (!showResult) {
                buttonClass +=
                  "border-gray-300 dark:border-slate-700/50 hover:border-indigo-500/50 hover:bg-gradient-to-r hover:from-indigo-500/10 hover:to-purple-500/10 hover:scale-[1.02] hover:shadow-lg hover:shadow-indigo-500/20 "
              } else if (isCorrect) {
                buttonClass +=
                  "border-emerald-500/50 bg-gradient-to-r from-emerald-500/20 to-green-500/20 shadow-lg shadow-emerald-500/20 animate-[pulse_0.5s_ease-in-out] "
              } else if (isSelected && !isCorrect) {
                buttonClass +=
                  "border-rose-500/50 bg-gradient-to-r from-rose-500/20 to-red-500/20 shadow-lg shadow-rose-500/20 "
              } else {
                buttonClass += "border-gray-200 dark:border-slate-700/30 opacity-40 "
              }

              return (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  disabled={isAnswered}
                  className={buttonClass}
                >
                  {/* Hover gradient effect */}
                  {!showResult && (
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 via-purple-500/0 to-pink-500/0 group-hover:from-indigo-500/5 group-hover:via-purple-500/5 group-hover:to-pink-500/5 transition-all duration-300"></div>
                  )}

                  <div className="flex items-center gap-3 sm:gap-4 relative z-10">
                    {/* Option Label (A, B, C, D) - Static based on position */}
                    <div className={`flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-lg flex items-center justify-center font-bold text-sm sm:text-base transition-all duration-300 ${
                      showResult && isCorrect 
                        ? 'bg-emerald-500 text-white' 
                        : showResult && isSelected && !isCorrect
                          ? 'bg-rose-500 text-white'
                          : 'bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 group-hover:bg-indigo-500 group-hover:text-white'
                    }`}>
                      {optionLabel}
                    </div>
                    
                    {/* Option Text - Cleaned of any letter prefix */}
                    <span className="flex-1 text-sm sm:text-base md:text-lg text-gray-900 dark:text-white font-medium">
                      {cleanOptionText}
                    </span>
                    
                    {/* Result Icons */}
                    {showResult && isCorrect && (
                      <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 bg-emerald-500 rounded-full flex items-center justify-center animate-[scaleIn_0.3s_ease-out]">
                        <CheckCircle2 className="w-4 h-4 sm:w-4 sm:h-4 md:w-5 md:h-5 text-white" />
                      </div>
                    )}
                    {showResult && isSelected && !isCorrect && (
                      <div className="flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 bg-rose-500 rounded-full flex items-center justify-center animate-[shake_0.5s_ease-in-out]">
                        <XCircle className="w-4 h-4 sm:w-4 sm:h-4 md:w-5 md:h-5 text-white" />
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {isSubmitting && (
          <div className="text-center animate-[fadeIn_0.3s_ease-in-out]">
            <div className="inline-flex items-center gap-3 px-6 py-3 bg-indigo-500/20 rounded-full border border-indigo-500/30 backdrop-blur-sm">
              <Loader2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin" />
              <p className="text-indigo-700 dark:text-indigo-300 font-medium">Submitting your score...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ChallengeGameScreen
