import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSystemPrompt, normalizeProfile } from './src/lib/businessProfile.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isEntryPoint = process.argv[1] ? path.resolve(process.argv[1]) === __filename : false;
const app = express();
const port = Number(process.env.PORT || 3000);
const dataDir = path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'profiles.json');
const isProd = process.env.NODE_ENV === 'production';

app.use(express.json());

export const ensureDataFile = async () => {
  await fs.mkdir(dataDir, { recursive: true });

  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify({}, null, 2));
  }
};

export const readProfiles = async () => {
  await ensureDataFile();
  const raw = await fs.readFile(dataFile, 'utf8');
  return raw ? JSON.parse(raw) : {};
};

export const writeProfiles = async (profiles) => {
  await ensureDataFile();
  await fs.writeFile(dataFile, JSON.stringify(profiles, null, 2));
};

export const saveProfileRecord = async (incomingProfile) => {
  const profiles = await readProfiles();
  const normalized = normalizeProfile(incomingProfile);
  const id = incomingProfile?.id || crypto.randomUUID();

  const savedProfile = {
    ...normalized,
    id,
    savedAt: new Date().toISOString(),
  };

  profiles[id] = savedProfile;
  await writeProfiles(profiles);

  return savedProfile;
};

export const getProfileRecord = async (id) => {
  const profiles = await readProfiles();
  return profiles[id] || null;
};

export const makeChatReply = (profile, message) => {
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes('hour') || normalizedMessage.includes('open')) {
    return profile.hours
      ? `${profile.businessName || 'This business'} is currently sharing these hours: ${profile.hours}`
      : "I don't have business hours saved yet.";
  }

  if (normalizedMessage.includes('contact') || normalizedMessage.includes('phone') || normalizedMessage.includes('email')) {
    return profile.contactInfo
      ? `Here is the contact information I have: ${profile.contactInfo}`
      : "I don't have contact details saved yet.";
  }

  if (normalizedMessage.includes('service') || normalizedMessage.includes('offer') || normalizedMessage.includes('help')) {
    return profile.services
      ? `Here are the services I can share: ${profile.services}`
      : "I don't have services saved yet.";
  }

  if (normalizedMessage.includes('faq') || normalizedMessage.includes('question')) {
    return profile.faqText
      ? `Here are the FAQ details I have: ${profile.faqText}`
      : "I don't have FAQ details saved yet.";
  }

  return [
    `You're chatting with the assistant for ${profile.businessName || 'this business'}.`,
    profile.description || 'A full business description has not been added yet.',
    profile.services ? `Services: ${profile.services}` : null,
    profile.contactInfo ? `Contact: ${profile.contactInfo}` : null,
  ]
    .filter(Boolean)
    .join(' ');
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/profile/:id', async (req, res) => {
  const profile = await getProfileRecord(req.params.id);

  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  res.json({ profile });
});

app.post('/api/profile', async (req, res) => {
  const savedProfile = await saveProfileRecord(req.body || {});
  res.json({ profile: savedProfile });
});

app.post('/api/chat', async (req, res) => {
  const { profileId, message } = req.body || {};

  if (!profileId || !message?.trim()) {
    res.status(400).json({ error: 'profileId and message are required' });
    return;
  }

  const profile = await getProfileRecord(profileId);

  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  res.json({
    profileId,
    reply: makeChatReply(profile, message.trim()),
    systemPrompt: buildSystemPrompt(profile),
  });
});

export const start = async () => {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
    });

    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      try {
        const template = await fs.readFile(path.join(__dirname, 'index.html'), 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (error) {
        vite.ssrFixStacktrace(error);
        next(error);
      }
    });
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, () => {
    console.log(`AI Front Desk server running on http://localhost:${port}`);
  });
};

if (isEntryPoint) {
  start();
}
