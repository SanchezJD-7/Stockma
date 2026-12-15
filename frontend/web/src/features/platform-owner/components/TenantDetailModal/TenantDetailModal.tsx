import type { ReactNode } from 'react'
import type { TenantStatus } from '../../api/platform-service'
import { formatLongDate, formatLongDateTime } from '../../../../shared/utils/date'
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined'
import { ActionButton, IconButton } from '../../../../styles/components/buttons.styles'
import './TenantDetailModal.css'

export type TenantDetail = {
  name: string
  status: TenantStatus
  plan?: string | null
  businessType?: string | null
  details: {
    city?: string | null
    contactPhone?: string | null
    adminName?: string | null
    adminEmail?: string | null
    usersCount?: number | null
    generatedRevenue?: number | null
    createdAt?: string | null
    updatedAt?: string | null
    lastActivityAt?: string | null
  }
}

type Props = {
  tenant: TenantDetail
  onClose: () => void
  showActions?: boolean
}

type InfoField = {
  label: string
  value: ReactNode
  className?: string
  valueClassName?: string
}

const EMPTY = '--'

function textOrDash(value?: string | null) {
  const normalized = value?.trim()
  return normalized ? normalized : EMPTY
}

function statusLabel(status: TenantStatus) {
  if (status === 'Active') return 'Activo'
  if (status === 'Trial') return 'En prueba'
  return 'Suspendido'
}

function formatCop(value: number) {
  return `$ ${Number(value || 0).toLocaleString('es-CO')} COP`
}

function formatUsdFromCop(value: number) {
  const usd = Number(value || 0) / 3490.6
  return `US$ ${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
}

function Field({ label, value, className, valueClassName }: InfoField) {
  return (
    <div className={className ?? 'tenant-detail-modal__info-item'}>
      <div className='k'>{label}</div>
      <div className={valueClassName ?? 'v'}>{value}</div>
    </div>
  )
}

export function TenantDetailModal({ tenant, onClose, showActions = false }: Props) {
  const businessType = textOrDash(tenant.businessType)
  const details = tenant.details
  const city = textOrDash(details.city)
  const revenue = details.generatedRevenue ?? 0

  const organizationFields: InfoField[] = [
    { label: 'Ciudad / Sede principal', value: city },
    {
      label: 'Teléfono de contacto',
      value: textOrDash(details.contactPhone),
      className: 'tenant-detail-modal__info-item tenant-detail-modal__info-item--right',
    },
    {
      label: 'Administrador',
      className: 'tenant-detail-modal__info-item tenant-detail-modal__info-item--centered',
      value: (
        <>
          {textOrDash(details.adminName)} <span className='tenant-detail-modal__muted'>·</span>{' '}
          {textOrDash(details.adminEmail)}
        </>
      ),
    },
  ]

  const cycleFields: InfoField[] = [
    { label: 'Fecha de creación', value: formatLongDate(details.createdAt) },
    {
      label: 'Última actividad',
      value: formatLongDateTime(details.lastActivityAt),
      className: 'tenant-detail-modal__info-item tenant-detail-modal__info-item--right',
    },
  ]

  const planFields: InfoField[] = [
    {
      label: 'Plan actual',
      value: textOrDash(tenant.plan),
      valueClassName: 'v tenant-detail-modal__plan-value',
    },
    {
      label: 'Usuarios',
      value: details.usersCount ?? EMPTY,
      className: 'tenant-detail-modal__info-item tenant-detail-modal__info-item--right',
      valueClassName: 'v tenant-detail-modal__metric',
    },
    {
      label: 'Ingresos generados',
      className:
        'tenant-detail-modal__info-item tenant-detail-modal__info-item--centered tenant-detail-modal__plan-revenue',
      value: (
        <>
          <div className='tenant-detail-modal__revenue-value'>{formatCop(revenue)}</div>
          <div className='tenant-detail-modal__revenue-sub'>{formatUsdFromCop(revenue)}</div>
        </>
      ),
    },
  ]

  return (
    <div
      className='tenant-detail-modal__backdrop'
      role='dialog'
      aria-modal='true'
      aria-label='Detalle de tenant'
    >
      <div className='tenant-detail-modal'>
        <div className='tenant-detail-modal__head'>
          <div className='tenant-detail-modal__head-main'>
            <div className='tenant-detail-modal__title-row'>
              <h3 className='tenant-detail-modal__title'>{tenant.name}</h3>
              <span className='tenant-detail-modal__status'>
                <span
                  className={`tenant-detail-modal__status-dot tenant-detail-modal__status-dot--${tenant.status.toLowerCase()}`}
                  aria-hidden='true'
                ></span>
                <span>{statusLabel(tenant.status)}</span>
              </span>
            </div>
            <p className='tenant-detail-modal__sub'>
              {businessType}
              {city === EMPTY ? '' : ` · ${city}`}
            </p>
          </div>
          <div className='tenant-detail-modal__head-actions'>
            <IconButton type='button' onClick={onClose} aria-label='Cerrar'>
              <CloseOutlinedIcon aria-hidden='true' fontSize='small' />
            </IconButton>
          </div>
        </div>

        <div className='tenant-detail-modal__body'>
          <section className='tenant-detail-modal__section'>
            <div className='tenant-detail-modal__section-title'>Organización y acceso</div>
            <div className='tenant-detail-modal__info-grid'>
              {organizationFields.map((field) => (
                <Field key={field.label} {...field} />
              ))}
            </div>
          </section>

          <section className='tenant-detail-modal__section'>
            <div className='tenant-detail-modal__section-title'>Ciclo del cliente</div>
            <div className='tenant-detail-modal__info-grid'>
              {cycleFields.map((field) => (
                <Field key={field.label} {...field} />
              ))}
            </div>
          </section>

          <section className='tenant-detail-modal__section'>
            <div className='tenant-detail-modal__section-title'>Plan y capacidad</div>
            <div className='tenant-detail-modal__info-grid tenant-detail-modal__plan-grid'>
              {planFields.map((field) => (
                <Field key={field.label} {...field} />
              ))}
            </div>
          </section>
        </div>

        {showActions ? (
          tenant.status === 'Suspended' ? (
            <div className='tenant-detail-modal__footer tenant-detail-modal__actions-footer tenant-detail-modal__actions-footer--col'>
              <div className='tenant-detail-modal__actions-stack'>
                <ActionButton type='button' $tone='positive'>
                  Extender plazo de pago 3 días más
                </ActionButton>
                <div className='tenant-detail-modal__actions-row'>
                  <ActionButton type='button' $tone='warning'>
                    Cancelar acceso
                  </ActionButton>
                  <ActionButton type='button' $tone='danger'>
                    Cancelar acceso y dar de baja
                  </ActionButton>
                </div>
              </div>
            </div>
          ) : (
            <div className='tenant-detail-modal__footer tenant-detail-modal__actions-footer'>
              <ActionButton type='button' $tone='danger'>
                Dar de baja al tenant
              </ActionButton>
            </div>
          )
        ) : null}
      </div>
    </div>
  )
}
