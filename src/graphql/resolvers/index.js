// src/graphql/resolvers/index.js
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../../models/User");
const Employee = require("../../models/Employee");

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing in .env");

  return jwt.sign(
    { userId: user._id, username: user.username, email: user.email },
    secret,
    { expiresIn: "7d" }
  );
}

function requireAuth(context) {
  if (!context.user) {
    throw new Error("Unauthorized. Please login and provide a valid token.");
  }
}


const resolvers = {
  Query: {
    _: () => true,

  employees: async (_, __, context) => {
  requireAuth(context);
  return Employee.find().sort({ createdAt: -1 });
},

employeeById: async (_, { eid }, context) => {
  requireAuth(context);
  return Employee.findById(eid);
},

searchEmployees: async (_, { designation, department }, context) => {
  requireAuth(context);
  const filter = {};
  if (designation) filter.designation = designation;
  if (department) filter.department = department;
  return Employee.find(filter).sort({ createdAt: -1 });
},

  },

  Mutation: {
    // Auth mutations
    signup: async (_, { input }) => {
      const username = input.username?.trim();
      const email = input.email?.trim().toLowerCase();
      const password = input.password;

      if (!username || !email || !password) {
        throw new Error("All fields are required (username, email, password).");
      }
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }

      const existing = await User.findOne({ $or: [{ username }, { email }] });
      if (existing) {
        throw new Error("Username or email already exists.");
      }

      const hashed = await bcrypt.hash(password, 10);

      const user = await User.create({
        username,
        email,
        password: hashed,
      });

      const token = signToken(user);
      return { token, user };
    },

    login: async (_, { input }) => {
      const usernameOrEmail = input.usernameOrEmail?.trim();
      const password = input.password;

      if (!usernameOrEmail || !password) {
        throw new Error("Both username/email and password are required.");
      }

      const user = await User.findOne({
        $or: [
          { username: usernameOrEmail },
          { email: usernameOrEmail.toLowerCase() },
        ],
      });

      if (!user) throw new Error("Invalid credentials.");

      const ok = await bcrypt.compare(password, user.password);
      if (!ok) throw new Error("Invalid credentials.");

      const token = signToken(user);
      return { token, user };
    },

    // Employee mutations
   addEmployee: async (_, { input }, context) => {
  requireAuth(context);   

  const requiredFields = [
    "first_name",
    "last_name",
    "email",
    "gender",
    "designation",
    "salary",
    "date_of_joining",
    "department",
      ];

      for (const f of requiredFields) {
        if (
          input[f] === undefined ||
          input[f] === null ||
          String(input[f]).trim() === ""
        ) {
          throw new Error(`${f} is required.`);
        }
      }

      if (Number(input.salary) < 1000) {
        throw new Error("salary must be at least 1000.");
      }

      const normalizedEmail = input.email.toLowerCase().trim();
      const existingEmail = await Employee.findOne({ email: normalizedEmail });
      if (existingEmail) {
        throw new Error("Employee email already exists.");
      }

      const employee = await Employee.create({
        ...input,
        email: normalizedEmail,
        date_of_joining: new Date(input.date_of_joining),
      });

      return employee;
    },

    updateEmployee: async (_, { eid, input }, context) => {
      requireAuth(context);
      if (input.salary !== undefined && Number(input.salary) < 1000) {
        throw new Error("salary must be at least 1000.");
      }

      if (input.email) {
        input.email = input.email.toLowerCase().trim();
        const emailTaken = await Employee.findOne({
          email: input.email,
          _id: { $ne: eid },
        });
        if (emailTaken) throw new Error("Employee email already exists.");
      }

      if (input.date_of_joining) {
        input.date_of_joining = new Date(input.date_of_joining);
      }

      const updated = await Employee.findByIdAndUpdate(eid, input, {
        new: true,
        runValidators: true,
      });

      if (!updated) throw new Error("Employee not found.");
      return updated;
    },

    deleteEmployee: async (_, { eid }, context) => {
       requireAuth(context);  
      const deleted = await Employee.findByIdAndDelete(eid);
      if (!deleted) throw new Error("Employee not found.");
      return "Employee deleted successfully";
    },
  },
};

module.exports = { resolvers };
