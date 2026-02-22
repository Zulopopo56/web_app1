const db = require('../config/db');

class Poll {
    static async findAll(category, sort, limit = 10, offset = 0, currentUserId = null) {
        let query = `
            SELECT p.*, c.name as category_name, u.username as creator_name 
            FROM polls p
            JOIN categories c ON p.category_id = c.id
            JOIN users u ON p.creator_id = u.id
            WHERE (p.is_public = 1 OR p.creator_id = ?) -- <-- СКРЫВАЕМ ЧУЖИЕ ПРИВАТНЫЕ ОПРОСЫ
        `;
        const queryParams = [currentUserId];
        if (category) {
            query += ` WHERE c.name = ?`;
            queryParams.push(category);
        }
        if (sort === 'oldest') {
            query += ` ORDER BY p.created_at ASC`;
        } else if (sort === 'status') {
            query += ` ORDER BY p.status DESC`;
        } else {
            query += ` ORDER BY p.created_at DESC`;
        }
        query += ` LIMIT ${Number(limit)} OFFSET ${Number(offset)}`;
        const [rows] = await db.execute(query, queryParams);
        let countQuery = `SELECT COUNT(*) as total FROM polls p JOIN categories c ON p.category_id = c.id`;
        const countParams = [];
        if (category) {
            countQuery += ` WHERE c.name = ?`;
            countParams.push(category);
        }
        const [countResult] = await db.execute(countQuery, countParams);

        return {
            polls: rows,
            total: countResult[0].total
        };
    }

    static async createWithQuestions(pollData, creatorId) {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            const [pollResult] = await connection.execute(
                'INSERT INTO polls (title, description, category_id, creator_id, is_anonymous, is_public, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [
                    pollData.title, 
                    pollData.description, 
                    pollData.categoryId, 
                    creatorId,
                    pollData.isAnonymous ? 1 : 0,
                    pollData.isPublic ? 1 : 0,
                    'ACTIVE'
                ]
            );
            const pollId = pollResult.insertId;
            await connection.execute(
                'INSERT INTO poll_status_history (poll_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?)',
                [pollId, null, 'ACTIVE', creatorId]
            );
            for (const question of pollData.questions) {
                const [qResult] = await connection.execute(
                    'INSERT INTO poll_questions (poll_id, question_text) VALUES (?, ?)',
                    [pollId, question.text]
                );
                const questionId = qResult.insertId;
                for (const optionText of question.options) {
                    await connection.execute(
                        'INSERT INTO poll_options (question_id, option_text) VALUES (?, ?)',
                        [questionId, optionText]
                    );
                }
            }

            await connection.commit();
            return pollId;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
    static async findById(pollId) {
        const [rows] = await db.execute('SELECT * FROM polls WHERE id = ?', [pollId]);
        return rows[0];
    }

    static async updateStatus(pollId, oldStatus, newStatus, changedBy) {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();
            await connection.execute(
                'UPDATE polls SET status = ? WHERE id = ?',
                [newStatus, pollId]
            );
            await connection.execute(
                'INSERT INTO poll_status_history (poll_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?)',
                [pollId, oldStatus, newStatus, changedBy]
            );

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    static async delete(pollId) {
        await db.execute('DELETE FROM polls WHERE id = ?', [pollId]);
    }

    static async getPollWithDetails(pollId, userId = null, voterToken = null) {
        const [pollRows] = await db.execute('SELECT * FROM polls WHERE id = ?', [pollId]);
        if (!pollRows.length) return null;
        const poll = pollRows[0];
        const [questions] = await db.execute('SELECT id, question_text FROM poll_questions WHERE poll_id = ?', [pollId]);
        for (let q of questions) {
            const [options] = await db.execute('SELECT id, option_text FROM poll_options WHERE question_id = ?', [q.id]);
            q.options = options;
            if (userId || voterToken) {
                let voteQuery = 'SELECT option_id FROM votes WHERE question_id = ? AND ';
                let voteParams = [q.id];
                
                if (userId) {
                    voteQuery += 'user_id = ?';
                    voteParams.push(userId);
                } else {
                    voteQuery += 'voter_token = ?';
                    voteParams.push(voterToken);
                }

                const [userVote] = await db.execute(voteQuery, voteParams);
                q.userAnswer = userVote.length > 0 ? userVote[0].option_id : null;
            }
        }
        
        poll.questions = questions;
        return poll;
    }

    static async submitVotes(pollId, userId, voterToken, answers) {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();
            if (userId) {
                await connection.execute('DELETE FROM votes WHERE poll_id = ? AND user_id = ?', [pollId, userId]);
            } else if (voterToken) {
                await connection.execute('DELETE FROM votes WHERE poll_id = ? AND voter_token = ?', [pollId, voterToken]);
            }
            for (const ans of answers) {
                await connection.execute(
                    'INSERT INTO votes (poll_id, question_id, option_id, user_id, voter_token) VALUES (?, ?, ?, ?, ?)',
                    [pollId, ans.questionId, ans.optionId, userId || null, voterToken || null]
                );
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
}

module.exports = Poll;