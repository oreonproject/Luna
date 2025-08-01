const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('quickban')
        .setDescription('Quickly ban a user with a reason')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to ban')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the ban')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    async execute(interaction, bot) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const guild = interaction.guild;

        try {
            // Check if user is bannable
            const member = await guild.members.fetch(user.id);
            if (!member.bannable) {
                return interaction.reply({
                    content: 'I cannot ban this user. They may have higher permissions than me.',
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
                'Quickban',
                reason
            );

            // Send DM to user before ban
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('You have received a ban')
                    .addFields(
                        { name: 'Community', value: guild.name, inline: true },
                        { name: 'Reason', value: reason, inline: true }
                    )
                    .setTimestamp();

                await user.send({ embeds: [dmEmbed] });
            } catch (dmError) {
                console.log(`Could not send DM to ${user.username}: ${dmError.message}`);
            }

            // Ban the user
            await guild.members.ban(user.id, { reason: `Case #${caseData.caseNumber}: ${reason}` });

            // Create response embed
            const embed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('User Banned Successfully')
                .addFields(
                    { name: 'Case Number', value: `\`${caseData.caseNumber}\``, inline: true },
                    { name: 'Punishment Type', value: 'Quickban', inline: true },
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
            console.error('Error in quickban command:', error);
            await interaction.reply({
                content: 'There was an error while executing the ban command.',
                ephemeral: true
            });
        }
    }
}; 