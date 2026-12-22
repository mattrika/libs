import kvjs from '@heyputer/kv.js'
import destr from 'destr'
import { attemptAsync } from 'es-toolkit'

const DEFAULT_TTL = 60
const FALLBACK_MAX_TTL = 300

export interface CacheRedisClient {
    readonly isReady: boolean
    setEx(key: string, ttlSeconds: number, value: string): Promise<unknown>
    get(key: string): Promise<string | null>
    set(
        key: string,
        value: string,
        options: { NX: true; EX: number },
    ): Promise<unknown>
    eval(
        script: string,
        options: { keys: string[]; arguments: string[] },
    ): Promise<unknown>
    del(keys: string | string[]): Promise<unknown>
    scanIterator(options: {
        MATCH: string
        COUNT: number
    }): AsyncIterable<string | string[]>
    ttl(key: string): Promise<number>
}

export function createCache(redisClient?: CacheRedisClient) {
    const kv = new kvjs()

    async function doCache(
        key: string,
        value: unknown,
        ttlSeconds = DEFAULT_TTL,
    ): Promise<boolean> {
        const data = JSON.stringify(value)

        if (redisClient?.isReady) {
            const [error] = await attemptAsync(async () => {
                await redisClient.setEx(key, ttlSeconds, data)
                kv.del(key)
            })

            if (error === null) return true

            console.error('Cache set error:', error)
        }

        const [error, saved] = await attemptAsync(
            async () =>
                kv.set(key, data, {
                    EX: Math.min(ttlSeconds, FALLBACK_MAX_TTL),
                }) === true,
        )

        if (saved === null) {
            console.error('Memory cache set error:', error)
            return false
        }

        return saved
    }

    async function fromCache<T>(key: string): Promise<T | null> {
        if (redisClient?.isReady) {
            const [error, cached] = await attemptAsync(async () => {
                const data = await redisClient.get(key)
                return data ? { value: destr<T>(data) } : null
            })

            if (cached) return cached.value
            if (error !== null) console.error('Cache get error:', error)
        }

        const cached = kv.get(key)

        return cached ? destr<T>(cached) : null
    }

    async function reserveCacheKey(
        key: string,
        value: string,
        ttlSeconds: number,
    ): Promise<boolean | null> {
        const [error, reserved] = await attemptAsync(async () => {
            // Check the local reservation too so it survives a reconnect during its TTL.
            if (kv.get(key) != null) return false
            const ttl = Math.min(ttlSeconds, FALLBACK_MAX_TTL)

            if (redisClient?.isReady) {
                const [redisError, redisReserved] = await attemptAsync(
                    async () => {
                        const result = await redisClient.set(key, value, {
                            NX: true,
                            EX: ttlSeconds,
                        })

                        if (!result) return false
                        kv.set(key, value, { EX: ttl })

                        return true
                    },
                )

                if (redisReserved !== null) return redisReserved

                console.error('Cache reservation error:', redisError)
            }

            return kv.set(key, value, { NX: true, EX: ttl }) === true
        })
        if (reserved === null) {
            console.error('Memory cache reservation error:', error)
        }
        return reserved
    }

    async function releaseCacheKey(key: string, value: string): Promise<void> {
        const [error] = await attemptAsync(async () => {
            if (kv.get(key) === value) kv.del(key)
            if (!redisClient?.isReady) return

            // A late failure can only release the reservation it created.
            await redisClient.eval(
                `
                if redis.call('GET', KEYS[1]) == ARGV[1] then
                    return redis.call('DEL', KEYS[1])
                end
                return 0
                `,
                { keys: [key], arguments: [value] },
            )
        })

        if (error !== null) console.error('Cache release error:', error)
    }

    async function deleteCache(key: string): Promise<void> {
        const [error] = await attemptAsync(async () => {
            kv.del(key)

            if (redisClient?.isReady) {
                await redisClient.del(key)
            }
        })

        if (error !== null) console.error('Cache delete error:', error)
    }

    async function deleteCacheByPrefix(prefix: string): Promise<void> {
        const [error] = await attemptAsync(async () => {
            const keys = kv.keys(`${prefix}*`)

            for (const key of keys) {
                kv.del(key)
            }

            if (!redisClient?.isReady) return

            const batch: string[] = []

            for await (const keyOrKeys of redisClient.scanIterator({
                MATCH: `${prefix}*`,
                COUNT: 100,
            })) {
                if (Array.isArray(keyOrKeys)) {
                    batch.push(...keyOrKeys)
                } else {
                    batch.push(keyOrKeys)
                }

                if (batch.length >= 100) {
                    await redisClient.del(batch.splice(0, batch.length))
                }
            }

            if (batch.length > 0) {
                await redisClient.del(batch)
            }
        })

        if (error !== null) console.error('Cache prefix delete error:', error)
    }

    async function getCacheTTL(key: string): Promise<number | null> {
        if (redisClient?.isReady) {
            const [error, ttl] = await attemptAsync(() => redisClient.ttl(key))

            if (ttl !== null && ttl !== -2) return ttl
            if (error !== null) console.error('Cache TTL error:', error)
        }

        return kv.ttl(key)
    }

    return {
        doCache,
        fromCache,
        reserveCacheKey,
        releaseCacheKey,
        deleteCache,
        deleteCacheByPrefix,
        getCacheTTL,
    }
}
