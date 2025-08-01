const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('listcustom')
        .setDescription('List all custom commands and auto responses')
        .addStringOption(option =>
            option.setName('type')
                .setDescription('What to list')
                .setRequired(false)
                .addChoices(
                    { name: 'Custom Commands', value: 'commands' },
                    { name: 'Auto Responses', value: 'responses' },
                    { name: 'All', value: 'all' }
                )),
    
    async execute(interaction, bot) {
        const type = interaction.options.getString('type') || 'all';
        
        try {
            const customCommands = await bot.db.getCustomCommands(interaction.guild.id);
            const autoResponses = await bot.db.getAutoResponses(interaction.guild.id);
            
            const embed = new EmbedBuilder()
                .setColor(0x3b82f6)
                .setTimestamp();
            
            if (type === 'commands' || type === 'all') {
                if (customCommands.length > 0) {
                    const commandList = customCommands.map(cmd => `\`~${cmd.name}\``).join(', ');
                    embed.addFields({ 
                        name: `Custom Commands (${customCommands.length})`, 
                        value: commandList.length > 1024 ? commandList.substring(0, 1021) + '...' : commandList
                    });
                } else {
                    embed.addFields({ name: 'Custom Commands', value: 'None created yet' });
                }
            }
            
            if (type === 'responses' || type === 'all') {
                if (autoResponses.length > 0) {
                    const responseList = autoResponses.map(resp => `\`${resp.trigger}\` (${resp.trigger_type || 'contains'})`).join(', ');
                    embed.addFields({ 
                        name: `Auto Responses (${autoResponses.length})`, 
                        value: responseList.length > 1024 ? responseList.substring(0, 1021) + '...' : responseList
                    });
                } else {
                    embed.addFields({ name: 'Auto Responses', value: 'None created yet' });
                }
            }
            
            embed.setTitle(type === 'all' ? 'All Custom Content' : 
                          type === 'commands' ? 'Custom Commands' : 'Auto Responses');
            
            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error listing custom content:', error);
            await interaction.reply({ 
                content: 'An error occurred while listing custom content.', 
                ephemeral: true 
            });
        }
    },

    async executePrefix(message, args, bot) {
        const type = args[0] || 'all';
        
        if (!['commands', 'responses', 'all'].includes(type)) {
            return await message.reply('Usage: `~listcustom [commands|responses|all]`');
        }
        
        try {
            const customCommands = await bot.db.getCustomCommands(message.guild.id);
            const autoResponses = await bot.db.getAutoResponses(message.guild.id);
            
            const embed = new EmbedBuilder()
                .setColor(0x3b82f6)
                .setTimestamp();
            
            if (type === 'commands' || type === 'all') {
                if (customCommands.length > 0) {
                    const commandList = customCommands.map(cmd => `\`~${cmd.name}\``).join(', ');
                    embed.addFields({ 
                        name: `Custom Commands (${customCommands.length})`, 
                        value: commandList.length > 1024 ? commandList.substring(0, 1021) + '...' : commandList
                    });
                } else {
                    embed.addFields({ name: 'Custom Commands', value: 'None created yet' });
                }
            }
            
            if (type === 'responses' || type === 'all') {
                if (autoResponses.length > 0) {
                    const responseList = autoResponses.map(resp => `\`${resp.trigger}\` (${resp.trigger_type || 'contains'})`).join(', ');
                    embed.addFields({ 
                        name: `Auto Responses (${autoResponses.length})`, 
                        value: responseList.length > 1024 ? responseList.substring(0, 1021) + '...' : responseList
                    });
                } else {
                    embed.addFields({ name: 'Auto Responses', value: 'None created yet' });
                }
            }
            
            embed.setTitle(type === 'all' ? 'All Custom Content' : 
                          type === 'commands' ? 'Custom Commands' : 'Auto Responses');
            
            await message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error listing custom content:', error);
            await message.reply('An error occurred while listing custom content.');
        }
    }
}; 