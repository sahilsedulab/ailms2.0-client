"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Trophy, TrendingUp, Target, Sparkles } from "lucide-react"
import { getMyStats, type UserStats } from "../api/challengeApi"
import { formatNumber } from "@/utils/numberUtils"

const ChallengeStatsCard: React.FC = () => {
  const [stats, setStats] = useState<UserStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await getMyStats()
        if (response.success) {
          setStats(response.data)
        }
      } catch (err) {
        console.error("Failed to fetch challenge stats:", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800/50 p-6">
        <div className="flex items-center justify-center py-8">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!stats) {
    return null
  }

  const winRate = stats.winRate || 0
  const totalChallenges = stats.totalChallenges || 0

  return (
    <div className="relative group animate-[fadeIn_0.5s_ease-in-out]">
      {/* Animated gradient border */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-1000 group-hover:duration-200 animate-[gradient_3s_ease_infinite]"></div>

      <div className="relative bg-white dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-slate-800/50">
        {/* Header - More compact */}
        <div className="flex items-center gap-2 sm:gap-2.5 mb-4">
          <div className="p-2 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg shadow-lg shadow-indigo-500/30">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
              Challenge Stats
            </h3>
            <p className="text-xs text-gray-600 dark:text-gray-400">Your battle performance</p>
          </div>
        </div>

        {/* Stats Grid with stagger animation - More compact cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Total Wins */}
          <div className="group/card bg-gradient-to-br from-emerald-500/10 to-green-500/10 rounded-lg p-3 border border-emerald-500/20 hover:border-emerald-500/40 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-emerald-500/20 animate-[slideInLeft_0.6s_ease-out]">
            <div className="flex items-center gap-1.5 mb-2">
              <div className="p-1.5 bg-gradient-to-br from-emerald-600 to-green-600 rounded-md shadow-lg shadow-emerald-500/30 group-hover/card:scale-110 transition-transform duration-300">
                <Trophy className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Total Wins</span>
            </div>
            <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 dark:from-emerald-400 dark:to-green-400 bg-clip-text text-transparent mb-1">
              {stats.totalWins}
            </div>
            <div className="text-xs text-emerald-600/80 dark:text-emerald-400/80">
              {stats.totalLosses} losses • {stats.totalDraws} draws
            </div>
          </div>

          {/* Win Rate */}
          <div className="group/card bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-lg p-3 border border-blue-500/20 hover:border-blue-500/40 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/20 animate-[fadeIn_0.6s_ease-out] animation-delay-200">
            <div className="flex items-center gap-1.5 mb-2">
              <div className="p-1.5 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-md shadow-lg shadow-blue-500/30 group-hover/card:scale-110 transition-transform duration-300">
                <TrendingUp className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-xs font-bold text-blue-700 dark:text-blue-300">Win Rate</span>
            </div>
            <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent mb-1.5">
              {winRate.toFixed(1)}%
            </div>
            <div className="relative w-full bg-blue-200/30 dark:bg-blue-950/50 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-1000 ease-out relative"
                style={{ width: `${Math.min(winRate, 100)}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite]"></div>
              </div>
            </div>
          </div>

          {/* Total Score */}
          <div className="group/card bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-lg p-3 border border-purple-500/20 hover:border-purple-500/40 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/20 animate-[slideInRight_0.6s_ease-out]">
            <div className="flex items-center gap-1.5 mb-2">
              <div className="p-1.5 bg-gradient-to-br from-purple-600 to-pink-600 rounded-md shadow-lg shadow-purple-500/30 group-hover/card:scale-110 transition-transform duration-300">
                <Target className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-xs font-bold text-purple-700 dark:text-purple-300">Total Score</span>
            </div>
            <div className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400 bg-clip-text text-transparent mb-1">
              {formatNumber(stats.totalScore).toLocaleString()}
            </div>
            <div className="text-xs text-purple-600/80 dark:text-purple-400/80">{totalChallenges} total challenges</div>
          </div>
        </div>

        {/* Additional Info - More compact */}
        {totalChallenges === 0 && (
          <div className="mt-4 p-3 bg-gray-100 dark:bg-slate-800/50 rounded-lg text-center border border-gray-200 dark:border-slate-700/50">
            <p className="text-gray-600 dark:text-gray-400 text-sm">Start your first challenge to see your stats!</p>
          </div>
        )}

        {totalChallenges > 0 && (
          <div className="mt-4 p-3 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-lg border border-indigo-500/20 backdrop-blur-sm animate-[fadeIn_0.8s_ease-in-out]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Average Score per Challenge
                </p>
                <p className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                  {formatNumber(Math.round(stats.totalScore / totalChallenges))}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Performance</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {winRate >= 70
                    ? "🔥 Excellent"
                    : winRate >= 50
                      ? "💪 Good"
                      : winRate >= 30
                        ? "📈 Growing"
                        : "🌱 Learning"}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ChallengeStatsCard
