import { cn } from 'cn';
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';

function Pagination({ className, ...props }: React.ComponentProps<'nav'>) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn('flex w-full justify-center', className)}
      {...props}
    />
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul data-slot="pagination-content" className={cn('flex flex-row items-center gap-1', className)} {...props} />;
}

function PaginationItem({ ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationButtonProps = React.ComponentProps<typeof Button> & {
  isActive?: boolean;
};

function PaginationButton({ className, isActive, variant = 'ghost', size = 'xs', ...props }: PaginationButtonProps) {
  return (
    <Button
      type="button"
      aria-current={isActive ? 'page' : undefined}
      data-slot="pagination-button"
      data-active={isActive}
      variant={isActive ? 'default' : variant}
      size={size}
      className={cn('min-w-7 tabular-nums transition-none', className)}
      {...props}
    />
  );
}

function PaginationPrevious({ className, children, ...props }: React.ComponentProps<typeof PaginationButton>) {
  return (
    <PaginationButton aria-label="Go to previous page" size="sm" className={cn('gap-1 px-2.5', className)} {...props}>
      <ChevronLeftIcon />
      <span className="hidden sm:block">{children}</span>
    </PaginationButton>
  );
}

function PaginationNext({ className, children, ...props }: React.ComponentProps<typeof PaginationButton>) {
  return (
    <PaginationButton aria-label="Go to next page" size="sm" className={cn('gap-1 px-2.5', className)} {...props}>
      <span className="hidden sm:block">{children}</span>
      <ChevronRightIcon />
    </PaginationButton>
  );
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn('flex size-8 items-center justify-center text-muted-foreground', className)}
      {...props}
    >
      <MoreHorizontalIcon className="size-4" />
      <span className="sr-only">More pages</span>
    </span>
  );
}

export {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
};
