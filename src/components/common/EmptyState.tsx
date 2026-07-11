export function EmptyState({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="emptyState" role="status" aria-live="polite">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
