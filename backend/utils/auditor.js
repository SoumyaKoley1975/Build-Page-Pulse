import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Normalizes and validates a URL.
 * Prompts auto-correction if protocol is missing.
 */
export function normalizeUrl(urlInput) {
    if (!urlInput) {
        throw new Error('URL input is empty');
    }

    let formattedUrl = urlInput.trim();
    if (/^[a-z0-9+-.]+:\/\//i.test(formattedUrl)) {
        if (!/^https?:\/\//i.test(formattedUrl)) {
            throw new Error('Invalid URL protocol. Only HTTP and HTTPS are supported.');
        }
    } else {
        formattedUrl = 'https://' + formattedUrl;
    }

    try {
        const parsed = new URL(formattedUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
            throw new Error('Invalid URL protocol. Only HTTP and HTTPS are supported.');
        }
        return parsed.href;
    } catch (error) {
        throw new Error(error.message || 'Invalid URL format');
    }
}

/**
 * Parses raw HTML content and extracts title, description, headings, word counts, and alt-tag compliance.
 */
export function parseHtml(html, statusCode, responseTime = 0) {
    if (typeof html !== 'string') {
        throw new Error('Invalid response content format (expected text/html)');
    }

    const $ = cheerio.load(html);

    // 1. Page Title
    let title = $('title').text().trim();
    if (!title) {
        title = $('meta[property="og:title"]').attr('content') || '';
        title = title.trim();
    }

    // 2. Meta Description
    let metaDescription = $('meta[name="description"]').attr('content') || '';
    if (!metaDescription) {
        metaDescription = $('meta[property="og:description"]').attr('content') || '';
    }
    metaDescription = metaDescription.trim();

    // 3. H1 Count
    const h1Count = $('h1').length;

    // 4. Images missing alt attribute
    const images = $('img');
    const imagesTotal = images.length;
    let imagesMissingAlt = 0;

    images.each((_, img) => {
        const alt = $(img).attr('alt');
        // If the alt attribute is missing, or is empty/just whitespace
        if (alt === undefined || alt.trim() === '') {
            imagesMissingAlt++;
        }
    });

    // 5. Word Count
    // Remove scripts, styles, svg, and other non-text elements
    const $clean = cheerio.load(html);
    $clean('script, style, noscript, svg, code, iframe, head, footer, header, nav').remove();
    const rawText = $clean('body').text() || $clean.text();
    const cleanText = rawText
        .replace(/\s+/g, ' ')
        .trim();

    const words = cleanText.split(/\s+/).filter(word => word.length > 0);
    const wordCount = words.length;

    return {
        status: 'success',
        statusCode,
        responseTime,
        title,
        metaDescription,
        h1Count,
        imagesTotal,
        imagesMissingAlt,
        wordCount,
        errorMessage: '',
    };
}

/**
 * Audits a given URL.
 * Returns an object containing the response data and performance audit.
 */
export async function performAudit(url) {
    const targetUrl = normalizeUrl(url);
    const startTime = Date.now();

    try {
        // We set validateStatus: () => true so that 4xx/5xx status codes do not throw an Axios error.
        // This allows us to parse the contents of 404, 500 error pages and get their details!
        const response = await axios.get(targetUrl, {
            timeout: 8000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) PagePulseAuditor/1.0',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
            },
            validateStatus: () => true,
        });

        const responseTime = Date.now() - startTime;
        const contentType = response.headers['content-type'] || '';

        // If the response is not HTML, we cannot audit it as a webpage.
        if (!contentType.toLowerCase().includes('text/html')) {
            throw new Error(`Non-HTML content type received: ${contentType.split(';')[0] || contentType}`);
        }

        const html = response.data;
        return parseHtml(html, response.status, responseTime);
    } catch (error) {
        const responseTime = Date.now() - startTime;
        let errorMessage = error.message;

        if (error.code === 'ECONNABORTED') {
            errorMessage = 'Request timed out after 8 seconds';
        } else if (error.code === 'ENOTFOUND') {
            errorMessage = 'Host unreachable (DNS lookup failed)';
        } else if (error.response) {
            // Axios error with response (though we set validateStatus to true, some network errors might trigger this)
            return {
                status: 'failed',
                statusCode: error.response.status,
                responseTime,
                errorMessage: errorMessage || 'Server responded with an error status',
            };
        }

        return {
            status: 'failed',
            statusCode: 0,
            responseTime,
            errorMessage,
        };
    }
}
