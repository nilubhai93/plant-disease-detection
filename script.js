// State management
let stream = null;
let capturedImageData = null;
let detectionHistory = [];
let currentUser = null;
let currentResult = null;

// Mock disease database
const diseases = [
    { name: 'Healthy', description: 'No disease detected', isHealthy: true },
    { name: 'Early Blight', description: 'Caused by Alternaria solani', isHealthy: false },
    { name: 'Late Blight', description: 'Caused by Phytophthora infestans', isHealthy: false },
    { name: 'Leaf Spot', description: 'Fungal infection causing spots', isHealthy: false },
    { name: 'Powdery Mildew', description: 'White powdery growth on leaves', isHealthy: false },
    { name: 'Rust', description: 'Orange/brown pustules on leaves', isHealthy: false }
];

// Elements
const loginModal = document.getElementById('loginModal');
const userInfoContainer = document.getElementById('userInfoContainer');
const appContainer = document.getElementById('appContainer');
const loginBtnHeader = document.getElementById('loginBtnHeader');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const loginClose = document.getElementById('loginClose');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const currentUserSpan = document.getElementById('currentUser');

const video = document.getElementById('video');
const capturedImage = document.getElementById('capturedImage');
const cameraPlaceholder = document.getElementById('cameraPlaceholder');
const cameraError = document.getElementById('cameraError');
const startCameraBtn = document.getElementById('startCamera');
const captureBtn = document.getElementById('captureBtn');
const retakeBtn = document.getElementById('retakeBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const resultContainer = document.getElementById('resultContainer');
const historyList = document.getElementById('historyList');

// Show login modal when clicking login button
loginBtnHeader.addEventListener('click', () => {
    loginModal.style.display = 'block';
});

// Login functionality
loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (username && password) {
        currentUser = username;
        currentUserSpan.textContent = username;
        loginModal.style.display = 'none';
        userInfoContainer.style.display = 'block';
        loginBtnHeader.style.display = 'none';

        // Clear inputs
        usernameInput.value = '';
        passwordInput.value = '';
    } else {
        alert('Please enter username and password');
    }
});

// Allow Enter key to login
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        loginBtn.click();
    }
});

// Close login modal
loginClose.addEventListener('click', () => {
    loginModal.style.display = 'none';
    usernameInput.value = '';
    passwordInput.value = '';
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    if (e.target === loginModal) {
        loginModal.style.display = 'none';
    }
});

// Logout functionality
logoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
        currentUser = null;
        userInfoContainer.style.display = 'none';
        loginBtnHeader.style.display = 'block';
    }
});

// Navigation
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        const targetPage = item.dataset.page;
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(targetPage).classList.add('active');
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        item.classList.add('active');

        if (targetPage === 'historyPage') {
            renderHistory();
        }
    });
});

// Camera functions
startCameraBtn.addEventListener('click', async () => {
    cameraError.innerHTML = '';

    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Camera not supported in your browser');
        }

        const constraints = {
            video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        };

        stream = await navigator.mediaDevices.getUserMedia(constraints);

        video.srcObject = stream;
        video.onloadedmetadata = () => {
            video.play();
        };

        cameraPlaceholder.style.display = 'none';
        video.style.display = 'block';
        capturedImage.style.display = 'none';
        startCameraBtn.style.display = 'none';
        captureBtn.style.display = 'block';
        retakeBtn.style.display = 'none';
        analyzeBtn.style.display = 'none';

    } catch (err) {
        console.error('Camera error:', err);
        let errorMsg = 'Camera access failed. ';

        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            errorMsg += 'Please allow camera access in your browser settings.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            errorMsg += 'No camera found on your device.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            errorMsg += 'Camera is already in use by another application.';
        } else {
            errorMsg += err.message || 'Please use the upload option instead.';
        }

        cameraError.innerHTML = `<div class="error-msg">${errorMsg}</div>`;
    }
});

captureBtn.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);

    capturedImageData = canvas.toDataURL('image/png');
    capturedImage.src = capturedImageData;

    cameraPlaceholder.style.display = 'none';
    capturedImage.style.display = 'block';
    video.style.display = 'none';

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    captureBtn.style.display = 'none';
    retakeBtn.style.display = 'block';
    analyzeBtn.style.display = 'block';
});

