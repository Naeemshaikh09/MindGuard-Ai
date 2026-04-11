// cronJobs.js — DEPRECATED shim
// Background jobs have been moved to worker/scheduler.js.
// This file is kept only for backward compatibility.
// The API server (server.js) no longer calls startAllCronJobs().
// Run background jobs via: node worker/index.js  (or npm run worker)

const logger = require('./logger');

function startAllCronJobs() {
  logger.warn(
    'startAllCronJobs() called from cronJobs.js shim — background jobs should run in the worker process (worker/index.js). ' +
    'This call is a no-op. Remove any direct calls to startAllCronJobs() from the API server.'
  );
}

module.exports = { startAllCronJobs };
