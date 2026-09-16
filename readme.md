# ERP System

An ERP system under active development with a Spring Boot REST API, a React frontend, and MySQL persistence.

## Project Status

### Completed

- Spring Boot backend initialized with Java 17 and Spring Boot 3.5.5.
- REST endpoint available at `GET /api/hello`.
- Standard API response DTO with message and status fields.
- Initial JPA `User` entity with `id`, `name`, `email`, `password`, and `role` fields.
- User repository and service layer added for creating and listing users.
- React 19 frontend initialized with Vite.

### In Progress

- Build the ERP frontend screens and connect them to the backend API.
- Add REST controllers for user creation and user listing.
- Define the MySQL schema and seed data.
- Add validation, authentication, error handling, and automated tests.

## Tech Stack

- Java 17
- Spring Boot 3.5.5
- Spring Web
- Spring Data JPA / Hibernate
- MySQL
- React 19
- Vite 7
- Maven

## Project Structure

```text
backend/   Spring Boot application and REST API
database/  Database schema and seed scripts
docs/      Project documentation and interview preparation
frontend/  React/Vite application
```

## Running Locally

### Backend

From the `backend` directory:

```bash
mvn spring-boot:run
```

The backend runs on the default Spring Boot port, `http://localhost:8080`.

Test the initial endpoint:

```text
GET http://localhost:8080/api/hello
```

### Frontend

From the `frontend` directory:

```bash
npm install
npm run dev
```

Vite will display the local frontend URL in the terminal.

## Database

Database setup is not complete yet. MySQL configuration and the production schema will be added as the persistence layer is implemented. See [database/README.md](database/README.md) for the current database notes.
