const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('quickwarn')
        .setDescription('Quickly warn a user with a reason')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the warning')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction, bot) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const guild = interaction.guild;

        try {
            // Create moderation case
            const caseData = await bot.db.createModerationCase(
                guild.id,
                user.id,
                user.username,
                interaction.user.id,
                interaction.user.username,
                'Quickwarn',
                reason
            );

            // Send DM to user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(0xFFA500)
                    .setTitle('You have received a warning')
                    .addFields(
                        { name: 'Community', value: guild.name, inline: true },
                        { name: 'Reason', value: reason, inline: true }
                    )
                    .setTimestamp();

                await user.send({ embeds: [dmEmbed] });
            } catch (dmError) {
                console.log(`Could not send DM to ${user.username}: ${dmError.message}`);
            }

            // Create response embed
            const embed = new EmbedBuilder()
                .setColor(0xFFA500)
                .setTitle('User Warned Successfully')
                .addFields(
                    { name: 'Case Number', value: `\`${caseData.caseNumber}\``, inline: true },
                    { name: 'Punishment Type', value: 'Quickwarn', inline: true },
                    { name: 'Target', value: user.username, inline: true },
                    { name: 'Punishment State', value: 'Success', inline: true },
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
            console.error('Error in quickwarn command:', error);
            await interaction.reply({
                content: 'There was an error while executing the warn command.',
                ephemeral: true
            });
        }
    }
}; 