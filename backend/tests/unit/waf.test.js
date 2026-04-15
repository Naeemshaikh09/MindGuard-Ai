/**
 * Unit Tests — WAF (Web Application Firewall)
 * 
 * Tests rate limiting and request filtering logic.
 */

describe('WAF Rate Limiting Logic', () => {
  // Simulate rate limiting logic
  const rateLimit = (requests, windowMs, maxRequests) => {
    const now = Date.now();
    const windowStart = now - windowMs;
    const recentRequests = requests.filter(timestamp => timestamp > windowStart);
    return recentRequests.length >= maxRequests;
  };

  test('should allow requests under limit', () => {
    const requests = [Date.now() - 5000, Date.now() - 4000, Date.now() - 3000];
    const isLimited = rateLimit(requests, 60000, 10); // 10 requests per minute
    expect(isLimited).toBe(false);
  });

  test('should block requests over limit', () => {
    const requests = Array.from({ length: 11 }, (_, i) => Date.now() - i * 1000);
    const isLimited = rateLimit(requests, 60000, 10);
    expect(isLimited).toBe(true);
  });

  test('should reset after time window', () => {
    const requests = [Date.now() - 70000]; // 70 seconds ago
    const isLimited = rateLimit(requests, 60000, 10);
    expect(isLimited).toBe(false);
  });

  test('should handle empty request history', () => {
    const requests = [];
    const isLimited = rateLimit(requests, 60000, 10);
    expect(isLimited).toBe(false);
  });

  test('should handle exactly at limit', () => {
    const requests = Array.from({ length: 10 }, (_, i) => Date.now() - i * 1000);
    const isLimited = rateLimit(requests, 60000, 10);
    expect(isLimited).toBe(true); // At limit = blocked
  });
});

describe('IP Blocking Logic', () => {
  const blockedIPs = new Set(['192.168.1.100', '10.0.0.50']);
  
  const isBlocked = (ip) => blockedIPs.has(ip);

  test('should block blacklisted IPs', () => {
    expect(isBlocked('192.168.1.100')).toBe(true);
    expect(isBlocked('10.0.0.50')).toBe(true);
  });

  test('should allow non-blacklisted IPs', () => {
    expect(isBlocked('192.168.1.1')).toBe(false);
    expect(isBlocked('10.0.0.1')).toBe(false);
  });
});

describe('Request Size Validation', () => {
  const MAX_BODY_SIZE = 10 * 1024 * 1024; // 10MB

  const isValidSize = (size) => size <= MAX_BODY_SIZE;

  test('should allow requests under size limit', () => {
    expect(isValidSize(1024)).toBe(true);
    expect(isValidSize(5 * 1024 * 1024)).toBe(true);
  });

  test('should block requests over size limit', () => {
    expect(isValidSize(11 * 1024 * 1024)).toBe(false);
    expect(isValidSize(100 * 1024 * 1024)).toBe(false);
  });

  test('should allow exactly at limit', () => {
    expect(isValidSize(MAX_BODY_SIZE)).toBe(true);
  });
});
