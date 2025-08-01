const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const axios = require('axios');

const JOKE_SUBREDDITS = ['linuxmemes', 'ProgrammerHumor', 'linuxmasterrace', 'techhumor'];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('joke')
        .setDescription('Get a random Linux/tech joke from Reddit'),
    
    async execute(interaction, bot) {
        await interaction.deferReply();
        
        try {
            const joke = await this.fetchJoke();
            
            const embed = new EmbedBuilder()
                .setColor(0x00ff00)
                .setTitle(joke.title)
                .setFooter({ text: `From r/${joke.subreddit}` })
                .setTimestamp();
            
            // Handle different types of posts
            if (joke.selftext && joke.selftext.trim()) {
                embed.setDescription(joke.selftext);
            } else if (joke.url && (joke.url.endsWith('.jpg') || joke.url.endsWith('.png') || joke.url.endsWith('.gif') || joke.url.includes('imgur.com') || joke.url.includes('i.redd.it'))) {
                embed.setImage(joke.url);
                embed.setDescription('Check out this image!');
            } else if (joke.url && joke.url.includes('reddit.com')) {
                embed.setDescription(`[View on Reddit](${joke.url})`);
            } else {
                embed.setDescription(`[View this post](${joke.url})`);
            }
            
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('Error fetching joke:', error);
            await interaction.editReply('Sorry, I couldn\'t fetch a joke right now. Try again later!');
        }
    },

    async executePrefix(message, args, bot) {
        const loadingMessage = await message.reply('Fetching a joke for you...');
        
        try {
            const joke = await this.fetchJoke();
            
            const embed = new EmbedBuilder()
                .setColor(0x00ff00)
                .setTitle(joke.title)
                .setFooter({ text: `From r/${joke.subreddit}` })
                .setTimestamp();
            
            // Handle different types of posts
            if (joke.selftext && joke.selftext.trim()) {
                embed.setDescription(joke.selftext);
            } else if (joke.url && (joke.url.endsWith('.jpg') || joke.url.endsWith('.png') || joke.url.endsWith('.gif') || joke.url.includes('imgur.com') || joke.url.includes('i.redd.it'))) {
                embed.setImage(joke.url);
                embed.setDescription('Check out this image!');
            } else if (joke.url && joke.url.includes('reddit.com')) {
                embed.setDescription(`[View on Reddit](${joke.url})`);
            } else {
                embed.setDescription(`[View this post](${joke.url})`);
            }
            
            await loadingMessage.edit({ content: '', embeds: [embed] });
        } catch (error) {
            console.error('Error fetching joke:', error);
            await loadingMessage.edit('Sorry, I couldn\'t fetch a joke right now. Try again later!');
        }
    },

    async fetchJoke() {
        const randomSubreddit = JOKE_SUBREDDITS[Math.floor(Math.random() * JOKE_SUBREDDITS.length)];
        const response = await axios.get(`https://www.reddit.com/r/${randomSubreddit}/hot.json?limit=100`, {
            headers: {
                'User-Agent': 'Luna-Discord-Bot/1.0'
            }
        });
        
        const posts = response.data.data.children
            .map(child => child.data)
            .filter(post => !post.over_18 && !post.stickied && post.score > 10);
        
        if (posts.length === 0) {
            throw new Error('No suitable jokes found');
        }
        
        const randomPost = posts[Math.floor(Math.random() * posts.length)];
        return {
            title: randomPost.title,
            selftext: randomPost.selftext,
            url: randomPost.url,
            subreddit: randomPost.subreddit
        };
    }
}; 