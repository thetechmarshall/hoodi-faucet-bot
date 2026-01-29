const claims = new Map();

export function canClaim(userId) {
	const now = Date.now();
	const cooldown = process.env.COOLDOWN_HOURS * 3600 * 1000;

	if (!claims.has(userId)) {
		claims.set(userId, now);
		return true;
	}

	if (now - claims.get(userId) > cooldown) {
		claims.set(userId, now);
		return true;
	}

	return false;
}
