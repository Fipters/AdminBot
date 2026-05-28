import { SlashCommandBuilder } from 'discord.js';
import { REGIMENTS } from '../config/regiments.js';
import { logBattle } from '../handlers/logBattle.js';
import { parseAudit } from '../utils/parseAudit.js';
import { EMOJIS } from '../config/emojis.js';

const REG = REGIMENTS['Ireland'];

export const data = new SlashCommandBuilder()
  .setName('log-ireland')
  .setDescription(`Log a battle for ${REG.name}`)
  .addStringOption(opt =>
    opt.setName('company')
      .setDescription('(required) Which company fought?')
      .setRequired(true)
      .addChoices(
        ...Object.entries(REG.companies).map(([value, name]) => ({
          name,
          value,
        }))
      )
  )
  .addStringOption(opt =>
    opt.setName('audit')
      .setDescription('(required) Format: [userid] [name] [k] [d] [a] [n]')
      .setRequired(true)
  )
  .addStringOption(opt =>
    opt.setName('result')
      .setDescription('(required) Battle outcome')
      .setRequired(true)
      .addChoices(
        { name: 'Victory', value: 'victory' },
        { name: 'Defeat', value: 'defeat' },
        { name: 'Indecisive', value: 'indecisive' },
        { name: 'Not Applicable', value: 'not_applicable', description: 'Recruitment drives, ceremonies, trainings,...' },
      )
  )
  .addStringOption(opt =>
    opt.setName('leader')
      .setDescription('(required) Leader')
      .setRequired(true)
  )
  .addAttachmentOption(opt =>
    opt.setName('screenshot')
      .setDescription('(optional) Screenshot of the leaderboard')
      .setRequired(false)
  )
  .addIntegerOption(opt =>
    opt.setName('points')
      .setDescription('(optional) Amount of points to be awarded - default is 1')
      .setRequired(false)
  )
  .addIntegerOption(opt =>
    opt.setName('tickets')
      .setDescription('(optional) Total tickets gained by the team')
      .setRequired(false)
  )
  .addStringOption(opt =>
    opt.setName('opponent')
      .setDescription('(optional) Line faced in battle')
      .setRequired(false)
  )
  .addNumberOption(opt =>
    opt.setName('dpp')
      .setDescription('(optional) Damage per player')
      .setRequired(false)
  );

export async function execute(interaction) {
  const auditRaw = interaction.options.getString('audit');

  const auditRecords = parseAudit(auditRaw);

  if (!auditRecords.length) {
    return interaction.reply({
      content: `${EMOJIS.leave} Invalid audit format. Please check your input.`,
      flags: 64,
    });
  }

  await logBattle(interaction, 'Ireland', REG, {
    auditRecords,
  });
}