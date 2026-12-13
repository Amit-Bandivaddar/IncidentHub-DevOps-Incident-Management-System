
import User from '../models/User.js';
import { hashPassword } from '../utils/password.js';
import ApiError from '../utils/ApiError.js';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';
import { comparePassword } from '../utils/password.js';
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      throw new ApiError(400, 'All fields are required');
    }

    // Check password length
    if (password.length < 8) {
      throw new ApiError(400, 'Password must be at least 8 characters');
    }

    // Check whether user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new ApiError(409, 'Email already registered');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create new user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'Developer',
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select('+password');

    if (!user || !(await comparePassword(password, user.password))) {
      throw new ApiError(401, 'Invalid email or password');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Account is inactive');
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

