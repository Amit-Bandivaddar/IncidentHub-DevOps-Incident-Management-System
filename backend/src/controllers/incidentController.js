
import Incident from '../models/Incident.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import logActivity from '../utils/logActivity.js';
import mongoose from 'mongoose';

export const createIncident = async (req, res, next) => {
  try {
    const { title, description, severity } = req.body;

    if (!title || !description) {
      throw new ApiError(400, 'Title and description are required');
    }

    const incident = await Incident.create({
      title,
      description,
      severity,
      createdBy: req.user._id,
    });

    await logActivity(incident._id, req.user._id, 'CREATED', 'Incident created');

    res.status(201).json({ success: true, incident });
  } catch (error) {
    next(error);
  }
};

export const getIncidents = async (req, res, next) => {
  try {
    const filter = { isDeleted: false };

    if (req.user.role !== 'Admin') {
      filter.$or = [
        { createdBy: req.user._id },
        { assignedTo: req.user._id },
      ];
    }

    const incidents = await Incident.find(filter)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: incidents.length, incidents });
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!incident) throw new ApiError(404, 'Incident not found');

    const isAdmin = req.user.role === 'Admin';
    const isOwner = incident.createdBy.equals(req.user._id);
    const isAssigned = incident.assignedTo?.equals(req.user._id);

    if (!isAdmin && !isOwner && !isAssigned) {
      throw new ApiError(403, 'Access denied');
    }

    // Role-based status transition rules, enforced server-side:
    //   Open -> Investigating, Investigating -> Resolved : Admin or Developer
    //   Resolved -> Closed, Closed -> Open               : Admin only
    // A workflow-valid but role-forbidden transition is 403; any other
    // status change (skips, backwards moves) is 400. Validation runs
    // before any field is applied, so a rejected request saves nothing.
    const currentStatus = incident.status;
    const requestedStatus = req.body.status;
    let statusChangeDetails = null;

    if (requestedStatus !== undefined && requestedStatus !== currentStatus) {
      if (currentStatus === 'Open' && requestedStatus === 'Investigating') {
        statusChangeDetails = 'Status changed from Open to Investigating';
      } else if (currentStatus === 'Investigating' && requestedStatus === 'Resolved') {
        statusChangeDetails = 'Status changed from Investigating to Resolved';
      } else if (currentStatus === 'Resolved' && requestedStatus === 'Closed') {
        if (!isAdmin) {
          throw new ApiError(403, 'Only an Admin can close an incident');
        }
        statusChangeDetails = 'Admin closed the incident';
      } else if (currentStatus === 'Closed' && requestedStatus === 'Open') {
        if (!isAdmin) {
          throw new ApiError(403, 'Only an Admin can reopen an incident');
        }
        statusChangeDetails = 'Admin reopened the incident';
      } else {
        throw new ApiError(
          400,
          `Invalid status transition from ${currentStatus} to ${requestedStatus}`
        );
      }
    }

    const allowedFields = ['title', 'description', 'severity', 'status'];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        incident[field] = req.body[field];
      }
    }

    await incident.save();

    if (statusChangeDetails) {
      await logActivity(incident._id, req.user._id, 'STATUS_CHANGED', statusChangeDetails);
    } else {
      await logActivity(incident._id, req.user._id, 'UPDATED', 'Incident updated');
    }

    res.status(200).json({ success: true, incident });
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );

    if (!incident) throw new ApiError(404, 'Incident not found');

    await logActivity(incident._id, req.user._id, 'DELETED', 'Incident deleted');

    res.status(200).json({
      success: true,
      message: 'Incident deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const assignIncident = async (req, res, next) => {
  try {
    const { developerId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(developerId)) {
      throw new ApiError(400, 'Invalid developer ID');
    }

    const developer = await User.findOne({
      _id: developerId,
      role: 'Developer',
      isActive: true,
    });

    if (!developer) {
      throw new ApiError(404, 'Active developer not found');
    }

    const incident = await Incident.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!incident) {
      throw new ApiError(404, 'Incident not found');
    }

    incident.assignedTo = developer._id;
    await incident.save();

    await logActivity(
      incident._id,
      req.user._id,
      'ASSIGNED',
      `Assigned to ${developer.name}`
    );

    res.status(200).json({ success: true, incident });
  } catch (error) {
    next(error);
  }
};

export const addComment = async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message?.trim()) {
      throw new ApiError(400, 'Comment is required');
    }

    const incident = await Incident.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!incident) {
      throw new ApiError(404, 'Incident not found');
    }

    const isAdmin = req.user.role === 'Admin';
    const isOwner = incident.createdBy.equals(req.user._id);
    const isAssigned = incident.assignedTo?.equals(req.user._id);

    if (!isAdmin && !isOwner && !isAssigned) {
      throw new ApiError(403, 'Access denied');
    }

    incident.comments.push({
      user: req.user._id,
      message: message.trim(),
    });

    await incident.save();

    await logActivity(incident._id, req.user._id, 'COMMENTED', 'Added a comment');

    res.status(201).json({ success: true, comments: incident.comments });
  } catch (error) {
    next(error);
  }
};
