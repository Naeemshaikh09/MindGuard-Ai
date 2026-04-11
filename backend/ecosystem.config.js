/**
 * PM2 Ecosystem Config — VPS / bare-metal deployment alternative to Docker
 *
 * Usage:
 *   npm install -g pm2
 *   pm2 start ecosystem.config.js --env production
 *   pm2 save && pm2 startup   # persist across reboots
 *   pm2 logs                  # tail all logs
 *   pm2 monit                 # live dashboard
 *   pm2 reload ecosystem.config.js --env production  # zero-downtime reload
 */

module.exports = {
  apps: [
    {
      name: 'mindguard-api',
      script: 'server.js',
      instances: process.env.API_INSTANCES || 'max', // cluster mode — one per CPU
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      // Restart policy
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 3000,
      // Memory guard — restart if leak detected
      max_memory_restart: '512M',
      // Graceful shutdown
      kill_timeout: 10000,
      wait_ready: false,
      listen_timeout: 15000,
      // Logging
      out_file: 'logs/api-out.log',
      error_file: 'logs/api-error.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      // Watch — disabled in production
      watch: false,
      ignore_watch: ['node_modules', 'logs', 'backups'],
    },
    {
      name: 'mindguard-worker',
      script: 'worker/index.js',
      instances: 1, // worker must be single-instance (cron jobs)
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'development',
        WORKER_ENABLED: 'true',
        WORKER_HEALTH_PORT: 5001,
      },
      env_production: {
        NODE_ENV: 'production',
        WORKER_ENABLED: 'true',
        WORKER_HEALTH_PORT: 5001,
      },
      max_restarts: 5,
      min_uptime: '30s',
      restart_delay: 5000,
      max_memory_restart: '256M',
      kill_timeout: 15000,
      out_file: 'logs/worker-out.log',
      error_file: 'logs/worker-error.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      watch: false,
    },
  ],
};
