const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deleteresponse')
        .setDescription('Delete an auto response (Admin only)')
        .addStringOption(option =>
            option.setName('trigger')
                .setDescription('The trigger word/phrase to delete')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    async execute(interaction, bot) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await interaction.reply({ 
                content: 'You need Administrator permissions to use this command!', 
                ephemeral: true 
            });
        }
        
        const trigger = interaction.options.getString('trigger').toLowerCase();
        
        try {
            const deleted = await bot.db.deleteAutoResponse(interaction.guild.id, trigger);
            
            if (deleted) {
                await bot.reloadCustomData();
                
                const embed = new EmbedBuilder()
                    .setColor(0xff4444)
                    .setTitle('Auto Response Deleted')
                    .addFields(
                        { name: 'Trigger', value: trigger, inline: true },
                        { name: 'Deleted By', value: `<@${interaction.user.id}>`, inline: true }
                    )
                    .setTimestamp();
                
                await interaction.reply({ embeds: [embed] });
            } else {
                await interaction.reply({ 
                    content: `No auto response found with trigger: \`${trigger}\``, 
                    ephemeral: true 
                });
            }
        } catch (error) {
            console.error('Error deleting auto response:', error);
            await interaction.reply({ 
                content: 'An error occurred while deleting the auto response.', 
                ephemeral: true 
            });
        }
    },

    async executePrefix(message, args, bot) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await message.reply('You need Administrator permissions to use this command!');
        }
        
        if (args.length === 0) {
            return await message.reply('Usage: `~deleteresponse <trigger>`');
        }
        
        const trigger = args.join(' ').toLowerCase();
        
        try {
            const deleted = await bot.db.deleteAutoResponse(message.guild.id, trigger);
            
            if (deleted) {
                await bot.reloadCustomData();
                
                const embed = new EmbedBuilder()
                    .setColor(0xff4444)
                    .setTitle('Auto Response Deleted')
                    .addFields(
                        { name: 'Trigger', value: trigger, inline: true },
                        { name: 'Deleted By', value: `<@${message.author.id}>`, inline: true }
                    )
                    .setTimestamp();
                
                await message.reply({ embeds: [embed] });
            } else {
                await message.reply(`No auto response found with trigger: \`${trigger}\``);
            }
        } catch (error) {
            console.error('Error deleting auto response:', error);
            await message.reply('An error occurred while deleting the auto response.');
        }
    }
}; 