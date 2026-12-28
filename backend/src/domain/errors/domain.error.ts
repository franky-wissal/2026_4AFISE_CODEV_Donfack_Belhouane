/** Broken business rule. The presentation layer maps it to an HTTP status. */
export class DomainError extends Error {}

/** A value of the entity is not allowed (HTTP 400). */
export class DomainValidationError extends DomainError {}

/** The action is not possible in the current state (HTTP 409). */
export class DomainConflictError extends DomainError {}
