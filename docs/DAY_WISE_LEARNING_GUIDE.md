# 🎓 Malgudi ERP — Beginner-to-Deployment Day-Wise Learning Guide

Welcome! This guide is written as a step-by-step teacher's handbook so you can understand **every single layer** of this project—from how a button click in React reaches MySQL, to how SQL vs MongoDB work, to how you deploy this online.

---

## 📅 Day 1: The Big Picture (How Web Apps Work)

Every modern web application has **3 main layers**:

1. **Frontend (What the user sees & clicks):**
   - Built with **React 19 + Vite** (`frontend/`), running on `http://localhost:5173`.
   - Sends requests (like *"Give me all companies"* or *"Save this quotation"*) to the backend using `fetch()`.
2. **Backend (The Brain & Security Guard):**
   - Built with **Java 17 + Spring Boot 3.5** (`backend/`), running on `http://localhost:8080`.
   - Checks business rules, calculates GST/totals, and talks to the database.
3. **Database (The Permanent Memory):**
   - **MySQL** (`erp_db`), running on port `3306`.
   - Stores Companies, Users, Quotations, and Line Items permanently on disk.

### Bonus: How Malgudi BI Hub Fits In
- **Malgudi BI Hub** (`http://localhost:3000`, Node.js + Express) is your **Analytics Dashboard** (reads Excel/JSON leads and draws charts).
- **Malgudi ERP** (`http://localhost:5173` + `8080`) is your **Operational System** (creates official Quotations and saves them in MySQL).
- They talk over HTTP/JSON! The ERP calls `GET http://localhost:3000/api/leads` to pull leads into the Quotation Builder.

---

## 📅 Day 2: Frontend Deep Dive (React 19 + Vite)

Look inside `frontend/src/`:
- **`main.jsx`**: The entry point. It mounts `<App />` into `<div id="root">` in `index.html`.
- **`App.jsx`**: Decides *which screen* to show:
  - If `session` is `null` → shows `<LoginPage />`.
  - If `session` exists → shows `<DashboardView />`.
  - Also reads URL query parameters (`?customer=...&product=...`) when opened from Malgudi BI Hub!
- **`components/LoginPage.jsx`**:
  - `useEffect()` runs once when the page loads and fetches `GET /api/companies/active`.
  - `useState()` stores `selectedCompanyId`, `email`, `password`, and `errorMessage`.
- **`components/QuotationBuilder.jsx`**:
  - Pulls leads from `http://localhost:3000/api/leads`.
  - Uses `data/craneTemplates.js` to load engineering specs (`EOT Crane`, `Jib Crane`, `Gantry Crane`, `Hoist`, `LCS Crane`).
  - Sends `POST http://localhost:8080/api/quotations` to save, and uses `@media print` CSS + `window.print()` to export a clean PDF.

**Key React Concepts for Interviews:**
- **State (`useState`)**: Component memory that re-renders the UI when changed.
- **Effect (`useEffect`)**: Runs side-effects like API calls when a component mounts.
- **Props**: Data passed from parent to child (e.g., `userSession` passed from `App` → `DashboardView` → `QuotationBuilder`).

---

## 📅 Day 3: Backend Deep Dive (Spring Boot Layered Architecture)

Inside `backend/src/main/java/com/erp/`, code is organized into **4 clean layers**:

```text
Browser (React) ──▶ Controller ──▶ Service ──▶ Repository ──▶ MySQL Database
```

1. **`entity/` (Database Tables as Java Classes)**
   - `Company.java` → `companies` table
   - `User.java` → `users` table (linked to `Company` via `@ManyToOne`)
   - `Quotation.java` → `quotations` table
   - `QuotationItem.java` → `quotation_items` table (`@ManyToOne` back to `Quotation`)
2. **`repository/` (Database Queries without SQL)**
   - Interfaces extending `JpaRepository<Entity, Long>`.
   - Example: `findByEmailAndCompanyId(email, companyId)` — Spring Data JPA writes the SQL `SELECT` automatically!
3. **`service/` (Business Logic)**
   - `AuthService.java`: Checks if user belongs to the selected company and verifies password.
   - `QuotationService.java`: Auto-generates quote numbers (`QT-MCE-CRANES-2026-001`), calculates subtotal, Packing/Forwarding, CGST+SGST vs IGST, and uses `@Transactional` so parent + items save together safely.
4. **`controller/` (REST API Endpoints)**
   - `@RestController` exposes URLs like `/api/auth/login`, `/api/companies/active`, `/api/quotations`.
5. **`dto/` (Data Transfer Objects)**
   - `LoginRequest`, `LoginResponse`, `CompanyDto`, `QuotationRequest`.
   - **Why DTOs?** So we never expose raw database entities (or passwords!) directly to the frontend.

