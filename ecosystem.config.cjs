const passThrough = [
  "TRAINER_DATA_DIR",
  "ADMIN_STATS_TOKEN",
  "RESEND_API_KEY",
  "FEEDBACK_TO_EMAIL",
  "FEEDBACK_FROM_EMAIL",
  "FEEDBACK_FALLBACK_DOMAIN",
  "ANALYTICS_ORIGIN",
  "WARERA_API_BASE_URL",
  "SPYWARERA_ENABLED",
  "SPYWARERA_BASE_URL",
];

module.exports = {
  apps: [
    {
      name: "warera-trener",
      script: "start-server.mjs",
      cwd: process.env.TRAINER_APP_DIR || "/var/www/warera-trener",
      interpreter: "node",
      // PM2 starts the app as this account; only TRAINER_DATA_DIR should be writable by it.
      user: process.env.TRAINER_USER || "warera-trener",
      env: {
        HOST: process.env.HOST || "127.0.0.1",
        PORT: process.env.PORT || "4173",
        TRUST_PROXY: process.env.TRUST_PROXY || "loopback",
        ...Object.fromEntries(passThrough.filter((name) => process.env[name] !== undefined).map((name) => [name, process.env[name]])),
      },
    },
  ],
};
