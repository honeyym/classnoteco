import { Settings } from "lucide-react";
import { Link } from "react-router-dom";
import ClassNoteLogo from "@/components/ClassNoteLogo";
import { Button } from "@/components/ui/button";

export default function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
        <Link to="/dashboard" aria-label="ClassNote home">
          <ClassNoteLogo size="sm" />
        </Link>
        <Button variant="ghost" size="icon" asChild className="rounded-full text-muted-foreground">
          <Link to="/settings" aria-label="Account settings">
            <Settings className="h-5 w-5" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
