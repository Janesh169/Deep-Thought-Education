/* scene { "id": "hourglass", "name": "Hourglass", "note": "A warm, quiet study at night and the soft, endless trickle of sand through an hourglass — tiny grains adding up, which is all an integral is. Now and then the glass runs out and is quietly turned over." } */
      hourglass: function (c) {
        var out = c.createGain(), stops = [], sr = c.sampleRate;
        // The room: warm, low and very steady, breathing slowly.
        var room = loop(c, noise('brown', 9), stops), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
        var g = c.createGain(); g.gain.value = 0.46; room.connect(lp); lp.connect(g); g.connect(out); lfo(c, 0.019, 0.045, g.gain, stops);
        // Night air through a half-open window: soft, dark and almost still.
        var air = loop(c, noise('pink', 7), stops), bpa = c.createBiquadFilter(); bpa.type = 'lowpass'; bpa.frequency.value = 820; bpa.Q.value = 0.3;
        var ga = c.createGain(); ga.gain.value = 0.06; air.connect(bpa); bpa.connect(ga); ga.connect(out); lfo(c, 0.031, 0.025, ga.gain, stops, 2.1);
        // Sand: a loop of thousands of tiny grain-ticks (each a 0.3–1.4 ms decaying burst of random size), made once.
        // Grains arrive at random — never in a rhythm — so the ear hears one soft, continuous trickle. Real sand runs
        // through the neck at a constant rate whatever its height (which is why hourglasses keep time), so the flow is
        // steady; only a very slow swell in brightness keeps it from sounding mechanical.
        function grains(secs, rate, seed) {
          var L = Math.floor(secs * sr), F = Math.floor(0.3 * sr), buf = c.createBuffer(2, L, sr);
          for (var ch = 0; ch < 2; ch++) {
            var d = new Float32Array(L + F), n = Math.floor((L + F) / sr * rate);
            for (var k = 0; k < n; k++) {
              var at = Math.floor(Math.random() * (L + F)), len = Math.floor((0.0003 + Math.random() * 0.0011) * sr);
              var amp = Math.pow(Math.random(), 2.4) * (Math.random() < 0.5 ? -1 : 1) * seed;
              for (var j = 0; j < len && at + j < L + F; j++) d[at + j] += amp * (Math.random() * 2 - 1) * Math.exp(-5 * j / len);
            }
            var o = buf.getChannelData(ch);
            for (var i = 0; i < L; i++) o[i] = d[i];
            for (i = 0; i < F; i++) { var a = i / F; o[i] = d[i] * Math.sqrt(a) + d[L + i] * Math.sqrt(1 - a); } // seamless loop
          }
          return buf;
        }
        var stream = c.createBufferSource(); stream.buffer = grains(6.3, 1500, 1); stream.loop = true; stream.start(c.currentTime, Math.random() * 6);
        stops.push(function () { try { stream.stop(); } catch (e) { /* stopped */ } });
        var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
        var sl = c.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 5200; sl.Q.value = 0.4;
        var breath = c.createGain(), flow = c.createGain(); breath.gain.value = 0.15; flow.gain.value = 1;
        stream.connect(hp); hp.connect(sl); sl.connect(breath); breath.connect(flow); connectPanned(c, flow, out, 0.12);
        lfo(c, 0.023, 0.03, breath.gain, stops); lfo(c, 0.011, 900, sl.frequency, stops, 1.2);
        // The pile below: the same grains landing on sand, duller and softer, a little to the other side.
        var pile = c.createBufferSource(); pile.buffer = grains(7.1, 650, 0.8); pile.loop = true; pile.start(c.currentTime, Math.random() * 7);
        stops.push(function () { try { pile.stop(); } catch (e) { /* stopped */ } });
        var pl = c.createBiquadFilter(); pl.type = 'lowpass'; pl.frequency.value = 1500;
        var pg = c.createGain(), pflow = c.createGain(); pg.gain.value = 0.11; pflow.gain.value = 1;
        pile.connect(pl); pl.connect(pg); pg.connect(pflow); connectPanned(c, pflow, out, -0.18);
        // Every few minutes the glass runs out: the trickle thins away over several seconds, there is a moment of
        // plain room, a soft muffled knock as the glass is set down the other way up, and the sand starts again.
        // Every change is a long glide — nothing ever starts with a click.
        var t0 = c.currentTime;
        function turn(t) {
          if (t - t0 < 90) return; // never in the first minute and a half
          flow.gain.setTargetAtTime(0.0001, t, 2.2); pflow.gain.setTargetAtTime(0.0001, t + 0.8, 2.4);
          var k = t + 11, o = c.createOscillator(), e = c.createGain(), f = c.createBiquadFilter();
          o.type = 'sine'; o.frequency.setValueAtTime(150, k); o.frequency.exponentialRampToValueAtTime(92, k + 0.22);
          f.type = 'lowpass'; f.frequency.value = 420;
          e.gain.setValueAtTime(0.0001, k); e.gain.exponentialRampToValueAtTime(0.05, k + 0.025); e.gain.exponentialRampToValueAtTime(0.0001, k + 0.42);
          o.connect(f); f.connect(e); connectPanned(c, e, out, 0.05); o.start(k); o.stop(k + 0.5);
          flow.gain.setTargetAtTime(1, k + 1.4, 1.6); pflow.gain.setTargetAtTime(1, k + 2.6, 1.8);
        }
        stops.push(scheduler(c, 1 / 210, turn));
        return finish(out, stops, 0.86);
      },
