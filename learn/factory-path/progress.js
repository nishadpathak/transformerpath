(function (global) {
  'use strict';
  const key = 'tpFactoryPathPractice:v1';
  const stations = ['materials', 'winding', 'insulation', 'tank', 'fat', 'handover'];
  function read() {
    try {
      const data = JSON.parse(global.localStorage.getItem(key));
      return Array.isArray(data) ? stations.filter(function (station) { return data.includes(station); }) : [];
    } catch (_) {
      return [];
    }
  }
  function complete(station) {
    if (!stations.includes(station)) return false;
    const done = read();
    if (done.includes(station)) return true;
    try {
      global.localStorage.setItem(key, JSON.stringify(done.concat(station)));
      return true;
    } catch (_) {
      return false;
    }
  }
  function reset() {
    try {
      global.localStorage.removeItem(key);
      return true;
    } catch (_) {
      return false;
    }
  }
  global.TPFactoryProgress = { key: key, read: read, complete: complete, reset: reset };
})(window);
