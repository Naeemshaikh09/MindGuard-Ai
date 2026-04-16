/**
 * Alerting and Monitoring Utilities
 * 
 * Provides real-time alerting for critical system events
 * Integrates with Slack, email, and other notification channels
 */

const logger = require('./logger');

// Alert thresholds
const ALERT_THRESHOLDS = {
  // Error rate threshold (5%)
  errorRate: {
    critical: 0.05,
    warning: 0.02,
    duration: 300000 // 5 minutes
  },
  
  // Response time threshold (P95)
  responseTime: {
    critical: 2000, // 2 seconds
    warning: 1000,  // 1 second
    duration: 300000
  },
  
  // Database connection pool
  dbConnections: {
    critical: 45, // 90% of pool (50)
    warning: 40,  // 80% of pool
    duration: 60000 // 1 minute
  },
  
  // Memory usage
  memoryUsage: {
    critical: 0.9, // 90% of heap
    warning: 0.8,  // 80% of heap
    duration: 300000
  },
  
  // Redis connectivity
  redisDown: {
    duration: 60000 // 1 minute
  }
};

// Alert state tracking
const alertState = {
  lastAlerts: {},
  alertCounts: {}
};

/**
 * Check if alert should be sent (debouncing)
 */
function shouldSendAlert(alertKey, threshold) {
  const now = Date.now();
  const lastAlert = alertState.lastAlerts[alertKey];
  
  // Send alert if:
  // 1. Never sent before
  // 2. Last alert was sent more than threshold duration ago
  if (!lastAlert || (now - lastAlert) > threshold) {
    alertState.lastAlerts[alertKey] = now;
    alertState.alertCounts[alertKey] = (alertState.alertCounts[alertKey] || 0) + 1;
    return true;
  }
  
  return false;
}

/**
 * Send alert to configured channels
 */
async function sendAlert(severity, title, message, metrics = {}) {
  const alert = {
    severity,
    title,
    message,
    metrics,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  };
  
  // Log alert
  logger.error(`[ALERT] ${severity.toUpperCase()}: ${title} - ${message}`, metrics);
  
  // Send to Slack (if configured)
  if (process.env.SLACK_WEBHOOK_URL) {
    await sendSlackAlert(alert);
  }
  
  // Send email (if configured)
  if (process.env.ALERT_EMAIL) {
    await sendEmailAlert(alert);
  }
  
  // Send to monitoring service (New Relic, Datadog, etc.)
  if (process.env.NEW_RELIC_LICENSE_KEY) {
    await sendNewRelicAlert(alert);
  }
  
  return alert;
}

/**
 * Send alert to Slack
 */
async function sendSlackAlert(alert) {
  try {
    const color = alert.severity === 'critical' ? 'danger' : 'warning';
    const emoji = alert.severity === 'critical' ? '🚨' : '⚠️';
    
    const payload = {
      text: `${emoji} *${alert.title}*`,
      attachments: [{
        color,
        fields: [
          {
            title: 'Severity',
            value: alert.severity.toUpperCase(),
            short: true
          },
          {
            title: 'Environment',
            value: alert.environment,
            short: true
          },
          {
            title: 'Message',
            value: alert.message,
            short: false
          },
          {
            title: 'Metrics',
            value: JSON.stringify(alert.metrics, null, 2),
            short: false
          },
          {
            title: 'Timestamp',
            value: alert.timestamp,
            short: false
          }
        ]
      }]
    };
    
    const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      logger.error('Failed to send Slack alert:', await response.text());
    }
  } catch (error) {
    logger.error('Error sending Slack alert:', error.message);
  }
}

/**
 * Send alert via email
 */
async function sendEmailAlert(alert) {
  try {
    const emailService = require('./emailService');
    
    const subject = `[${alert.severity.toUpperCase()}] ${alert.title}`;
    const html = `
      <h2>${alert.title}</h2>
      <p><strong>Severity:</strong> ${alert.severity.toUpperCase()}</p>
      <p><strong>Environment:</strong> ${alert.environment}</p>
      <p><strong>Message:</strong> ${alert.message}</p>
      <h3>Metrics:</h3>
      <pre>${JSON.stringify(alert.metrics, null, 2)}</pre>
      <p><strong>Timestamp:</strong> ${alert.timestamp}</p>
    `;
    
    await emailService.sendEmail(
      process.env.ALERT_EMAIL,
      subject,
      html
    );
  } catch (error) {
    logger.error('Error sending email alert:', error.message);
  }
}

/**
 * Send alert to New Relic
 */
async function sendNewRelicAlert(alert) {
  try {
    if (typeof newrelic !== 'undefined') {
      newrelic.recordCustomEvent('Alert', {
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        environment: alert.environment,
        ...alert.metrics
      });
    }
  } catch (error) {
    logger.error('Error sending New Relic alert:', error.message);
  }
}

/**
 * Check metrics and send alerts if thresholds exceeded
 */
