const Project = require('../models/Project');
const Task = require('../models/Task');
const { PROJECT_STATUSES } = require('../models/Project');

// --- Validation helpers (same style as authController) ---

// Parses a date string from the request body into a Date.
// Returns { date } on success, { error } on failure.
// Empty/null/undefined means "no date" and yields { date: undefined }.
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

const validateName = (name) => {
  if (typeof name !== 'string' || !name.trim()) return 'Please add a project name';
  if (name.trim().length > 100) return 'Project name must be at most 100 characters';
  return null;
};

const validateDescription = (description) => {
  if (description === undefined || description === null) return null;
  if (typeof description !== 'string') return 'Description must be text';
  if (description.length > 2000) return 'Description must be at most 2000 characters';
  return null;
};

const validateStatus = (status) => {
  if (status === undefined || status === null) return null;
  if (!PROJECT_STATUSES.includes(status)) {
    return `Status must be one of: ${PROJECT_STATUSES.join(', ')}`;
  }
  return null;
};

const datesOutOfOrder = (startDate, deadline) =>
  startDate && deadline && deadline < startDate;

// Finds a project by id ONLY if it belongs to the current user.
// Returns null both when the id doesn't exist and when it belongs to
// someone else, so callers answer the same 404 either way and never
// leak whether another user's project exists.
const findOwnedProject = async (id, ownerId) => {
  try {
    return await Project.findOne({ _id: id, owner: ownerId });
  } catch (err) {
    // Malformed ObjectId (e.g. /api/projects/abc) — treat as not found.
    if (err.name === 'CastError') return null;
    throw err;
  }
};

// @route   POST /api/projects
// @desc    Create a project owned by the current user
// @access  Private
const createProject = async (req, res) => {
  try {
    const { name, description, status } = req.body || {};

    const error =
      validateName(name) ||
      validateDescription(description) ||
      validateStatus(status);
    if (error) return res.status(400).json({ message: error });

    const start = parseDate(req.body.startDate, 'Start date');
    if (start.error) return res.status(400).json({ message: start.error });
    const end = parseDate(req.body.deadline, 'Deadline');
    if (end.error) return res.status(400).json({ message: end.error });
    if (datesOutOfOrder(start.date, end.date)) {
      return res
        .status(400)
        .json({ message: 'Deadline must be on or after the start date' });
    }

    // owner always comes from the session (req.user), never the body.
    const project = await Project.create({
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      startDate: start.date,
      deadline: end.date,
      status: status || 'not-started',
      owner: req.user._id,
    });

    return res.status(201).json(project);
  } catch (err) {
    console.error('Create project error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/projects
// @desc    List the current user's projects, newest first
// @access  Private
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    return res.json(projects);
  } catch (err) {
    console.error('Get projects error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/projects/:id
// @desc    Get one of the current user's projects
// @access  Private
const getProjectById = async (req, res) => {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    return res.json(project);
  } catch (err) {
    console.error('Get project error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   PUT /api/projects/:id
// @desc    Update one of the current user's projects
// @access  Private
const updateProject = async (req, res) => {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const body = req.body || {};
    const updates = {};

    // Only whitelisted fields may change. In particular `owner` and
    // `_id` in the body are ignored, so ownership can't be transferred
    // or forged by editing a project.
    if (body.name !== undefined) {
      const error = validateName(body.name);
      if (error) return res.status(400).json({ message: error });
      updates.name = body.name.trim();
    }
    if (body.description !== undefined) {
      const error = validateDescription(body.description);
      if (error) return res.status(400).json({ message: error });
      updates.description = body.description.trim();
    }
    if (body.status !== undefined) {
      const error = validateStatus(body.status);
      if (error) return res.status(400).json({ message: error });
      updates.status = body.status;
    }
    if (body.startDate !== undefined) {
      const parsed = parseDate(body.startDate, 'Start date');
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      updates.startDate = parsed.date;
    }
    if (body.deadline !== undefined) {
      const parsed = parseDate(body.deadline, 'Deadline');
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      updates.deadline = parsed.date;
    }

    // Validate date order on the MERGED result, so a partial update
    // (e.g. only moving the deadline) can't create deadline < start.
    const mergedStart =
      'startDate' in updates ? updates.startDate : project.startDate;
    const mergedDeadline =
      'deadline' in updates ? updates.deadline : project.deadline;
    if (datesOutOfOrder(mergedStart, mergedDeadline)) {
      return res
        .status(400)
        .json({ message: 'Deadline must be on or after the start date' });
    }

    Object.assign(project, updates);
    const updated = await project.save();
    return res.json(updated);
  } catch (err) {
    console.error('Update project error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   DELETE /api/projects/:id
// @desc    Delete one of the current user's projects
// @access  Private
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    }).catch((err) => {
      if (err.name === 'CastError') return null;
      throw err;
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Clean up the project's tasks so no orphans are left behind for
    // the task list, dashboard or Kanban board.
    await Task.deleteMany({ project: project._id, owner: req.user._id });

    return res.json({ message: 'Project removed' });
  } catch (err) {
    console.error('Delete project error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
