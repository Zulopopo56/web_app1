const Poll = require('../models/Poll');

class VoteController {
    static async castVote(req, res, next) {
        try {
            const pollId = req.params.id;
            const { answers, voterToken } = req.body; 
            
            const userId = req.user ? req.user.userId : null;
            if (!answers || !Array.isArray(answers) || answers.length === 0) {
                return res.status(400).json({ success: false, message: 'You must select answer options' });
            }
            await Poll.submitVotes(pollId, userId, voterToken, answers);

            res.status(201).json({
                success: true,
                message: 'Vote successfully submitted!',
                voterToken: voterToken
            });

        } catch (error) {
            if (error.message === 'ALREADY_VOTED') {
                return res.status(409).json({ success: false, message: 'You have already voted in this poll' });
            }
            next(error);
        }
    }
}
module.exports = VoteController;