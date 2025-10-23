export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      lesson: {
        Row: {
          created_at: string
          description: string | null
          id: number
          title: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          title?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          title?: string | null
        }
        Relationships: []
      }
      premium_content: {
        Row: {
          created_at: string
          id: number
          video_url: string | null
        }
        Insert: {
          created_at?: string
          id?: number
          video_url?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          video_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          interval: string | null
          is_subscription: boolean | null
          stripe_customer: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          interval?: string | null
          is_subscription?: boolean | null
          stripe_customer?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          interval?: string | null
          is_subscription?: boolean | null
          stripe_customer?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database['public']

type TablesMap = PublicSchema['Tables']

type TableName = keyof TablesMap

type TableRow<Name extends TableName> = TablesMap[Name] extends { Row: infer R } ? R : never

type TableInsert<Name extends TableName> = TablesMap[Name] extends { Insert: infer I } ? I : never

type TableUpdate<Name extends TableName> = TablesMap[Name] extends { Update: infer U } ? U : never

export type Tables<Name extends TableName> = TableRow<Name>

export type TablesInsert<Name extends TableName> = TableInsert<Name>

export type TablesUpdate<Name extends TableName> = TableUpdate<Name>
