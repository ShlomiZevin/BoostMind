// seconds for one line of fall, by lines cleared and notes played; SENTENCE = the pause a full line takes
(function (root) {
  const API = { SENTENCE: 2.6, rowTime: (lines, n) => Math.max(.15, .8 * Math.pow(.994, Math.max(n - 4, 0)) * Math.pow(.985, lines)) };
  if (typeof module !== 'undefined') module.exports = API; else root.NPSpeed = API;
})(typeof window === 'undefined' ? globalThis : window);
