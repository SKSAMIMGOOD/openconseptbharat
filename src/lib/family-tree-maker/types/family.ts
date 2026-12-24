/**
 * Free Family Tree Maker — Family Member & Relationship Data Model
 *
 * Pure, strongly-typed genealogy graph model:
 * - Uses stable unique member IDs (never member names as identifiers).
 * - Decouples relationship data from visual node positions, document language,
 *   and template selection.
 * - Supports parent-child, spouse, multiple children, multiple generations,
 *   multiple spouses, biological/adoptive/unspecified relationships, and
 *   custom relationship labels.
 * - Does NOT automatically assume the starting ancestor is deceased.
 * - Does NOT infer legal heir status or inheritance entitlement.
 */

export type MemberId = string;
export type RelationshipId = string;

export type MemberGender = "male" | "female" | "other" | "unspecified";

export type LivingStatus = "living" | "deceased" | "unknown";

export type ParentChildNature = "biological" | "adoptive" | "step" | "guardian" | "unspecified";

export type SpouseRelationshipStatus =
  | "married"
  | "divorced"
  | "widowed"
  | "separated"
  | "unspecified";

export interface MemberDisplayPreferences {
  /** Optional override to emphasize or highlight this member in formal charts */
  highlightAsRoot?: boolean;
  /** Whether to show date/age details for this member when globally enabled */
  showDates?: boolean;
  /** Whether to show address for this member when globally enabled */
  showAddress?: boolean;
}

/**
 * Represents a single person in the family genealogy record.
 * All text fields accept arbitrary Unicode and mixed-language input without
 * automatic translation or transliteration.
 */
export interface FamilyMember {
  readonly id: MemberId;
  fullName: string;
  gender?: MemberGender;
  livingStatus: LivingStatus;
  dateOfBirth?: string;
  dateOfDeath?: string;
  age?: string;
  address?: string;
  remarks?: string;
  displayPreferences?: MemberDisplayPreferences;
}

/**
 * Directed parent -> child relationship edge.
 * Supports multiple parents (e.g. biological + adoptive) and multiple children.
 */
export interface ParentChildRelationship {
  readonly id: RelationshipId;
  readonly kind: "parent-child";
  readonly parentId: MemberId;
  readonly childId: MemberId;
  nature: ParentChildNature;
  /** Optional user-provided custom label (kept separate from i18n keys) */
  customLabel?: string;
  /** Optional ordering hint among siblings */
  orderIndex?: number;
}

/**
 * Undirected spouse/partner relationship edge.
 * Supports multiple spouses (sequential or concurrent) via distinct edges.
 */
export interface SpouseRelationship {
  readonly id: RelationshipId;
  readonly kind: "spouse";
  readonly memberAId: MemberId;
  readonly memberBId: MemberId;
  status: SpouseRelationshipStatus;
  customLabel?: string;
  orderIndex?: number;
}

/**
 * Generic/unspecified or custom relationship edge when exact parent-child or
 * spouse semantics are not yet known or do not fit standard categories.
 */
export interface OtherRelationship {
  readonly id: RelationshipId;
  readonly kind: "unspecified";
  readonly fromMemberId: MemberId;
  readonly toMemberId: MemberId;
  customLabel?: string;
}

export type FamilyRelationship =
  | ParentChildRelationship
  | SpouseRelationship
  | OtherRelationship;

/**
 * Authoritative genealogy dataset.
 * Completely independent of visual layout coordinates, language, and templates.
 */
export interface FamilyTreeData {
  readonly schemaVersion: 1;
  /** Optional reference member from whose perspective relative labels may be computed */
  rootMemberId: MemberId | null;
  members: FamilyMember[];
  relationships: FamilyRelationship[];
}
