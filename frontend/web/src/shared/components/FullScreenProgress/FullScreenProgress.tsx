import LinearProgress from '@mui/material/LinearProgress'
import './FullScreenProgress.css'

type Props = {
  label?: string
}

export function FullScreenProgress({ label = 'Cargando' }: Props) {
  return (
    <div className='full-screen-progress' role='status' aria-label={label}>
      <div className='full-screen-progress__bar'>
        <LinearProgress color='inherit' />
      </div>
    </div>
  )
}
