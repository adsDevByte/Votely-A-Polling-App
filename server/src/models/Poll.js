const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true },
}, { _id: true });

const questionSchema = new mongoose.Schema({
  text:       { type: String, required: true, trim: true },
  isMandatory:{ type: Boolean, default: true },
  options:    { type: [optionSchema], validate: v => v.length >= 2 },
  order:      { type: Number, default: 0 },
}, { _id: true });

const pollSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  creator:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions:   { type: [questionSchema], validate: v => v.length >= 1 },
  isAnonymous: { type: Boolean, default: false },
  expiresAt:   { type: Date, required: true },
  shareToken:  { type: String, unique: true },
  isPublished: { type: Boolean, default: false },
  isActive:    { type: Boolean, default: true },
}, { timestamps: true });

// Auto-deactivate if past expiry
pollSchema.virtual('isExpired').get(function () {
  return new Date() > this.expiresAt;
});

pollSchema.set('toJSON', { virtuals: true });
pollSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Poll', pollSchema);
