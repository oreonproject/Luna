const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('createresponse')
        .setDescription('Create an auto response (Admin only)')
        .addStringOption(option =>
            option.setName('trigger')
                .setDescription('The trigger word/phrase for the auto response')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('response')
                .setDescription('The response message')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('trigger_type')
                .setDescription('How the trigger should match')
                .setRequired(false)
                .addChoices(
                    { name: 'Contains (default)', value: 'contains' },
                    { name: 'Exact Match', value: 'exact' },
                    { name: 'Starts With', value: 'starts' },
                    { name: 'Ends With', value: 'ends' },
                    { name: 'Word Match', value: 'word' }
                ))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    async execute(interaction, bot) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await interaction.reply({ 
                content: 'You need Administrator permissions to use this command!', 
                ephemeral: true 
            });
        }
        
        const trigger = interaction.options.getString('trigger').toLowerCase();
        const response = interaction.options.getString('response');
        const triggerType = interaction.options.getString('trigger_type') || 'contains';
        
        try {
            await bot.db.addAutoResponse(interaction.guild.id, trigger, response, interaction.user.id, triggerType);
            await bot.reloadCustomData();
            
            const embed = new EmbedBuilder()
                .setColor(0x3b82f6)
                .setTitle('Auto Response Created')
                .addFields(
                    { name: 'Trigger', value: trigger, inline: true },
                    { name: 'Trigger Type', value: triggerType, inline: true },
                    { name: 'Response', value: response.length > 1024 ? response.substring(0, 1021) + '...' : response },
                    { name: 'Created By', value: `<@${interaction.user.id}>`, inline: true }
                )
                .setFooter({ text: `Auto response will trigger based on ${triggerType} matching` })
                .setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error creating auto response:', error);
            await interaction.reply({ 
                content: 'An error occurred while creating the auto response.', 
                ephemeral: true 
            });
        }
    },

    async executePrefix(message, args, bot) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await message.reply('You need Administrator permissions to use this command!');
        }
        
        if (args.length < 2) {
            return await message.reply('Usage: `~createresponse <trigger> <response> [trigger_type]`\nTrigger types: contains, exact, starts, ends, word');
        }
        
        const trigger = args[0].toLowerCase();
        const triggerType = args.length > 2 && ['contains', 'exact', 'starts', 'ends', 'word'].includes(args[args.length - 1]) 
            ? args.pop() 
            : 'contains';
        const response = args.slice(1).join(' ');
        
        try {
            await bot.db.addAutoResponse(message.guild.id, trigger, response, message.author.id, triggerType);
            await bot.reloadCustomData();
            
            const embed = new EmbedBuilder()
                .setColor(0x3b82f6)
                .setTitle('Auto Response Created')
                .addFields(
                    { name: 'Trigger', value: trigger, inline: true },
                    { name: 'Trigger Type', value: triggerType, inline: true },
                    { name: 'Response', value: response.length > 1024 ? response.substring(0, 1021) + '...' : response },
                    { name: 'Created By', value: `<@${message.author.id}>`, inline: true }
                )
                .setFooter({ text: `Auto response will trigger based on ${triggerType} matching` })
                .setTimestamp();
            
            await message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error creating auto response:', error);
            await message.reply('An error occurred while creating the auto response.');
        }
    }
}; 