const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('quickmute')
        .setDescription('Quickly mute a user with a reason')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to mute')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('duration')
                .setDescription('Duration of the mute (e.g., 1h, 30m, 1d)')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the mute')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction, bot) {
        const user = interaction.options.getUser('user');
        const durationStr = interaction.options.getString('duration');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const guild = interaction.guild;

        try {
            // Parse duration
            const duration = parseDuration(durationStr);
            if (!duration) {
                return interaction.reply({
                    content: 'Invalid duration format. Please use formats like: 30s, 5m, 2h, 1d',
                    ephemeral: true
                });
            }

            // Check if user is manageable
            const member = await guild.members.fetch(user.id);
            if (!member.moderatable) {
                return interaction.reply({
                    content: 'I cannot mute this user. They may have higher permissions than me.',
                    ephemeral: true
                });
            }

            // Create moderation case
            const caseData = await bot.db.createModerationCase(
                guild.id,
                user.id,
                user.username,
                interaction.user.id,
                interaction.user.username,
                'Quickmute',
                reason,
                durationStr
            );

            // Send DM to user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(0x808080)
                    .setTitle('You have been muted')
                    .addFields(
                        { name: 'Community', value: guild.name, inline: true },
                        { name: 'Duration', value: durationStr, inline: true },
                        { name: 'Reason', value: reason, inline: false }
                    )
                    .setTimestamp();

                await user.send({ embeds: [dmEmbed] });
            } catch (dmError) {
                console.log(`Could not send DM to ${user.username}: ${dmError.message}`);
            }

            // Mute the user
            await member.timeout(duration, `Case #${caseData.caseNumber}: ${reason}`);

            // Create response embed
            const embed = new EmbedBuilder()
                .setColor(0x808080)
                .setTitle('User Muted Successfully')
                .addFields(
                    { name: 'Case Number', value: `\`${caseData.caseNumber}\``, inline: true },
                    { name: 'Punishment Type', value: 'Quickmute', inline: true },
                    { name: 'Target', value: user.username, inline: true },
                    { name: 'Punishment State', value: 'Success', inline: true },
                    { name: 'Duration', value: durationStr, inline: true },
                    { name: 'Reason', value: reason, inline: false }
                )
                .setTimestamp();

            // Add action buttons
            const row = {
                type: 1,
                components: [
                    {
                        type: 2,
                        style: 5,
                        label: 'All Cases',
                        url: 'https://luna.oreonproject.org/punishments/cases'
                    },
                    {
                        type: 2,
                        style: 5,
                        label: 'Punishment Configurator',
                        url: 'https://luna.oreonproject.org/punishments/configure'
                    }
                ]
            };

            await interaction.reply({
                embeds: [embed],
                components: [row]
            });

        } catch (error) {
            console.error('Error in quickmute command:', error);
            await interaction.reply({
                content: 'There was an error while executing the mute command.',
                ephemeral: true
            });
        }
    }
};

function parseDuration(durationStr) {
    const regex = /^(\d+)(s|m|h|d)$/i;
    const match = durationStr.match(regex);
    
    if (!match) return null;
    
    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();
    
    switch (unit) {
        case 's': return value * 1000;
        case 'm': return value * 60 * 1000;
        case 'h': return value * 60 * 60 * 1000;
        case 'd': return value * 24 * 60 * 60 * 1000;
        default: return null;
    }
} 