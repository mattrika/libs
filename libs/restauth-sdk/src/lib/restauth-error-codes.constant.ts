/**
 * RestAuth Error Code Dictionary
 *
 * Each error code is stable and uniquely identifies an error condition.
 * Synced with `restauth-server` (`RESTAUTH_ECODES_DICT`) so consumer
 * applications can map RestAuth errors reliably by code rather than fragile
 * message strings.
 *
 * Code Ranges:
 *   E1000–E1099  Authentication / Token
 *   E1100–E1199  User
 *   E1200–E1249  User Identifier
 *   E1250–E1299  User Password / Verification
 *   E1300–E1349  Project
 *   E1350–E1399  Group
 *   E1400–E1449  Organization
 *   E1450–E1499  Role
 *   E1500–E1549  Permission
 *   E1550–E1599  Membership
 *   E1600–E1649  Branch
 *   E1650–E1699  Zone
 *   E1700–E1749  Invite
 *   E1750–E1799  Secret Key
 *   E1800–E1849  Admin
 *   E9000–E9099  General / Infrastructure
 */

export const ErrorCode = {
    // ─── Authentication / Token ──────────────────────────────────────────────
    MISSING_X_PROJECT_ID_IN_HEADER: 'E1000',
    INVALID_PASSWORD: 'E1001',
    USER_BANNED: 'E1002',
    INVALID_REFRESH_TOKEN: 'E1003',
    USER_NOT_FOUND_INVALID_TOKEN: 'E1004',
    PROJECT_ID_MISMATCH: 'E1005',
    TOKEN_EXPIRED: 'E1006',
    UNAUTHORIZED: 'E1007',
    MISSING_API_KEY: 'E1008',
    INVALID_API_KEY: 'E1009',
    PROJECT_ID_NOT_FOUND: 'E1010',
    PROJECT_NOT_FOUND_AUTH: 'E1011',
    TOKEN_REVOKED: 'E1012',

    // ─── User ────────────────────────────────────────────────────────────────
    USER_NOT_FOUND: 'E1100',
    USER_ALREADY_EXISTS: 'E1101',
    USER_NOT_IN_MEMBERSHIP: 'E1102',
    INVALID_INVITE_TOKEN: 'E1103',
    SIGNUP_IDENTIFIER_MISMATCH: 'E1104',
    USERS_NOT_FOUND_IN_PROJECT: 'E1105',
    USER_ID_REQUIRED: 'E1106',

    // ─── User Registration Validation ────────────────────────────────────────
    PROJECT_ID_REQUIRED: 'E1110',
    IDENTIFIER_TYPE_REQUIRED: 'E1111',
    IDENTIFIER_REQUIRED: 'E1112',
    PASSWORD_REQUIRED: 'E1113',

    // ─── User Identifier ─────────────────────────────────────────────────────
    IDENTIFIER_ALREADY_IN_USE: 'E1200',
    IDENTIFIER_NOT_FOUND: 'E1201',

    // ─── User Password / Verification ────────────────────────────────────────
    PASSWORDS_DO_NOT_MATCH: 'E1250',
    PASSWORD_SAME_AS_CURRENT: 'E1251',
    INVALID_TOKEN: 'E1252',
    NO_VERIFICATION_TOKEN: 'E1260',
    INVALID_OR_EXPIRED_TOKEN: 'E1261',

    // ─── Project ─────────────────────────────────────────────────────────────
    PROJECT_NOT_FOUND: 'E1300',

    // ─── Group ───────────────────────────────────────────────────────────────
    GROUP_NOT_FOUND: 'E1350',
    GROUP_CANNOT_BE_UPDATED: 'E1351',
    GROUP_CANNOT_BE_DELETED: 'E1352',
    GROUP_ID_CANNOT_BE_UPDATED: 'E1353',
    GROUP_ID_MUST_BE_UNIQUE: 'E1354',
    GROUP_NAME_ALREADY_EXISTS: 'E1355',
    GROUP_ID_REQUIRED: 'E1356',

    // ─── Organization ────────────────────────────────────────────────────────
    ORGANIZATION_NOT_FOUND: 'E1400',
    CREATOR_NOT_FOUND: 'E1401',

    // ─── Role ────────────────────────────────────────────────────────────────
    ROLE_NOT_FOUND: 'E1450',
    ROLE_NAME_ALREADY_EXISTS: 'E1451',
    ROLE_COULD_NOT_BE_CREATED: 'E1452',
    ROLE_PROJECT_CONTEXT_REQUIRED: 'E1453',
    ROLE_CANNOT_BE_DELETED: 'E1454',
    ROLE_ID_REQUIRED: 'E1455',

    // ─── Permission ──────────────────────────────────────────────────────────
    PERMISSION_NOT_FOUND: 'E1500',
    PERMISSION_NAME_ALREADY_EXISTS: 'E1501',

    // ─── Membership ──────────────────────────────────────────────────────────
    MEMBERSHIP_NOT_FOUND: 'E1550',
    MEMBERSHIP_ALREADY_EXISTS: 'E1551',

    // ─── Branch ──────────────────────────────────────────────────────────────
    BRANCH_NOT_FOUND: 'E1600',

    // ─── Zone ────────────────────────────────────────────────────────────────
    ZONE_NOT_FOUND: 'E1650',

    // ─── Invite ──────────────────────────────────────────────────────────────
    INVITE_NOT_FOUND: 'E1700',

    // ─── Secret Key ──────────────────────────────────────────────────────────
    SECRET_KEY_NOT_FOUND: 'E1750',
    EXPIRED_API_KEY: 'E1755',

    // ─── Admin ───────────────────────────────────────────────────────────────
    ADMIN_INVALID_PASSWORD: 'E1800',

    // ─── General / Infrastructure ────────────────────────────────────────────
    SOMETHING_WENT_WRONG: 'E9000',
    VALIDATION_ERROR: 'E9001',
    UNEXPECTED_ERROR: 'E9002',
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

export const ErrorCodeDetails: Record<
    ErrorCode,
    { key: string; status: number; message: string; description: string }
> = {
    // ─── Authentication / Token ──────────────────────────────────────────────
    E1000: {
        key: 'MISSING_X_PROJECT_ID_IN_HEADER',
        status: 400,
        message: 'Missing X-PROJECT-ID in header',
        description:
            'The X-PROJECT-ID header is required to select the project.',
    },
    E1001: {
        key: 'INVALID_PASSWORD',
        status: 400,
        message: 'Invalid password. Please try again.',
        description: 'Password did not match on login.',
    },
    E1002: {
        key: 'USER_BANNED',
        status: 403,
        message: 'This user has been banned.',
        description: 'User is logging in but their account is banned.',
    },
    E1003: {
        key: 'INVALID_REFRESH_TOKEN',
        status: 400,
        message: 'Invalid or expired refresh token.',
        description: 'Refresh token is malformed or past expiry.',
    },
    E1004: {
        key: 'USER_NOT_FOUND_INVALID_TOKEN',
        status: 404,
        message: 'User not found for this token.',
        description:
            'Refresh token decoded but no matching membership/user exists.',
    },
    E1005: {
        key: 'PROJECT_ID_MISMATCH',
        status: 403,
        message: 'Project ID mismatch.',
        description:
            "X-PROJECT-ID header doesn't match the project embedded in the access token.",
    },
    E1006: {
        key: 'TOKEN_EXPIRED',
        status: 401,
        message: 'Token expired.',
        description: 'Admin JWT exp has passed.',
    },
    E1007: {
        key: 'UNAUTHORIZED',
        status: 403,
        message: 'Unauthorized.',
        description: "Caller's JWT sub isn't the admin.",
    },
    E1008: {
        key: 'MISSING_API_KEY',
        status: 401,
        message: 'Missing API key.',
        description: 'X-API-KEY header not sent.',
    },
    E1009: {
        key: 'INVALID_API_KEY',
        status: 401,
        message: 'Invalid API key.',
        description:
            "API key doesn't parse, or doesn't match any secret key on the project.",
    },
    E1010: {
        key: 'PROJECT_ID_NOT_FOUND',
        status: 401,
        message: 'Project ID not found.',
        description: 'X-PROJECT-ID header not sent.',
    },
    E1011: {
        key: 'PROJECT_NOT_FOUND_AUTH',
        status: 401,
        message: 'Project not found.',
        description: "X-PROJECT-ID doesn't match a real project.",
    },
    E1012: {
        key: 'TOKEN_REVOKED',
        status: 401,
        message: 'Token has been revoked.',
        description: 'The access token was revoked (e.g. logged out).',
    },

    // ─── User ────────────────────────────────────────────────────────────────
    E1100: {
        key: 'USER_NOT_FOUND',
        status: 400,
        message: 'User not found.',
        description:
            'Generic "no user matches" — used across login, password, identifier, and verify flows.',
    },
    E1101: {
        key: 'USER_ALREADY_EXISTS',
        status: 409,
        message: 'User already exists.',
        description:
            "Registering with an identifier that's already tied to a user.",
    },
    E1102: {
        key: 'USER_NOT_IN_MEMBERSHIP',
        status: 400,
        message: 'User is not part of any membership.',
        description:
            '/users/me called for a user with no default membership in this project.',
    },
    E1103: {
        key: 'INVALID_INVITE_TOKEN',
        status: 400,
        message: 'Invalid invite token.',
        description:
            'Invite token missing/expired/already used during invited signup.',
    },
    E1104: {
        key: 'SIGNUP_IDENTIFIER_MISMATCH',
        status: 400,
        message: 'Signup identifier does not match.',
        description:
            "Registration identifier doesn't match the invite's identifier.",
    },
    E1105: {
        key: 'USERS_NOT_FOUND_IN_PROJECT',
        status: 400,
        message: 'Some users not found or do not belong to this project.',
        description:
            "Bulk operation requested IDs that don't all resolve within the project.",
    },
    E1106: {
        key: 'USER_ID_REQUIRED',
        status: 400,
        message: 'User ID is required.',
        description: 'userId field is required for this operation.',
    },

    // ─── User Registration Validation ────────────────────────────────────────
    E1110: {
        key: 'PROJECT_ID_REQUIRED',
        status: 403,
        message: 'ProjectId is required.',
        description: 'Registration payload missing projectId.',
    },
    E1111: {
        key: 'IDENTIFIER_TYPE_REQUIRED',
        status: 403,
        message: 'IdentifierType is required.',
        description: 'Registration payload missing identifierType.',
    },
    E1112: {
        key: 'IDENTIFIER_REQUIRED',
        status: 403,
        message: 'Identifier is required.',
        description: 'Registration payload missing identifierValue.',
    },
    E1113: {
        key: 'PASSWORD_REQUIRED',
        status: 403,
        message: 'Password is required.',
        description: 'Registration payload missing password.',
    },

    // ─── User Identifier ─────────────────────────────────────────────────────
    E1200: {
        key: 'IDENTIFIER_ALREADY_IN_USE',
        status: 409,
        message: 'Identifier is already in use.',
        description:
            "Adding an identifier that's already registered to another user.",
    },
    E1201: {
        key: 'IDENTIFIER_NOT_FOUND',
        status: 400,
        message: 'Identifier not found.',
        description: "Deleting an identifier that doesn't exist for the user.",
    },

    // ─── User Password / Verification ────────────────────────────────────────
    E1250: {
        key: 'PASSWORDS_DO_NOT_MATCH',
        status: 400,
        message: 'Passwords do not match.',
        description: "Password + confirmation don't match on reset.",
    },
    E1251: {
        key: 'PASSWORD_SAME_AS_CURRENT',
        status: 400,
        message: 'New password cannot be the same as the current password.',
        description: 'Change-password called with an identical new password.',
    },
    E1252: {
        key: 'INVALID_TOKEN',
        status: 400,
        message: 'Invalid token.',
        description: 'The reset or verification token is invalid.',
    },
    E1260: {
        key: 'NO_VERIFICATION_TOKEN',
        status: 400,
        message: 'No verification token provided.',
        description: 'Verify called without a token param.',
    },
    E1261: {
        key: 'INVALID_OR_EXPIRED_TOKEN',
        status: 400,
        message: 'Invalid or expired token.',
        description:
            'Password-reset token, or verify token, failed to decode / expired.',
    },

    // ─── Project ─────────────────────────────────────────────────────────────
    E1300: {
        key: 'PROJECT_NOT_FOUND',
        status: 404,
        message: 'Project not found.',
        description: "Project ID doesn't resolve.",
    },

    // ─── Group ───────────────────────────────────────────────────────────────
    E1350: {
        key: 'GROUP_NOT_FOUND',
        status: 404,
        message: 'Group not found.',
        description: "Group ID doesn't resolve for the project.",
    },
    E1351: {
        key: 'GROUP_CANNOT_BE_UPDATED',
        status: 403,
        message: 'Group cannot be updated.',
        description: 'The group is a system group and cannot be updated.',
    },
    E1352: {
        key: 'GROUP_CANNOT_BE_DELETED',
        status: 403,
        message: 'Group cannot be deleted.',
        description: 'The group is a system group and cannot be deleted.',
    },
    E1353: {
        key: 'GROUP_ID_CANNOT_BE_UPDATED',
        status: 403,
        message: 'Group ID cannot be updated.',
        description: 'The group ID is locked and cannot be changed.',
    },
    E1354: {
        key: 'GROUP_ID_MUST_BE_UNIQUE',
        status: 422,
        message: 'ID must be unique.',
        description: 'The new group ID is already taken; IDs must be unique.',
    },
    E1355: {
        key: 'GROUP_NAME_ALREADY_EXISTS',
        status: 409,
        message: 'Group with this name already exists.',
        description:
            'A group with the same name already exists in this project.',
    },
    E1356: {
        key: 'GROUP_ID_REQUIRED',
        status: 400,
        message: 'Group ID is required.',
        description: 'groupId field is required for group operations.',
    },

    // ─── Organization ────────────────────────────────────────────────────────
    E1400: {
        key: 'ORGANIZATION_NOT_FOUND',
        status: 404,
        message: 'Organization not found.',
        description: "Organization ID doesn't resolve for the project.",
    },
    E1401: {
        key: 'CREATOR_NOT_FOUND',
        status: 404,
        message: 'Creator not found.',
        description: "Organization's creatorId doesn't resolve to a user.",
    },

    // ─── Role ────────────────────────────────────────────────────────────────
    E1450: {
        key: 'ROLE_NOT_FOUND',
        status: 404,
        message: 'Role not found.',
        description: "Role ID doesn't resolve for the project.",
    },
    E1451: {
        key: 'ROLE_NAME_ALREADY_EXISTS',
        status: 409,
        message: 'Role with this name already exists.',
        description:
            'A role with the same name already exists in this project.',
    },
    E1452: {
        key: 'ROLE_COULD_NOT_BE_CREATED',
        status: 400,
        message: 'Role could not be created.',
        description:
            'The role could not be created due to a conflict or constraint.',
    },
    E1453: {
        key: 'ROLE_PROJECT_CONTEXT_REQUIRED',
        status: 403,
        message: 'Project context is required to modify Role ID.',
        description: 'A project context is required when modifying a role ID.',
    },
    E1454: {
        key: 'ROLE_CANNOT_BE_DELETED',
        status: 403,
        message: 'Role cannot be deleted.',
        description: 'The role is still in use and cannot be deleted.',
    },
    E1455: {
        key: 'ROLE_ID_REQUIRED',
        status: 400,
        message: 'Role ID is required.',
        description: 'roleId field is required for role operations.',
    },

    // ─── Permission ──────────────────────────────────────────────────────────
    E1500: {
        key: 'PERMISSION_NOT_FOUND',
        status: 404,
        message: 'Permission not found.',
        description: "Permission ID doesn't resolve for the project.",
    },
    E1501: {
        key: 'PERMISSION_NAME_ALREADY_EXISTS',
        status: 409,
        message: 'Permission with this name already exists.',
        description:
            'A permission with the same name already exists in this project.',
    },

    // ─── Membership ──────────────────────────────────────────────────────────
    E1550: {
        key: 'MEMBERSHIP_NOT_FOUND',
        status: 404,
        message: 'Membership not found.',
        description: "Membership ID/lookup doesn't resolve.",
    },
    E1551: {
        key: 'MEMBERSHIP_ALREADY_EXISTS',
        status: 409,
        message: 'Membership already exists.',
        description:
            'A membership already exists for this user in this group/organization.',
    },

    // ─── Branch ──────────────────────────────────────────────────────────────
    E1600: {
        key: 'BRANCH_NOT_FOUND',
        status: 404,
        message: 'Branch not found.',
        description: "Branch ID doesn't resolve for the project.",
    },

    // ─── Zone ────────────────────────────────────────────────────────────────
    E1650: {
        key: 'ZONE_NOT_FOUND',
        status: 404,
        message: 'Zone not found.',
        description: "Zone ID doesn't resolve for the project.",
    },

    // ─── Invite ──────────────────────────────────────────────────────────────
    E1700: {
        key: 'INVITE_NOT_FOUND',
        status: 404,
        message: 'Invite not found.',
        description: "Invite ID doesn't resolve for the project.",
    },

    // ─── Secret Key ──────────────────────────────────────────────────────────
    E1750: {
        key: 'SECRET_KEY_NOT_FOUND',
        status: 404,
        message: 'Secret key not found.',
        description: "Secret key ID doesn't resolve for the project.",
    },
    E1755: {
        key: 'EXPIRED_API_KEY',
        status: 401,
        message: 'The provided API key has expired',
        description: 'The API key matched but is past its expiresAt.',
    },

    // ─── Admin ───────────────────────────────────────────────────────────────
    E1800: {
        key: 'ADMIN_INVALID_PASSWORD',
        status: 401,
        message: 'Invalid admin password.',
        description: 'Wrong ADMIN_PASSWORD on admin login.',
    },

    // ─── General / Infrastructure ────────────────────────────────────────────
    E9000: {
        key: 'SOMETHING_WENT_WRONG',
        status: 500,
        message: 'Something went wrong.',
        description: 'A generic server-side error occurred.',
    },
    E9001: {
        key: 'VALIDATION_ERROR',
        status: 422,
        message: 'Validation failed.',
        description: 'Request body/query/params failed schema validation.',
    },
    E9002: {
        key: 'UNEXPECTED_ERROR',
        status: 500,
        message: 'An unexpected error occurred.',
        description: 'An unexpected internal error occurred.',
    },
}
