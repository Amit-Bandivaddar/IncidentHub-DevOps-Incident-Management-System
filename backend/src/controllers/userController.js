
import User from '../models/User.js';

export const getDevelopers = async (req, res, next) => {
  try {
    const developers = await User.find({
      role: 'Developer',
      isActive: true,
    }).select('name email');

    res.status(200).json({ success: true, developers });
  } catch (error) {
    next(error);
  }
};
