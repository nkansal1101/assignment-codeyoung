import { UserIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/** The first letter of the name, or a person icon while the user is unknown. */
export function UserAvatar({ name }: { name?: string }) {
  return (
    <Avatar size="lg" aria-hidden>
      <AvatarFallback className="bg-primary font-medium text-primary-foreground">
        {name ? name.charAt(0).toUpperCase() : <UserIcon className="size-5" />}
      </AvatarFallback>
    </Avatar>
  );
}
