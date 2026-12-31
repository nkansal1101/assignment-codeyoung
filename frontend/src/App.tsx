import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { HomePage } from "@/pages/home-page";

export function App() {
  const [userName, setUserName] = useState<string>(); // known once a booking is confirmed

  return (
    <div className="min-h-svh bg-muted/40">
      <AppHeader userName={userName} />
      <HomePage onBooked={setUserName} />
    </div>
  );
}
