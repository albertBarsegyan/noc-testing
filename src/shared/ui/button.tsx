import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'default' | 'secondary' | 'outline' | 'ghost'

const variantClass: Record<ButtonVariant, string> = {
  default: 'button button-primary',
  secondary: 'button button-dark',
  outline: 'button button-light',
  ghost: 'button button-quiet',
}

/** Small shadcn-style shared button primitive with app-level variants. */
export function Button({ variant = 'default', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button className={`${variantClass[variant]} ${className}`.trim()} {...props} />
}
