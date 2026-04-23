import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  if (!openrouterKey) {
    return NextResponse.json({ error: 'Missing OPENROUTER_API_KEY in environment.' }, { status: 500 });
  }

  const formData = await request.formData();
  const audio = formData.get('audio');
  const jobDescription = formData.get('jobDescription')?.toString() || '';
  const resume = formData.get('resume')?.toString() || '';
  const interviewContext = formData.get('interviewContext')?.toString() || '';

  if (!audio || !(audio instanceof File)) {
    return NextResponse.json({ error: 'Audio file is required.' }, { status: 400 });
  }

  try {
    const transcriptionForm = new FormData();
    transcriptionForm.append('file', audio, 'speech.webm');
    transcriptionForm.append('model', 'gpt-4o-mini-transcribe');

    const transcriptionRes = await fetch('https://api.openrouter.ai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openrouterKey}`,
      },
      body: transcriptionForm,
    });

    if (!transcriptionRes.ok) {
      const errorBody = await transcriptionRes.text();
      return NextResponse.json({ error: `Transcription failed: ${errorBody}` }, { status: 502 });
    }

    const transcriptionJson = await transcriptionRes.json();
    const transcript = transcriptionJson.text || transcriptionJson.transcription || '';

    if (!transcript) {
      return NextResponse.json({ error: 'No transcript was produced from the audio.' }, { status: 502 });
    }

    const contextParts = [];
    if (jobDescription) {
      contextParts.push(`Job description:\n${jobDescription}`);
    }
    if (resume) {
      contextParts.push(`Candidate resume:\n${resume}`);
    }
    if (interviewContext) {
      contextParts.push(`Interview context:\n${interviewContext}`);
    }

    const systemContent = `You are an interview assistant. Use the provided interview context, job description, and candidate resume to answer clearly and helpfully. Focus on the spoken transcript and provide the best possible guidance or response for the interview situation.${contextParts.length ? '\n\n' + contextParts.join('\n\n') : ''}`;

    const assistantPayload = {
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: systemContent,
        },
        {
          role: 'user',
          content: `Transcript: ${transcript}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 400,
    };

    const assistantRes = await fetch('https://api.openrouter.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openrouterKey}`,
      },
      body: JSON.stringify(assistantPayload),
    });

    if (!assistantRes.ok) {
      const errorBody = await assistantRes.text();
      return NextResponse.json({ error: `AI completion failed: ${errorBody}` }, { status: 502 });
    }

    const assistantJson = await assistantRes.json();
    const responseText = assistantJson.choices?.[0]?.message?.content || assistantJson.output?.[0]?.content || '';

    return NextResponse.json({ transcript, response: responseText });
  } catch (error) {
    return NextResponse.json({ error: 'Server error processing voice request.' }, { status: 500 });
  }
}
