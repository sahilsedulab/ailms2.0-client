import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Badge } from '../../../components/ui/badge';
import { 
  achievementApi, 
  type Achievement, 
  type CreateAchievementData,
  ACHIEVEMENT_TRIGGERS,
  ACHIEVEMENT_CONDITIONS,
  ACHIEVEMENT_RARITIES
} from '../../../api/achievementApi';
import { FloatingParticles } from '../../../components/FloatingParticles';
import { formatNumber } from '@/utils/numberUtils';

interface AchievementFormData extends CreateAchievementData {
  id?: number;
}

const AchievementManagement: React.FC = () => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null);
  const [formData, setFormData] = useState<AchievementFormData>({
    title: '',
    description: '',
    icon: '',
    triggerType: '',
    conditionType: '',
    conditionValue: 1,
    points: 10,
    rarity: 'common',
    meta: {}
  });
  const [stats, setStats] = useState<any>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [iconPreview, setIconPreview] = useState<string>('');
  const [iconFile, setIconFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchAchievements();
    fetchStats();
  }, []);

  const fetchAchievements = async () => {
    try {
      setLoading(true);
      const response = await achievementApi.getAllAchievements();
      if (response.success) {
        setAchievements(response.data);
      }
    } catch (error) {
      console.error('Error fetching achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await achievementApi.getAchievementStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let response;
      if (editingAchievement) {
        response = await achievementApi.updateAchievement(editingAchievement.id, formData, iconFile || undefined);
      } else {
        response = await achievementApi.createAchievement(formData, iconFile || undefined);
      }

      if (response.success) {
        await fetchAchievements();
        await fetchStats();
        resetForm();
      } else {
        alert(response.message || 'Error saving achievement');
      }
    } catch (error) {
      console.error('Error saving achievement:', error);
      alert('Error saving achievement');
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      const response = await achievementApi.toggleAchievementActive(id);
      if (response.success) {
        await fetchAchievements();
        await fetchStats();
      }
    } catch (error) {
      console.error('Error toggling achievement:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this achievement?')) {
      try {
        const response = await achievementApi.deleteAchievement(id);
        if (response.success) {
          await fetchAchievements();
          await fetchStats();
        }
      } catch (error) {
        console.error('Error deleting achievement:', error);
      }
    }
  };

  const handleEdit = (achievement: Achievement) => {
    setEditingAchievement(achievement);
    setFormData({
      title: achievement.title,
      description: achievement.description,
      icon: achievement.icon || '',
      triggerType: achievement.triggerType,
      conditionType: achievement.conditionType,
      conditionValue: achievement.conditionValue,
      points: achievement.points,
      rarity: achievement.rarity,
      meta: achievement.meta || {}
    });
    
    // Set icon preview if it's an image URL
    if (achievement.icon && (achievement.icon.startsWith('http') || achievement.icon.startsWith('data:'))) {
      setIconPreview(achievement.icon);
    } else {
      setIconPreview('');
    }
    setIconFile(null);
    
    setShowCreateForm(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      icon: '',
      triggerType: '',
      conditionType: '',
      conditionValue: 1,
      points: 10,
      rarity: 'common',
      meta: {}
    });
    setEditingAchievement(null);
    setShowCreateForm(false);
    setIconPreview('');
    setIconFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };



  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      
      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert('Image size should be less than 2MB');
        return;
      }
      
      setIconFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setIconPreview(result);
      };
      reader.readAsDataURL(file);
      
      // Clear the icon field since we're using file upload
      setFormData(prev => ({ ...prev, icon: '' }));
    }
  };

  const handleRemoveImage = () => {
    setIconFile(null);
    setIconPreview('');
    setFormData(prev => ({ ...prev, icon: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setIconPreview('');
    setIconFile(null);
    setFormData(prev => ({ ...prev, icon: emoji }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const filteredAchievements = achievements.filter(achievement => {
    if (filter === 'active') return achievement.isActive;
    if (filter === 'inactive') return !achievement.isActive;
    return true;
  });

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'rare': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'epic': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'legendary': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getTargetValueLabel = (condition: string) => {
    const labels: { [key: string]: string } = {
      'COUNT': 'number of times',
      'FIRST_TIME': 'should be 1',
      'STREAK': 'consecutive days',
      'UNIQUE_COUNT': 'unique items',
      'ACCURACY': 'percentage %',
      'THRESHOLD': 'threshold value'
    };
    
    return labels[condition] || 'value';
  };

  const getConditionDescription = (condition: string) => {
    const descriptions: { [key: string]: string } = {
      'COUNT': 'Achievement unlocks when the action is performed a specific number of times.',
      'FIRST_TIME': 'Achievement unlocks the first time the action is performed (target value should be 1).'
    };
    
    return descriptions[condition] || 'Condition for unlocking this achievement.';
  };

  const getTriggerDescription = (trigger: string) => {
    const descriptions: { [key: string]: string } = {
      // Post achievements
      'POST_CREATED': 'Triggered when a student creates a new post. Focuses on content creation.',
      'POST_LIKE_RECEIVED': 'Triggered when a student\'s post receives likes from others. Measures engagement received.',
      'POST_COMMENT_RECEIVED': 'Triggered when a student\'s post receives comments from others. Measures engagement received.',
      
      // Story achievements
      'STORY_CREATED': 'Triggered when a student creates a new story. Focuses on content creation.',
      'STORY_VIEW_RECEIVED': 'Triggered when a student\'s story receives views from others. Measures engagement received.',
      'STORY_LIKE_RECEIVED': 'Triggered when a student\'s story receives likes from others. Measures engagement received.',
      
      // Challenge achievements
      'CHALLENGE_CREATED': 'Triggered when a student creates a new challenge. Focuses on content creation.',
      'CHALLENGE_ACCEPTED': 'Triggered when a student accepts challenges from others. Measures participation.',
      'CHALLENGE_WON': 'Triggered when a student wins challenges they participate in. Measures performance.',
      
      // Game achievements
      'GAME_CREATED': 'Triggered when a student creates a new game or quest. Focuses on content creation.',
      'GAME_COMPLETED': 'Triggered when a student completes games or quests. Measures progress.',
      'CHAPTER_COMPLETED': 'Triggered when a student completes game chapters. Measures learning progress.',
      'BOSS_DEFEATED': 'Triggered when a student defeats boss encounters in games. Measures achievement.'
    };
    
    return descriptions[trigger] || 'Achievement trigger for student activities.';
  };

  const getTriggerLabel = (trigger: string) => {
    const triggerLabels: { [key: string]: string } = {
      // Post achievements
      'POST_CREATED': 'Post Created',
      'POST_LIKE_RECEIVED': 'Post Likes Received',
      'POST_COMMENT_RECEIVED': 'Post Comments Received',
      
      // Story achievements
      'STORY_CREATED': 'Story Created',
      'STORY_VIEW_RECEIVED': 'Story Views Received',
      'STORY_LIKE_RECEIVED': 'Story Likes Received',
      
      // Challenge achievements
      'CHALLENGE_CREATED': 'Challenge Created',
      'CHALLENGE_ACCEPTED': 'Challenge Accepted',
      'CHALLENGE_WON': 'Challenge Won',
      
      // Game achievements
      'GAME_CREATED': 'Game Created',
      'GAME_COMPLETED': 'Game Completed',
      'CHAPTER_COMPLETED': 'Chapter Completed',
      'BOSS_DEFEATED': 'Boss Defeated'
    };
    
    return triggerLabels[trigger] || trigger.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  };

  const getConditionLabel = (condition: string) => {
    const conditionLabels: { [key: string]: string } = {
      'COUNT': 'Reach Count',
      'FIRST_TIME': 'First Time Achievement'
    };
    
    return conditionLabels[condition] || condition.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="relative min-h-screen p-4 md:p-6">
        <FloatingParticles />
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading achievements...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen p-4 md:p-6">
      <FloatingParticles />
      
      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold gradient-text mb-2">Achievement Management</h1>
          <p className="text-gray-400">Create and manage student achievements and badges</p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="glass-effect border-white/10">
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-purple-400">{formatNumber(stats.achievements.total)}</div>
                <div className="text-sm text-gray-400">Total Achievements</div>
              </CardContent>
            </Card>
            <Card className="glass-effect border-white/10">
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-green-400">{formatNumber(stats.achievements.active)}</div>
                <div className="text-sm text-gray-400">Active Achievements</div>
              </CardContent>
            </Card>
            <Card className="glass-effect border-white/10">
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-blue-400">{formatNumber(stats.topUsers.length)}</div>
                <div className="text-sm text-gray-400">Active Users</div>
              </CardContent>
            </Card>
            <Card className="glass-effect border-white/10">
              <CardContent className="p-6 text-center">
                <div className="text-3xl font-bold text-yellow-400">{formatNumber(stats.mostEarned.length)}</div>
                <div className="text-sm text-gray-400">Popular Badges</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div className="flex gap-2">
            <Button
              onClick={() => setShowCreateForm(true)}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create Achievement
            </Button>
          </div>
          
          <div className="flex gap-2">
            {(['all', 'active', 'inactive'] as const).map((filterType) => (
              <Button
                key={filterType}
                variant={filter === filterType ? "default" : "outline"}
                onClick={() => setFilter(filterType)}
                className={filter === filterType ? "bg-purple-600 hover:bg-purple-700" : ""}
              >
                {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Create/Edit Form */}
        {showCreateForm && (
          <Card className="glass-effect border-white/10">
            <CardHeader>
              <CardTitle className="text-white">
                {editingAchievement ? 'Edit Achievement' : 'Create New Achievement'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-6 p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                <h4 className="text-purple-400 font-semibold mb-2">💡 Achievement System Guide</h4>
                <p className="text-gray-300 text-sm">
                  Our achievement system focuses on <strong>content creation</strong> and <strong>engagement received</strong>. 
                  Students earn badges for creating content (posts, stories, challenges, games) and for the engagement 
                  their content receives from others (likes, comments, views, participation).
                </p>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="title" className="text-gray-300">Title *</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        className="bg-white/5 border-white/10 text-white"
                        placeholder="Achievement title"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="description" className="text-gray-300">Description *</Label>
                      <textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Achievement description"
                        rows={3}
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="icon" className="text-gray-300">Achievement Icon</Label>
                      <div className="space-y-4">
                        {/* Icon Preview */}
                        <div className="flex items-center justify-center w-full">
                          <div className="w-24 h-24 bg-white/5 border-2 border-dashed border-white/20 rounded-xl flex items-center justify-center overflow-hidden">
                            {iconPreview ? (
                              <img 
                                src={iconPreview} 
                                alt="Icon preview" 
                                className="w-20 h-20 object-cover rounded-lg"
                                onError={(e) => {
                                  console.error('Failed to load image preview');
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : formData.icon && !formData.icon.startsWith('http') && !formData.icon.startsWith('data:') ? (
                              <div className="text-4xl">{formData.icon}</div>
                            ) : (
                              <div className="text-gray-400 text-center">
                                <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <div className="text-xs">No icon selected</div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Upload Options */}
                        <div className="space-y-3">
                          {/* Image Upload */}
                          <div>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleImageUpload}
                              className="hidden"
                              id="icon-upload"
                            />
                            <label
                              htmlFor="icon-upload"
                              className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg cursor-pointer transition-colors flex items-center justify-center gap-2"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                              </svg>
                              Upload Image
                            </label>
                          </div>

                          {/* Emoji Quick Select */}
                          <div>
                            <div className="text-sm text-gray-400 mb-2">Or choose an emoji:</div>
                            <div className="flex flex-wrap gap-2">
                              {['🏆', '🎯', '⭐', '💎', '🔥', '⚡', '🎉', '🚀', '💯', '👑', '🎖️', '🥇'].map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleEmojiSelect(emoji)}
                                  className={`w-10 h-10 text-xl hover:bg-white/10 rounded-lg transition-colors ${
                                    formData.icon === emoji ? 'bg-purple-600' : 'bg-white/5'
                                  }`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Manual Input */}
                          <div>
                            <div className="text-sm text-gray-400 mb-2">Or enter emoji/URL manually:</div>
                            <div className="flex gap-2">
                              <Input
                                value={formData.icon}
                                onChange={(e) => setFormData(prev => ({ ...prev, icon: e.target.value }))}
                                className="bg-white/5 border-white/10 text-white flex-1"
                                placeholder="🏆 or https://..."
                              />
                              {(iconPreview || iconFile) && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={handleRemoveImage}
                                  className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                                >
                                  Clear
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Configuration */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="triggerType" className="text-gray-300">Trigger Type *</Label>
                      <select
                        id="triggerType"
                        value={formData.triggerType}
                        onChange={(e) => setFormData(prev => ({ ...prev, triggerType: e.target.value }))}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                      >
                        <option value="">Select trigger...</option>
                        {Object.entries(ACHIEVEMENT_TRIGGERS).map(([key, value]) => (
                          <option key={key} value={value} className="bg-gray-800">
                            {getTriggerLabel(value)}
                          </option>
                        ))}
                      </select>
                      {formData.triggerType && (
                        <div className="mt-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-md">
                          <p className="text-blue-400 text-sm">
                            {getTriggerDescription(formData.triggerType)}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div>
                      <Label htmlFor="conditionType" className="text-gray-300">Condition Type *</Label>
                      <select
                        id="conditionType"
                        value={formData.conditionType}
                        onChange={(e) => setFormData(prev => ({ ...prev, conditionType: e.target.value }))}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                      >
                        <option value="">Select condition...</option>
                        {Object.entries(ACHIEVEMENT_CONDITIONS).map(([key, value]) => (
                          <option key={key} value={value} className="bg-gray-800">
                            {getConditionLabel(value)}
                          </option>
                        ))}
                      </select>
                      {formData.conditionType && (
                        <div className="mt-2 p-3 bg-green-500/10 border border-green-500/20 rounded-md">
                          <p className="text-green-400 text-sm">
                            {getConditionDescription(formData.conditionType)}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="conditionValue" className="text-gray-300">
                          Target Value * 
                          {formData.conditionType && (
                            <span className="text-gray-500 text-xs ml-1">
                              ({getTargetValueLabel(formData.conditionType)})
                            </span>
                          )}
                        </Label>
                        <Input
                          id="conditionValue"
                          type="number"
                          min="1"
                          value={formData.conditionValue}
                          onChange={(e) => setFormData(prev => ({ ...prev, conditionValue: parseInt(e.target.value) }))}
                          className="bg-white/5 border-white/10 text-white"
                          required
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="points" className="text-gray-300">Points</Label>
                        <Input
                          id="points"
                          type="number"
                          min="1"
                          value={formData.points}
                          onChange={(e) => setFormData(prev => ({ ...prev, points: parseInt(e.target.value) }))}
                          className="bg-white/5 border-white/10 text-white"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="rarity" className="text-gray-300">Rarity</Label>
                      <select
                        id="rarity"
                        value={formData.rarity}
                        onChange={(e) => setFormData(prev => ({ ...prev, rarity: e.target.value }))}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        {Object.entries(ACHIEVEMENT_RARITIES).map(([key, value]) => (
                          <option key={key} value={value} className="bg-gray-800">
                            {key.charAt(0) + key.slice(1).toLowerCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex gap-4 pt-6 border-t border-white/10">
                  <Button
                    type="submit"
                    className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                  >
                    {editingAchievement ? 'Update Achievement' : 'Create Achievement'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="border-white/20 text-gray-300 hover:bg-white/10"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Achievements List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredAchievements.map((achievement) => (
            <Card key={achievement.id} className="glass-effect border-white/10 hover:border-purple-500/50 transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      {achievement.icon ? (
                        achievement.icon.startsWith('http') || achievement.icon.startsWith('data:') ? (
                          <img 
                            src={achievement.icon} 
                            alt={achievement.title}
                            className="w-10 h-10 object-cover rounded-md"
                          />
                        ) : (
                          <div className="text-2xl">{achievement.icon}</div>
                        )
                      ) : (
                        <div className="text-2xl">🏆</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-white font-semibold truncate">{achievement.title}</h3>
                      <p className="text-gray-400 text-sm line-clamp-2">{achievement.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge className={getRarityColor(achievement.rarity)}>
                      {achievement.rarity}
                    </Badge>
                    <Badge variant={achievement.isActive ? "default" : "secondary"}>
                      {achievement.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
                
                  <div className="space-y-2 text-sm text-gray-400 mb-4">
                    <div>Trigger: {getTriggerLabel(achievement.triggerType)}</div>
                    <div>Condition: {getConditionLabel(achievement.conditionType)} ({achievement.conditionValue})</div>
                    <div>Points: {achievement.points}</div>
                  </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(achievement)}
                    className="border-white/20 text-gray-300 hover:bg-white/10"
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleActive(achievement.id)}
                    className={achievement.isActive ? "border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10" : "border-green-500/50 text-green-400 hover:bg-green-500/10"}
                  >
                    {achievement.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(achievement.id)}
                    className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredAchievements.length === 0 && (
          <Card className="glass-effect border-white/10">
            <CardContent className="p-12 text-center">
              <div className="text-6xl mb-4">🏆</div>
              <h3 className="text-xl font-semibold text-white mb-2">No Achievements Found</h3>
              <p className="text-gray-400 mb-6">
                {filter === 'all' 
                  ? 'Create your first achievement to get started!' 
                  : `No ${filter} achievements found. Try changing the filter.`}
              </p>
              {filter === 'all' && (
                <Button
                  onClick={() => setShowCreateForm(true)}
                  className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                >
                  Create First Achievement
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AchievementManagement;