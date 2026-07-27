import test from 'node:test';
import assert from 'node:assert';
import { normalizeUrl, parseHtml } from '../utils/auditor.js';

// --- GROUP 1: normalizeUrl Tests ---

test('normalizeUrl - happy path: normalizes URL with missing protocol prefix', () => {
    const input = 'example.com';
    const output = normalizeUrl(input);
    assert.strictEqual(output, 'https://example.com/');
});

test('normalizeUrl - happy path: preserves existing https protocol and path', () => {
    const input = 'https://news.ycombinator.com/news?p=3';
    const output = normalizeUrl(input);
    assert.strictEqual(output, 'https://news.ycombinator.com/news?p=3');
});

test('normalizeUrl - failure case 1: throws error on empty string URL', () => {
    assert.throws(() => {
        normalizeUrl('');
    }, /URL input is empty/);
});

test('normalizeUrl - failure case 2: throws error on unsupported protocol', () => {
    assert.throws(() => {
        normalizeUrl('ftp://files.example.com');
    }, /Invalid URL protocol/);
});

// --- GROUP 2: parseHtml Tests ---

test('parseHtml - happy path: parses valid SEO markers, Alt attributes and word counts', () => {
    const mockHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Test Page Title</title>
          <meta name="description" content="This is a test meta description details.">
        </head>
        <body>
          <h1>Heading 1 - Core Topic</h1>
          <p>This is a paragraph with several terms. It has some text content.</p>
          <img src="logo.png" alt="Company Logo" />
          <img src="banner.jpg" alt="   " />
          <img src="chart.png" />
        </body>
      </html>
    `;

    const result = parseHtml(mockHtml, 200, 150);

    assert.strictEqual(result.status, 'success');
    assert.strictEqual(result.statusCode, 200);
    assert.strictEqual(result.responseTime, 150);
    assert.strictEqual(result.title, 'Test Page Title');
    assert.strictEqual(result.metaDescription, 'This is a test meta description details.');
    assert.strictEqual(result.h1Count, 1);

    // Images: 3 total. 1 logo has alt. 1 banner has empty whitespace alt. 1 chart has no alt.
    // So 2 missing alt.
    assert.strictEqual(result.imagesTotal, 3);
    assert.strictEqual(result.imagesMissingAlt, 2);

    // Word count check
    assert.ok(result.wordCount > 5, `Word count should be calculated, got ${result.wordCount}`);
});

test('parseHtml - failure case 1: throws error on invalid non-string input type', () => {
    assert.throws(() => {
        parseHtml(null, 200);
    }, /Invalid response content format/);

    assert.throws(() => {
        parseHtml(undefined, 200);
    }, /Invalid response content format/);

    assert.throws(() => {
        parseHtml({ data: 'html' }, 200);
    }, /Invalid response content format/);
});

test('parseHtml - failure case 2: parses empty/malformed HTML page safely without breaking', () => {
    const mockHtml = ``;
    const result = parseHtml(mockHtml, 200, 50);

    assert.strictEqual(result.status, 'success');
    assert.strictEqual(result.title, '');
    assert.strictEqual(result.metaDescription, '');
    assert.strictEqual(result.h1Count, 0);
    assert.strictEqual(result.imagesTotal, 0);
    assert.strictEqual(result.imagesMissingAlt, 0);
    assert.strictEqual(result.wordCount, 0);
});
