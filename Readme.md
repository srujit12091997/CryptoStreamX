# Fullstack Crypto Price Streamer

## Overview
This project is a **full-stack web application** that streams real-time cryptocurrency prices from [TradingView](https://www.tradingview.com).  
It was built Fullstack Coding to demonstrate backend–frontend integration, low-latency data streaming, and scalable architecture using modern web technologies.

---

## Tech Stack
- **Frontend:** [Next.js](https://nextjs.org/) (TypeScript, React)  
- **Backend:** [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/) (with TypeScript)  
- **RPC Communication:** [ConnectRPC](https://connectrpc.com/)  
- **Streaming Engine:** [Playwright](https://playwright.dev/) (to fetch live prices from TradingView)  
- **Build & Package:** `pnpm` + `tsx` for TypeScript execution  

---

##  Features
- Add and remove cryptocurrency tickers dynamically.
- Stream **live prices** directly from TradingView (Binance exchange).  
- UI automatically **sorts tickers alphabetically**.  
- Fully observable: Playwright browser runs in **headed mode**, so you can watch automation live.  
- Handles multiple tickers concurrently using a **Ticker Manager**.  
- Graceful shutdown with cleanup of browser instances.  

---

##  Data Streaming
- Target URL pattern:  
https://www.tradingview.com/markets/cryptocurrencies/prices-all/
https://www.tradingview.com/symbols/{ticker}/?exchange=BINANCE/

- Example:  
- `BTCUSD` → `https://www.tradingview.com/symbols/BTCUSD/?exchange=BINANCE`  
- `ETHUSD` → `https://www.tradingview.com/symbols/ETHUSD/?exchange=BINANCE`  
- Extracted via Playwright locators and pushed to frontend using ConnectRPC.  

---

## 🛠️ Getting Started

### 1. Install Dependencies
```bash
pnpm install --recursive

Run code:
buf generate

Start Backend:
cd backend
pnpm dev

Backend will be available at:
http://localhost:4000/connect

Start Frontend
cd frontend
pnpm dev

Frontend will be available at:
http://localhost:3000


-->Usage

Open http://localhost:3000.

Enter a ticker symbol (e.g., BTCUSD, ETHUSD, SOLUSD).

The app will:

Launch Playwright,

Stream the live price from TradingView,

Display it on the UI.

Remove tickers anytime using the ✕ button.

-->Architecture

Backend

Express server with ConnectRPC middleware.

TickerManager ensures one Playwright browser is reused across tickers.

Streams updates as an async generator.

Frontend

Next.js app with client hooks.

Persists tickers in localStorage.

Subscribes to backend streams for live updates.


Evaluation Coverage

✔️ Add/remove tickers
✔️ Real-time price streaming
✔️ Playwright in headed mode
✔️ Logging with console.*
✔️ Alphabetically sorted tickers
✔️ Graceful error handling and shutdown
✔️ Scalable Playwright session management

Running the Submission

To evaluate:

pnpm install --recursive
./run.sh

This script will:

Generate protobuf code (buf generate)

Start backend (pnpm --filter backend dev)

Start frontend (pnpm --filter frontend dev)

Then open:
http://localhost:3000