const Project = require('../models/Project');

/**
 * Parses an optional date string into a Date object.
 * Empty/null/undefined clears or omits the date ({ date: undefined }).
 */
const parseDate = (value, fieldName) => {
  if (value === undefined || value === null || value === '') {
    return { date: undefined };
  }
  if (typeof value !== 'string') {
    return { error: `${fieldName} must be a valid date` };
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { error: `${fieldName} must be a valid date` };
  }
  return { date };
};

/**
 * Validates a required trimmed text field with a max length.
 */
const validateRequiredText = (value, label, maxLength = 100) => {
  if (typeof value !== 'string' || !value.trim()) {
    return `Please add a ${label}`;
  }
  if (value.trim().length > maxLength) {
    return `${label.charAt(0).toUpperCase() + label.slice(1)} must be at most ${maxLength} characters`;
  }
  return null;
};

/**
 * Validates an optional description string up to 2000 characters.
 */
const validateDescription = (description) => {
  if (description === undefined || description === null) return null;
  if (typeof description !== 'string') return 'Description must be text';
  if (description.length > 2000) {
    return 'Description must be at most 2000 characters';
  }
  return null;
};

/**
 * Validates an optional enum field against an allowed list.
 */
const validateEnum = (value, allowed, label) => {
  if (value === undefined || value === null) return null;
  if (!allowed.includes(value)) {
    return `${label} must be one of: ${allowed.join(', ')}`;
  }
  return null;
};

/**
 * Escapes RegExp metacharacters so user search queries match literally.
 */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Finds a project by id only if it belongs to ownerId.
 * Returns null for missing, foreign, or malformed ObjectIds.
 */
const findOwnedProject = async (id, ownerId) => {
  if (typeof id !== 'string' || !id) return null;
  try {
    return await Project.findOne({ _id: id, owner: ownerId });
  } catch (err) {
    if (err.name === 'CastError') return null;
    throw err;
  }
};

module.exports = {
  parseDate,
  validateRequiredText,
  validateDescription,
  validateEnum,
  escapeRegExp,
  findOwnedProject,
};
