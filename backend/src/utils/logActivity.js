
import IncidentActivity from '../models/IncidentActivity.js';

const logActivity = async (incident, user, action, details = '') => {
  await IncidentActivity.create({
    incident,
    performedBy: user,
    action,
    details,
  });
};

export default logActivity;
