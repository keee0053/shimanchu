export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
      friend_requests: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          requester_id: string
          responded_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          requester_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          requester_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          friend_id: string
          share_presence: boolean
          share_presence_since: string
          user_id: string
        }
        Insert: {
          created_at?: string
          friend_id: string
          share_presence?: boolean
          share_presence_since?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          share_presence?: boolean
          share_presence_since?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_candidate_dismissals: {
        Row: {
          candidate_user_id: string
          created_at: string
          group_id: string
        }
        Insert: {
          candidate_user_id: string
          created_at?: string
          group_id: string
        }
        Update: {
          candidate_user_id?: string
          created_at?: string
          group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_candidate_dismissals_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_candidate_dismissals_candidate_user_id_fkey"
            columns: ["candidate_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_candidate_dismissals_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_invitations: {
        Row: {
          created_at: string
          group_id: string
          id: string
          invitee_id: string
          inviter_id: string
          responded_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          invitee_id: string
          inviter_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          invitee_id?: string
          inviter_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_invitations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invitations_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invitations_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invitations_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invitations_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_invite_codes: {
        Row: {
          code: string
          created_at: string
          group_id: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          group_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          group_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_invite_codes_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_join_requests: {
        Row: {
          created_at: string
          group_id: string
          id: string
          requester_id: string
          responded_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          requester_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          requester_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_join_requests_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_join_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_join_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_presence_overrides: {
        Row: {
          hidden_until: string | null
          target_user_id: string
          updated_at: string
          user_id: string
          visible: boolean | null
          visible_since: string | null
        }
        Insert: {
          hidden_until?: string | null
          target_user_id: string
          updated_at?: string
          user_id: string
          visible?: boolean | null
          visible_since?: string | null
        }
        Update: {
          hidden_until?: string | null
          target_user_id?: string
          updated_at?: string
          user_id?: string
          visible?: boolean | null
          visible_since?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_presence_overrides_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_presence_overrides_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_presence_overrides_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_presence_overrides_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_presence_settings: {
        Row: {
          friends_shared_since: string
          share_with_friends: boolean
          share_with_non_friends: boolean | null
          shared_since: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          friends_shared_since?: string
          share_with_friends?: boolean
          share_with_non_friends?: boolean | null
          shared_since?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          friends_shared_since?: string
          share_with_friends?: boolean
          share_with_non_friends?: boolean | null
          shared_since?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_presence_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_presence_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          icon_path: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          icon_path?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon_path?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      presence_history: {
        Row: {
          changed_at: string
          from_island: string | null
          id: string
          to_island: string
          user_id: string
        }
        Insert: {
          changed_at?: string
          from_island?: string | null
          id?: string
          to_island: string
          user_id: string
        }
        Update: {
          changed_at?: string
          from_island?: string | null
          id?: string
          to_island?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presence_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presence_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_config: Json
          bio: string | null
          birth_date: string
          birth_date_visibility: string
          created_at: string
          deletion_requested_at: string | null
          discoverable: boolean
          display_name: string
          gender: string
          id: string
          image_path: string | null
          public_id: string
          updated_at: string
        }
        Insert: {
          avatar_config: Json
          bio?: string | null
          birth_date: string
          birth_date_visibility?: string
          created_at?: string
          deletion_requested_at?: string | null
          discoverable?: boolean
          display_name: string
          gender?: string
          id: string
          image_path?: string | null
          public_id: string
          updated_at?: string
        }
        Update: {
          avatar_config?: Json
          bio?: string | null
          birth_date?: string
          birth_date_visibility?: string
          created_at?: string
          deletion_requested_at?: string | null
          discoverable?: boolean
          display_name?: string
          gender?: string
          id?: string
          image_path?: string | null
          public_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          island_type: string
          source: string
          status_text: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          island_type: string
          source?: string
          status_text?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          island_type?: string
          source?: string
          status_text?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_presence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profile_birthdays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_presence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      profile_birthdays: {
        Row: {
          age: number | null
          birth_date: string | null
          id: string | null
        }
        Insert: {
          age?: never
          birth_date?: never
          id?: string | null
        }
        Update: {
          age?: never
          birth_date?: never
          id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_friend_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      accept_group_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      approve_group_join_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      cancel_account_deletion: { Args: never; Returns: undefined }
      cancel_friend_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      cancel_group_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      cancel_group_join_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      close_friend_requests_between: {
        Args: { p_user_a: string; p_user_b: string }
        Returns: undefined
      }
      create_group: { Args: { p_name: string }; Returns: string }
      decline_group_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      find_profile_by_public_id: {
        Args: { p_public_id: string }
        Returns: {
          avatar_config: Json
          display_name: string
          id: string
          public_id: string
        }[]
      }
      get_group_invite_code: { Args: { p_group_id: string }; Returns: string }
      group_dismissed_candidates: {
        Args: { p_group_id: string }
        Returns: {
          avatar_config: Json
          dismissed_at: string
          display_name: string
          public_id: string
          user_id: string
        }[]
      }
      group_fof_candidates: {
        Args: { p_group_id: string }
        Returns: {
          avatar_config: Json
          display_name: string
          invited: boolean
          mutual_friend_ids: string[]
          public_id: string
          user_id: string
        }[]
      }
      group_pending_join_requests: {
        Args: { p_group_id: string }
        Returns: {
          avatar_config: Json
          created_at: string
          display_name: string
          id: string
          public_id: string
          requester_id: string
        }[]
      }
      has_pending_group_invitation_with: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      is_group_member: { Args: { p_group_id: string }; Returns: boolean }
      is_group_owner: { Args: { p_group_id: string }; Returns: boolean }
      leave_group: { Args: { p_group_id: string }; Returns: undefined }
      lock_friend_pair: {
        Args: { p_user_a: string; p_user_b: string }
        Returns: undefined
      }
      my_group_join_requests: {
        Args: never
        Returns: {
          created_at: string
          group_id: string
          group_name: string
          id: string
        }[]
      }
      my_sent_friend_requests: {
        Args: never
        Returns: {
          avatar_config: Json
          created_at: string
          display_name: string
          id: string
          public_id: string
          recipient_id: string
        }[]
      }
      regenerate_group_invite_code: {
        Args: { p_group_id: string }
        Returns: string
      }
      reject_friend_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      reject_group_join_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      remove_friend: {
        Args: { p_created_at?: string; p_friend_id: string }
        Returns: undefined
      }
      remove_group_member: {
        Args: { p_group_id: string; p_user_id: string }
        Returns: undefined
      }
      request_account_deletion: { Args: never; Returns: string }
      request_to_join_group_by_code: {
        Args: { p_code: string }
        Returns: {
          group_id: string
          group_name: string
          request_id: string
          status: string
        }[]
      }
      send_friend_request: { Args: { p_recipient_id: string }; Returns: string }
      send_group_invitation: {
        Args: { p_group_id: string; p_invitee_id: string }
        Returns: string
      }
      shares_group_with: { Args: { p_user_id: string }; Returns: boolean }
      transfer_group_ownership: {
        Args: { p_group_id: string; p_new_owner_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
    Enums: {},
  },
} as const

