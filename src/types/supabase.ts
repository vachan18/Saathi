export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          display_name: string;
          phone: string | null;
          preferred_language: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          helper_available: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          phone?: string | null;
          preferred_language?: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          helper_available?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          phone?: string | null;
          preferred_language?: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          helper_available?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      trusted_contacts: {
        Row: {
          id: string;
          owner_id: string;
          contact_user_id: string | null;
          name: string;
          phone: string;
          relationship: string;
          priority_order: number;
          status: 'pending' | 'verified';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          contact_user_id?: string | null;
          name: string;
          phone: string;
          relationship?: string;
          priority_order: number;
          status?: 'pending' | 'verified';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          contact_user_id?: string | null;
          name?: string;
          phone?: string;
          relationship?: string;
          priority_order?: number;
          status?: 'pending' | 'verified';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      emergency_sessions: {
        Row: {
          id: string;
          victim_id: string;
          client_session_key: string;
          status: 'countdown' | 'active' | 'resolved_safe';
          emergency_type:
            | 'medical'
            | 'safety'
            | 'accident'
            | 'fire'
            | 'natural_disaster'
            | 'other';
          bystander_mode: boolean;
          silent_mode: boolean;
          current_orbit: 1 | 2 | 3;
          latitude: number | null;
          longitude: number | null;
          accuracy_meters: number | null;
          location_confidence: 'high' | 'medium' | 'low' | 'unavailable';
          location_updated_at: string | null;
          manual_landmark: string | null;
          version: number;
          triggered_at: string;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          victim_id: string;
          client_session_key: string;
          status?: 'countdown' | 'active' | 'resolved_safe';
          emergency_type?:
            | 'medical'
            | 'safety'
            | 'accident'
            | 'fire'
            | 'natural_disaster'
            | 'other';
          bystander_mode?: boolean;
          silent_mode?: boolean;
          current_orbit?: 1 | 2 | 3;
          latitude?: number | null;
          longitude?: number | null;
          accuracy_meters?: number | null;
          location_confidence?: 'high' | 'medium' | 'low' | 'unavailable';
          location_updated_at?: string | null;
          manual_landmark?: string | null;
          version?: number;
          triggered_at?: string;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          victim_id?: string;
          client_session_key?: string;
          status?: 'countdown' | 'active' | 'resolved_safe';
          emergency_type?:
            | 'medical'
            | 'safety'
            | 'accident'
            | 'fire'
            | 'natural_disaster'
            | 'other';
          bystander_mode?: boolean;
          silent_mode?: boolean;
          current_orbit?: 1 | 2 | 3;
          latitude?: number | null;
          longitude?: number | null;
          accuracy_meters?: number | null;
          location_confidence?: 'high' | 'medium' | 'low' | 'unavailable';
          location_updated_at?: string | null;
          manual_landmark?: string | null;
          version?: number;
          triggered_at?: string;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      emergency_participants: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          display_name: string;
          role: 'victim' | 'family' | 'trusted_contact' | 'helper';
          status:
            | 'pending'
            | 'notified'
            | 'accepted'
            | 'en_route'
            | 'arrived'
            | 'completed'
            | 'inactive'
            | 'failed'
            | 'queued_offline';
          orbit_tier: 1 | 2 | 3;
          distance_meters: number | null;
          eta_seconds: number | null;
          verified: boolean;
          active: boolean;
          joined_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          display_name: string;
          role: 'victim' | 'family' | 'trusted_contact' | 'helper';
          status?:
            | 'pending'
            | 'notified'
            | 'accepted'
            | 'en_route'
            | 'arrived'
            | 'completed'
            | 'inactive'
            | 'failed'
            | 'queued_offline';
          orbit_tier?: 1 | 2 | 3;
          distance_meters?: number | null;
          eta_seconds?: number | null;
          verified?: boolean;
          active?: boolean;
          joined_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          display_name?: string;
          role?: 'victim' | 'family' | 'trusted_contact' | 'helper';
          status?:
            | 'pending'
            | 'notified'
            | 'accepted'
            | 'en_route'
            | 'arrived'
            | 'completed'
            | 'inactive'
            | 'failed'
            | 'queued_offline';
          orbit_tier?: 1 | 2 | 3;
          distance_meters?: number | null;
          eta_seconds?: number | null;
          verified?: boolean;
          active?: boolean;
          joined_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rescue_tasks: {
        Row: {
          id: string;
          session_id: string;
          title: string;
          description: string;
          category:
            | 'medical_aid'
            | 'transport'
            | 'shelter'
            | 'family_comms'
            | 'emergency_services'
            | 'other';
          priority: 'critical' | 'high' | 'normal';
          status:
            | 'OFFERED'
            | 'ACCEPTED'
            | 'IN_PROGRESS'
            | 'COMPLETED'
            | 'CANCELLED'
            | 'EXPIRED';
          created_by_user_id: string;
          assigned_to_user_id: string | null;
          idempotency_key: string | null;
          version: number;
          progress_note: string | null;
          expires_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          title: string;
          description?: string;
          category?:
            | 'medical_aid'
            | 'transport'
            | 'shelter'
            | 'family_comms'
            | 'emergency_services'
            | 'other';
          priority?: 'critical' | 'high' | 'normal';
          status?:
            | 'OFFERED'
            | 'ACCEPTED'
            | 'IN_PROGRESS'
            | 'COMPLETED'
            | 'CANCELLED'
            | 'EXPIRED';
          created_by_user_id: string;
          assigned_to_user_id?: string | null;
          idempotency_key?: string | null;
          version?: number;
          progress_note?: string | null;
          expires_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          title?: string;
          description?: string;
          category?:
            | 'medical_aid'
            | 'transport'
            | 'shelter'
            | 'family_comms'
            | 'emergency_services'
            | 'other';
          priority?: 'critical' | 'high' | 'normal';
          status?:
            | 'OFFERED'
            | 'ACCEPTED'
            | 'IN_PROGRESS'
            | 'COMPLETED'
            | 'CANCELLED'
            | 'EXPIRED';
          created_by_user_id?: string;
          assigned_to_user_id?: string | null;
          idempotency_key?: string | null;
          version?: number;
          progress_note?: string | null;
          expires_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      emergency_events: {
        Row: {
          id: string;
          session_id: string;
          room_version: number;
          event_type: string;
          actor_user_id: string | null;
          actor_role: string;
          summary: string;
          task_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          room_version?: number;
          event_type: string;
          actor_user_id?: string | null;
          actor_role: string;
          summary: string;
          task_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          room_version?: number;
          event_type?: string;
          actor_user_id?: string | null;
          actor_role?: string;
          summary?: string;
          task_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      emergency_passports: {
        Row: {
          user_id: string;
          full_name: string;
          blood_group: string;
          emergency_contact_name: string;
          emergency_contact_phone: string;
          allergies: string;
          medical_info: string;
          preferred_language: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          share_during_sos: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          full_name: string;
          blood_group?: string;
          emergency_contact_name?: string;
          emergency_contact_phone?: string;
          allergies?: string;
          medical_info?: string;
          preferred_language?: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          share_during_sos?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          full_name?: string;
          blood_group?: string;
          emergency_contact_name?: string;
          emergency_contact_phone?: string;
          allergies?: string;
          medical_info?: string;
          preferred_language?: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          share_during_sos?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      accept_rescue_task: {
        Args: {
          p_task_id: string;
          p_idempotency_key?: string | null;
        };
        Returns: Database['public']['Tables']['rescue_tasks']['Row'];
      };
      transition_rescue_task: {
        Args: {
          p_task_id: string;
          p_next_status: string;
          p_note?: string | null;
        };
        Returns: Database['public']['Tables']['rescue_tasks']['Row'];
      };
      get_responder_emergency_passport: {
        Args: {
          p_session_id: string;
        };
        Returns: {
          full_name: string;
          blood_group: string;
          emergency_contact_name: string;
          emergency_contact_phone: string;
          allergies: string;
          medical_info: string;
          preferred_language: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
          updated_at: string;
        }[];
      };
      revoke_emergency_passport_sharing: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      log_emergency_note: {
        Args: {
          p_session_id: string;
          p_note: string;
        };
        Returns: Database['public']['Tables']['emergency_events']['Row'];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
