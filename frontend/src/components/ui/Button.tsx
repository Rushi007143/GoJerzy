import { Link, type LinkProps } from 'react-router-dom'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'outline-light' | 'whatsapp' | 'ghost'
type Size = 'md' | 'lg' | 'sm'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-extrabold tracking-[-0.01em] transition-[background-color,color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-55 select-none'

const variants: Record<ButtonVariant, string> = {
  // Orange with navy text: the accessible pairing (5.4:1)
  primary: 'bg-sunset-500 text-navy-950 hover:bg-sunset-400 shadow-[0_6px_18px_-8px_rgb(242_113_28/0.8)]',
  secondary: 'bg-navy-900 text-white hover:bg-navy-800',
  outline: 'border-2 border-navy-900/15 bg-white text-navy-900 hover:border-navy-900/40',
  'outline-light': 'border-2 border-white/50 text-white hover:border-white hover:bg-white/10',
  whatsapp: 'bg-whatsapp text-white hover:bg-[#0f7a6e]',
  ghost: 'text-navy-900 hover:bg-navy-900/5',
}

const sizes: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-12 px-6 text-base',
  lg: 'h-14 px-7 text-[1.0625rem]',
}

export const buttonClass = (variant: ButtonVariant = 'primary', size: Size = 'md', className?: string) => cn(base, variants[variant], sizes[size], className)

interface CommonProps {
  variant?: ButtonVariant
  size?: Size
  icon?: ReactNode
  children: ReactNode
}

export function Button({ variant, size, icon, children, className, type = 'button', ...rest }: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  )
}

export function ButtonLink({ variant, size, icon, children, className, ...rest }: CommonProps & LinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}

export function ButtonAnchor({ variant, size, icon, children, className, ...rest }: CommonProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </a>
  )
}
