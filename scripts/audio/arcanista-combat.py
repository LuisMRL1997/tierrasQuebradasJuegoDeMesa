import sys

import numpy as np
from scipy import signal
from scipy.io.wavfile import write

SR = 44100
TAU = 2 * np.pi


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


class Voices:
    def __init__(self, bpm, meter, bars, seed):
        self.beat = 60 / bpm
        self.bar = meter
        self.mix = np.zeros((round((bars * meter * self.beat + 1.8) * SR), 2), np.float32)
        self.rng = np.random.default_rng(seed)

    def time(self, length):
        return np.arange(round(SR * length)) / SR

    def add(self, beat, x, gain, pan=0):
        start = round(beat * self.beat * SR)
        end = min(start + len(x), len(self.mix))
        theta = (pan + 1) * np.pi / 4
        self.mix[start:end] += x[:end-start, None] * (gain * np.array([np.cos(theta), np.sin(theta)]))

    def noise(self, t, band):
        sos = signal.butter(2, band, btype='bandpass', fs=SR, output='sos')
        x = signal.sosfilt(sos, self.rng.normal(size=len(t)))
        return x / max(np.std(x), .001)

    def bass(self, beat, note, beats, style, gain):
        t = self.time(beats * self.beat + .065)
        f = hz(note)
        phase = TAU*f*t
        harmonics = np.arange(1, 10)[:, None]
        slope = {'reese': 1.45, 'acid': .88, 'drone': 1.66}[style]
        cutoff = (2.1 + 3.3*np.exp(-t*4) + 1.25*np.sin(TAU*t*(.51 if style=='drone' else 2.4))) / harmonics
        response = cutoff**2 / np.sqrt((cutoff**2-1)**2 + (.61*cutoff)**2)
        detune = {'reese': .016, 'acid': .002, 'drone': .008}[style]
        saw = np.sum(response * (np.sin(phase*harmonics) + .69*np.sin(phase*harmonics*(1+detune))) /
                     harmonics**slope, axis=0)
        sub = np.sin(phase*(.5 if note >= 35 else 1))
        x = .54*sub + .51*np.tanh(1.6*saw)
        env = np.minimum(1, t/.010) * np.minimum(1, (t[-1]-t)/.065)
        self.add(beat, x*env, gain)

    def chord(self, beat, notes, beats, gain, color='pad'):
        duration = beats * self.beat
        t = self.time(duration+1.3)
        env = np.minimum(1,t/.71)**1.5 * np.clip((t[-1]-t)/1.5, 0, 1)
        for j, note in enumerate(notes):
            phase = TAU*hz(note)*t
            for side in [-1, 1]:
                x = sum(
                    np.sin(phase*h*(1+side*.0044) + .22*np.sin(TAU*.63*t+h+j))
                    * (.64+.30*np.sin(TAU*(.15+.03*h)*t+j)) / h**1.25
                    for h in ([1, 3, 4, 6] if color == 'halo' else [1, 2, 3, 5, 7, 9])
                )
                self.add(beat, np.tanh(x)*env, gain/len(notes), side*.85)

    def crystal(self, beat, note, gain, pan, length=.71, color=1):
        t = self.time(length)
        p = TAU*hz(note)*t
        x = .73*np.sin(p+(1.55*color*np.exp(-t*7)+.21)*np.sin(2.003*p))
        x += .24*np.sin(3.011*p + .42*np.sin(1.501*p))*np.exp(-t*13)
        x *= np.minimum(1,t/.003) * np.exp(-3.8*t) * np.minimum(1,(t[-1]-t)/.095)
        self.add(beat, x, gain, pan)
        for j, level in enumerate([.30, .18, .085], 1):
            self.add(beat + .75*j, x, gain*level, (-1)**j*pan)

    def lift(self, beat, beats, gain):
        t = self.time(self.beat*beats)
        q = t/t[-1]
        for side in [-1,1]:
            x = self.noise(t, (550, 10400))*.43 + .3*np.sin(TAU*(41*t+85*t*q**2))
            self.add(beat, x*q**2*np.minimum(1,(1-q)*100), gain, side*.9)



