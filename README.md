<div align="center">

<!-- # 💸 Where Is My Money? -->

<p align="center">
  <img src="./src/assets/whereismymoney.svg" width="400" height="auto">
</p>

💸 **Smart personal finance — track, budget, and take control of your money.** 💸

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20DB-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>

---

## 📋 Description

**Where Is My Money?** is a personal finance web application that lets you manage your income, expenses, budgets, bills, and recurring services from a single place — with secure authentication and cloud-synced data powered by **Supabase**.

---

## ✨ Features

| Module                      | Description                                                        |
| --------------------------- | ------------------------------------------------------------------ |
| 🏠 **Dashboard (Home)**     | Balance summary, recent income and expenses with charts            |
| ➕ **Transactions**         | Record and edit income and expenses with categories and status     |
| 📊 **Budgets**              | Set spending limits per category and track progress in real time   |
| 🧾 **Bills**                | Manage pending bills and mark them as paid                         |
| 🔄 **Recurring Services**   | Track subscriptions and services with their next payment date      |
| 👤 **Profile**              | Currency settings, avatar, and account details                     |
| 🔐 **Authentication**       | Secure sign-up and login via Supabase Auth                         |

---

## 🛠️ Tech Stack

- **Frontend**: React 19 + TypeScript
- **Build tool**: Vite 6
- **Styles**: Tailwind CSS 4
- **Backend / DB**: Supabase (PostgreSQL + Auth + Row Level Security)
- **Charts**: Recharts
- **Animations**: Motion (Framer Motion)
- **Icons**: Lucide React
- **Notifications**: React Hot Toast
- **Number formatting**: React Number Format
- **AI**: Google GenAI SDK

---

## 🚀 Running Locally

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A [Supabase](https://supabase.com/) account and project

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/your-username/whereismymoney.git
cd whereismymoney
```

**2. Install dependencies**

```bash
npm install
```

**3. Set up environment variables**

Create a `.env` file at the root of the project (or edit the existing one):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
```

> Get these values at: [supabase.com/dashboard](https://supabase.com/dashboard) → your project → **Settings** → **API**

**4. Set up the database**

Run the `schema.sql` file in the **SQL Editor** of your Supabase project. This script creates the following tables:

- `transactions` — Income and expense records
- `budgets` — Per-category spending budgets
- `bills` — Bills with due dates
- `recurring_services` — Recurring subscriptions and services

All tables have **Row Level Security (RLS)** enabled so each user can only access their own data.

**5. Start the development server**

```bash
npm run dev
```

The app will be available at: [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
whereismymoney/
├── src/
│   ├── components/        # Reusable components (Layout, Logo)
│   ├── screens/           # App screens
│   │   ├── Landing.tsx    # Welcome / landing page
│   │   ├── Login.tsx      # Authentication
│   │   ├── Home.tsx       # Main dashboard
│   │   ├── AddTransaction.tsx  # Create / edit transactions
│   │   ├── Bills.tsx      # Bill management
│   │   ├── Budgets.tsx    # Budget tracking
│   │   └── Profile.tsx    # User profile
│   ├── lib/
│   │   └── supabase.ts    # Supabase client
│   ├── App.tsx            # Root component and navigation
│   └── index.css          # Global styles
├── schema.sql             # Supabase database schema
├── .env                   # Environment variables (do not commit)
├── .env.example           # Environment variable template
└── vite.config.ts         # Vite configuration
```

---

## 📜 Available Scripts

| Command           | Description                                      |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Start the development server on port 3000        |
| `npm run build`   | Build the app for production                     |
| `npm run preview` | Preview the production build locally             |
| `npm run lint`    | Type-check with TypeScript                       |
| `npm run clean`   | Remove the `dist` folder                         |

---

## 🔒 Security

- Authentication managed by **Supabase Auth**
- Data protected with **Row Level Security (RLS)** in PostgreSQL
- Sensitive variables stored in `.env` (excluded from the repository via `.gitignore`)

---

## 📄 License

Distributed under the **Apache 2.0** license. See the `LICENSE` file for more details.
