import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EventSearchParams } from '@/types/api';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'] as const;

interface EventFiltersBarProps {
  appliedFilters: EventSearchParams;
  onApply: (filters: EventSearchParams) => void;
  onReset: () => void;
}

export function hasActiveFilters(filters: EventSearchParams): boolean {
  return Object.values(filters).some((value) => Boolean(value && value.trim() !== ''));
}

export function countActiveFilters(filters: EventSearchParams): number {
  return Object.values(filters).filter((value) => Boolean(value && value.trim() !== '')).length;
}

export function EventFiltersBar({
  appliedFilters,
  onApply,
  onReset,
}: EventFiltersBarProps) {
  const [draft, setDraft] = useState<EventSearchParams>(appliedFilters);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeCount = countActiveFilters(appliedFilters);

  const validateAndApply = (nextFilters: EventSearchParams) => {
    setValidationError(null);

    if (
      nextFilters.minPrice &&
      nextFilters.maxPrice &&
      Number(nextFilters.minPrice) > Number(nextFilters.maxPrice)
    ) {
      setValidationError('Minimum price cannot be greater than maximum price.');
      return;
    }

    if (
      nextFilters.startDate &&
      nextFilters.endDate &&
      nextFilters.startDate > nextFilters.endDate
    ) {
      setValidationError('Start date cannot be after end date.');
      return;
    }

    onApply(nextFilters);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    validateAndApply(draft);
  };

  const handleCategoryClick = (cat: string) => {
    const nextCategory = cat === 'all' ? '' : cat;
    const updated = { ...draft, category: nextCategory };
    setDraft(updated);
    validateAndApply(updated);
  };

  const handleReset = () => {
    const empty: EventSearchParams = {
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    };
    setDraft(empty);
    setValidationError(null);
    onReset();
  };

  const activeCategory = (draft.category || 'all').toLowerCase();

  return (
    <div className="border border-border bg-card p-4 sm:p-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Primary Search Row */}
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search by event name"
              placeholder="Search events by name..."
              className="h-10 pl-9 text-sm md:text-sm"
              value={draft.name ?? ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div className="md:col-span-4">
            <Input
              aria-label="Filter by venue"
              placeholder="Filter by venue (e.g. Arena, Hall)..."
              className="h-10 text-sm md:text-sm"
              value={draft.venue ?? ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, venue: e.target.value }))}
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <Button type="submit" className="h-10 flex-1 text-xs font-semibold">
              <Filter className="h-3.5 w-3.5" />
              Search
            </Button>
            <Button
              type="button"
              variant={showAdvanced ? 'secondary' : 'outline'}
              className="h-10 px-3 text-xs"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filters</span>
              {activeCount > 0 && (
                <Badge variant="default" className="ml-1 h-4 px-1.5 text-[10px]">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {/* Category Pills + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category filter">
            {CATEGORIES.map((category) => {
              const selected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryClick(category)}
                  className={`border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    selected
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {category === 'all' ? 'All Categories' : category}
                </button>
              );
            })}
          </div>

          {hasActiveFilters(appliedFilters) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>

        {/* Advanced Date & Price Range Filters */}
        {showAdvanced && (
          <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="filter-start-date">From Date</Label>
              <Input
                id="filter-start-date"
                type="date"
                className="h-9 text-xs"
                value={draft.startDate ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, startDate: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-end-date">To Date</Label>
              <Input
                id="filter-end-date"
                type="date"
                className="h-9 text-xs"
                value={draft.endDate ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, endDate: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-min-price">Min Price (₹)</Label>
              <Input
                id="filter-min-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className="h-9 text-xs"
                value={draft.minPrice ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-max-price">Max Price (₹)</Label>
              <Input
                id="filter-max-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="5000.00"
                className="h-9 text-xs"
                value={draft.maxPrice ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))}
              />
            </div>
          </div>
        )}

        {validationError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {validationError}
          </p>
        )}
      </form>
    </div>
  );
}
