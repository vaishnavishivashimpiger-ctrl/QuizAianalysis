export function Skeleton({ height = 20, width = '100%', style = {} }) {
  return <div className="skeleton" style={{ height, width, ...style }} />;
}

export function PageSkeleton() {
  return (
    <div className="stack-lg">
      <Skeleton height={36} width="260px" />
      <div className="grid-4">
        <Skeleton height={112} />
        <Skeleton height={112} />
        <Skeleton height={112} />
        <Skeleton height={112} />
      </div>
      <div className="grid-2">
        <Skeleton height={280} />
        <Skeleton height={280} />
      </div>
    </div>
  );
}
