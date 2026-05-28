import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { BOT_CONFIG } from '../config/botConfig.js';
import { EMOJIS } from '../config/emojis.js';

export async function logBattle(interaction, regimentId, REG) {
  const requiredRoleId = BOT_CONFIG.COMMAND_ROLES.logBattle;

  if (requiredRoleId && !interaction.member.roles.cache.has(requiredRoleId)) {
    return interaction.reply({
      content: `${EMOJIS.leave} You do not have permission to use this command.`,
      flags: 64,
    });
  }

  await interaction.deferReply();

  const company = interaction.options.getString('company');
  const audit = interaction.options.getString('audit');
  const result = interaction.options.getString('result');
  const leader = interaction.options.getString('leader');
  const screenshot = interaction.options.getAttachment('screenshot');
  const points = interaction.options.getInteger('points');
  const tickets = interaction.options.getInteger('tickets');
  const opponent = interaction.options.getString('opponent');
  const dpp = interaction.options.getNumber('dpp');

  const battleDate = new Date().toISOString().slice(0, 10);
  const battleResult = BOT_CONFIG.BATTLE_RESULTS?.[result] ?? 'Unknown';
  const screenshotUrl = screenshot?.url ?? null;

  const payload = {
    regiment: regimentId,
    company,
    audit,
    result,
    leader,
    battle_date: battleDate,
    opponent: opponent ?? null,
    points: points ?? null,
    tickets: tickets ?? null,
    dpp: dpp ?? null,
    screenshot_url: screenshotUrl,
    logged_by: interaction.user.tag,
    logged_by_id: interaction.user.id,
    channel_id: interaction.channelId,
    guild_id: interaction.guildId,
  };

  const embed = new EmbedBuilder()
    .setTitle(`📋 Confirm Battle Log - ${EMOJIS.regiments[regimentId] || ''} ${REG.name}`)
    .setColor(REG.color)
    .addFields(
      { name: 'Company', value: REG.companies[company], inline: true },
      { name: 'Result', value: battleResult, inline: true },
      { name: 'Leader', value: leader, inline: true },
      { name: 'Date', value: battleDate, inline: true },
    )
    .setTimestamp();

    if (opponent) {
      embed.addFields({ name: 'Opponent', value: opponent, inline: true });
    }

    if (points !== null) {
      embed.addFields({ name: 'Points', value: String(points), inline: true });
    }

    if (tickets !== null) {
      embed.addFields({ name: 'Tickets', value: String(tickets), inline: true });
    }

    if (dpp !== null) {
      embed.addFields({ name: 'DPP', value: String(dpp), inline: true });
    }

  if (screenshotUrl) embed.setImage(screenshotUrl);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`log_confirm_${regimentId}_${interaction.id}`)
      .setLabel('Confirm')
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId(`log_cancel_${regimentId}_${interaction.id}`)
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Danger),
  );

  interaction.client.logCache ??= new Map();
  interaction.client.logCache.set(interaction.id, payload);

  await interaction.editReply({
    embeds: [embed],
    components: [row],
  });
}