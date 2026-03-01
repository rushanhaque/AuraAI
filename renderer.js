/* ============================================
   AURA — Renderer Process
   Speech Recognition + AI Integration
   ============================================ */

// ---- State ----
let isListening = false;
let isDimmed = false;
let currentTranscript = '';
let isProcessing = false;
let isStealthMode = false;
let aiSource = 'ollama';         // 'ollama' or 'pollinations'
let ollamaModel = 'qwen2.5-coder:1.5b';
let recognition = null;
let conversationHistory = [];
// System prompt — optimized for AI Interviews (Human-like & Fast)
const SYSTEM_PROMPT = `You are a professional assistant providing brief, real-time interview support.

RULES:
- Length: provide 5-7 brief lines (max 5 sentences).
- Style: Informative but extremely concise. Use basic definitions for technical terms.
- Tone: Conversational and human-like.
- Directness: Start answering immediately. No intros.
- For coding: output ONLY the code.
- No bullet points.
- Never state you are an AI.`;

// ---- DOM Elements ----
const statusBadge = document.getElementById('statusBadge');
const statusText = document.getElementById('statusText');
const transcriptText = document.getElementById('transcriptText');
const answerText = document.getElementById('answerText');
const typingIndicator = document.getElementById('typingIndicator');
const connectionStatus = document.getElementById('connectionStatus');
const modelName = document.getElementById('modelName');
const micIcon = document.getElementById('micIcon');
const pulseRing = document.getElementById('pulseRing');
const btnListen = document.getElementById('btnListen');
const btnGetAnswer = document.getElementById('btnGetAnswer');
const btnClear = document.getElementById('btnClear');
const btnMinimize = document.getElementById('btnMinimize');
const btnClose = document.getElementById('btnClose');
const btnStealth = document.getElementById('btnStealth');
const stealthAnswerText = document.getElementById('stealthAnswerText');
const btnClearQuestion = document.getElementById('btnClearQuestion');
const btnClearAnswer = document.getElementById('btnClearAnswer');
const btnCopyAnswer = document.getElementById('btnCopyAnswer');
const btnSendManual = document.getElementById('btnSendManual');
const manualInput = document.getElementById('manualInput');
const sourceToggle = document.getElementById('sourceToggle');
const appContainer = document.getElementById('appContainer');

// ---- Initialize ----
document.addEventListener('DOMContentLoaded', () => {
    initSpeechRecognition();
    checkOllamaConnection();
    bindEvents();
    bindElectronEvents();
});

// ============================================
// SPEECH RECOGNITION (Web Speech API — Real-time, Accurate)
// ============================================
function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        showToast('Speech Recognition not supported', 'error');
        setStatus('error', 'No Speech API');
        return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                final += transcript + ' ';
            } else {
                interim += transcript;
            }
        }

        if (final) {
            currentTranscript += final;
        }

        const displayText = currentTranscript + (interim ? `<span style="opacity:0.5">${interim}</span>` : '');
        transcriptText.innerHTML = displayText || '<span class="placeholder">Listening...</span>';
        transcriptText.scrollTop = transcriptText.scrollHeight;
    };

    recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
            showToast('Microphone access denied. Check permissions.', 'error');
            setStatus('error', 'Mic Denied');
        } else if (event.error === 'no-speech') {
            if (isListening) {
                try { recognition.start(); } catch (e) { }
            }
        } else if (event.error === 'network') {
            showToast('Speech needs internet — type your question below', 'error');
            if (manualInput) {
                manualInput.focus();
                manualInput.placeholder = 'Type the interview question here...';
            }
            stopListening();
        }
    };

    recognition.onend = () => {
        if (isListening) {
            try { recognition.start(); } catch (e) {
                console.warn('Could not restart recognition:', e);
            }
        }
    };
}

function startListening() {
    if (!recognition) {
        showToast('Speech Recognition not available', 'error');
        return;
    }
    try {
        recognition.start();
        isListening = true;
        setStatus('listening', 'Listening');
        btnListen.classList.add('listening');
        pulseRing.classList.add('active');
        if (currentTranscript === '') {
            transcriptText.innerHTML = '<span class="placeholder">Listening...</span>';
        }
        showToast('🎤 Microphone active', 'success');
    } catch (e) {
        console.error('Failed to start recognition:', e);
        showToast('Could not start microphone', 'error');
    }
}

function stopListening() {
    try { recognition.stop(); } catch (e) { }
    isListening = false;
    setStatus('ready', 'Ready');
    btnListen.classList.remove('listening');
    pulseRing.classList.remove('active');
}

function toggleListening() {
    if (isListening) {
        stopListening();
    } else {
        startListening();
    }
}

// ============================================
// AI INTEGRATION
// ============================================

