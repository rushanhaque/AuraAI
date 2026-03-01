# ✨ Aura — Premium AI Interview Copilot

**No API keys. No billing. No signup. Forever free.**

Aura is a stealth AI interview assistant that runs on your desktop as an invisible overlay. It listens to your interview, transcribes questions in real-time, and generates suggested answers using AI — all completely free.

## Features

- 🎤 **Live Speech Transcription** — Uses Chrome's built-in Web Speech API (free)
- 🧠 **AI-Powered Answers** — Uses Ollama (local, offline) or Pollinations.ai (cloud, no key)
- 👻 **Stealth Mode** — Transparent overlay, always-on-top, hidden from taskbar
- 🔒 **Screen Share Protected** — Won't appear in screen recordings or screenshots
- ⌨️ **Keyboard Shortcuts** — Control everything without touching the mouse
- 📝 **Manual Input** — Type questions manually if speech recognition isn't ideal
- 🔄 **Dual AI Sources** — Switch between Ollama (offline) and Pollinations (online)

## Requirements

| Component | Purpose | Cost |
|-----------|---------|------|
| [Node.js](https://nodejs.org) | Runtime | Free |
| [Ollama](https://ollama.com) | Local AI | Free |
| Any LLM model | AI brain | Free |

## Quick Start

### 1. Install Ollama (if not already)
Download from [ollama.com](https://ollama.com) and install.

### 2. Download an AI Model
Open a terminal and run:
```bash
ollama pull qwen2.5-coder:7b
```

### 3. Make sure Ollama is running
```bash
ollama serve
```

### 4. Install Dependencies
```bash
npm install
```

### 5. Launch Aura
**Windows:**
```bash
start.bat
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+H` | Show/Hide the overlay |
| `Ctrl+Shift+L` | Start/Stop listening (microphone) |
| `Ctrl+Shift+G` | Get AI answer for detected question |
| `Ctrl+Shift+X` | Clear all text |
| `Ctrl+Shift+O` | Toggle dim/bright mode |

## How It Works

1. **Start Listening** — Click the mic button or press `Ctrl+Shift+L`
2. **Speak/Listen** — The interviewer's question is transcribed in real-time
3. **Get Answer** — Click "Answer" or press `Ctrl+Shift+G`
4. **Read & Respond** — The AI generates a suggested answer on screen
5. **Stay Hidden** — Press `Ctrl+Shift+H` to instantly hide the overlay

## AI Sources

### Ollama (Default — Recommended)
- Runs 100% locally on your machine
- No internet required (after model download)
- No API keys or accounts needed
- Truly unlimited usage
- Supports many models: llama3, qwen2.5-coder, mistral, etc.

### Pollinations.ai (Fallback)
- Cloud-based, requires internet
- No API key or signup needed
- Good fallback when Ollama isn't available
- Uses various models including GPT and Claude

## Troubleshooting

| Problem | Solution |
|---------|----------|
| App doesn't start | Make sure you're using `start.bat` (not `npm start`) |
| No transcription | Allow microphone access when prompted. Check Windows Settings → Privacy → Microphone |
| Ollama not connected | Run `ollama serve` in a separate terminal |
| Speech recognition needs internet | Web Speech API requires internet for transcription. Use it while you're on the interview call |

## Project Structure

```
aura/
├── main.js        # Electron main process
├── preload.js     # IPC bridge
├── index.html     # UI layout
├── styles.css     # Glassmorphic styling
├── renderer.js    # Speech + AI logic
├── start.bat      # Windows launcher
└── package.json   # Dependencies
```

## Legal Notice

Use this tool only in contexts where recording, transcription, and AI assistance are permitted by policy and law. The creators are not responsible for misuse.Developed by [Rushan Haque](https://www.rushanhaque.online)