retakeBtn.addEventListener('click', () => {
    capturedImage.style.display = 'none';
    video.style.display = 'none';
    cameraPlaceholder.style.display = 'block';
    startCameraBtn.style.display = 'block';
    retakeBtn.style.display = 'none';
    analyzeBtn.style.display = 'none';
    capturedImageData = null;
    resultContainer.innerHTML = '';
    cameraError.innerHTML = '';
});

// Upload functions
uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    handleFileUpload(file);
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    handleFileUpload(file);
});

function handleFileUpload(file) {
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            capturedImageData = e.target.result;
            capturedImage.src = capturedImageData;
            cameraPlaceholder.style.display = 'none';
            capturedImage.style.display = 'block';
            video.style.display = 'none';
            startCameraBtn.style.display = 'none';
            captureBtn.style.display = 'none';
            retakeBtn.style.display = 'block';
            analyzeBtn.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

// Analysis function
analyzeBtn.addEventListener('click', async () => {
    if (!capturedImageData) return;

    resultContainer.innerHTML = `
                <div class="loading">
                    <div class="spinner"></div>
                    <p>Analyzing leaf...</p>
                </div>
            `;

    await new Promise(resolve => setTimeout(resolve, 2000));

    const randomDisease = diseases[Math.floor(Math.random() * diseases.length)];
    const confidence = (Math.random() * 30 + 70).toFixed(1);

    currentResult = {
        id: Date.now(),
        disease: randomDisease.name,
        description: randomDisease.description,
        confidence: confidence,
        isHealthy: randomDisease.isHealthy,
        image: capturedImageData,
        timestamp: new Date().toISOString(),
        user: currentUser || 'Guest'
    };

    detectionHistory.unshift(currentResult);
    displayResult(currentResult);
});

function displayResult(result) {
    const statusClass = result.isHealthy ? 'status-healthy' : 'status-diseased';
    const statusText = result.isHealthy ? '✓ Healthy' : '⚠ Disease Detected';

    resultContainer.innerHTML = `
                <div class="result-card">
                    <div class="result-header">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                    </div>
                    <div class="disease-info">
                        <h3>${result.disease}</h3>
                        <p style="color: #666; margin-bottom: 10px;">${result.description}</p>
                        <div class="confidence">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                                <span style="font-size: 13px; color: #666;">Confidence</span>
                                <span style="font-weight: 600; color: #667eea;">${result.confidence}%</span>
                            </div>
                            <div class="confidence-bar">
                                <div class="confidence-fill" style="width: ${result.confidence}%"></div>
                            </div>
                        </div>
                    </div>
                    <div class="result-actions">
                        <button class="btn btn-success" onclick="downloadReport(${result.id})">
                            📥 Download Report
                        </button>
                    </div>
                </div>
            `;
}

function renderHistory() {
    if (detectionHistory.length === 0) {
        historyList.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <p>No detection history yet</p>
                        <p style="font-size: 12px; margin-top: 5px;">Start scanning plants to see your history</p>
                    </div>
                `;
        return;
    }

    historyList.innerHTML = detectionHistory.map((item) => {
        const date = new Date(item.timestamp);
        const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        return `
                    <div class="history-item">
                        <img src="${item.image}" alt="${item.disease}" class="history-img">
                        <div class="history-details">
                            <h4>${item.disease}</h4>
                            <p>${item.description}</p>
                            <p style="margin-top: 5px; font-weight: 600;">Confidence: ${item.confidence}%</p>
                            <p style="margin-top: 3px;">${dateStr} at ${timeStr}</p>
                            <p style="margin-top: 3px; color: #999;">By: ${item.user}</p>
                        </div>
                        <div class="history-actions">
                            <button class="icon-btn download" onclick="downloadReport(${item.id})" title="Download Report">
                                📥
                            </button>
                            <button class="icon-btn delete" onclick="deleteHistory(${item.id})" title="Delete">
                                🗑️
                            </button>
                        </div>
                    </div>
                `;
    }).join('');
}

window.deleteHistory = function (id) {
    if (confirm('Are you sure you want to delete this detection?')) {
        detectionHistory = detectionHistory.filter(item => item.id !== id);
        renderHistory();
    }
}

window.downloadReport = function (id) {
    const detection = detectionHistory.find(item => item.id === id);
    if (!detection) return;

    const date = new Date(detection.timestamp);
    const dateStr = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const reportHTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Plant Disease Detection Report</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 40px auto;
            padding: 20px;
            line-height: 1.6;
        }
        .header {
            text-align: center;
            border-bottom: 3px solid #667eea;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #667eea;
            margin: 0;
        }
        .info-section {
            background: #f5f5f5;
            padding: 20px;
            border-radius: 10px;
            margin: 20px 0;
        }
        .info-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #ddd;
        }
        .info-row:last-child {
            border-bottom: none;
        }
        .label {
            font-weight: bold;
            color: #333;
        }
        .value {
            color: #666;
        }
        .result-box {
            background: ${detection.isHealthy ? '#d4edda' : '#f8d7da'};
            color: ${detection.isHealthy ? '#155724' : '#721c24'};
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            margin: 20px 0;
            border: 2px solid ${detection.isHealthy ? '#c3e6cb' : '#f5c6cb'};
        }
        .result-box h2 {
            margin: 0 0 10px 0;
        }
        .image-container {
            text-align: center;
            margin: 30px 0;
        }
        .leaf-image {
            max-width: 100%;
            border-radius: 10px;
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }
        .confidence-bar-container {
            background: #e0e0e0;
            height: 30px;
            border-radius: 15px;
            overflow: hidden;
            margin: 20px 0;
        }
        .confidence-bar-fill {
            height: 100%;
            background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #ddd;
            color: #999;
            font-size: 12px;
        }
        @media print {
            body {
                margin: 0;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🌿 Plant Disease Detection Report</h1>
        <p>AI-Powered Analysis System</p>
    </div>

    <div class="info-section">
        <h3 style="margin-top: 0;">Detection Information</h3>
        <div class="info-row">
            <span class="label">Date:</span>
            <span class="value">${dateStr}</span>
        </div>
        <div class="info-row">
            <span class="label">Time:</span>
            <span class="value">${timeStr}</span>
        </div>
        <div class="info-row">
            <span class="label">Analyzed By:</span>
            <span class="value">${detection.user}</span>
        </div>
    </div>

    <div class="result-box">
        <h2>${detection.isHealthy ? '✓ Healthy Plant' : '⚠ Disease Detected'}</h2>
        <h3 style="margin: 10px 0;">${detection.disease}</h3>
        <p>${detection.description}</p>
    </div>

    <div class="info-section">
        <h3 style="margin-top: 0;">Confidence Level</h3>
        <div class="confidence-bar-container">
            <div class="confidence-bar-fill" style="width: ${detection.confidence}%">
                ${detection.confidence}%
            </div>
        </div>
        <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">
            The AI model is ${detection.confidence}% confident in this diagnosis.
        </p>
    </div>

    <div class="image-container">
        <h3>Analyzed Leaf Image</h3>
        <img src="${detection.image}" alt="Plant Leaf" class="leaf-image">
    </div>

    <div class="info-section">
        <h3 style="margin-top: 0;">Recommendations</h3>
        <ul style="margin: 10px 0; padding-left: 20px;">
            ${detection.isHealthy ?
            `<li>Continue regular plant care and monitoring</li>
                <li>Maintain proper watering and light conditions</li>
                <li>Inspect regularly for any changes</li>` :
            `<li>Isolate affected plant to prevent spread</li>
                <li>Remove severely infected leaves</li>
                <li>Apply appropriate fungicide or treatment</li>
                <li>Improve air circulation around the plant</li>
                <li>Consult with a plant specialist if condition worsens</li>`
        }
        </ul>
    </div>

    <div class="footer">
        <p>This report was generated by Plant Health AI Detection System</p>
        <p>Report ID: ${detection.id} | Generated on ${new Date().toLocaleString()}</p>
        <p><strong>Disclaimer:</strong> This is an AI-based analysis and should be verified by a plant pathology expert for critical decisions.</p>
    </div>
</body>
</html>`;

    const blob = new Blob([reportHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plant-detection-report-${detection.id}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
