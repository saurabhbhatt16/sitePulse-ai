type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[#dde5df] motion-reduce:animate-none dark:bg-[#2a3630] ${className}`}
    />
  );
}
