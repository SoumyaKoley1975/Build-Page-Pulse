// Page Pulse service update wrapper
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import auditRouter from './routes/auditRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5050;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pagepulse';

// Middleware
app.use(cors({
    origin: '*', // Allow all origins for simplicity in testing and development
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Request logger middleware
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const elapsed = Date.now() - start;
        console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} (${elapsed}ms)`);
    });
    next();
});

// Database Connection
let isDatabaseAvailable = false;
console.log('Attempting to connect to MongoDB at:', MONGODB_URI);
mongoose
    .connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of default 30s
    })
    .then(() => {
        isDatabaseAvailable = true;
        console.log('✅ MongoDB connection established successfully.');
    })
    .catch((err) => {
        isDatabaseAvailable = false;
        console.warn('⚠️ MongoDB connection assertion failed:');
        console.warn(err.message);
        console.warn('⚠️ PagePulse will operate using resilient in-memory session caching.');
    });

// Handle DB disconnection/reconnection dynamically
mongoose.connection.on('disconnected', () => {
    isDatabaseAvailable = false;
    console.log('🔌 MongoDB disconnected.');
});
mongoose.connection.on('connected', () => {
    isDatabaseAvailable = true;
    console.log('🔌 MongoDB connected/reconnected.');
});

// API Routes
app.use('/api/audits', auditRouter);

// Service Health Checks
app.get('/api/health', (req, res) => {
    res.json({
        status: 'online',
        uptime: process.uptime(),
        database: {
            connected: isDatabaseAvailable,
            state: mongoose.connection.readyState,
            mode: isDatabaseAvailable ? 'mongodb' : 'memory-fallback',
        },
    });
});

// Centralized error handler
app.use((err, req, res, next) => {
    console.error('Unhandled request error:', err);
    res.status(500).json({
        error: 'An internal error occurred on the PagePulse server',
        details: err.message,
    });
});

// Start listening
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 PagePulse backend active on http://localhost:${PORT}`);
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: shutting down server.');
    server.close(() => {
        mongoose.connection.close();
        console.log('HTTP server and database connections closed.');
        process.exit(0);
    });
});
