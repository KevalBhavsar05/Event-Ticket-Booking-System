import { ColumnDef } from '@tanstack/react-table';
import { CalendarClock, Mail, User as UserIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { AdminBookingDetail } from '@/types/api';

export function createAdminEventBookingDetailColumns(): ColumnDef<AdminBookingDetail>[] {
  return [
    {
      accessorKey: 'bookingCode',
      header: 'Booking Code',
      cell: ({ row }) => (
        <span className="inline-block border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
          {row.original.bookingCode}
        </span>
      ),
    },
    {
      id: 'customer',
      accessorFn: (row) => `${row.user.name} ${row.user.email}`,
      header: 'Customer',
      cell: ({ row }) => {
        const { user } = row.original;
        return (
          <div className="min-w-[190px] space-y-0.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{user.name}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Mail className="h-3 w-3" />
              <span>{user.email}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'tickets',
      header: 'Tickets',
      cell: ({ row }) => (
        <span className="font-semibold text-foreground">{row.original.tickets}</span>
      ),
    },
    {
      accessorKey: 'totalPrice',
      header: 'Total Price',
      cell: ({ row }) => (
        <span className="font-display font-bold text-foreground">
          {formatCurrency(row.original.totalPrice)}
        </span>
      ),
    },
    {
      id: 'bookedAt',
      accessorFn: (row) => new Date(row.bookedAt).getTime(),
      header: 'Booked On',
      cell: ({ row }) => (
        <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarClock className="h-3.5 w-3.5" />
          <span>{formatEventDate(row.original.bookedAt)}</span>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const isConfirmed = row.original.status === 'CONFIRMED';
        return (
          <Badge variant={isConfirmed ? 'default' : 'destructive'}>
            {isConfirmed ? 'Confirmed' : 'Cancelled'}
          </Badge>
        );
      },
    },
  ];
}
