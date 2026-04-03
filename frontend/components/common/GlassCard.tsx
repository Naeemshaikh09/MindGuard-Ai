type GlassCardProps = {
  children: React.ReactNode;
  className?: string;
};

export default function GlassCard({ children, className = "" }: GlassCardProps) {
  return (
    <div
      className={`glass-card rounded-[2rem] border border-white/40 p-6 soft-shadow ${className}`}
    >
      {children}
    </div>
  );
}