type ProgressSoftBarProps = {
  value: number;
};

export default function ProgressSoftBar({ value }: ProgressSoftBarProps) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}