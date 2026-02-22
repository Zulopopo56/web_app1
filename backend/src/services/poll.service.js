const Poll = require('../models/Poll');
const Vote = require('../models/Vote');
const AuditService = require('./audit.service');

class PollService {
    static async getAllPolls(query, currentUserId) {
        const category = query.category || null;
        const sort = query.sort || 'newest';
        const page = parseInt(query.page) || 1;
        const limit = parseInt(query.limit) || 6;
        const offset = (page - 1) * limit;
        return await Poll.findAll(category, sort, limit, offset, currentUserId);
    }

    static async createPoll(pollData, creatorId) {
        const { title, questions } = pollData;
        if (!title || title.trim() === '') {
            throw new Error('Title is required');
        }
        if (!questions || !Array.isArray(questions) || questions.length === 0) {
            throw new Error('At least one question is required');
        }
        questions.forEach((q, index) => {
            if (!q.text || q.text.trim() === '') {
                throw new Error(`Question #${index + 1} must have text`);
            }
            if (!q.options || !Array.isArray(q.options) || q.options.length < 2) {
                throw new Error(`Question "${q.text}" must have at least 2 options`);
            }
        });
        const pollId = await Poll.createWithQuestions(pollData, creatorId);
        return pollId;
    }
    static async deletePoll(pollId, userId) {
        const poll = await Poll.findById(pollId);
        
        if (!poll) {
            throw new Error('POLL_NOT_FOUND');
        }
        if (poll.creator_id !== userId) {
            throw new Error('UNAUTHORIZED_DELETE');
        }
        return await Poll.delete(pollId);
    }
    static async getPollById(pollId, userId, voterToken) {
        const poll = await Poll.getPollWithDetails(pollId, userId, voterToken);
        if (!poll) throw new Error('POLL_NOT_FOUND');
        return poll;
    }

    static async getResults(pollId, userId) {
        const poll = await Poll.findById(pollId);
        if (!poll) throw new Error('POLL_NOT_FOUND');
        if (poll.creator_id !== userId) throw new Error('FORBIDDEN');

        return await Vote.getResultsByPoll(pollId);
    }
    static async changeStatus(pollId, newStatus, userId) {
        const poll = await Poll.findById(pollId);
        if (!poll) throw new Error('POLL_NOT_FOUND');
        if (poll.creator_id !== userId) throw new Error('FORBIDDEN');

        await Poll.updateStatus(pollId, poll.status, newStatus, userId);
    }
}

module.exports = PollService;