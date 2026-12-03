const mongoose = require('mongoose');
const crypto = require('crypto');

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Teammates type this code when they register to join the workspace
    inviteCode: { type: String, unique: true, default: () => crypto.randomBytes(3).toString('hex').toUpperCase() },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Workspace', workspaceSchema);
