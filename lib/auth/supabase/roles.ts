import type { SupabaseAccount } from './types'

export function isAdminRole(role: SupabaseAccount['role']) {
  return role === 'admin' || role === 'super_admin'
}

export function isSuperUser(account: SupabaseAccount) {
  return account.role === 'super_admin' && account.assuranceLevel === 'aal2'
}
