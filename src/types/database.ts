export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      allowed_emails: {
        Row: {
          display_name: string
          email: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          display_name: string
          email: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          display_name?: string
          email?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      cook_logs: {
        Row: {
          cooked_at: string
          deductions: Json
          id: string
          recipe_id: string
          session_id: string | null
        }
        Insert: {
          cooked_at?: string
          deductions: Json
          id?: string
          recipe_id: string
          session_id?: string | null
        }
        Update: {
          cooked_at?: string
          deductions?: Json
          id?: string
          recipe_id?: string
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cook_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "order_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          content: string
          created_at: string
          diner_id: string
          id: string
          recipe_id: string
          recipe_name: string
          resolved_at: string | null
          session_id: string
          status: string
        }
        Insert: {
          content: string
          created_at?: string
          diner_id: string
          id?: string
          recipe_id: string
          recipe_name: string
          resolved_at?: string | null
          session_id: string
          status?: string
        }
        Update: {
          content?: string
          created_at?: string
          diner_id?: string
          id?: string
          recipe_id?: string
          recipe_name?: string
          resolved_at?: string | null
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedbacks_diner_id_fkey"
            columns: ["diner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedbacks_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "order_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredients: {
        Row: {
          category: string
          created_at: string
          default_shelf_life_days: number | null
          id: string
          is_seasoning: boolean
          name: string
          unit: string
        }
        Insert: {
          category: string
          created_at?: string
          default_shelf_life_days?: number | null
          id?: string
          is_seasoning?: boolean
          name: string
          unit: string
        }
        Update: {
          category?: string
          created_at?: string
          default_shelf_life_days?: number | null
          id?: string
          is_seasoning?: boolean
          name?: string
          unit?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          created_at: string
          expires_on: string
          id: string
          ingredient_id: string
          purchased_on: string
          quantity: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          expires_on: string
          id?: string
          ingredient_id: string
          purchased_on?: string
          quantity: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_on?: string
          id?: string
          ingredient_id?: string
          purchased_on?: string
          quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          diner_id: string
          id: string
          recipe_id: string
          session_id: string
        }
        Insert: {
          created_at?: string
          diner_id: string
          id?: string
          recipe_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          diner_id?: string
          id?: string
          recipe_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_diner_id_fkey"
            columns: ["diner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "order_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      order_sessions: {
        Row: {
          cancelled_at: string | null
          closed_at: string | null
          final_menu: string[] | null
          id: string
          menu_snapshot: Json
          mode: string
          opened_at: string
          opened_by: string
        }
        Insert: {
          cancelled_at?: string | null
          closed_at?: string | null
          final_menu?: string[] | null
          id?: string
          menu_snapshot: Json
          mode?: string
          opened_at?: string
          opened_by: string
        }
        Update: {
          cancelled_at?: string | null
          closed_at?: string | null
          final_menu?: string[] | null
          id?: string
          menu_snapshot?: Json
          mode?: string
          opened_at?: string
          opened_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_sessions_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_skips: {
        Row: {
          created_at: string
          diner_id: string
          session_id: string
        }
        Insert: {
          created_at?: string
          diner_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          diner_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_skips_diner_id_fkey"
            columns: ["diner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_skips_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "order_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          display_name: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_success_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_success_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_success_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          created_at: string
          diner_id: string
          id: string
          recipe_id: string
          score: number
          session_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          diner_id: string
          id?: string
          recipe_id: string
          score: number
          session_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          diner_id?: string
          id?: string
          recipe_id?: string
          score?: number
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_diner_id_fkey"
            columns: ["diner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "order_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_ingredients: {
        Row: {
          ingredient_id: string
          quantity: number | null
          recipe_id: string
        }
        Insert: {
          ingredient_id: string
          quantity?: number | null
          recipe_id: string
        }
        Update: {
          ingredient_id?: string
          quantity?: number | null
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          prep_steps: Json
          steps: Json
          updated_at: string
          video_url: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          prep_steps?: Json
          steps?: Json
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          prep_steps?: Json
          steps?: Json
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_review: {
        Args: { p_recipe: string; p_session: string }
        Returns: boolean
      }
      cancel_order: { Args: { p_session: string }; Returns: undefined }
      confirm_cook: {
        Args: { p_deductions: Json; p_recipe: string; p_session: string }
        Returns: string
      }
      confirm_menu: {
        Args: { p_recipe_ids: string[]; p_session: string }
        Returns: undefined
      }
      get_recipe_ratings: {
        Args: { p_recipe_ids: string[] }
        Returns: {
          avg_score: number
          rating_count: number
          recipe_id: string
        }[]
      }
      is_chef: { Args: never; Returns: boolean }
      open_order: {
        Args: { p_menu: Json; p_mode: string; p_opened_by: string }
        Returns: string
      }
      save_recipe: {
        Args: {
          p_category: string
          p_description?: string
          p_id?: string
          p_lines: Json
          p_name: string
          p_prep_steps?: Json
          p_steps: Json
          p_video_url?: string
        }
        Returns: string
      }
      submit_my_order: {
        Args: { p_recipe_ids: string[]; p_session: string }
        Returns: undefined
      }
    }
    Enums: {
      user_role: "chef" | "diner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: ["chef", "diner"],
    },
  },
} as const
