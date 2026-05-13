const router   = require('express').Router();
const { nanoid } = require('nanoid');
const Poll     = require('../models/Poll');
const Response = require('../models/Response');
const { auth, optionalAuth } = require('../middleware/auth');


router.post('/', auth, async (req, res) => {
  try {
    const { title, description, questions, isAnonymous, expiresAt } = req.body;
    if (!title || !questions?.length)
      return res.status(400).json({ message: 'Title and at least one question required' });
    if (!expiresAt) return res.status(400).json({ message: 'Expiry date required' });

    const poll = await Poll.create({
      title, description, questions,
      isAnonymous: !!isAnonymous,
      expiresAt: new Date(expiresAt),
      creator: req.user._id,
      shareToken: nanoid(10),
    });
    res.status(201).json(poll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/my', auth, async (req, res) => {
  try {
    const polls = await Poll.find({ creator: req.user._id }).sort({ createdAt: -1 });
    const withCounts = await Promise.all(polls.map(async p => {
      const count = await Response.countDocuments({ poll: p._id });
      return { ...p.toObject(), responseCount: count };
    }));
    res.json(withCounts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/stats', async (req, res) => {
  try {
    const [polls, responses, users] = await Promise.all([
      Poll.countDocuments(),
      Response.countDocuments(),
      require('../models/User').countDocuments(),
    ]);
    res.json({ polls, responses, users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/share/:token', optionalAuth, async (req, res) => {
  try {
    const poll = await Poll.findOne({ shareToken: req.params.token }).populate('creator', 'username');
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    const now = new Date();
    const expired = now > poll.expiresAt;
    const responseCount = await Response.countDocuments({ poll: poll._id });

    if (poll.isPublished) {
      const analytics = await buildAnalytics(poll);
      return res.json({ poll, expired, responseCount, analytics, mode: 'results' });
    }

    if (expired) {
      return res.json({ poll: sanitizePoll(poll), expired: true, responseCount, mode: 'expired' });
    }

    let alreadyResponded = false;
    if (!poll.isAnonymous && req.user) {
      const existing = await Response.findOne({ poll: poll._id, respondent: req.user._id });
      alreadyResponded = !!existing;
    }

    res.json({ poll, expired: false, responseCount, alreadyResponded, mode: 'respond' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/:id', auth, async (req, res) => {
  try {
    const poll = await Poll.findOne({ _id: req.params.id, creator: req.user._id });
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    const responseCount = await Response.countDocuments({ poll: poll._id });
    res.json({ ...poll.toObject(), responseCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.put('/:id', auth, async (req, res) => {
  try {
    const poll = await Poll.findOne({ _id: req.params.id, creator: req.user._id });
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    const { title, description, questions, isAnonymous, expiresAt } = req.body;
    if (title)       poll.title = title;
    if (description !== undefined) poll.description = description;
    if (questions)   poll.questions = questions;
    if (isAnonymous !== undefined) poll.isAnonymous = isAnonymous;
    if (expiresAt)   poll.expiresAt = new Date(expiresAt);
    await poll.save();
    res.json(poll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.delete('/:id', auth, async (req, res) => {
  try {
    const poll = await Poll.findOneAndDelete({ _id: req.params.id, creator: req.user._id });
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    await Response.deleteMany({ poll: poll._id });
    res.json({ message: 'Poll deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.post('/:id/publish', auth, async (req, res) => {
  try {
    const poll = await Poll.findOne({ _id: req.params.id, creator: req.user._id });
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    poll.isPublished = true;
    await poll.save();
    const analytics = await buildAnalytics(poll);
    req.io.to(poll._id.toString()).emit('poll:published', { pollId: poll._id, analytics });
    res.json({ message: 'Results published', poll, analytics });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/:id/analytics', auth, async (req, res) => {
  try {
    const poll = await Poll.findOne({ _id: req.params.id, creator: req.user._id });
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    const analytics = await buildAnalytics(poll);
    res.json(analytics);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


async function buildAnalytics(poll) {
  const responses = await Response.find({ poll: poll._id });
  const totalResponses = responses.length;

  const questionStats = poll.questions.map(q => {
    const optionCounts = {};
    q.options.forEach(o => { optionCounts[o._id.toString()] = { text: o.text, count: 0 }; });

    let answered = 0;
    responses.forEach(r => {
      const ans = r.answers.find(a => a.questionId.toString() === q._id.toString());
      if (ans) {
        answered++;
        const key = ans.optionId.toString();
        if (optionCounts[key]) optionCounts[key].count++;
      }
    });

    const options = Object.entries(optionCounts).map(([id, v]) => ({
      optionId: id, text: v.text, count: v.count,
      percentage: answered > 0 ? Math.round((v.count / answered) * 100) : 0,
    }));

    return { questionId: q._id, text: q.text, isMandatory: q.isMandatory, answered, skipped: totalResponses - answered, options };
  });

  const daily = {};
  responses.forEach(r => {
    const day = new Date(r.submittedAt).toISOString().split('T')[0];
    daily[day] = (daily[day] || 0) + 1;
  });
  const submissionTimeline = Object.entries(daily).map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalResponses,
    questionStats,
    submissionTimeline,
    completionRate: totalResponses > 0
      ? Math.round((questionStats.filter(q => q.answered === totalResponses).length / questionStats.length) * 100)
      : 0,
  };
}

function sanitizePoll(poll) {
  const p = poll.toObject();
  return p;
}

module.exports = router;
module.exports.buildAnalytics = buildAnalytics;
