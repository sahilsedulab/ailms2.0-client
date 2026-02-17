"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import ChallengeStatsCard from "../components/ChallengeStatsCard"
import SearchProfilesForChallenge from "../components/SearchProfilesForChallenge"
import { Swords, Clock, CheckCircle, XCircle, Loader2 } from "lucide-react"
import { getPendingChallenges, acceptChallenge, rejectChallenge, type PendingChallenge } from "../api/challengeApi"

const ChallengesPage: React.FC = () => {
  const navigate = useNavigate()
  const [pendingChallenges, setPendingChallenges] = useState<PendingChallenge[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    fetchPendingChallenges()
  }, [])

  const fetchPendingChallenges = async () => {
    try {
      const response = await getPendingChallenges()
      if (response.success) {
        setPendingChallenges(response.data)
      }
    } catch (error) {
      console.error("Failed to fetch pending challenges:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (challengeId: string) => {
    setActionLoading(challengeId)
    try {
      const response = await acceptChallenge(challengeId)
      if (response.success && response.data.challengeId) {
        // Navigate to game screen
        navigate(`/dashboard/challenge/${response.data.challengeId}`, {
          state: {
            questions: response.data.questions,
            challengeId: response.data.challengeId,
            isChallenger: false,
          },
        })
      }
    } catch (error: any) {
      console.error("Failed to accept challenge:", error)
      alert(error.message || "Failed to accept challenge")
      setActionLoading(null)
    }
  }

  const handleReject = async (challengeId: string) => {
    if (!confirm("Are you sure you want to reject this challenge?")) return

    setActionLoading(challengeId)
    try {
      const response = await rejectChallenge(challengeId)
      if (response.success) {
        // Remove from list
        setPendingChallenges((prev) => prev.filter((c) => c.id !== challengeId))
      }
    } catch (error: any) {
      console.error("Failed to reject challenge:", error)
      alert(error.message || "Failed to reject challenge")
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-950 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8 md:mb-10 animate-[slideDown_0.5s_ease-out]">
          <div className="flex items-center gap-3 sm:gap-4 mb-3">
            <div className="p-2 sm:p-3 md:p-4 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl sm:rounded-2xl shadow-lg shadow-indigo-500/30">
              <Swords className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-gray-900 via-indigo-700 to-purple-700 dark:from-white dark:via-indigo-200 dark:to-purple-200 bg-clip-text text-transparent">
                AI Challenge Arena
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base md:text-lg mt-0.5 sm:mt-1">
                Battle your friends with AI-generated quizzes
              </p>
            </div>
          </div>
        </div>

        {/* Pending Challenges Section */}
        {pendingChallenges.length > 0 && (
          <div className="mb-6 sm:mb-8 md:mb-10">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-amber-500 dark:text-amber-400" />
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 dark:text-white">Pending Challenges</h2>
              <span className="px-2 sm:px-3 py-0.5 sm:py-1 bg-amber-500/20 border border-amber-500/30 rounded-full text-amber-700 dark:text-amber-300 text-xs sm:text-sm font-semibold">
                {pendingChallenges.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5">
              {pendingChallenges.map((challenge, idx) => (
                <div
                  key={challenge.id}
                  className="group bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-xl sm:rounded-2xl shadow-xl border-2 border-amber-400/40 dark:border-amber-500/30 p-4 sm:p-5 md:p-6 hover:shadow-2xl hover:shadow-amber-500/20 transition-all duration-300 hover:scale-[1.02] animate-[fadeIn_0.5s_ease-in-out]"
                  style={{ animationDelay: `${idx * 0.1}s` }}
                >
                  {/* Animated gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-orange-500/5 to-amber-500/5 rounded-xl sm:rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                  <div className="relative z-10">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-5">
                      {challenge.challengerAvatar ? (
                        <img
                          src={`${import.meta.env.VITE_API_URL || "http://localhost:3000"}/${challenge.challengerAvatar}`}
                          alt={challenge.challengerName}
                          className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full object-cover ring-2 ring-amber-400/40 dark:ring-amber-500/30"
                        />
                      ) : (
                        <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-base sm:text-lg md:text-xl shadow-lg">
                          {challenge.challengerName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 dark:text-white text-sm sm:text-base md:text-lg truncate">{challenge.challengerName}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 sm:mt-1">
                          {new Date(challenge.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4 sm:mb-5">
                      <div className="flex items-center gap-2 p-2 sm:p-3 bg-indigo-500/10 rounded-lg sm:rounded-xl border border-indigo-500/20">
                        <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Subject:</span>
                        <span className="text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 truncate">
                          {challenge.subject}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 p-2 sm:p-3 bg-gray-100 dark:bg-slate-800/50 rounded-lg sm:rounded-xl border border-gray-200 dark:border-slate-700/50">
                        <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Topic:</span>
                        <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate">{challenge.topic}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 sm:gap-3">
                      <button
                        onClick={() => handleAccept(challenge.id)}
                        disabled={actionLoading === challenge.id}
                        className="flex-1 px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold rounded-lg sm:rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 sm:gap-2 hover:scale-105 hover:shadow-lg hover:shadow-emerald-500/30"
                      >
                        {actionLoading === challenge.id ? (
                          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                            <span className="hidden xs:inline">Accept</span>
                            <span className="xs:hidden">✓</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleReject(challenge.id)}
                        disabled={actionLoading === challenge.id}
                        className="flex-1 px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold rounded-lg sm:rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 sm:gap-2 hover:scale-105 hover:shadow-lg hover:shadow-rose-500/30"
                      >
                        {actionLoading === challenge.id ? (
                          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                            <span className="hidden xs:inline">Reject</span>
                            <span className="xs:hidden">✕</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center py-16">
            <div className="relative w-16 h-16 mx-auto mb-4">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin"></div>
            </div>
            <p className="text-gray-600 dark:text-gray-400 font-medium">Loading challenges...</p>
          </div>
        )}

        {!loading && pendingChallenges.length === 0 && (
          <div className="bg-white dark:bg-slate-900/80 backdrop-blur-xl border border-amber-400/40 dark:border-amber-500/30 rounded-2xl p-10 mb-10 text-center animate-[fadeIn_0.5s_ease-in-out]">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-10 h-10 text-amber-500 dark:text-amber-400" />
            </div>
            <p className="text-gray-900 dark:text-white font-semibold text-xl mb-2">No pending challenges</p>
            <p className="text-gray-600 dark:text-gray-400">Visit a friend's profile to challenge them!</p>
          </div>
        )}

        {/* Search Profiles Section */}
        <div className="mb-6 sm:mb-8 md:mb-10">
          <SearchProfilesForChallenge />
        </div>

        {/* Stats Card */}
        <div className="mb-6 sm:mb-8 md:mb-10">
          <ChallengeStatsCard />
        </div>
      </div>
    </div>
  )
}

export default ChallengesPage
