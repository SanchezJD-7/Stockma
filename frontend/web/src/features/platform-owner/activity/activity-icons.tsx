import type { ReactNode } from 'react'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined'
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined'
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined'
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined'
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined'

const ACTIVITY_ICONS: Record<string, ReactNode> = {
  person_add: <PersonAddOutlinedIcon />,
  person: <PersonOutlinedIcon />,
  person_off: <PersonOffOutlinedIcon />,
  manage_accounts: <ManageAccountsOutlinedIcon />,
  event_note: <EventNoteOutlinedIcon />,
  history: <HistoryOutlinedIcon />,
}

export function activityIcon(name: string) {
  return ACTIVITY_ICONS[name] ?? <EventNoteOutlinedIcon />
}
