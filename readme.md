# 🏗️ Malgudi ERP System

Enterprise Resource Planning (ERP) web application built with **Java 17**, **Spring Boot 3.5**, **React 19 + Vite**, and **MySQL**, integrated with **Malgudi BI Hub** for lead-to-quotation workflows.

---

## ✨ Implemented Modules

1. **Multi-Company Login & Tenant Isolation**
   - Supports multiple legal entities (`MCE-CRANES`, `MCE-SPARES`, `MCE-AUTO`).
   - Company-scoped authentication (`findByEmailAndCompanyId`) with one-click demo accounts.
2. **Techno-Commercial Crane Quotation Generator**
   - **Live Lead Import** from Malgudi BI Hub (`GET http://localhost:3000/api/leads`) or direct launch via **"📄 Quote"** button in BI Hub.
   - **Dynamic Engineering Templates** for **EOT Crane**, **Jib Crane**, **Gantry Crane**, **Hoist**, and **LCS Crane**.
   - **Auto GST Logic** (`CGST+SGST` for intra-state vs `IGST` for inter-state), Packing & Forwarding, and line-item totals.
   - **Save to MySQL** (`POST /api/quotations`), **Saved Quotations History**, and **A4 Print / Save as PDF** letterhead view.

---

## 📁 Project Structure

```text
erp-system/
├── backend/                          # Spring Boot 3.5 (Port 8080)
│   ├── pom.xml
│   └── src/main/java/com/erp/
│       ├── config/                   # CorsConfig, DataInitializer
│       ├── controller/               # AuthController, CompanyController, QuotationController
│       ├── dto/                      # LoginRequest/Response, CompanyDto, QuotationRequest
│       ├── entity/                   # Company, User, Quotation, QuotationItem
│       ├── repository/               # JpaRepository interfaces
│       └── service/                  # AuthService, CompanyService, QuotationService
├── frontend/                         # React 19 + Vite 7 (Port 5173)
│   └── src/
│       ├── components/               # LoginPage, DashboardView, QuotationBuilder
│       ├── data/                     # craneTemplates.js
│       ├── App.jsx
│       └── styles.css
├── database/                         # SQL schema notes
└── docs/
    ├── DAY_WISE_LEARNING_GUIDE.md    # Beginner-to-Deployment Step-by-Step Guide
    └── Interview Prep                # Git & interview concepts
```

---

## 🚀 Quick Start

1. **Create MySQL Database:**
   ```sql
   CREATE DATABASE IF NOT EXISTS erp_db;
   ```
2. **Start Backend (Port 8080):**
   ```powershell
   cd backend
   mvn spring-boot:run
   ```
3. **Start Frontend (Port 5173):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. *(Optional)* **Start Malgudi BI Hub (Port 3000)** to pull live leads:
   ```powershell
   cd "../../Dashboard/malgudi-hub/backend"
   node server.js
   ```

---

## 📖 Learning & Interview Guide

New to Full-Stack Development? Read the step-by-step guide in [`docs/DAY_WISE_LEARNING_GUIDE.md`](docs/DAY_WISE_LEARNING_GUIDE.md) covering:
- Frontend (React) → Backend (Spring Boot) → Database (MySQL & MongoDB)
- Multi-company architecture & CORS
- Linking BI Hub + ERP
- Production Deployment
