import React, { useState, useEffect } from 'react';
import {
    Search,
    Activity,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Trash2,
    ExternalLink,
    Clock,
    Database,
    FileText,
    Image,
    Code,
    ChevronRight,
    RotateCw,
    ShieldAlert,
    Sparkles,
    RefreshCw
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5050';

function App() {
    const [urlInput, setUrlInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState(0);
    const [auditResult, setAuditResult] = useState(null);
    const [auditHistory, setAuditHistory] = useState([]);
    const [backendStatus, setBackendStatus] = useState({ online: false, mode: 'checking' });
    const [error, setError] = useState(null);

    const loadingMessages = [
        'Connecting to backend server...',
        'Validating secure URL protocol...',
        'Sending GET request and measuring response latency...',
        'Downloading HTML markup and verifying Content-Type...',
        'Cheerio parsing details (meta description, image tags, H1 headers)...',
        'Saving report history and rendering dashboard...'
    ];

    // Fetch backend status and audit history on mount
    useEffect(() => {
        checkBackendHealth();
        fetchHistory();

        // Interval to refresh health
        const interval = setInterval(checkBackendHealth, 10000);
        return () => clearInterval(interval);
    }, []);

    const checkBackendHealth = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/health`);
            if (res.ok) {
                const data = await res.json();
                setBackendStatus({
                    online: true,
                    mode: data.database.mode === 'mongodb' ? 'MongoDB Active' : 'Memory Cache Fallback',
                    state: data.database.connected ? 'online' : 'warning'
                });
            } else {
                setBackendStatus({ online: false, mode: 'Off-line (Server Error)', state: 'offline' });
            }
        } catch (err) {
            setBackendStatus({ online: false, mode: 'Server Offline', state: 'offline' });
        }
    };

    const fetchHistory = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/audits`);
            if (res.ok) {
                const data = await res.json();
                setAuditHistory(data.data || []);
            }
        } catch (err) {
            console.error('Error fetching audit history:', err);
        }
    };

    const handleAudit = async (e, customUrl) => {
        if (e) e.preventDefault();
        const urlToAudit = customUrl || urlInput;
        if (!urlToAudit.trim()) return;

        setError(null);
        setIsLoading(true);
        setLoadingStep(0);
        setAuditResult(null);

        // Simulate loading steps for premium user experience
        const stepInterval = setInterval(() => {
            setLoadingStep((prev) => {
                if (prev < loadingMessages.length - 2) {
                    return prev + 1;
                }
                return prev;
            });
        }, 350);

        try {
            const res = await fetch(`${BACKEND_URL}/api/audits`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: urlToAudit }),
            });

            clearInterval(stepInterval);
            setLoadingStep(loadingMessages.length - 1);

            // Brief delay to let the final step animate
            await new Promise(resolve => setTimeout(resolve, 300));

            const data = await res.json();

            if (res.ok && data.success) {
                setAuditResult(data.data);
                if (!customUrl) setUrlInput('');
                fetchHistory(); // Refresh sidebar list
            } else {
                setError(data.error || 'Failed to complete review. Please check the URL syntax and target hosting.');
            }
        } catch (err) {
            clearInterval(stepInterval);
            setError('Connection failure. Please check if the PagePulse backend service is active.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id, e) => {
        e.stopPropagation(); // Avoid selecting the audit
        try {
            const res = await fetch(`${BACKEND_URL}/api/audits/${id}`, {
                method: 'DELETE',
            });
            if (res.ok) {
                // If the current displayed audit is deleted, clear it
                if (auditResult && auditResult._id === id) {
                    setAuditResult(null);
                }
                fetchHistory();
            }
        } catch (err) {
            console.error('Error deleting audit record:', err);
        }
    };

    const handleClearAll = async () => {
        if (!window.confirm('Are you sure you want to clear all history?')) return;
        try {
            const res = await fetch(`${BACKEND_URL}/api/audits/clear`, {
                method: 'DELETE',
            });
            if (res.ok) {
                setAuditResult(null);
                fetchHistory();
            }
        } catch (err) {
            console.error('Error clearing audit history:', err);
        }
    };

    // Generate automated tips based on audit guidelines
    const getAdvisorTips = (result) => {
        if (!result || result.status === 'failed') return [];
        const tips = [];

        // Title tips
        if (!result.title) {
            tips.push({
                type: 'bad',
                title: 'Title tag missing',
                text: 'A HTML <title> tag is essential for SEO index rankings. Add a concise title to the <head> element.'
            });
        } else {
            const len = result.title.length;
            if (len < 30) {
                tips.push({
                    type: 'warning',
                    title: 'Truncated page title',
                    text: `Your title is only ${len} characters. SEO performance is best between 50-60 characters to include context.`
                });
            } else if (len > 60) {
                tips.push({
                    type: 'warning',
                    title: 'Title tag is too long',
                    text: `Current title is ${len} characters. Search engines typically truncate title headers exceeding 60 characters.`
                });
            } else {
                tips.push({
                    type: 'good',
                    title: 'Perfect title format',
                    text: `Excellent. A length of ${len} characters is highly optimized for Google preview indexing.`
                });
            }
        }

        // Meta Description tips
        if (!result.metaDescription) {
            tips.push({
                type: 'bad',
                title: 'Meta description missing',
                text: 'Search snippets rely on meta description tags. Write an engaging summary (120-160 chars) to boost CTR.'
            });
        } else {
            const len = result.metaDescription.length;
            if (len < 100) {
                tips.push({
                    type: 'warning',
                    title: 'Meta description is too short',
                    text: `Your explanation is ${len} characters. Extend it closer to 150 characters to highlight page objectives.`
                });
            } else if (len > 165) {
                tips.push({
                    type: 'warning',
                    title: 'Meta description will truncate',
                    text: `Length of ${len} characters exceeds 160. Keep descriptions compact to prevent text clipping in mobile results.`
                });
            } else {
                tips.push({
                    type: 'good',
                    title: 'Optimized meta description',
                    text: `Very good. The description size of ${len} characters perfectly fills search results previews.`
                });
            }
        }

        // H1 headings
        if (result.h1Count === 0) {
            tips.push({
                type: 'bad',
                title: 'No H1 tags found',
                text: 'Every document needs exactly one principal <h1> header to signal the main content theme to web crawlers.'
            });
        } else if (result.h1Count > 1) {
            tips.push({
                type: 'warning',
                title: 'Multiple H1 tags detected',
                text: `Found ${result.h1Count} H1 tags. It is best practice to use a single <h1>, using <h2>/<h3> for subsets.`
            });
        } else {
            tips.push({
                type: 'good',
                title: 'Single H1 header verified',
                text: 'Perfect document architecture. Correctly using one main tag for primary layout description.'
            });
        }

        // Alt Tags check
        if (result.imagesTotal === 0) {
            tips.push({
                type: 'good',
                title: 'No images to validate',
                text: 'No <img> elements found on this page. Image alt tags do not apply here.'
            });
        } else if (result.imagesMissingAlt > 0) {
            const pct = Math.round(((result.imagesTotal - result.imagesMissingAlt) / result.imagesTotal) * 100);
            tips.push({
                type: result.imagesMissingAlt === result.imagesTotal ? 'bad' : 'warning',
                title: `Images missing Alt text: ${result.imagesMissingAlt}/${result.imagesTotal}`,
                text: `${pct}% alt text coverage. Ensure all image files feature descriptive 'alt' properties to support accessibility (WCAG) and search visibility.`
            });
        } else {
            tips.push({
                type: 'good',
                title: 'Image Alt text is 100% compliant',
                text: `All ${result.imagesTotal} images contain descriptive alt text descriptions. Excellent accessibility setup.`
            });
        }

        // Word Count
        if (result.wordCount < 200) {
            tips.push({
                type: 'warning',
                title: 'Thin content warning',
                text: `Word count is low (${result.wordCount} words). Modern content platforms encourage 300+ words to avoid thin content flags.`
            });
        } else if (result.wordCount > 2500) {
            tips.push({
                type: 'good',
                title: 'Comprehensive reading material',
                text: `Robust text detail (${result.wordCount} words). Well suited for long-form search indexing capabilities.`
            });
        } else {
            tips.push({
                type: 'good',
                title: 'Sufficient content body length',
                text: `Page features ${result.wordCount} words of text context, which performs well for standard layout architectures.`
            });
        }

        // Latency tips
        if (result.responseTime < 300) {
            tips.push({
                type: 'good',
                title: `Outstanding loading speed (${result.responseTime}ms)`,
                text: 'Fast times elevate user retention metrics and satisfy Core Web Vitals targets.'
            });
        } else if (result.responseTime < 1200) {
            tips.push({
                type: 'warning',
                title: `Acceptable download latency (${result.responseTime}ms)`,
                text: 'Stable response times. Ensure static images utilize lazy loading to keep visual drawing smooth.'
            });
        } else {
            tips.push({
                type: 'bad',
                title: `Lagging server response time (${result.responseTime}ms)`,
                text: 'Page delivery exceeds recommended ranges. Minimize backend database bottlenecks or deploy CDNs.'
            });
        }

        return tips;
    }

    const activeTips = getAdvisorTips(auditResult);

    return (
        <div className="app-container">
            {/* HEADER SECTION */}
            <header className="app-header">
                <div className="logo-container" onClick={() => setAuditResult(null)}>
                    <Activity className="logo-icon" size={28} />
                    <span>Page Pulse</span>
                </div>
                <div className="database-status">
                    <Database size={15} />
                    <span>{backendStatus.mode}</span>
                    <span className={`status-dot ${backendStatus.state || 'offline'}`}></span>
                </div>
            </header>

            {/* HERO & SEARCH BAR ZONE */}
            <section className="hero-section">
                <h1 className="hero-title">SEO & Speed Web Auditor</h1>
                <p className="hero-subtitle">
                    Diagnose any webpage instantly. Analyze server response latency, meta tags, text volume ratios, and image alt validity.
                </p>

                <form className="audit-form-container" onSubmit={(e) => handleAudit(e)}>
                    <div className="audit-input-wrapper">
                        <Search className="audit-input-icon" size={20} />
                        <input
                            type="text"
                            className="audit-input"
                            placeholder="e.g. google.com or https://news.ycombinator.com"
                            value={urlInput}
                            onChange={(e) => setUrlInput(e.target.value)}
                            disabled={isLoading}
                            required
                        />
                        <button className="audit-button" type="submit" disabled={isLoading || !urlInput.trim()}>
                            {isLoading ? (
                                <>
                                    <RefreshCw className="pulse-beat" size={18} />
                                    <span>Auditing...</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles size={18} />
                                    <span>Analyze URL</span>
                                </>
                            )}
                        </button>
                    </div>
                    <span className="help-text">Input URL with or without protocol prefixes (https:// automatically configured)</span>
                </form>
            </section>

            {/* ERROR CARD DISPLAY */}
            {error && (
                <div className="error-card glass-card">
                    <ShieldAlert className="error-card-icon" />
                    <div className="error-details">
                        <span className="error-title">Audit Interrupted</span>
                        <span className="error-description">{error}</span>
                    </div>
                </div>
            )}

            {/* LOADING SCREEN */}
            {isLoading && (
                <div className="loading-card glass-card">
                    <div className="spinner-outer">
                        <div className="spinner-inner">
                            <Activity className="pulse-beat" />
                        </div>
                    </div>
                    <div className="loading-steps">
                        {loadingMessages.map((msg, index) => {
                            let cls = '';
                            if (index < loadingStep) cls = 'completed';
                            else if (index === loadingStep) cls = 'active';
                            return (
                                <div key={index} className={`loading-step-item ${cls}`}>
                                    <span className="step-indicator-dot"></span>
                                    <span>{msg}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* RESULTS DASHBOARD GRID */}
            {!isLoading && (
                <div className="dashboard-grid">
                    {/* LEFT: RESULTS & RECOMMENDATIONS */}
                    <div className="dashboard-main">
                        {auditResult ? (
                            <>
                                {/* METRICS METERS ROW */}
                                <div className="metrics-row">
                                    {/* METRIC 1: Speed */}
                                    <div className="metric-card glass-card">
                                        <span className="metric-header">
                                            <Clock size={14} /> Response Time
                                        </span>
                                        <span className={`metric-val ${auditResult.status === 'failed' ? 'rose' :
                                            auditResult.responseTime < 300 ? 'green' :
                                                auditResult.responseTime < 1200 ? 'amber' : 'rose'
                                            }`}>
                                            {auditResult.responseTime}ms
                                        </span>
                                        {auditResult.status !== 'failed' && (
                                            <span className={`metric-badge ${auditResult.responseTime < 300 ? 'green' :
                                                auditResult.responseTime < 1200 ? 'amber' : 'rose'
                                                }`}>
                                                {auditResult.responseTime < 300 ? 'Excellent' :
                                                    auditResult.responseTime < 1200 ? 'Warning' : 'Lagging'}
                                            </span>
                                        )}
                                    </div>

                                    {/* METRIC 2: H1 Tags */}
                                    <div className="metric-card glass-card">
                                        <span className="metric-header">
                                            <Code size={14} /> Headings (H1)
                                        </span>
                                        <span className={`metric-val ${auditResult.status === 'failed' ? 'rose' :
                                            auditResult.h1Count === 1 ? 'green' :
                                                auditResult.h1Count > 1 ? 'amber' : 'rose'
                                            }`}>
                                            {auditResult.status === 'failed' ? 'N/A' : auditResult.h1Count}
                                        </span>
                                        {auditResult.status !== 'failed' && (
                                            <span className={`metric-badge ${auditResult.h1Count === 1 ? 'green' :
                                                auditResult.h1Count > 1 ? 'amber' : 'rose'
                                                }`}>
                                                {auditResult.h1Count === 1 ? 'Optimized' :
                                                    auditResult.h1Count > 1 ? 'Excessive' : 'Missing'}
                                            </span>
                                        )}
                                    </div>

                                    {/* METRIC 3: Alt Health */}
                                    <div className="metric-card glass-card">
                                        <span className="metric-header">
                                            <Image size={14} /> Image Alt Tags
                                        </span>
                                        <span className={`metric-val ${auditResult.status === 'failed' ? 'rose' :
                                            auditResult.imagesTotal === 0 ? 'green' :
                                                auditResult.imagesMissingAlt === 0 ? 'green' :
                                                    auditResult.imagesMissingAlt < auditResult.imagesTotal ? 'amber' : 'rose'
                                            }`}>
                                            {auditResult.status === 'failed' ? 'N/A' : (
                                                auditResult.imagesTotal === 0 ? '100%' :
                                                    `${Math.round(((auditResult.imagesTotal - auditResult.imagesMissingAlt) / auditResult.imagesTotal) * 100)}%`
                                            )}
                                        </span>
                                        {auditResult.status !== 'failed' && (
                                            <span className={`metric-badge ${auditResult.imagesTotal === 0 || auditResult.imagesMissingAlt === 0 ? 'green' :
                                                auditResult.imagesMissingAlt < auditResult.imagesTotal ? 'amber' : 'rose'
                                                }`}>
                                                {auditResult.imagesTotal === 0 ? 'No Images' :
                                                    auditResult.imagesMissingAlt === 0 ? 'Standard' :
                                                        `Missing ${auditResult.imagesMissingAlt}`}
                                            </span>
                                        )}
                                    </div>

                                    {/* METRIC 4: Word count */}
                                    <div className="metric-card glass-card">
                                        <span className="metric-header">
                                            <FileText size={14} /> Word Count
                                        </span>
                                        <span className={`metric-val ${auditResult.status === 'failed' ? 'rose' :
                                            auditResult.wordCount < 200 ? 'amber' : 'green'
                                            }`}>
                                            {auditResult.status === 'failed' ? 'N/A' : auditResult.wordCount}
                                        </span>
                                        {auditResult.status !== 'failed' && (
                                            <span className={`metric-badge ${auditResult.wordCount < 200 ? 'amber' : 'green'
                                                }`}>
                                                {auditResult.wordCount < 200 ? 'Thin Text' : 'Satisfactory'}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* OVERVIEW BREAKDOWN DETAILS CARD */}
                                <div className="glass-card result-overview-card">
                                    <div className="overview-row">
                                        <span className="overview-label">Target URL Checked</span>
                                        <a className="overview-value link" href={auditResult.url} target="_blank" rel="noopener noreferrer">
                                            {auditResult.url} <ExternalLink size={12} style={{ display: 'inline', marginLeft: '2px' }} />
                                        </a>
                                    </div>

                                    <div className="overview-row">
                                        <span className="overview-label">Analysis Result status</span>
                                        <div>
                                            <span className={`status-badge ${auditResult.status === 'success' ? 'success' : 'error'}`}>
                                                {auditResult.status === 'success' ? `Success (${auditResult.statusCode})` : `Failed (${auditResult.statusCode})`}
                                            </span>
                                        </div>
                                    </div>

                                    {auditResult.status === 'success' ? (
                                        <>
                                            <div className="overview-row">
                                                <span className="overview-label">Document Title</span>
                                                <span className={`overview-value ${!auditResult.title ? 'empty-state' : ''}`}>
                                                    {auditResult.title || '(No title HTML tag found on client layout)'}
                                                </span>
                                            </div>

                                            <div className="overview-row">
                                                <span className="overview-label">Meta Description</span>
                                                <span className={`overview-value ${!auditResult.metaDescription ? 'empty-state' : ''}`}>
                                                    {auditResult.metaDescription || '(No meta description tag found)'}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="overview-row">
                                            <span className="overview-label">Failure Diagnostics Details</span>
                                            <span className="overview-value" style={{ color: 'var(--danger)' }}>
                                                {auditResult.errorMessage || 'HTTP Connection failed or target rejected request.'}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* VISUAL SEO ACTION TIPS */}
                                {auditResult.status === 'success' && (
                                    <div className="glass-card tips-card">
                                        <h3 className="tips-card-title">
                                            <CheckCircle2 size={18} style={{ color: 'var(--primary-end)' }} />
                                            <span>SEO Audit Advisor Report</span>
                                        </h3>
                                        <div className="tips-list">
                                            {activeTips.map((tip, index) => {
                                                let IconComponent = CheckCircle2;
                                                let iconClass = 'good';
                                                if (tip.type === 'warning') {
                                                    IconComponent = AlertTriangle;
                                                    iconClass = 'warning';
                                                }
                                                if (tip.type === 'bad') {
                                                    IconComponent = XCircle;
                                                    iconClass = 'bad';
                                                }

                                                return (
                                                    <div key={index} className="tip-item">
                                                        <IconComponent className={`tip-status-icon ${iconClass}`} />
                                                        <div className="tip-details">
                                                            <span className="tip-title">{tip.title}</span>
                                                            <span className="tip-text">{tip.text}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            /* EMPTY DASHBOARD INSTRUCTION STATE */
                            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '320px', gap: '1rem', borderStyle: 'dashed', textAlign: 'center', padding: '2rem' }}>
                                <Activity size={48} style={{ color: 'rgba(62, 114, 251, 0.4)' }} />
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>No Reports Loaded</h3>
                                    <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', fontSize: '0.9rem' }}>
                                        Enter a dynamic web URL link in the browser input above to trigger a live HTML tag structure and SEO speed diagnostic audit.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT: REAL-TIME HISTORY SIDEBAR */}
                    <div className="glass-card history-section">
                        <div className="history-card-header">
                            <h3 className="history-title">
                                <Clock size={16} /> Audit History
                            </h3>
                            <button
                                className="clear-btn"
                                onClick={handleClearAll}
                                disabled={auditHistory.length === 0}
                                title="Clear all local caches"
                            >
                                <Trash2 size={13} />
                                <span>Clear All</span>
                            </button>
                        </div>

                        <div className="history-list">
                            {auditHistory.length > 0 ? (
                                auditHistory.map((item) => {
                                    const isActive = auditResult && auditResult._id === item._id;
                                    const domainName = item.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

                                    return (
                                        <div
                                            key={item._id}
                                            className={`history-item ${isActive ? 'active' : ''}`}
                                            onClick={() => setAuditResult(item)}
                                        >
                                            <div className="item-left">
                                                <span className="item-url" title={item.url}>{domainName}</span>
                                                <div className="item-meta">
                                                    <span style={{ color: item.status === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                                                        {item.status === 'success' ? `${item.statusCode || 200}` : 'Failed'}
                                                    </span>
                                                    <span className="item-meta-dot"></span>
                                                    <span>{item.responseTime}ms</span>
                                                </div>
                                            </div>
                                            <div className="item-right">
                                                <button
                                                    className="delete-item-btn"
                                                    onClick={(e) => handleDelete(item._id, e)}
                                                    title="Delete report"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                                <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="empty-history">
                                    <Database className="empty-history-icon" size={32} />
                                    <span style={{ fontSize: '0.85rem' }}>No past records present</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* FOOTER SECTION: REQUIRED FOR DIGITAL HEROESCO */}
            <footer className="app-footer">
                <span className="footer-credit">
                    {/*Built for <a href="https://digitalheroesco.com" target="_blank" rel="noopener noreferrer">Digital Heroes Training Task</a>*/}<br />
                    Built & Maintaind by Soumya Koley @ 2026
                </span>
                {/*<span style={{ opacity: 0.6 }}>Page Pulse v1.0.0 MERN Auditor - Port 5173 / API Port 5050</span>*/}
            </footer>
        </div>
    );
}

export default App;
