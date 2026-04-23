// --- DOM ELEMENTS ---
const dropZone      = document.getElementById('drop-zone');
const fileInput     = document.getElementById('file-input');
const previewWrap   = document.getElementById('preview-wrap');
const previewImg    = document.getElementById('preview-img');
const previewName   = document.getElementById('preview-name');
const analyseBtn    = document.getElementById('analyse-btn');
const resultPanel   = document.getElementById('result-panel');
const verdictLabel  = document.getElementById('verdict-label');
const verdictSub    = document.getElementById('verdict-sub');
const confBar       = document.getElementById('conf-bar');
const confPct       = document.getElementById('conf-pct');
const apiLog        = document.getElementById('api-log');
const rawOutput     = document.getElementById('raw-output');

let currentFile = null;

// --- UPLOAD HANDLERS ---
dropZone.onclick = () => fileInput.click();

fileInput.onchange = (e) => {
    if (e.target.files.length) handleFile(e.target.files[0]);
};

dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); };
dropZone.ondragleave = () => { dropZone.classList.remove('drag-over'); };
dropZone.ondrop = (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
};

function handleFile(file) {
    if (!file.type.startsWith('image/')) {
        addLog('ERR', 'Invalid file type. Please upload an image.');
        return;
    }
    currentFile = file;
    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewName.textContent = `${file.name} (${(file.size/1024).toFixed(1)} KB)`;
    
    // UI Transitions
    dropZone.classList.add('hidden');
    previewWrap.classList.remove('hidden');
    resultPanel.classList.add('hidden');
    
    addLog('INFO', `Image loaded: ${file.name}`);
}

function resetUI() {
    currentFile = null;
    fileInput.value = '';
    dropZone.classList.remove('hidden');
    previewWrap.classList.add('hidden');
    resultPanel.classList.add('hidden');
    addLog('INFO', 'System reset. Waiting for new image upload…');
}

// --- LOGGING ---
function addLog(type, msg) {
    const now = new Date().toTimeString().slice(0, 8);
    const cls = type === 'OK' ? 'log-ok' : type === 'ERR' ? 'log-err' : 'log-info';
    const line = document.createElement('div');
    line.className = 'log-line';
    
    if (type === 'BOOT') {
        line.innerHTML = `<span class="log-time">[BOOT]</span><span class="log-info">${msg}</span>`;
    } else {
        line.innerHTML = `<span class="log-time">[${now}]</span><span class="${cls}">${type === 'INFO' ? '' : type + ': '}${msg}</span>`;
    }
    
    apiLog.appendChild(line);
    apiLog.scrollTop = apiLog.scrollHeight;
}

function clearLog() {
    apiLog.innerHTML = '';
}

// --- ANALYSIS LOGIC ---
async function analyse() {
    if (!currentFile) return;

    analyseBtn.disabled = true;
    analyseBtn.textContent = '⏳ Sending to API…';
    
    // Always use relative path now
    const fetchUrl = '/predict';
    
    addLog('INFO', `POST ${fetchUrl}`);

    const formData = new FormData();
    formData.append('image', currentFile);

    try {
        const response = await fetch(fetchUrl, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}`);
        }

        const result = await response.json();
        addLog('OK', `Response: ${result.prediction} — ${result.confidence_percent}% confidence`);
        showResult(result);

    } catch (err) {
        addLog('ERR', `API Error: ${err.message} — running demo simulation`);
        
        await new Promise(r => setTimeout(r, 900));
        const infected = Math.random() > 0.45;
        const conf = 75 + Math.random() * 22;
        const demoResult = {
            prediction: infected ? 'Infected' : 'Healthy',
            confidence_percent: parseFloat(conf.toFixed(2)),
            raw_sigmoid_output: infected ? parseFloat((conf / 100).toFixed(6)) : parseFloat(((100 - conf) / 100).toFixed(6))
        };
        addLog('INFO', `[DEMO] Simulated: ${demoResult.prediction} — ${demoResult.confidence_percent}%`);
        showResult(demoResult);
    } finally {
        analyseBtn.disabled = false;
        analyseBtn.textContent = '⚡ Analyse Cell →';
    }
}

function showResult(r) {
    const infected = r.prediction === 'Infected';
    const cls = infected ? 'infected' : 'healthy';

    // Update Text
    verdictLabel.textContent = r.prediction;
    verdictLabel.className = `verdict-label ${cls}`;
    verdictSub.textContent = infected 
        ? 'Plasmodium parasite detected in cell' 
        : 'No parasite detected — cell appears healthy';
    
    // Update Metadata
    rawOutput.textContent = r.raw_sigmoid_output;
    confPct.textContent = r.confidence_percent + '%';

    // Update Bar
    confBar.className = `conf-bar-fill ${cls}`;
    confBar.style.width = '0%';
    resultPanel.classList.remove('hidden');
    
    // Animate bar
    setTimeout(() => {
        confBar.style.width = r.confidence_percent + '%';
    }, 50);
}