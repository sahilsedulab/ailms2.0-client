import React, { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { achievementApi, type Achievement, type UserAchievement, type AchievementStats } from '../api/achievementApi';

interface StudentAchievementsProps {
  className?: string;
}

const StudentAchievements: React.FC<StudentAchievementsProps> = ({ className = '' }) => {
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [stats, setStats] = useState<AchievementStats | null>(null);
  const [progressData, setProgressData] = useState<{ [key: number]: { progress: number; currentValue: number; targetValue: number; isEarned: boolean } }>({});
  const [loading, setLoading] = useState(true);
  const [selectedRarity, setSelectedRarity] = useState<string>('all');

  useEffect(() => {
    fetchAchievementData();
  }, []);

  const fetchAchievementData = async () => {
    try {
      setLoading(true);
      const [userResponse, allResponse, statsResponse, progressResponse] = await Promise.all([
        achievementApi.getUserAchievements(),
        achievementApi.getAllAchievements(true), // Only active achievements
        achievementApi.getUserAchievementStats(),
        achievementApi.getUserAchievementProgress()
      ]);

      if (userResponse.success) {
        setUserAchievements(userResponse.data);
      }
      if (allResponse.success) {
        setAllAchievements(allResponse.data);
      }
      if (statsResponse.success) {
        setStats(statsResponse.data);
      }
      if (progressResponse.success) {
        // Convert progress array to object for easy lookup
        const progressMap: { [key: number]: { progress: number; currentValue: number; targetValue: number; isEarned: boolean } } = {};
        progressResponse.data.forEach((item: any) => {
          progressMap[item.achievementId] = {
            progress: item.progress,
            currentValue: item.currentValue,
            targetValue: item.targetValue,
            isEarned: item.isEarned
          };
        });
        setProgressData(progressMap);
      }
    } catch (error) {
      console.error('Error fetching achievement data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'from-gray-500 to-gray-600';
      case 'rare': return 'from-blue-500 to-blue-600';
      case 'epic': return 'from-purple-500 to-purple-600';
      case 'legendary': return 'from-yellow-500 to-orange-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getRarityBadgeColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'rare': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'epic': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'legendary': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const isAchievementEarned = (achievementId: number) => {
    return userAchievements.some(ua => ua.achievementId === achievementId);
  };

  const getProgressHint = (achievement: Achievement) => {
    if (isAchievementEarned(achievement.id)) return null;

    // Updated hints for engagement-focused achievements
    const hints: { [key: string]: string } = {
      // Post achievements
      'POST_CREATED': `Create ${achievement.conditionValue} posts to unlock`,
      'POST_LIKE_RECEIVED': `Get ${achievement.conditionValue} likes on your posts to unlock`,
      'POST_COMMENT_RECEIVED': `Get ${achievement.conditionValue} comments on your posts to unlock`,
      'POST_ENGAGEMENT_MILESTONE': `Reach ${achievement.conditionValue} total post engagements to unlock`,
      
      // Story achievements
      'STORY_CREATED': `Share ${achievement.conditionValue} stories to unlock`,
      'STORY_VIEW_RECEIVED': `Get ${achievement.conditionValue} views on your stories to unlock`,
      'STORY_LIKE_RECEIVED': `Get ${achievement.conditionValue} likes on your stories to unlock`,
      'STORY_ENGAGEMENT_MILESTONE': `Reach ${achievement.conditionValue} total story engagements to unlock`,
      
      // Challenge achievements
      'CHALLENGE_CREATED': `Create ${achievement.conditionValue} challenges to unlock`,
      'CHALLENGE_ACCEPTED': `Have ${achievement.conditionValue} challenges accepted to unlock`,
      'CHALLENGE_WON': `Win ${achievement.conditionValue} challenges to unlock`,
      'CHALLENGE_ENGAGEMENT_MILESTONE': `Reach ${achievement.conditionValue} challenge engagements to unlock`,
      
      // Game achievements
      'GAME_CREATED': `Create ${achievement.conditionValue} games to unlock`,
      'GAME_COMPLETED': `Complete ${achievement.conditionValue} games to unlock`,
      'CHAPTER_COMPLETED': `Complete ${achievement.conditionValue} chapters to unlock`,
      'BOSS_DEFEATED': `Defeat ${achievement.conditionValue} bosses to unlock`,
      'GAME_ENGAGEMENT_MILESTONE': `Reach ${achievement.conditionValue} game engagements to unlock`
    };

    return hints[achievement.triggerType] || `Complete the required action ${achievement.conditionValue} times`;
  };

  const getRealProgress = (achievement: Achievement) => {
    if (isAchievementEarned(achievement.id)) return 100;
    
    const progress = progressData[achievement.id];
    return progress ? progress.progress : 0;
  };

  const getCurrentValue = (achievement: Achievement) => {
    const progress = progressData[achievement.id];
    return progress ? progress.currentValue : 0;
  };

  const filteredAchievements = allAchievements.filter(achievement => {
    if (selectedRarity === 'all') return true;
    if (selectedRarity === 'earned') return isAchievementEarned(achievement.id);
    if (selectedRarity === 'locked') return !isAchievementEarned(achievement.id);
    return achievement.rarity === selectedRarity;
  });

  const rarityStats = stats?.byRarity || [];
  const totalEarned = userAchievements.length;
  const totalAvailable = allAchievements.length;
  const completionPercentage = totalAvailable > 0 ? (totalEarned / totalAvailable) * 100 : 0;

  if (loading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading achievements...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Achievements Header */}
      <div className="text-center space-y-4">
        <div className="w-24 h-24 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center mx-auto text-4xl shadow-2xl animate-bounce">
          🏆
        </div>
        <h2 className="text-3xl font-bold text-white">My Achievements</h2>
        <p className="text-gray-400 max-w-2xl mx-auto">
          Track your progress and unlock badges as you learn and grow!
        </p>
      </div>

      {/* Achievement Stats */}
      <div className="glass-effect rounded-2xl border border-white/10 p-6">
        <h3 className="text-xl font-bold text-white mb-6 text-center">Achievement Progress</h3>
        
        {/* Overall Progress */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-300">Overall Completion</span>
            <span className="text-white font-semibold">{totalEarned}/{totalAvailable}</span>
          </div>
          <Progress value={completionPercentage} className="h-3 bg-white/10" />
          <p className="text-xs text-gray-400 mt-1 text-center">
            {completionPercentage.toFixed(1)}% Complete
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-400">{stats?.totalPoints || 0}</div>
            <div className="text-sm text-gray-400">Total Points</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">{totalEarned}</div>
            <div className="text-sm text-gray-400">Badges Earned</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-400">{stats?.recentAchievements?.length || 0}</div>
            <div className="text-sm text-gray-400">Recent Badges</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">{totalAvailable - totalEarned}</div>
            <div className="text-sm text-gray-400">To Unlock</div>
          </div>
        </div>

        {/* Rarity Breakdown */}
        {rarityStats.length > 0 && (
          <div className="mt-6 pt-6 border-t border-white/10">
            <h4 className="text-lg font-semibold text-white mb-4 text-center">By Rarity</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {rarityStats.map((rarity) => (
                <div key={rarity.rarity} className="text-center">
                  <Badge className={getRarityBadgeColor(rarity.rarity)} variant="outline">
                    {rarity.rarity.charAt(0).toUpperCase() + rarity.rarity.slice(1)}
                  </Badge>
                  <div className="text-lg font-bold text-white mt-2">{rarity.count}</div>
                  <div className="text-xs text-gray-400">{rarity.totalPoints} pts</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 justify-center">
        {[
          { key: 'all', label: 'All Badges', count: allAchievements.length },
          { key: 'earned', label: 'Earned', count: totalEarned },
          { key: 'locked', label: 'Locked', count: totalAvailable - totalEarned },
          { key: 'common', label: 'Common', count: allAchievements.filter(a => a.rarity === 'common').length },
          { key: 'rare', label: 'Rare', count: allAchievements.filter(a => a.rarity === 'rare').length },
          { key: 'epic', label: 'Epic', count: allAchievements.filter(a => a.rarity === 'epic').length },
          { key: 'legendary', label: 'Legendary', count: allAchievements.filter(a => a.rarity === 'legendary').length },
        ].map((filter) => (
          <button
            key={filter.key}
            onClick={() => setSelectedRarity(filter.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              selectedRarity === filter.key
                ? 'bg-purple-600 text-white shadow-lg'
                : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            {filter.label} ({filter.count})
          </button>
        ))}
      </div>

      {/* Achievements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAchievements.map((achievement) => {
          const isEarned = isAchievementEarned(achievement.id);
          const progress = getRealProgress(achievement);
          const currentValue = getCurrentValue(achievement);
          const hint = getProgressHint(achievement);
          const userAchievement = userAchievements.find(ua => ua.achievementId === achievement.id);

          return (
            <Card
              key={achievement.id}
              className={`glass-effect border transition-all duration-300 hover:scale-105 ${
                isEarned 
                  ? 'border-yellow-500/50 shadow-lg shadow-yellow-500/20' 
                  : 'border-white/10 hover:border-purple-500/50'
              }`}
            >
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  {/* Achievement Icon */}
                  <div className="relative">
                    <div 
                      className={`w-20 h-20 bg-gradient-to-r ${getRarityColor(achievement.rarity)} rounded-full flex items-center justify-center mx-auto text-3xl shadow-lg transition-transform duration-300 ${
                        isEarned ? 'animate-pulse' : 'grayscale opacity-60'
                      } overflow-hidden`}
                    >
                      {achievement.icon ? (
                        achievement.icon.startsWith('http') || achievement.icon.startsWith('data:') ? (
                          <img 
                            src={achievement.icon} 
                            alt={achievement.title}
                            className="w-16 h-16 object-cover rounded-full"
                          />
                        ) : (
                          <div className="text-3xl">{achievement.icon}</div>
                        )
                      ) : (
                        <div className="text-3xl">🏆</div>
                      )}
                    </div>
                    {isEarned && (
                      <div className="absolute -top-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                        ✓
                      </div>
                    )}
                  </div>

                  {/* Achievement Info */}
                  <div>
                    <h4 className={`font-bold text-lg mb-2 ${isEarned ? 'text-yellow-400' : 'text-white'}`}>
                      {achievement.title}
                    </h4>
                    <p className="text-gray-400 text-sm mb-3">{achievement.description}</p>
                    
                    {/* Badges */}
                    <div className="flex justify-center gap-2 mb-3">
                      <Badge className={getRarityBadgeColor(achievement.rarity)} variant="outline">
                        {achievement.rarity.charAt(0).toUpperCase() + achievement.rarity.slice(1)}
                      </Badge>
                      <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                        {achievement.points} pts
                      </Badge>
                    </div>

                    {/* Progress or Earned Date */}
                    {isEarned ? (
                      <div className="space-y-2">
                        <div className="text-green-400 font-semibold text-sm">
                          ✨ Earned!
                        </div>
                        {userAchievement && (
                          <div className="text-xs text-gray-500">
                            {new Date(userAchievement.earnedAt).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* Progress Bar */}
                        <div className="w-full">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs text-gray-400">Progress</span>
                            <span className="text-xs text-gray-400">{currentValue}/{achievement.conditionValue} ({Math.floor(progress)}%)</span>
                          </div>
                          <Progress value={progress} className="h-2 bg-white/10" />
                        </div>
                        
                        {/* Hint */}
                        {hint && (
                          <p className="text-xs text-gray-500 italic">
                            💡 {hint}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredAchievements.length === 0 && (
        <Card className="glass-effect border-white/10">
          <CardContent className="p-12 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-white mb-2">No Achievements Found</h3>
            <p className="text-gray-400 mb-6">
              No achievements match your current filter. Try selecting a different category!
            </p>
            <button
              onClick={() => setSelectedRarity('all')}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-lg hover:from-purple-700 hover:to-cyan-700 transition-all duration-200"
            >
              Show All Achievements
            </button>
          </CardContent>
        </Card>
      )}

      {/* Recent Achievements */}
      {stats?.recentAchievements && stats.recentAchievements.length > 0 && (
        <Card className="glass-effect border-white/10">
          <CardContent className="p-6">
            <h3 className="text-xl font-bold text-white mb-4 text-center">Recent Achievements</h3>
            <div className="space-y-3">
              {stats.recentAchievements.slice(0, 3).map((userAchievement) => (
                <div
                  key={userAchievement.id}
                  className="flex items-center gap-4 p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className={`w-12 h-12 bg-gradient-to-r ${getRarityColor(userAchievement.achievement.rarity)} rounded-full flex items-center justify-center text-xl overflow-hidden`}>
                    {userAchievement.achievement.icon ? (
                      userAchievement.achievement.icon.startsWith('http') || userAchievement.achievement.icon.startsWith('data:') ? (
                        <img 
                          src={userAchievement.achievement.icon} 
                          alt={userAchievement.achievement.title}
                          className="w-10 h-10 object-cover rounded-full"
                        />
                      ) : (
                        <div className="text-xl">{userAchievement.achievement.icon}</div>
                      )
                    ) : (
                      <div className="text-xl">🏆</div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white font-semibold">{userAchievement.achievement.title}</h4>
                    <p className="text-gray-400 text-sm">{userAchievement.achievement.description}</p>
                  </div>
                  <div className="text-right">
                    <Badge className={getRarityBadgeColor(userAchievement.achievement.rarity)} variant="outline">
                      +{userAchievement.achievement.points} pts
                    </Badge>
                    <div className="text-xs text-gray-500 mt-1">
                      {new Date(userAchievement.earnedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StudentAchievements;