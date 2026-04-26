import { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) { return <div className={cn('rounded-lg border bg-card p-4 shadow-sm', className)} {...props} />; }
