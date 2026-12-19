'use client';

import { ShuffleIcon } from 'lucide-react';

import { Text } from '@/components/typography/text';
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';

type PageItem = number | 'ellipsis';

function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const leftSibling = Math.max(current - 1, 1);
  const rightSibling = Math.min(current + 1, total);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  if (!showLeftEllipsis) {
    return [1, 2, 3, 4, 5, 'ellipsis', total];
  }

  if (!showRightEllipsis) {
    return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];
  }

  return [1, 'ellipsis', leftSibling, current, rightSibling, 'ellipsis', total];
}

interface ProjectPaginationProps {
  activePage: number;
  totalPages: number;
  totalHits: number;
  isLoading: boolean;
  scrollTop?: boolean;
  onPageAction: (nextPage: number, scrollTop?: boolean) => void;
}

/**
 * Result count and pagination bar for the explorer project list.
 *
 * @param props - Current page state and page change handler.
 */
export function ProjectPagination({
  activePage,
  totalPages,
  totalHits,
  isLoading,
  scrollTop = false,
  onPageAction,
}: ProjectPaginationProps) {
  const { t } = useT();

  function handleRandomPage() {
    if (totalPages <= 1 || isLoading) {
      return;
    }
    let nextPage = Math.floor(Math.random() * (totalPages - 1)) + 1;
    if (nextPage >= activePage) {
      nextPage += 1;
    }
    onPageAction(nextPage, scrollTop);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2.5 shadow-xs">
      <Text variant="small" muted className="font-mono text-xs tabular-nums">
        {isLoading ? t('explorer.loading') : t('label.projectCount', { count: totalHits.toLocaleString('en-US') })}
      </Text>

      <Pagination className="w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              disabled={activePage <= 1 || isLoading}
              onClick={() => onPageAction(activePage - 1, scrollTop)}
            >
              {t('label.previous')}
            </PaginationPrevious>
          </PaginationItem>

          {getPageItems(activePage, totalPages).map((item, index) =>
            item === 'ellipsis' ? (
              <PaginationItem key={`ellipsis-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={item}>
                <PaginationButton
                  isActive={item === activePage}
                  disabled={isLoading}
                  onClick={() => onPageAction(item, scrollTop)}
                  className="w-auto px-1"
                >
                  {item}
                </PaginationButton>
              </PaginationItem>
            )
          )}

          <PaginationItem>
            <PaginationNext
              disabled={activePage >= totalPages || isLoading}
              onClick={() => onPageAction(activePage + 1, scrollTop)}
            >
              {t('label.next')}
            </PaginationNext>
          </PaginationItem>

          <PaginationItem>
            <Tooltip>
              <TooltipTrigger
                render={
                  <PaginationButton
                    size="sm"
                    disabled={totalPages <= 1 || isLoading}
                    aria-label={t('explorer.pagination.shuffle')}
                    onClick={handleRandomPage}
                    className="px-2.5"
                  >
                    <ShuffleIcon className="size-4" />
                  </PaginationButton>
                }
              />
              <TooltipContent>{t('explorer.pagination.shuffle')}</TooltipContent>
            </Tooltip>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
