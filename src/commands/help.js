const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Display all available commands'),
    
    async execute(interaction, bot) {
        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('Luna Commands')
            .setDescription('Here are all the commands you can use with Luna!')
            .addFields(
                { name: 'General Commands', value: 
                    '`~help` or `/help` - Show this help message\n' +
                    '`~joke` or `/joke` - Get a random Linux/tech joke\n' +
                    '`~meme` or `/meme` - Get a random SFW meme\n' +
                    '`~channelinfo` or `/channelinfo` - Get current channel info\n' +
                    '`~serverinfo` or `/serverinfo` - Get server information\n' +
                    '`~membercount` or `/membercount` - Get member count\n' +
                    '`~listcustom` or `/listcustom` - List custom commands and responses'
                },
                { name: 'Admin Commands - Create', value: 
                    '`~createcustom` or `/createcustom` - Create a custom command\n' +
                    '`~createresponse` or `/createresponse` - Create an auto response\n' +
                    '`~codecustom` or `/codecustom` - Create a custom command with embed'
                },
                { name: 'Admin Commands - Delete', value: 
                    '`~deletecustom` or `/deletecustom` - Delete a custom command\n' +
                    '`~deleteresponse` or `/deleteresponse` - Delete an auto response'
                },
                { name: 'Trigger Types (for auto responses)', value: 
                    '**contains** - Triggers if message contains the phrase (default)\n' +
                    '**exact** - Triggers only if message exactly matches\n' +
                    '**starts** - Triggers if message starts with the phrase\n' +
                    '**ends** - Triggers if message ends with the phrase\n' +
                    '**word** - Triggers if phrase appears as a whole word'
                }
            )
            .setFooter({ text: 'Luna Bot - Prefix: ~ | Admin commands require Administrator permissions' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async executePrefix(message, args, bot) {
        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('Luna Commands')
            .setDescription('Here are all the commands you can use with Luna!')
            .addFields(
                { name: 'General Commands', value: 
                    '`~help` or `/help` - Show this help message\n' +
                    '`~joke` or `/joke` - Get a random Linux/tech joke\n' +
                    '`~meme` or `/meme` - Get a random SFW meme\n' +
                    '`~channelinfo` or `/channelinfo` - Get current channel info\n' +
                    '`~serverinfo` or `/serverinfo` - Get server information\n' +
                    '`~membercount` or `/membercount` - Get member count'
                },
                { name: 'Admin Commands', value: 
                    '`~createcustom` or `/createcustom` - Create a custom command\n' +
                    '`~createresponse` or `/createresponse` - Create an auto response\n' +
                    '`~codecustom` or `/codecustom` - Create a custom command with embed'
                }
            )
            .setFooter({ text: 'Luna Bot - Prefix: ~' })
            .setTimestamp();

        await message.reply({ embeds: [embed] });
    }
}; 