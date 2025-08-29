module.exports = {
  mainMenu: {
    reply_markup: {
      keyboard: [
        ["💰Balance"], // row 1
        ["🤖 BuyRobot", "🗃 Warehouse"], // row 2
        ["👥 Invite", "🎁 Bonus", "🏦 Bank"], // row 3
        ["➕ Deposit", "🔄 Converter", "💸 Withdraw"], // row 4
        ["👛 Wallet", "🏆 Event(s)", "📊 Statistics"], // row 5
        // ["ℹ️ Manual & Info"]                             // row 6
      ],
      resize_keyboard: true,
      one_time_keyboard: false
    },
  },
};