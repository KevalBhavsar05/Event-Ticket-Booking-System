import { CalendarCheck2, ShieldCheck, Ticket, Zap } from 'lucide-react';

interface AuthShellProps {
  children: React.ReactNode;
  eyebrow: string;
  headline: string;
  subcopy: string;
  backdropImage?: string;
}

const HIGHLIGHTS = [
  {
    icon: Zap,
    title: 'Real-Time Seat Availability',
    description: 'Atomic seat reservations prevent overbooking on high-demand shows.',
  },
  {
    icon: CalendarCheck2,
    title: 'Curated Upcoming Lineup',
    description: 'Filter concerts, conferences, sports, and theatre by venue, date, or budget.',
  },
  {
    icon: ShieldCheck,
    title: 'Flexible Cancellations',
    description: 'Cancel bookings anytime before showtime and return seats immediately.',
  },
];

export function AuthShell({
  children,
  eyebrow,
  headline,
  subcopy,
  backdropImage,
}: AuthShellProps) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-12">
      {/* Architectural Left Brand Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-foreground p-12 text-background lg:col-span-5 lg:flex xl:col-span-5">
        {backdropImage && (
          <>
            <img
              src={backdropImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/65 to-black/80"
            />
          </>
        )}
        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 border border-primary/40 bg-primary/15 px-3 py-1 text-xs font-medium tracking-wider text-primary uppercase">
            <Ticket className="h-3.5 w-3.5" />
            {eyebrow}
          </div>
          <div className="space-y-3">
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-background">
              {headline}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-background/70">{subcopy}</p>
          </div>
        </div>

        <div className="relative z-10 space-y-4 border-t border-background/15 pt-8">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-background">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-background/65">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Right Form Workspace */}
      <section className="flex items-center justify-center bg-transparent px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12 xl:col-span-7">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </div>
  );
}
