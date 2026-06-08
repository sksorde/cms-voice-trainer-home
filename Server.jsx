import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { randomUUID } from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  BedrockRuntimeClient,
  InvokeModelWithBidirectionalStreamCommand,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const MODEL_ID = process.env.NOVA_SONIC_MODEL_ID || 'amazon.nova-sonic-v1:0';

// Voice IDs available in Nova Sonic
const VOICE_MAP = {
  male_british:   process.env.VOICE_MALE   || 'matthew',
  female_british: process.env.VOICE_FEMALE || 'amy',
  female_young:   process.env.VOICE_YOUNG  || 'amy',
};

// ── AWS client ──
const awsCredentials = process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
  ? { credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY, ...(process.env.AWS_SESSION_TOKEN && { sessionToken: process.env.AWS_SESSION_TOKEN }) } }
  : {};

const bedrockClient = new BedrockRuntimeClient({ region: AWS_REGION, ...awsCredentials });

// ── Express app ──
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(join(__dirname, 'dist')));

// ── Scenario storage ──
const SCENARIOS_FILE = join(__dirname, 'custom-scenarios.json');

async function loadScenarios() {
  try { const data = await readFile(SCENARIOS_FILE, 'utf-8'); return JSON.parse(data); }
  catch { return []; }
}
async function saveScenarios(scenarios) {
  await writeFile(SCENARIOS_FILE, JSON.stringify(scenarios, null, 2));
}

app.get('/api/scenarios', async (req, res) => {
  const scenarios = await loadScenarios();
  res.json({ scenarios });
});

app.post('/api/scenarios', async (req, res) => {
  const scenario = req.body;
  if (!scenario.title || !scenario.caller?.name || !scenario.steps?.length) {
    return res.status(400).json({ error: 'Missing required fields: title, caller.name, steps' });
  }
  scenario.id = scenario.id || 'custom-' + Date.now();
  scenario.custom = true;
  const scenarios = await loadScenarios();
  const idx = scenarios.findIndex(s => s.id === scenario.id);
  if (idx >= 0) scenarios[idx] = scenario; else scenarios.push(scenario);
  await saveScenarios(scenarios);
  res.json({ scenario, total: scenarios.length });
});

app.delete('/api/scenarios/:id', async (req, res) => {
  const scenarios = await loadScenarios();
  const filtered = scenarios.filter(s => s.id !== req.params.id);
  await saveScenarios(filtered);
  res.json({ deleted: req.params.id, remaining: filtered.length });
});

app.get('/api/health', async (req, res) => {
  let credentialSource = 'unknown';
  try {
    const creds = await bedrockClient.config.credentials();
    credentialSource = process.env.AWS_ACCESS_KEY_ID ? 'env vars' : creds?.accessKeyId ? 'instance role' : 'not configured';
  } catch { credentialSource = 'not configured'; }
  res.json({ status: 'ok', version: '3.1.0', engine: 'nova-sonic', region: AWS_REGION, model: MODEL_ID, voices: VOICE_MAP, credentialSource });
});

// ── AI-powered navigation classifier ──
// Lightweight Bedrock call to classify conversation context → screen + action
app.post('/api/classify', async (req, res) => {
  const { transcript, steps, currentStep } = req.body;
  if (!transcript) return res.status(400).json({ error: 'No transcript' });

  try {
    const classifyModel = process.env.CLASSIFY_MODEL_ID || 'amazon.nova-lite-v1:0';

    const command = new ConverseCommand({
      modelId: classifyModel,
      messages: [{
        role: 'user',
        content: [{ text: `You are a CMS caseworker training system. Based on the conversation transcript, classify which screen the caseworker should be viewing and what action they should take.

Available screens: case_overview, income_details, income_action, payment_history, notes_screen

Training steps: ${JSON.stringify(steps)}
Current step: ${currentStep}

Recent transcript:
${transcript}

Respond ONLY with JSON, no other text:
{"screen": "screen_id", "step": step_number, "highlight": ["field1","field2"], "guidance": "one sentence instruction"}` }],
      }],
      inferenceConfig: { maxTokens: 200, temperature: 0.1 },
    });

    const response = await bedrockClient.send(command);
    const text = response.output?.message?.content?.[0]?.text || '{}';
    const clean = text.replace(/```json|```/g, '').trim();
    res.json(JSON.parse(clean));
  } catch (err) {
    console.error('[Classify] Error:', err.message);
    res.status(500).json({ error: 'Classification failed' });
  }
});

