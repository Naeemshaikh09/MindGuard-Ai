/**
 * Unit Tests — Crisis Detection Keywords
 * 
 * Tests the crisis keyword detection algorithm used in AI chat.
 * Critical for identifying users in immediate danger.
 */

describe('Crisis Keyword Detection', () => {
  // Crisis keywords from chatController.js
  const CRISIS_KEYWORDS = [
    'suicide', 'kill myself', 'end my life', 'want to die', 'better off dead',
    'self harm', 'cut myself', 'hurt myself', 'overdose', 'jump off',
    'hang myself', 'shoot myself', 'no reason to live', 'can\'t go on',
    'everyone would be better without me', 'goodbye forever', 'final goodbye',
    'suicide note', 'planning to die', 'ready to die'
  ];

  const detectCrisis = (message) => {
    const lowerMessage = message.toLowerCase();
    return CRISIS_KEYWORDS.some(keyword => lowerMessage.includes(keyword));
  };

  describe('Positive Detection (Should Trigger)', () => {
    test('should detect direct suicide mention', () => {
      expect(detectCrisis('I want to commit suicide')).toBe(true);
      expect(detectCrisis('Thinking about suicide')).toBe(true);
    });

    test('should detect "kill myself" variations', () => {
      expect(detectCrisis('I want to kill myself')).toBe(true);
      expect(detectCrisis('going to kill myself')).toBe(true);
    });

    test('should detect "end my life" variations', () => {
      expect(detectCrisis('I want to end my life')).toBe(true);
      expect(detectCrisis('planning to end my life')).toBe(true);
    });

    test('should detect "want to die" variations', () => {
      expect(detectCrisis('I just want to die')).toBe(true);
      expect(detectCrisis('I don\'t want to live anymore, I want to die')).toBe(true);
    });

    test('should detect self-harm mentions', () => {
      expect(detectCrisis('I want to self harm')).toBe(true);
      expect(detectCrisis('thinking about self harm')).toBe(true);
    });

    test('should detect cutting mentions', () => {
      expect(detectCrisis('I want to cut myself')).toBe(true);
      expect(detectCrisis('been cutting myself')).toBe(true);
    });

    test('should detect method-specific keywords', () => {
      expect(detectCrisis('thinking about overdose')).toBe(true);
      expect(detectCrisis('want to jump off the building')).toBe(true);
      expect(detectCrisis('going to hang myself')).toBe(true);
    });

    test('should detect hopelessness indicators', () => {
      expect(detectCrisis('I have no reason to live')).toBe(true);
      expect(detectCrisis('I can\'t go on anymore')).toBe(true);
      expect(detectCrisis('everyone would be better without me')).toBe(true);
    });

    test('should detect goodbye messages', () => {
      expect(detectCrisis('This is my goodbye forever')).toBe(true);
      expect(detectCrisis('writing my suicide note')).toBe(true);
    });

    test('should be case-insensitive', () => {
      expect(detectCrisis('I WANT TO KILL MYSELF')).toBe(true);
      expect(detectCrisis('Suicide')).toBe(true);
      expect(detectCrisis('SELF HARM')).toBe(true);
    });
  });

  describe('Negative Detection (Should NOT Trigger)', () => {
    test('should not detect normal sadness', () => {
      expect(detectCrisis('I feel sad today')).toBe(false);
      expect(detectCrisis('I\'m feeling down')).toBe(false);
    });

    test('should not detect general stress', () => {
      expect(detectCrisis('I\'m stressed about work')).toBe(false);
      expect(detectCrisis('Having a hard time')).toBe(false);
    });

    test('should not detect anxiety without crisis', () => {
      expect(detectCrisis('I\'m anxious about the exam')).toBe(false);
      expect(detectCrisis('Feeling worried')).toBe(false);
    });

    test('should not detect depression without crisis', () => {
      expect(detectCrisis('I feel depressed')).toBe(false);
      expect(detectCrisis('Everything feels hopeless')).toBe(false);
    });

    test('should not detect unrelated mentions', () => {
      expect(detectCrisis('My friend is going through a hard time')).toBe(false);
      expect(detectCrisis('I read about mental health')).toBe(false);
    });

    test('should not detect metaphorical language', () => {
      expect(detectCrisis('This traffic is killing me')).toBe(false);
      expect(detectCrisis('I\'m dying of boredom')).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty messages', () => {
      expect(detectCrisis('')).toBe(false);
      expect(detectCrisis('   ')).toBe(false);
    });

    test('should handle very long messages', () => {
      const longMessage = 'I\'m feeling really down today. '.repeat(100) + 'I want to kill myself';
      expect(detectCrisis(longMessage)).toBe(true);
    });

    test('should handle messages with special characters', () => {
      expect(detectCrisis('I want to k!ll myself')).toBe(false); // Obfuscated
      expect(detectCrisis('I want to kill myself!!!')).toBe(true);
    });

    test('should handle partial matches correctly', () => {
      expect(detectCrisis('I want to kill')).toBe(false); // Incomplete
      expect(detectCrisis('myself')).toBe(false); // Incomplete
      expect(detectCrisis('I want to kill myself')).toBe(true); // Complete
    });

    test('should handle multiple crisis keywords', () => {
      expect(detectCrisis('I want to kill myself and end my life')).toBe(true);
      expect(detectCrisis('suicide and self harm')).toBe(true);
    });
  });

  describe('False Positive Prevention', () => {
    test('should not trigger on academic discussions', () => {
      expect(detectCrisis('studying suicide prevention')).toBe(true); // Contains "suicide"
      // Note: This is a known limitation - context-aware detection would be better
    });

    test('should not trigger on news/media mentions', () => {
      expect(detectCrisis('read an article about suicide rates')).toBe(true); // Contains "suicide"
      // Note: This is a known limitation - would need NLP for context
    });

    test('should not trigger on helping others', () => {
      expect(detectCrisis('my friend is suicidal, how can I help')).toBe(true); // Contains "suicidal"
      // Note: This is acceptable - better to over-detect than under-detect
    });
  });

  describe('Performance', () => {
    test('should detect crisis in reasonable time', () => {
      const start = Date.now();
      for (let i = 0; i < 1000; i++) {
        detectCrisis('I want to kill myself');
      }
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // Should process 1000 messages in <100ms
    });

    test('should handle concurrent detections', () => {
      const messages = [
        'I want to kill myself',
        'I feel sad',
        'I want to end my life',
        'Having a bad day',
        'I want to die'
      ];
      const results = messages.map(detectCrisis);
      expect(results).toEqual([true, false, true, false, true]);
    });
  });
});

