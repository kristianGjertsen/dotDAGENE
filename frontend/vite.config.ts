import { defineConfig, loadEnv, type ViteDevServer } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  createContactHandler,
  createResendClient,
  type ContactRequest,
  type ContactResponse,
  type EmailClient,
} from './api/contact';
import { fillEventPlaceholders } from './src/lib/event';

function createDevContactResponse(res: ServerResponse): ContactResponse {
  return {
    status(code) {
      res.statusCode = code;
      return this;
    },
    json(body) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(body));
      return this;
    },
    end() {
      res.end();
      return this;
    },
  };
}

const mockEmailClient: EmailClient = {
  async send(payload) {
    console.log('[mock-email]', JSON.stringify(payload, null, 2));
    return { id: 'local-vite-mock' };
  },
};

function createLocalEmailClient(env: Record<string, string | undefined>): EmailClient {
  const testEmail = env.LOCAL_TEST_EMAIL?.trim();
  const useLiveTest = env.LOCAL_EMAIL_MODE === 'live-test';

  if (!useLiveTest) {
    console.log('Contact API bruker mock-email lokalt.');
    return mockEmailClient;
  }

  if (!env.RESEND_API_KEY || !testEmail || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(testEmail)) {
    console.warn(
      'LOCAL_EMAIL_MODE=live-test krever RESEND_API_KEY og LOCAL_TEST_EMAIL. Bruker mock-email.',
    );
    return mockEmailClient;
  }

  const resendClient = createResendClient(env.RESEND_API_KEY);
  console.log(
    `Contact API bruker Resend live-test lokalt. Alle mottakere overskrives til ${testEmail}.`,
  );

  return {
    send(payload) {
      return resendClient.send({
        ...payload,
        to: [testEmail],
        subject: `[LOCAL TEST] ${payload.subject}`,
      });
    },
  };
}

function localContactApiPlugin() {
  return {
    name: 'local-contact-api',
    configureServer(server: ViteDevServer) {
      const env = {
        ...loadEnv(server.config.mode, server.config.envDir, ''),
        ...process.env,
      };
      const contactHandler = createContactHandler(createLocalEmailClient(env));

      server.middlewares.use(
        '/api/contact',
        (req: IncomingMessage, res: ServerResponse) => {
          void contactHandler(
            req as ContactRequest,
            createDevContactResponse(res),
          );
        },
      );
    },
  };
}

function eventPlaceholdersPlugin() {
  return {
    name: 'event-placeholders',
    transformIndexHtml: fillEventPlaceholders,
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    localContactApiPlugin(),
    eventPlaceholdersPlugin(),
  ],
});
