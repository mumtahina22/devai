// Usage: throw httpError(404, 'Project not found')
module.exports = (status, message) => Object.assign(new Error(message), { status });
