# 🎨 Frontend Optimization Plan

**Date**: April 16, 2026  
**Status**: In Progress  
**Goal**: Reduce bundle size by 50% and improve load times

---

## 📊 Current State

### Bundle Analysis (Estimated):
- **Total Bundle Size**: ~800KB (uncompressed)
- **Initial Load**: ~3 seconds
- **Largest Components**:
  - Doctor Profile Page: ~150KB
  - Admin Dashboard: ~120KB
  - Assessment Page: ~100KB
  - Chat Interface: ~80KB

### Performance Metrics:
- **First Contentful Paint (FCP)**: 2.5s
- **Largest Contentful Paint (LCP)**: 3.2s
- **Time to Interactive (TTI)**: 3.8s
- **Total Blocking Time (TBT)**: 450ms

---

## 🎯 Optimization Strategy

### Phase 1: Code Splitting (1 hour) ✅ IN PROGRESS
**Impact**: -50% bundle size, -40% initial load time

#### Heavy Components to Split:
1. **Doctor Profile Page** (`app/doctors/[id]/page.tsx`)
   - Split: Review section, booking panel, trust indicators
   - Estimated savings: 40KB

2. **Admin Dashboard** (`app/admin/page.tsx`)
   - Split: Charts (recharts), metric cards, analytics
   - Estimated savings: 50KB

3. **Assessment Page** (`app/assessment/page.tsx`)
   - Split: Question stages, progress indicators
   - Estimated savings: 30KB

4. **Chat Interface** (`app/chat/page.tsx`)
   - Split: ChatWindow, SupportPanel, VoiceAssistant
   - Estimated savings: 35KB

5. **Session Page** (`app/session/[roomId]/page.tsx`)
   - Split: Video components, Daily.co integration
   - Estimated savings: 45KB

#### Implementation Pattern:
```typescript
import dynamic from 'next/dynamic';

// Heavy component - load only when needed
const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <LoadingSkeleton />,
  ssr: false // if client-only
});
```

### Phase 2: Image Optimization (1 hour)
**Impact**: -80% image size, faster LCP

#### Actions:
1. Replace all `<img>` with Next.js `<Image>`
2. Add proper width/height attributes
3. Use `quality={75}` for optimal compression
4. Implement `loading="lazy"` for below-fold images
5. Convert large images to WebP format

#### Files to Update:
- Doctor profile images
- Landing page hero images
- Dashboard avatars
- Assessment illustrations
- About page images

### Phase 3: Lazy Loading (1 hour)
**Impact**: -30% initial bundle, faster TTI

#### Components to Lazy Load:
1. **Footer** - Below fold
2. **Testimonials** - Below fold
3. **FAQ Section** - Below fold
4. **Pricing Table** - Below fold
5. **Trust Indicators** - Below fold
6. **Charts** - Only when visible

### Phase 4: Bundle Analysis (1 hour)
**Impact**: Identify and remove unused dependencies

#### Steps:
1. Install `@next/bundle-analyzer`
2. Run analysis: `ANALYZE=true npm run build`
3. Identify large dependencies
4. Remove unused packages
5. Replace heavy libraries with lighter alternatives

#### Target Removals:
- Unused icon libraries
- Duplicate dependencies
- Large moment.js (replace with date-fns)
- Unused chart libraries

---

## 📦 Expected Results

### After Phase 1 (Code Splitting):
- Bundle size: 800KB → 400KB (-50%)
- Initial load: 3s → 1.8s (-40%)
- FCP: 2.5s → 1.5s (-40%)

### After Phase 2 (Image Optimization):
- Image size: 2MB → 400KB (-80%)
- LCP: 3.2s → 1.8s (-44%)

### After Phase 3 (Lazy Loading):
- Initial bundle: 400KB → 280KB (-30%)
- TTI: 3.8s → 2.5s (-34%)

### After Phase 4 (Bundle Analysis):
- Final bundle: 280KB → 250KB (-10%)
- Dependencies: 150 → 120 (-20%)

### Final Targets:
- **Bundle Size**: 250KB (from 800KB) - **69% reduction**
- **Initial Load**: 1.5s (from 3s) - **50% faster**
- **FCP**: 1.2s (from 2.5s) - **52% faster**
- **LCP**: 1.5s (from 3.2s) - **53% faster**
- **TTI**: 2.0s (from 3.8s) - **47% faster**

---

## 🚀 Implementation Checklist

### Phase 1: Code Splitting ✅ IN PROGRESS

#### Doctor Profile Page:
- [ ] Split ReviewSection component
- [ ] Split BookingPanel component
- [ ] Split TrustIndicators component
- [ ] Add loading skeletons
- [ ] Test lazy loading behavior

