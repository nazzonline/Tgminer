module.exports = (bot, db) => {
  bot.on("message", async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;

    if (text === "💧 Faucet") {
      await db.query("UPDATE users SET balance = balance + 0.00000001 WHERE tg_id = ?", [
        msg.from.id,
      ]);
      bot.sendMessage(chatId, "💧 You claimed 0.00000001 DOGE!");
    }

    if (text === "👛 Wallet") {
      const [rows] = await db.query("SELECT balance FROM users WHERE tg_id = ?", [
        msg.from.id,
      ]);
      let balance = rows.length ? rows[0].balance : 0;
      bot.sendMessage(chatId, `👛 Your balance: ${balance} DOGE`);
    }
  });
};
