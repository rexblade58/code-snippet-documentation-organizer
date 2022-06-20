class Organizer {
  constructor(dir) { this.dir = dir; }
  async add(title, code) { return { title, code }; }
  async list() { return []; }
  async search(q) { return []; }
}
module.exports = { Organizer };