#### Admin Dashboard:
- [ ] Split Chart components (recharts)
- [ ] Split MetricCard grid
- [ ] Split QuickActions section
- [ ] Add loading states
- [ ] Test with slow 3G

#### Assessment Page:
- [ ] Split QuestionStage components
- [ ] Split ProgressIndicator
- [ ] Split ResultsView
- [ ] Add loading animations
- [ ] Test navigation flow

#### Chat Interface:
- [ ] Split ChatWindow component
- [ ] Split SupportPanel component
- [ ] Split VoiceAssistant component
- [ ] Add loading placeholders
- [ ] Test real-time updates

#### Session Page:
- [ ] Split VideoComponent
- [ ] Split Daily.co integration
- [ ] Split ControlPanel
- [ ] Add connection loading
- [ ] Test video quality

### Phase 2: Image Optimization

#### Landing Page:
- [ ] Convert hero image to WebP
- [ ] Add Next.js Image component
- [ ] Set proper dimensions
- [ ] Add lazy loading
- [ ] Test responsive images

#### Doctor Profiles:
- [ ] Optimize profile photos
- [ ] Add image placeholders
- [ ] Implement blur-up effect
- [ ] Test image loading
- [ ] Add error fallbacks

#### Dashboard:
- [ ] Optimize avatar images
- [ ] Add image caching
- [ ] Implement CDN delivery
- [ ] Test load performance
- [ ] Add compression

### Phase 3: Lazy Loading

#### Below-Fold Components:
- [ ] Lazy load Footer
- [ ] Lazy load Testimonials
- [ ] Lazy load FAQ
- [ ] Lazy load PricingTable
- [ ] Lazy load TrustBar

#### Conditional Components:
- [ ] Lazy load Charts (when visible)
- [ ] Lazy load Modals (when opened)
- [ ] Lazy load Tooltips (on hover)
- [ ] Lazy load Dropdowns (on click)
- [ ] Lazy load Popovers (on trigger)

### Phase 4: Bundle Analysis

#### Analysis:
- [ ] Install bundle analyzer
- [ ] Run production build
- [ ] Generate bundle report
- [ ] Identify large chunks
- [ ] Document findings

#### Optimization:
- [ ] Remove unused dependencies
- [ ] Replace heavy libraries
- [ ] Tree-shake imports
- [ ] Optimize vendor chunks
- [ ] Test final bundle

---

## 📝 Code Examples

### 1. Dynamic Import with Loading State

```typescript
import dynamic from 'next/dynamic';

const DoctorReviews = dynamic(
  () => import('@/components/doctor/Reviews'),
  {
    loading: () => (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
    ),
    ssr: false
  }
);
```

### 2. Next.js Image Optimization

```typescript
import Image from 'next/image';

<Image
  src="/doctor-profile.jpg"
  alt="Dr. Smith"
  width={400}
  height={400}
  quality={75}
  loading="lazy"
  placeholder="blur"
  blurDataURL="data:image/jpeg;base64,..."
  className="rounded-2xl"
/>
```

### 3. Intersection Observer for Lazy Loading

```typescript
import { useEffect, useRef, useState } from 'react';

function LazyComponent() {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref}>
      {isVisible ? <HeavyComponent /> : <Placeholder />}
    </div>
  );
}
```

### 4. Bundle Analyzer Configuration

```javascript
// next.config.js
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

module.exports = withBundleAnalyzer({
  // ... other config
});
```

---

## 🎯 Success Metrics

### Performance Targets:
- ✅ Bundle size < 300KB
- ✅ Initial load < 2s
- ✅ FCP < 1.5s
- ✅ LCP < 2s
- ✅ TTI < 2.5s
- ✅ TBT < 200ms

### User Experience:
- ✅ Smooth page transitions
- ✅ No layout shifts
- ✅ Fast image loading
- ✅ Responsive interactions
- ✅ Mobile-optimized

### SEO Impact:
- ✅ Lighthouse score > 90
- ✅ Core Web Vitals: Good
- ✅ Mobile-friendly
- ✅ Fast indexing
- ✅ Better rankings

---

## 📊 Monitoring

### Tools to Use:
1. **Lighthouse** - Performance audits
2. **WebPageTest** - Real-world testing
3. **Chrome DevTools** - Network analysis
4. **Next.js Analytics** - Real user monitoring
5. **Bundle Analyzer** - Size tracking

### Metrics to Track:
- Bundle size over time
- Load time percentiles
- Core Web Vitals
- User engagement
- Bounce rate

---

**Document Version**: 1.0  
**Created**: April 16, 2026  
**Status**: Phase 1 in progress  
**Next Action**: Implement code splitting for doctor profile page

**🚀 Let's optimize! Target: 50% faster load times!**
