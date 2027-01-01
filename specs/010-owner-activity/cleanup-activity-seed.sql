-- Cleanup seed temporal SDD 010-owner-activity
DELETE FROM platform_activity_events
WHERE tenant_id = 'fd49bddc-b5ef-41ff-af29-344650ee0465'
  AND occurred_at >= '2026-10-01T00:00:00Z'
  AND occurred_at <  '2027-01-01T00:00:00Z'
  AND action IN (
    'Usuario registrado',
    'Usuario habilitado',
    'Usuario deshabilitado',
    'Rol de usuario actualizado'
  )
  AND detail IN (
    'Se registró el usuario maria.gomez@stockma.local.',
    'Se registró el usuario carlos.ruiz@stockma.local.',
    'Se registró el usuario ana.torres@stockma.local.',
    'Se registró el usuario lucia.mendez@stockma.local.',
    'Se registró el usuario pedro.sanchez@stockma.local.',
    'Se registró el usuario sofia.ramirez@stockma.local.',
    'Se registró el usuario diego.marin@stockma.local.',
    'Se registró el usuario valentina.cruz@stockma.local.',
    'Se registró el usuario jorge.herrera@stockma.local.',
    'Se registró el usuario paula.mendez@stockma.local.',
    'Se registró el usuario camila.rios@stockma.local.',
    'Se registró el usuario andres.pena@stockma.local.',
    'Se actualizó el rol de un usuario a TenantAdmin.',
    'Se actualizó el rol de un usuario a Member.',
    'Se habilitó el acceso de un usuario del tenant.',
    'Se deshabilitó el acceso de un usuario del tenant.'
  );