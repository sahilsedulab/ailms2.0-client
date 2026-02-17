"use client"

import type React from "react"
import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { ArrowLeft, Swords, Loader2 } from "lucide-react"
import { createChallenge } from "../api/challengeApi"

interface LocationState {
  opponentId: string
  opponentName: string
}

const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "History",
  "Geography",
  "English",
  "Economics",
  "General Knowledge",
]

const CreateChallengePage: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState

  const [subject, setSubject] = useState("")
  const [topic, setTopic] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // Redirect if no opponent data
  if (!state?.opponentId || !state?.opponentName) {
    navigate("/dashboard/challenges")
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!subject || !topic.trim()) {
      setError("Please select a subject and enter a topic")
      return
    }

    setIsLoading(true)

    try {
      const response = await createChallenge({
        opponentId: state.opponentId,
        subject,
        topic: topic.trim(),
      })

      if (response.success && response.data.challengeId) {
        // Navigate to game screen with challenge data
        navigate(`/dashboard/challenge/${response.data.challengeId}`, {
          state: {
            questions: response.data.questions,
            challengeId: response.data.challengeId,
            isChallenger: true,
          },
        })
      }
    } catch (err: any) {
      setError(err.message || "Failed to create challenge")
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-950 p-4 flex items-center justify-center">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4 transition-colors duration-300 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-300" />
          <span className="text-sm font-medium">Back</span>
        </button>

        {/* Main Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden animate-[scaleIn_0.3s_ease-out]">
          {/* Compact Header */}
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl">
                <Swords className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">
                  Challenge {state.opponentName}
                </h1>
                <p className="text-sm text-white/90">Choose your battleground</p>
              </div>
            </div>
          </div>

          {/* Compact Form */}
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Subject Dropdown */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                disabled={isLoading}
                className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              >
                <option value="">Select a subject</option>
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={isLoading}
                placeholder="e.g., Quadratic Equations..."
                className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-white placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              />
            </div>

            {/* Quick Info */}
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 rounded-xl p-3 border border-indigo-200 dark:border-indigo-800">
              <div className="flex items-start gap-2">
                <div className="flex-shrink-0 w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center mt-0.5">
                  <span className="text-white text-xs font-bold">!</span>
                </div>
                <p className="text-xs text-gray-700 dark:text-gray-300">
                  10 AI questions • 15 seconds each • Bonus for speed
                </p>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border-2 border-rose-200 dark:border-rose-800 rounded-xl animate-[shake_0.5s_ease-in-out]">
                <p className="text-sm text-rose-700 dark:text-rose-300 font-medium">{error}</p>
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center gap-2 p-3 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800 rounded-xl">
                <div className="relative w-5 h-5">
                  <div className="absolute inset-0 rounded-full border-2 border-indigo-200 dark:border-indigo-800"></div>
                  <div className="absolute inset-0 rounded-full border-2 border-t-indigo-600 dark:border-t-indigo-400 animate-spin"></div>
                </div>
                <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                  Generating questions...
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !subject || !topic.trim()}
              className="w-full py-3 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-base font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Swords className="w-5 h-5" />
                  Start Challenge
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default CreateChallengePage
