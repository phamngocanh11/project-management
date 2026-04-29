# 📊 Project Management System

A full-stack project management application built with React, TypeScript, Node.js, Express, and MongoDB. Features real-time collaboration, task tracking, analytics, and team management.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![React](https://img.shields.io/badge/react-19.2.0-blue.svg)

## ✨ Features

### 🏢 Workspace & Project Management
- **Hierarchical Structure**: Workspaces → Projects → Sub-Projects → Tasks → Sub-Tasks
- **Multi-workspace Support**: Organize teams and projects across different workspaces
- **Project Templates**: Quick project setup with predefined structures
- **Custom Status Groups**: Define custom workflows for projects and tasks

### ✅ Task Management
- **Kanban Board**: Drag-and-drop task organization
- **List View**: Traditional task list with filtering and sorting
- **Calendar View**: Timeline visualization of tasks
- **Task Properties**:
  - Priority levels (Low, Medium, High, Highest)
  - Progress tracking (0-100%)
  - Start and end dates
  - Assignees and coordinators
  - Tags and labels
  - Attachments and comments

### 👥 Team Collaboration
- **Role-Based Access Control**: Workspace and project-level permissions
- **Member Management**: Invite and manage team members
- **Real-time Updates**: Socket.IO powered live collaboration
- **Activity Feed**: Track all project activities
- **@Mentions**: Tag team members in comments

### 📊 Analytics & Reporting
- **Dashboard Analytics**: Overview of tasks, projects, and team performance
- **Task Completion Charts**: Visualize progress over time
- **Priority Distribution**: Analyze task priorities
- **Custom Reports**: Generate detailed reports
- **Export Data**: Download reports in various formats

### 🔍 Advanced Search
- **Global Search**: Quick access with `Ctrl+K` / `Cmd+K`
- **Advanced Filters**: Filter by status, priority, assignee, dates, and more
- **Search Across**: Workspaces, projects, tasks, and people

### 🔔 Notifications
- **Real-time Notifications**: Instant updates on task changes
- **Notification Center**: Centralized notification management
- **Email Notifications**: Stay updated via email
- **Toast Messages**: Non-intrusive in-app notifications

### 🎨 User Experience
- **Dark/Light Theme**: Toggle between themes
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Keyboard Shortcuts**: Boost productivity with shortcuts
- **Lazy Loading**: Fast initial load times
- **Offline Support**: Continue working without internet

### 🔐 Authentication & Security
- **JWT Authentication**: Secure token-based auth
- **Google OAuth**: Sign in with Google
- **Password Reset**: Email-based password recovery
- **Secure File Upload**: Cloudinary integration

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19.2.0 with TypeScript
- **Build Tool**: Vite 5.4.11
- **State Management**: Redux Toolkit
- **Routing**: React Router DOM
- **UI Components**: Radix UI
- **Styling**: Tailwind CSS 4.1.9
- **Charts**: Recharts
- **Real-time**: Socket.IO Client
- **Testing**: Vitest + Testing Library

### Backend
- **Runtime**: Node.js
- **Framework**: Express 5.1.0
- **Database**: MongoDB with Mongoose 8.19.2
- **Authentication**: JWT + bcryptjs
- **Real-time**: Socket.IO 4.8.1
- **File Upload**: Multer + Cloudinary
- **Email**: Nodemailer

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v18.0.0 or higher)
- **npm** or **yarn**
- **MongoDB** (local or cloud instance)
- **Git**

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd project-management
```

### 2. Install Dependencies

#### Install Client Dependencies
```bash
cd client
npm install
```

#### Install Server Dependencies
```bash
cd ../server
npm install
```

### 3. Environment Configuration

#### Client Environment Variables

Create `client/.env` file:

```env
# API Configuration
VITE_API_URL=http://localhost:5000

# Google OAuth Client ID
VITE_GOOGLE_CLIENT_ID=your-google-client-id-here

# Environment
VITE_ENV=development
```

#### Server Environment Variables

Create `server/.env` file:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/project-management

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRE=7d

# Cloudinary (for file uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/auth/google/callback

# Server
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Email (SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# SMTP Settings
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### 4. Setup External Services

#### MongoDB
- **Local**: Install MongoDB locally or use Docker
- **Cloud**: Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)

#### Google OAuth (Optional)
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:5173` (client)
   - `http://localhost:5000/auth/google/callback` (server)