// ── Post-call step-by-step evaluation ──
// ── Post-call evaluation with quality metrics ──
app.post('/api/evaluate', async (req, res) => {
  const { transcript, steps, callerName, scenarioTitle, callDuration } = req.body;
  if (!transcript || !steps) return res.status(400).json({ error: 'Missing data' });

  try {
    const classifyModel = process.env.CLASSIFY_MODEL_ID || 'amazon.nova-lite-v1:0';
    const stepsDesc = steps.map((s, i) => `Step ${i+1}: ${s.label} - ${s.hint}`).join('\n');

    const command = new ConverseCommand({
      modelId: classifyModel,
      messages: [{
        role: 'user',
        content: [{ text: `You are evaluating a CMS caseworker training call. The caseworker practiced handling a call from ${callerName} for the "${scenarioTitle}" scenario.

PROCEDURE STEPS:
${stepsDesc}

FULL TRANSCRIPT:
${transcript}

Evaluate TWO things:

1. STEP ASSESSMENT: For EACH procedure step, assess how well the caseworker handled it.

2. QUALITY METRICS: Score these four competencies across the ENTIRE call (1-5 each):
- Active Listening: Did they demonstrate understanding, avoid interruptions, and capture customer details accurately?
- Tone and Empathy: Did they maintain a professional, respectful, and comforting voice, especially with frustrated callers?
- Communication Clarity: Did they explain solutions clearly using simple language rather than technical jargon?
- Conversation Flow: Did they confidently guide and control the pace from greeting to conclusion?

Respond ONLY with JSON, no other text:
{
  "steps": [{"step": 0, "label": "step label", "score": 1-5, "status": "completed|partial|missed", "feedback": "1-2 sentence assessment"}],
  "quality": {
    "activeListen": {"score": 1-5, "feedback": "1 sentence"},
    "toneEmpathy": {"score": 1-5, "feedback": "1 sentence"},
    "clarity": {"score": 1-5, "feedback": "1 sentence"},
    "flow": {"score": 1-5, "feedback": "1 sentence"}
  },
  "overallFeedback": "2-3 sentence summary of the caseworker performance with key improvement areas"
}

Score guide: 5=excellent, 4=good, 3=adequate, 2=needs improvement, 1=poor` }],
      }],
      inferenceConfig: { maxTokens: 1500, temperature: 0.2 },
    });

    const response = await bedrockClient.send(command);
    const text = response.output?.message?.content?.[0]?.text || '{}';
    const clean = text.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    res.json({
      scores: result.steps || result.scores || [],
      quality: result.quality || {},
      overallFeedback: result.overallFeedback || '',
    });
  } catch (err) {
    console.error('[Evaluate] Error:', err.message);
    res.status(500).json({ error: 'Evaluation failed' });
  }
});

// ── Historic call metrics storage ──
const METRICS_FILE = join(__dirname, 'call-metrics.json');

async function loadMetrics() {
  try { const data = await readFile(METRICS_FILE, 'utf-8'); return JSON.parse(data); }
  catch { return []; }
}
async function saveMetrics(metrics) {
  await writeFile(METRICS_FILE, JSON.stringify(metrics, null, 2));
}

app.post('/api/metrics', async (req, res) => {
  const entry = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    ...req.body,
  };
  const metrics = await loadMetrics();
  metrics.push(entry);
  if (metrics.length > 100) metrics.splice(0, metrics.length - 100);
  await saveMetrics(metrics);
  res.json({ saved: true, id: entry.id, total: metrics.length });
});

app.get('/api/metrics', async (req, res) => {
  const metrics = await loadMetrics();
  res.json({ metrics });
});

app.delete('/api/metrics/:id', async (req, res) => {
  const metrics = await loadMetrics();
  const filtered = metrics.filter(m => m.id !== req.params.id);
  await saveMetrics(filtered);
  res.json({ deleted: req.params.id });
});

// ── Call recording storage ──
const RECORDINGS_DIR = join(__dirname, 'recordings');
import { mkdir as mkdirAsync } from 'fs/promises';
await mkdirAsync(RECORDINGS_DIR, { recursive: true });

// Save a recording (receives base64 WAV)
app.post('/api/recordings', async (req, res) => {
  const { callId, micAudio, aiAudio, scenarioTitle, callerName, duration } = req.body;
  const id = callId || Date.now().toString();
  try {
    // Save mic recording (caseworker voice)
    if (micAudio) {
      const micBuf = Buffer.from(micAudio, 'base64');
      await writeFile(join(RECORDINGS_DIR, `${id}-caseworker.webm`), micBuf);
    }
    // Save AI audio (caller voice - PCM chunks as WAV)
    if (aiAudio) {
      const aiBuf = Buffer.from(aiAudio, 'base64');
      const wavBuf = createWavFromPCM(aiBuf, 24000);
      await writeFile(join(RECORDINGS_DIR, `${id}-caller.wav`), wavBuf);
    }
    // Save metadata
    await writeFile(join(RECORDINGS_DIR, `${id}-meta.json`), JSON.stringify({
      id, timestamp: new Date().toISOString(),
      scenarioTitle, callerName, duration,
      hasmic: !!micAudio, hasAi: !!aiAudio,
    }, null, 2));
    res.json({ id, saved: true });
  } catch (err) {
    console.error('[Recording] Save error:', err);
    res.status(500).json({ error: 'Failed to save recording' });
  }
});

