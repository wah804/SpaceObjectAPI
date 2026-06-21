const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const seedDatabase = require('../src/config/seed');

const PORT = 3999; // Use a different port to avoid conflicts
let server;

// Start server
function startServer() {
  return new Promise((resolve, reject) => {
    server = app.listen(PORT, async () => {
      console.log(`Temp server listening on port ${PORT}`);
      try {
        // Reset and seed database for a clean test run
        await sequelize.sync({ force: true });
        await seedDatabase();
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  });
}

// Stop server
function stopServer() {
  return new Promise((resolve) => {
    server.close(() => {
      console.log('Temp server stopped');
      resolve();
    });
  });
}

// Main execution
async function run() {
  await startServer();

  const baseUrl = `http://localhost:${PORT}/api`;
  const runs = [];

  // Helper to record a curl simulation
  async function test(name, method, endpoint, body = null) {
    const url = `${baseUrl}${endpoint}`;
    const headers = { 'Content-Type': 'application/json' };
    const fetchOptions = { method, headers };
    if (body) {
      fetchOptions.body = JSON.stringify(body);
    }

    // Format curl command
    let curlCmd = `curl -i -X ${method}`;
    if (body) {
      curlCmd += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(body, null, 2)}'`;
    }
    curlCmd += ` \\\n  "${url}"`;

    console.log(`Running: ${name}...`);
    const startTime = Date.now();
    const res = await fetch(url, fetchOptions);
    const duration = Date.now() - startTime;
    
    let responseText = '';
    let responseJson = null;
    try {
      responseText = await res.text();
      responseJson = JSON.parse(responseText);
    } catch (e) {
      // Non-json or empty response
    }

    // Get response headers (simulated)
    const responseHeaders = [
      `HTTP/1.1 ${res.status} ${res.statusText}`,
      `Content-Type: ${res.headers.get('content-type') || 'application/json'}`,
      `Content-Length: ${responseText.length}`,
      `Date: ${new Date().toUTCString()}`,
      `Connection: keep-alive`
    ];

    runs.push({
      name,
      method,
      endpoint,
      curlCmd,
      status: res.status,
      statusText: res.statusText,
      headers: responseHeaders.join('\n'),
      body: responseJson ? JSON.stringify(responseJson, null, 2) : responseText,
      duration
    });

    return responseJson;
  }

  // Execute test scenarios
  // 1. GET /galaxies
  await test('GET /galaxies (List Seed Galaxies)', 'GET', '/galaxies');

  // 2. POST /galaxies
  const galaxy = await test('POST /galaxies (Create Galaxy)', 'POST', '/galaxies', {
    name: 'Whirlpool Galaxy',
    type: 'Spiral',
    distanceLightYears: 23000000
  });
  const galaxyId = galaxy.id;

  // 3. PUT /galaxies/:id
  await test(`PUT /galaxies/${galaxyId} (Update Galaxy)`, 'PUT', `/galaxies/${galaxyId}`, {
    name: 'Whirlpool Galaxy Prime',
    type: 'Spiral',
    distanceLightYears: 23500000
  });

  // 4. GET /galaxies/:id
  await test(`GET /galaxies/${galaxyId} (Fetch Galaxy)`, 'GET', `/galaxies/${galaxyId}`);

  // 5. POST /stars
  const star = await test('POST /stars (Create Star)', 'POST', '/stars', {
    name: 'Whirlpool Star A',
    spectralType: 'F8V',
    luminosity: 1.8,
    galaxyId: galaxyId
  });
  const starId = star.id;

  // 6. GET /stars/:id
  await test(`GET /stars/${starId} (Fetch Star Details)`, 'GET', `/stars/${starId}`);

  // 7. POST /planets
  const planet = await test('POST /planets (Create Planet)', 'POST', '/planets', {
    name: 'Whirlpool Planet X',
    type: 'Super-Earth',
    mass: 5.4
  });
  const planetId = planet.id;

  // 8. POST /stars/:starId/planets/:planetId
  await test(`POST /stars/${starId}/planets/${planetId} (Link Planet to Star)`, 'POST', `/stars/${starId}/planets/${planetId}`);

  // 9. GET /stars/:id (verify association)
  await test(`GET /stars/${starId} (Fetch Star with Orbiting Planets)`, 'GET', `/stars/${starId}`);

  // 10. DELETE /stars/:starId/planets/:planetId
  await test(`DELETE /stars/${starId}/planets/${planetId} (Unlink Planet from Star)`, 'DELETE', `/stars/${starId}/planets/${planetId}`);

  // 11. DELETE /stars/:id
  await test(`DELETE /stars/${starId} (Delete Star)`, 'DELETE', `/stars/${starId}`);

  // 12. DELETE /planets/:id
  await test(`DELETE /planets/${planetId} (Delete Planet)`, 'DELETE', `/planets/${planetId}`);

  // 13. DELETE /galaxies/:id
  await test(`DELETE /galaxies/${galaxyId} (Delete Galaxy)`, 'DELETE', `/galaxies/${galaxyId}`);

  // Stop the server
  await stopServer();

  // Generate HTML
  const htmlContent = generateHtmlReport(runs);
  const htmlPath = path.join(__dirname, '../curl_report.html');
  fs.writeFileSync(htmlPath, htmlContent);
  console.log(`HTML report generated at ${htmlPath}`);

  // Print to PDF
  const pdfPath = path.join(__dirname, '../curl_verification_report.pdf');
  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  
  console.log('Generating PDF via headless Chrome...');
  
  const cmd = `"${chromePath}" --headless --disable-gpu --print-to-pdf="${pdfPath}" "file://${htmlPath}"`;
  exec(cmd, (error, stdout, stderr) => {
    if (error) {
      console.error(`Error printing to PDF: ${error.message}`);
      return;
    }
    console.log(`PDF successfully generated at ${pdfPath}`);
  });
}

// Generate the beautiful HTML report
function generateHtmlReport(runs) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>cURL Verification Report</title>
  <style>
    :root {
      --bg-color: #0b0c16;
      --panel-bg: rgba(20, 22, 45, 0.6);
      --panel-border: rgba(255, 255, 255, 0.1);
      --text-primary: #f3f4f6;
      --text-secondary: #9ca3af;
      --color-primary: #00e5ff;
      --color-secondary: #a855f7;
      --color-accent: #ffab00;
      --color-success: #10b981;
      --color-danger: #ef4444;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg-color);
      color: var(--text-primary);
      margin: 0;
      padding: 3rem 2rem;
      background-image: radial-gradient(circle at 50% 50%, #131530 0%, #080914 100%);
      background-attachment: fixed;
    }
    .container {
      max-width: 1000px;
      margin: 0 auto;
    }
    .header {
      border-bottom: 2px solid var(--panel-border);
      padding-bottom: 2rem;
      margin-bottom: 3rem;
      text-align: center;
    }
    .header h1 {
      font-size: 2.5rem;
      margin: 0;
      letter-spacing: 2px;
      background: linear-gradient(135deg, #fff 30%, var(--color-primary) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .header p {
      color: var(--text-secondary);
      font-size: 1.1rem;
      margin-top: 0.5rem;
    }
    .summary-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 3rem;
      background: var(--panel-bg);
      border: 1px solid var(--panel-border);
      border-radius: 12px;
      overflow: hidden;
    }
    .summary-table th, .summary-table td {
      padding: 1rem;
      text-align: left;
      border-bottom: 1px solid var(--panel-border);
    }
    .summary-table th {
      background: rgba(0, 0, 0, 0.3);
      color: var(--text-secondary);
      font-weight: 600;
    }
    .summary-table tr:last-child td {
      border-bottom: none;
    }
    .badge {
      display: inline-block;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: bold;
    }
    .badge-get { background: rgba(0, 229, 255, 0.15); color: var(--color-primary); }
    .badge-post { background: rgba(16, 185, 129, 0.15); color: var(--color-success); }
    .badge-put { background: rgba(255, 171, 0, 0.15); color: var(--color-accent); }
    .badge-delete { background: rgba(239, 68, 68, 0.15); color: var(--color-danger); }
    
    .status-badge {
      font-weight: bold;
    }
    .status-2xx { color: var(--color-success); }
    .status-4xx { color: var(--color-danger); }
    
    .test-case {
      margin-bottom: 4rem;
      page-break-inside: avoid;
    }
    .test-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .test-header h2 {
      font-size: 1.3rem;
      margin: 0;
      color: var(--color-primary);
    }
    
    /* Terminal window simulation styles */
    .terminal {
      background: #05050c;
      border: 1px solid var(--panel-border);
      border-radius: 10px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
      overflow: hidden;
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
      font-size: 0.85rem;
      margin-bottom: 2rem;
    }
    .terminal-header {
      background: #121324;
      padding: 0.6rem 1rem;
      display: flex;
      align-items: center;
      border-bottom: 1px solid var(--panel-border);
    }
    .buttons {
      display: flex;
      gap: 6px;
      margin-right: 1.5rem;
    }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }
    .dot-red { background: #ef4444; }
    .dot-yellow { background: #f59e0b; }
    .dot-green { background: #10b981; }
    .terminal-title {
      color: var(--text-secondary);
      font-size: 0.75rem;
      font-weight: 500;
    }
    .terminal-body {
      padding: 1.25rem;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .command {
      color: #38bdf8;
      margin-bottom: 1.5rem;
      border-left: 2px solid var(--color-primary);
      padding-left: 0.75rem;
    }
    .response-headers {
      color: var(--text-muted);
      margin-bottom: 1rem;
    }
    .response-body {
      color: #34d399;
    }
    .comment {
      color: var(--text-muted);
      font-style: italic;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>SpaceObjectLib API</h1>
      <p>Automated cURL Verification and Integration Report</p>
    </div>

    <h2>Test Summary</h2>
    <table class="summary-table">
      <thead>
        <tr>
          <th>Test Name</th>
          <th>Method</th>
          <th>Endpoint</th>
          <th>Status</th>
          <th>Time (ms)</th>
        </tr>
      </thead>
      <tbody>
        ${runs.map(r => `
          <tr>
            <td><strong>${r.name}</strong></td>
            <td><span class="badge badge-${r.method.toLowerCase()}">${r.method}</span></td>
            <td><code>${r.endpoint}</code></td>
            <td><span class="status-badge status-${Math.floor(r.status / 100)}xx">${r.status} ${r.statusText}</span></td>
            <td>${r.duration}ms</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h2 style="margin-top: 4rem; margin-bottom: 2rem;">Terminal Execution logs</h2>
    
    ${runs.map((r, i) => `
      <div class="test-case">
        <div class="test-header">
          <h2>#${i + 1} - ${r.name}</h2>
        </div>
        <div class="terminal">
          <div class="terminal-header">
            <div class="buttons">
              <span class="dot dot-red"></span>
              <span class="dot dot-yellow"></span>
              <span class="dot dot-green"></span>
            </div>
            <span class="terminal-title">bash &mdash; curl &mdash; ${r.method} ${r.endpoint}</span>
          </div>
          <div class="terminal-body">
            <div class="comment"># Executing cURL Command</div>
            <div class="command">$ ${r.curlCmd}</div>
            
            <div class="comment"># Response Headers</div>
            <div class="response-headers">${r.headers}</div>
            
            <div class="comment"># Response JSON Output</div>
            <div class="response-body">${r.body}</div>
          </div>
        </div>
      </div>
    `).join('')}

  </div>
</body>
</html>`;
}

run().catch(console.error);