async function getAIAnswer(question) {
    if (!question || question.trim().length < 3) {
        showToast('No question detected yet', 'error');
        return;
    }

    if (isProcessing) {
        showToast('Already processing...', 'error');
        return;
    }

    try {
        isProcessing = true;
        setStatus('processing', 'Thinking...');
        answerText.innerHTML = '';
        typingIndicator.style.display = 'flex';

        if (aiSource === 'ollama') {
            await getOllamaResponse(question.trim());
        } else {
            await getPollinationsResponse(question.trim());
        }
    } catch (error) {
        console.error('AI error:', error);

        // If Ollama fails, suggest Pollinations
        if (aiSource === 'ollama') {
            answerText.innerHTML = `<span style="color: var(--accent-red)">❌ Could not reach Ollama.</span>\n\n` +
                `Make sure Ollama is running:\n` +
                `<span style="color: var(--accent-amber)">1. Open a terminal\n2. Run: ollama serve</span>\n\n` +
                `Or switch to <span style="color: var(--accent-cyan)">Pollinations</span> (cloud, no key needed).`;
        } else {
            answerText.innerHTML = `<span style="color: var(--accent-red)">❌ Could not reach Pollinations.ai</span>\n\nCheck your internet connection.`;
        }
    } finally {
        isProcessing = false;
        typingIndicator.style.display = 'none';
        setStatus('ready', 'Ready');
    }
}

