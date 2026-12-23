import { isJSONValue } from 'es-toolkit'
import type { JSONValue } from 'es-toolkit/types'

/**
 * Supported parsing types for environment variables.
 */
export type EnvVarType = 'string' | 'number' | 'boolean' | 'url' | 'json'

/**
 * Validation options for a single environment variable.
 *
 * - `type`: How the raw string is parsed. Defaults to `'string'`.
 * - `default`: Value used when the variable is missing from `process.env`.
 * - `rule`: Custom validator. Throwing or returning `false` fails validation.
 */
export type EnvVarConfig =
    | {
          /** Parse the value as a string. This is the default. */
          type?: 'string'
          default?: string
          rule?: (value: string) => boolean | void
      }
    | {
          /**
           * Parse the value as a finite number.
           * A string default is parsed as a number.
           */
          type: 'number'
          default?: number | string
          rule?: (value: number) => boolean | void
      }
    | {
          /**
           * Parse the value as a boolean.
           * Accepts `true`/`false` and `1`/`0` (case-insensitive).
           * A string default is parsed as a boolean.
           */
          type: 'boolean'
          default?: boolean | string
          rule?: (value: boolean) => boolean | void
      }
    | {
          /**
           * Parse the value as a URL and return a `URL` instance.
           * A string default is parsed and validated as a URL.
           */
          type: 'url'
          default?: URL | string
          rule?: (value: URL) => boolean | void
      }
    | {
          /**
           * Parse the value as JSON.
           * A string default is parsed as JSON; other defaults must be
           * JSON-serializable.
           */
          type: 'json'
          default?: JSONValue
          rule?: (value: JSONValue) => boolean | void
      }

export type EnvConfig = Record<string, EnvVarConfig>

/**
 * Source of raw environment values. `process.env` is assignable to this type.
 */
export type EnvSource = Record<string, string | number | boolean | undefined>

/**
 * Maps an environment config to the parsed value type for each key.
 */
export type InferEnv<T extends EnvConfig> = {
    [K in keyof T]: T[K] extends { type: 'number' }
        ? number
        : T[K] extends { type: 'boolean' }
          ? boolean
          : T[K] extends { type: 'url' }
            ? URL
            : T[K] extends { type: 'json' }
              ? JSONValue
              : string
}

/**
 * Result of validating an environment config.
 */
export interface ValidateEnvResult<T> {
    /** `true` only when every environment variable is valid. */
    success: boolean
    /** Messages for all missing or invalid environment variables. */
    errors: string[]
    /** Messages for defaults used and values that were coerced. */
    warnings: string[]
    /** Parsed values. Only rely on this when `success` is `true`. */
    env: T
}

function invalidTypeError(key: string, expected: string): Error {
    return new Error(
        `Invalid environment variable ${key}: expected ${expected}`,
    )
}

function parseDefault(key: string, value: unknown, type: EnvVarType): unknown {
    if (type === 'string') {
        if (typeof value === 'string') return value
        throw invalidTypeError(key, 'type string')
    }

    if (type === 'number') {
        if (typeof value === 'string') {
            return parseEnvValue(key, value, 'number')
        }
        if (typeof value === 'number' && Number.isFinite(value)) return value
        throw invalidTypeError(key, 'type number')
    }

    if (type === 'boolean') {
        if (typeof value === 'string') {
            return parseEnvValue(key, value, 'boolean')
        }
        if (typeof value === 'boolean') return value
        throw invalidTypeError(key, 'type boolean (true/false or 1/0)')
    }

    if (type === 'url') {
        if (value instanceof URL) return value
        if (typeof value === 'string') return parseEnvValue(key, value, 'url')
        throw invalidTypeError(key, 'type url (a valid URL)')
    }

    if (type === 'json') {
        if (typeof value === 'string') return parseEnvValue(key, value, 'json')
        if (isJSONValue(value)) return value as JSONValue
        throw invalidTypeError(key, 'type json (valid JSON)')
    }

    return value
}

