"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Search, Swords, Users } from "lucide-react"
import { getAllPublicStudentProfiles, type StudentProfile } from "../api/studentProfileApi"
import { getMyStudentProfile } from "../api/studentProfileApi"

const SearchProfilesForChallenge: React.FC = () => {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState("")
  const [profiles, setProfiles] = useState<StudentProfile[]>([])
  const [filteredProfiles, setFilteredProfiles] = useState<StudentProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProfiles()
  }, [])

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = profiles.filter((profile) => {
        const fullname = profile.user?.fullname?.toLowerCase() || ""
        const username = profile.username?.toLowerCase() || ""
        const query = searchQuery.toLowerCase()
        return fullname.includes(query) || username.includes(query)
      })
      setFilteredProfiles(filtered)
    } else {
      // Don't show any profiles when search is empty
      setFilteredProfiles([])
    }
  }, [searchQuery, profiles])

  const fetchProfiles = async () => {
    try {
      setLoading(true)

      // Get my profile to exclude it from the list
      const myProfileResponse = await getMyStudentProfile()
      const myId = myProfileResponse.success && myProfileResponse.data?.profile ? myProfileResponse.data.profile.id : ""

      // Get all public profiles
      const response = await getAllPublicStudentProfiles()
      if (response.success && response.data?.profiles) {
        // Filter out my own profile
        const otherProfiles = response.data.profiles.filter((p) => p.id !== myId)
        setProfiles(otherProfiles)
        setFilteredProfiles(otherProfiles)
      }
    } catch (error) {
      console.error("Failed to fetch profiles:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleChallenge = (profile: StudentProfile) => {
    navigate('/dashboard/create-challenge', {
      state: {
        opponentId: profile.id,
        opponentName: profile.user?.fullname || profile.username || "User",
      }
    })
  }

  return (
    <div className="bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-xl shadow-2xl border border-gray-200 dark:border-slate-800/50 p-4 sm:p-5 animate-[fadeIn_0.5s_ease-in-out]">
      {/* Header */}
      <div className="flex items-center gap-2 sm:gap-2.5 mb-3 sm:mb-4">
        <div className="p-2 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg shadow-lg shadow-purple-500/30">
          <Users className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">Find Opponents</h2>
          <p className="text-xs text-gray-600 dark:text-gray-400">Search and challenge other students</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-3 sm:mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or username..."
          className="w-full pl-10 pr-4 py-2 text-sm bg-gray-100 dark:bg-slate-800/50 border border-gray-300 dark:border-slate-700/50 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-500 transition-all duration-300"
        />
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8 sm:py-10 md:py-12">
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 mx-auto mb-3 sm:mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-purple-500/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-t-purple-500 animate-spin"></div>
          </div>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 font-medium">Loading profiles...</p>
        </div>
      )}

      {/* No Results */}
      {!loading && searchQuery.trim() && filteredProfiles.length === 0 && (
        <div className="text-center py-8 sm:py-10 md:py-12">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-slate-800 dark:to-slate-700 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
            <Users className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400 dark:text-gray-500" />
          </div>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 font-medium">
            No profiles found matching "{searchQuery}"
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
            Try searching with a different name or username
          </p>
        </div>
      )}

      {/* Empty Search State */}
      {!loading && !searchQuery.trim() && (
        <div className="text-center py-8 sm:py-10 md:py-12">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
            <Search className="w-8 h-8 sm:w-10 sm:h-10 text-purple-500 dark:text-purple-400" />
          </div>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 font-medium">
            Start typing to search for students
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
            Enter a name or username to find opponents
          </p>
        </div>
      )}

      {/* Profiles Grid */}
      {!loading && filteredProfiles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredProfiles.map((profile, idx) => (
            <div
              key={profile.id}
              className="group bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-800/50 dark:to-slate-700/50 rounded-lg p-3 border border-gray-200 dark:border-slate-700/50 hover:border-purple-500/50 dark:hover:border-purple-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20 animate-[fadeIn_0.5s_ease-in-out]"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <div className="flex items-start gap-2.5 mb-2.5">
                {profile.profilePicture ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || "http://localhost:3000"}/${profile.profilePicture}`}
                    alt={profile.user?.fullname || profile.username}
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-purple-500/30"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg">
                    {(profile.user?.fullname || profile.username || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white truncate">
                    {profile.user?.fullname || profile.username || "Unknown User"}
                  </h3>
                  {profile.username && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">@{profile.username}</p>
                  )}
                </div>
              </div>

              {profile.bio && (
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2.5 line-clamp-2">{profile.bio}</p>
              )}

              <button
                onClick={() => handleChallenge(profile)}
                className="w-full px-3 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-bold rounded-lg transition-all duration-300 flex items-center justify-center gap-1.5 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/30"
              >
                <Swords className="w-3.5 h-3.5" />
                Challenge
              </button>
            </div>
          ))}
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #9333ea, #ec4899);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #7e22ce, #db2777);
        }
      `}</style>
    </div>
  )
}

export default SearchProfilesForChallenge
