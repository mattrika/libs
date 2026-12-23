export type EnvVarType = 'string' | 'number' | 'boolean'

export type EnvVarConfig =
    | {
          type?: 'string'
          default?: string
          rule?: (value: string) => boolean | void
      }
    | {
          type: 'number'
          default?: number
          rule?: (value: number) => boolean | void
      }
    | {
          type: 'boolean'
          default?: boolean
          rule?: (value: boolean) => boolean | void
      }

export type EnvConfig = Record<string, EnvVarConfig>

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
