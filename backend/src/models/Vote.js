const db = require('../config/db');

class Vote {
    static async getResultsByPoll(pollId) {
        const query = `
            SELECT 
                q.id as question_id,
                q.question_text,
                o.id as option_id,
                o.option_text,
                COUNT(v.id) as vote_count
            FROM poll_questions q
            JOIN poll_options o ON q.id = o.question_id
            LEFT JOIN votes v ON o.id = v.option_id
            WHERE q.poll_id = ?
            GROUP BY q.id, o.id
            ORDER BY q.id, o.id;
        `;
        const [rows] = await db.execute(query, [pollId]);
        return rows;
    }
    static async checkUserVoted(pollId, userId, voterToken) {
        let query = 'SELECT COUNT(*) as count FROM votes WHERE poll_id = ? AND ';
        let params = [pollId];

        if (userId) {
            query += 'user_id = ?';
            params.push(userId);
        } else {
            query += 'voter_token = ?';
            params.push(voterToken);
        }

        const [rows] = await db.execute(query, params);
        return rows[0].count > 0;
    }
}

module.exports = Vote;