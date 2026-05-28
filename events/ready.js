export default {
  name: 'clientReady',
  once: true,

  execute(client) {
    console.log(`✅ Logged in as ${client.user.tag}`);
    console.log(`📋 Guilds: ${client.guilds.cache.size}`);

    client.user.setPresence({
      status: 'online',
      activities: [
        {
          name: 'Slaving away...',
          type: 0,
        },
      ],
    });
  }
};