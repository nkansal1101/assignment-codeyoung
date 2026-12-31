import { UserAvatar } from "@/components/user-avatar";

export function AppHeader({ userName }: { userName?: string }) {
  return (
    <header className="border-b bg-background">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-8">
        <span className="text-xl font-semibold tracking-tight">Codeyoung</span>
        <div className="flex min-w-0 items-center gap-2.5">
          {userName && <span className="truncate font-medium">{userName}</span>}
          <UserAvatar name={userName} />
        </div>
      </div>
    </header>
  );
}
