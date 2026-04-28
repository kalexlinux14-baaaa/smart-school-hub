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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      approval_audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          performed_by: string | null
          performed_by_email: string | null
          performed_by_nama: string | null
          target_email: string | null
          target_nama: string | null
          target_user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string | null
          performed_by_email?: string | null
          performed_by_nama?: string | null
          target_email?: string | null
          target_nama?: string | null
          target_user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string | null
          performed_by_email?: string | null
          performed_by_nama?: string | null
          target_email?: string | null
          target_nama?: string | null
          target_user_id?: string
        }
        Relationships: []
      }
      jadwal_pembelajaran: {
        Row: {
          created_at: string
          created_by: string | null
          guru_id: string | null
          id: string
          jam: string
          kehadiran: string | null
          kelas_id: string
          keluar_kelas: string | null
          keterangan: string | null
          masuk_kelas: string | null
          mata_pelajaran_id: string | null
          tanggal: string
          updated_at: string
          waktu: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          guru_id?: string | null
          id?: string
          jam: string
          kehadiran?: string | null
          kelas_id: string
          keluar_kelas?: string | null
          keterangan?: string | null
          masuk_kelas?: string | null
          mata_pelajaran_id?: string | null
          tanggal: string
          updated_at?: string
          waktu: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          guru_id?: string | null
          id?: string
          jam?: string
          kehadiran?: string | null
          kelas_id?: string
          keluar_kelas?: string | null
          keterangan?: string | null
          masuk_kelas?: string | null
          mata_pelajaran_id?: string | null
          tanggal?: string
          updated_at?: string
          waktu?: string
        }
        Relationships: [
          {
            foreignKeyName: "jadwal_pembelajaran_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jadwal_pembelajaran_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jadwal_pembelajaran_mata_pelajaran_id_fkey"
            columns: ["mata_pelajaran_id"]
            isOneToOne: false
            referencedRelation: "mata_pelajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      jurusan: {
        Row: {
          created_at: string
          id: string
          kode: string
          nama: string
        }
        Insert: {
          created_at?: string
          id?: string
          kode: string
          nama: string
        }
        Update: {
          created_at?: string
          id?: string
          kode?: string
          nama?: string
        }
        Relationships: []
      }
      kelas: {
        Row: {
          created_at: string
          id: string
          jumlah_siswa: number | null
          jurusan_id: string | null
          nama: string
          tahun_ajaran_id: string | null
          tingkat: string
          wali_kelas_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          jumlah_siswa?: number | null
          jurusan_id?: string | null
          nama: string
          tahun_ajaran_id?: string | null
          tingkat: string
          wali_kelas_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          jumlah_siswa?: number | null
          jurusan_id?: string | null
          nama?: string
          tahun_ajaran_id?: string | null
          tingkat?: string
          wali_kelas_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kelas_jurusan_id_fkey"
            columns: ["jurusan_id"]
            isOneToOne: false
            referencedRelation: "jurusan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kelas_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kelas_wali_kelas_id_fkey"
            columns: ["wali_kelas_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      laporan_harian: {
        Row: {
          alfa: number | null
          created_at: string
          created_by: string | null
          face_verified: boolean | null
          guru_id: string | null
          hadir: number | null
          hal_buku: string | null
          id: string
          izin: number | null
          jam: string | null
          jurusan_id: string | null
          kelas_id: string
          keterangan: string | null
          mata_pelajaran_id: string | null
          materi: string
          sakit: number | null
          signature_data: string | null
          siswa_tidak_hadir: Json | null
          tanggal: string
          tujuan_pembelajaran: string | null
          updated_at: string
          verification_method: string | null
        }
        Insert: {
          alfa?: number | null
          created_at?: string
          created_by?: string | null
          face_verified?: boolean | null
          guru_id?: string | null
          hadir?: number | null
          hal_buku?: string | null
          id?: string
          izin?: number | null
          jam?: string | null
          jurusan_id?: string | null
          kelas_id: string
          keterangan?: string | null
          mata_pelajaran_id?: string | null
          materi: string
          sakit?: number | null
          signature_data?: string | null
          siswa_tidak_hadir?: Json | null
          tanggal: string
          tujuan_pembelajaran?: string | null
          updated_at?: string
          verification_method?: string | null
        }
        Update: {
          alfa?: number | null
          created_at?: string
          created_by?: string | null
          face_verified?: boolean | null
          guru_id?: string | null
          hadir?: number | null
          hal_buku?: string | null
          id?: string
          izin?: number | null
          jam?: string | null
          jurusan_id?: string | null
          kelas_id?: string
          keterangan?: string | null
          mata_pelajaran_id?: string | null
          materi?: string
          sakit?: number | null
          signature_data?: string | null
          siswa_tidak_hadir?: Json | null
          tanggal?: string
          tujuan_pembelajaran?: string | null
          updated_at?: string
          verification_method?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "laporan_harian_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laporan_harian_jurusan_id_fkey"
            columns: ["jurusan_id"]
            isOneToOne: false
            referencedRelation: "jurusan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laporan_harian_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laporan_harian_mata_pelajaran_id_fkey"
            columns: ["mata_pelajaran_id"]
            isOneToOne: false
            referencedRelation: "mata_pelajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      mata_pelajaran: {
        Row: {
          created_at: string
          id: string
          kode: string
          nama: string
        }
        Insert: {
          created_at?: string
          id?: string
          kode: string
          nama: string
        }
        Update: {
          created_at?: string
          id?: string
          kode?: string
          nama?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          email: string | null
          face_descriptor: Json | null
          foto_url: string | null
          id: string
          is_approved: boolean
          nama_lengkap: string
          nip: string | null
          no_hp: string | null
          signature_data: string | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          email?: string | null
          face_descriptor?: Json | null
          foto_url?: string | null
          id: string
          is_approved?: boolean
          nama_lengkap: string
          nip?: string | null
          no_hp?: string | null
          signature_data?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          email?: string | null
          face_descriptor?: Json | null
          foto_url?: string | null
          id?: string
          is_approved?: boolean
          nama_lengkap?: string
          nip?: string | null
          no_hp?: string | null
          signature_data?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tahun_ajaran: {
        Row: {
          created_at: string
          id: string
          is_aktif: boolean
          nama: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_aktif?: boolean
          nama: string
        }
        Update: {
          created_at?: string
          id?: string
          is_aktif?: boolean
          nama?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_role: {
        Args: never
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "super_admin" | "badan_harian" | "guru"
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
  public: {
    Enums: {
      app_role: ["super_admin", "badan_harian", "guru"],
    },
  },
} as const
