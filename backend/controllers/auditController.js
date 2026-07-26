import mongoose from 'mongoose';
import Audit from '../models/Audit.js';
import { performAudit, normalizeUrl } from '../utils/auditor.js';

// In-memory fallback database in case MongoDB is not connected/running
let memoryHistory = [];

/**
 * Checks if MongoDB is connected and functional.
 */
function isDbConnected() {
    return mongoose.connection.readyState === 1;
}

/**
 * Perform a new audit.
 */
export async function createAudit(req, res) {
    try {
        const { url } = req.body;
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        let targetUrl;
        try {
            targetUrl = normalizeUrl(url);
        } catch (urlError) {
            return res.status(400).json({ error: urlError.message });
        }

        // Run the audit parser
        const auditResult = await performAudit(targetUrl);

        // Build standard record object
        const record = {
            url: targetUrl,
            status: auditResult.status,
            statusCode: auditResult.statusCode,
            responseTime: auditResult.responseTime,
            title: auditResult.title,
            metaDescription: auditResult.metaDescription,
            h1Count: auditResult.h1Count,
            imagesTotal: auditResult.imagesTotal,
            imagesMissingAlt: auditResult.imagesMissingAlt,
            wordCount: auditResult.wordCount,
            errorMessage: auditResult.errorMessage,
            createdAt: new Date(),
        };

        let savedRecord;

        if (isDbConnected()) {
            try {
                savedRecord = await Audit.create(record);
            } catch (dbError) {
                console.error('Failed to save to MongoDB, falling back to memory:', dbError);
                // Fallback if insertion fails
                record._id = 'mem_' + Math.random().toString(36).substring(2, 11);
                memoryHistory.push(record);
                if (memoryHistory.length > 50) memoryHistory.shift();
                savedRecord = record;
            }
        } else {
            // In-memory fallback
            record._id = 'mem_' + Math.random().toString(36).substring(2, 11);
            memoryHistory.push(record);
            if (memoryHistory.length > 50) memoryHistory.shift();
            savedRecord = record;
        }

        return res.status(201).json({
            success: true,
            data: savedRecord,
            storage: isDbConnected() ? 'mongodb' : 'memory',
        });
    } catch (error) {
        console.error('Unexpected error in createAudit:', error);
        return res.status(500).json({ error: 'Internal server error: ' + error.message });
    }
}

/**
 * Retrieve all past audits.
 */
export async function getAudits(req, res) {
    try {
        let list;
        if (isDbConnected()) {
            try {
                list = await Audit.find({}).sort({ createdAt: -1 }).limit(30);
            } catch (dbError) {
                console.error('Failed to read from MongoDB, falling back to memory:', dbError);
                list = [...memoryHistory].reverse();
            }
        } else {
            list = [...memoryHistory].reverse();
        }

        return res.status(200).json({
            success: true,
            data: list,
            storage: isDbConnected() ? 'mongodb' : 'memory',
        });
    } catch (error) {
        console.error('Error fetching audits:', error);
        return res.status(500).json({ error: 'Internal server error: ' + error.message });
    }
}

/**
 * Delete a past audit.
 */
export async function deleteAudit(req, res) {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({ error: 'Audit ID specifier is required' });
        }

        let deleted = false;

        if (isDbConnected() && !id.startsWith('mem_')) {
            try {
                if (mongoose.Types.ObjectId.isValid(id)) {
                    const resDb = await Audit.findByIdAndDelete(id);
                    if (resDb) deleted = true;
                }
            } catch (dbError) {
                console.error('Failed to delete from MongoDB, attempting memory check:', dbError);
            }
        }

        // If not deleted from DB (or if it was a memory record), search in memory history
        if (!deleted) {
            const idx = memoryHistory.findIndex((item) => item._id === id);
            if (idx !== -1) {
                memoryHistory.splice(idx, 1);
                deleted = true;
            }
        }

        if (!deleted) {
            return res.status(404).json({ error: 'Audit record not found' });
        }

        return res.status(200).json({
            success: true,
            message: 'Audit record successfully deleted',
        });
    } catch (error) {
        console.error('Error deleting audit:', error);
        return res.status(500).json({ error: 'Internal server error: ' + error.message });
    }
}

/**
 * Force clear audit history (useful for dashboard maintenance).
 */
export async function clearHistory(req, res) {
    try {
        let clearedCount = 0;
        if (isDbConnected()) {
            try {
                const result = await Audit.deleteMany({});
                clearedCount = result.deletedCount;
            } catch (dbError) {
                console.error('Failed to clear MongoDB history:', dbError);
            }
        }

        clearedCount += memoryHistory.length;
        memoryHistory = [];

        return res.status(200).json({
            success: true,
            message: `Audit history cleared. Deleted ${clearedCount} records.`,
        });
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error: ' + error.message });
    }
}
