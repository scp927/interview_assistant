# Interview Assistant

A simple Next.js voice-to-text interview assistant using the OpenRouter API.

## Setup

1. Copy `.env.local.example` to `.env.local`.
2. Set `OPENROUTER_API_KEY` in `.env.local`.
3. Run:

```bash
npm install
npm run dev
```

## How it works

- The app captures microphone audio in the browser.
- It sends the recorded audio to `/api/voice`.
- The server forwards audio to OpenRouter transcription.
- The transcript is passed into OpenRouter chat completion.
- The page shows both the transcript and AI answer.

## Notes

- Use a modern browser with microphone access.
- If the browser does not support `MediaRecorder`, use Chrome, Edge, or Firefox.