// Stream a recording for playback
app.get('/api/recordings/:id/:track', async (req, res) => {
  const { id, track } = req.params; // track = "caseworker" or "caller"
  const ext = track === 'caseworker' ? 'webm' : 'wav';
  const filePath = join(RECORDINGS_DIR, `${id}-${track}.${ext}`);
  try {
    const data = await readFile(filePath);
    res.setHeader('Content-Type', ext === 'webm' ? 'audio/webm' : 'audio/wav');
    res.setHeader('Content-Length', data.length);
    res.send(data);
  } catch {
    res.status(404).json({ error: 'Recording not found' });
  }
});

// List recordings
app.get('/api/recordings', async (req, res) => {
  try {
    const { readdir } = await import('fs/promises');
    const files = await readdir(RECORDINGS_DIR);
    const metas = files.filter(f => f.endsWith('-meta.json'));
    const recordings = [];
    for (const f of metas) {
      try {
        const data = JSON.parse(await readFile(join(RECORDINGS_DIR, f), 'utf-8'));
        recordings.push(data);
      } catch {}
    }
    res.json({ recordings: recordings.sort((a, b) => b.timestamp?.localeCompare(a.timestamp)) });
  } catch {
    res.json({ recordings: [] });
  }
});

// Delete a recording
app.delete('/api/recordings/:id', async (req, res) => {
  const { id } = req.params;
  const { unlink } = await import('fs/promises');
  for (const suffix of ['-caseworker.webm', '-caller.wav', '-meta.json']) {
    try { await unlink(join(RECORDINGS_DIR, id + suffix)); } catch {}
  }
  res.json({ deleted: id });
});

// Helper: create WAV header for raw PCM data
function createWavFromPCM(pcmBuffer, sampleRate) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * bitsPerSample / 8;
  const blockAlign = numChannels * bitsPerSample / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

app.get('*', (req, res) => res.sendFile(join(__dirname, 'dist', 'index.html')));

// ── HTTP + WebSocket server ──
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/voice' });

wss.on('connection', (ws) => {
  console.log('[WS] Client connected');
  let session = null;

  ws.on('message', async (data) => {
    try {
      const msg = JSON.parse(data.toString());

      if (msg.type === 'start_session') {
        session = new NovaSonicSession(ws, msg.systemPrompt, msg.voiceKey);
        await session.start();
      } else if (msg.type === 'audio_chunk' && session) {
        session.pushAudio(msg.audio);
      } else if (msg.type === 'end_session' && session) {
        await session.end();
        session = null;
      }
    } catch (err) {
      console.error('[WS] Message error:', err);
      ws.send(JSON.stringify({ type: 'error', message: err.message }));
    }
  });

  ws.on('close', async () => {
    console.log('[WS] Client disconnected');
    if (session) { try { await session.end(); } catch {} }
  });
});

// ═══════════════════════════════════════════════════
// Nova Sonic bidirectional stream session
// ═══════════════════════════════════════════════════
class NovaSonicSession {
  constructor(ws, systemPrompt, voiceKey) {
    this.ws = ws;
    this.systemPrompt = systemPrompt || 'You are a helpful assistant.';
    this.voiceId = VOICE_MAP[voiceKey] || VOICE_MAP.male_british;
    this.isActive = false;
    this.promptName = randomUUID();
    this.contentName = randomUUID();
    this.audioContentName = randomUUID();
    this.inputQueue = [];
    this.inputResolve = null;
  }

  // ── Push audio from WebSocket to input queue ──
  pushAudio(base64Audio) {
    if (!this.isActive) return;
    const event = {
      event: {
        audioInput: {
          promptName: this.promptName,
          contentName: this.audioContentName,
          content: base64Audio,
        },
      },
    };
    this._enqueue(JSON.stringify(event));
  }

  _enqueue(eventJson) {
    if (this.inputResolve) {
      const resolve = this.inputResolve;
      this.inputResolve = null;
      resolve(eventJson);
    } else {
      this.inputQueue.push(eventJson);
    }
  }

  _dequeue() {
    return new Promise((resolve) => {
      if (this.inputQueue.length > 0) {
        resolve(this.inputQueue.shift());
      } else {
        this.inputResolve = resolve;
      }
    });
  }

