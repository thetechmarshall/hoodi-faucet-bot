import { ethers } from "ethers";
import { redis } from "./redis.js";

const FAUCET_AMOUNT = "0.1";
const DAILY_CAP = Number(process.env.DAILY_GLOBAL_CAP);

function todayKey() {
	return new Date().toISOString().split("T")[0];
}

export async function canClaim(userId, wallet) {
	const today = todayKey();

	const userKey = `user:${userId}:${today}`;
	const walletKey = `wallet:${wallet}:${today}`;
	const globalKey = `global:${today}`;

	// User limit
	if (await redis.get(userKey)) {
		return { ok: false, reason: "USER_LIMIT" };
	}

	// Wallet limit
	if (await redis.get(walletKey)) {
		return { ok: false, reason: "WALLET_LIMIT" };
	}

	// Global cap
	const used = Number(await redis.get(globalKey)) || 0;
	if (used >= DAILY_CAP) {
		return { ok: false, reason: "GLOBAL_LIMIT" };
	}

	// Atomic reservation
	await redis
		.multi()
		.set(userKey, "1", "EX", 86400)
		.set(walletKey, "1", "EX", 86400)
		.incr(globalKey)
		.exec();

	return { ok: true };
}

export async function sendFunds(address) {
	const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
	const wallet = new ethers.Wallet(process.env.FAUCET_PRIVATE_KEY, provider);

	const tx = await wallet.sendTransaction({
		to: address,
		value: ethers.parseEther(FAUCET_AMOUNT),
	});

	return tx.hash;
}
