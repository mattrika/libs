/**
 * Supported parsing types for environment variables.
 */
export type EnvVarType = 'string' | 'number' | 'boolean'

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
          /** Parse the value as a finite number. */
          type: 'number'
          default?: number
          rule?: (value: number) => boolean | void
      }
    | {
          /**
           * Parse the value as a boolean.
           * Accepts `true`/`false` and `1`/`0` (case-insensitive).
           */
          type: 'boolean'
          default?: boolean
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
          : string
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

    return raw
}

/**
 * Validates and parses environment variables from `process.env`.
 *
 * Each key in `config` is the environment variable name. Values are parsed
 * according to `type` (defaults to `'string'`), falling back to `default`
 * when the variable is undefined. A `rule` can reject parsed values by
 * returning `false` or throwing.
 *
 * @param config Map of environment variable names to their validation options.
 * @returns A typed object containing the parsed values.
 * @throws {Error} When a required variable is missing, a value cannot be
 * parsed, or a custom `rule` rejects it.
 *
 * @example
 * ```ts
 * const env = validateEnv({
 *     PORT: { type: 'number', default: 3000, rule: (v) => v > 0 },
 *     DEBUG: { type: 'boolean', default: false },
 *     NODE_ENV: { default: 'development' },
 * })
 * // env: { PORT: number; DEBUG: boolean; NODE_ENV: string }
 * ```
 */
export function validateEnv<T extends EnvConfig>(config: T): InferEnv<T> {
    const result: Record<string, unknown> = {}

    for (const [key, options] of Object.entries(config)) {
        const raw = process.env[key]
        let value: unknown

        if (raw === undefined) {
            if (options.default === undefined) {
                throw new Error(`Missing required environment variable: ${key}`)
            }
            value = options.default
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
