# How to Run the Cyberbullying Detection System

This project is a full-stack, multilingual cyberbullying detection platform composed of four services:

| Service | Tech Stack | Default Port | Purpose |
| :--- | :--- | :--- | :--- |
| **Database** (`db`) | PostgreSQL 15+ | `5432` | Stores users, text submissions, ML predictions, reports, and audit logs |
| **ML Service** (`ml-service`) | Python, FastAPI, `unitary/toxic-bert` | `5000` | Detects/translates text and classifies toxicity (`SAFE`, `OFFENSIVE`, `BULLYING`) |
| **Backend** (`backend`) | Java 17, Spring Boot 3.2.4, Maven | `8080` | REST API, JWT authentication, rate limiting, and orchestration |
| **Frontend** (`frontend`) | React 19, Vite | `5173` | Web UI for text analysis, history, reports, and admin dashboard |

---

## Important Note Before Running

`ml-service/app/main.py` imports `deep_translator` and `langdetect`, which are not currently listed in `ml-service/requirements.txt`:

- If you run **locally**, install them explicitly alongside `requirements.txt` (shown in Step 2 below).
- If you run **with Docker**, add `deep-translator` and `langdetect` to `ml-service/requirements.txt` before running `docker compose up --build` so the container starts without a `ModuleNotFoundError`.

---

## Option 1: Run Locally (Without Docker)

### Prerequisites
- **PostgreSQL** (configured for local port `5432`)
- **Python 3.9+** and `pip`
- **Java 17 (JDK)** and **Maven** (`mvn`)
- **Node.js 18+** and `npm`
- **Internet connection** on first run (to download `unitary/toxic-bert` from Hugging Face and to translate non-English text via MyMemoryTranslator)

### Step 1: Set Up PostgreSQL
By default, `backend/src/main/resources/application.properties` connects to:
- **URL:** `jdbc:postgresql://localhost:5432/cyberbullying_db`
- **Username:** `postgres`
- **Password:** `admin`

1. Ensure PostgreSQL is running and create the database:
   ```sql
   CREATE DATABASE cyberbullying_db;
   ```
2. *(Optional)* Initialize schema manually using `database/init.sql` (Spring Boot JPA is also configured with `spring.jpa.hibernate.ddl-auto=update`, so tables will be created automatically on startup):
   ```powershell
   psql -U postgres -d cyberbullying_db -f database/init.sql
   ```
3. *(Windows PostgreSQL 16 helper)* If you forgot the `postgres` password or haven't created `cyberbullying_db`, you can right-click `reset_postgres.bat` in the project root and **Run as Administrator** to set the `postgres` password to `admin` and create `cyberbullying_db`.

### Step 2: Start the ML Service (Port `5000`)
Open a terminal in the project root (`cyberbullying/`):

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install deep-translator langdetect
uvicorn app.main:app --host 0.0.0.0 --port 5000
```

> **First run note:** Loading `unitary/toxic-bert` will download the model weights (~440 MB) from Hugging Face. Wait until you see `Model loaded successfully!` in the terminal.

### Step 3: Start the Spring Boot Backend (Port `8080`)
Open a second terminal in the project root (`cyberbullying/`):

```powershell
cd backend
mvn spring-boot:run
```

If you need to run backend unit tests first:
```powershell
mvn test
```

### Step 4: Start the React Frontend (Port `5173`)
Open a third terminal in the project root (`cyberbullying/`):

```powershell
cd frontend
npm install
npm run dev
```

---

## Option 2: Run with Docker Compose

### Prerequisites
- **Docker Desktop** (or Docker Engine + Docker Compose)

1. Ensure `deep-translator` and `langdetect` are added to `ml-service/requirements.txt`:
   ```text
   deep-translator
   langdetect
   ```
2. From the project root (`cyberbullying/`), build and start all containers:
   ```powershell
   docker compose up --build
   ```
3. To stop all containers:
   ```powershell
   docker compose down
   ```

> Note: Inside `docker-compose.yml`, the PostgreSQL container uses password `postgres` (overriding `application.properties` via `SPRING_DATASOURCE_PASSWORD=postgres`).

---

## Accessing the Application

Once all services are running:

- **Web App (Frontend):** http://localhost:5173
- **Backend API Base URL:** http://localhost:8080
- **Swagger / OpenAPI Docs:** http://localhost:8080/swagger-ui.html
- **ML Service Docs (FastAPI):** http://localhost:5000/docs

### User Roles & First Login
- Registering via `/register` creates a user with role `USER`.
- To access `/admin` (`ADMIN`) or `/reports` (`MODERATOR` / `ADMIN`), update the user's `role` column in PostgreSQL after registering:
  ```sql
  UPDATE users SET role = 'ADMIN' WHERE email = 'your-email@example.com';
  ```

---

## Troubleshooting

- **`ModuleNotFoundError: No module named 'deep_translator'` or `'langdetect'`**: Run `pip install deep-translator langdetect` in the ML service environment (or add them to `ml-service/requirements.txt`).
- **Database connection refused / authentication failed**: Verify PostgreSQL is running on port `5432`, `cyberbullying_db` exists, and `spring.datasource.password` in `backend/src/main/resources/application.properties` matches your local PostgreSQL password (default in config: `admin`).
- **Port already in use**: Ensure ports `5432`, `5000`, `8080`, and `5173` are free before starting the services.
- **ML inference timeout on first request**: Wait until `uvicorn` prints `Model loaded successfully!` before sending requests from the frontend or backend.

---

## Local PC Setup Details (Configured on This Machine)

The following local environment was configured on this PC:

1. **PostgreSQL 16 (Portable)** at `C:\Users\kajal\pgsql16` (data directory: `C:\Users\kajal\pgsql16\data`, database: `cyberbullying_db`, username: `postgres`, password: `admin`):
   ```powershell
   C:\Users\kajal\pgsql16\pgsql\bin\postgres.exe -D C:\Users\kajal\pgsql16\data -p 5432
   ```
2. **ML Service** (Python 3.12 virtual environment at `ml-service\.venv` with `unitary/toxic-bert` cached):
   ```powershell
   cd ml-service
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 5000
   ```
3. **Spring Boot Backend** (using JDK 22 and the cached Maven 3.9.16 binary):
   ```powershell
   cd backend
   $env:JAVA_HOME = "C:\Program Files\Java\jdk-22"
   & "C:\Users\kajal\.m2\wrapper\dists\apache-maven-3.9.16-bin\5grr65jo27hi51sujmtcldfovl\apache-maven-3.9.16\bin\mvn.cmd" spring-boot:run
   ```
4. **React Frontend**:
   ```powershell
   cd frontend
   npm run dev
   ```

