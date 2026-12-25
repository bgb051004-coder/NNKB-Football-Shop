import nodemailer from 'nodemailer';
import { getMailConfig } from '../config/mail.js';

const TIMEOUTS = { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 };

// Sends through the configured SMTP server. Without one, development uses a
// throwaway Ethereal inbox (nothing reaches the recipient) and production skips.
export function createMailer({
  library = nodemailer,
  readConfig = getMailConfig,
  isProduction = () => process.env.NODE_ENV === 'production',
  logger = console,
} = {}) {
  let connectionPromise = null;

  async function connect() {
    const config = readConfig();
    if (config) {
      return {
        from: config.from,
        transport: library.createTransport({ ...config.transport, ...TIMEOUTS }),
      };
    }
    if (isProduction()) {
      logger.warn('Email is disabled because SMTP is not configured.');
      return null;
    }

    const account = await library.createTestAccount();
    return {
      from: `12SPORT <${account.user}>`,
      transport: library.createTransport({
        ...account.smtp, ...TIMEOUTS, auth: { user: account.user, pass: account.pass },
      }),
      isPreview: true,
    };
  }

  async function send(message) {
    // A failed connection is not cached, so the next email tries again.
    connectionPromise ??= connect().catch((error) => {
      connectionPromise = null;
      throw error;
    });
    const connection = await connectionPromise;
    if (!connection) return { sent: false };

    const info = await connection.transport.sendMail({ from: connection.from, ...message });
    if (connection.isPreview) {
      logger.log(`Development email preview: ${library.getTestMessageUrl(info)}`);
    }
    return { sent: true };
  }

  return { send };
}

export const mailer = createMailer();
