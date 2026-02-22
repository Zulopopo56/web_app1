const Vote = require('../models/Vote');

class VoteService {
    static async createVote(pollId, optionId, userId, anonymousToken) {
        const poll = await Vote.getPollStatus(pollId);
        
        if (!poll) {
            throw new Error('POLL_NOT_FOUND');
        }

        if (userId && poll.creator_id === userId) {
            throw new Error('CANNOT_VOTE_ON_OWN_POLL'); 
        }

        if (poll.status !== 'ACTIVE') {
            throw new Error('POLL_NOT_ACTIVE');
        }
        if (!userId && !anonymousToken) {
            throw new Error('MISSING_ANONYMOUS_TOKEN');
        }
        try {
            const voteId = await Vote.castVote(pollId, optionId, userId, anonymousToken);
            return voteId;
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                throw new Error('ALREADY_VOTED');
            }
            throw error;
        }
    }
}

module.exports = VoteService;