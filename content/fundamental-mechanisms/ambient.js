/* scene { "id": "hood", "name": "Fume hood", "note": "A quiet lab after hours: the steady hush of a fume hood drawing air, and beneath it the soft swirl of a magnetic stirrer turning slowly in a flask." } */
      hood: function (c) {
        var out = c.createGain(), stops = [];
        // the room: a low, dark bed that breathes very slowly
        var room = loop(c, noise('brown', 9), stops), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
        var g = c.createGain(); g.gain.value = 0.42; room.connect(lp); lp.connect(g); g.connect(out); lfo(c, 0.013, 0.06, g.gain, stops);
        // the hood: a broad, steady airflow hush, its brightness drifting a little as the sash draws air
        var air = loop(c, noise('pink', 7), stops), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 0.35;
        var hlp = c.createBiquadFilter(); hlp.type = 'lowpass'; hlp.frequency.value = 2400;
        var ga = c.createGain(); ga.gain.value = 0.2; air.connect(bp); bp.connect(hlp); hlp.connect(ga); ga.connect(out);
        lfo(c, 0.021, 0.025, ga.gain, stops, 1.3); lfo(c, 0.009, 160, bp.frequency, stops);
        // the stirrer: liquid turning in a flask — a soft, narrow swirl of noise whose level rises and falls with each
        // turn of the stirring bar (about three turns a second), very gently, so it soothes rather than ticks
        var swirl = loop(c, noise('pink', 7), stops), sb = c.createBiquadFilter(); sb.type = 'bandpass'; sb.frequency.value = 520; sb.Q.value = 2.2;
        var gs = c.createGain(); gs.gain.value = 0.05; swirl.connect(sb); sb.connect(gs); connectPanned(c, gs, out, -0.18);
        lfo(c, 3.1, 0.012, gs.gain, stops); lfo(c, 0.031, 0.015, gs.gain, stops, 0.4); lfo(c, 0.017, 70, sb.frequency, stops, 2.2);
        // the vortex: a brighter, airier ripple of the same liquid that wanders slowly in level and pitch
        var vort = loop(c, noise('pink', 7), stops), vb = c.createBiquadFilter(); vb.type = 'bandpass'; vb.frequency.value = 1300; vb.Q.value = 1.4;
        var gv = c.createGain(); gv.gain.value = 0.016; vort.connect(vb); vb.connect(gv); connectPanned(c, gv, out, -0.12);
        function wander(t) {
          gv.gain.setTargetAtTime(0.009 + Math.random() * 0.016, t, 4 + Math.random() * 4);
          vb.frequency.setTargetAtTime(1050 + Math.random() * 520, t, 6 + Math.random() * 5);
        }
        wander(c.currentTime + 0.05);
        stops.push(scheduler(c, 0.07, wander));
        // the stirrer's motor: a faint, warm hum, low-passed so it is felt more than heard
        var hum = c.createGain(), mlp = c.createBiquadFilter(); hum.gain.value = 0.006; mlp.type = 'lowpass'; mlp.frequency.value = 320;
        hum.connect(mlp); mlp.connect(out);
        [[100, 1], [200, 0.3]].forEach(function (h) {
          [-0.04, 0.04].forEach(function (d) { var o = c.createOscillator(), og = c.createGain(); og.gain.value = h[1]; o.type = 'sine'; o.frequency.value = h[0] + d; o.connect(og); og.connect(hum); o.start(); stops.push(function () { try { o.stop(); } catch (e) { /* stopped */ } }); });
        });
        return finish(out, stops, 0.9);
      },
