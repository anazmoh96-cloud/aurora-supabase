# Aurora O-Gyne — Firebase to Supabase Migration

## Step 1: Set Up the Database
1. Go to your Supabase project → **SQL Editor** → **New Query**
2. Paste the entire contents of `schema.sql`
3. Click **Run** — this creates all tables, RLS policies, and triggers

## Step 2: Enable Google Auth (optional)
1. Go to **Authentication** → **Providers** → **Google**
2. Toggle it ON
3. Add your Google OAuth Client ID and Secret
   - Get these from [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials

## Step 3: Install Dependencies
```bash
npm install
```
This installs `@supabase/supabase-js` instead of `firebase`.

## Step 4: Set Environment Variables
Your `.env` file is already pre-filled with your Supabase credentials.
If deploying, set these environment variables on your host:
```
VITE_SUPABASE_URL=https://qrvzqzwioenuvlmldbkg.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Step 5: Run the App
```bash
npm run dev
```

## Key Changes Made
| Old (Firebase) | New (Supabase) |
|---|---|
| `src/firebase.ts` | `src/supabase.ts` |
| `firebase/auth` | `@supabase/supabase-js` auth |
| `firebase/firestore` | Supabase PostgreSQL tables |
| Firestore subcollections | Separate tables with `user_id` FK |
| `serverTimestamp()` | `new Date().toISOString()` |
| Firestore security rules | Row Level Security (RLS) |
| `onAuthStateChanged` | `supabase.auth.onAuthStateChange` |

## Database Column Naming
Supabase uses `snake_case` columns. The code includes compatibility aliases so existing components work without full rewrites.

## Make Yourself an Admin
After signing up, run this in Supabase SQL Editor:
```sql
UPDATE public.users
SET is_admin = TRUE, role = 'admin'
WHERE email = 'your@email.com';
```