class Ritual(Voices):
    def __init__(self, bpm, meter, bars, seed):
        super().__init__(bpm, meter, bars, seed)
        self.space = np.zeros_like(self.mix)
        self.out = self.mix

    def room(self, beat, x, gain, pan, send):
        self.add(beat, x, gain, pan)
        if send:
            self.mix = self.space
            self.add(beat, x, gain * send, pan)
            self.mix = self.out

    def choir(self, beat, note, beats, gain, vowels=(0, .22, .91, .68), width=.8):
        duration = self.beat * beats
        t = self.time(duration + 1.15)
        q = np.minimum(t / duration, 1)
        morph = np.interp(q, [0, .21, .65, 1], vowels)
        morph = morph**2 * (3 - 2*morph)
        vowels_hz = ((325, 812, 2240), (735, 1150, 2515))
        sos = [[signal.iirpeak(f, f/b, fs=SR) for f, b in zip(freqs, (185, 210, 340))]
               for freqs in vowels_hz]
        env = np.sin(np.pi / 2 * np.minimum(1, t / min(.72, duration*.26)))**2
        env *= np.minimum(1, np.maximum(0, t[-1]-t) / 1.15)**1.6
        breath = self.noise(t, (260, 3100))
        for j, cents in enumerate((-13, -5, 6, 14)):
            f = hz(note + cents/100)
            wobble = .22*np.sin(TAU*(4.31+.23*j)*t + 1.8*j)
            wobble += .18*np.sin(TAU*(.66+.11*j)*t + j)
            phase = TAU*f*t + wobble + j*.81
            source = np.zeros_like(t)
            for h in range(1, min(37, int(8800/f))):
                source += (np.sin(phase*h) - .34*np.cos(phase*h)) / h**1.35
            source += breath * .029
            u, a = [sum(level*signal.lfilter(num, den, source)
                        for level, (num, den) in zip((1, .68, .30), filters))
                    for filters in sos]
            x = u*(1-morph) + a*morph
            norm = max(.32, np.percentile(abs(x), 95))
            self.room(beat, x/norm*env, gain*.37, width*(j/1.5-1), .66)

    def strings(self, beat, notes, beats, gain):
        duration = beats*self.beat
        t = self.time(duration+1.08)
        env = np.sin(np.pi/2*np.minimum(1,t/min(1.34,duration*.4)))**2
        env *= np.clip((t[-1]-t)/1.37, 0, 1)**1.45
        for j, note in enumerate(notes):
            for side in (-1, 1):
                ph = TAU*hz(note+side*.069)*t + .28*np.sin(TAU*(4.79+j*.32)*t)
                x = sum(np.sin(h*ph+side*h*.3)/h**1.55 for h in range(1, 9))
                x = signal.sosfilt(signal.butter(2, 2850, fs=SR, output='sos'), x)
                self.room(beat, x*env, gain/len(notes), side*.8, .34)

    def skin(self, beat, gain, size=1, pan=0):
        t = self.time(1.58*size)
        f = 66/size
        ph = TAU*(f*t + 2.7*(1-np.exp(-28*t)))
        body = .70*np.sin(ph)*np.exp(-4.9*t/size)
        sub = .27*np.sin(TAU*(43/size*t+1.24*(1-np.exp(-9*t))))*np.exp(-3.3*t/size)
        ring = (.30*np.sin(1.64*ph)+.15*np.sin(2.27*ph))*np.exp(-13*t/size)
        slap = .33*self.noise(t, (175, 3700))*np.exp(-36*t/size)
        x = np.tanh(1.34*(body+sub+ring+slap))
        x *= np.minimum(1,t/.003) * np.clip((t[-1]-t)/.17,0,1)
        self.room(beat,x,gain,pan,.28)

    def bronze(self, beat, note, gain, pan, bell=True):
        t = self.time(2.42 if bell else .69)
        ratios = (1, 1.33, 1.72, 2.45, 2.92, 3.76, 5.43) if bell else (1, 1.68, 2.23, 2.93, 4.49)
        f = hz(note)
        x = sum(np.sin(TAU*f*k*t + .21*np.sin(TAU*89*t)*np.exp(-18*t))
                * np.exp(-(1.7 if bell else 5.7)*(1+.28*j)*t)/(1+j*.64)
                for j,k in enumerate(ratios))
        x += .24*self.noise(t, (1700, 9850))*np.exp(-63*t)
        x *= np.minimum(1,t/.0015)*np.clip((t[-1]-t)/.19,0,1)
        self.room(beat,np.tanh(x),gain,pan,.53)


