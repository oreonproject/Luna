const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('channelinfo')
        .setDescription('Get information about the current channel'),
    
    async execute(interaction, bot) {
        const channel = interaction.channel;
        
        const embed = new EmbedBuilder()
            .setColor(0x4f46e5)
            .setTitle(`Channel Information: #${channel.name}`)
            .addFields(
                { name: 'Channel ID', value: channel.id, inline: true },
                { name: 'Channel Type', value: this.getChannelType(channel.type), inline: true },
                { name: 'Created', value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:F>`, inline: true },
                { name: 'Position', value: channel.position?.toString() || 'N/A', inline: true },
                { name: 'NSFW', value: channel.nsfw ? 'Yes' : 'No', inline: true },
                { name: 'Slowmode', value: channel.rateLimitPerUser ? `${channel.rateLimitPerUser}s` : 'Disabled', inline: true }
            )
            .setTimestamp();
        
        if (channel.topic) {
            embed.addFields({ name: 'Topic', value: channel.topic });
        }
        
        if (channel.parent) {
            embed.addFields({ name: 'Category', value: channel.parent.name, inline: true });
        }
        
        await interaction.reply({ embeds: [embed] });
    },

    async executePrefix(message, args, bot) {
        const channel = message.channel;
        
        const embed = new EmbedBuilder()
            .setColor(0x4f46e5)
            .setTitle(`Channel Information: #${channel.name}`)
            .addFields(
                { name: 'Channel ID', value: channel.id, inline: true },
                { name: 'Channel Type', value: this.getChannelType(channel.type), inline: true },
                { name: 'Created', value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:F>`, inline: true },
                { name: 'Position', value: channel.position?.toString() || 'N/A', inline: true },
                { name: 'NSFW', value: channel.nsfw ? 'Yes' : 'No', inline: true },
                { name: 'Slowmode', value: channel.rateLimitPerUser ? `${channel.rateLimitPerUser}s` : 'Disabled', inline: true }
            )
            .setTimestamp();
        
        if (channel.topic) {
            embed.addFields({ name: 'Topic', value: channel.topic });
        }
        
        if (channel.parent) {
            embed.addFields({ name: 'Category', value: channel.parent.name, inline: true });
        }
        
        await message.reply({ embeds: [embed] });
    },

    getChannelType(type) {
        const types = {
            [ChannelType.GuildText]: 'Text Channel',
            [ChannelType.DM]: 'Direct Message',
            [ChannelType.GuildVoice]: 'Voice Channel',
            [ChannelType.GroupDM]: 'Group DM',
            [ChannelType.GuildCategory]: 'Category',
            [ChannelType.GuildAnnouncement]: 'Announcement Channel',
            [ChannelType.AnnouncementThread]: 'Announcement Thread',
            [ChannelType.PublicThread]: 'Public Thread',
            [ChannelType.PrivateThread]: 'Private Thread',
            [ChannelType.GuildStageVoice]: 'Stage Channel',
            [ChannelType.GuildForum]: 'Forum Channel'
        };
        
        return types[type] || 'Unknown';
    }
}; 