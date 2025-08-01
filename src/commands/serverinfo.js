const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Get information about the current server'),
    
    async execute(interaction, bot) {
        const guild = interaction.guild;
        
        const embed = new EmbedBuilder()
            .setColor(0x7c3aed)
            .setTitle(`Server Information: ${guild.name}`)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .addFields(
                { name: 'Server ID', value: guild.id, inline: true },
                { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
                { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
                { name: 'Members', value: guild.memberCount.toString(), inline: true },
                { name: 'Channels', value: guild.channels.cache.size.toString(), inline: true },
                { name: 'Roles', value: guild.roles.cache.size.toString(), inline: true },
                { name: 'Boost Level', value: `Level ${guild.premiumTier}`, inline: true },
                { name: 'Boost Count', value: guild.premiumSubscriptionCount?.toString() || '0', inline: true },
                { name: 'Verification Level', value: this.getVerificationLevel(guild.verificationLevel), inline: true }
            )
            .setTimestamp();
        
        if (guild.description) {
            embed.addFields({ name: 'Description', value: guild.description });
        }
        
        await interaction.reply({ embeds: [embed] });
    },

    async executePrefix(message, args, bot) {
        const guild = message.guild;
        
        const embed = new EmbedBuilder()
            .setColor(0x7c3aed)
            .setTitle(`Server Information: ${guild.name}`)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .addFields(
                { name: 'Server ID', value: guild.id, inline: true },
                { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
                { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
                { name: 'Members', value: guild.memberCount.toString(), inline: true },
                { name: 'Channels', value: guild.channels.cache.size.toString(), inline: true },
                { name: 'Roles', value: guild.roles.cache.size.toString(), inline: true },
                { name: 'Boost Level', value: `Level ${guild.premiumTier}`, inline: true },
                { name: 'Boost Count', value: guild.premiumSubscriptionCount?.toString() || '0', inline: true },
                { name: 'Verification Level', value: this.getVerificationLevel(guild.verificationLevel), inline: true }
            )
            .setTimestamp();
        
        if (guild.description) {
            embed.addFields({ name: 'Description', value: guild.description });
        }
        
        await message.reply({ embeds: [embed] });
    },

    getVerificationLevel(level) {
        const levels = {
            0: 'None',
            1: 'Low',
            2: 'Medium',
            3: 'High',
            4: 'Very High'
        };
        
        return levels[level] || 'Unknown';
    }
}; 