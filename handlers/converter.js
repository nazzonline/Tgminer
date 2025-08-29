// handlers/converter.js
module.exports = (bot, db) => {
  const RATE = 100000; // 100000 gold = 1 balance

  // /converter command
  bot.onText(/\/converter/, async (msg) => {
    const tgId = msg.from.id;
    const username = msg.from.first_name || msg.from.username || "friend";

    try {
      const [rows] = await db.query(
        "SELECT gold, balance FROM users WHERE tg_id = ?",
        [tgId]
      );

      if (rows.length === 0) {
        return bot.sendMessage(msg.chat.id, "⚠️ You are not registered.");
      }

      const user = rows[0];

      let text =
        `👋 Hello <b>${username}</b>!\n\n` +
        `✨ <b>Welcome to the Converter</b>\nHere you can exchange your 🪙 <b>Gold</b> into 💰 <b>Balance</b>!\n\n` +
        `📊 <b>Current Rate:</b>\n${RATE.toLocaleString()} 🪙 = <b>1.00000000</b> 💰\n\n` +
        `───────────────\n` +
        `📦 <b>Your Wallet</b>\n` +
        `🪙 Gold: <b>${user.gold.toLocaleString()}</b>\n` +
        `💰 Balance: <b>${parseFloat(user.balance).toFixed(8)}</b>`;

      bot.sendMessage(msg.chat.id, text, {
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [{ text: "🔄 Convert Now", callback_data: "convert_now" }],
          ],
        },
      });
    } catch (err) {
      console.error("Converter error:", err);
      bot.sendMessage(msg.chat.id, "❌ Error loading converter.");
    }
  });

  // Handle button click
  bot.on("callback_query", async (query) => {
    if (query.data !== "convert_now") return;

    const tgId = query.from.id;
    const chatId = query.message.chat.id;
    const messageId = query.message.message_id;

    try {
      const [rows] = await db.query(
        "SELECT gold, balance FROM users WHERE tg_id = ?",
        [tgId]
      );

      if (rows.length === 0) {
        return bot.answerCallbackQuery(query.id, {
          text: "⚠️ You are not registered.",
          show_alert: true,
        });
      }

      const user = rows[0];

      if (user.gold < RATE) {
        return bot.answerCallbackQuery(query.id, {
          text: `❌ You need at least ${RATE} 🪙 Gold to convert.`,
          show_alert: true,
        });
      }

      // Calculate conversion
      const convertUnits = Math.floor(user.gold / RATE);
      const convertBalance = convertUnits * 1.0; // 1 balance per 100k gold
      const goldUsed = convertUnits * RATE;

      const newGold = user.gold - goldUsed;
      const newBalance = parseFloat(user.balance) + convertBalance;

      // Update DB
      await db.query(
        "UPDATE users SET gold = ?, balance = ? WHERE tg_id = ?",
        [newGold, newBalance, tgId]
      );

      // Delete old message with button
      await bot.deleteMessage(chatId, messageId);

      // Success styled message
      const successText =
        `✅ <b>Conversion Successful!</b>\n\n` +
        `🔻 <b>Used:</b> ${goldUsed.toLocaleString()} 🪙\n` +
        `🔺 <b>Added:</b> ${convertBalance.toFixed(8)} 💰\n\n` +
        `📊 <b>Updated Wallet</b>\n` +
        `💰 Balance: <b>${newBalance.toFixed(8)}</b>\n` +
        `🪙 Gold: <b>${newGold.toLocaleString()}</b>\n\n` +
        `🎯 Keep collecting and convert more!`;

      bot.sendMessage(chatId, successText, { parse_mode: "HTML" });
    } catch (err) {
      console.error("Conversion error:", err);
      bot.answerCallbackQuery(query.id, {
        text: "❌ Error during conversion.",
        show_alert: true,
      });
    }
  });
};
