/* scene { "id": "substation", "name": "Night substation", "note": "A still summer night beside a small substation: soft air, and the transformers’ warm 100 Hz hum, its overtones drifting slowly as the town’s load rises and falls." } */
      substation: function (c) {
        var out = c.createGain(), stops = [];
        // the night air: soft, dark noise that swells and settles with a slow breeze
        var air = loop(c, noise('brown', 9), stops), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 360;
        var g = c.createGain(); g.gain.value = 0.44; air.connect(lp); lp.connect(g); g.connect(out); lfo(c, 0.019, 0.1, g.gain, stops); lfo(c, 0.011, 90, lp.frequency, stops);
        // far-off leaves: a faint, slightly brighter hush, drifting in and out on its own slower cycle
        var leaves = loop(c, noise('pink', 7), stops), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.5;
        var gl = c.createGain(); gl.gain.value = 0.035; leaves.connect(bp); bp.connect(gl); gl.connect(out); lfo(c, 0.027, 0.018, gl.gain, stops, 2.1);
        // The hum. A transformer core changes length a little each time it is magnetised, in either direction
        // (magnetostriction), so on 50 Hz mains it sounds at 100 Hz, with weaker overtones at 200, 300 and 400 Hz: a pure
        // harmonic series, so it never clashes with itself. Each tone is a pair of sines a tenth of a hertz apart, so
        // the hum shimmers very slowly instead of droning.
        var hum = c.createGain(), hlp = c.createBiquadFilter(); hum.gain.value = 0.02; hlp.type = 'lowpass'; hlp.frequency.value = 620; hlp.Q.value = 0.3;
        hum.connect(hlp); hlp.connect(out); lfo(c, 0.015, 0.005, hum.gain, stops, 0.7);
        var voices = [[100, 1], [200, 0.34], [300, 0.16], [400, 0.08]].map(function (h) {
          var vg = c.createGain(); vg.gain.value = h[1]; vg.connect(hum);
          [-0.05, 0.05].forEach(function (d) { var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = h[0] + d; o.connect(vg); o.start(); stops.push(function () { try { o.stop(); } catch (e) { /* stopped */ } }); });
          return [vg, h[1]];
        });
        // Overnight the load on the town changes, and with it how hard the core is driven: the upper overtones lean in
        // or fade back. Every change is a glide lasting tens of seconds, so nothing ever starts or stops with a click.
        function drift(t) {
          var load = Math.random();
          voices.forEach(function (v, i) { if (i) v[0].gain.setTargetAtTime(v[1] * (0.45 + 1.1 * load) * (0.8 + 0.4 * Math.random()), t, 9 + 6 * Math.random()); });
          hlp.frequency.setTargetAtTime(480 + 320 * load, t, 12);
        }
        drift(c.currentTime + 0.05);
        stops.push(scheduler(c, 0.04, drift));
        return finish(out, stops, 0.92);
      },
