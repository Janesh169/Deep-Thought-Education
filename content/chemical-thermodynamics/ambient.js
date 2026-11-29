/* scene { "id": "cafe", "name": "Evening café", "note": "A warm, quiet room after sunset: a kettle simmering somewhere, and now and then a spoon stirring a cup." } */
      cafe: function (c) {
        var out = c.createGain(), stops = [];
        // the room: warm, low brown noise that breathes very slowly
        var room = loop(c, noise('brown', 9), stops), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 460;
        var g = c.createGain(); g.gain.value = 0.5; room.connect(lp); lp.connect(g); g.connect(out); lfo(c, 0.021, 0.05, g.gain, stops);
        // soft air in the room, a little brighter, drifting in and out
        var air = loop(c, noise('pink', 7), stops), lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1100; lp2.Q.value = 0.4;
        var g2 = c.createGain(); g2.gain.value = 0.1; air.connect(lp2); lp2.connect(g2); g2.connect(out); lfo(c, 0.037, 0.035, g2.gain, stops, 1.3);
        // a kettle simmering in the next room: a faint, narrow hiss that slowly rises and falls
        var kettle = loop(c, noise('pink', 7), stops), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3100; bp.Q.value = 1.6;
        var g3 = c.createGain(); g3.gain.value = 0.014; kettle.connect(bp); bp.connect(g3); g3.connect(out);
        lfo(c, 0.013, 0.008, g3.gain, stops, 4); lfo(c, 0.029, 260, bp.frequency, stops);
        // a porcelain clink: a few inharmonic partials that ring briefly, plus a tiny tick of contact
        var tickBuf = noise('white', 0.5);
        function clink(t, f0, ratios, amp, decay, pan) {
          ratios.forEach(function (r, k) {
            var o = c.createOscillator(), e = c.createGain(), a = amp / (1 + k * 1.4), d = decay / (1 + k * 0.7);
            o.type = 'sine'; o.frequency.value = f0 * r;
            e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(a, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.connect(e); connectPanned(c, e, out, pan); o.start(t); o.stop(t + d + 0.02);
          });
          var s = c.createBufferSource(), hp = c.createBiquadFilter(), te = c.createGain();
          s.buffer = tickBuf; hp.type = 'highpass'; hp.frequency.value = 4200;
          te.gain.setValueAtTime(0.0001, t); te.gain.exponentialRampToValueAtTime(amp * 0.5, t + 0.001); te.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
          s.connect(hp); hp.connect(te); connectPanned(c, te, out, pan); s.start(t, Math.random() * 0.4); s.stop(t + 0.03);
        }
        // a spoon stirring a cup: a short run of clinks on the same cup, in an unhurried rhythm
        stops.push(scheduler(c, 1 / 16, function (t) {
          var f0 = 2150 + Math.random() * 700, n = 3 + Math.floor(Math.random() * 5), gap = 0.3 + Math.random() * 0.12, pan = Math.random() * 1.2 - 0.6;
          for (var k = 0; k < n; k++) clink(t + k * gap + Math.random() * 0.03, f0 * (1 + (Math.random() - 0.5) * 0.004), [1, 2.32, 3.76], 0.012 + Math.random() * 0.01, 0.32, pan);
        }));
        // now and then a cup set down on its saucer, lower and a little longer
        stops.push(scheduler(c, 1 / 31, function (t) {
          clink(t, 980 + Math.random() * 260, [1, 2.61, 4.13, 5.9], 0.016 + Math.random() * 0.008, 0.6, Math.random() * 1.4 - 0.7);
        }));
        return finish(out, stops, 0.87);
      },
