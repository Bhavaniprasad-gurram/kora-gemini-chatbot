# Kora — Pure Signal, Zero Slop Gemini Chatbot

A clean, dark-mode, high-density AI interface powered by Google Gemini, engineered to eliminate conversational fluff, generic apologetics, and synthetic AI clichés.

## Features
- **Anti-Slop Engine**: 5 distinct operational modes:
  - **High-Density Signal**: Zero fluff, maximal information ratio, immediate technical answers.
  - **Executive Brief**: BLUF (Bottom Line Up Front), bulleted key drivers and trade-offs.
  - **Code-First / Terminal**: Immediate working code implementations followed by architectural notes.
  - **Brutal Clarity**: Honest, unhedged technical review pointing out failure modes directly.
  - **Clean Conversational**: Natural dialogue without chatbot tropes.
- **Dynamic Multi-Model Auto-Fallback**: Automatically selects from responsive models (`gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-3.6-flash`, `gemini-3.8-flash`) to prevent 503/429 capacity blocks.
- **Bespoke UI**: Obsidian aesthetic (`#0b0d13`), subtle ambient lighting, custom syntax highlighting with one-click copy, and request telemetry badges.

## Getting Started

### Local Development
```bash
# Clone the repository
git clone https://github.com/Bhavaniprasad-gurram/kora-gemini-chatbot.git
cd kora-gemini-chatbot

# Install dependencies
npm install

# Run dev server
npm run dev
```

### Environment Variables
Create a `.env.local` file:
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```
*(You can also configure or override your API key directly inside the in-app Engine Settings dialog at any time).*
