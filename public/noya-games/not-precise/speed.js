// seconds for one line of fall, by lines cleared and notes played; SENTENCE = the pause a full line takes
(function (root) {
  const API = { SENTENCE: 2.6, rowTime: (lines, n) => Math.max(.15, .95 * Math.pow(.9955, Math.max(n - 5, 0)) * Math.pow(.987, lines)) };
  if (typeof module !== 'undefined') module.exports = API; else root.NPSpeed = API;
})(typeof window === 'undefined' ? globalThis : window);
