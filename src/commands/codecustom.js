const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('codecustom')
        .setDescription('Create a custom command with embed (Admin only)')
        .addStringOption(option =>
            option.setName('name')
                .setDescription('The name of the custom command')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('title')
                .setDescription('The embed title')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('description')
                .setDescription('The embed description')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('color')
                .setDescription('The embed color (hex code, e.g., #ff0000)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('footer')
                .setDescription('The embed footer text')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    async execute(interaction, bot) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await interaction.reply({ 
                content: 'You need Administrator permissions to use this command!', 
                ephemeral: true 
            });
        }
        
        const name = interaction.options.getString('name').toLowerCase();
        const title = interaction.options.getString('title');
        const description = interaction.options.getString('description');
        const color = interaction.options.getString('color') || '#5865F2';
        const footer = interaction.options.getString('footer');
        
        // Check if command name conflicts with built-in commands
        if (bot.commands.has(name)) {
            return await interaction.reply({ 
                content: `Cannot create custom command "${name}" - it conflicts with a built-in command!`, 
                ephemeral: true 
            });
        }
        
        // Validate color format
        const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
        if (!colorRegex.test(color)) {
            return await interaction.reply({ 
                content: 'Invalid color format! Please use hex format like #ff0000', 
                ephemeral: true 
            });
        }
        
        // Create embed object
        const embedData = {
            title: title,
            description: description,
            color: parseInt(color.replace('#', ''), 16),
            timestamp: new Date().toISOString()
        };
        
        if (footer) {
            embedData.footer = { text: footer };
        }
        
        try {
            await bot.db.addCustomCommand(
                interaction.guild.id, 
                name, 
                'embed', 
                JSON.stringify(embedData), 
                interaction.user.id
            );
            await bot.reloadCustomData();
            
            const confirmEmbed = new EmbedBuilder()
                .setColor(0x22c55e)
                .setTitle('Custom Embed Command Created')
                .addFields(
                    { name: 'Command Name', value: `~${name}`, inline: true },
                    { name: 'Embed Title', value: title, inline: true },
                    { name: 'Created By', value: `<@${interaction.user.id}>`, inline: true }
                )
                .setDescription('Preview of your custom embed:')
                .setTimestamp();
            
            // Show preview of the created embed
            const previewEmbed = new EmbedBuilder(embedData);
            
            await interaction.reply({ 
                embeds: [confirmEmbed, previewEmbed] 
            });
        } catch (error) {
            console.error('Error creating custom embed command:', error);
            await interaction.reply({ 
                content: 'An error occurred while creating the custom embed command.', 
                ephemeral: true 
            });
        }
    },

    async executePrefix(message, args, bot) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await message.reply('You need Administrator permissions to use this command!');
        }
        
        if (args.length < 3) {
            return await message.reply('Usage: `~codecustom <command_name> <title> <description> [color] [footer]`\nExample: `~codecustom welcome "Welcome!" "Welcome to our server!" #00ff00 "Have fun!"`');
        }
        
        const name = args[0].toLowerCase();
        const title = args[1];
        const description = args[2];
        const color = args[3] || '#5865F2';
        const footer = args.slice(4).join(' ') || null;
        
        // Check if command name conflicts with built-in commands
        if (bot.commands.has(name)) {
            return await message.reply(`Cannot create custom command "${name}" - it conflicts with a built-in command!`);
        }
        
        // Validate color format
        const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
        if (!colorRegex.test(color)) {
            return await message.reply('Invalid color format! Please use hex format like #ff0000');
        }
        
        // Create embed object
        const embedData = {
            title: title,
            description: description,
            color: parseInt(color.replace('#', ''), 16),
            timestamp: new Date().toISOString()
        };
        
        if (footer) {
            embedData.footer = { text: footer };
        }
        
        try {
            await bot.db.addCustomCommand(
                message.guild.id, 
                name, 
                'embed', 
                JSON.stringify(embedData), 
                message.author.id
            );
            await bot.reloadCustomData();
            
            const confirmEmbed = new EmbedBuilder()
                .setColor(0x22c55e)
                .setTitle('Custom Embed Command Created')
                .addFields(
                    { name: 'Command Name', value: `~${name}`, inline: true },
                    { name: 'Embed Title', value: title, inline: true },
                    { name: 'Created By', value: `<@${message.author.id}>`, inline: true }
                )
                .setDescription('Preview of your custom embed:')
                .setTimestamp();
            
            // Show preview of the created embed
            const previewEmbed = new EmbedBuilder(embedData);
            
            await message.reply({ 
                embeds: [confirmEmbed, previewEmbed] 
            });
        } catch (error) {
            console.error('Error creating custom embed command:', error);
            await message.reply('An error occurred while creating the custom embed command.');
        }
    }
}; 