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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      bancos: {
        Row: {
          codigo: string
          created_at: string | null
          id: string
          nome: string
          saldo_inicial: number
          saldo_inicial_data: string | null
        }
        ComputedFields: never
        Insert: {
          codigo: string
          created_at?: string | null
          id?: string
          nome: string
          saldo_inicial?: number
          saldo_inicial_data?: string | null
        }
        Update: {
          codigo?: string
          created_at?: string | null
          id?: string
          nome?: string
          saldo_inicial?: number
          saldo_inicial_data?: string | null
        }
        Relationships: []
      }
      categorias: {
        Row: {
          centro: string
          classificacao: string
          codigo: string
          comp: string
          created_at: string | null
          grupo_contabil: string | null
          id: string
          rubrica: string
        }
        ComputedFields: never
        Insert: {
          centro: string
          classificacao: string
          codigo: string
          comp: string
          created_at?: string | null
          grupo_contabil?: string | null
          id?: string
          rubrica: string
        }
        Update: {
          centro?: string
          classificacao?: string
          codigo?: string
          comp?: string
          created_at?: string | null
          grupo_contabil?: string | null
          id?: string
          rubrica?: string
        }
        Relationships: []
      }
      centros_custo: {
        Row: {
          created_at: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          cnpj: string | null
          created_at: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          created_at?: string | null
          id?: string
          nome: string
        }
        Update: {
          cnpj?: string | null
          created_at?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      grupos_contabeis: {
        Row: {
          created_at: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      lancamentos: {
        Row: {
          apagado_em: string | null
          apagado_por: string | null
          approved_by: string | null
          banco_id: string
          categoria_id: string
          classificado_em: string | null
          classificar_por: string | null
          conciliado: boolean
          created_at: string | null
          created_by: string | null
          data_competencia: string | null
          data_pagamento: string
          descricao: string
          fornecedor: string
          fornecedor_id: string | null
          id: string
          leilao_id: string | null
          motivo_rejeicao: string | null
          ofx_arquivo: string | null
          ofx_fitid: string | null
          ofx_importado_em: string | null
          ofx_memo: string | null
          ofx_motivo: string | null
          ofx_revisar: boolean | null
          pagamento_codigo: string | null
          pagamento_tipo: string | null
          sort_order: number | null
          split_revenue: Json | null
          status: string
          tipo: string
          unidade_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          apagado_em?: string | null
          apagado_por?: string | null
          approved_by?: string | null
          banco_id: string
          categoria_id: string
          classificado_em?: string | null
          classificar_por?: string | null
          conciliado?: boolean
          created_at?: string | null
          created_by?: string | null
          data_competencia?: string | null
          data_pagamento: string
          descricao: string
          fornecedor: string
          fornecedor_id?: string | null
          id?: string
          leilao_id?: string | null
          motivo_rejeicao?: string | null
          ofx_arquivo?: string | null
          ofx_fitid?: string | null
          ofx_importado_em?: string | null
          ofx_memo?: string | null
          ofx_motivo?: string | null
          ofx_revisar?: boolean | null
          pagamento_codigo?: string | null
          pagamento_tipo?: string | null
          sort_order?: number | null
          split_revenue?: Json | null
          status: string
          tipo: string
          unidade_id?: string | null
          valor: number
        }
        Update: {
          apagado_em?: string | null
          apagado_por?: string | null
          approved_by?: string | null
          banco_id?: string
          categoria_id?: string
          classificado_em?: string | null
          classificar_por?: string | null
          conciliado?: boolean
          created_at?: string | null
          created_by?: string | null
          data_competencia?: string | null
          data_pagamento?: string
          descricao?: string
          fornecedor?: string
          fornecedor_id?: string | null
          id?: string
          leilao_id?: string | null
          motivo_rejeicao?: string | null
          ofx_arquivo?: string | null
          ofx_fitid?: string | null
          ofx_importado_em?: string | null
          ofx_memo?: string | null
          ofx_motivo?: string | null
          ofx_revisar?: boolean | null
          pagamento_codigo?: string | null
          pagamento_tipo?: string | null
          sort_order?: number | null
          split_revenue?: Json | null
          status?: string
          tipo?: string
          unidade_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_apagado_por_fkey"
            columns: ["apagado_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_banco_id_fkey"
            columns: ["banco_id"]
            isOneToOne: false
            referencedRelation: "bancos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_classificar_por_fkey"
            columns: ["classificar_por"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_leilao_id_fkey"
            columns: ["leilao_id"]
            isOneToOne: false
            referencedRelation: "leiloes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      leilao_categorias: {
        Row: {
          created_at: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      leiloes: {
        Row: {
          categoria_id: string
          comissao_prevista: number | null
          created_at: string | null
          data: string
          id: string
          nome: string
          receita_evento: number | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          categoria_id: string
          comissao_prevista?: number | null
          created_at?: string | null
          data: string
          id?: string
          nome: string
          receita_evento?: number | null
          unidade_id: string
        }
        Update: {
          categoria_id?: string
          comissao_prevista?: number | null
          created_at?: string | null
          data?: string
          id?: string
          nome?: string
          receita_evento?: number | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leiloes_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "leilao_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leiloes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          createdAt: string | null
          entityId: string | null
          entityType: string | null
          id: string
          message: string | null
          read: boolean | null
          title: string
          type: string | null
          userId: string | null
        }
        ComputedFields: never
        Insert: {
          createdAt?: string | null
          entityId?: string | null
          entityType?: string | null
          id: string
          message?: string | null
          read?: boolean | null
          title: string
          type?: string | null
          userId?: string | null
        }
        Update: {
          createdAt?: string | null
          entityId?: string | null
          entityType?: string | null
          id?: string
          message?: string | null
          read?: boolean | null
          title?: string
          type?: string | null
          userId?: string | null
        }
        Relationships: []
      }
      organization_settings: {
        Row: {
          description: string | null
          email: string | null
          id: string
          name: string | null
          plan: string | null
          sector: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          email?: string | null
          id: string
          name?: string | null
          plan?: string | null
          sector?: string | null
          website?: string | null
        }
        Update: {
          description?: string | null
          email?: string | null
          id?: string
          name?: string | null
          plan?: string | null
          sector?: string | null
          website?: string | null
        }
        Relationships: []
      }
      previsoes: {
        Row: {
          created_at: string | null
          data_criacao: string
          id: string
          itens: NonNullable<Json>
          leilao_id: string
          nome_cenario: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data_criacao: string
          id?: string
          itens: NonNullable<Json>
          leilao_id: string
          nome_cenario: string
        }
        Update: {
          created_at?: string | null
          data_criacao?: string
          id?: string
          itens?: NonNullable<Json>
          leilao_id?: string
          nome_cenario?: string
        }
        Relationships: [
          {
            foreignKeyName: "previsoes_leilao_id_fkey"
            columns: ["leilao_id"]
            isOneToOne: false
            referencedRelation: "leiloes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          accessLevel: string | null
          avatar: string | null
          email: string | null
          id: string
          name: string | null
          role: string | null
        }
        ComputedFields: never
        Insert: {
          accessLevel?: string | null
          avatar?: string | null
          email?: string | null
          id: string
          name?: string | null
          role?: string | null
        }
        Update: {
          accessLevel?: string | null
          avatar?: string | null
          email?: string | null
          id?: string
          name?: string | null
          role?: string | null
        }
        Relationships: []
      }
      revenue_types: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      sectors: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      segments: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assignee: string | null
          attendees: string[] | null
          collaboratorIds: string[] | null
          companyId: string | null
          completedAt: string | null
          createdAt: string | null
          description: string | null
          dueDate: string | null
          id: string
          meetLink: string | null
          priority: string | null
          relatedTo: string | null
          status: string | null
          title: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          assignee?: string | null
          attendees?: string[] | null
          collaboratorIds?: string[] | null
          companyId?: string | null
          completedAt?: string | null
          createdAt?: string | null
          description?: string | null
          dueDate?: string | null
          id: string
          meetLink?: string | null
          priority?: string | null
          relatedTo?: string | null
          status?: string | null
          title: string
          type?: string | null
        }
        Update: {
          assignee?: string | null
          attendees?: string[] | null
          collaboratorIds?: string[] | null
          companyId?: string | null
          completedAt?: string | null
          createdAt?: string | null
          description?: string | null
          dueDate?: string | null
          id?: string
          meetLink?: string | null
          priority?: string | null
          relatedTo?: string | null
          status?: string | null
          title?: string
          type?: string | null
        }
        Relationships: []
      }
      unidades: {
        Row: {
          created_at: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          avatar: string | null
          created_at: string | null
          email: string
          id: string
          name: string
          permissions: Json | null
          role: string
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          created_at?: string | null
          email: string
          id?: string
          name: string
          permissions?: Json | null
          role: string
          unidade_id?: string | null
        }
        Update: {
          avatar?: string | null
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          permissions?: Json | null
          role?: string
          unidade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: { Args: Record<PropertyKey, never>; Returns: string }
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
  public: {
    Enums: {},
  },
} as const
