const PollService = require('../services/poll.service');

class PollController {
    static async getAllPolls(req, res, next) {
        try {
            const result = await PollService.getAllPolls(req.query, req.user?.userId);
            res.status(200).json({ success: true, data: result.polls, total: result.total });
        } catch (error) {
            next(error);
        }
    }

    static async createPoll(req, res, next) {
        try {
            const creatorId = req.user.userId; 
            const pollId = await PollService.createPoll(req.body, creatorId);
            
            res.status(201).json({ 
                success: true, 
                message: 'Poll created successfully', 
                pollId 
            });
        } catch (error) {
            // Обработка ошибок валидации (теперь их три вида)
            if (['TITLE_REQUIRED', 'AT_LEAST_ONE_QUESTION'].includes(error.message) || error.message.includes('at least 2 options')) {
                return res.status(400).json({ success: false, message: error.message });
            }
            next(error);
        }
    }

    static async updateStatus(req, res, next) {
        try {
            const { status } = req.body;
            const pollId = req.params.id;
            const userId = req.user.userId;
            await PollService.changeStatus(pollId, status, userId);
            
            res.json({ success: true, message: `Poll status changed to ${status}` });
        } catch (error) {
            if (error.message === 'POLL_NOT_FOUND') return res.status(404).json({ success: false, message: 'Poll not found' });
            if (error.message === 'FORBIDDEN') return res.status(403).json({ success: false, message: 'No permission to change status' });
            next(error);
        }
    }

    static async deletePoll(req, res, next) {
        try {
            const pollId = req.params.id;
            const userId = req.user.userId;

            await PollService.deletePoll(pollId, userId);
            
            res.json({ success: true, message: 'Poll deleted successfully' });
        } catch (error) {
            if (error.message === 'POLL_NOT_FOUND') return res.status(404).json({ success: false, message: 'Poll not found' });
            if (error.message === 'FORBIDDEN') return res.status(403).json({ success: false, message: 'No permission to delete' });
            next(error);
        }
    }

    static async getPollById(req, res, next) {
        try {
            const voterToken = req.query.voterToken || null;
            const poll = await PollService.getPollById(req.params.id, req.user?.userId, voterToken);
            res.status(200).json({ success: true, data: poll });
        } catch (error) {
            if (error.message === 'POLL_NOT_FOUND') return res.status(404).json({ success: false, message: 'Poll not found' });
            next(error);
        }
    }

    static async getResults(req, res, next) {
        try {
            const results = await PollService.getResults(req.params.id, req.user.userId);
            res.json({ success: true, data: results });
        } catch (error) {
            if (error.message === 'FORBIDDEN') return res.status(403).json({ success: false, message: 'Author only' });
            next(error);
        }
    }
}

module.exports = PollController;