// seconds for one line of fall, by lines cleared and notes played; SENTENCE = the pause a full line takes
(function (root) {
  const API = { SENTENCE: 2.6, rowTime: (lines, n) => Math.max(.1, .95 * Math.pow(.9955, Math.max(n - 5, 0)) * Math.pow(.987, lines) * Math.pow(.95, Math.max(lines - 15, 0))) };
  if (typeof module !== 'undefined') module.exports = API; else root.NPSpeed = API;
})(typeof window === 'undefined' ? globalThis : window);