BPM = 86
BARS = 76
N = round(BARS*4*60/BPM*SR)

HARMONY = {
    'Dm9': (38, (50, 57, 64, 65), (81, 88)),
    'Dm6': (38, (50, 57, 65, 71), (81, 86)),
    'Gm9': (43, (55, 58, 62, 69), (79, 86)),
    'EbMaj': (39, (51, 58, 62, 67), (79, 86)),
    'Bm7b5': (35, (50, 57, 62, 65), (77, 86)),
    'Fadd9': (41, (53, 57, 60, 67), (81, 91)),
    'C69': (36, (52, 55, 57, 62), (79, 86)),
    'Gopen': (43, (50, 55, 59, 69), (83, 90)),
    'Aalt': (33, (49, 55, 58, 64), (82, 88)),
    'BbMaj': (34, (53, 57, 62, 65), (81, 89)),
    'Dopen': (38, (50, 57, 62, 64), (81, 88)),
    'Ab6': (44, (51, 56, 60, 65), (84, 89)),
}

FORM = (
    # First cycle: invocation, moving pulse, rising dissonance, climax and hand-off.
    'Dm9 Dm9 Dm6 Gm9  Dm9 Fadd9 EbMaj Dm9  '
    'Dm9 Fadd9 Gopen Dm6  C69 EbMaj Gm9 Dm9  Fadd9 Gopen '
    'Dm6 Bm7b5 Fadd9 Gm9  EbMaj Ab6 BbMaj Gopen  Aalt Dm9  '
    'Dm6 C69 EbMaj Gopen  BbMaj Gm9 Dm9 Dm9 '
    # Second cycle: inverted voicings, wider detour and a larger summit.
    'Dm9 Fadd9 Gm9 Ab6  BbMaj EbMaj C69 Dm6  '
    'Gm9 EbMaj BbMaj Fadd9  Bm7b5 Dm6 Gopen C69  '
    'Ab6 BbMaj EbMaj Gm9  Dm6 Fadd9 Bm7b5 EbMaj  Aalt Dm9 Gopen BbMaj  '
    'Dm6 BbMaj EbMaj Gopen  Gm9 Aalt Dm9 Dm6'
).split()

MOTIF = ((.37, 74, 1.28), (1.91, 81, .69), (2.82, 77, 1.04),
         (4.37, 76, 1.67), (6.42, 69, .56), (7.12, 72, .83))


class Combat(Ritual):
    def human(self, beat, gain):
        return beat + self.rng.uniform(.006, .045), gain*self.rng.uniform(.89, 1.09)

    def glow(self, beat, note, duration, gain, bowed=False):
        t = self.time(duration*self.beat + .67)
        env = np.minimum(1,t/(.27 if bowed else .13))**1.3 * np.clip((t[-1]-t)/.78,0,1)**1.4
        for side in (-1, 1):
            f = hz(note+side*.068)
            ph = TAU*f*t + side*.22 + .24*np.sin(TAU*(4.63+side*.10)*t)*np.minimum(1,t)
            if bowed:
                x = sum(np.sin(h*ph + h*.41)/h**1.23 for h in range(1,9))
                x = signal.sosfilt(signal.butter(2, 3100, fs=SR, output='sos'), x)
            else:
                x = np.sin(ph + (.72+.40*np.exp(-3*t))*np.sin(2.002*ph))
                x += .20*np.sin(3*ph+.51*np.sin(1.5*ph))*np.exp(-2*t)
            amp = .87+.13*np.sin(TAU*.29*t+side)
            self.room(beat, x*env*amp, gain*.66, side*.59, .48)

    def chamber(self):
        t = self.time(3.8)
        returns = []
        for i in range(2):
            response = .0023*self.noise(t,(255,4900))*np.exp(-1.67*t)*np.minimum(1,t/.17)
            for offset, gain in ((.039,.18),(.069,.135),(.112,.13),(.176,.11),(.247,.09),(.329,.063)):
                response[round((offset+i*.013)*SR)] += gain
            wet = signal.fftconvolve(self.space[:,i]+.33*self.space[:,1-i],response)
            returns.append(wet)
        result = np.zeros((N,2),dtype=np.float32)
        for i, wet in enumerate(returns):
            end = len(result)
            result[:,i] = self.out[:end,i] + wet[:end]
            n_dry = len(self.out)-N
            n_wet = len(wet)-N
            result[:n_dry,i] += self.out[N:,i]
            result[:n_wet,i] += wet[N:]
        return result


