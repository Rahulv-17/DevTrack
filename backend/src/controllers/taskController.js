const Task = require('../models/Task');
const Project = require('../models/Project');
const { TASK_STATUSES, TASK_PRIORITIES } = require('../models/Task');

// --- Validation helpers (same style as projectController) ---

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

const validateTitle = (title) => {
  if (typeof title !== 'string' || !title.trim()) return 'Please add a task title';
  if (title.trim().length > 100) return 'Task title must be at most 100 characters';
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
  if (!TASK_STATUSES.includes(status)) {
    return `Status must be one of: ${TASK_STATUSES.join(', ')}`;
  }
  return null;
};

const validatePriority = (priority) => {
  if (priority === undefined || priority === null) return null;
  if (!TASK_PRIORITIES.includes(priority)) {
    return `Priority must be one of: ${TASK_PRIORITIES.join(', ')}`;
  }
  return null;
};

// Escapes user input before using it in a RegExp, so characters like
// `[` or `.*` are matched literally instead of acting as regex syntax.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Finds a project by id ONLY if it belongs to the current user.
// Returns null both when the id doesn't exist and when it belongs to
// someone else — task create/update answer the same 404 either way.
const findOwnedProject = async (id, ownerId) => {
  if (typeof id !== 'string' || !id) return null;
  try {
    return await Project.findOne({ _id: id, owner: ownerId });
  } catch (err) {
    if (err.name === 'CastError') return null;
    throw err;
  }
};

// Finds a task by id ONLY if it belongs to the current user.
const findOwnedTask = async (id, ownerId) => {
  try {
    return await Task.findOne({ _id: id, owner: ownerId });
  } catch (err) {
    if (err.name === 'CastError') return null;
    throw err;
  }
};

// @route   POST /api/tasks
// @desc    Create a task in one of the current user's projects
// @access  Private
const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, project } = req.body || {};

    const error =
      validateTitle(title) ||
      validateDescription(description) ||
      validateStatus(status) ||
      validatePriority(priority);
    if (error) return res.status(400).json({ message: error });

    if (typeof project !== 'string' || !project) {
      return res.status(400).json({ message: 'Please choose a project' });
    }

    const due = parseDate(req.body.dueDate, 'Due date');
    if (due.error) return res.status(400).json({ message: due.error });

    // Verify the project belongs to the current user BEFORE attaching
    // the task to it. Missing, foreign and malformed ids all 404 alike.
    const ownedProject = await findOwnedProject(project, req.user._id);
    if (!ownedProject) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = await Task.create({
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      status: status || 'todo',
      priority: priority || 'medium',
      dueDate: due.date,
      project: ownedProject._id,
      // Copied from the verified project — never from the body.
      owner: ownedProject.owner,
    });

    const populated = await Task.findById(task._id).populate('project', 'name status');
    return res.status(201).json(populated);
  } catch (err) {
    console.error('Create task error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/tasks
// @desc    List the current user's tasks with optional search/filters
// @access  Private
// Query: ?search=<text>&status=<enum>&priority=<enum>&project=<id>
const getTasks = async (req, res) => {
  try {
    const { search, status, priority, project } = req.query || {};

    const statusError = validateStatus(status);
    if (statusError) return res.status(400).json({ message: statusError });
    const priorityError = validatePriority(priority);
    if (priorityError) return res.status(400).json({ message: priorityError });

    // Always scoped to the current user.
    const filter = { owner: req.user._id };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (project) {
      // A project filter must name one of the user's own projects.
      // Foreign/malformed ids answer the same 404 as everywhere else.
      const ownedProject = await findOwnedProject(project, req.user._id);
      if (!ownedProject) {
        return res.status(404).json({ message: 'Project not found' });
      }
      filter.project = ownedProject._id;
    }

    if (typeof search === 'string' && search.trim()) {
      const terms = search.trim().slice(0, 100);
      const regex = new RegExp(escapeRegExp(terms), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const tasks = await Task.find(filter)
      .populate('project', 'name status')
      .sort({ dueDate: 1, createdAt: -1 })
      .lean();

    // MongoDB sorts null dueDates first when ascending; move undated
    // tasks to the end so dated work reads in deadline order.
    const dated = tasks.filter((t) => t.dueDate);
    const undated = tasks.filter((t) => !t.dueDate);

    return res.json([...dated, ...undated]);
  } catch (err) {
    console.error('Get tasks error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/tasks/:id
// @desc    Get one of the current user's tasks
// @access  Private
const getTaskById = async (req, res) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id).then((t) =>
      t ? Task.findById(t._id).populate('project', 'name status') : null
    );
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    return res.json(task);
  } catch (err) {
    console.error('Get task error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   PUT /api/tasks/:id
// @desc    Update one of the current user's tasks
// @access  Private
const updateTask = async (req, res) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const body = req.body || {};
    const updates = {};

    // Only whitelisted fields may change. `owner` in the body is
    // ignored, so a task's owner can never be forged or transferred.
    if (body.title !== undefined) {
      const error = validateTitle(body.title);
      if (error) return res.status(400).json({ message: error });
      updates.title = body.title.trim();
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
    if (body.priority !== undefined) {
      const error = validatePriority(body.priority);
      if (error) return res.status(400).json({ message: error });
      updates.priority = body.priority;
    }
    if (body.dueDate !== undefined) {
      const parsed = parseDate(body.dueDate, 'Due date');
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      updates.dueDate = parsed.date;
    }
    if (body.project !== undefined) {
      // Reassignment must target another project owned by the user.
      // Verify BEFORE applying anything, so a foreign target leaves
      // the task completely unchanged.
      if (typeof body.project !== 'string' || !body.project) {
        return res.status(400).json({ message: 'Please choose a project' });
      }
      const ownedProject = await findOwnedProject(body.project, req.user._id);
      if (!ownedProject) {
        return res.status(404).json({ message: 'Project not found' });
      }
      updates.project = ownedProject._id;
    }

    Object.assign(task, updates);
    const updated = await task.save();
    const populated = await Task.findById(updated._id).populate('project', 'name status');
    return res.json(populated);
  } catch (err) {
    console.error('Update task error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   DELETE /api/tasks/:id
// @desc    Delete one of the current user's tasks
// @access  Private
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    }).catch((err) => {
      if (err.name === 'CastError') return null;
      throw err;
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    return res.json({ message: 'Task removed' });
  } catch (err) {
    console.error('Delete task error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @route   PATCH /api/tasks/:id/status
// @desc    Change only a task's status (used by the Kanban board)
// @access  Private
const updateTaskStatus = async (req, res) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const { status } = req.body || {};
    const error =
      typeof status !== 'string' || !status
        ? 'Please provide a status'
        : validateStatus(status);
    if (error) return res.status(400).json({ message: error });

    // Status is the ONLY field this endpoint may change.
    task.status = status;
    const updated = await task.save();

    const populated = await Task.findById(updated._id).populate('project', 'name status');
    return res.json(populated);
  } catch (err) {
    console.error('Update task status error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
