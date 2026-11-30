/* scene { "id": "harp", "name": "Wind harp", "note": "A breeze over a green hillside above still water, and an Aeolian harp whose strings hum soft overtones only when the wind blows across them." } */
      harp: function (c) {
        var out = c.createGain(), stops = [];
        // far below: open water, a deep and very steady murmur
        var water = loop(c, noise('brown', 9), stops), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 230;
        var g = c.createGain(); g.gain.value = 0.4; water.connect(lp); lp.connect(g); g.connect(out); lfo(c, 0.016, 0.04, g.gain, stops);
        // the breeze: soft, airy noise whose loudness and brightness rise and fall together with each slow gust
        var air = loop(c, noise('pink', 7), stops), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 0.55;
        var gw = c.createGain(); gw.gain.value = 0.15; air.connect(bp); bp.connect(gw); gw.connect(out);
        // the harp: overtones 2–6 of a low A string (110, 165, 220, 275, 330 Hz — an open A major chord, no clashes).
        // Each overtone is a pair of sines a fifth of a hertz apart, so it shimmers very slowly; none ever starts with
        // a click, because every change of level is a glide lasting several seconds.
        var harp = c.createGain(), hl = c.createBiquadFilter(); harp.gain.value = 0.026; hl.type = 'lowpass'; hl.frequency.value = 1300;
        harp.connect(hl); hl.connect(out);
        var voices = [2, 3, 4, 5, 6].map(function (h) {
          var vg = c.createGain(); vg.gain.value = 0; vg.connect(harp);
          [-0.1, 0.1].forEach(function (d) { var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 55 * h + d; o.connect(vg); o.start(); stops.push(function () { try { o.stop(); } catch (e) { /* stopped */ } }); });
          return vg;
        });
        // A gust about every ten seconds. A real Aeolian harp sings the overtone that matches the wind speed, so a
        // stronger gust lifts the higher overtones and a lull lets the lower ones come back.
        function gust(t) {
          var w = Math.random();
          gw.gain.setTargetAtTime(0.09 + 0.12 * w, t, 3.6); bp.frequency.setTargetAtTime(560 + 640 * w, t, 4.2);
          var centre = 2 + w * 4;
          voices.forEach(function (v, i) {
            var amp = Math.exp(-Math.pow((i + 2 - centre) / 1.15, 2)) * (0.35 + 0.65 * w) * (0.55 + 0.45 * Math.random());
            v.gain.setTargetAtTime(amp, t + Math.random() * 2.5, 4 + Math.random() * 3);
          });
        }
        gust(c.currentTime + 0.05);
        stops.push(scheduler(c, 0.1, gust));
        return finish(out, stops, 1.05);
      },
