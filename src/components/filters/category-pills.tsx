'use client';

import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/utils';

interface CategoryPillsProps<T extends string> {
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
}

export function CategoryPills<T extends string>({ options, selected, onSelect }: CategoryPillsProps<T>) {
  const { t } = useT();

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((option) => {
        const isActive = selected === option;

        return (
          <Button
            key={option}
            type="button"
            variant={isActive ? 'default' : 'outline'}
            size="xs"
            onClick={() => onSelect(option)}
            className="rounded-full px-3"
          >
            {t(`categories.${option}`)}
          </Button>
        );
      })}
    </div>
  );
}
