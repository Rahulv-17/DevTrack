const Project = require('../models/Project');
const Task = require('../models/Task');

// @route   GET /api/dashboard
// @desc    Dashboard stats for the current user, counted in MongoDB
// @access  Private
const getDashboard = async (req, res) => {
  try {
    const owner = req.user._id;

    // Counts run in parallel; each is a cheap indexed countDocuments.
    const [
      totalProjects,
      totalTasks,
      pendingTasks,
      completedTasks,
      recentTasks,
    ] = await Promise.all([
      Project.countDocuments({ owner }),
      Task.countDocuments({ owner }),
      // Pending = everything not completed (todo + in-progress).
      Task.countDocuments({ owner, status: { $ne: 'completed' } }),
      Task.countDocuments({ owner, status: 'completed' }),
      Task.find({ owner })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('project', 'name status')
        .lean(),
    ]);

    return res.json({
      totalProjects,
      totalTasks,
      pendingTasks,
      completedTasks,
      recentTasks,
    });
  } catch (err) {
    console.error('Get dashboard error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getDashboard };