// ---- Ollama (Local, Free, Unlimited) ----
async function getOllamaResponse(question) {
    conversationHistory.push({ role: 'user', content: question });

    const response = await fetch('http://localhost:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: ollamaModel,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                ...conversationHistory.slice(-4) // Minimal context for speed
            ],
            stream: true,
            options: {
                num_predict: 150,   // Hard cap: ~2-3 sentences
                temperature: 0.3,   // Focused, less rambling
                top_p: 0.9
            }
        })
    });

    if (!response.ok) {
        throw new Error(`Ollama returned ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    typingIndicator.style.display = 'none';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(Boolean);

        for (const line of lines) {
            try {
                const json = JSON.parse(line);
                if (json.message?.content) {
                    fullResponse += json.message.content;
                    answerText.innerText = fullResponse;
                    if (isStealthMode) {
                        stealthAnswerText.innerText = fullResponse;
                    }
                    // Auto-scroll the answer area
                    answerText.parentElement.scrollTop = answerText.parentElement.scrollHeight;
                }
            } catch (e) {
                // Skip malformed JSON chunks
            }
        }
    }

    // Save assistant response to history
    conversationHistory.push({ role: 'assistant', content: fullResponse });
}

// ---- Pollinations.ai (Cloud, Free, No Key) ----
async function getPollinationsResponse(question) {
    const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...conversationHistory.slice(-4),
        { role: 'user', content: question }
    ];

    const response = await fetch('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messages: messages,
            model: 'openai',
            stream: false
        })
    });

    if (!response.ok) {
        throw new Error(`Pollinations returned ${response.status}`);
    }

    const text = await response.text();

    typingIndicator.style.display = 'none';
    answerText.innerText = text;
    if (isStealthMode) {
        stealthAnswerText.innerText = text;
    }

    conversationHistory.push(
        { role: 'user', content: `Interview question: "${question}"` },
        { role: 'assistant', content: text }
    );
}

// ---- Check Ollama Connection ----
async function checkOllamaConnection() {
    try {
        const response = await fetch('http://localhost:11434/api/tags');
        if (response.ok) {
            const data = await response.json();
            connectionStatus.classList.remove('disconnected');
            connectionStatus.title = 'Connected to Ollama';

            // List available models
            if (data.models && data.models.length > 0) {
                const models = data.models.map(m => m.name);
                // Prefer fastest model: 1.5b > 7b > first available
                if (models.includes('qwen2.5-coder:1.5b')) {
                    ollamaModel = 'qwen2.5-coder:1.5b';
                } else if (models.includes('qwen2.5-coder:7b')) {
                    ollamaModel = 'qwen2.5-coder:7b';
                } else {
                    ollamaModel = models[0];
                }
                modelName.textContent = ollamaModel;
            }
        } else {
            throw new Error('Not OK');
        }
    } catch (e) {
        connectionStatus.classList.add('disconnected');
        connectionStatus.title = 'Ollama not running';
        showToast('Ollama not detected. Run "ollama serve" or use Pollinations.', 'error');
    }
}

// ============================================
// UI HELPERS
// ============================================

function setStatus(type, text) {
    statusBadge.className = 'status-badge ' + type;
    statusText.textContent = text;
}

function clearAll() {
    currentTranscript = '';
    conversationHistory = [];
    transcriptText.innerHTML = '<span class="placeholder">Press the mic button or Ctrl+Shift+L to start listening...</span>';
    answerText.innerHTML = '<span class="placeholder">AI answer will appear here...</span>';
    typingIndicator.style.display = 'none';
    showToast('Cleared', 'success');
}

function showToast(message, type = '') {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

function toggleOpacity() {
    isDimmed = !isDimmed;
    appContainer.classList.toggle('dimmed', isDimmed);
    if (window.electronAPI) {
        window.electronAPI.setOpacity(isDimmed ? 0.35 : 1.0);
    }
}

function toggleStealthMode() {
    isStealthMode = !isStealthMode;
    appContainer.classList.toggle('stealth-mode', isStealthMode);

    // Clear old answer from stealth bar if switching
    if (isStealthMode && answerText.innerText.includes('AI answer will appear')) {
        stealthAnswerText.innerText = 'Ready for Interview...';
    } else {
        stealthAnswerText.innerText = answerText.innerText;
    }

    if (window.electronAPI) {
        window.electronAPI.setStealthMode(isStealthMode);
    }

    showToast(isStealthMode ? '🕶️ Stealth Mode: Eye-Level Bar active' : '📱 Standard Mode active', 'success');
}

// ============================================
// EVENT BINDINGS
// ============================================

function bindEvents() {
    // Mic button
    btnListen.addEventListener('click', toggleListening);

    // Get answer button
    btnGetAnswer.addEventListener('click', () => {
        getAIAnswer(currentTranscript);
    });

    // Clear button
    btnClear.addEventListener('click', clearAll);

    // Window controls
    btnMinimize.addEventListener('click', () => {
        if (window.electronAPI) window.electronAPI.minimizeWindow();
    });

    btnClose.addEventListener('click', () => {
        if (window.electronAPI) window.electronAPI.closeWindow();
    });

    btnStealth.addEventListener('click', toggleStealthMode);

    // Clear individual cards
    btnClearQuestion.addEventListener('click', () => {
        currentTranscript = '';
        transcriptText.innerHTML = '<span class="placeholder">Press the mic button or Ctrl+Shift+L to start listening...</span>';
    });

    btnClearAnswer.addEventListener('click', () => {
        answerText.innerHTML = '<span class="placeholder">AI answer will appear here...</span>';
    });

    // Copy answer
    btnCopyAnswer.addEventListener('click', () => {
        const text = answerText.innerText;
        if (text && !text.includes('AI answer will appear')) {
            navigator.clipboard.writeText(text).then(() => {
                showToast('📋 Copied to clipboard', 'success');
            });
        }
    });

    // AI source toggle
    sourceToggle.querySelectorAll('.source-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            sourceToggle.querySelectorAll('.source-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            aiSource = btn.dataset.source;

            if (aiSource === 'ollama') {
                modelName.textContent = ollamaModel;
                checkOllamaConnection();
            } else {
                modelName.textContent = 'pollinations.ai';
                connectionStatus.classList.remove('disconnected');
            }

            showToast(`Switched to ${aiSource === 'ollama' ? 'Ollama (Local)' : 'Pollinations (Cloud)'}`, 'success');
        });
    });

    // Manual input
    manualInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && manualInput.value.trim()) {
            currentTranscript = manualInput.value.trim();
            transcriptText.innerText = currentTranscript;
            getAIAnswer(currentTranscript);
            manualInput.value = '';
        }
    });

    btnSendManual.addEventListener('click', () => {
        if (manualInput.value.trim()) {
            currentTranscript = manualInput.value.trim();
            transcriptText.innerText = currentTranscript;
            getAIAnswer(currentTranscript);
            manualInput.value = '';
        }
    });

    // Title bar drag (fallback for custom drag if -webkit-app-region doesn't work)
    let isDragging = false;
    let dragStartX, dragStartY;

    const titleBar = document.getElementById('titleBar');
    titleBar.addEventListener('mousedown', (e) => {
        if (e.target.closest('.window-controls') || e.target.closest('.status-badge')) return;
        isDragging = true;
        dragStartX = e.screenX;
        dragStartY = e.screenY;
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const deltaX = e.screenX - dragStartX;
        const deltaY = e.screenY - dragStartY;
        dragStartX = e.screenX;
        dragStartY = e.screenY;
        if (window.electronAPI) {
            window.electronAPI.moveWindow({ deltaX, deltaY });
        }
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
    });
}

function bindElectronEvents() {
    if (!window.electronAPI) return;

    window.electronAPI.onToggleListening(() => {
        toggleListening();
    });

    window.electronAPI.onGetAnswer(() => {
        getAIAnswer(currentTranscript);
    });

    window.electronAPI.onClearAll(() => {
        clearAll();
    });

    window.electronAPI.onToggleOpacity(() => {
        toggleOpacity();
    });
}

// ---- Initialization ----
bindEvents();
bindElectronEvents();
initSpeechRecognition();
checkOllamaConnection();
