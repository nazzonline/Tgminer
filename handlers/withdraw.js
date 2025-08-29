// handlers/withdraw.js
const axios = require("axios"); // npm install axios
const keyboards = require("../keyboards.js"); // optional main menu

module.exports = (bot, db) => {

  // Withdraw command
  bot.onText(/\/withdraw/, async (msg) => {
    const chatId = msg.chat.id;
    const tgId = msg.from.id;

    try {
      const [users] = await db.query(`SELECT wallet_address, balance, withdrawn FROM users WHERE tg_id = ?`, [tgId]);
      const user = users[0];

      if (!user?.wallet_address) {
        return bot.sendMessage(chatId, "⚠️ You need to set your FaucetPay wallet first. Use /wallet to set it.");
      }

      const totalBalance = parseFloat(user.balance) || 0;

      bot.sendMessage(
        chatId,
        `📤 *Withdraw your earnings*\n\n` +
        `💰 Total Balance: ${totalBalance.toFixed(8)} BTC\n` +
        `Wallet address: ${user.wallet_address}\n\n` +
        `Available for withdrawal: ${totalBalance.toFixed(8)} BTC\n\n` +
        `Enter amount to withdraw (min 0.001 BTC):`,
        { parse_mode: "Markdown" }
      );

      // Listen for next message as withdrawal amount
      bot.once("message", async (msg) => {
        const amount = parseFloat(msg.text.trim());

        if (isNaN(amount) || amount < 0.001) {
          return bot.sendMessage(chatId, "⚠️ Invalid amount. Minimum withdrawal is 0.001 BTC.");
        }

        if (amount > totalBalance) {
          return bot.sendMessage(chatId, `⚠️ You cannot withdraw more than your balance (${totalBalance.toFixed(8)} BTC).`);
        }

        try {
          const apiKey = "234f93dea46ead9b5ad92b3fcc521d8920dfbb7e95b97859ec2c4749442078d2"; // replace with your FaucetPay API key

          // Convert amount to satoshis (10^8)
          const satoshis = Math.floor(amount * 1e8);

          const response = await axios.post(
            "https://faucetpay.io/api/v1/send",
            new URLSearchParams({
              api_key: apiKey,
              amount: satoshis,
              to: user.wallet_address,
              currency: "TRX"
            }),
            { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
          );

          const data = response.data;

          if (data.status !== 200) {
            return bot.sendMessage(chatId, `❌ Withdrawal failed.\nMessage: ${data.message}`);
          }

          // Deduct from user balance and add to withdrawn
          await db.query(
            `UPDATE users SET balance = balance - ?, withdrawn = withdrawn + ? WHERE tg_id = ?`,
            [amount, amount, tgId]
          );

          bot.sendMessage(
            chatId,
            `✅ Withdrawal successful!\n\nAmount: ${amount.toFixed(8)} BTC\nSent to: ${user.wallet_address}`,
            { parse_mode: "Markdown" }
          );

        } catch (err) {
          console.error("Error during withdrawal:", err.response?.data || err);
          bot.sendMessage(chatId, "⚠️ Error sending withdrawal. Please try again later.");
        }
      });

    } catch (err) {
      console.error("Error in /withdraw:", err);
      bot.sendMessage(chatId, "⚠️ Something went wrong. Please try again later.");
    }
  });
};
