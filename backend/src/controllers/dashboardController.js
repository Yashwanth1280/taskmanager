const { Task, ProjectMember, User } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

exports.getDashboard = async (req, res) => {
  const { projectId } = req.params;
  try {
    const membership = await ProjectMember.findOne({
      where: { projectId, userId: req.user.id }
    });
    if (!membership) return res.status(403).json({ message: 'Access denied' });

    const where = { projectId };
    if (membership.role === 'member') where.assigneeId = req.user.id;

    const today = new Date().toISOString().split('T')[0];

    const [total, byStatus, byUser, overdue] = await Promise.all([
      Task.count({ where }),
      Task.findAll({
        where,
        attributes: ['status', [sequelize.fn('COUNT', sequelize.col('status')), 'count']],
        group: ['status'],
        raw: true
      }),
      Task.findAll({
        where: { ...where, assigneeId: { [Op.ne]: null } },
        attributes: ['assigneeId', [sequelize.fn('COUNT', sequelize.col('Task.id')), 'count']],
        include: [{ model: User, as: 'assignee', attributes: ['id', 'name'] }],
        group: ['assigneeId', 'assignee.id', 'assignee.name'],
        raw: false
      }),
      Task.count({
        where: { ...where, dueDate: { [Op.lt]: today }, status: { [Op.ne]: 'done' } }
      })
    ]);

    res.json({
      total,
      byStatus: byStatus.reduce((acc, r) => ({ ...acc, [r.status]: parseInt(r.count) }), {}),
      byUser: byUser.map(t => ({
        user: t.assignee,
        count: parseInt(t.dataValues.count)
      })),
      overdue
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
