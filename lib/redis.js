import Redis from "ioredis";

export const redis = new Redis(process.env.REDIS_URL, {
	password: process.env.REDIS_TOKEN,
	tls: {},
});
