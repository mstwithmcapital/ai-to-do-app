import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase environment variables. Please check your .env file.');
}

export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            tasks: {
                Row: {
                    id: string
                    user_id: string
                    title: string
                    type: 'task' | 'reminder' | 'note'
                    priority: 'low' | 'medium' | 'high'
                    due_date: string | null
                    recurrence: string | null
                    is_completed: boolean
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id?: string
                    title: string
                    type?: 'task' | 'reminder' | 'note'
                    priority?: 'low' | 'medium' | 'high'
                    due_date?: string | null
                    recurrence?: string | null
                    is_completed?: boolean
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    title?: string
                    type?: 'task' | 'reminder' | 'note'
                    priority?: 'low' | 'medium' | 'high'
                    due_date?: string | null
                    recurrence?: string | null
                    is_completed?: boolean
                    created_at?: string
                }
            }
        }
    }
}

export const supabase = createClient<Database>(
    supabaseUrl || '',
    supabaseAnonKey || ''
);
