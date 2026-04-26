import { Slot } from '@radix-ui/react-slot';
import { ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; variant?: 'default'|'outline'|'ghost' };
export function Button({ asChild, variant='default', className, ...props }: Props) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn('inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium', variant==='default'&&'bg-primary text-primary-foreground', variant==='outline'&&'border bg-card', variant==='ghost'&&'hover:bg-muted', className)} {...props} />;
}
