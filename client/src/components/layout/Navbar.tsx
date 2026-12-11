import { CalendarDays, LogOut, ShieldCheck, Ticket } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  const handleConfirmLogout = () => {
    setSignOutConfirmOpen(false);
    logout();
    toast.success("You have been signed out.");
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors",
      isActive
        ? "border-primary bg-primary/15 text-foreground"
        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
    );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-card backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link
            to="/"
            className="group inline-flex items-center gap-1 select-none focus-visible:outline-none text-2xl"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md shadow-xs transition-transform duration-200 group-hover:scale-105">
              <img
                src="/assets/Logo.png"
                alt="EventPulse Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="font-display font-bold tracking-tight text-foreground">
              Event<span className="text-primary">Pulse</span>
            </span>
          </Link>

          {isAuthenticated && (
            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label="Primary navigation"
            >
              <NavLink to="/" end className={navLinkClass}>
                <CalendarDays className="h-3.5 w-3.5" />
                Upcoming Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="h-3.5 w-3.5" />
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Panel
                </NavLink>
              )}
            </nav>
          )}

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                <div className="hidden items-center gap-2.5 text-right sm:flex">
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-foreground">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                  <Badge variant={isAdmin ? "default" : "secondary"}>
                    {user.role}
                  </Badge>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSignOutConfirmOpen(true)}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/register">Create Account</Link>
                </Button>
              </div>
            )}
          </div>
        </div>

        {isAuthenticated && (
          <nav
            className="container flex items-center gap-1 overflow-x-auto border-t border-border/70 py-1.5 md:hidden"
            aria-label="Mobile navigation"
          >
            <NavLink to="/" end className={navLinkClass}>
              <CalendarDays className="h-3.5 w-3.5" />
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <Ticket className="h-3.5 w-3.5" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </NavLink>
            )}
          </nav>
        )}
      </header>

      <ConfirmActionDialog
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        eyebrow="End Session"
        title="Sign out of EventPulse?"
        description={
          <>
            You are currently signed in as{" "}
            <strong className="text-foreground">{user?.email}</strong>. You will
            need to sign in again to book or manage tickets.
          </>
        }
        cancelLabel="Stay Signed In"
        confirmLabel="Confirm Sign Out"
        variant="destructive"
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}
