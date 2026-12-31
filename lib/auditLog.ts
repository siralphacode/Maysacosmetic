// Audit authority is the Worker/D1 API. Browser events are never an audit trail.
export interface AuditLogEntry {
  id: string;
  actorId?: string;
  actorEmail?: string;
  actorName?: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  createdAt: string;
}
export const getAuditLog = (): AuditLogEntry[] => [];
export const logAudit = (_entry: unknown) => {};
