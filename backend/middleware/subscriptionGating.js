const Subscription = require('../models/Subscription');
const redis = require('../config/redis');

// Subscription gating middleware - checks if user has access to features
const requireSubscription = (requiredPlan = 'plus', feature = null) => {
  return async (req, res, next) => {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return res.status(401).json({ 
          success: false, 
          message: 'Authentication required',
          code: 'AUTH_REQUIRED'
        });
      }

      // Get user's subscription
      let subscription = await Subscription.findOne({ userId });
      if (!subscription) {
        // Create default free subscription
        subscription = await Subscription.create({ 
          userId, 
          plan: 'free', 
          status: 'active' 
        });
      }

      // Check if subscription is active
      if (subscription.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'Active subscription required',
          code: 'SUBSCRIPTION_INACTIVE',
          data: { currentPlan: subscription.plan, status: subscription.status }
        });
      }

      // Check if subscription has expired
      if (subscription.endDate && new Date() > subscription.endDate) {
        // Auto-downgrade to free
        await Subscription.findByIdAndUpdate(subscription._id, {
          plan: 'free',
          status: 'expired'
        });
        
        return res.status(403).json({
          success: false,
          message: 'Subscription has expired',
          code: 'SUBSCRIPTION_EXPIRED',
          data: { expiredDate: subscription.endDate }
        });
      }

      // Plan hierarchy: free < plus < care
      const planHierarchy = { free: 0, plus: 1, care: 2 };
      const userPlanLevel = planHierarchy[subscription.plan] || 0;
      const requiredPlanLevel = planHierarchy[requiredPlan] || 1;

      if (userPlanLevel < requiredPlanLevel) {
        return res.status(403).json({
          success: false,
          message: `${requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} plan required for this feature`,
          code: 'PLAN_UPGRADE_REQUIRED',
          data: { 
            currentPlan: subscription.plan,
            requiredPlan,
            feature,
            upgradeUrl: '/upgrade'
          }
        });
      }

      // Attach subscription to request for use in controllers
      req.subscription = subscription;
      next();
    } catch (error) {
      console.error('Subscription gating error:', error);
      return res.status(500).json({
        success: false,
        message: 'Subscription check failed',
        code: 'SUBSCRIPTION_CHECK_ERROR'
      });
    }
  };
};

// Usage limit middleware - checks daily/monthly limits
const checkUsageLimit = (limitType, feature) => {
  return async (req, res, next) => {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return res.status(401).json({ 
          success: false, 
          message: 'Authentication required' 
        });
      }

      // Get subscription (should be attached by requireSubscription middleware)
      let subscription = req.subscription;
      if (!subscription) {
        subscription = await Subscription.findOne({ userId });
        if (!subscription) {
          subscription = await Subscription.create({ 
            userId, 
            plan: 'free', 
            status: 'active' 
          });
        }
      }

      // Skip limits for paid plans (unlimited)
      if (subscription.plan !== 'free') {
        req.subscription = subscription;
        return next();
      }

      // Check usage limits for free plan
      const today = new Date().toISOString().split('T')[0];
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      let usageKey, currentUsage, limit;

      switch (limitType) {
        case 'daily_messages':
          usageKey = `usage:${userId}:messages:${today}`;
          limit = 20; // Free plan: 20 messages per day
          break;
        case 'monthly_journal':
          usageKey = `usage:${userId}:journal:${currentMonth}`;
          limit = 5; // Free plan: 5 journal entries per month
          break;
        case 'monthly_assessments':
          usageKey = `usage:${userId}:assessments:${currentMonth}`;
          limit = 3; // Free plan: 3 assessments per month
          break;
        default:
          return next(); // Unknown limit type, allow through
      }

      // Get current usage from Redis
      try {
        currentUsage = await redis.get(usageKey);
        currentUsage = parseInt(currentUsage) || 0;
      } catch (redisError) {
        console.warn('Redis error in usage check:', redisError);
        currentUsage = 0; // Fallback to allow usage if Redis fails
      }

      if (currentUsage >= limit) {
        return res.status(429).json({
          success: false,
          message: `${feature} limit reached for free plan`,
          code: 'USAGE_LIMIT_EXCEEDED',
          data: {
            limitType,
            currentUsage,
            limit,
            resetTime: limitType.includes('daily') ? 'midnight' : 'next month',
            upgradeUrl: '/upgrade'
          }
        });
      }

      // Increment usage counter
      try {
        const ttl = limitType.includes('daily') ? 86400 : 2592000; // 1 day or 30 days
        await redis.setex(`${usageKey}:temp`, ttl, currentUsage + 1);
        await redis.rename(`${usageKey}:temp`, usageKey);
      } catch (redisError) {
        console.warn('Redis error in usage increment:', redisError);
        // Continue anyway - don't block user if Redis fails
      }

      req.subscription = subscription;
      req.usageInfo = { limitType, currentUsage: currentUsage + 1, limit };
      next();
    } catch (error) {
      console.error('Usage limit check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Usage limit check failed'
      });
    }
  };
};

// Feature gate middleware - checks if feature is available for plan
const requireFeature = (featureName) => {
  const featureMatrix = {
    'unlimited_chat': ['plus', 'care'],
    'session_summaries': ['care'],
    'advanced_analytics': ['plus', 'care'],
    'crisis_support': ['care'],
    'family_account': ['care'],
    'priority_support': ['plus', 'care'],
    'data_export': ['plus', 'care'],
    'ai_insights': ['plus', 'care'],
    'unlimited_journal': ['plus', 'care'],
    'therapy_sessions': ['care']
  };

  return async (req, res, next) => {
    try {
      const subscription = req.subscription || await Subscription.findOne({ userId: req.user?._id });
      
      if (!subscription) {
        return res.status(403).json({
          success: false,
          message: 'Subscription required',
          code: 'NO_SUBSCRIPTION'
        });
      }

      const allowedPlans = featureMatrix[featureName] || [];
      if (!allowedPlans.includes(subscription.plan)) {
        const requiredPlan = allowedPlans[0] || 'plus';
        return res.status(403).json({
          success: false,
          message: `${featureName.replace('_', ' ')} is not available in your current plan`,
          code: 'FEATURE_NOT_AVAILABLE',
          data: {
            feature: featureName,
            currentPlan: subscription.plan,
            requiredPlan,
            upgradeUrl: '/upgrade'
          }
        });
      }

      next();
    } catch (error) {
      console.error('Feature gate error:', error);
      return res.status(500).json({
        success: false,
        message: 'Feature check failed'
      });
    }
  };
};

// Utility function to get user's current usage
const getUserUsage = async (userId) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = new Date().toISOString().slice(0, 7);

    const [dailyMessages, monthlyJournal, monthlyAssessments] = await Promise.all([
      redis.get(`usage:${userId}:messages:${today}`).catch(() => '0'),
      redis.get(`usage:${userId}:journal:${currentMonth}`).catch(() => '0'),
      redis.get(`usage:${userId}:assessments:${currentMonth}`).catch(() => '0')
    ]);

    return {
      dailyMessages: parseInt(dailyMessages) || 0,
      monthlyJournal: parseInt(monthlyJournal) || 0,
      monthlyAssessments: parseInt(monthlyAssessments) || 0
    };
  } catch (error) {
    console.error('Get user usage error:', error);
    return {
      dailyMessages: 0,
      monthlyJournal: 0,
      monthlyAssessments: 0
    };
  }
};

module.exports = {
  requireSubscription,
  checkUsageLimit,
  requireFeature,
  getUserUsage
};