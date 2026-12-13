
import IncidentActivity from '../models/IncidentActivity.js';
import Incident from '../models/Incident.js';
import ApiError from '../utils/ApiError.js';

export const getIncidentActivities = async (req, res, next) => {
  try {
    const incident = await Incident.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!incident) throw new ApiError(404, 'Incident not found');

    const allowed =
      req.user.role === 'Admin' ||
      incident.createdBy.equals(req.user._id) ||
      incident.assignedTo?.equals(req.user._id);

    if (!allowed) throw new ApiError(403, 'Access denied');

    const activities = await IncidentActivity.find({
      incident: incident._id,
    })
      .populate('performedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, activities });
  } catch (error) {
    next(error);
  }
};
