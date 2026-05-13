const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  optionId:   { type: mongoose.Schema.Types.ObjectId, required: true },
}, { _id: false });

const responseSchema = new mongoose.Schema({
  poll:        { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true },
  respondent:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isAnonymous: { type: Boolean, default: false },
  answers:     [answerSchema],
  submittedAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Response', responseSchema);
