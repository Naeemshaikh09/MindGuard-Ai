// Pure CSS fade-in — replaces framer-motion (removed to reduce bundle size)
type FadeInProps = {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
};

export default function FadeIn({ children, delay = 0, className = "" }: FadeInProps) {
  return (
    <div
      className={className}
      style={{
        animation: `fadeInUp 0.4s ease forwards`,
        animationDelay: `${delay}s`,
        opacity: 0,
      }}
    >
      {children}
    </div>
  );
}
