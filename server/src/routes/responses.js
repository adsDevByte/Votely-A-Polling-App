const router   = require('express').Router();
const Poll     = require('../models/Poll');
const Response = require('../models/Response');
const { optionalAuth } = require('../middleware/auth');

// ── Submit Response ──────────────────────────────────────
router.post('/:token', optionalAuth, async (req, res) => {
  try {
    const poll = await Poll.findOne({ shareToken: req.params.token });
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    // Expiry check
    if (new Date() > poll.expiresAt)
      return res.status(410).json({ message: 'This poll has expired' });

    // Published check
    if (poll.isPublished)
      return res.status(403).json({ message: 'Poll results are already published' });

    // Auth check for non-anonymous polls
    if (!poll.isAnonymous && !req.user)
      return res.status(401).json({ message: 'You must be logged in to respond to this poll' });

    // Duplicate check for authenticated polls
    if (!poll.isAnonymous && req.user) {
      const existing = await Response.findOne({ poll: poll._id, respondent: req.user._id });
      if (existing) return res.status(409).json({ message: 'You have already responded to this poll' });
    }

    const { answers } = req.body; // [{ questionId, optionId }]
    if (!Array.isArray(answers)) return res.status(400).json({ message: 'Answers must be an array' });

    // Validate mandatory questions
    for (const q of poll.questions) {
      if (q.isMandatory) {
        const ans = answers.find(a => a.questionId === q._id.toString());
        if (!ans) return res.status(400).json({ message: `Question "${q.text}" is required` });
      }
    }

    // Validate each answer references real question + option
    for (const ans of answers) {
      const question = poll.questions.id(ans.questionId);
      if (!question) return res.status(400).json({ message: 'Invalid question ID' });
      const option = question.options.id(ans.optionId);
      if (!option) return res.status(400).json({ message: 'Invalid option ID' });
    }

    const response = await Response.create({
      poll: poll._id,
      respondent: poll.isAnonymous ? null : (req.user?._id || null),
      isAnonymous: poll.isAnonymous,
      answers,
      submittedAt: new Date(),
    });

    // Emit real-time update
    const totalResponses = await Response.countDocuments({ poll: poll._id });
    const { buildAnalytics } = require('./polls');
    const analytics = await buildAnalytics(poll);
    req.io.to(poll._id.toString()).emit('response:new', { pollId: poll._id, totalResponses, analytics });

    res.status(201).json({ message: 'Response submitted successfully', responseId: response._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
