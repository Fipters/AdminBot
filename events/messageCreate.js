export default {
  name: 'messageCreate',
  once: false,

  async execute(message) {
    if (message.author.bot) return;

    if (/voltigeon/i.test(message.content)) {
      message.reply("");
    }

    if (/bavariacar/i.test(message.content)) {
      message.reply("https://media.discordapp.net/attachments/1481156369968136272/1494037016214769754/attachment.gif?ex=6a1884e6&is=6a173366&hm=763ae04a8ee8412fc48eb953c2f4076d94290b86e0f89256e00178a21cbe5149&=");
    }

    if (/jakey lead/i.test(message.content)) {
      message.reply("oh lord no please god no");
    }
  }
};
