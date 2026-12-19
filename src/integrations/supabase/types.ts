export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          username: string | null;
          avatar_url: string | null;
          headline: string | null;
          bio: string | null;
          location: string | null;
          website: string | null;
          github: string | null;
          linkedin: string | null;
          last_seen_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          username?: string | null;
          avatar_url?: string | null;
          headline?: string | null;
          bio?: string | null;
          location?: string | null;
          website?: string | null;
          github?: string | null;
          linkedin?: string | null;
          last_seen_at?: string;
        };
        Update: {
          display_name?: string | null;
          username?: string | null;
          avatar_url?: string | null;
          headline?: string | null;
          bio?: string | null;
          location?: string | null;
          website?: string | null;
          github?: string | null;
          linkedin?: string | null;
          last_seen_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          category: string;
          priority: string;
          status: string;
          due_date: string | null;
          is_daily: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          category?: string;
          priority?: string;
          status?: string;
          due_date?: string | null;
          is_daily?: boolean;
        };
        Update: {
          title?: string;
          description?: string | null;
          category?: string;
          priority?: string;
          status?: string;
          due_date?: string | null;
          is_daily?: boolean;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          user_id: string;
          theme: string;
          display_name: string | null;
          email_notif: boolean;
          daily_reminder: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: string;
          display_name?: string | null;
          email_notif?: boolean;
          daily_reminder?: boolean;
        };
        Update: {
          theme?: string;
          display_name?: string | null;
          email_notif?: boolean;
          daily_reminder?: boolean;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          theme: string;
          email_notif: boolean;
          daily_reminder: boolean;
          quiz_reminders: boolean;
          streak_reminders: boolean;
          friend_notif: boolean;
          achievement_notif: boolean;
          is_portfolio_public: boolean;
          allow_friend_requests: boolean;
          show_achievements: boolean;
          show_quiz_stats: boolean;
          show_activity_feed: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: string;
          email_notif?: boolean;
          daily_reminder?: boolean;
          quiz_reminders?: boolean;
          streak_reminders?: boolean;
          friend_notif?: boolean;
          achievement_notif?: boolean;
          is_portfolio_public?: boolean;
          allow_friend_requests?: boolean;
          show_achievements?: boolean;
          show_quiz_stats?: boolean;
          show_activity_feed?: boolean;
        };
        Update: {
          theme?: string;
          email_notif?: boolean;
          daily_reminder?: boolean;
          quiz_reminders?: boolean;
          streak_reminders?: boolean;
          friend_notif?: boolean;
          achievement_notif?: boolean;
          is_portfolio_public?: boolean;
          allow_friend_requests?: boolean;
          show_achievements?: boolean;
          show_quiz_stats?: boolean;
          show_activity_feed?: boolean;
        };
        Relationships: [];
      };
      streaks: {
        Row: { user_id: string; days: string[]; updated_at: string };
        Insert: { user_id: string; days?: string[] };
        Update: { days?: string[] };
        Relationships: [];
      };
      portfolio: {
        Row: {
          user_id: string;
          name: string | null;
          title: string | null;
          bio: string | null;
          location: string | null;
          website: string | null;
          github: string | null;
          linkedin: string | null;
          skills: Json;
          experience: Json;
          projects: Json;
          achievements: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          name?: string | null;
          title?: string | null;
          bio?: string | null;
          location?: string | null;
          website?: string | null;
          github?: string | null;
          linkedin?: string | null;
          skills?: Json;
          experience?: Json;
          projects?: Json;
          achievements?: Json;
        };
        Update: {
          name?: string | null;
          title?: string | null;
          bio?: string | null;
          location?: string | null;
          website?: string | null;
          github?: string | null;
          linkedin?: string | null;
          skills?: Json;
          experience?: Json;
          projects?: Json;
          achievements?: Json;
        };
        Relationships: [];
      };
      skills: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          level: number;
          sort_order: number;
          created_at?: string;
          updated_at?: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category?: string;
          level?: number;
          sort_order?: number;
        };
        Update: {
          name?: string;
          category?: string;
          level?: number;
          sort_order?: number;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          tech_stack: string[];
          image_url: string | null;
          github_url: string | null;
          live_url: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string;
          tech_stack?: string[];
          image_url?: string | null;
          github_url?: string | null;
          live_url?: string | null;
          status?: string;
        };
        Update: {
          title?: string;
          description?: string;
          tech_stack?: string[];
          image_url?: string | null;
          github_url?: string | null;
          live_url?: string | null;
          status?: string;
        };
        Relationships: [];
      };
      experiences: {
        Row: {
          id: string;
          user_id: string;
          entry_type: string;
          company: string;
          position: string;
          duration: string;
          start_date: string | null;
          end_date: string | null;
          is_current: boolean;
          description: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          entry_type?: string;
          company: string;
          position: string;
          duration?: string;
          start_date?: string | null;
          end_date?: string | null;
          is_current?: boolean;
          description?: string;
        };
        Update: {
          entry_type?: string;
          company?: string;
          position?: string;
          duration?: string;
          start_date?: string | null;
          end_date?: string | null;
          is_current?: boolean;
          description?: string;
        };
        Relationships: [];
      };
      user_achievements: {
        Row: {
          id: string;
          user_id: string;
          achievement_id: string;
          title: string;
          description: string;
          unlocked_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          achievement_id: string;
          title: string;
          description?: string;
          unlocked_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
        };
        Relationships: [];
      };
      quiz_questions: {
        Row: {
          id: string;
          category: string;
          subcategory: string;
          difficulty: string;
          question: string;
          options: Json;
          correct_index: number;
          explanation: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          category: string;
          subcategory?: string;
          difficulty?: string;
          question: string;
          options: Json;
          correct_index: number;
          explanation?: string;
          created_by?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      quiz_attempts: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          subcategory: string | null;
          topic: string | null;
          difficulty: string;
          question_count: number;
          score: number;
          correct_count: number;
          incorrect_count: number;
          unanswered_count: number;
          percentage: number;
          time_taken_seconds: number;
          duration_limit_seconds: number;
          completed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          subcategory?: string | null;
          topic?: string | null;
          difficulty?: string;
          question_count?: number;
          score?: number;
          correct_count?: number;
          incorrect_count?: number;
          unanswered_count?: number;
          percentage?: number;
          time_taken_seconds?: number;
          duration_limit_seconds?: number;
          completed_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      quiz_answers: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          question_index: number;
          question_text: string;
          options: Json;
          selected_index: number | null;
          correct_index: number;
          is_correct: boolean;
          is_flagged: boolean;
          explanation: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          question_index: number;
          question_text: string;
          options: Json;
          selected_index?: number | null;
          correct_index: number;
          is_correct?: boolean;
          is_flagged?: boolean;
          explanation?: string;
        };
        Update: never;
        Relationships: [];
      };
      friend_requests: {
        Row: {
          id: string;
          sender_id: string;
          receiver_id: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          sender_id: string;
          receiver_id: string;
          status?: string;
        };
        Update: {
          status?: string;
        };
        Relationships: [];
      };
      friendships: {
        Row: {
          id: string;
          user_id: string;
          friend_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          friend_id: string;
        };
        Update: never;
        Relationships: [];
      };
      friends: {
        Row: { user_id: string; list: Json; updated_at: string };
        Insert: { user_id: string; list?: Json };
        Update: { list?: Json };
        Relationships: [];
      };
      teams: {
        Row: { user_id: string; list: Json; updated_at: string };
        Insert: { user_id: string; list?: Json };
        Update: { list?: Json };
        Relationships: [];
      };
      daily_repeat: {
        Row: { user_id: string; templates: Json; last_run: string | null; updated_at: string };
        Insert: { user_id: string; templates?: Json; last_run?: string | null };
        Update: { templates?: Json; last_run?: string | null };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string;
          kind: string;
          read: boolean;
          action_section: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          body?: string;
          kind?: string;
          read?: boolean;
          action_section?: string | null;
          metadata?: Json;
        };
        Update: {
          title?: string;
          body?: string;
          kind?: string;
          read?: boolean;
          action_section?: string | null;
          metadata?: Json;
        };
        Relationships: [];
      };
      quiz_history: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          topic: string | null;
          score: number;
          total: number;
          date: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          topic?: string | null;
          score: number;
          total?: number;
          date?: string;
        };
        Update: never;
        Relationships: [];
      };
      activity: {
        Row: { id: string; user_id: string; kind: string; detail: Json; ts: string };
        Insert: { id?: string; user_id: string; kind: string; detail?: Json };
        Update: never;
        Relationships: [];
      };
      sign_in_logs: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          signed_in_at: string;
          ip_address: string | null;
          user_agent: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          signed_in_at?: string;
          ip_address?: string | null;
          user_agent?: string | null;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      search_discoverable_users: {
        Args: { query_text: string };
        Returns: {
          id: string;
          username: string | null;
          display_name: string | null;
          avatar_url: string | null;
          headline: string | null;
          location: string | null;
          allow_friend_requests: boolean;
          is_friend: boolean;
          request_direction: string | null;
          request_id: string | null;
        }[];
      };
      send_friend_request: {
        Args: { target_user_id: string };
        Returns: string;
      };
      respond_friend_request: {
        Args: { request_id: string; action: string };
        Returns: undefined;
      };
      remove_friend: {
        Args: { target_friend_id: string };
        Returns: undefined;
      };
      get_friend_profile: {
        Args: { target_user_id: string };
        Returns: Json;
      };
      get_friends_social_feed: {
        Args: Record<string, never>;
        Returns: Json;
      };
      get_friends_comparison: {
        Args: Record<string, never>;
        Returns: Json;
      };
    };
    Enums: { [_ in never]: never };
  };
};

export const Constants = { public: { Enums: {} } } as const;
