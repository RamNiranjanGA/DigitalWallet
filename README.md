# ApexWallet — Production-Grade Digital Wallet Application

ApexWallet is a fully functional, premium-designed Digital Wallet application. It leverages a modern full-stack architecture to ensure atomic transaction execution, secure Row Level Security (RLS) policies, and live real-time synchronization.

---

## Technical Stack
- **Frontend**: React (Vite), React Router Dom (v6), Zustand (State), TailwindCSS (v3), Lucide Icons, React Hot Toast.
- **Backend**: Node.js, Express, Zod (Request Validation), Helmet & CORS (Security), express-rate-limit.
- **Database & Auth**: Supabase (Postgres, Row Level Security, Supabase Auth).
- **Realtime updates**: Supabase Realtime (Replication channels).

---

## 1. Database Setup (Supabase Console)

1. Create a new project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in your Supabase dashboard and click **New query**.
3. Copy the contents of the database schema from [supabase/schema.sql](file:///d:/PROJECTS/Digital%20Wallet/supabase/schema.sql) and execute it. This script will:
   - Create `profiles`, `wallets`, and `transactions` tables.
   - Add automated triggers to create a wallet and user profile on signup.
   - Enforce Row Level Security (RLS) policies on all tables so users can only view their own records.
   - Create the `transfer_money` Postgres RPC function to execute atomic P2P transfers.
   - Create the `topup_wallet_balance` Postgres RPC function.

### Enable Realtime Replication
To allow the frontend dashboard to update balances and list transactions in real-time:
1. Go to **Database** -> **Replication** in the Supabase console.
2. Select the **supabase_realtime** publication.
3. Toggle/Enable replication for the `wallets` and `transactions` tables.

---

## 2. Backend Setup (`/backend`)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the sample environment file and configure your credentials:
   ```bash
   cp .env.example .env
   ```
3. Edit `.env` to supply your Supabase parameters:
   - `PORT`: Server port (default `5000`).
   - `SUPABASE_URL`: Your Supabase Project API URL.
   - `SUPABASE_ANON_KEY`: Your Supabase API Anon Key (used for client proxy setups).
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase Service Role Key (**Secret** - bypasses RLS to credit balances atomically).
   - `JWT_SECRET`: Copy the **JWT Secret** from your Supabase Project Settings (Settings -> API -> JWT Settings -> JWT Secret).

4. Run the Express server:
   - **Development mode** (auto-restart with Nodemon):
     ```bash
     npm run dev
     ```
   - **Production mode**:
     ```bash
     npm start
     ```

The backend server will launch on `http://localhost:5000`. You can check the health status of the API at `http://localhost:5000/health`.

---

## 3. Frontend Setup (`/frontend`)

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Create a local environment variables file:
   ```bash
   nano .env
   ```
   Or use a text editor to create `frontend/.env` with the following variables:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_API_URL=http://localhost:5000/api
   ```
3. Start the Vite React hot-reloading development server:
   ```bash
   npm run dev
   ```

Open your browser and navigate to `http://localhost:5173`.

---

## 4. Key Implementation Details & Testing

### Simulated Top-Up Gateway & Failed Transactions
To test transaction failures inside the mock billing dashboard:
- Go to the **Top Up** page in the UI.
- Entering any positive amount will trigger a simulated processing status for 1.5 seconds and complete successfully.
- To test the **Failed status flow**, enter exactly **`$420.00`**. The simulator will trigger a gateway payment failure, recording the transaction as `failed` without updating your wallet balance.

### Atomic P2P Transfers
P2P transfers are performed in a single database transaction via the Postgres function `transfer_money`. This ensures:
- Race conditions are blocked (locked rows via `FOR UPDATE` until completion).
- The transaction succeeds completely (both debiting the sender and crediting the receiver) or is rolled back fully if any check fails (e.g., sender has insufficient funds).

### Row Level Security (RLS)
The client library utilizes JWTs representing the logged-in session. Supabase RLS policies enforce:
- A user can only fetch their own wallet and balance (`wallets` table `SELECT` only).
- A user can only fetch transactions where their wallet ID is the sender or receiver.
- Direct balance updates are prohibited on client networks; all balance changes must go through the secure backend API.
