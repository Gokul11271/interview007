export enum Role {
  SUPERADMIN = "superadmin",
  ORG_ADMIN = "orgAdmin",
  USER = "user",
}

export enum Permission {
  // Organization permissions
  CREATE_ORGANIZATION = "create_organization",
  VIEW_ALL_ORGANIZATIONS = "view_all_organizations",
  UPDATE_ORGANIZATION = "update_organization",
  DELETE_ORGANIZATION = "delete_organization",

  // User management permissions
  CREATE_USER = "create_user",
  VIEW_ORGANIZATION_USERS = "view_organization_users",
  UPDATE_USER = "update_user",
  DELETE_USER = "delete_user",

  // Document permissions
  UPLOAD_DOCUMENT = "upload_document",
  VIEW_ORGANIZATION_DOCUMENTS = "view_organization_documents",
  DOWNLOAD_DOCUMENT = "download_document",
  DELETE_DOCUMENT = "delete_document",
  DELETE_ANY_DOCUMENT = "delete_any_document",
}

// Role-based permissions mapping
const rolePermissions: Record<Role, Permission[]> = {
  [Role.SUPERADMIN]: [
    // All permissions
    Permission.CREATE_ORGANIZATION,
    Permission.VIEW_ALL_ORGANIZATIONS,
    Permission.UPDATE_ORGANIZATION,
    Permission.DELETE_ORGANIZATION,
    Permission.CREATE_USER,
    Permission.VIEW_ORGANIZATION_USERS,
    Permission.UPDATE_USER,
    Permission.DELETE_USER,
    Permission.UPLOAD_DOCUMENT,
    Permission.VIEW_ORGANIZATION_DOCUMENTS,
    Permission.DOWNLOAD_DOCUMENT,
    Permission.DELETE_DOCUMENT,
    Permission.DELETE_ANY_DOCUMENT,
  ],
  [Role.ORG_ADMIN]: [
    Permission.UPDATE_ORGANIZATION,
    Permission.CREATE_USER,
    Permission.VIEW_ORGANIZATION_USERS,
    Permission.UPDATE_USER,
    Permission.DELETE_USER,
    Permission.UPLOAD_DOCUMENT,
    Permission.VIEW_ORGANIZATION_DOCUMENTS,
    Permission.DOWNLOAD_DOCUMENT,
    Permission.DELETE_DOCUMENT,
    Permission.DELETE_ANY_DOCUMENT,
  ],
  [Role.USER]: [
    Permission.UPLOAD_DOCUMENT,
    Permission.VIEW_ORGANIZATION_DOCUMENTS,
    Permission.DOWNLOAD_DOCUMENT,
    Permission.DELETE_DOCUMENT, // Only own documents
  ],
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) || false
}

export function checkPermission(userRole: string, permission: Permission): boolean {
  const role = userRole as Role
  return hasPermission(role, permission)
}

export class PermissionError extends Error {
  constructor(message = "Insufficient permissions") {
    super(message)
    this.name = "PermissionError"
  }
}

export function requirePermission(userRole: string, permission: Permission): void {
  if (!checkPermission(userRole, permission)) {
    throw new PermissionError(`Permission denied: ${permission}`)
  }
}
