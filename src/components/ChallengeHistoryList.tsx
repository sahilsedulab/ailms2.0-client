"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Trophy, Swords, Clock, TrendingUp } from "lucide-react"
import { getHeadToHeadHistory, type HeadToHeadMatch } from "../api/challengeApi"
import { getMyProfile } from "../api/userApi"

interface ChallengeHistoryListProps {
  targetProfileId: string
}

const ChallengeHistoryList: React.FC<ChallengeHistoryListProps> = ({ targetProfileId }) => {
  const [matches, setMatches] = useState<HeadToHeadMatch[]>([])
  const [stats, setStats] = useState({ wins: 0, losses: 0, draws: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [myUserId, setMyUserId] = useState<string>("")

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [historyResponse, profileResponse] = await Promise.all([
          getHeadToHeadHistory(targetProfileId),
          getMyProfile(),
        ])

        if (historyResponse.success) {
          setMatches(historyResponse.data.matches)
          setStats(historyResponse.data.stats)
        }

        if (profileResponse.success && profileResponse.data?.id) {
          setMyUserId(profileResponse.data.id)
        }
      } catch (err) {
        console.error("Failed to fetch challenge history:", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [targetProfileId])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin"></div>
        </div>
      </div>
    )
  }

  if (matches.length === 0) {
    return (
      <div className="text-center py-16 bg-gray-100 dark:bg-slate-900/50 rounded-2xl border border-gray-200 dark:border-slate-800/50">
        <div className="w-20 h-20 bg-gray-200 dark:bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Swords className="w-10 h-10 text-gray-400 dark:text-gray-600" />
        </div>
        <p className="text-gray-700 dark:text-gray-400 font-medium mb-2">No challenge history yet</p>
        <p className="text-sm text-gray-500 dark:text-gray-500">Start a challenge to see your battle history!</p>
      </div>
    )
  }

  const getMatchResult = (match: HeadToHeadMatch) => {
    if (match.status === "pending") return "pending"

    if (match.winnerId === null) return "draw"
    if (match.winnerId === myUserId) return "win"
    return "loss"
  }

  const getScores = (match: HeadToHeadMatch) => {
    const isChallenger = match.challengerId === myUserId
    const myScore = isChallenger ? match.challengerScore : match.opponentScore
    const theirScore = isChallenger ? match.opponentScore : match.challengerScore
    return { myScore, theirScore }
  }

  return (
    <div className="space-y-4 animate-[fadeIn_0.5s_ease-in-out]">
      {/* Stats Summary with modern cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 rounded-xl p-3.5 text-center border border-emerald-500/20 hover:border-emerald-500/40 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-emerald-500/20">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-green-600 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-lg shadow-emerald-500/30">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 dark:from-emerald-400 dark:to-green-400 bg-clip-text text-transparent">
            {stats.wins}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">Wins</div>
        </div>

        <div className="bg-gradient-to-br from-rose-500/10 to-red-500/10 rounded-xl p-3.5 text-center border border-rose-500/20 hover:border-rose-500/40 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-rose-500/20">
          <div className="w-10 h-10 bg-gradient-to-br from-rose-600 to-red-600 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-lg shadow-rose-500/30">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div className="text-2xl font-bold bg-gradient-to-r from-rose-600 to-red-600 dark:from-rose-400 dark:to-red-400 bg-clip-text text-transparent">
            {stats.losses}
          </div>
          <div className="text-xs text-rose-600 dark:text-rose-400 mt-1">Losses</div>
        </div>

        <div className="bg-gradient-to-br from-gray-300/30 to-gray-400/30 dark:from-slate-700/30 dark:to-slate-600/30 rounded-xl p-3.5 text-center border border-gray-400/30 dark:border-slate-600/30 hover:border-gray-400/50 dark:hover:border-slate-600/50 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-gray-500/20 dark:hover:shadow-slate-500/20">
          <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-700 dark:from-slate-700 dark:to-slate-600 rounded-lg flex items-center justify-center mx-auto mb-2 shadow-lg">
            <Swords className="w-5 h-5 text-white" />
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.draws}</div>
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Draws</div>
        </div>
      </div>

      {/* Match History */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
          <Swords className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
          Battle History
        </h3>
        {matches.map((match, idx) => {
          const result = getMatchResult(match)
          const scores = getScores(match)

          let borderColor = "border-gray-300 dark:border-slate-700/50"
          let bgGradient = "from-gray-200/30 to-gray-300/30 dark:from-slate-800/30 dark:to-slate-700/30"
          let badgeClass = "bg-gray-300 dark:bg-slate-700/50 text-gray-700 dark:text-slate-300"

          if (result === "win") {
            borderColor = "border-emerald-500/30"
            bgGradient = "from-emerald-500/10 to-green-500/10"
            badgeClass = "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
          } else if (result === "loss") {
            borderColor = "border-rose-500/30"
            bgGradient = "from-rose-500/10 to-red-500/10"
            badgeClass = "bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30"
          } else if (result === "pending") {
            borderColor = "border-amber-500/30"
            bgGradient = "from-amber-500/10 to-orange-500/10"
            badgeClass = "bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30"
          }

          return (
            <div
              key={match.id}
              className={`bg-gradient-to-r ${bgGradient} backdrop-blur-sm border-2 ${borderColor} rounded-xl p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg animate-[slideInLeft_0.5s_ease-out]`}
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-bold text-gray-900 dark:text-white text-base">{match.subject}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${badgeClass}`}>
                      {result === "pending"
                        ? "Pending"
                        : result === "win"
                          ? "Victory"
                          : result === "loss"
                            ? "Defeat"
                            : "Draw"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{match.topic}</p>
                </div>
                <div className="flex items-center gap-1.5 text-gray-500">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="text-xs">{new Date(match.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {match.status !== "pending" && (
                <div className="flex items-center justify-between pt-3 border-t border-gray-300 dark:border-slate-700/50">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">You</div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white">{scores.myScore}</div>
                    </div>
                    <div className="text-gray-500 font-bold text-base">vs</div>
                    <div className="text-center">
                      <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Opponent</div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white">{scores.theirScore}</div>
                    </div>
                  </div>
                  {result === "win" && (
                    <div className="w-8 h-8 bg-gradient-to-br from-emerald-600 to-green-600 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30">
                      <Trophy className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default ChallengeHistoryList
