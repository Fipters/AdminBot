import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

import { BOT_CONFIG } from '../config/botConfig.js';
import { REGIMENTS } from '../config/regiments.js';
import { EMOJIS } from '../config/emojis.js';
import { logBattle } from '../handlers/logBattle.js';
import { parseAudit } from '../utils/parseAudit.js';
import { writeAuditToSheet } from '../utils/sheets/writeAuditToSheet.js';

export default {
  name: 'interactionCreate',
  once: false,

  async execute(interaction) {
    const client = interaction.client;

    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (err) {
        console.error(`[${interaction.commandName}] Unhandled error:`, err);

        const msg = `${EMOJIS.leave} An unexpected error occurred.`;

        if (interaction.deferred || interaction.replied) {
          await interaction.editReply(msg).catch(() => {});
        } else {
          await interaction.reply({ content: msg, flags: 64 }).catch(() => {});
        }
      }

      return;
    }

    if (interaction.isButton()) {
      const customId = interaction.customId;

      if (customId.startsWith('log_confirm_')) {
        const parts = customId.split('_');
        const regimentId = parts[2];
        const originalId = parts[3];

        const data = interaction.client.logCache?.get(originalId);

        if (!data) {
          return interaction.reply({
            content: `${EMOJIS.leave} This confirmation expired.`,
            flags: 64,
          });
        }
      
        if (interaction.user.id !== data.logged_by_id) {
          return interaction.reply({
            content: `${EMOJIS.leave} Only the person who triggered this log can confirm it.`,
            flags: 64,
          });
        }
      
        try {
          await interaction.deferUpdate();
        
          interaction.client.logCache.delete(originalId);
        
          let auditRecords = [];
          let auditLink = null;
        
          if (data.audit) {
            auditRecords = parseAudit(data.audit);
          
            if (!auditRecords.length) {
              return interaction.editReply({
                content: `${EMOJIS.leave} Invalid audit format. Log aborted.`,
                components: [],
                embeds: [],
              });
            }
          }
        
          const reg = REGIMENTS?.[regimentId];
          const regColor = reg?.color ?? BOT_CONFIG.EMBED_COLOR;
          const regEmoji = EMOJIS.regiments?.[regimentId] ?? '';
          const companyName = reg?.companies?.[data.company] ?? data.company;
          const battleResult = BOT_CONFIG.BATTLE_RESULTS[data.result] ?? 'Unknown';
        
          const logChannelId = BOT_CONFIG.LOG_CHANNELS[regimentId];
          const auditChannelId = BOT_CONFIG.AUDIT_CHANNELS[regimentId];
        
          if (auditChannelId && (auditRecords.length || data.screenshot_url)) {
            const auditChannel = await interaction.client.channels
              .fetch(auditChannelId)
              .catch(() => null);
          
            if (auditChannel) {
              let firstAuditMessage = null;
            
              if (auditRecords.length) {
                const lines = auditRecords.map(
                  r => `${r.userId}  ${r.name}  ${r.k}  ${r.d}  ${r.a}`
                );
                
                try {
                await writeAuditToSheet(
                  interaction.client.googleSheets,
                  BOT_CONFIG.SHEETS.AUDIT_SPREADSHEET_ID,
                  auditRecords,
                  {
                    regimentId,
                    company: data.company,
                    result: data.result,
                    battleDate: data.battle_date,
                    loggedById: data.logged_by_id,
                  }
                );
                } catch (err) {
                  console.error('Sheets write failed:', err);
                }
              
                const messages = [];
                let current = '';
              
                for (const line of lines) {
                  const addition = (current ? '\n' : '') + line;
                
                  if ((current.length + addition.length) > 1900) {
                    messages.push(current);
                    current = line;
                  } else {
                    current += addition;
                  }
                }
              
                if (current) messages.push(current);
              
                for (const msg of messages) {
                  const sent = await auditChannel.send({ content: msg });
                  if (!firstAuditMessage) firstAuditMessage = sent;
                }
              }
            
              if (data.screenshot_url) {
                const sent = await auditChannel.send({
                  files: [data.screenshot_url],
                });
              
                if (!firstAuditMessage) firstAuditMessage = sent;
              }
            
              if (firstAuditMessage) {
                auditLink =
                  `https://discord.com/channels/${interaction.guildId}/${auditChannel.id}/${firstAuditMessage.id}`;
              }

              await auditChannel.send({
                content: `-# ${EMOJIS.goldquill} Audit submitted by <@${data.logged_by_id}>`,
              });
            }
          }
        
          const embed = {
            title: `${regEmoji} ${regimentId} - Battle Logged`,
            color: regColor,
            fields: [
              { name: 'Company', value: companyName, inline: true },
              { name: 'Result', value: battleResult, inline: true },
              { name: 'Leader', value: data.leader, inline: true },
              { name: 'Date', value: data.battle_date, inline: true },
              {
                name: 'Audit',
                value: auditLink ? `[View Audit](${auditLink})` : 'No audit',
                inline: true,
              },
              {
                name: 'Logged by',
                value: `<@${data.logged_by_id}>`,
                inline: true,
              },
            ],
            timestamp: new Date().toISOString(),
          };
        
          if (data.opponent) embed.fields.push({ name: 'Opponent', value: data.opponent, inline: true });
          if (data.points !== null) embed.fields.push({ name: 'Points', value: String(data.points), inline: true });
          if (data.tickets !== null) embed.fields.push({ name: 'Tickets', value: String(data.tickets), inline: true });
          if (data.dpp !== null) embed.fields.push({ name: 'DPP', value: String(data.dpp), inline: true });
        
          if (data.screenshot_url) {
            embed.image = { url: data.screenshot_url };
          }
        
          if (logChannelId) {
            const logChannel = await interaction.client.channels
              .fetch(logChannelId)
              .catch(() => null);
          
            if (logChannel) {
              await logChannel.send({
                embeds: [embed],
                allowedMentions: { users: [data.logged_by_id] },
              });
            }
          }
        
          return interaction.editReply({
            content: `${EMOJIS.join} Battle successfully logged!`,
            embeds: [],
            components: [],
          });
        
        } catch (err) {
          console.error('[log confirm error]', err);
        
          if (!interaction.replied && !interaction.deferred) {
            return interaction.reply({
              content: `${EMOJIS.leave} Failed to confirm battle log.`,
              flags: 64,
            });
          }
        }
      }

      if (customId.startsWith('log_cancel_')) {
        const originalId = customId.split('_')[2];

        interaction.client.logCache?.delete(originalId);

        return interaction.update({
          content: `${EMOJIS.leave} Battle log cancelled.`,
          components: [],
          embeds: [],
        });
      }
    }
  },
};