---

## 📅 Day 4: Connecting Databases — SQL (MySQL) vs NoSQL (MongoDB)

### How Our MySQL Connection Works (`application.properties`)
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/erp_db
spring.datasource.username=root
spring.datasource.password=123456789
spring.jpa.hibernate.ddl-auto=update
```
- **Why MySQL for an ERP?**
  - ERPs need **ACID transactions** and strict **relationships** (e.g., a `QuotationItem` cannot exist without a `Quotation`, and a `Quotation` must belong to a `Company`).
  - `ddl-auto=update` tells Hibernate to auto-create/update tables in `erp_db` when Spring Boot starts.

### How to Connect MongoDB Instead (If Needed in Another Project)
If you ever build a service with **MongoDB** (NoSQL document database) in Spring Boot:
1. Replace `spring-boot-starter-data-jpa` + `mysql-connector-j` in `pom.xml` with:
   ```xml
   <dependency>
       <groupId>org.springframework.boot</groupId>
       <artifactId>spring-boot-starter-data-mongodb</artifactId>
   </dependency>
   ```
2. Update `application.properties`:
   ```properties
   spring.data.mongodb.uri=mongodb://localhost:27017/erp_db
   # Or MongoDB Atlas cloud URI:
   # spring.data.mongodb.uri=mongodb+srv://<user>:<password>@cluster0.mongodb.net/erp_db
   ```
3. Replace `@Entity` with `@Document(collection = "quotations")` and `JpaRepository` with `MongoRepository<Quotation, String>`.

**Interview Rule of Thumb:**
- Use **SQL (MySQL / PostgreSQL)** for structured, relational, financial/ERP data (Invoices, Quotations, Orders).
- Use **NoSQL (MongoDB)** for unstructured/flexible logs, catalogs, or rapid schema changes.

---

## 📅 Day 5: CORS, Multi-Company Login & Security

- **What is CORS (`CorsConfig.java`)?**
  - Browsers block port `5173` (React) from calling port `8080` (Spring Boot) by default for security.
  - `CorsConfig.java` explicitly tells Spring Boot: *"Allow `GET, POST, PUT, PATCH, DELETE` from `http://localhost:5173`."*
- **Multi-Company (Multi-Tenancy):**
  - Every `User` and every `Quotation` has a `company_id`.
  - When you log in to `MCE-CRANES`, you only see `MCE-CRANES` quotations.
- **Next Production Upgrade:** Replace plain password check in `AuthService.java` with **BCryptPasswordEncoder** + **JWT (JSON Web Tokens)**.

---

## 📅 Day 6: End-to-End Local Run Checklist

Run all 3 services in separate terminals to see the full ecosystem work together:

1. **Start MySQL** and ensure `erp_db` exists:
   ```sql
   CREATE DATABASE IF NOT EXISTS erp_db;
   ```
2. **Start Malgudi BI Hub (Port 3000):**
   ```powershell
   cd "C:\Users\Project Engineer\harsh\Dashboard\malgudi-hub\backend"
   node server.js
   ```
3. **Start ERP Backend (Port 8080):**
   ```powershell
   cd "C:\Users\Project Engineer\harsh\erp-system\backend"
   mvn spring-boot:run
   ```
4. **Start ERP Frontend (Port 5173):**
   ```powershell
   cd "C:\Users\Project Engineer\harsh\erp-system\frontend"
   npm run dev
   ```

---

## 📅 Day 7: Deployment Guide (Going Live)

When you are ready to deploy from your laptop to a real server/cloud:

1. **Database (MySQL):**
   - Host on **AWS RDS**, **Railway**, **PlanetScale**, or **Aiven**.
   - Change `spring.jpa.hibernate.ddl-auto=validate` and use **Flyway** migrations in production.
2. **Backend (Spring Boot JAR):**
   - Package into a single executable `.jar`:
     ```powershell
     cd backend
     mvn clean package -DskipTests
     ```
   - Run on a Linux VPS / Render / Railway / AWS EC2:
     ```bash
     java -jar target/erp-backend-0.0.1-SNAPSHOT.jar
     ```
   - Pass DB credentials via **Environment Variables** (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_PASSWORD`), never hardcode passwords in Git!
3. **Frontend (React Static Build):**
   - Build optimized static files:
     ```powershell
     cd frontend
     npm run build
     ```
   - Deploy the `dist/` folder to **Vercel**, **Netlify**, or **Nginx**.
   - Update API base URLs from `http://localhost:8080` to an environment variable (`import.meta.env.VITE_API_URL`).
