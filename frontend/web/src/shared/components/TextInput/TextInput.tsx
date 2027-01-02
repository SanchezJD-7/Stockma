import type { InputHTMLAttributes } from 'react'
import './TextInput.css'

type Props = InputHTMLAttributes<HTMLInputElement>

export function TextInput({ className = '', ...props }: Props) {
  return <input {...props} className={`text-input ${className}`.trim()} />
}
