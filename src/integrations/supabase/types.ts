export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      ai_analysis: {
        Row: {
          analysis_result: Json;
          batch_id: string;
          created_at: string;
          engine: string;
          id: string;
          local_knowledge_matches: Json;
          recognized_ingredients: Json;
          unknown_ingredients: Json;
        };
        Insert: {
          analysis_result?: Json;
          batch_id: string;
          created_at?: string;
          engine?: string;
          id?: string;
          local_knowledge_matches?: Json;
          recognized_ingredients?: Json;
          unknown_ingredients?: Json;
        };
        Update: {
          analysis_result?: Json;
          batch_id?: string;
          created_at?: string;
          engine?: string;
          id?: string;
          local_knowledge_matches?: Json;
          recognized_ingredients?: Json;
          unknown_ingredients?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "ai_analysis_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "production_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      approval_logs: {
        Row: {
          admin_id: string | null;
          batch_id: string;
          created_at: string;
          decision: string;
          id: string;
          notes: string;
        };
        Insert: {
          admin_id?: string | null;
          batch_id: string;
          created_at?: string;
          decision: string;
          id?: string;
          notes?: string;
        };
        Update: {
          admin_id?: string | null;
          batch_id?: string;
          created_at?: string;
          decision?: string;
          id?: string;
          notes?: string;
        };
        Relationships: [
          {
            foreignKeyName: "approval_logs_admin_id_fkey";
            columns: ["admin_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "approval_logs_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "production_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      blockchain_records: {
        Row: {
          batch_id: string;
          data_hash: string;
          id: string;
          network_mode: string;
          network_name: string;
          recorded_at: string;
          transaction_hash: string | null;
          transaction_status: string;
        };
        Insert: {
          batch_id: string;
          data_hash: string;
          id?: string;
          network_mode?: string;
          network_name: string;
          recorded_at?: string;
          transaction_hash?: string | null;
          transaction_status: string;
        };
        Update: {
          batch_id?: string;
          data_hash?: string;
          id?: string;
          network_mode?: string;
          network_name?: string;
          recorded_at?: string;
          transaction_hash?: string | null;
          transaction_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "blockchain_records_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "production_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      local_knowledge: {
        Row: {
          alternative_names: string[];
          created_at: string;
          description: string;
          evidence_note: string;
          id: string;
          ingredient_name: string;
          local_origin: string;
          references: string;
          traditional_use: string;
        };
        Insert: {
          alternative_names?: string[];
          created_at?: string;
          description?: string;
          evidence_note?: string;
          id?: string;
          ingredient_name: string;
          local_origin?: string;
          references?: string;
          traditional_use?: string;
        };
        Update: {
          alternative_names?: string[];
          created_at?: string;
          description?: string;
          evidence_note?: string;
          id?: string;
          ingredient_name?: string;
          local_origin?: string;
          references?: string;
          traditional_use?: string;
        };
        Relationships: [];
      };
      production_batches: {
        Row: {
          approval_status: string;
          batch_number: string;
          blockchain_status: string;
          created_at: string;
          expiry_date: string;
          id: string;
          ingredients_snapshot: string;
          product_id: string;
          production_date: string;
          rejection_note: string | null;
          updated_at: string;
        };
        Insert: {
          approval_status?: string;
          batch_number: string;
          blockchain_status?: string;
          created_at?: string;
          expiry_date: string;
          id?: string;
          ingredients_snapshot: string;
          product_id: string;
          production_date: string;
          rejection_note?: string | null;
          updated_at?: string;
        };
        Update: {
          approval_status?: string;
          batch_number?: string;
          blockchain_status?: string;
          created_at?: string;
          expiry_date?: string;
          id?: string;
          ingredients_snapshot?: string;
          product_id?: string;
          production_date?: string;
          rejection_note?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "production_batches_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          brand: string;
          category: string;
          created_at: string;
          description: string;
          id: string;
          image_url: string | null;
          ingredients: string;
          is_demo: boolean;
          producer_id: string | null;
          producer_name: string;
          product_name: string;
          updated_at: string;
        };
        Insert: {
          brand: string;
          category: string;
          created_at?: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          ingredients?: string;
          is_demo?: boolean;
          producer_id?: string | null;
          producer_name?: string;
          product_name: string;
          updated_at?: string;
        };
        Update: {
          brand?: string;
          category?: string;
          created_at?: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          ingredients?: string;
          is_demo?: boolean;
          producer_id?: string | null;
          producer_name?: string;
          product_name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_producer_id_fkey";
            columns: ["producer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          company_name: string;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
        };
        Insert: {
          company_name?: string;
          created_at?: string;
          email?: string;
          full_name?: string;
          id: string;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Update: {
          company_name?: string;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      verification_logs: {
        Row: {
          batch_id: string | null;
          id: string;
          verification_status: string;
          verified_at: string;
        };
        Insert: {
          batch_id?: string | null;
          id?: string;
          verification_status: string;
          verified_at?: string;
        };
        Update: {
          batch_id?: string | null;
          id?: string;
          verification_status?: string;
          verified_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "verification_logs_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "production_batches";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      batch_canonical: { Args: { _batch_id: string }; Returns: string };
      compute_batch_hash: { Args: { _batch_id: string }; Returns: string };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      owns_batch: { Args: { _batch_id: string }; Returns: boolean };
      owns_product: { Args: { _product_id: string }; Returns: boolean };
      record_batch_demo: { Args: { _batch_id: string }; Returns: Json };
      review_batch: {
        Args: { _batch_id: string; _decision: string; _notes: string };
        Returns: undefined;
      };
      search_batches: {
        Args: { _q: string };
        Returns: {
          batch_id: string;
          batch_number: string;
          blockchain_status: string;
          brand: string;
          category: string;
          is_demo: boolean;
          product_name: string;
        }[];
      };
      verify_batch: { Args: { _batch_id: string }; Returns: Json };
    };
    Enums: {
      app_role: "admin" | "produsen";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "produsen"],
    },
  },
} as const;
