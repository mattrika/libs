# @mattrika/server-utils

TypeScript utilities, shared types, interfaces and various other helpers for
Node.js server backends.

## Installation

```bash
npm install @mattrika/server-utils
# or
pnpm add @mattrika/server-utils
# or
yarn add @mattrika/server-utils
```

## Peer dependencies

This package is built for [Hono](https://hono.dev) + [Zod](https://zod.dev)
based Node.js services. The libraries below are declared as **peer
dependencies** and must be installed by the consuming application:

```bash
npm install hono zod @hono/zod-openapi @node-rs/argon2 es-toolkit pino stoker
```

> This package is **Node.js only** — it uses `node:crypto`, `node:fs` and
> `node:path`, and the Pino logger writes to the local filesystem.

## Usage

```typescript
import {
    CryptoService,
    TokenUtil,
    buildPaginationResponse,
    isProductionAppEnvironment,
} from '@mattrika/server-utils'
```

## API Reference

### `constants/` — Common values

Shared numeric constants.

| Export              | Type     | Value | Description                            |
| ------------------- | -------- | ----- | -------------------------------------- |
| `DEFAULT_PAGE_SIZE` | `number` | `20`  | Default page size for paginated lists. |
| `MAX_PAGE_SIZE`     | `number` | `100` | Maximum page size for paginated lists. |

---

### `pino-logger/` — Logging

#### `pinoLogger()`

Creates and returns a configured [Pino](https://getpino.io) logger.

| Environment    | Transport                        |
| -------------- | -------------------------------- |
| production     | `pino/file` → `./logs/app.log`   |
| non-production | `pino-pretty` → colorized stdout |

- Ensures the `./logs` directory exists before writing (falls back to stdout if
  the file transport fails to initialize).
- Log level is read from `PINO_LOG_LEVEL` (default `info`).
- Uses ISO timestamps and custom `pid`/`host`/`node_version` bindings.
- Redacts common secret fields (`authorization`, `cookie`, `password`,
  `token`, `refreshToken`, `accessToken`, etc.) from request/response bodies,
  replacing them with `[REDACTED]`.

**Returns:** `pino.Logger`

#### `pinoLoggerMiddleware()`

A Hono `MiddlewareHandler` that logs every request lifecycle event and attaches
a request-scoped child logger to the context.

- Creates a child logger with `requestId` (from `c.var['requestId']`) plus
  method, path, query, headers and a safe copy of the body (non-`GET` only).
- Exposes the logger via `c.set('logger', childLogger)`.
- Logs `Incoming request` and `Request completed` (with status, duration and a
  safe response body).
- Logs `HTTP error` (warn) for `HTTPException`s and `Unhandled server error`
  (error) otherwise, re-throwing in both cases.

**Returns:** `MiddlewareHandler`

```typescript
import {
    pinoLoggerMiddleware,
    onErrorFn,
    notFoundFn,
} from '@mattrika/server-utils'
import { Hono } from 'hono'

const app = new Hono()
app.use('*', pinoLoggerMiddleware())
app.onError(onErrorFn())
app.notFound(notFoundFn)
```

#### `safeResponseBody(res)`

Reads a cloned response body for logging without consuming the original stream.
Skips downloads (`content-disposition: attachment`) and non-JSON responses, and
truncates bodies larger than **1 MB**.

| Parameter | Type       |
| --------- | ---------- |
| `res`     | `Response` |

**Returns:** `Promise<unknown>` — parsed JSON, `undefined` for empty/invalid, or a
placeholder string such as `[NON-JSON RESPONSE]`, `[FILE DOWNLOAD SKIPPED]`,
`[RESPONSE TOO LARGE: <n> KB]`, `[UNREADABLE RESPONSE]`.

#### `safeRequestBody(req)`

Reads a cloned request body for logging. Skips `multipart/form-data` uploads
and non-JSON payloads, and truncates bodies larger than **1 MB**.

| Parameter | Type          |
| --------- | ------------- |
| `req`     | `HonoRequest` |

**Returns:** `Promise<unknown>` — parsed JSON, `undefined` for empty/non-JSON, or a
placeholder string such as `[FILE UPLOAD SKIPPED]`, `[BODY TOO LARGE: <n> KB]`,
`[UNREADABLE REQUEST BODY]`.

#### `ensureDirExists(filePath)`

Recursively creates the parent directory of a file path if it does not exist.

| Parameter  | Type     |
| ---------- | -------- |
| `filePath` | `string` |

**Returns:** `void`

---

### `predicates/` — Predicates

#### `isProductionAppEnvironment()`

Checks whether the app is running in production. It returns `true` when
`APP_ENV` equals `'production'`, otherwise it falls back to `NODE_ENV` (checked
in that order).

**Returns:** `boolean`

```typescript
isProductionAppEnvironment() // true when APP_ENV or NODE_ENV === 'production'
```

---

### `schemas/` — Zod schemas

Reusable [Zod](https://zod.dev) schemas built with `@hono/zod-openapi`.

| Export         | Description                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `zPagination`  | `{ page?: number, size?: number }` — both coerced from strings.                                |
| `zCommonQuery` | `zPagination` plus `{ search?, orderBy?, sortOrder?: 'asc' \| 'desc' }`.                       |
| `zId`          | `{ id: string }`                                                                               |
| `zIds`         | `{ ids: string[] }` with a minimum length of `1`.                                              |
| `zPassword`    | Password string (8–128 chars) requiring an uppercase letter, a number and a special character. |
| `zEmpty`       | Empty object schema (`z.object({})`).                                                          |
| `zFile`        | `{ file?: File, files?: File[] }`, exposed as OpenAPI binary strings.                          |

**Types**

| Export              | Description                    |
| ------------------- | ------------------------------ |
| `CommonQueryParams` | `z.infer<typeof zCommonQuery>` |
| `PaginationParams`  | `z.infer<typeof zPagination>`  |

```typescript
import { zCommonQuery, zId, zPassword } from '@mattrika/server-utils'
```

---

### `services/` — Services

#### Redis Service

##### `createRedisClient(options?)`

Creates a Redis client with shared connection and error logging. Pass Redis
connection options from the consuming application's environment configuration.
By default, offline command queuing is disabled and commands time out after
1,000 milliseconds, including commands already sent to Redis. Supplied options
override these defaults. The application connects the client during startup.

```typescript
import { createCache, createRedisClient } from '@mattrika/server-utils'

const redisClient = createRedisClient({
    password: config.redisPassword,
    socket: {
        host: config.redisHost,
        port: config.redisPort,
    },
})
const cache = createCache(redisClient)

await redisClient.connect()
```

#### Cache Service

##### `createCache(redisClient?)`

Creates a cache with its own in-memory store. Pass a connected Node Redis
client to share entries across application instances. The application manages
the connection. The cache uses local memory when Redis is unavailable, with a
maximum fallback TTL of 300 seconds. All TTLs are in seconds.

```typescript
import { createCache } from '@mattrika/server-utils'

const cache = createCache(redisClient)

await cache.doCache('user:42', { name: 'Ada' }, 60)
const user = await cache.fromCache<{ name: string }>('user:42')
await cache.deleteCacheByPrefix('user:')
```

`reserveCacheKey` returns `true` when it claims a key, `false` when the key
already exists, and `null` when neither store could make the reservation.
`releaseCacheKey` removes a reservation only when its value matches.
Reservations made during a Redis outage are local to the process.

#### `CryptoService`

Static helpers for password hashing and secure random string generation.

##### `CryptoService.hash(plain)`

Hashes a plain-text value with **Argon2id** (64 MB memory, 3 iterations,
parallelism 1).

| Parameter | Type     |
| --------- | -------- |
| `plain`   | `string` |

**Returns:** `Promise<string>`

##### `CryptoService.verify(plain, hash)`

Verifies a plain-text value against an Argon2 hash.

| Parameter | Type     |
| --------- | -------- |
| `plain`   | `string` |
| `hash`    | `string` |

**Returns:** `Promise<boolean>`

##### `CryptoService.random64chars()`

Generates a cryptographically secure random string of **64 hex characters**
(32 random bytes).

**Returns:** `string`

```typescript
import { CryptoService } from '@mattrika/server-utils'

const hash = await CryptoService.hash('s3cret')
await CryptoService.verify('s3cret', hash) // true
const sessionId = CryptoService.random64chars() // 64-char hex string
```

---

### `utils/` — HTTP & general utilities

#### `TokenUtil`

JWT helper built on `hono/jwt`. `exp` claims are seconds since the epoch, per the
JWT spec.

```typescript
constructor(secret: string, alg: SignatureAlgorithm = 'HS256')
```

| Member                          | Description                                                                                    | Returns              |
| ------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------- |
| `create(payload, lifeSeconds?)` | Signs a payload. Sets `exp` (in seconds) only when absent; default lifetime is `900` (15 min). | `Promise<string>`    |
| `decode(token)`                 | Verifies and returns the payload. Throws on invalid/expired tokens.                            | `Promise<T \| null>` |
| `decodeUnexpired(token)`        | Verifies without Hono's built-in `exp` check and returns the payload, or `null` if expired.    | `Promise<T \| null>` |

All methods are generic over `T extends JWTPayload`.

```typescript
import { TokenUtil } from '@mattrika/server-utils'

const tokens = new TokenUtil(process.env['JWT_SECRET']!, 'HS256')

const token = await tokens.create({ sub: user.id }, 60 * 15)
const payload = await tokens.decodeUnexpired<{ sub: string }>(token)
if (!payload) {
    // token is expired or invalid
}
```

#### `throwHttpError(error, defaultMessage?)`

Throws a Hono `HTTPException`. The status code is taken from the error's
`cause` when it is a number, otherwise `500`. The message defaults to
`'Something went wrong'`.

| Parameter        | Type      | Default                  |
| ---------------- | --------- | ------------------------ |
| `error`          | `unknown` | —                        |
| `defaultMessage` | `string`  | `'Something went wrong'` |

**Returns:** `never`

#### `isUniqueViolationPg(error)`

Returns `true` when a PostgreSQL error is a unique-constraint violation
(SQLSTATE `23505`).

| Parameter | Type      |
| --------- | --------- |
| `error`   | `unknown` |

**Returns:** `boolean`

#### `onErrorFn(debugLog?)`

Creates a Hono `ErrorHandler` that logs via the context logger (set by
`pinoLoggerMiddleware`) and responds with a JSON error envelope
(`{ data: null, error, message, success: false }`). The status code is derived
from `err.status` or `err.cause`, falling back to `500`. When `debugLog` is
`true`, the error is also printed and included in the response body.

| Parameter  | Type      | Default |
| ---------- | --------- | ------- |
| `debugLog` | `boolean` | `true`  |

**Returns:** `ErrorHandler`

#### `notFoundFn`

A Hono `NotFoundHandler` that responds `404` with a JSON envelope including the
requested path.

```typescript
c.json(
    {
        success: false,
        error: 'Not Found',
        data: {},
        message: `Not Found - ${path}`,
    },
    404,
)
```

#### `validationHook(result, _c)`

A `@hono/zod-openapi` validation hook. When validation fails
(`result.success === false`), it throws an HTTP `422 Unprocessable Entity`
error via `throwHttpError`.

| Parameter | Type      |
| --------- | --------- |
| `result`  | `any`     |
| `_c`      | `Context` |

**Returns:** `void`

#### `validateEnv(config, envSource?)`

Validates and parses environment values into a typed object. Each key in
`config` is the environment variable name; its value describes how to parse
and validate it. `envSource` defaults to `process.env` and can be overridden
with any `Record<string, string | number | boolean | undefined>`; non-string
values are converted to strings before parsing.

| Option    | Type                                                   | Description                                                                              |
| --------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `type`    | `'string' \| 'number' \| 'boolean' \| 'url' \| 'json'` | Parsing type. Defaults to `'string'`. `url` returns a `URL`; `json` returns parsed JSON. |
| `default` | Matches `type`                                         | Used when missing from `process.env`. Validated against `type`; invalid values throw.    |
| `rule`    | `(value) => boolean \| void`                           | Custom validation. Returning `false` or throwing fails validation.                       |

Returns an object `{ success, errors, warnings, env }`:

| Field      | Type          | Description                                                               |
| ---------- | ------------- | ------------------------------------------------------------------------- |
| `success`  | `boolean`     | `true` only when every environment variable passes validation.            |
| `errors`   | `string[]`    | Messages for all missing or invalid variables, collected in one pass.     |
| `warnings` | `string[]`    | Messages for variables using default values and values that were coerced. |
| `env`      | `InferEnv<T>` | Parsed values. Only rely on this when `success` is `true`.                |

Defaults are validated for every type; string defaults for `number`,
`boolean`, `url`, and `json` are parsed the same way as env values, and
non-string JSON defaults must be JSON-serializable. Rules that throw are
caught and their messages are added to `errors`. Variables that fall back to
a default or whose values are coerced are listed in `warnings`.

```typescript
import { validateEnv } from '@mattrika/server-utils'

const { success, errors, warnings, env } = validateEnv({
    PORT: { type: 'number', default: 3000, rule: (v) => v > 0 },
    DEBUG: { type: 'boolean', default: false },
    NODE_ENV: { default: 'development' },
    DATABASE_URL: { type: 'url', default: 'http://localhost:5432' },
    FEATURES: { type: 'json', default: { beta: false } },
})

if (!success) {
    console.error(errors)
} else {
    if (warnings.length > 0) console.warn(warnings)
    // env.PORT: number, env.DEBUG: boolean, env.NODE_ENV: string,
    // env.DATABASE_URL: URL, env.FEATURES: JSONValue
}

// Validate against a custom source instead of process.env
const testEnv = validateEnv(
    { PORT: { type: 'number', default: 3000 } },
    { PORT: '8080' },
)
// testEnv.success === true, testEnv.env.PORT === 8080
```

#### Using `validateEnv` at server startup

Call `validateEnv` **before** creating or starting the HTTP server and exit
when validation fails:

```typescript
import { serve } from '@hono/node-server'
import { validateEnv } from '@mattrika/server-utils'
import { Hono } from 'hono'

const { success, errors, warnings, env } = validateEnv({
    PORT: {
        type: 'number',
        default: 3000,
        rule: (v) => Number.isInteger(v) && v > 0 && v < 65536,
    },
    NODE_ENV: { default: 'development' },
    DATABASE_URL: {
        type: 'url',
        rule: (v) => v.protocol === 'postgres:',
    },
})

if (!success) {
    console.error('Invalid environment configuration:')
    for (const message of errors) {
        console.error(`- ${message}`)
    }
    process.exit(1)
}

if (warnings.length > 0) {
    console.warn(warnings.join('\n'))
}

const app = new Hono()
// Register routes using `env` here...

serve({ fetch: app.fetch, port: env.PORT })
```

`validateEnv` does not throw on validation errors; it returns them in `errors`.
Check `success` explicitly and call `process.exit(1)` so the server never
starts with an invalid configuration and the non-zero exit code signals
failure to process managers (Docker, systemd, Kubernetes, etc.).

Avoid calling `validateEnv` lazily inside request handlers; validate
configuration once during startup so deployment fails fast.

#### `buildPaginationResponse(page, size, total)`

Builds a normalized pagination envelope from raw query values.

- `page` is clamped to a minimum of `1`.
- `size` is clamped to a minimum of `DEFAULT_PAGE_SIZE` (`20`).
- `total` is clamped to a minimum of `0`.
- `totalPages` is computed as `ceil(total / size)`.

| Parameter | Type                  |
| --------- | --------------------- |
| `page`    | `number \| undefined` |
| `size`    | `number \| undefined` |
| `total`   | `number`              |

**Returns:** `ResponsePagination` — `{ page, size, totalItems, totalPages }`

```typescript
import { buildPaginationResponse } from '@mattrika/server-utils'

buildPaginationResponse(2, 50, 213)
// { page: 2, size: 50, totalItems: 213, totalPages: 5 }
```

#### API response helpers (`api-response.util`)

Helpers for describing OpenAPI responses with `@hono/zod-openapi`.

| Export                                     | Description                                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `ZodSchema`                                | Type alias: `ZodObject<any> \| ZodArray<ZodObject<any>>`.                                    |
| `zResponsePagination`                      | Zod schema `{ page, size, totalItems, totalPages }`.                                         |
| `ResponsePagination`                       | `z.infer<typeof zResponsePagination>`.                                                       |
| `ApiResponse(dataSchema, description)`     | Builds an OpenAPI response object with `{ data, message, success, error?, meta? }`.          |
| `ApiListResponse(dataSchema, description)` | Same as `ApiResponse`, plus a required `pagination` field.                                   |
| `zStreamResponse`                          | Zod schema for a `ReadableStream` body with optional `Content-Type` / `Content-Disposition`. |
| `StreamResponse(description)`              | Builds an OpenAPI `application/octet-stream` (stream) response description.                  |
| `ApiPdfResponse(description)`              | Builds an OpenAPI `application/pdf` response description.                                    |

```typescript
import {
    ApiResponse,
    ApiListResponse,
    zId,
    zResponsePagination,
} from '@mattrika/server-utils'

const getUser = {
    responses: { 200: ApiResponse(zId, 'User') },
}

const listUsers = {
    responses: { 200: ApiListResponse(zId, 'Users') },
}
```

## License

MIT
