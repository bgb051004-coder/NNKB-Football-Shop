// SMTP settings, or null when mail is not configured.
export function getMailConfig(env = process.env) {
  const host = env.SMTP_HOST?.trim();
  const from = env.MAIL_FROM?.trim();
  if (!host || !from) return null;

  const port = Number(env.SMTP_PORT?.trim() || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;

  const user = env.SMTP_USER?.trim();
  return {
    from,
    transport: {
      host,
      port,
      secure: port === 465,
      ...(user ? { auth: { user, pass: env.SMTP_PASSWORD ?? '' } } : {}),
    },
  };
}
