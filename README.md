# 📈 FinTrack: Unified Investment Portfolio Tracker

FinTrack is a professional-grade, full-stack portfolio management application designed for real-time tracking of Turkish Investment Funds (TEFAS), global stocks, and cryptocurrencies. It features a modern, ultra-wide dashboard with multi-language support and live financial data integration.

![Python](https://img.shields.io/badge/Python-3.8+-green.svg)
![React](https://img.shields.io/badge/React-18.0+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## 🌟 Key Features

- **Hybrid Data Sourcing:** Direct integration with `tefas-crawler` for Turkish funds and `yfinance` for global equities/crypto.
- **Dynamic Heatmap Visualization:** High-performance, responsive treemaps (powered by ECharts) for instant asset allocation analysis.
- **Smart Data Table:** Fully sortable columns (Symbol, Value, P/L, etc.) with advanced financial precision.
- **Ultra-Wide Dashboard:** Optimized UI for wide monitors, ensuring large data sets are clear and readable with a "Premium" look.
- **Live Currency Conversion:** Toggle seamlessly between **USD** and **TRY** with real-time exchange rate calculations.
- **Multi-Language Support:** Full interface support for both **Turkish** and **English**.
- **Secure Architecture:** JWT-based authentication and SQLite database for private, local data storage.

## 🛠️ Tech Stack

- **Frontend:** React.js, Vite, ECharts
- **Backend:** FastAPI (Python), SQLAlchemy, JWT Authentication
- **Database:** SQLite
- **Financial APIs:** Yahoo Finance API, TEFAS Crawler

## 📂 Project Structure

```text
FinTrack/
├── backend/            # FastAPI server, Database models & API logic
│   └── dist/           # Compiled Frontend assets (production-ready)
├── frontend/           # React source code (Development)
│   ├── src/
│   │   └── components/ # Core UI Components 
│   └── package.json
├── .gitignore          # Rules for keeping sensitive data (DB/Logs) out of Git
├── README.md           # Project documentation
├── requirements.txt    # Backend dependencies
├── Start_FinTrack.vbs  # Silent startup script (Zero CLI)
└── Run_Hidden.bat      # Background execution logic