def choir_phrase(s, bar, chord, stage, second, reprise=False):
    b = bar*4
    high = 1 if stage in ('surge', 'summit') else .75 if stage in ('build', 'depth') else .61
    low, mid, inner, top = chord
    s.choir(b+.10,low,7.62,.148*high,(0,.10,.73,.29))
    s.choir(b+.44,mid,7.13,.17*high,(.04,.11,.85,.57))
    s.choir(b+1.08,top,6.52,.178*high,(.05,.28,.96,.45))
    if second or stage in ('build','surge'):
        peak = top+12 if stage=='summit' else inner + (12 if second else 0)
        s.choir(b+2.24,peak,5.51,.132*high,(0,.19,.93,.80))
    if reprise:
        s.choir(b+3.4,inner,4.33,.095,(.71,.86,.26,0))


def drums(s, b, bar, stage):
    group = (bar*5+bar//3)%4
    gestures = {
        'intro': ((0,.55,1.19), (2.87,.26,.93)) if group==1 else ((0,.53,1.19),),
        'statement': ((0,.55,1.15),(2.56,.36,.99),(3.56,.25,.79)),
        'build': ((0,.66,1.21),(1.63,.35,.87),(2.47,.59,1.01),(3.59,.35,.78)),
        'surge': ((0,.76,1.25),(1.49,.47,.91),(2.66,.62,1.11),(3.52,.47,.93)),
        'passage': ((0,.47,1.18),(2.89,.26,.95)) if group%2 else ((0,.50,1.23),),
        'reprise': ((0,.64,1.25),(1.73,.35,.86),(2.82,.46,1.06)),
        'depth': ((0,.65,1.23),(1.38,.36,.89),(2.25,.46,1.06),(3.19,.39,.86)),
        'summit': ((0,.88,1.31),(1.56,.57,.97),(2.44,.73,1.17),(3.21,.49,.92),(3.74,.43,.84)),
    }[stage]
    for i,(k,weight,size) in enumerate(gestures):
        onset, gain = s.human(b+k+(.06 if k and group==3 else 0),weight)
        s.skin(onset,gain,size,0 if i==0 else (1-2*(i%2))*.29)
    if stage in ('build','surge','depth','summit') and group in (1,3):
        onset, gain = s.human(b+3.89,.24 if stage!='summit' else .31)
        s.skin(onset,gain,.78,-.42)


def main_score():
    assert len(FORM)==72
    s = Combat(BPM,4,BARS+4,31013)
    for bar, name in enumerate(FORM):
        b = 4*bar
        stage = ('intro' if bar<8 else 'statement' if bar<18 else 'build' if bar<28 else
                 'surge' if bar<33 else 'passage' if bar<36 else 'reprise' if bar<44 else
                 'depth' if bar<64 else 'summit')
        second = bar>=36
        root, choir, high = HARMONY[name]
        drums(s,b,bar,stage)
        if bar%2==0 or (stage=='summit' and bar%4==3):
            choir_phrase(s,bar,choir,stage,second,reprise=36<=bar<44)
        if stage!='intro' or bar>=4:
            level = .115 if stage in ('statement','passage','reprise') else .159
            if stage=='summit':
                level = .245
            s.strings(b+.31,high if bar%2==0 else (high[0]-12,high[1]),3.58,level)
            if second and bar%2==0:
                s.chord(b+.10,[root+12,choir[1],choir[3]+12],7.55,.13 if stage!='summit' else .185)
        if bar%2==0 or stage in ('surge','summit'):
            k,g = s.human(b+(2.72 if bar%3==0 else 1.55),.14 if stage!='summit' else .229)
            s.bronze(k,root+26,g,(-1)**(bar//2)*.71)
        if stage in ('statement','build','surge','reprise','depth','summit') or bar>=34 and bar<36:
            pulse = (.68,1.38,2.69,3.44) if not second else (.32,1.21,1.95,2.72,3.53)
            for i,k in enumerate(pulse):
                note = choir[(i+bar//2)%4]+12+(12 if i==3 and second else 0)
                onset,gain = s.human(b+k,.068 if stage not in ('surge','summit') else .091)
                s.crystal(onset,note,gain,(-1)**i*.69,.91,.69 if not second else 1.08)
            if stage in ('build','surge','depth','summit'):
                s.bronze(b+3.14,root+43,.107 if stage!='summit' else .162,-.73,False)
        if stage not in ('intro','passage'):
            s.bass(b+.17,root-12 if root>=35 else root,3.5,'drone',.13 if stage in ('statement','reprise') else .21)
        if bar in (7,17,27,32,43,51,59,63,67):
            s.lift(b+1.10,2.87,.15 if bar!=63 else .27)
        if bar in (8,12,16,20,24,28,36,40,48,54,60,64,66,68,70):
            interval = {12:-2,16:0,20:2,24:3,28:0,40:5,48:3,54:-2,60:5,64:0,66:5,68:3,70:0}.get(bar,0)
            for i,(k,n,d) in enumerate(MOTIF):
                if bar in (20, 48, 60) and i in (3,4): continue
                if bar in (36,40):
                    k += (.16 if i%2 else 0)
                note = n+interval+(12 if bar in (64,68,70) and i in (1,2) else 0)
                gain = .147 if not second else .167 if stage!='summit' else .236
                s.glow(b+k,note,d,gain,bowed=second or bar in (24,28))
        if second and stage in ('depth','summit') and bar%2==1:
            steps = (2,1,0) if bar%4==1 else (1,3,2)
            for j,(k,d) in enumerate(((.52,1.15),(1.86,.72),(2.92,.91))):
                s.glow(b+k,choir[steps[j]],d,.105 if stage=='depth' else .155,bowed=stage=='depth')
    return s


def ending(s):
    b = 72*4
    for i,name in enumerate(('Dm6','C69','Dm9','Dm9')):
        k = b+i*4
        root, chord, high = HARMONY[name]
        if i<3:
            s.skin(k+.03,.72-.103*i,1.16)
            s.crystal(k+1.45,chord[2]+12,.086-.019*i,.67,.94,.8)
        s.strings(k+.27,high,4.86 if i==3 else 3.84,.138-.026*i)
        s.choir(k+.52,chord[1],5.89 if i==3 else 3.81,.105-.013*i,(.71,.81,.24,.08))
        if i in (0,2):
            s.bronze(k+2.18,root+19,.152-.022*i,-.63)
    s.choir(b+14.2,50,4.1,.105,(.08,.14,.22,.33))
    s.choir(b+14.91,65,3.75,.095,(.11,.20,.55,.32))
    s.bass(b+13.7,26,4.55,'drone',.114)

if __name__ == '__main__':
    score = main_score()
    ending(score)
    result = score.chamber()
    rms = np.sqrt(np.mean(np.square(result), dtype=np.float64))
    result *= 10**(-24.0/20) / rms
    # Leave headroom for combat effects without changing the quieter passages.
    knee, ceiling = .27, 10**(-8/20)
    loud = np.abs(result) > knee
    excess = (np.abs(result[loud])-knee)/(ceiling-knee)
    result[loud] = np.sign(result[loud]) * (knee+(ceiling-knee)*np.tanh(excess))
    write(sys.argv[1], SR, result)
