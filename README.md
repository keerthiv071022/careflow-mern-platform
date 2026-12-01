
# 🏥 CareFlow

### Smart Clinic Appointment & Patient Queue Management System

CareFlow is a full-stack MERN web application designed to simplify clinic appointment booking, patient check-in, queue management, and daily clinic operations.

It provides dedicated dashboards for patients, doctors, and reception staff through a responsive and modern user interface.

## 🌐 Live Application

- Frontend: https://careflow-mern-platform.vercel.app
- Backend: https://careflow-mern-platform.onrender.com
- GitHub: https://github.com/keerthiv071022/careflow-mern-platform

## ✨ Key Features

### Patient Module

- Secure registration and login
- Browse doctors by name and specialty
- View doctor profiles and availability
- Book appointments online
- View appointment history
- Cancel appointments
- Track live queue status
- View token numbers and estimated waiting time

### Doctor Module

- Dedicated doctor dashboard
- View daily appointments
- Manage weekly availability
- Block unavailable dates
- Manage patient queues
- Start and complete consultations

### Staff Module

- Dedicated reception dashboard
- Manage daily appointments
- Register walk-in patients
- Check in patients
- Generate sequential queue tokens
- Manage doctor-wise queues
- View daily operational reports
- Export reports as CSV

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Icons | Lucide React |
| Charts | Recharts |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| API Communication | Axios |
| Date and Time | Luxon |
| Version Control | Git, GitHub |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Patient] --> D[React Frontend]
    B[Doctor] --> D
    C[Reception Staff] --> D
    D --> E[Express REST API]
    E --> F[Authentication and Authorization]
    F --> G[Application Services]
    G --> H[(MongoDB Atlas)]
```

## 📁 Project Structure

```text
CareFlow/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── vercel.json
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── utils/
│   ├── server.js
│   └── package.json
├── .gitignore
└── README.md
```

## 🔐 Security and Data Integrity

- JWT-based authentication
- Role-based access control
- Password hashing using bcrypt
- Protected API endpoints
- Environment-based configuration
- CORS configuration
- Input validation
- MongoDB transactions
- Unique database indexes
- Concurrent appointment conflict prevention
- Sequential queue token generation
- Duplicate walk-in request protection using idempotency keys
- Separate development and production databases

## ⚙️ Local Installation

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Git

### 1. Clone the repository

```bash
git clone https://github.com/keerthiv071022/careflow-mern-platform.git
cd careflow-mern-platform
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=30d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
SEED_DOCTOR_PASSWORD=your_doctor_password
SEED_STAFF_PASSWORD=your_staff_password
```

Use strong, unique seed passwords with at least 12 characters.

### 3. Seed demo accounts

```bash
npm run seed
```

### 4. Start the backend

```bash
npm run dev
```

Backend URL:

http://localhost:5000

### 5. Configure the frontend

Open another terminal.

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder.

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend.

```bash
npm run dev
```

Frontend URL:

http://localhost:5173

## 📡 REST API Endpoints

### Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |
| GET | /api/auth/me |

### Doctors

| Method | Endpoint |
|---|---|
| GET | /api/doctors |
| GET | /api/doctors/:id |
| GET | /api/doctors/:id/slots |

### Appointments

| Method | Endpoint |
|---|---|
| POST | /api/appointments |
| GET | /api/appointments/mine |
| PATCH | /api/appointments/:id/cancel |
| PATCH | /api/appointments/:id/check-in |
| PATCH | /api/appointments/:id/complete |

### Doctor Dashboard

| Method | Endpoint |
|---|---|
| GET | /api/doctor/appointments |
| GET | /api/doctor/availability |
| PATCH | /api/doctor/availability |

### Staff Dashboard

| Method | Endpoint |
|---|---|
| GET | /api/staff/appointments |
| POST | /api/staff/walk-ins |
| GET | /api/staff/reports/daily |

### Queue Management

| Method | Endpoint |
|---|---|
| GET | /api/queues/:doctorId |
| POST | /api/queues/:doctorId/start-next |

## 🔄 Appointment Workflow

```mermaid
flowchart TD
    A[Online Booking or Walk-in] --> B[Booked]
    B --> C[Staff Check-in]
    C --> D[Token Assigned]
    D --> E[Waiting Queue]
    E --> F[Consultation Started]
    F --> G[Consultation Completed]
    B --> H[Cancelled]
```

## 🗄️ Database Collections

- Users
- Doctors
- Appointments
- Queue Counters
- Queue States

The application uses MongoDB transactions and database indexes to maintain consistency during concurrent booking and queue operations.

Clinic operations use the Asia/Kolkata timezone.

## 🧪 Testing

The project includes automated tests for:

- Concurrent appointment booking
- Overlapping patient appointments
- Unauthorized API access
- Concurrent patient check-in
- Sequential token generation
- Queue progression
- Repeated consultation completion
- Doctor availability conflicts
- Duplicate walk-in requests

Run these scripts against an isolated development environment, not the production database.

## 👤 Demo Access

Patients can register directly through the application.

Doctor and staff demo accounts are provisioned using the database seed script.

Production demo credentials are shared privately with authorized project evaluators.

## 🚀 Deployment

- Frontend deployed on Vercel
- Backend deployed on Render
- Database hosted on MongoDB Atlas
- Source code maintained on GitHub

The Render free instance may take approximately 50 seconds or longer to respond after a period of inactivity.

## 🔮 Future Enhancements

- Appointment reminder notifications
- Online consultation support
- Multiple clinic branches
- Advanced reporting and analytics
- Multilingual support
- Online payment integration

## ⚠️ Disclaimer

CareFlow is an educational internship project created for demonstration purposes.

Doctor profiles and demonstration records are fictional. The application is not intended for real-world clinical use or the storage of sensitive medical information without additional security, privacy, and compliance measures.

## 👩‍💻 Developer

**Keerthi Rajeshwari G.K.**

MERN Full Stack Developer Intern

GitHub: https://github.com/keerthiv071022

---

Developed as part of a MERN Full Stack Development Internship.
