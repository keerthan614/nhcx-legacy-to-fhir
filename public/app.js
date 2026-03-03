/**
 * NHCX FHIR Converter — Frontend Application
 */
document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const removeFile = document.getElementById('removeFile');
    const convertBtn = document.getElementById('convertBtn');
    const convertTextBtn = document.getElementById('convertTextBtn');
    const loadSampleBtn = document.getElementById('loadSampleBtn');
    const textInput = document.getElementById('textInput');
    const bundleType = document.getElementById('bundleType');
    const maxRecords = document.getElementById('maxRecords');
    const progressContainer = document.getElementById('progressContainer');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    const resultsSection = document.getElementById('resultsSection');
    const summaryGrid = document.getElementById('summaryGrid');
    const bundlesList = document.getElementById('bundlesList');
    const downloadAllBtn = document.getElementById('downloadAllBtn');

    let selectedFile = null;
    let lastResults = null;

    // Drop zone events
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
    });

    fileInput.addEventListener('change', e => {
        if (e.target.files.length) handleFile(e.target.files[0]);
    });

    removeFile.addEventListener('click', () => {
        selectedFile = null;
        fileInfo.style.display = 'none';
        dropZone.style.display = 'block';
        convertBtn.disabled = true;
        fileInput.value = '';
    });

    function handleFile(file) {
        selectedFile = file;
        fileName.textContent = file.name;
        fileSize.textContent = formatBytes(file.size);
        fileInfo.style.display = 'flex';
        dropZone.style.display = 'none';
        convertBtn.disabled = false;
    }

    function formatBytes(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    }

    // Convert file
    convertBtn.addEventListener('click', async () => {
        if (!selectedFile) return;
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('bundleType', bundleType.value);
        formData.append('maxRecords', maxRecords.value);

        showProgress('Uploading and parsing file...');
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<span class="spinner"></span> Converting...';

        try {
            updateProgress(20, 'Parsing legacy data...');
            const response = await fetch('/api/convert', { method: 'POST', body: formData });

            updateProgress(60, 'Generating FHIR bundles...');
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            updateProgress(90, 'Validating bundles...');
            await sleep(300);

            updateProgress(100, 'Complete!');
            await sleep(400);

            lastResults = data;
            displayResults(data);
            hideProgress();
        } catch (err) {
            hideProgress();
            alert('Conversion error: ' + err.message);
        } finally {
            convertBtn.disabled = false;
            convertBtn.innerHTML = '<span class="btn-icon">🔄</span> Convert to FHIR';
        }
    });

    // Convert text
    convertTextBtn.addEventListener('click', async () => {
        const content = textInput.value.trim();
        if (!content) return alert('Please paste some content first.');

        convertTextBtn.disabled = true;
        convertTextBtn.innerHTML = '<span class="spinner"></span> Converting...';

        try {
            const response = await fetch('/api/convert-text', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content, bundleType: bundleType.value })
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            lastResults = {
                ...data,
                sourceFormat: 'text_input',
                totalSourceRecords: data.totalRecords,
                summary: {
                    totalBundles: data.bundles.length,
                    validBundles: data.bundles.filter(b => b.valid).length,
                    totalErrors: data.bundles.reduce((s, b) => s + b.errors.length, 0),
                    totalWarnings: data.bundles.reduce((s, b) => s + b.warnings.length, 0)
                }
            };
            displayResults(lastResults);
        } catch (err) {
            alert('Conversion error: ' + err.message);
        } finally {
            convertTextBtn.disabled = false;
            convertTextBtn.innerHTML = '<span class="btn-icon">🔄</span> Convert Text';
        }
    });

    // Load sample HL7
    loadSampleBtn.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/sample-hl7');
            const data = await response.json();
            textInput.value = data.content;
        } catch (err) {
            alert('Failed to load sample: ' + err.message);
        }
    });

    // Download all
    downloadAllBtn.addEventListener('click', () => {
        if (!lastResults?.bundles) return;

        lastResults.bundles.forEach((b, idx) => {
            const blob = new Blob([JSON.stringify(b.fhirBundle, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const bundleType = b.bundleType || 'bundle';
            a.download = `fhir_${bundleType.toLowerCase()}_${idx + 1}.json`;
            a.click();
            URL.revokeObjectURL(url);
        });
    });

    // Display
    function displayResults(data) {
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });

        // Summary
        summaryGrid.innerHTML = `
      <div class="summary-card">
        <div class="number">${data.summary.totalBundles || data.bundles?.length || 0}</div>
        <div class="label">FHIR Bundles Generated</div>
      </div>
      <div class="summary-card success">
        <div class="number">${data.summary.validBundles || 0}</div>
        <div class="label">Valid Bundles</div>
      </div>
      <div class="summary-card ${data.summary.totalErrors > 0 ? 'error' : ''}">
        <div class="number">${data.summary.totalErrors || 0}</div>
        <div class="label">Validation Errors</div>
      </div>
      <div class="summary-card">
        <div class="number">${data.summary.totalWarnings || 0}</div>
        <div class="label">Warnings</div>
      </div>
      <div class="summary-card">
        <div class="number">${data.totalSourceRecords || '-'}</div>
        <div class="label">Source Records</div>
      </div>
      <div class="summary-card">
        <div class="number">${(data.sourceFormat || 'N/A').replace(/_/g, ' ')}</div>
        <div class="label">Detected Format</div>
      </div>
    `;

        // Bundle list
        bundlesList.innerHTML = '';
        (data.bundles || []).forEach((b, idx) => {
            const card = document.createElement('div');
            card.className = 'bundle-card';
            card.style.animationDelay = (idx * 0.05) + 's';

            const errorsCount = b.errors?.length || 0;
            const warningsCount = b.warnings?.length || 0;

            card.innerHTML = `
        <div class="bundle-header" onclick="this.nextElementSibling.classList.toggle('open')">
          <div class="bundle-info">
            <div class="bundle-status ${b.valid ? 'valid' : 'invalid'}"></div>
            <div>
              <div class="bundle-title">${b.bundleType || 'FHIR Bundle'} #${idx + 1}</div>
              <div class="bundle-meta">ID: ${(b.bundleId || '').substring(0, 8)}...</div>
            </div>
          </div>
          <div class="bundle-tags">
            <span class="tag tag-entries">${b.entryCount || 0} entries</span>
            ${b.valid ? '<span class="tag tag-valid">✓ Valid</span>' : ''}
            ${errorsCount > 0 ? `<span class="tag tag-errors">${errorsCount} errors</span>` : ''}
            ${warningsCount > 0 ? `<span class="tag tag-warnings">${warningsCount} warnings</span>` : ''}
          </div>
        </div>
        <div class="bundle-body">
          <div class="bundle-tabs">
            <div class="bundle-tab active" onclick="switchTab(this, 'json-${idx}')">FHIR JSON</div>
            <div class="bundle-tab" onclick="switchTab(this, 'validation-${idx}')">Validation</div>
          </div>
          <div class="tab-content active" id="json-${idx}">
            <div class="json-view">${syntaxHighlight(JSON.stringify(b.fhirBundle, null, 2))}</div>
          </div>
          <div class="tab-content" id="validation-${idx}">
            <ul class="validation-list">
              ${b.valid && errorsCount === 0 && warningsCount === 0 ? '<li class="success">✓ Bundle passes all validation checks</li>' : ''}
              ${(b.errors || []).map(e => `<li class="error">✗ ${escapeHtml(e)}</li>`).join('')}
              ${(b.warnings || []).map(w => `<li class="warning">⚠ ${escapeHtml(w)}</li>`).join('')}
            </ul>
          </div>
        </div>
      `;
            bundlesList.appendChild(card);
        });
    }

    // Progress helpers
    function showProgress(text) {
        progressContainer.style.display = 'block';
        progressFill.style.width = '0%';
        progressText.textContent = text;
    }

    function updateProgress(pct, text) {
        progressFill.style.width = pct + '%';
        progressText.textContent = text;
    }

    function hideProgress() {
        setTimeout(() => { progressContainer.style.display = 'none'; }, 500);
    }

    function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function syntaxHighlight(json) {
        json = escapeHtml(json);
        return json.replace(/"([^"]+)":/g, '<span style="color:#818cf8">"$1"</span>:')
            .replace(/: "([^"]+)"/g, ': <span style="color:#34d399">"$1"</span>')
            .replace(/: (\d+\.?\d*)/g, ': <span style="color:#fbbf24">$1</span>')
            .replace(/: (true|false)/g, ': <span style="color:#f87171">$1</span>')
            .replace(/: (null)/g, ': <span style="color:#64748b">$1</span>');
    }
});

// Global tab switching function
function switchTab(tabEl, contentId) {
    const parent = tabEl.closest('.bundle-body');
    parent.querySelectorAll('.bundle-tab').forEach(t => t.classList.remove('active'));
    parent.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tabEl.classList.add('active');
    document.getElementById(contentId).classList.add('active');
}
