# 🏥 Medical Store — Next.js Frontend

Frontend for the Medical Store Management System built with **Next.js 14 + TypeScript + Tailwind CSS**.

## 🚀 Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure API URL
cp .env.local.example .env.local
# Edit .env.local → set NEXT_PUBLIC_API_URL=http://your-backend:8000

# 3. Run dev server
npm run dev
```

Open **http://localhost:3000**

## 📄 Pages

| Route | Page |
|---|---|
| `/` | Dashboard — stats, charts, expiry alerts |
| `/medicines` | Medicines CRUD + stock info |
| `/suppliers` | Suppliers CRUD |
| `/purchases` | Purchase entry → auto-creates batches |
| `/customers` | Customers CRUD |
| `/orders` | POS — create draft, confirm, cancel, invoice |
| `/payments` | Record payments against confirmed orders |
| `/alerts` | Expiry / low-stock / expired alerts |
| `/reports` | Sales charts, top medicines, day-wise summary |

## 🛠️ Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Recharts** — charts
- **Axios** — API calls
- **react-hot-toast** — notifications
- **lucide-react** — icons