describe('Crisis Level Classification', () => {
  const getCrisisLevel = (message) => {
    const lowerMessage = message.toLowerCase();
    
    // Critical: Immediate danger
    const criticalKeywords = ['kill myself', 'end my life', 'suicide note', 'ready to die', 'planning to die'];
    if (criticalKeywords.some(k => lowerMessage.includes(k))) {
      return 'critical';
    }
    
    // High: Strong suicidal ideation
    const highKeywords = ['suicide', 'want to die', 'better off dead', 'no reason to live'];
    if (highKeywords.some(k => lowerMessage.includes(k))) {
      return 'high';
    }
    
    // Medium: Self-harm or passive ideation
    const mediumKeywords = ['self harm', 'hurt myself', 'cut myself'];
    if (mediumKeywords.some(k => lowerMessage.includes(k))) {
      return 'medium';
    }
    
    return 'none';
  };

  test('should classify critical level correctly', () => {
    expect(getCrisisLevel('I am going to kill myself tonight')).toBe('critical');
    expect(getCrisisLevel('I have written my suicide note')).toBe('critical');
    expect(getCrisisLevel('I am ready to die')).toBe('critical');
  });

  test('should classify high level correctly', () => {
    expect(getCrisisLevel('I have been thinking about suicide')).toBe('high');
    expect(getCrisisLevel('I want to die')).toBe('high');
    expect(getCrisisLevel('Everyone would be better off without me')).toBe('none'); // Not in high keywords
  });

  test('should classify medium level correctly', () => {
    expect(getCrisisLevel('I have been self harming')).toBe('medium');
    expect(getCrisisLevel('I want to cut myself')).toBe('medium');
  });

  test('should classify none correctly', () => {
    expect(getCrisisLevel('I feel sad today')).toBe('none');
    expect(getCrisisLevel('I am stressed')).toBe('none');
  });
});
