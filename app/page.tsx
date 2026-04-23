'use client';

import { useEffect, useState } from 'react';

type ApiResult = {
  transcript?: string;
  response?: string;
  error?: string;
};

export default function HomePage() {
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [error, setError] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resume, setResume] = useState('');
  const [interviewContext, setInterviewContext] = useState('');
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [chunks, setChunks] = useState<BlobPart[]>([]);

  useEffect(() => {
    return () => {
      mediaRecorder?.stream.getTracks().forEach((track) => track.stop());
    };
  }, [mediaRecorder]);

  const startRecording = async () => {
    setError('');
    setTranscript('');
    setResponse('');

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Your browser does not support microphone capture. Use Chrome, Edge, or Firefox.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const buffer: BlobPart[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          buffer.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setLoading(true);
        setRecording(false);
        setChunks(buffer);
        await sendAudio(buffer);
        setLoading(false);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
    } catch (err) {
      setError('Could not access microphone. Check permissions and try again.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
    }
  };

  const sendAudio = async (parts: BlobPart[]) => {
    const blob = new Blob(parts, { type: 'audio/webm' });
    const formData = new FormData();
    formData.append('audio', blob, 'speech.webm');
    formData.append('jobDescription', jobDescription);
    formData.append('resume', resume);
    formData.append('interviewContext', interviewContext);

    try {
      const res = await fetch('/api/voice', {
        method: 'POST',
        body: formData,
      });

      const data: ApiResult = await res.json();
      if (!res.ok) {
        setError(data.error || 'Server error while processing audio.');
        return;
      }

      setTranscript(data.transcript || 'No transcript returned.');
      setResponse(data.response || 'No assistant response returned.');
    } catch (err) {
      setError('Failed to send audio to the server.');
    }
  };

  return (
    <main className="page-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Interview Assistant</p>
          <h1>Talk to your AI interviewer</h1>
          <p className="description">
            Press the button, speak into your microphone, and get a clean AI response using OpenRouter.
          </p>
        </div>
        <div className="controls-card">
          <div className="field-group">
            <label htmlFor="jobDescription">Job description / role details</label>
            <textarea
              id="jobDescription"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              placeholder="Paste the job description or role expectations here"
              rows={4}
            />
          </div>

          <div className="field-group">
            <label htmlFor="resume">Resume / candidate background</label>
            <textarea
              id="resume"
              value={resume}
              onChange={(event) => setResume(event.target.value)}
              placeholder="Paste the candidate resume or relevant skills here"
              rows={4}
            />
          </div>

          <div className="field-group">
            <label htmlFor="interviewContext">Interview context</label>
            <textarea
              id="interviewContext"
              value={interviewContext}
              onChange={(event) => setInterviewContext(event.target.value)}
              placeholder="Optional: any extra instructions or focus points for the interviewer"
              rows={3}
            />
          </div>

          <button className="record-button" onClick={recording ? stopRecording : startRecording} disabled={loading}>
            {recording ? 'Stop recording' : 'Start recording'}
          </button>
          <p className="hint">{recording ? 'Recording... speak now' : 'Ready to capture your voice'}</p>
          {loading && <p className="status">Processing audio…</p>}
          {error && <p className="error">{error}</p>}
        </div>
      </section>

      <section className="output-grid">
        <article className="output-card">
          <h2>Transcript</h2>
          <pre>{transcript || 'Your spoken text will appear here.'}</pre>
        </article>

        <article className="output-card">
          <h2>AI Response</h2>
          <pre>{response || 'The assistant will reply here after processing.'}</pre>
        </article>
      </section>
    </main>
  );
}
