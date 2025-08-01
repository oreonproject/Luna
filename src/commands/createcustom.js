const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('createcustom')
        .setDescription('Create a custom command (Admin only)')
        .addStringOption(option =>
            option.setName('name')
                .setDescription('The name of the custom command')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('response')
                .setDescription('The response for the custom command')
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
        const response = interaction.options.getString('response');
        
        // Check if command name conflicts with built-in commands
        if (bot.commands.has(name)) {
            return await interaction.reply({ 
                content: `Cannot create custom command "${name}" - it conflicts with a built-in command!`, 
                ephemeral: true 
            });
        }
        
        try {
            await bot.db.addCustomCommand(interaction.guild.id, name, 'text', response, interaction.user.id);
            await bot.reloadCustomData();
            
            const embed = new EmbedBuilder()
                .setColor(0x22c55e)
                .setTitle('Custom Command Created')
                .addFields(
                    { name: 'Command Name', value: `~${name}`, inline: true },
                    { name: 'Response', value: response.length > 1024 ? response.substring(0, 1021) + '...' : response },
                    { name: 'Created By', value: `<@${interaction.user.id}>`, inline: true }
                )
                .setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error creating custom command:', error);
            await interaction.reply({ 
                content: 'An error occurred while creating the custom command.', 
                ephemeral: true 
            });
        }
    },

    async executePrefix(message, args, bot) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await message.reply('You need Administrator permissions to use this command!');
        }
        
        if (args.length < 2) {
            return await message.reply('Usage: `~createcustom <command_name> <response>`');
        }
        
        const name = args[0].toLowerCase();
        const response = args.slice(1).join(' ');
        
        // Check if command name conflicts with built-in commands
        if (bot.commands.has(name)) {
            return await message.reply(`Cannot create custom command "${name}" - it conflicts with a built-in command!`);
        }
        
        try {
            await bot.db.addCustomCommand(message.guild.id, name, 'text', response, message.author.id);
            await bot.reloadCustomData();
            
            const embed = new EmbedBuilder()
                .setColor(0x22c55e)
                .setTitle('Custom Command Created')
                .addFields(
                    { name: 'Command Name', value: `~${name}`, inline: true },
                    { name: 'Response', value: response.length > 1024 ? response.substring(0, 1021) + '...' : response },
                    { name: 'Created By', value: `<@${message.author.id}>`, inline: true }
                )
                .setTimestamp();
            
            await message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error creating custom command:', error);
            await message.reply('An error occurred while creating the custom command.');
        }
    }
}; 