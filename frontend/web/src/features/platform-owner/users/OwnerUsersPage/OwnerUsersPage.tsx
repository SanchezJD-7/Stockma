import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined'
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined'
import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../../../../shared/components/PageHeader/PageHeader'
import { DataTable } from '../../../../shared/components/DataTable/DataTable'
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
    loadingUsers,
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
        <DataTable
          title='Usuarios del tenant'
          icon={<GroupOutlinedIcon aria-hidden='true' />}
          loading={loadingUsers}
          action={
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
                <ExpandMoreOutlinedIcon aria-hidden='true' fontSize='small' />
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
          }
          toolbar={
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
          }
          rows={users.items}
          rowKey={(user) => user.id}
          emptyMessage='No se encontraron usuarios para este tenant'
          pagination={{
            page: users.pagination.page,
            totalPages: users.pagination.totalPages,
            onPageChange: setPage,
          }}
          renderRow={(user) => <UserCard user={user} onHistory={setSelectedUser} />}
        />
      </div>

      {selectedUser ? (
        <UserStatusHistoryModal user={selectedUser} onClose={() => setSelectedUser(null)} />
      ) : null}
    </section>
  )
}
