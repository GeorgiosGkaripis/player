// ==UserScript==
// @name         Στείλε στο Player
// @namespace    georgiosgkaripis
// @version      1.1
// @description  Κουμπί που στέλνει το τραγούδι του kithara.to στο Player
// @match        https://kithara.to/*
// @match        https://*.kithara.to/*
// @grant        none
// ==/UserScript==

(function () {
  var PLAYER = 'https://georgiosgkaripis.github.io/player/player.html';

  function readKitharaPage(win) {
          var doc = win.document;
          var chordRx = /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|[0-9+°ø-])*(?:\/[A-G][#b]?)?$/;
          var hits = Array.prototype.filter.call(doc.body.querySelectorAll('*'), function (e) {
            return !e.children.length && chordRx.test(e.textContent.trim()) && e.getClientRects().length;
          });
          var box = doc.body;
          var moved = true;
          while (moved) {
            moved = false;
            for (var i = 0; i < box.children.length; i++) {
              var child = box.children[i];
              var inside = hits.filter(function (h) { return child.contains(h); }).length;
              if (hits.length && inside >= hits.length * 0.8) {
                box = child;
                moved = true;
                break;
              }
            }
          }

          var tokens = [];
          var walker = doc.createTreeWalker(box, win.NodeFilter.SHOW_TEXT);
          var range = doc.createRange();
          var node, m;
          while ((node = walker.nextNode())) {
            var rx = /\S+/g;
            while ((m = rx.exec(node.nodeValue))) {
              range.setStart(node, m.index);
              range.setEnd(node, m.index + m[0].length);
              var r = range.getBoundingClientRect();
              if (r.width && r.height) {
                tokens.push({ t: m[0], x: r.left, y: r.top + r.height / 2, w: r.width, h: r.height });
              }
            }
          }

          var widths = tokens.filter(function (k) { return k.t.length > 3; })
            .map(function (k) { return k.w / k.t.length; })
            .sort(function (a, b) { return a - b; });
          var charWidth = widths[Math.floor(widths.length / 2)] || 8;
          var left = Math.min.apply(null, tokens.map(function (k) { return k.x; }));

          var rows = [];
          tokens.sort(function (a, b) { return a.y - b.y; }).forEach(function (k) {
            var row = rows[rows.length - 1];
            if (row && k.y - row.y < k.h * 0.4) {
              row.items.push(k);
            } else {
              rows.push({ y: k.y, h: k.h, items: [k] });
            }
          });

          var out = [];
          rows.forEach(function (row, idx) {
            if (idx && row.y - rows[idx - 1].y > row.h * 1.8) out.push('');
            var line = '';
            row.items.sort(function (a, b) { return a.x - b.x; }).forEach(function (k) {
              var col = Math.round((k.x - left) / charWidth);
              if (line && col <= line.length) col = line.length + 1;
              while (line.length < col) line += ' ';
              line += k.t;
            });
            out.push(line);
          });

          var songText = hits.length ? out.join('\n') : doc.body.innerText;
          var h1 = Array.prototype.map.call(doc.querySelectorAll('h1'), function (e) { return e.textContent.trim(); })
            .filter(function (t) { return t && !/kithara/i.test(t); })[0];
          var title = h1 || doc.title.replace(/^Κιθάρα:\s*/, '').split(/[|,(–—]| - /)[0].trim();
          var pageLines = doc.body.innerText.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
          var at = pageLines.indexOf(title);
          var artist = at >= 0 ? pageLines[at + 1] : '';
          var video = '';
          Array.prototype.some.call(doc.querySelectorAll('iframe[src], a[href], [data-video-id], [data-youtube-id]'), function (e) {
            var u = e.getAttribute('src') || e.getAttribute('href') || '';
            var f = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/))([\w-]{11})/.exec(u);
            video = f ? f[1] : (e.getAttribute('data-video-id') || e.getAttribute('data-youtube-id') || '');
            return /^[\w-]{11}$/.test(video) || (video = '', false);
          });
          return { title: title, artist: artist, rawText: songText, chords: hits.length, video: video };
    }

  if (window.top !== window || !/\/stixoi\//.test(location.pathname)) return;

  var btn = document.createElement('button');
  btn.textContent = 'Στείλε στο Player';
  btn.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483647;padding:16px 22px;font-size:18px;font-weight:700;background:#fbbf24;color:#111;border:0;border-radius:14px;box-shadow:0 4px 14px rgba(0,0,0,.35)';
  btn.onclick = function () {
    try {
      btn.style.display = 'none';
      var song = readKitharaPage(window);
      btn.style.display = '';
      var url = PLAYER + '#import=' + encodeURIComponent(JSON.stringify(song));
      if (!window.open(url, 'garipisPlayer')) location.href = url;
    } catch (e) {
      btn.style.display = '';
      alert('Σφάλμα: ' + e.message);
    }
  };
  document.body.appendChild(btn);
})();
