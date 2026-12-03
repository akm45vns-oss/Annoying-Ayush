import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const offlineFiles = [
  'favicon.svg',
  'manifest.json',
  'manifest.webmanifest',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
  'apple-touch-icon.png',
  'models/ayush.glb'
];

function offlineServiceWorker() {
  return {
    name: 'offline-service-worker',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const worker = readFileSync(new URL('./src/service-worker.js', import.meta.url), 'utf8');
        const version = createHash('sha256').update(worker);
        const precache = ['/'];

        for (const [file, entry] of Object.entries(bundle)) {
          if (file === 'index.html') {
            version.update(entry.source);
          } else if (file.startsWith('assets/')) {
            precache.push(`/${file}`);
            version.update(file);
          }
        }
        for (const file of offlineFiles) {
          precache.push(`/${file}`);
          version.update(readFileSync(new URL(`./public/${file}`, import.meta.url)));
        }

        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: worker
            .replace('__BUILD_VERSION__', version.digest('hex').slice(0, 16))
            .replace("'__PRECACHE_URLS__'", JSON.stringify(precache))
        });
      }
    }
  };
}

const devApiHandlers = new Map([
  ['/api/chat', async (req, res) => (await import('./api/chat-handler.js')).handleChatRequest(req, res)],
  ['/api/tts', async (req, res) => (await import('./api/tts-handler.js')).handleTtsRequest(req, res)],
  ['/api/stt', async (req, res) => (await import('./api/stt-handler.js')).handleSttRequest(req, res)]
]);

function apiDevServerPlugin() {
  return {
    name: 'api-dev-server-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = req.url?.split('?')[0];
        const handler = devApiHandlers.get(route);
        if (!handler) {
          next();
          return;
        }

        try {
          await handler(req, res);
        } catch (err) {
          console.error(`Dev API error on ${route}:`, err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
          }
          res.end(JSON.stringify({ ok: false, error: 'Internal Server Error' }));
        }
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load server-side environment variables from .env or .env.local without exposing to client bundle
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GROQ_API_KEY) process.env.GROQ_API_KEY = env.GROQ_API_KEY;
  if (env.GROQ_STT_MODEL) process.env.GROQ_STT_MODEL = env.GROQ_STT_MODEL;
  if (env.GROQ_MODEL) process.env.GROQ_MODEL = env.GROQ_MODEL;
  if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  if (env.GEMINI_MODEL) process.env.GEMINI_MODEL = env.GEMINI_MODEL;
  if (env.OPENAI_API_KEY) process.env.OPENAI_API_KEY = env.OPENAI_API_KEY;
  if (env.OPENAI_MODEL) process.env.OPENAI_MODEL = env.OPENAI_MODEL;
  if (env.OPENAI_BASE_URL) process.env.OPENAI_BASE_URL = env.OPENAI_BASE_URL;
  if (env.ELEVENLABS_API_KEY) process.env.ELEVENLABS_API_KEY = env.ELEVENLABS_API_KEY;
  if (env.ELEVENLABS_VOICE_ID) process.env.ELEVENLABS_VOICE_ID = env.ELEVENLABS_VOICE_ID;
  if (env.ELEVENLABS_MODEL_ID) process.env.ELEVENLABS_MODEL_ID = env.ELEVENLABS_MODEL_ID;

  return {
    plugins: [react(), apiDevServerPlugin(), offlineServiceWorker()],
    resolve: {
      dedupe: ['three']
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three') || id.includes('@react-three')) {
              return 'three-vendor';
            }
            if (id.includes('node_modules/lucide-react') || id.includes('node_modules/canvas-confetti')) {
              return 'ui-vendor';
            }
          }
        }
      }
    }
  };
});
