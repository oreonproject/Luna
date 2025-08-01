const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autorole')
        .setDescription('Configure auto role assignment')
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Set the auto role')
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('The role to automatically assign')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('disable')
                .setDescription('Disable auto role assignment'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('info')
                .setDescription('Show current auto role settings'))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

    async execute(interaction, bot) {
        const subcommand = interaction.options.getSubcommand();
        const guild = interaction.guild;

        try {
            switch (subcommand) {
                case 'set':
                    const role = interaction.options.getRole('role');
                    
                    // Check if bot can manage this role
                    if (role.position >= interaction.guild.members.me.roles.highest.position) {
                        return interaction.reply({
                            content: 'I cannot assign this role. It may be higher than my highest role.',
                            ephemeral: true
                        });
                    }

                    await bot.db.setAutoRole(guild.id, role.id, true);
                    
                    await interaction.reply({
                        content: `✅ Auto role has been set to **${role.name}**. New members will automatically receive this role.`,
                        ephemeral: true
                    });
                    break;

                case 'disable':
                    await bot.db.setAutoRole(guild.id, '', false);
                    
                    await interaction.reply({
                        content: '✅ Auto role has been disabled.',
                        ephemeral: true
                    });
                    break;

                case 'info':
                    const autoRole = await bot.db.getAutoRole(guild.id);
                    
                    if (!autoRole || !autoRole.enabled) {
                        await interaction.reply({
                            content: '❌ Auto role is currently disabled.',
                            ephemeral: true
                        });
                    } else {
                        const role = guild.roles.cache.get(autoRole.role_id);
                        if (role) {
                            await interaction.reply({
                                content: `✅ Auto role is enabled: **${role.name}**`,
                                ephemeral: true
                            });
                        } else {
                            await interaction.reply({
                                content: '❌ Auto role is configured but the role no longer exists.',
                                ephemeral: true
                            });
                        }
                    }
                    break;
            }
        } catch (error) {
            console.error('Error in autorole command:', error);
            await interaction.reply({
                content: 'There was an error while executing the autorole command.',
                ephemeral: true
            });
        }
    }
}; 