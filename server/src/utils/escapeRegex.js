// Makes user text safe to use inside a MongoDB $regex search
module.exports = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
