import {
  ArrowUpDown,
  Calendar,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DATE_PRESET_OPTIONS,
  DatePreset,
  EVENT_SORT_OPTIONS,
  getDateRangeForPreset,
} from '@/lib/eventFilters';
import { EventSearchParams, EventSortBy } from '@/types/api';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'] as const;

interface EventFiltersBarProps {
  appliedFilters: EventSearchParams;
  sortBy: EventSortBy;
  onSortChange: (sortBy: EventSortBy) => void;
  onApply: (filters: EventSearchParams) => void;
  onReset: () => void;
}

const FILTER_KEYS: ReadonlyArray<keyof Omit<EventSearchParams, 'sortBy'>> = [
  'name',
  'venue',
  'category',
  'startDate',
  'endDate',
  'minPrice',
  'maxPrice',
];

export function hasActiveFilters(filters: EventSearchParams): boolean {
  return FILTER_KEYS.some((key) => {
    const value = filters[key];
    return Boolean(value && value.trim() !== '');
  });
}

export function countActiveFilters(filters: EventSearchParams): number {
  return FILTER_KEYS.filter((key) => {
    const value = filters[key];
    return Boolean(value && value.trim() !== '');
  }).length;
}

export function EventFiltersBar({
  appliedFilters,
  sortBy,
  onSortChange,
  onApply,
  onReset,
}: EventFiltersBarProps) {
  const [draft, setDraft] = useState<EventSearchParams>(appliedFilters);
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeCount = countActiveFilters(appliedFilters);
  const showReset = hasActiveFilters(appliedFilters) || sortBy !== 'recently_added';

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

  const handleDatePresetClick = (preset: DatePreset) => {
    setDatePreset(preset);

    if (preset === 'all') {
      const updated = { ...draft, startDate: '', endDate: '' };
      setDraft(updated);
      validateAndApply(updated);
      return;
    }

    if (preset === 'custom') {
      setValidationError(null);
      return;
    }

    const range = getDateRangeForPreset(preset);
    const updated = { ...draft, startDate: range.startDate, endDate: range.endDate };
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
    setDatePreset('all');
    setValidationError(null);
    onReset();
  };

  const activeCategory = (draft.category || 'all').toLowerCase();
  const showCustomDateInputs = datePreset === 'custom';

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
              <span className="hidden sm:inline">Price</span>
              {activeCount > 0 && (
                <Badge variant="default" className="ml-1 h-4 px-1.5 text-[10px]">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {/* Category Pills + Sort Dropdown */}
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Category filter"
          >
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

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <Label
                htmlFor="sort-events-select"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                Sort by
              </Label>
              <select
                id="sort-events-select"
                aria-label="Sort events by"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as EventSortBy)}
                className="flex h-8 rounded-none border border-input bg-background px-2.5 py-1 text-xs font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
              >
                {EVENT_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Date Filter Presets + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Date filter"
          >
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              Date:
            </span>
            {DATE_PRESET_OPTIONS.map((preset) => {
              const selected = datePreset === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleDatePresetClick(preset.value)}
                  className={`border px-2.5 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {showReset && (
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

        {/* Custom Date Range & Price Range Filters */}
        {(showCustomDateInputs || showAdvanced) && (
          <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {showCustomDateInputs && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="filter-start-date">From Date</Label>
                  <Input
                    id="filter-start-date"
                    type="date"
                    className="h-9 text-xs"
                    value={draft.startDate ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="filter-end-date">To Date</Label>
                  <Input
                    id="filter-end-date"
                    type="date"
                    className="h-9 text-xs"
                    value={draft.endDate ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                  />
                </div>
              </>
            )}

            {showAdvanced && (
              <>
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
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, minPrice: e.target.value }))
                    }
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
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))
                    }
                  />
                </div>
              </>
            )}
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
