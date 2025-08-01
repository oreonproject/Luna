require('dotenv').config();
const { Client, GatewayIntentBits, Collection, REST, Routes, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const cors = require('cors');
const Database = require('./database');

class LunaBot {
    constructor() {
        this.client = new Client({
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.MessageContent,
                GatewayIntentBits.GuildMembers
            ]
        });
        
        this.commands = new Collection();
        this.customCommands = new Collection();
        this.autoResponses = new Collection();
        this.prefix = process.env.PREFIX || '~';
        this.db = new Database();
        
        this.init();
        this.setupWebServer();
    }

    async init() {
        await this.loadCommands();
        await this.loadCustomData();
        this.setupEventListeners();
        await this.registerSlashCommands();
        this.client.login(process.env.DISCORD_TOKEN);
    }

    setupWebServer() {
        this.app = express();
        this.app.set('view engine', 'ejs');
        this.app.set('views', path.join(__dirname, 'views'));
        
        // Middleware
        this.app.use(express.static(path.join(__dirname, 'public')));
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        this.app.use(cors());
        
        // Session configuration
        this.app.use(session({
            secret: process.env.SESSION_SECRET || 'your-secret-key',
            resave: false,
            saveUninitialized: false,
            cookie: { secure: process.env.NODE_ENV === 'production' }
        }));
        
        // Passport configuration
        this.app.use(passport.initialize());
        this.app.use(passport.session());
        
        passport.use(new DiscordStrategy({
            clientID: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET,
            callbackURL: process.env.CALLBACK_URL || 'http://localhost:3000/auth/discord/callback',
            scope: ['identify', 'guilds', 'guilds.join']
        }, (accessToken, refreshToken, profile, done) => {
            return done(null, profile);
        }));
        
        passport.serializeUser((user, done) => {
            done(null, user);
        });
        
        passport.deserializeUser((user, done) => {
            done(null, user);
        });
        
        // Routes
        this.setupRoutes();
        
        // Start server
        const PORT = process.env.PORT || 3000;
        this.app.listen(PORT, () => {
            console.log(`Web server running on port ${PORT}`);
        });
    }

    setupRoutes() {
        // Auth routes
        this.app.get('/auth/discord', passport.authenticate('discord'));
        
        this.app.get('/auth/discord/callback', 
            passport.authenticate('discord', { failureRedirect: '/punishments/cases' }),
            (req, res) => res.redirect('/punishments/configure')
        );
        
        this.app.get('/logout', (req, res) => {
            req.logout(() => {
                res.redirect('/punishments/cases');
            });
        });
        
        // Redirect root to cases
        this.app.get('/', (req, res) => {
            res.redirect('/punishments/cases');
        });
        
        // Cases list (public)
        this.app.get('/punishments/cases', async (req, res) => {
            try {
                const cases = await this.db.getModerationCases(null, 100);
                const error = req.query.error;
                res.render('cases', { cases, user: req.user, error });
            } catch (error) {
                console.error('Error fetching cases:', error);
                res.status(500).render('error', { error: 'Failed to load cases' });
            }
        });
        
        // Punishment configurator (requires auth)
        this.app.get('/punishments/configure', this.ensureAuth, async (req, res) => {
            try {
                const configs = await this.db.getPunishmentConfigs();
                const error = req.query.error;
                res.render('configurator', { configs, user: req.user, error });
            } catch (error) {
                console.error('Error loading configurator:', error);
                res.status(500).render('error', { error: 'Failed to load configurator' });
            }
        });
        
        // API routes for configurator
        this.app.post('/api/punishment-config', this.ensureAuth, async (req, res) => {
            try {
                const { configName, punishmentType, duration, reason, dmMessage, similarUsernameDetection, banEvasionDetection } = req.body;
                
                await this.db.addPunishmentConfig(
                    req.user.guilds[0].id, // Assuming first guild
                    configName,
                    punishmentType,
                    duration,
                    reason,
                    dmMessage,
                    similarUsernameDetection === 'true',
                    banEvasionDetection === 'true',
                    req.user.id
                );
                
                res.json({ success: true });
            } catch (error) {
                console.error('Error saving config:', error);
                res.status(500).json({ error: 'Failed to save configuration' });
            }
        });
        
        this.app.delete('/api/punishment-config/:name', this.ensureAuth, async (req, res) => {
            try {
                await this.db.deletePunishmentConfig(req.user.guilds[0].id, req.params.name);
                res.json({ success: true });
            } catch (error) {
                console.error('Error deleting config:', error);
                res.status(500).json({ error: 'Failed to delete configuration' });
            }
        });
    }

    ensureAuth(req, res, next) {
        if (req.isAuthenticated()) {
            console.log('User authenticated:', req.user.id);
            console.log('User guilds:', req.user.guilds);
            
            // Check if user has required roles or is server owner/admin in the specific guild
            const targetGuildId = '1362307005166915619';
            const requiredRoles = ['1362337674270343371', '1362337498705035415', '1362309583640461373'];
            
            // Find the target guild
            const targetGuild = req.user.guilds.find(guild => guild.id === targetGuildId);
            
            if (targetGuild) {
                console.log(`Found target guild: ${targetGuild.name} (${targetGuild.id})`);
                
                // Check if user is owner (permissions: 2147483647 means full permissions)
                if (targetGuild.owner || targetGuild.permissions === 2147483647) {
                    console.log(`User is owner/admin of target guild: ${targetGuild.name}`);
                    return next();
                }
                
                // Check for specific roles if they exist
                if (targetGuild.roles && Array.isArray(targetGuild.roles)) {
                    const hasRole = requiredRoles.some(roleId => targetGuild.roles.includes(roleId));
                    if (hasRole) {
                        console.log(`User has required role in target guild: ${targetGuild.name}`);
                        return next();
                    }
                }
                
                console.log('User does not have required permissions in target guild');
                return res.redirect('/punishments/cases?error=unauthorized');
            } else {
                console.log(`User is not a member of target guild: ${targetGuildId}`);
                return res.redirect('/punishments/cases?error=unauthorized');
            }
        }
        console.log('User not authenticated, redirecting to Discord OAuth');
        res.redirect('/auth/discord');
    }

    async loadCommands() {
        const commandsPath = path.join(__dirname, 'commands');
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            
            if ('data' in command && 'execute' in command) {
                this.commands.set(command.data.name, command);
            }
        }
    }

    async loadCustomData() {
        const customCommands = await this.db.getCustomCommands();
        const autoResponses = await this.db.getAutoResponses();
        
        customCommands.forEach(cmd => {
            this.customCommands.set(cmd.name, cmd);
        });
        
        autoResponses.forEach(response => {
            this.autoResponses.set(response.trigger, response);
        });
    }

    async registerSlashCommands() {
        const commands = [];
        this.commands.forEach(command => {
            commands.push(command.data.toJSON());
        });

        const rest = new REST().setToken(process.env.DISCORD_TOKEN);
        
        try {
            console.log('Started refreshing application (/) commands.');
            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: commands }
            );
            console.log('Successfully reloaded application (/) commands.');
        } catch (error) {
            console.error(error);
        }
    }

    setupEventListeners() {
        this.client.once('ready', () => {
            console.log(`Luna is online! Logged in as ${this.client.user.tag}`);
            this.client.user.setActivity('~help for commands', { type: ActivityType.Listening });
        });

        this.client.on('interactionCreate', async (interaction) => {
            if (!interaction.isChatInputCommand()) return;

            const command = this.commands.get(interaction.commandName);
            if (!command) return;

            try {
                await command.execute(interaction, this);
            } catch (error) {
                console.error(error);
                const errorMessage = 'There was an error while executing this command!';
                
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: errorMessage, ephemeral: true });
                } else {
                    await interaction.reply({ content: errorMessage, ephemeral: true });
                }
            }
        });

        // Auto role functionality
        this.client.on('guildMemberAdd', async (member) => {
            try {
                const autoRole = await this.db.getAutoRole(member.guild.id);
                if (autoRole && autoRole.enabled && autoRole.role_id) {
                    const role = member.guild.roles.cache.get(autoRole.role_id);
                    if (role && !member.roles.cache.has(role.id)) {
                        await member.roles.add(role, 'Auto role assignment');
                        console.log(`Auto role assigned to ${member.user.tag}`);
                    }
                }
            } catch (error) {
                console.error('Error assigning auto role:', error);
            }
        });

        // Check existing members for auto role
        this.client.on('ready', async () => {
            console.log('Checking existing members for auto role...');
            for (const guild of this.client.guilds.cache.values()) {
                try {
                    const autoRole = await this.db.getAutoRole(guild.id);
                    if (autoRole && autoRole.enabled && autoRole.role_id) {
                        const role = guild.roles.cache.get(autoRole.role_id);
                        if (role) {
                            const membersWithoutRole = guild.members.cache.filter(member => 
                                !member.roles.cache.has(role.id)
                            );
                            
                            for (const member of membersWithoutRole.values()) {
                                try {
                                    await member.roles.add(role, 'Auto role assignment for existing member');
                                    console.log(`Auto role assigned to existing member ${member.user.tag}`);
                                } catch (error) {
                                    console.error(`Failed to assign auto role to ${member.user.tag}:`, error);
                                }
                            }
                        }
                    }
                } catch (error) {
                    console.error(`Error checking auto role for guild ${guild.name}:`, error);
                }
            }
        });

        this.client.on('messageCreate', async (message) => {
            if (message.author.bot) return;

            // Check for auto responses
            const messageContent = message.content.toLowerCase();
            for (const [trigger, response] of this.autoResponses) {
                const triggerType = response.trigger_type || 'contains';
                let shouldTrigger = false;

                switch (triggerType) {
                    case 'exact':
                        shouldTrigger = messageContent === trigger.toLowerCase();
                        break;
                    case 'starts':
                        shouldTrigger = messageContent.startsWith(trigger.toLowerCase());
                        break;
                    case 'ends':
                        shouldTrigger = messageContent.endsWith(trigger.toLowerCase());
                        break;
                    case 'word':
                        const words = messageContent.split(/\s+/);
                        shouldTrigger = words.includes(trigger.toLowerCase());
                        break;
                    case 'contains':
                    default:
                        shouldTrigger = messageContent.includes(trigger.toLowerCase());
                        break;
                }

                if (shouldTrigger) {
                    await message.reply(response.response);
                    return;
                }
            }

            // Check for prefix commands
            if (!message.content.startsWith(this.prefix)) return;

            const args = message.content.slice(this.prefix.length).trim().split(/ +/);
            const commandName = args.shift().toLowerCase();

            // Check built-in commands
            const command = this.commands.get(commandName);
            if (command && command.executePrefix) {
                try {
                    await command.executePrefix(message, args, this);
                } catch (error) {
                    console.error(error);
                    await message.reply('There was an error while executing this command!');
                }
                return;
            }

            // Check custom commands
            const customCommand = this.customCommands.get(commandName);
            if (customCommand) {
                if (customCommand.type === 'text') {
                    await message.reply(customCommand.response);
                } else if (customCommand.type === 'embed') {
                    const embed = JSON.parse(customCommand.response);
                    await message.reply({ embeds: [embed] });
                }
            }
        });
    }

    async reloadCustomData() {
        this.customCommands.clear();
        this.autoResponses.clear();
        await this.loadCustomData();
    }
}

new LunaBot(); 