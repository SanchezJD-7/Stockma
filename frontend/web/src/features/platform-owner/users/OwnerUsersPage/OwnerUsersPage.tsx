import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined'
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined'
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined'
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined'
import {
  PaginationIconButton,
  PaginationNumberButton,
} from '../../../../styles/components/buttons.styles'
import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { UserCard } from '../components/UserCard'
import { UserStatusHistoryModal } from '../components/UserStatusHistoryModal'
import { useOwnerUsersPage } from '../hooks/useOwnerUsersPage'
import './OwnerUsersPage.css'

export function OwnerUsersPage() {
  const {
    tenantOptions,
    tenantSearch,
    setTenantSearch,
    selectedTenantId,
    selectTenant,
    userSearch,
    setUserSearch,
    setPage,
    users,
    selectedUser,
    setSelectedUser,
  } = useOwnerUsersPage()

  const [tenantOpen, setTenantOpen] = useState(false)
  const tenantRef = useRef<HTMLDivElement | null>(null)
  const selectedTenant = tenantOptions.find((tenant) => tenant.id === selectedTenantId)

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!tenantRef.current?.contains(event.target as Node)) setTenantOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [])

  return (
    <section className='owner-users'>
      <PageHeader
        title='Usuarios y roles'
        subtitle='Consulta y filtra los usuarios asignados a cada tenant y revisa su rol y estado.'
      />

      <div className='owner-users__panel'>
        <div className='owner-users__panel-head'>
          <h2 className='owner-users__panel-title'>
            <GroupOutlinedIcon aria-hidden='true' />
            Usuarios del tenant
          </h2>

          <div className='owner-users__tenant-select' ref={tenantRef}>
            <button
              type='button'
              className={`owner-users__tenant-trigger${tenantOpen ? ' is-open' : ''}`}
              aria-haspopup='listbox'
              aria-expanded={tenantOpen}
              onClick={() => setTenantOpen((open) => !open)}
            >
              <span className='owner-users__tenant-trigger-value'>
                {selectedTenant?.name ?? 'Seleccionar tenant'}
              </span>
              <ExpandMoreOutlinedIcon aria-hidden='true' font-size='small' />
            </button>

            {tenantOpen ? (
              <div className='owner-users__tenant-menu' role='listbox'>
                <div className='owner-users__tenant-menu-search'>
                  <input
                    type='text'
                    value={tenantSearch}
                    onChange={(event) => setTenantSearch(event.target.value)}
                    placeholder='Buscar tenant'
                    aria-label='Buscar tenant'
                  />
                </div>
                <div className='owner-users__tenant-options'>
                  {tenantOptions.length === 0 ? (
                    <div className='owner-users__tenant-empty'>No se encontraron tenants</div>
                  ) : (
                    tenantOptions.map((tenant) => (
                      <button
                        type='button'
                        key={tenant.id}
                        role='option'
                        aria-selected={tenant.id === selectedTenantId}
                        className={`owner-users__tenant-option${tenant.id === selectedTenantId ? ' is-selected' : ''}`}
                        onClick={() => {
                          selectTenant(tenant.id)
                          setTenantOpen(false)
                        }}
                      >
                        {tenant.name}
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className='owner-users__toolbar'>
          <div className='owner-users__search-wrap'>
            <SearchOutlinedIcon aria-hidden='true' className='owner-users__search-icon' />
            <input
              className='owner-users__search-input'
              type='search'
              placeholder='Buscar por nombre o correo'
              value={userSearch}
              onChange={(event) => {
                setUserSearch(event.target.value)
              }}
              aria-label='Buscar usuario por nombre o correo'
              autoComplete='off'
            />
          </div>
        </div>

        <div id='users-cards-wrap'>
          {users.items.length === 0 ? (
            <div className='owner-users__empty'>No se encontraron usuarios para este tenant</div>
          ) : (
            <div className='owner-users__cards'>
              {users.items.map((user) => (
                <UserCard key={user.id} user={user} onHistory={setSelectedUser} />
              ))}
            </div>
          )}
        </div>

        <div id='users-pagination-wrap'>
          {users.pagination.totalPages > 1 ? (
            <div className='data-table__pagination owner-users__pagination'>
              <div className='data-table__page-btns'>
                <PaginationIconButton
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={users.pagination.page <= 1}
                  aria-label='Página anterior'
                >
                  <ChevronLeftOutlinedIcon aria-hidden='true' className='data-table__page-icon' />
                </PaginationIconButton>
                {Array.from({ length: users.pagination.totalPages }, (_, i) => i + 1).map(
                  (pageNumber) => (
                    <PaginationNumberButton
                      key={pageNumber}
                      data-active={pageNumber === users.pagination.page}
                      onClick={() => setPage(pageNumber)}
                    >
                      {pageNumber}
                    </PaginationNumberButton>
                  ),
                )}
                <PaginationIconButton
                  onClick={() =>
                    setPage((current) => Math.min(users.pagination.totalPages, current + 1))
                  }
                  disabled={users.pagination.page >= users.pagination.totalPages}
                  aria-label='Página siguiente'
                >
                  <ChevronRightOutlinedIcon aria-hidden='true' className='data-table__page-icon' />
                </PaginationIconButton>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {selectedUser ? (
        <UserStatusHistoryModal user={selectedUser} onClose={() => setSelectedUser(null)} />
      ) : null}
    </section>
  )
}
