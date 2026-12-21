import {
    createClient,
    type RedisClientOptions,
    type RedisClientType,
} from 'redis'

export function createRedisClient(
    options?: RedisClientOptions,
): RedisClientType {
    const redisClient = createClient({
        disableOfflineQueue: true,
        commandOptions: { timeout: 1000, rejectInFlight: true },
        ...options,
    })

    redisClient.on('ready', () => {
        console.log('🚀 Redis connection established')
    })

    redisClient.on('end', () => {
        console.log('Redis connection closed')
    })

    redisClient.on('error', (error) => {
        console.error('Redis error:', error)
    })

    return redisClient
}
