/**
 * Configuration Supabase pour le frontend
 * 
 * Note: Ce fichier est optionnel. Vous pouvez utiliser:
 * - Option 1: Supabase Auth + Database (direct depuis frontend)
 * - Option 2: Votre API FastAPI backend (recommandé pour plus de contrôle)
 */

// Si vous voulez utiliser Supabase directement depuis le frontend:
// 1. Installer le client: npm install @supabase/supabase-js
// 2. Décommenter le code ci-dessous

/*
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Exemple d'utilisation:
// 
// // Récupérer des données
// const { data, error } = await supabase
//   .from('salles')
//   .select('*')
//
// // Authentification
// const { data, error } = await supabase.auth.signUp({
//   email: 'example@email.com',
//   password: 'example-password',
// })
*/

// Pour l'instant, nous utilisons l'API FastAPI backend
export default null
