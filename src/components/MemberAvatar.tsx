import { UserCircle } from "lucide-react";

export function MemberAvatar({
  src,
  size = 28,
  className = "",
}: {
  src?: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-alt text-muted ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <UserCircle size={Math.round(size * 0.65)} />
      )}
    </span>
  );
}
