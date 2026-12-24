/**
 * Free Family Tree Maker — Stable ID Generators
 *
 * Generates unique, name-independent IDs for family members and relationships.
 */

let fallbackCounter = 0;

function nextId(prefix: string): string {
  if (
    typeof globalThis !== "undefined" &&
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return `${prefix}_${globalThis.crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${fallbackCounter.toString(36)}`;
}

export function createMemberId(): string {
  return nextId("mem");
}

export function createRelationshipId(): string {
  return nextId("rel");
}
