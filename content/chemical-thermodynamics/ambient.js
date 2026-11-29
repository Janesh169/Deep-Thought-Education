/* scene { "id": "cafe", "name": "Evening café", "note": "A warm, quiet room after sunset: the steady hush of a kettle simmering somewhere in the house." } */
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
        return finish(out, stops, 0.87);
      },