async function checkMetricsAndAlert(metrics) {
  const alerts = [];
  
  // Check error rate
  if (metrics.requests.errorRate > ALERT_THRESHOLDS.errorRate.critical * 100) {
    if (shouldSendAlert('errorRate', ALERT_THRESHOLDS.errorRate.duration)) {
      alerts.push(await sendAlert(
        'critical',
        'High Error Rate Detected',
        `Error rate is ${metrics.requests.errorRate.toFixed(2)}% (threshold: ${ALERT_THRESHOLDS.errorRate.critical * 100}%)`,
        {
          errorRate: metrics.requests.errorRate,
          totalRequests: metrics.requests.total,
          errors: metrics.requests.errors
        }
      ));
    }
  } else if (metrics.requests.errorRate > ALERT_THRESHOLDS.errorRate.warning * 100) {
    if (shouldSendAlert('errorRateWarning', ALERT_THRESHOLDS.errorRate.duration)) {
      alerts.push(await sendAlert(
        'warning',
        'Elevated Error Rate',
        `Error rate is ${metrics.requests.errorRate.toFixed(2)}% (warning threshold: ${ALERT_THRESHOLDS.errorRate.warning * 100}%)`,
        { errorRate: metrics.requests.errorRate }
      ));
    }
  }
  
  // Check response time
  if (metrics.requests.p95 > ALERT_THRESHOLDS.responseTime.critical) {
    if (shouldSendAlert('responseTime', ALERT_THRESHOLDS.responseTime.duration)) {
      alerts.push(await sendAlert(
        'critical',
        'Slow Response Times',
        `P95 response time is ${metrics.requests.p95}ms (threshold: ${ALERT_THRESHOLDS.responseTime.critical}ms)`,
        {
          p95: metrics.requests.p95,
          p99: metrics.requests.p99,
          avg: metrics.requests.avgResponseTime
        }
      ));
    }
  } else if (metrics.requests.p95 > ALERT_THRESHOLDS.responseTime.warning) {
    if (shouldSendAlert('responseTimeWarning', ALERT_THRESHOLDS.responseTime.duration)) {
      alerts.push(await sendAlert(
        'warning',
        'Elevated Response Times',
        `P95 response time is ${metrics.requests.p95}ms (warning threshold: ${ALERT_THRESHOLDS.responseTime.warning}ms)`,
        { p95: metrics.requests.p95 }
      ));
    }
  }
  
  // Check database connections
  if (metrics.database.connections > ALERT_THRESHOLDS.dbConnections.critical) {
    if (shouldSendAlert('dbConnections', ALERT_THRESHOLDS.dbConnections.duration)) {
      alerts.push(await sendAlert(
        'critical',
        'Database Connection Pool Near Limit',
        `Using ${metrics.database.connections}/${metrics.database.maxPoolSize} connections (${metrics.database.connectionUtilization}%)`,
        {
          connections: metrics.database.connections,
          maxPoolSize: metrics.database.maxPoolSize,
          utilization: metrics.database.connectionUtilization
        }
      ));
    }
  } else if (metrics.database.connections > ALERT_THRESHOLDS.dbConnections.warning) {
    if (shouldSendAlert('dbConnectionsWarning', ALERT_THRESHOLDS.dbConnections.duration)) {
      alerts.push(await sendAlert(
        'warning',
        'High Database Connection Usage',
        `Using ${metrics.database.connections}/${metrics.database.maxPoolSize} connections (${metrics.database.connectionUtilization}%)`,
        { connections: metrics.database.connections }
      ));
    }
  }
  
  // Check memory usage
  const heapUsedPercent = metrics.system.memory.heapUsedPercent / 100;
  if (heapUsedPercent > ALERT_THRESHOLDS.memoryUsage.critical) {
    if (shouldSendAlert('memoryUsage', ALERT_THRESHOLDS.memoryUsage.duration)) {
      alerts.push(await sendAlert(
        'critical',
        'High Memory Usage',
        `Heap usage is ${metrics.system.memory.heapUsedPercent}% (threshold: ${ALERT_THRESHOLDS.memoryUsage.critical * 100}%)`,
        {
          heapUsed: metrics.system.memory.heapUsed,
          heapTotal: metrics.system.memory.heapTotal,
          heapUsedPercent: metrics.system.memory.heapUsedPercent
        }
      ));
    }
  } else if (heapUsedPercent > ALERT_THRESHOLDS.memoryUsage.warning) {
    if (shouldSendAlert('memoryUsageWarning', ALERT_THRESHOLDS.memoryUsage.duration)) {
      alerts.push(await sendAlert(
        'warning',
        'Elevated Memory Usage',
        `Heap usage is ${metrics.system.memory.heapUsedPercent}% (warning threshold: ${ALERT_THRESHOLDS.memoryUsage.warning * 100}%)`,
        { heapUsedPercent: metrics.system.memory.heapUsedPercent }
      ));
    }
  }
  
  // Check Redis connectivity
  if (!metrics.redis.connected) {
    if (shouldSendAlert('redisDown', ALERT_THRESHOLDS.redisDown.duration)) {
      alerts.push(await sendAlert(
        'critical',
        'Redis Connection Lost',
        'Redis is not connected. OTP, rate limiting, and caching are degraded.',
        { redisConnected: false }
      ));
    }
  }
  
  // Check database state
  if (metrics.database.state !== 'connected') {
    if (shouldSendAlert('dbDown', 60000)) {
      alerts.push(await sendAlert(
        'critical',
        'Database Connection Lost',
        `Database state is ${metrics.database.state}`,
        { dbState: metrics.database.state }
      ));
    }
  }
  
  return alerts;
}

/**
 * Get alert statistics
 */
function getAlertStats() {
  return {
    lastAlerts: alertState.lastAlerts,
    alertCounts: alertState.alertCounts,
    thresholds: ALERT_THRESHOLDS
  };
}

/**
 * Reset alert state (for testing)
 */
function resetAlertState() {
  alertState.lastAlerts = {};
  alertState.alertCounts = {};
}

module.exports = {
  sendAlert,
  checkMetricsAndAlert,
  getAlertStats,
  resetAlertState,
  ALERT_THRESHOLDS
};
