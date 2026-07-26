# Page Pulse | Web SEO & Speed Performance Auditor

Page Pulse is a real-time web URL auditing dashboard that analyzes website latency, HTML structure, SEO compliance, image accessibility markers, and word counts. Built using the **MERN (MongoDB, Express, React, Node.js)** stack.

## Key Features

- **Performance Diagnostic**: Real-time response time check of the target site.
- **HTML Header & Metadata Audit**: Verifies Title, Meta Description, and H1 elements, scoring details according to SEO guidelines.
- **Access Health Checks**: Audits standard web images missing descriptive `alt` tags.
- **Content Density Review**: Computes text/content word density.
- **Resilient Storage Architecture**: Powered by MongoDB for historical logs, featuring an **automatic in-memory fallback** if the database is offline, ensuring 100% uptime with graceful recovery.
- **Stunning UI Layout**: High-end cyber dashboard UI using premium glassmorphism accents, hover glow markers, responsive structures, and simulated step loading.

---

## Direct Setup & Installation

### Prerequisite
Ensure [Node.js](https://nodejs.org/) (v16+) is installed. (MongoDB connection is optional; if MongoDB server isn't running locally, the backend gracefully switches to local memory caching).

### 1. Install Dependencies
Run the install script from the project root folder:
```bash
npm run setup
```
This automatically updates installation packages for both the backend and frontend.

### 2. Configure Environment Variables (Optional)
Defaults are configured. You can edit the env variables in:
- `backend/.env` (contains `PORT=5000` and `MONGODB_URI`)
- `frontend/src/App.jsx` (references `BACKEND_URL` fallback at port `5000`)

### 3. Run the Application
Start the concurrent development runner to fire up both servers:
```bash
npm run dev
```

The services will initialize at:
- **Frontend Panel**: `http://localhost:5173`
- **Backend API Server**: `http://localhost:5000`

---

## API Documentation

### 1. Perform New HTML Audit
`POST /api/audits`
- **Body**: `{ "url": "https://example.com" }`
- **Response**: Details of the audit and storage classification.

### 2. Retrieve Past Audits
`GET /api/audits`
- **Response**: List of audited reports, sorted by creation timestamp descending.

### 3. Delete Audit Record
`DELETE /api/audits/:id`
- **Response**: Success status string.

### 4. Clear Caches
`DELETE /api/audits/clear`
- **Response**: Success status string.

---

*Built for Digital Heroes Training Task* - [digitalheroesco.com](https://digitalheroesco.com)
