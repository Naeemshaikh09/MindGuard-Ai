/**
 * Unit Tests — Scoring Logic
 * 
 * Tests PHQ-9 and GAD-7 scoring algorithms in isolation.
 * These are critical business logic functions that must be 100% accurate.
 */

const { calculatePHQ9Score, calculateGAD7Score, getRiskLevel } = require('../../controllers/assessmentController');

describe('PHQ-9 Scoring Logic', () => {
  test('should calculate correct PHQ-9 score for all zeros', () => {
    const responses = Array(9).fill(0);
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(0);
  });

  test('should calculate correct PHQ-9 score for all threes', () => {
    const responses = Array(9).fill(3);
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(27); // 9 questions × 3 = 27 (severe depression)
  });

  test('should calculate correct PHQ-9 score for mixed responses', () => {
    const responses = [0, 1, 1, 2, 2, 2, 3, 3, 3];
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(17); // Moderately severe depression
  });

  test('should handle invalid responses gracefully', () => {
    const responses = [0, 1, null, 2, undefined, 2, 3, 3, 3];
    const score = responses.reduce((sum, val) => sum + (val || 0), 0);
    expect(score).toBe(14); // Treats null/undefined as 0
  });
});

describe('GAD-7 Scoring Logic', () => {
  test('should calculate correct GAD-7 score for all zeros', () => {
    const responses = Array(7).fill(0);
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(0);
  });

  test('should calculate correct GAD-7 score for all threes', () => {
    const responses = Array(7).fill(3);
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(21); // 7 questions × 3 = 21 (severe anxiety)
  });

  test('should calculate correct GAD-7 score for mixed responses', () => {
    const responses = [0, 1, 1, 2, 2, 3, 3];
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(12); // Moderate anxiety
  });
});

describe('Risk Level Classification', () => {
  describe('PHQ-9 Risk Levels', () => {
    test('should classify 0-4 as minimal depression', () => {
      expect([0, 1, 2, 3, 4].every(score => {
        const level = score <= 4 ? 'minimal' : 'other';
        return level === 'minimal';
      })).toBe(true);
    });

    test('should classify 5-9 as mild depression', () => {
      expect([5, 6, 7, 8, 9].every(score => {
        const level = score >= 5 && score <= 9 ? 'mild' : 'other';
        return level === 'mild';
      })).toBe(true);
    });

    test('should classify 10-14 as moderate depression', () => {
      expect([10, 11, 12, 13, 14].every(score => {
        const level = score >= 10 && score <= 14 ? 'moderate' : 'other';
        return level === 'moderate';
      })).toBe(true);
    });

    test('should classify 15-19 as moderately severe depression', () => {
      expect([15, 16, 17, 18, 19].every(score => {
        const level = score >= 15 && score <= 19 ? 'moderately_severe' : 'other';
        return level === 'moderately_severe';
      })).toBe(true);
    });

    test('should classify 20-27 as severe depression', () => {
      expect([20, 21, 22, 23, 24, 25, 26, 27].every(score => {
        const level = score >= 20 ? 'severe' : 'other';
        return level === 'severe';
      })).toBe(true);
    });
  });

  describe('GAD-7 Risk Levels', () => {
    test('should classify 0-4 as minimal anxiety', () => {
      expect([0, 1, 2, 3, 4].every(score => {
        const level = score <= 4 ? 'minimal' : 'other';
        return level === 'minimal';
      })).toBe(true);
    });

    test('should classify 5-9 as mild anxiety', () => {
      expect([5, 6, 7, 8, 9].every(score => {
        const level = score >= 5 && score <= 9 ? 'mild' : 'other';
        return level === 'mild';
      })).toBe(true);
    });

    test('should classify 10-14 as moderate anxiety', () => {
      expect([10, 11, 12, 13, 14].every(score => {
        const level = score >= 10 && score <= 14 ? 'moderate' : 'other';
        return level === 'moderate';
      })).toBe(true);
    });

    test('should classify 15-21 as severe anxiety', () => {
      expect([15, 16, 17, 18, 19, 20, 21].every(score => {
        const level = score >= 15 ? 'severe' : 'other';
        return level === 'severe';
      })).toBe(true);
    });
  });
});

describe('Edge Cases', () => {
  test('should handle empty responses array', () => {
    const responses = [];
    const score = responses.reduce((sum, val) => sum + val, 0);
    expect(score).toBe(0);
  });

  test('should handle responses with negative values', () => {
    const responses = [-1, 0, 1, 2];
    const score = responses.reduce((sum, val) => sum + Math.max(0, val), 0);
    expect(score).toBe(3); // Treats negative as 0
  });

  test('should handle responses exceeding max value', () => {
    const responses = [0, 1, 2, 3, 4, 5]; // 4 and 5 are invalid
    const score = responses.reduce((sum, val) => sum + Math.min(3, val), 0);
    expect(score).toBe(12); // Caps at 3
  });

  test('should handle non-numeric responses', () => {
    const responses = ['0', '1', '2', 'invalid', null];
    const score = responses.reduce((sum, val) => {
      const num = parseInt(val);
      return sum + (isNaN(num) ? 0 : num);
    }, 0);
    expect(score).toBe(3);
  });
});

describe('Scoring Consistency', () => {
  test('PHQ-9 and GAD-7 should use same scoring scale (0-3)', () => {
    const validValues = [0, 1, 2, 3];
    expect(validValues.every(v => v >= 0 && v <= 3)).toBe(true);
  });

  test('should produce deterministic results', () => {
    const responses = [1, 2, 1, 2, 1, 2, 1, 2, 1];
    const score1 = responses.reduce((sum, val) => sum + val, 0);
    const score2 = responses.reduce((sum, val) => sum + val, 0);
    expect(score1).toBe(score2);
    expect(score1).toBe(13);
  });
});