function parseEnvValue(key: string, raw: string, type: EnvVarType): unknown {
    if (type === 'number') {
        const value = Number(raw)
        if (raw.trim() === '' || !Number.isFinite(value)) {
            throw invalidTypeError(key, 'type number')
        }
        return value
    }

    if (type === 'boolean') {
        const value = raw.trim().toLowerCase()
        if (value === 'true' || value === '1') return true
        if (value === 'false' || value === '0') return false
        throw invalidTypeError(key, 'type boolean (true/false or 1/0)')
    }

    if (type === 'url') {
        try {
            return new URL(raw)
        } catch {
            throw invalidTypeError(key, 'type url (a valid URL)')
        }
    }

    if (type === 'json') {
        try {
            return JSON.parse(raw) as JSONValue
        } catch {
            throw invalidTypeError(key, 'type json (valid JSON)')
        }
    }

    return raw
}

/**
 * Validates and parses environment variables from `process.env`.
 *
 * Each key in `config` is the environment variable name. Values are parsed
 * according to `type` (defaults to `'string'`; supports `'number'`,
 * `'boolean'`, `'url'`, and `'json'`), falling back to `default`
 * when the variable is undefined. A `rule` can reject parsed values by
 * returning `false` or throwing.
 *
 * @param config Map of environment variable names to their validation options.
 * @param envSource Source of raw values. Defaults to `process.env`.
 * @returns An object with `success`, all validation `errors` messages,
 * `warnings` for defaults used or coerced values, and the parsed `env` values.
 * `success` is `true` only when every variable passes.
 *
 * @example
 * ```ts
 * const { success, errors, warnings, env } = validateEnv({
 *     PORT: { type: 'number', default: 3000, rule: (v) => v > 0 },
 *     DEBUG: { type: 'boolean', default: false },
 *     NODE_ENV: { default: 'development' },
 *     API_URL: { type: 'url' },
 *     FEATURES: { type: 'json', default: { beta: false } },
 * })
 * // env: { PORT: number; DEBUG: boolean; NODE_ENV: string; API_URL: URL; FEATURES: JSONValue }
 * ```
 */
export function validateEnv<T extends EnvConfig>(
    config: T,
    envSource: EnvSource = process.env,
): ValidateEnvResult<InferEnv<T>> {
    const result: Record<string, unknown> = {}
    const errors: string[] = []
    const warnings: string[] = []

    for (const [key, options] of Object.entries(config)) {
        const raw = envSource[key]
        const type = options.type ?? 'string'

        try {
            let value: unknown
            let usedDefault = false
            let coerced = false

            if (raw === undefined) {
                if (options.default === undefined) {
                    errors.push(`Missing required environment variable: ${key}`)
                    continue
                }
                usedDefault = true
                coerced =
                    (type === 'number' || type === 'boolean') &&
                    typeof options.default === 'string'
                value = parseDefault(key, options.default, type)
            } else {
                coerced =
                    type === 'number'
                        ? typeof raw !== 'number'
                        : type === 'boolean'
                          ? typeof raw !== 'boolean'
                          : typeof raw !== 'string'
                value = parseEnvValue(key, String(raw), type)
            }

            const rule = options.rule as
                | ((value: unknown) => boolean | void)
                | undefined
            if (rule) {
                try {
                    if (rule(value) === false) {
                        errors.push(
                            `Invalid value for environment variable: ${key}`,
                        )
                        continue
                    }
                } catch (error) {
                    const message =
                        error instanceof Error ? error.message : String(error)
                    errors.push(
                        `Invalid value for environment variable: ${key}: ${message}`,
                    )
                    continue
                }
            }

            if (usedDefault) {
                warnings.push(
                    `Environment variable ${key} is not set; using default value`,
                )
            }
            if (coerced) {
                warnings.push(
                    `Environment variable ${key} was coerced to ${type}`,
                )
            }

            result[key] = value
        } catch (error) {
            errors.push(error instanceof Error ? error.message : String(error))
        }
    }

    return {
        success: errors.length === 0,
        errors,
        warnings,
        env: result as InferEnv<T>,
    }
}
