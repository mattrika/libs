/**
 * Supported parsing types for environment variables.
 */
export type EnvVarType = 'string' | 'number' | 'boolean' | 'url' | 'json'

/**
 * A value that can be produced by parsing JSON.
 */
export type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue }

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

export type EnvConfig = Record<string, EnvVarConfig>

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
              ? JsonValue
              : string
}

function parseDefault(key: string, value: unknown, type: EnvVarType): unknown {
    if (type === 'string') {
        if (typeof value === 'string') return value
        throw new Error(`Environment variable ${key} must be a string`)
    }

    if (type === 'number') {
        if (typeof value === 'string') {
            return parseEnvValue(key, value, 'number')
        }
        if (typeof value === 'number' && Number.isFinite(value)) return value
        throw new Error(`Environment variable ${key} must be a valid number`)
    }

    if (type === 'boolean') {
        if (typeof value === 'string') {
            return parseEnvValue(key, value, 'boolean')
        }
        if (typeof value === 'boolean') return value
        throw new Error(
            `Environment variable ${key} must be a boolean (true/false)`,
        )
    }

    if (type === 'url') {
        if (value instanceof URL) return value
        if (typeof value === 'string') return parseEnvValue(key, value, 'url')
        throw new Error(`Environment variable ${key} must be a valid URL`)
    }

    if (type === 'json') {
        if (typeof value === 'string') return parseEnvValue(key, value, 'json')
        if (isJsonValue(value)) return value
        throw new Error(`Environment variable ${key} must be valid JSON`)
    }

    return value
}

function isJsonValue(
    value: unknown,
    seen = new WeakSet<object>(),
): value is JsonValue {
    if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'boolean'
    ) {
        return true
    }
    if (typeof value === 'number') return Number.isFinite(value)
    if (typeof value !== 'object') return false
    if (seen.has(value)) return false
    seen.add(value)

    if (Array.isArray(value)) {
        return value.every((item) => isJsonValue(item, seen))
    }
    const proto = Object.getPrototypeOf(value)
    if (proto !== Object.prototype && proto !== null) return false

    const valid = Object.values(value).every((item) => isJsonValue(item, seen))
    seen.delete(value)
    return valid
}

function parseEnvValue(key: string, raw: string, type: EnvVarType): unknown {
    if (type === 'number') {
        const value = Number(raw)
        if (raw.trim() === '' || !Number.isFinite(value)) {
            throw new Error(
                `Environment variable ${key} must be a valid number`,
            )
        }
        return value
    }

    if (type === 'boolean') {
        const value = raw.trim().toLowerCase()
        if (value === 'true' || value === '1') return true
        if (value === 'false' || value === '0') return false
        throw new Error(
            `Environment variable ${key} must be a boolean (true/false)`,
        )
    }

    if (type === 'url') {
        try {
            return new URL(raw)
        } catch {
            throw new Error(`Environment variable ${key} must be a valid URL`)
        }
    }

    if (type === 'json') {
        try {
            return JSON.parse(raw) as JsonValue
        } catch {
            throw new Error(`Environment variable ${key} must be valid JSON`)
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
 * @returns A typed object containing the parsed values.
 * @throws {Error} When a required variable is missing, a value cannot be
 * parsed, a provided default does not match its type, or a custom `rule`
 * rejects the value.
 *
 * @example
 * ```ts
 * const env = validateEnv({
 *     PORT: { type: 'number', default: 3000, rule: (v) => v > 0 },
 *     DEBUG: { type: 'boolean', default: false },
 *     NODE_ENV: { default: 'development' },
 *     API_URL: { type: 'url' },
 *     FEATURES: { type: 'json', default: { beta: false } },
 * })
 * // env: { PORT: number; DEBUG: boolean; NODE_ENV: string; API_URL: URL; FEATURES: JsonValue }
 * ```
 */
export function validateEnv<T extends EnvConfig>(
    config: T,
    envSource: Record<string, string | undefined> = process.env,
): InferEnv<T> {
    const result: Record<string, unknown> = {}

    for (const [key, options] of Object.entries(config)) {
        const raw = envSource[key]
        let value: unknown

        if (raw === undefined) {
            if (options.default === undefined) {
                throw new Error(`Missing required environment variable: ${key}`)
            }
            value = parseDefault(key, options.default, options.type ?? 'string')
        } else {
            value = parseEnvValue(key, raw, options.type ?? 'string')
        }

        const rule = options.rule as
            | ((value: unknown) => boolean | void)
            | undefined
        if (rule?.(value) === false) {
            throw new Error(`Invalid value for environment variable: ${key}`)
        }

        result[key] = value
    }

    return result as InferEnv<T>
}