  // ── Build the async input generator ──
  async *_inputStream() {
    // 1. Session start
    yield this._encode({
      event: {
        sessionStart: {
          inferenceConfiguration: { maxTokens: 1024, topP: 0.9, temperature: 0.7 },
          turnDetectionConfiguration: { endpointingSensitivity: 'LOW' },
        },
      },
    });

    // 2. Prompt start with audio output config
    yield this._encode({
      event: {
        promptStart: {
          promptName: this.promptName,
          textOutputConfiguration: { mediaType: 'text/plain' },
          audioOutputConfiguration: {
            mediaType: 'audio/lpcm',
            sampleRateHertz: 24000,
            sampleSizeBits: 16,
            channelCount: 1,
            voiceId: this.voiceId,
            encoding: 'base64',
            audioType: 'SPEECH',
          },
        },
      },
    });

    // 3. System prompt
    yield this._encode({
      event: {
        contentStart: {
          promptName: this.promptName,
          contentName: this.contentName,
          type: 'TEXT',
          interactive: true,
          role: 'SYSTEM',
          textInputConfiguration: { mediaType: 'text/plain' },
        },
      },
    });

    yield this._encode({
      event: {
        textInput: {
          promptName: this.promptName,
          contentName: this.contentName,
          content: this.systemPrompt,
        },
      },
    });

    yield this._encode({
      event: {
        contentEnd: {
          promptName: this.promptName,
          contentName: this.contentName,
        },
      },
    });

    // 4. Start audio input
    yield this._encode({
      event: {
        contentStart: {
          promptName: this.promptName,
          contentName: this.audioContentName,
          type: 'AUDIO',
          interactive: true,
          role: 'USER',
          audioInputConfiguration: {
            mediaType: 'audio/lpcm',
            sampleRateHertz: 16000,
            sampleSizeBits: 16,
            channelCount: 1,
            audioType: 'SPEECH',
            encoding: 'base64',
          },
        },
      },
    });

    console.log('[Nova] Session initialised, streaming audio...');

    // 5. Continuously yield audio chunks from the queue
    while (this.isActive) {
      const eventJson = await this._dequeue();
      if (eventJson === '__END__') break;
      yield this._encode(JSON.parse(eventJson));
    }
  }

  _encode(obj) {
    const json = typeof obj === 'string' ? obj : JSON.stringify(obj);
    return { chunk: { bytes: new TextEncoder().encode(json) } };
  }

  // ── Start the session ──
  async start() {
    this.isActive = true;
    console.log(`[Nova] Starting session — voice: ${this.voiceId}, model: ${MODEL_ID}`);

    try {
      const command = new InvokeModelWithBidirectionalStreamCommand({
        modelId: MODEL_ID,
        body: this._inputStream(),
      });

      const response = await bedrockClient.send(command);

      this.ws.send(JSON.stringify({ type: 'session_started' }));

      // Process output stream
      for await (const event of response.body) {
        if (!this.isActive) break;

        if (event.chunk?.bytes) {
          const payload = new TextDecoder().decode(event.chunk.bytes);
          try {
            const data = JSON.parse(payload);
            this._handleOutputEvent(data);
          } catch {}
        }
      }
    } catch (err) {
      console.error('[Nova] Stream error:', err);
      if (this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'error', message: err.message || 'Stream error' }));
      }
    }
  }

  // ── Handle output events from Nova Sonic ──
  _handleOutputEvent(data) {
    if (!data.event || this.ws.readyState !== WebSocket.OPEN) return;

    const evt = data.event;

    // Audio output — stream to browser
    if (evt.audioOutput) {
      this.ws.send(JSON.stringify({
        type: 'audio',
        audio: evt.audioOutput.content,
      }));
    }

    // Text output — transcript for display
    if (evt.textOutput) {
      const role = this._currentRole || 'ASSISTANT';
      this.ws.send(JSON.stringify({
        type: 'transcript',
        role: role,
        text: evt.textOutput.content,
      }));
    }

    // Content start — track role
    if (evt.contentStart) {
      this._currentRole = evt.contentStart.role;
    }

    // Content end
    if (evt.contentEnd) {
      this.ws.send(JSON.stringify({ type: 'turn_end', role: this._currentRole }));
    }
  }

  // ── End the session ──
  async end() {
    if (!this.isActive) return;
    this.isActive = false;
    this._enqueue('__END__');
    console.log('[Nova] Session ended');
  }
}

// ── Start ──
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ┌─────────────────────────────────────────────────┐
  │  CMS Voice Training v3 — Nova Sonic             │
  │  http://0.0.0.0:${String(PORT).padEnd(33)}│
  │                                                 │
  │  Model:   ${MODEL_ID.padEnd(37)}│
  │  Region:  ${AWS_REGION.padEnd(37)}│
  │  Voices:  ${Object.values(VOICE_MAP).join(', ').padEnd(37)}│
  │  WS:      ws://0.0.0.0:${PORT}/ws/voice${' '.repeat(Math.max(0, 18 - String(PORT).length))}│
  └─────────────────────────────────────────────────┘
  `);
});