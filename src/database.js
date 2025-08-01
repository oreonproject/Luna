const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
    constructor() {
        this.db = new sqlite3.Database(path.join(__dirname, '..', 'luna.db'));
        this.init();
    }

    init() {
        this.db.serialize(() => {
            // Custom commands table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS custom_commands (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    type TEXT NOT NULL,
                    response TEXT NOT NULL,
                    created_by TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(guild_id, name)
                )
            `);

            // Auto responses table with trigger_type column
            this.db.run(`
                CREATE TABLE IF NOT EXISTS auto_responses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    trigger TEXT NOT NULL,
                    trigger_type TEXT NOT NULL DEFAULT 'contains',
                    response TEXT NOT NULL,
                    created_by TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(guild_id, trigger)
                )
            `);

            // Moderation cases table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS moderation_cases (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    case_number INTEGER NOT NULL,
                    guild_id TEXT NOT NULL,
                    target_id TEXT NOT NULL,
                    target_username TEXT NOT NULL,
                    moderator_id TEXT NOT NULL,
                    moderator_username TEXT NOT NULL,
                    punishment_type TEXT NOT NULL,
                    reason TEXT,
                    duration TEXT,
                    active BOOLEAN DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(guild_id, case_number)
                )
            `);

            // Auto role settings table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS auto_role_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    role_id TEXT NOT NULL,
                    enabled BOOLEAN DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(guild_id)
                )
            `);

            // Punishment configurations table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS punishment_configs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    guild_id TEXT NOT NULL,
                    config_name TEXT NOT NULL,
                    punishment_type TEXT NOT NULL,
                    duration TEXT,
                    reason TEXT,
                    dm_message TEXT,
                    similar_username_detection BOOLEAN DEFAULT 0,
                    ban_evasion_detection BOOLEAN DEFAULT 0,
                    created_by TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(guild_id, config_name)
                )
            `);

            // Add trigger_type column if it doesn't exist (for existing databases)
            this.db.run(`
                ALTER TABLE auto_responses ADD COLUMN trigger_type TEXT DEFAULT 'contains'
            `, (err) => {
                // Ignore error if column already exists
            });
        });
    }

    // Custom Commands
    async addCustomCommand(guildId, name, type, response, createdBy) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare(`
                INSERT OR REPLACE INTO custom_commands 
                (guild_id, name, type, response, created_by) 
                VALUES (?, ?, ?, ?, ?)
            `);
            
            stmt.run([guildId, name, type, response, createdBy], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
            
            stmt.finalize();
        });
    }

    async getCustomCommands(guildId = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM custom_commands';
            let params = [];
            
            if (guildId) {
                query += ' WHERE guild_id = ?';
                params.push(guildId);
            }
            
            this.db.all(query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async deleteCustomCommand(guildId, name) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare('DELETE FROM custom_commands WHERE guild_id = ? AND name = ?');
            
            stmt.run([guildId, name], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes > 0);
                }
            });
            
            stmt.finalize();
        });
    }

    // Auto Responses
    async addAutoResponse(guildId, trigger, response, createdBy, triggerType = 'contains') {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare(`
                INSERT OR REPLACE INTO auto_responses 
                (guild_id, trigger, response, created_by, trigger_type) 
                VALUES (?, ?, ?, ?, ?)
            `);
            
            stmt.run([guildId, trigger, response, createdBy, triggerType], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
            
            stmt.finalize();
        });
    }

    async getAutoResponses(guildId = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM auto_responses';
            let params = [];
            
            if (guildId) {
                query += ' WHERE guild_id = ?';
                params.push(guildId);
            }
            
            this.db.all(query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async deleteAutoResponse(guildId, trigger) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare('DELETE FROM auto_responses WHERE guild_id = ? AND trigger = ?');
            
            stmt.run([guildId, trigger], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes > 0);
                }
            });
            
            stmt.finalize();
        });
    }

    // Moderation Cases
    async createModerationCase(guildId, targetId, targetUsername, moderatorId, moderatorUsername, punishmentType, reason, duration = null) {
        return new Promise((resolve, reject) => {
            // Get next case number
            this.db.get('SELECT MAX(case_number) as max_case FROM moderation_cases WHERE guild_id = ?', [guildId], (err, row) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                const nextCaseNumber = (row.max_case || 0) + 1;
                
                const stmt = this.db.prepare(`
                    INSERT INTO moderation_cases 
                    (case_number, guild_id, target_id, target_username, moderator_id, moderator_username, punishment_type, reason, duration) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);
                
                stmt.run([nextCaseNumber, guildId, targetId, targetUsername, moderatorId, moderatorUsername, punishmentType, reason, duration], function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve({ id: this.lastID, caseNumber: nextCaseNumber });
                    }
                });
                
                stmt.finalize();
            });
        });
    }

    async getModerationCases(guildId = null, limit = 50) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM moderation_cases';
            let params = [];
            
            if (guildId) {
                query += ' WHERE guild_id = ?';
                params.push(guildId);
            }
            
            query += ' ORDER BY created_at DESC LIMIT ?';
            params.push(limit);
            
            this.db.all(query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async getModerationCase(guildId, caseNumber) {
        return new Promise((resolve, reject) => {
            this.db.get('SELECT * FROM moderation_cases WHERE guild_id = ? AND case_number = ?', [guildId, caseNumber], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Auto Role Settings
    async setAutoRole(guildId, roleId, enabled = true) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare(`
                INSERT OR REPLACE INTO auto_role_settings 
                (guild_id, role_id, enabled) 
                VALUES (?, ?, ?)
            `);
            
            stmt.run([guildId, roleId, enabled ? 1 : 0], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
            
            stmt.finalize();
        });
    }

    async getAutoRole(guildId) {
        return new Promise((resolve, reject) => {
            this.db.get('SELECT * FROM auto_role_settings WHERE guild_id = ?', [guildId], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Punishment Configurations
    async addPunishmentConfig(guildId, configName, punishmentType, duration, reason, dmMessage, similarUsernameDetection, banEvasionDetection, createdBy) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare(`
                INSERT OR REPLACE INTO punishment_configs 
                (guild_id, config_name, punishment_type, duration, reason, dm_message, similar_username_detection, ban_evasion_detection, created_by) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            
            stmt.run([guildId, configName, punishmentType, duration, reason, dmMessage, similarUsernameDetection ? 1 : 0, banEvasionDetection ? 1 : 0, createdBy], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.lastID);
                }
            });
            
            stmt.finalize();
        });
    }

    async getPunishmentConfigs(guildId = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM punishment_configs';
            let params = [];
            
            if (guildId) {
                query += ' WHERE guild_id = ?';
                params.push(guildId);
            }
            
            this.db.all(query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    async deletePunishmentConfig(guildId, configName) {
        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare('DELETE FROM punishment_configs WHERE guild_id = ? AND config_name = ?');
            
            stmt.run([guildId, configName], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes > 0);
                }
            });
            
            stmt.finalize();
        });
    }

    close() {
        this.db.close();
    }
}

module.exports = Database; 