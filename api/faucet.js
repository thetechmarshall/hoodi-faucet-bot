import { canClaim, sendFunds } from "../lib/faucetLogic.js";

export default async function handler(req, res) {
	if (req.method !== "POST") {
		return res.status(405).end();
	}

	const msg = req.body?.message;
	if (!msg?.text) {
		return res.status(200).end();
	}

	const chatId = msg.chat.id;
	const userId = msg.from.id;
	const address = msg.text.trim();

	if (!address.startsWith("0x") || address.length !== 42) {
		return reply(chatId, "❌ Send a valid Ethereum address");
	}

	const check = await canClaim(userId, address);

	if (!check.ok) {
		if (check.reason === "USER_LIMIT") {
			return reply(chatId, "⏳ You’ve already claimed today");
		}
		if (check.reason === "GLOBAL_LIMIT") {
			return reply(chatId, "🚫 Daily faucet limit reached");
		}
		if (check.reason === "WALLET_LIMIT") {
			return reply(chatId, "⛔ This wallet already claimed today");
		}
		return reply(chatId, "⚠️ Cannot process your request");
	}

	try {
		const txHash = await sendFunds(address);
		return reply(chatId, `✅ 0.1 ETH sent\n\nTx:\n${txHash}`);
	} catch (err) {
		return reply(chatId, "⚠️ Faucet error. Try again later.");
	}
}

function reply(chatId, text) {
	return fetch(
		`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ chat_id: chatId, text }),
		},
	);
}
