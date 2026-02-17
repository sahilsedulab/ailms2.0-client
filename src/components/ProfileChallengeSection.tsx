"use client"

import type React from "react"
import { useState } from "react"
import { Swords, Trophy } from "lucide-react"
import CreateChallengeModal from "./CreateChallengeModal"
import ChallengeHistoryList from "./ChallengeHistoryList"

interface ProfileChallengeSectionProps {
  userId: string
  userName: string
  canChallenge: boolean // true if users follow each other
  isOwnProfile: boolean
}

/**
 * Complete challenge section for user profiles
 * Includes challenge button and history list
 */
const ProfileChallengeSection: React.FC<ProfileChallengeSectionProps> = ({
  userId,
  userName,
  canChallenge,
  isOwnProfile,
}) => {
  const [showChallengeModal, setShowChallengeModal] = useState(false)
  const [activeTab, setActiveTab] = useState<"history" | "stats">("history")

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Challenge Button */}
      {!isOwnProfile && canChallenge && (
        <div className="bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 rounded-lg sm:rounded-xl p-1">
          <div className="bg-white dark:bg-dark-800 rounded-md sm:rounded-lg p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                  <Swords className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base md:text-lg font-bold text-gray-900 dark:text-white">
                    Ready for a Challenge?
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Test your knowledge against {userName}</p>
                </div>
              </div>
              <button
                onClick={() => setShowChallengeModal(true)}
                className="w-full sm:w-auto px-4 py-2 sm:px-4 sm:py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                <Swords className="w-4 h-4" />
                Challenge Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white dark:bg-dark-800 rounded-lg sm:rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab("history")}
            className={`flex-1 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === "history"
                ? "bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-700"
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 sm:gap-2">
              <Trophy className="w-4 h-4" />
              <span className="hidden xs:inline">Battle History</span>
              <span className="xs:hidden">History</span>
            </div>
          </button>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4">{activeTab === "history" && <ChallengeHistoryList targetProfileId={userId} />}</div>
      </div>

      {/* Challenge Modal */}
      <CreateChallengeModal
        isOpen={showChallengeModal}
        onClose={() => setShowChallengeModal(false)}
        opponentId={userId}
        opponentName={userName}
      />
    </div>
  )
}

export default ProfileChallengeSection
