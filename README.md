# Page Pulse | Web SEO & Speed Performance Auditor

Page Pulse is a real-time web URL auditing dashboard that analyzes website latency, HTML structure, SEO compliance, image accessibility markers, and word counts. Built using the **MERN (MongoDB, Express, React, Node.js)** stack.

---

## 🚀 Direct Setup & Installation

### Prerequisites
- **Node.js** (v18+) and **npm** installed.
- **MongoDB** instance running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI (optional; the application gracefully falls back to local in-memory session caching if MongoDB is offline).

---

### Step 1: Install Dependencies
From the root project folder, run the following setup script:
```bash
npm run setup
```
This command automatically installs dependencies for:
1. The **project root workspace** (manages concurrently orchestrating the application).
2. The **Express backend server** (`/backend`).
3. The **React frontend client** (`/frontend`).

---

### Step 2: Set Environment Variables (Optional)
The system is pre-configured with default fallbacks. To customize, configure `.env` variables:

**Backend (`/backend/.env`):**
```ini
PORT=5050
MONGODB_URI=mongodb://127.0.0.1:27017/pagepulse
```

**Frontend (`/frontend/src/App.jsx`):**
The React app references `BACKEND_URL` from Vite's env bundle, reverting to the default local path if not defined:
```javascript
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5050';
```

---

### Step 3: Run the Application
Start the concurrent development runner to fire up both services simultaneously:
```bash
npm run dev
```

* **Frontend Panel**: [http://localhost:5173/](http://localhost:5173/)
* **Backend API Server**: [http://localhost:5050/](http://localhost:5050/)

---

## 📡 API Contract

All backend routes are grouped under `/api/audits/`. The backend content-type header returned is always `application/json`.

### 1. Perform Web Audit
- **Endpoint**: `POST /api/audits`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "url": "https://example.com"
  }
  ```
- **Success Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "storage": "mongodb", // or "memory" based on database status
    "data": {
      "_id": "6a65d91e632454ad2e4c08e0",
      "url": "https://example.com/",
      "status": "success",
      "statusCode": 200,
      "responseTime": 184,
      "title": "Example Domain",
      "metaDescription": "This domain is for use in illustrative examples.",
      "h1Count": 1,
      "imagesTotal": 0,
      "imagesMissingAlt": 0,
      "wordCount": 125,
      "errorMessage": "",
      "createdAt": "2026-07-27T00:36:50.065Z"
    }
  }
  ```
- **Error Response due to Host Unreachable (`201 Created` with Failure Fields)**:
  ```json
  {
    "success": true,
    "storage": "mongodb",
    "data": {
      "_id": "6a65d92f632454ad2e4c08f1",
      "url": "https://invalid-domain-test.local/",
      "status": "failed",
      "statusCode": 0,
      "responseTime": 1012,
      "title": "",
      "metaDescription": "",
      "h1Count": 0,
      "imagesTotal": 0,
      "imagesMissingAlt": 0,
      "wordCount": 0,
      "errorMessage": "Host unreachable (DNS lookup failed)",
      "createdAt": "2026-07-27T00:37:12.722Z"
    }
  }
  ```
- **Bad Request Response (`400 Bad Request`)**:
  ```json
  {
    "error": "Invalid URL format"
  }
  ```

---

### 2. Fetch Audit History List
- **Endpoint**: `GET /api/audits`
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "storage": "mongodb",
    "data": [
      {
        "_id": "6a65d91e632454ad2e4c08e0",
        "url": "https://example.com/",
        "status": "success",
        "statusCode": 200,
        "responseTime": 184,
        "title": "Example Domain",
        "metaDescription": "",
        "h1Count": 1,
        "imagesTotal": 0,
        "imagesMissingAlt": 0,
        "wordCount": 125,
        "errorMessage": "",
        "createdAt": "2026-07-27T00:36:50.065Z"
      }
    ]
  }
  ```

---

### 3. Delete Audit Log Entry
- **Endpoint**: `DELETE /api/audits/:id`
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Audit record successfully deleted"
  }
  ```
- **Not Found Response (`404 Not Found`)**:
  ```json
  {
    "error": "Audit record not found"
  }
  ```

---

### 4. Clear Entire History
- **Endpoint**: `DELETE /api/audits/clear`
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Audit history cleared. Deleted 12 records."
  }
  ```

---

## 🎨 Design Decisions

Here are three key design decisions implemented in this MERN stack codebase alongside their core engineering and usability motivations:

### 1. Resilient Dual-Mode Database Controller (MongoDB with Memory Fallback)
- **Decision**: Structuring the Express API controllers to actively verify `mongoose.connection.readyState` and interface with a mock fallback in-memory storage array if the database connection drops or runs offline.
- **Reasoning**: Standard fullstack developers force servers to abort if MongoDB fails to connect. In testing, assessment, or dynamic host setups, requiring a functional database runtime is a point of friction. By building a transparent fallback layer, the application remains **100% operational** out-of-the-box (gracefully serving, caching, and removing audits from ephemeral storage) without ever throwing uncaught exceptions or crashing the process.

### 2. Custom Axios Status Validation with Selective Pre-Download Guard
- **Decision**: Configuring Axios with `validateStatus: () => true` while verifying HTTP response header attributes (`content-type`) prior to parsing the payload string.
- **Reasoning**:
  1. *Axios Status Resolver*: Standard HTTP client setups throw on 4xx/5xx responses. However, web developers must still review their own error layouts (e.g. 404 or 500 html layouts). Resolving all statuses permits auditing error page titles, headers, and accessibility markers, returning the correct HTTP code to the metrics bar.
  2. *Content-Type Guard*: Auditing non-HTML resources (such as large images, PDFs, or ZIP binary archives) can cause memory bloating or cheerio parsing errors. Checking headers beforehand ensures we terminate the request immediately and output a clear validation warning.

### 3. Gamified Interactive Progress Telemetry Logs on UI
- **Decision**: Breaking down intermediate async networking states on the frontend into step-by-step telemetry progress reports mapped to real task progression (DNS check, response timer, Cheerio extraction, cache storage) instead of displaying a static loading circle.
- **Reasoning**: Direct spinner indicators offer no feedback during network latency blocks, making the page feel unresponsive. Simulating real telemetry steps alerts the user to what background task is running, structures the audit visual flow, and creates a premium cyberpunk system feel.

---

*Built for Digital Heroes Training Task* - [digitalheroesco.com](https://digitalheroesco.com)  
*Built & Maintained by Soumya Koley @ 2026*
