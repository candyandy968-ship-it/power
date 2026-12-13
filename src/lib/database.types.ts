export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_name: string;
          created_at: string;
          id: string;
          level: string;
          module: string;
          target: string;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_name: string;
          created_at?: string;
          id?: string;
          level: string;
          module: string;
          target?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_name?: string;
          created_at?: string;
          id?: string;
          level?: string;
          module?: string;
          target?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_id_fkey";
            columns: ["actor_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      add_ons: {
        Row: {
          group_name: string;
          id: string;
          is_active: boolean;
          name: string;
          price: number;
        };
        Insert: {
          group_name: string;
          id?: string;
          is_active?: boolean;
          name: string;
          price: number;
        };
        Update: {
          group_name?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          price?: number;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          icon: string | null;
          id: string;
          image_url: string | null;
          is_visible: boolean;
          name: string;
          slug: string;
          sort_order: number;
        };
        Insert: {
          icon?: string | null;
          id?: string;
          image_url?: string | null;
          is_visible?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          icon?: string | null;
          id?: string;
          image_url?: string | null;
          is_visible?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          email: string;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          message: string;
          name: string;
          received_at: string;
          subject: string;
        };
        Insert: {
          email: string;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          message: string;
          name: string;
          received_at?: string;
          subject: string;
        };
        Update: {
          email?: string;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          message?: string;
          name?: string;
          received_at?: string;
          subject?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contact_messages_handled_by_fkey";
            columns: ["handled_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          customer_id: string;
          id: string;
          title: string;
          type: string;
          unread: boolean;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          customer_id: string;
          id?: string;
          title: string;
          type: string;
          unread?: boolean;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          customer_id?: string;
          id?: string;
          title?: string;
          type?: string;
          unread?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      offers: {
        Row: {
          cta: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean;
          sort_order: number;
          subtitle: string | null;
          tag: string | null;
          title: string;
        };
        Insert: {
          cta?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          subtitle?: string | null;
          tag?: string | null;
          title: string;
        };
        Update: {
          cta?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          subtitle?: string | null;
          tag?: string | null;
          title?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          addons: Json;
          id: string;
          name: string;
          order_id: string;
          price: number;
          product_id: string | null;
          qty: number;
        };
        Insert: {
          addons?: Json;
          id?: string;
          name: string;
          order_id: string;
          price: number;
          product_id?: string | null;
          qty: number;
        };
        Update: {
          addons?: Json;
          id?: string;
          name?: string;
          order_id?: string;
          price?: number;
          product_id?: string | null;
          qty?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          address: string | null;
          customer_id: string | null;
          customer_name: string;
          delivery_fee: number | null;
          discount: number | null;
          id: string;
          notes: string | null;
          order_number: string;
          payment: string;
          phone: string | null;
          placed_at: string;
          promo_code: string | null;
          source: string;
          status: string;
          subtotal: number | null;
          tax: number | null;
          total: number;
          transaction_id: string | null;
        };
        Insert: {
          address?: string | null;
          customer_id?: string | null;
          customer_name: string;
          delivery_fee?: number | null;
          discount?: number | null;
          id?: string;
          notes?: string | null;
          order_number: string;
          payment: string;
          phone?: string | null;
          placed_at?: string;
          promo_code?: string | null;
          source: string;
          status?: string;
          subtotal?: number | null;
          tax?: number | null;
          total: number;
          transaction_id?: string | null;
        };
        Update: {
          address?: string | null;
          customer_id?: string | null;
          customer_name?: string;
          delivery_fee?: number | null;
          discount?: number | null;
          id?: string;
          notes?: string | null;
          order_number?: string;
          payment?: string;
          phone?: string | null;
          placed_at?: string;
          promo_code?: string | null;
          source?: string;
          status?: string;
          subtotal?: number | null;
          tax?: number | null;
          total?: number;
          transaction_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          badges: string[];
          category_id: string;
          description: string | null;
          gallery: string[];
          id: string;
          image_url: string | null;
          ingredients: string[];
          is_available: boolean;
          name: string;
          nutrition: Json;
          old_price: number | null;
          popular: boolean | null;
          price: number;
          rating: number;
          recommended: boolean | null;
          review_count: number;
          short_description: string | null;
          slug: string;
        };
        Insert: {
          badges?: string[];
          category_id: string;
          description?: string | null;
          gallery?: string[];
          id?: string;
          image_url?: string | null;
          ingredients?: string[];
          is_available?: boolean;
          name: string;
          nutrition?: Json;
          old_price?: number | null;
          popular?: boolean | null;
          price: number;
          rating?: number;
          recommended?: boolean | null;
          review_count?: number;
          short_description?: string | null;
          slug: string;
        };
        Update: {
          badges?: string[];
          category_id?: string;
          description?: string | null;
          gallery?: string[];
          id?: string;
          image_url?: string | null;
          ingredients?: string[];
          is_available?: boolean;
          name?: string;
          nutrition?: Json;
          old_price?: number | null;
          popular?: boolean | null;
          price?: number;
          rating?: number;
          recommended?: boolean | null;
          review_count?: number;
          short_description?: string | null;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          name: string | null;
          phone: string | null;
          role: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          id: string;
          name?: string | null;
          phone?: string | null;
          role?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          name?: string | null;
          phone?: string | null;
          role?: string;
        };
        Relationships: [];
      };
      promo_codes: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          discount_type: string;
          discount_value: number;
          expires_at: string | null;
          id: string;
          usage_count: number;
          usage_limit: number | null;
        };
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          discount_type: string;
          discount_value: number;
          expires_at?: string | null;
          id?: string;
          usage_count?: number;
          usage_limit?: number | null;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          usage_count?: number;
          usage_limit?: number | null;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          created_by_name: string;
          format: string;
          id: string;
          range: string;
          status: string;
          type: string;
        };
        Insert: {
          created_at?: string;
          created_by_name: string;
          format: string;
          id: string;
          range: string;
          status: string;
          type: string;
        };
        Update: {
          created_at?: string;
          created_by_name?: string;
          format?: string;
          id?: string;
          range?: string;
          status?: string;
          type?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          author: string;
          body: string;
          created_at: string;
          featured: boolean;
          id: string;
          product_name: string | null;
          rating: number;
          status: string;
        };
        Insert: {
          author: string;
          body: string;
          created_at?: string;
          featured?: boolean;
          id?: string;
          product_name?: string | null;
          rating: number;
          status?: string;
        };
        Update: {
          author?: string;
          body?: string;
          created_at?: string;
          featured?: boolean;
          id?: string;
          product_name?: string | null;
          rating?: number;
          status?: string;
        };
        Relationships: [];
      };
      saved_addresses: {
        Row: {
          created_at: string;
          customer_id: string;
          id: string;
          is_default: boolean;
          label: string;
          line: string;
        };
        Insert: {
          created_at?: string;
          customer_id: string;
          id?: string;
          is_default?: boolean;
          label: string;
          line: string;
        };
        Update: {
          created_at?: string;
          customer_id?: string;
          id?: string;
          is_default?: boolean;
          label?: string;
          line?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_addresses_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      store_settings: {
        Row: {
          delivery_fee: number;
          hours_label: string;
          id: number;
          online_methods: string[];
          online_open: boolean;
          pos_methods: string[];
          pos_open: boolean;
          revision: number;
          tax_rate: number;
          updated_at: string;
        };
        Insert: {
          delivery_fee?: number;
          hours_label?: string;
          id?: number;
          online_methods?: string[];
          online_open?: boolean;
          pos_methods?: string[];
          pos_open?: boolean;
          revision?: number;
          tax_rate?: number;
          updated_at?: string;
        };
        Update: {
          delivery_fee?: number;
          hours_label?: string;
          id?: number;
          online_methods?: string[];
          online_open?: boolean;
          pos_methods?: string[];
          pos_open?: boolean;
          revision?: number;
          tax_rate?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      kitchen_queue: {
        Row: {
          items: Json | null;
          order_number: string | null;
          placed_at: string | null;
          source: string | null;
          status: string | null;
        };
        Insert: {
          items?: never;
          order_number?: string | null;
          placed_at?: string | null;
          source?: string | null;
          status?: string | null;
        };
        Update: {
          items?: never;
          order_number?: string | null;
          placed_at?: string | null;
          source?: string | null;
          status?: string | null;
        };
        Relationships: [];
      };
      storefront_settings: {
        Row: {
          delivery_fee: number | null;
          hours_label: string | null;
          online_methods: string[] | null;
          online_open: boolean | null;
          revision: number | null;
          tax_rate: number | null;
        };
        Insert: {
          delivery_fee?: number | null;
          hours_label?: string | null;
          online_methods?: string[] | null;
          online_open?: boolean | null;
          revision?: number | null;
          tax_rate?: number | null;
        };
        Update: {
          delivery_fee?: number | null;
          hours_label?: string | null;
          online_methods?: string[] | null;
          online_open?: boolean | null;
          revision?: number | null;
          tax_rate?: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      add_saved_address: {
        Args: { p_label: string; p_line: string };
        Returns: {
          created_at: string;
          customer_id: string;
          id: string;
          is_default: boolean;
          label: string;
          line: string;
        };
        SetofOptions: {
          from: "*";
          to: "saved_addresses";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      advance_kitchen_order: {
        Args: { p_expected_status: string; p_order_number: string };
        Returns: string;
      };
      analytics_category_sales: {
        Args: { p_days: number };
        Returns: {
          name: string;
          value: number;
        }[];
      };
      analytics_customer_growth: {
        Args: never;
        Returns: {
          month: string;
          newCustomers: number;
          returning: number;
        }[];
      };
      analytics_payment_split: {
        Args: { p_days: number };
        Returns: {
          name: string;
          value: number;
        }[];
      };
      analytics_peak_hours: {
        Args: { p_days: number };
        Returns: {
          hour: string;
          orders: number;
        }[];
      };
      analytics_revenue_trend: {
        Args: { p_days: number };
        Returns: {
          day: string;
          orders: number;
          revenue: number;
        }[];
      };
      analytics_top_products: {
        Args: { p_days: number; p_direction: string; p_limit: number };
        Returns: {
          name: string;
          sold: number;
        }[];
      };
      get_store_settings: {
        Args: never;
        Returns: {
          delivery_fee: number;
          hours_label: string;
          id: number;
          online_methods: string[];
          online_open: boolean;
          pos_methods: string[];
          pos_open: boolean;
          revision: number;
          tax_rate: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "store_settings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      log_activity: {
        Args: {
          p_action: string;
          p_level: string;
          p_module: string;
          p_target: string;
        };
        Returns: undefined;
      };
      mark_contact_handled: { Args: { p_id: string }; Returns: undefined };
      my_order_stats: {
        Args: never;
        Returns: {
          orders: number;
          spent: number;
        }[];
      };
      place_order: {
        Args: {
          p_address: string;
          p_customer_name: string;
          p_items: Json;
          p_manual_discount_percent: number;
          p_notes: string;
          p_payment: string;
          p_phone: string;
          p_promo_code: string;
          p_retry_key?: string;
          p_source: string;
          p_transaction_id: string;
        };
        Returns: {
          delivery_fee: number;
          discount: number;
          order_number: string;
          subtotal: number;
          tax: number;
          total: number;
        }[];
      };
      reorder_categories: { Args: { p_ids: string[] }; Returns: undefined };
      report_items: {
        Args: { p_days: number };
        Returns: {
          product_name: string;
          quantity_sold: number;
          revenue: number;
        }[];
      };
      report_orders: {
        Args: { p_days: number };
        Returns: {
          created_at: string;
          order_id: string;
          payment_method: string;
          status: string;
          total: number;
        }[];
      };
      report_payments: {
        Args: { p_days: number };
        Returns: {
          orders: number;
          payment_method: string;
          total: number;
        }[];
      };
      report_taxes: {
        Args: { p_days: number };
        Returns: {
          day: string;
          tax_collected: number;
          taxable_revenue: number;
        }[];
      };
      set_default_address: { Args: { p_id: string }; Returns: undefined };
      submit_contact: {
        Args: {
          p_email: string;
          p_message: string;
          p_name: string;
          p_subject: string;
        };
        Returns: string;
      };
      track_order: {
        Args: { p_order_number: string; p_phone?: string };
        Returns: Json;
      };
      update_order_status: {
        Args: { p_order_number: string; p_status: string };
        Returns: undefined;
      };
      update_store_settings: {
        Args: {
          p_delivery_fee: number;
          p_hours_label: string;
          p_online_methods: string[];
          p_online_open: boolean;
          p_pos_methods: string[];
          p_pos_open: boolean;
          p_revision: number;
          p_tax_rate: number;
        };
        Returns: {
          delivery_fee: number;
          hours_label: string;
          id: number;
          online_methods: string[];
          online_open: boolean;
          pos_methods: string[];
          pos_open: boolean;
          revision: number;
          tax_rate: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "store_settings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      validate_promo: {
        Args: { p_code: string };
        Returns: {
          code: string;
          discount_type: string;
          discount_value: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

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
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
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
    Enums: {},
  },
} as const;
