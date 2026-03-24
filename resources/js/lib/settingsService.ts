import api from './axios';

export interface AppSettings {
  id: number;
  currency: string;
  currency_symbol: string;
  date_format: string;
  time_format: '12' | '24'; // '12' for 12-hour format, '24' for 24-hour format
  timezone: string;
  created_at?: string;
  updated_at?: string;
}

export interface SettingsResponse {
  success: boolean;
  data?: AppSettings;
  message?: string;
}

class SettingsService {
  private cachedSettings: AppSettings | null = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds

  /**
   * Get application settings with caching
   */
  async getSettings(forceRefresh: boolean = false): Promise<AppSettings> {
    const now = Date.now();

    // Return cached settings if still valid and not forcing refresh
    if (
      !forceRefresh &&
      this.cachedSettings &&
      (now - this.cacheTimestamp) < this.CACHE_DURATION
    ) {
      return this.cachedSettings;
    }

    try {
      const response = await api.get<SettingsResponse>('/settings');
      if (response.data.success && response.data.data) {
        this.cachedSettings = response.data.data;
        this.cacheTimestamp = now;
        return this.cachedSettings;
      }

      // Fallback to default if API fails
      return this.getDefaultSettings();
    } catch (error: any) {
      // Handle 401 gracefully (user not authenticated) - use defaults
      if (error.response?.status === 401) {
        // Silently use defaults for unauthenticated users
        return this.getDefaultSettings();
      }
      console.warn('Failed to fetch settings, using defaults:', error);
      return this.getDefaultSettings();
    }
  }

  /**
   * Get default settings
   */
  private getDefaultSettings(): AppSettings {
    return {
      id: 0,
      currency: 'MMK',
      currency_symbol: 'K',
      date_format: 'Y-m-d',
      time_format: '24', // Default to 24-hour format
      timezone: 'Asia/Yangon',
    };
  }

  /**
   * Update application settings
   */
  async updateSettings(settings: Partial<AppSettings>): Promise<SettingsResponse> {
    try {
      const response = await api.put<SettingsResponse>('/settings', settings);

      // Clear cache on successful update
      if (response.data.success && response.data.data) {
        this.cachedSettings = response.data.data;
        this.cacheTimestamp = Date.now();
      }

      return response.data;
    } catch (error: any) {
      throw error.response?.data || {
        success: false,
        message: 'Failed to update settings',
      };
    }
  }

  /**
   * Clear settings cache
   */
  clearCache(): void {
    this.cachedSettings = null;
    this.cacheTimestamp = 0;
  }

  /**
   * Get cached currency (synchronous, for immediate use)
   */
  getCachedCurrency(): string {
    return this.cachedSettings?.currency || 'MMK';
  }
}

export default new SettingsService();