#### Cloudinary (Optional - for file uploads)
1. Sign up at [Cloudinary](https://cloudinary.com/)
2. Get your cloud name, API key, and API secret from the dashboard

#### Email (Optional - for notifications)
1. Use Gmail with an [App Password](https://support.google.com/accounts/answer/185833)
2. Or use any SMTP service (SendGrid, Mailgun, etc.)

### 5. Run the Application

#### Start the Server
```bash
cd server
npm run dev
```
Server will run on `http://localhost:5000`

#### Start the Client
```bash
cd client
npm run dev
```
Client will run on `http://localhost:5173`

### 6. Seed Demo Data (Optional)

```bash
cd server
npm run seed:demo
```

To reset and reseed:
```bash
npm run seed:demo:reset
```

## 📁 Project Structure

```
project-management/
├── client/                 # Frontend React application
│   ├── public/            # Static assets
│   ├── src/
│   │   ├── api/          # API client functions
│   │   ├── components/   # React components
│   │   │   ├── Auth/     # Authentication components
│   │   │   ├── Dashboard/# Dashboard components
│   │   │   ├── Layout/   # Layout components
│   │   │   ├── Notifications/
│   │   │   ├── Project/  # Project components
│   │   │   ├── Search/   # Search components
│   │   │   ├── Task/     # Task components
│   │   │   ├── ui/       # UI primitives
│   │   │   ├── Upload/   # File upload
│   │   │   └── Workspace/# Workspace components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── pages/        # Page components
│   │   ├── store/        # Redux store
│   │   ├── styles/       # Global styles
│   │   ├── lib/          # Utility functions
│   │   ├── App.tsx       # Main app component
│   │   └── main.tsx      # Entry point
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── server/                # Backend Node.js application
│   ├── configs/          # Configuration files
│   ├── controllers/      # Route controllers
│   ├── middlewares/      # Express middlewares
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   ├── scripts/          # Utility scripts
│   ├── socket/           # Socket.IO handlers
│   ├── utils/            # Utility functions
│   ├── server.js         # Entry point
│   └── package.json
│
└── README.md
```

## 🧪 Testing

### Run Client Tests
```bash
cd client
npm run test              # Run tests in watch mode
npm run test:run          # Run tests once
npm run test:ui           # Run tests with UI
npm run test:coverage     # Generate coverage report
```

### Run Server Tests
```bash
cd server
npm test
```

## 🏗️ Building for Production

### Build Client
```bash
cd client
npm run build
```
Output will be in `client/dist/`

### Build Server
The server doesn't require a build step. Just ensure all dependencies are installed:
```bash
cd server
npm install --production
```

### Run Production Server
```bash
cd server
npm start
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /auth/signup` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/google` - Google OAuth login
- `POST /auth/forgot-password` - Request password reset
- `POST /auth/reset-password` - Reset password
- `GET /auth/me` - Get current user

### Workspace Endpoints
- `GET /api/workspaces` - Get all workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/workspaces/:id` - Get workspace details
- `PUT /api/workspaces/:id` - Update workspace
- `DELETE /api/workspaces/:id` - Delete workspace
- `POST /api/workspaces/:id/members` - Add member
- `DELETE /api/workspaces/:id/members/:userId` - Remove member

### Project Endpoints
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/projects/:id/members` - Add member
- `GET /api/projects/:id/sub-projects` - Get sub-projects

### Task Endpoints
- `GET /api/tasks` - Get all tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `POST /api/tasks/:id/comments` - Add comment
- `POST /api/tasks/:id/attachments` - Add attachment
- `PUT /api/tasks/:id/coordinators` - Update coordinators

### Other Endpoints
- `GET /api/analytics` - Get analytics data
- `GET /api/notifications` - Get notifications
- `GET /api/activities` - Get activity feed
- `GET /api/search` - Global search
- `POST /api/upload` - Upload file
- `GET /profile` - Get user profile
- `PUT /profile` - Update user profile

## 🔑 Environment Variables Reference

### Client Variables
| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `VITE_API_URL` | Backend API URL | Yes | `http://localhost:5000` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | No | - |
| `VITE_ENV` | Environment | No | `development` |

### Server Variables
| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `MONGODB_URI` | MongoDB connection string | Yes | - |
| `JWT_SECRET` | JWT signing secret | Yes | - |
| `JWT_EXPIRE` | JWT expiration time | No | `7d` |
| `PORT` | Server port | No | `5000` |
| `CLIENT_URL` | Frontend URL | Yes | `http://localhost:5173` |
| `NODE_ENV` | Environment | No | `development` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | No | - |
| `CLOUDINARY_API_KEY` | Cloudinary API key | No | - |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | No | - |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | No | - |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret | No | - |
| `EMAIL_HOST` | SMTP host | No | - |
| `EMAIL_PORT` | SMTP port | No | `587` |
| `EMAIL_USER` | SMTP username | No | - |
| `EMAIL_PASSWORD` | SMTP password | No | - |

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Known Issues

- TypeScript deprecation warnings in some dependencies
- Socket.IO reconnection may require page refresh in some cases
- File upload size limited to 10MB

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Gantt chart view
- [ ] Time tracking
- [ ] Recurring tasks
- [ ] Custom fields
- [ ] API webhooks
- [ ] Third-party integrations (Slack, GitHub, etc.)
- [ ] Advanced reporting and exports
- [ ] Team chat
- [ ] Video conferencing integration

## 📧 Support

For support, email support@example.com or open an issue in the repository.

## 👏 Acknowledgments

- [React](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [Express](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Socket.IO](https://socket.io/)



