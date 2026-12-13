
import Incident from '../models/Incident.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const filter = { isDeleted: false };

    if (req.user.role !== 'Admin') {
      filter.$or = [
        { createdBy: req.user._id },
        { assignedTo: req.user._id },
      ];
    }

    const stats = await Incident.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          open: {
            $sum: { $cond: [{ $eq: ['$status', 'Open'] }, 1, 0] },
          },
          investigating: {
            $sum: { $cond: [{ $eq: ['$status', 'Investigating'] }, 1, 0] },
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
          critical: {
            $sum: { $cond: [{ $eq: ['$severity', 'Critical'] }, 1, 0] },
          },
        },
      },
      { $project: { _id: 0 } },
    ]);

    res.status(200).json({
      success: true,
      stats: stats[0] || {
        total: 0,
        open: 0,
        investigating: 0,
        resolved: 0,
        critical: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};
