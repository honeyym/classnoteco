import { Home, Newspaper, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const tabs = [
  { label: "Home", to: "/dashboard", icon: Home },
  { label: "Feed", to: "/feed", icon: Newspaper },
  { label: "Profile", to: "/profile", icon: UserRound },
];

function isActive(pathname: string, to: string) {
  if (to === "/dashboard") {
    return pathname === "/dashboard" || /^\/course\/[^/]+$/.test(pathname);
  }
  if (to === "/feed") {
    return pathname === "/feed" || /^\/course\/[^/]+\/post\//.test(pathname);
  }
  return pathname === "/profile" || pathname === "/settings";
}

export default function BottomTabBar() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid h-20 max-w-xl grid-cols-3 gap-3 px-4 py-2">
        {tabs.map(({ label, to, icon: Icon }) => {
          const active = isActive(pathname, to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-medium transition-colors",
                active
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-background text-foreground hover:border-primary/30 hover:text-primary"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
