const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const axios = require('axios');

const MEME_SUBREDDITS = ['memes', 'dankmemes', 'wholesomememes', 'me_irl', 'ProgrammerHumor'];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('meme')
        .setDescription('Get a random SFW meme from Reddit'),
    
    async execute(interaction, bot) {
        await interaction.deferReply();
        
        try {
            const meme = await this.fetchMeme();
            
            const embed = new EmbedBuilder()
                .setColor(0xff6b6b)
                .setTitle(meme.title)
                .setImage(meme.url)
                .setFooter({ text: `From r/${meme.subreddit} | Score: ${meme.score}` })
                .setTimestamp();
            
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('Error fetching meme:', error);
            await interaction.editReply('Sorry, I couldn\'t fetch a meme right now. Try again later!');
        }
    },

    async executePrefix(message, args, bot) {
        const loadingMessage = await message.reply('Fetching a meme for you...');
        
        try {
            const meme = await this.fetchMeme();
            
            const embed = new EmbedBuilder()
                .setColor(0xff6b6b)
                .setTitle(meme.title)
                .setImage(meme.url)
                .setFooter({ text: `From r/${meme.subreddit} | Score: ${meme.score}` })
                .setTimestamp();
            
            await loadingMessage.edit({ content: '', embeds: [embed] });
        } catch (error) {
            console.error('Error fetching meme:', error);
            await loadingMessage.edit('Sorry, I couldn\'t fetch a meme right now. Try again later!');
        }
    },

    async fetchMeme() {
        const randomSubreddit = MEME_SUBREDDITS[Math.floor(Math.random() * MEME_SUBREDDITS.length)];
        const response = await axios.get(`https://www.reddit.com/r/${randomSubreddit}/hot.json?limit=100`, {
            headers: {
                'User-Agent': 'Luna-Discord-Bot/1.0'
            }
        });
        
        const memes = response.data.data.children
            .map(child => child.data)
            .filter(post => {
                return !post.over_18 && 
                       !post.stickied && 
                       post.score > 50 &&
                       (post.url.endsWith('.jpg') || 
                        post.url.endsWith('.png') || 
                        post.url.endsWith('.gif') ||
                        post.url.includes('i.redd.it') ||
                        post.url.includes('imgur.com'));
            });
        
        if (memes.length === 0) {
            throw new Error('No suitable memes found');
        }
        
        const randomMeme = memes[Math.floor(Math.random() * memes.length)];
        return {
            title: randomMeme.title,
            url: randomMeme.url,
            subreddit: randomMeme.subreddit,
            score: randomMeme.score
        };
    }
}; 