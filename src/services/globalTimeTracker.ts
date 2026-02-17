// src/services/globalTimeTracker.ts
import { getAccessToken } from "../api/authApi";
import { type TimeSpent } from "../utils/studentTimeSpent";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface ActiveTracking {
  feature: string;
  path: string;
  timerId: number;
  intervalId: number;
  startTime: number;
  timeSpent: number;
  lastSaveTime: number;
}

export class GlobalTimeTracker {
  private static instance: GlobalTimeTracker;
  private activeTracking: ActiveTracking | null = null;
  private listeners: Set<(timeSpent: number, feature: string | null) => void> = new Set();

  private constructor() {}

  public static getInstance(): GlobalTimeTracker {
    if (!GlobalTimeTracker.instance) {
      GlobalTimeTracker.instance = new GlobalTimeTracker();
    }
    return GlobalTimeTracker.instance;
  }

  // Subscribe to time updates
  public subscribe(callback: (timeSpent: number, feature: string | null) => void): () => void {
    this.listeners.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.listeners.delete(callback);
    };
  }

  // Notify all listeners
  private notifyListeners(): void {
    const timeSpent = this.activeTracking?.timeSpent || 0;
    const feature = this.activeTracking?.feature || null;
    
    this.listeners.forEach(callback => {
      callback(timeSpent, feature);
    });
  }

  // Start tracking a feature
  public startTracking(feature: string, expectedPath: string): void {
    // Stop any existing tracking first
    this.stopTracking();

    console.log(`🚀 Starting tracking: ${feature} on ${expectedPath}`);

    const startTime = Date.now();
    
    // Timer to increment local counter every second
    const timerId = setInterval(() => {
      // Check if current path matches expected path
      if (window.location.pathname !== expectedPath) {
        console.log(`❌ Path mismatch. Expected: ${expectedPath}, Current: ${window.location.pathname}`);
        this.stopTracking();
        return;
      }

      if (this.activeTracking) {
        this.activeTracking.timeSpent += 1;
        this.notifyListeners();
        
        // Debug log every 10 seconds
        if (this.activeTracking.timeSpent % 10 === 0) {
          console.log(`⏱️ Time tracking: ${this.activeTracking.feature} - ${this.activeTracking.timeSpent}s`);
        }
      }
    }, 1000);

    // Interval to save time to server every 15 seconds
    const intervalId = setInterval(async () => {
      // Check if current path matches expected path
      if (window.location.pathname !== expectedPath) {
        console.log(`❌ Path mismatch during save. Expected: ${expectedPath}, Current: ${window.location.pathname}`);
        this.stopTracking();
        return;
      }

      if (this.activeTracking) {
        const currentTime = Date.now();
        const timeSinceLastSave = Math.floor((currentTime - this.activeTracking.lastSaveTime) / 1000);
        
        // Only save the time elapsed since last save, not the total accumulated time
        const timeData = {
          feature: this.activeTracking.feature,
          type: "single",
          period: "daily",
          seconds: timeSinceLastSave, // Save only the incremental time
        };

        console.log(`💾 Saving ${timeSinceLastSave}s for ${this.activeTracking.feature}`);
        
        const result = await this.saveTimeSpent("POST", "/save", timeData);
        if (result.success) {
          this.activeTracking.lastSaveTime = currentTime;
          console.log(`✅ Successfully saved ${timeSinceLastSave}s`);
        } else {
          console.error(`❌ Failed to save time:`, result.message);
        }
      }
    }, 15000);

    this.activeTracking = {
      feature,
      path: expectedPath,
      timerId,
      intervalId,
      startTime,
      timeSpent: 0,
      lastSaveTime: startTime
    };

    this.notifyListeners();
  }

  // Stop current tracking
  public stopTracking(): void {
    if (this.activeTracking) {
      clearInterval(this.activeTracking.timerId);
      clearInterval(this.activeTracking.intervalId);
      
      console.log(`🛑 Stopped tracking: ${this.activeTracking.feature} after ${this.activeTracking.timeSpent}s`);
      
      // Save any remaining time before stopping
      const currentTime = Date.now();
      const timeSinceLastSave = Math.floor((currentTime - this.activeTracking.lastSaveTime) / 1000);
      
      if (timeSinceLastSave > 0) {
        const timeData = {
          feature: this.activeTracking.feature,
          type: "single",
          period: "daily",
          seconds: timeSinceLastSave,
        };
        
        console.log(`💾 Final save: ${timeSinceLastSave}s for ${this.activeTracking.feature}`);
        this.saveTimeSpent("POST", "/save", timeData);
      }
      
      this.activeTracking = null;
      this.notifyListeners();
    }
  }

  // Get current tracking info
  public getCurrentTracking(): { feature: string; timeSpent: number; path: string } | null {
    if (!this.activeTracking) return null;
    
    return {
      feature: this.activeTracking.feature,
      timeSpent: this.activeTracking.timeSpent,
      path: this.activeTracking.path
    };
  }

  // Check if currently tracking
  public isTracking(): boolean {
    return this.activeTracking !== null;
  }

  // Get current time spent
  public getCurrentTimeSpent(): number {
    return this.activeTracking?.timeSpent || 0;
  }

  // Get current feature
  public getCurrentFeature(): string | null {
    return this.activeTracking?.feature || null;
  }

  // Save time spent (reusing your existing logic)
  private async saveTimeSpent(methodType: string, path: string, data: Partial<TimeSpent>) {
    try {
      const token = getAccessToken();
      if (!token) return { success: false, error: 'Not authenticated. Please login.' };

      const response = await fetch(`${API_BASE_URL}/api/time-track${path}`, {
        method: methodType,
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const { message, data: responseData } = result;

      return {
        success: true,
        data: responseData,
        message: message || "Time saved successfully",
      };
    } catch (error: any) {
      console.error('❌ Error saving time:', error);
      return {
        success: false,
        data: null,
        message: `Something went wrong while saving time: ${error.message}`,
      };
    }
  }

  // Cleanup method
  public cleanup(): void {
    this.stopTracking();
    this.listeners.clear();
  }
}

// Export singleton instance
export const globalTimeTracker = GlobalTimeTracker.getInstance();