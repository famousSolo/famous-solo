
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id"?: string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"forest_ornaments": {
                  Row: {
                    "ornament_id": string,"tree_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ornament_id": string,"tree_id": string
                  }
                  Update: {
                    "ornament_id"?: string,"tree_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "forest_ornaments_ornament_id_fkey"
      columns: ["ornament_id"]
isOneToOne: false
      referencedRelation: "ornaments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "forest_ornaments_tree_id_fkey"
      columns: ["tree_id"]
isOneToOne: false
      referencedRelation: "planted_trees"
      referencedColumns: ["tree_id"]
    }
                  ]
                },"match_reads": {
                  Row: {
                    "last_read_at": string,"match_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_read_at"?: string,"match_id": string,"user_id"?: string
                  }
                  Update: {
                    "last_read_at"?: string,"match_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_reads_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "created_at": string,"id": string,"user_a": string,"user_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"user_a": string,"user_b": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"user_a"?: string,"user_b"?: string
                  }
                  Relationships: [
                    
                  ]
                },"messages": {
                  Row: {
                    "body": string,"created_at": string,"id": number,"match_id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: never,"match_id": string,"sender_id"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: never,"match_id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"ornaments": {
                  Row: {
                    "answer": string,"author_id": string | null,"author_nickname": string,"created_at": string,"cupid_stamp": boolean,"id": string,"is_secret": boolean,"moderation_status": string,"question_key": string,"tree_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"author_id"?: string | null,"author_nickname": string,"created_at"?: string,"cupid_stamp"?: boolean,"id"?: string,"is_secret"?: boolean,"moderation_status"?: string,"question_key": string,"tree_id": string,"updated_at"?: string
                  }
                  Update: {
                    "answer"?: string,"author_id"?: string | null,"author_nickname"?: string,"created_at"?: string,"cupid_stamp"?: boolean,"id"?: string,"is_secret"?: boolean,"moderation_status"?: string,"question_key"?: string,"tree_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ornaments_tree_id_fkey"
      columns: ["tree_id"]
isOneToOne: false
      referencedRelation: "trees"
      referencedColumns: ["id"]
    }
                  ]
                },"planted_trees": {
                  Row: {
                    "age_band": string,"gender": string | null,"keywords": (string)[],"photo_path": string | null,"planted_at": string,"region": string,"seeking_gender": string,"tree_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_band": string,"gender"?: string | null,"keywords"?: (string)[],"photo_path"?: string | null,"planted_at"?: string,"region": string,"seeking_gender": string,"tree_id": string
                  }
                  Update: {
                    "age_band"?: string,"gender"?: string | null,"keywords"?: (string)[],"photo_path"?: string | null,"planted_at"?: string,"region"?: string,"seeking_gender"?: string,"tree_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "planted_trees_tree_id_fkey"
      columns: ["tree_id"]
isOneToOne: true
      referencedRelation: "trees"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"id": string,"nickname": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"nickname": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"nickname"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"id": string,"match_id": string | null,"reason": string | null,"reported_id": string,"reporter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"match_id"?: string | null,"reason"?: string | null,"reported_id": string,"reporter_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"match_id"?: string | null,"reason"?: string | null,"reported_id"?: string,"reporter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"stars": {
                  Row: {
                    "created_at": string,"from_user": string,"to_tree": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_user"?: string,"to_tree": string
                  }
                  Update: {
                    "created_at"?: string,"from_user"?: string,"to_tree"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stars_to_tree_fkey"
      columns: ["to_tree"]
isOneToOne: false
      referencedRelation: "planted_trees"
      referencedColumns: ["tree_id"]
    }
                  ]
                },"trees": {
                  Row: {
                    "created_at": string,"ever_planted": boolean,"id": string,"keep_choice": boolean,"owner_id": string,"slug": string,"thanks_message": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ever_planted"?: boolean,"id"?: string,"keep_choice"?: boolean,"owner_id": string,"slug"?: string,"thanks_message"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"ever_planted"?: boolean,"id"?: string,"keep_choice"?: boolean,"owner_id"?: string,"slug"?: string,"thanks_message"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "trees_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_verifications": {
                  Row: {
                    "gender": string,"is_adult": boolean,"user_id": string,"verified_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "gender": string,"is_adult": boolean,"user_id": string,"verified_at"?: string
                  }
                  Update: {
                    "gender"?: string,"is_adult"?: boolean,"user_id"?: string,"verified_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "am_i_demo":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"daily_star_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"demo_prepare":
{ Args: { "p_user": string }; Returns: undefined
                           },
"event_forest_closes_at":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"event_unseal_at":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"event_write_opens_at":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"get_match_room":
{ Args: { "p_match_id": string }; Returns: Json
                           },
"is_anonymous_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_forest_open":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_unsealed":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_write_open":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"mark_room_read":
{ Args: { "p_match_id": string }; Returns: undefined
                           },
"my_ornament_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"my_rooms":
{ Args: Record<PropertyKey, never>; Returns: {
              "last_at": string,"last_body": string,"match_id": string,"partner_id": string,"partner_nickname": string,"unread_count": number
            }[]
                           },
"secret_unlock_every":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"start_demo":
{ Args: Record<PropertyKey, never>; Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
