import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined'
import type { InputHTMLAttributes } from 'react'
import './SearchInput.css'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  wrapperClassName?: string
}

export function SearchInput({ className = '', wrapperClassName = '', ...props }: Props) {
  return (
    <div className={`search-input ${wrapperClassName}`.trim()}>
      <SearchOutlinedIcon aria-hidden='true' className='search-input__icon' fontSize='small' />
      <input {...props} type='search' className={`search-input__field ${className}`.trim()} />
    </div>
  )
}
