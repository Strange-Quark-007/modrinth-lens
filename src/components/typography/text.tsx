import { cn } from 'cn';

type TextVariants = 'inlineCode' | 'lead' | 'large' | 'base' | 'small' | 'inherit';

type TextProps = React.HTMLAttributes<HTMLElement> & {
  as?: React.ElementType;
  variant?: TextVariants;
  muted?: boolean;
  children: React.ReactNode;
};

export function Text({ as, variant = 'base', muted = false, className, children, ...props }: TextProps) {
  let Component: React.ElementType = as ?? 'div';
  let baseClass = '';

  switch (variant) {
    case 'inlineCode':
      Component = as ?? 'code';
      baseClass = 'relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold';
      break;
    case 'lead':
      Component = as ?? 'p';
      baseClass = 'text-xl text-muted-foreground';
      break;
    case 'large':
      baseClass = 'text-lg font-semibold';
      break;
    case 'base':
      baseClass = 'text-base font-medium';
      break;
    case 'small':
      Component = as ?? 'small';
      baseClass = 'text-sm leading-none font-normal';
      break;
    case 'inherit':
      Component = as ?? 'span';
      break;
  }

  const mutedClass = muted ? 'text-muted-foreground' : '';

  return (
    <Component className={cn(baseClass, mutedClass, className)} {...props}>
      {children}
    </Component>
  );
}
