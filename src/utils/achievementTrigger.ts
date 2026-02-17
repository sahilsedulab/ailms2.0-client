/**
 * Achievement Trigger Utility
 * 
 * This utility provides a clean way to trigger achievement events from business logic.
 * It only sends trigger events - the backend handles all achievement logic.
 */

import { achievementApi, ACHIEVEMENT_TRIGGERS } from '../api/achievementApi';

export interface AchievementEventMetadata {
  // Post-related metadata
  postId?: string;
  
  // Challenge-related metadata
  challengeId?: string;
  score?: number;
  subject?: string;
  opponentId?: string;
  
  // Story-related metadata
  storyId?: string;
  
  // Game-related metadata
  gameId?: string;
  chapterId?: string;
  bossId?: string;
  gameType?: string;
  
  // Generic metadata
  [key: string]: any;
}

/**
 * Trigger achievement events for different user actions
 */
export class AchievementTrigger {
  
  /**
   * Trigger post-related achievement events
   */
  static async triggerPostEvent(
    trigger: keyof typeof ACHIEVEMENT_TRIGGERS,
    metadata: AchievementEventMetadata = {}
  ): Promise<void> {
    try {
      await achievementApi.testAchievementTrigger(
        ACHIEVEMENT_TRIGGERS[trigger],
        metadata
      );
    } catch (error) {
      console.error(`Failed to trigger ${trigger} achievement:`, error);
    }
  }

  /**
   * Trigger challenge-related achievement events
   */
  static async triggerChallengeEvent(
    trigger: keyof typeof ACHIEVEMENT_TRIGGERS,
    metadata: AchievementEventMetadata = {}
  ): Promise<void> {
    try {
      await achievementApi.testAchievementTrigger(
        ACHIEVEMENT_TRIGGERS[trigger],
        metadata
      );
    } catch (error) {
      console.error(`Failed to trigger ${trigger} achievement:`, error);
    }
  }

  /**
   * Trigger story-related achievement events
   */
  static async triggerStoryEvent(
    trigger: keyof typeof ACHIEVEMENT_TRIGGERS,
    metadata: AchievementEventMetadata = {}
  ): Promise<void> {
    try {
      await achievementApi.testAchievementTrigger(
        ACHIEVEMENT_TRIGGERS[trigger],
        metadata
      );
    } catch (error) {
      console.error(`Failed to trigger ${trigger} achievement:`, error);
    }
  }

  /**
   * Trigger game-related achievement events
   */
  static async triggerGameEvent(
    trigger: keyof typeof ACHIEVEMENT_TRIGGERS,
    metadata: AchievementEventMetadata = {}
  ): Promise<void> {
    try {
      await achievementApi.testAchievementTrigger(
        ACHIEVEMENT_TRIGGERS[trigger],
        metadata
      );
    } catch (error) {
      console.error(`Failed to trigger ${trigger} achievement:`, error);
    }
  }

  /**
   * Generic method to trigger any achievement event
   */
  static async triggerEvent(
    trigger: keyof typeof ACHIEVEMENT_TRIGGERS,
    metadata: AchievementEventMetadata = {}
  ): Promise<void> {
    try {
      await achievementApi.testAchievementTrigger(
        ACHIEVEMENT_TRIGGERS[trigger],
        metadata
      );
    } catch (error) {
      console.error(`Failed to trigger ${trigger} achievement:`, error);
    }
  }
}

/**
 * Convenience functions for common achievement triggers
 */

// Post-related triggers
export const triggerPostCreated = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerPostEvent('POST_CREATED', metadata);

export const triggerPostLikeReceived = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerPostEvent('POST_LIKE_RECEIVED', metadata);

export const triggerPostCommentReceived = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerPostEvent('POST_COMMENT_RECEIVED', metadata);

// Challenge-related triggers
export const triggerChallengeCreated = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerChallengeEvent('CHALLENGE_CREATED', metadata);

export const triggerChallengeAccepted = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerChallengeEvent('CHALLENGE_ACCEPTED', metadata);

export const triggerChallengeWon = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerChallengeEvent('CHALLENGE_WON', metadata);

// Story-related triggers
export const triggerStoryCreated = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerStoryEvent('STORY_CREATED', metadata);

export const triggerStoryViewReceived = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerStoryEvent('STORY_VIEW_RECEIVED', metadata);

export const triggerStoryLikeReceived = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerStoryEvent('STORY_LIKE_RECEIVED', metadata);

// Game-related triggers
export const triggerGameCreated = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerGameEvent('GAME_CREATED', metadata);

export const triggerChapterCompleted = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerGameEvent('CHAPTER_COMPLETED', metadata);

export const triggerBossDefeated = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerGameEvent('BOSS_DEFEATED', metadata);

export const triggerGameCompleted = (metadata: AchievementEventMetadata) => 
  AchievementTrigger.triggerGameEvent('GAME_COMPLETED', metadata);

export default AchievementTrigger;