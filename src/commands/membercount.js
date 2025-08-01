const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('membercount')
        .setDescription('Get the current server member count'),
    
    async execute(interaction, bot) {
        const guild = interaction.guild;
        
        // Fetch all members to get accurate counts
        await guild.members.fetch();
        
        const totalMembers = guild.memberCount;
        const humanMembers = guild.members.cache.filter(member => !member.user.bot).size;
        const botMembers = guild.members.cache.filter(member => member.user.bot).size;
        const onlineMembers = guild.members.cache.filter(member => 
            member.presence?.status === 'online' || 
            member.presence?.status === 'idle' || 
            member.presence?.status === 'dnd'
        ).size;
        
        const embed = new EmbedBuilder()
            .setColor(0x10b981)
            .setTitle(`Member Count for ${guild.name}`)
            .addFields(
                { name: 'Total Members', value: totalMembers.toString(), inline: true },
                { name: 'Human Members', value: humanMembers.toString(), inline: true },
                { name: 'Bot Members', value: botMembers.toString(), inline: true },
                { name: 'Online Members', value: onlineMembers.toString(), inline: true }
            )
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    },

    async executePrefix(message, args, bot) {
        const guild = message.guild;
        
        // Fetch all members to get accurate counts
        await guild.members.fetch();
        
        const totalMembers = guild.memberCount;
        const humanMembers = guild.members.cache.filter(member => !member.user.bot).size;
        const botMembers = guild.members.cache.filter(member => member.user.bot).size;
        const onlineMembers = guild.members.cache.filter(member => 
            member.presence?.status === 'online' || 
            member.presence?.status === 'idle' || 
            member.presence?.status === 'dnd'
        ).size;
        
        const embed = new EmbedBuilder()
            .setColor(0x10b981)
            .setTitle(`Member Count for ${guild.name}`)
            .addFields(
                { name: 'Total Members', value: totalMembers.toString(), inline: true },
                { name: 'Human Members', value: humanMembers.toString(), inline: true },
                { name: 'Bot Members', value: botMembers.toString(), inline: true },
                { name: 'Online Members', value: onlineMembers.toString(), inline: true }
            )
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    }
}; 