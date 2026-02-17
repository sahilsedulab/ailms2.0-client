"use client"

import type React from "react"
import { useState } from "react"
import { X, Swords, Loader2 } from "lucide-react"
import { createChallenge } from "../api/challengeApi"
import { useNavigate } from "react-router-dom"

interface CreateChallengeModalProps {
  isOpen: boolean
  onClose: () => void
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

const CreateChallengeModal: React.FC<CreateChallengeModalProps> = ({ isOpen, onClose, opponentId, opponentName }) => {
  const navigate = useNavigate()
  const [subject, setSubject] = useState("")
  const [topic, setTopic] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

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
        opponentId,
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
        onClose()
      }
    } catch (err: any) {
      setError(err.message || "Failed to create challenge")
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/95 dark:bg-black/95 animate-[fadeIn_0.2s_ease-in-out] p-4 overflow-y-auto">
      <div className="relative w-full max-w-md my-auto bg-white dark:bg-slate-900 rounded-xl shadow-2xl animate-[scaleIn_0.3s_ease-out]">
        <div className="relative">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg shadow-lg">
                <Swords className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                  Challenge {opponentName}
                </h2>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">AI-powered quiz battle</p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isLoading}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-all duration-300 group"
            >
              <X className="w-5 h-5 text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
            {/* Subject Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                disabled={isLoading}
                className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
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
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={isLoading}
                placeholder="e.g., Quadratic Equations..."
                className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-white placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-2.5 bg-rose-50 dark:bg-rose-900/20 border-2 border-rose-200 dark:border-rose-800 rounded-lg animate-[shake_0.5s_ease-in-out]">
                <p className="text-xs text-rose-700 dark:text-rose-300 font-medium">{error}</p>
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center gap-2 p-2.5 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800 rounded-lg">
                <div className="relative w-4 h-4">
                  <div className="absolute inset-0 rounded-full border-2 border-indigo-200 dark:border-indigo-800"></div>
                  <div className="absolute inset-0 rounded-full border-2 border-t-indigo-600 dark:border-t-indigo-400 animate-spin"></div>
                </div>
                <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">Preparing battleground...</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !subject || !topic.trim()}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-bold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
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

export default CreateChallengeModal
