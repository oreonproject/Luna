const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deletecustom')
        .setDescription('Delete a custom command (Admin only)')
        .addStringOption(option =>
            option.setName('name')
                .setDescription('The name of the custom command to delete')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    async execute(interaction, bot) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await interaction.reply({ 
                content: 'You need Administrator permissions to use this command!', 
                ephemeral: true 
            });
        }
        
        const name = interaction.options.getString('name').toLowerCase();
        
        try {
            const deleted = await bot.db.deleteCustomCommand(interaction.guild.id, name);
            
            if (deleted) {
                await bot.reloadCustomData();
                
                const embed = new EmbedBuilder()
                    .setColor(0xff4444)
                    .setTitle('Custom Command Deleted')
                    .addFields(
                        { name: 'Command Name', value: `~${name}`, inline: true },
                        { name: 'Deleted By', value: `<@${interaction.user.id}>`, inline: true }
                    )
                    .setTimestamp();
                
                await interaction.reply({ embeds: [embed] });
            } else {
                await interaction.reply({ 
                    content: `No custom command found with name: \`${name}\``, 
                    ephemeral: true 
                });
            }
        } catch (error) {
            console.error('Error deleting custom command:', error);
            await interaction.reply({ 
                content: 'An error occurred while deleting the custom command.', 
                ephemeral: true 
            });
        }
    },

    async executePrefix(message, args, bot) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await message.reply('You need Administrator permissions to use this command!');
        }
        
        if (args.length === 0) {
            return await message.reply('Usage: `~deletecustom <command_name>`');
        }
        
        const name = args[0].toLowerCase();
        
        try {
            const deleted = await bot.db.deleteCustomCommand(message.guild.id, name);
            
            if (deleted) {
                await bot.reloadCustomData();
                
                const embed = new EmbedBuilder()
                    .setColor(0xff4444)
                    .setTitle('Custom Command Deleted')
                    .addFields(
                        { name: 'Command Name', value: `~${name}`, inline: true },
                        { name: 'Deleted By', value: `<@${message.author.id}>`, inline: true }
                    )
                    .setTimestamp();
                
                await message.reply({ embeds: [embed] });
            } else {
                await message.reply(`No custom command found with name: \`${name}\``);
            }
        } catch (error) {
            console.error('Error deleting custom command:', error);
            await message.reply('An error occurred while deleting the custom command.');
        }
    }
}; 